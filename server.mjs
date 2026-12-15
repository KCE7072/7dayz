import {createServer} from 'node:http';
import {createHash,randomBytes,timingSafeEqual} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import pg from 'pg';
import {alias,balance,transaction,observations,units,observed} from './validate.mjs';
const schema=await readFile(new URL('./schema.sql',import.meta.url),'utf8');
const assets={};
for(const [path,file,type] of [['/','index.html','text/html'],['/ledger.css','ledger.css','text/css'],['/view.mjs','view.mjs','text/javascript']])assets[path]=[await readFile(new URL('./public/'+file,import.meta.url)),type];
const secretHash=x=>createHash('sha256').update(x).digest();
class Fail extends Error{constructor(status,message){super(message);this.status=status;}}
export function makeServer(env=process.env,{secure=true,db=env.DATABASE_URL?new pg.Pool({connectionString:env.DATABASE_URL,max:4,connectionTimeoutMillis:6000,statement_timeout:10000}):null}={}){
  const tokenName=secure?'__Host-ledger-session':'ledger-test-session';
  const pw=typeof env.LEDGER_PASSWORD==='string'&&env.LEDGER_PASSWORD.length>=20?secretHash(env.LEDGER_PASSWORD):null;
  const ttl=45*60*1000, sessions=new Map(), attempts=[];
  let bootstrap;
  async function storage(){
    if(!db)throw new Fail(503,'The database is not connected.');
    await (bootstrap??=db.query(schema).catch(e=>{bootstrap=null;throw e;}));return db;
  }
  function getSession(req){
    const pair=(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(tokenName+'='));
    const raw=pair?.slice(tokenName.length+1);
    return raw&&/^[A-Za-z0-9_-]{43}$/.test(raw)?secretHash(raw).toString('hex'):null;
  }
  function requiresOrigin(req){
    // The exact origin must match the current deployment hostname, not a referrer substring.
    const expected=(secure?'https://':'http://')+req.headers.host;
    if(req.headers.origin!==expected)throw new Fail(403,'Request must come from this ledger.');
  }
  function cookie(res,value,age){
    res.setHeader('Set-Cookie',tokenName+'='+value+'; Path=/; HttpOnly; SameSite=Strict; Max-Age='+age+(secure?'; Secure':''));
  }
  async function body(req){
    if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))throw new Fail(415,'Send JSON.');
    if(Number(req.headers['content-length']||0)>8192){req.resume();throw new Fail(413,'Request is too large.');}
    const chunks=[];let size=0;
    for await(const chunk of req){size+=chunk.length;if(size>8192){req.resume();throw new Fail(413,'Request is too large.');}chunks.push(chunk);}
    try{const d=JSON.parse(Buffer.concat(chunks).toString());if(!d||typeof d!=='object'||Array.isArray(d))throw Error();return d;}
    catch{throw new Fail(400,'Invalid JSON.');}
  }
  const send=(res,status,v)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(v));};
  return createServer(async(req,res)=>{
    res.setHeader('Cache-Control','no-store');
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('X-Robots-Tag','noindex, nofollow');
    res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self'; form-action 'none'; frame-ancestors 'none'; base-uri 'none'");
    try{
      const u=new URL(req.url,'http://local'),path=u.pathname,now=Date.now();
      if(req.method==='GET'&&Object.hasOwn(assets,path)){const [f,type]=assets[path];res.writeHead(200,{'Content-Type':type+'; charset=utf-8'});return res.end(f);}
      if(req.method==='GET'&&path==='/healthz')return send(res,200,{ok:true});
      if(req.method==='POST')requiresOrigin(req);
      if(req.method==='POST'&&path==='/api/login'){
        if(!pw)throw new Fail(503,'Ledger sign-in has not been set up.');
        while(attempts[0]<now-10*60e3)attempts.shift();
        if(attempts.length>=20)throw new Fail(429,'Too many attempts. Try again in ten minutes.');
        attempts.push(now);
        const {password}=await body(req);
        if(typeof password!=='string'||!timingSafeEqual(secretHash(password),pw))throw new Fail(401,'That password did not match.');
        for(const [key,end] of sessions)if(end<=now)sessions.delete(key);
        if(sessions.size>=64)sessions.delete(sessions.keys().next().value);
        const raw=randomBytes(32).toString('base64url');
        sessions.set(secretHash(raw).toString('hex'),now+ttl);cookie(res,raw,ttl/1000);
        return send(res,200,{ok:true});
      }
      const session=getSession(req);
      if(!session||!(sessions.get(session)>now))throw new Fail(401,'Sign in to the ledger.');
      if(req.method==='POST'&&path==='/api/logout'){
        sessions.delete(session);cookie(res,'',0);return send(res,200,{ok:true});
      }
      const ledger=await storage();
      if(req.method==='GET'&&path==='/api/ledger'){
        const requested=u.searchParams.get('account')||'all';
        const side=u.searchParams.get('side')||'deposit';
        if(!['deposit','withdrawal'].includes(side))throw new Fail(400,'Unknown history type.');
        let account;try{account=requested==='all'?null:alias(requested);}catch(e){throw new Fail(400,e.message);}
        const offset=Number(u.searchParams.get('offset')||0);
        if(!Number.isInteger(offset)||offset<0||offset>500000||offset%40!==0)throw new Fail(400,'Unknown history page.');
        const [aliases,latest,totals,history,profiles,checks]=await Promise.all([
          ledger.query('SELECT account FROM ledger_balance UNION SELECT account FROM ledger_history UNION SELECT account FROM ledger_profiles UNION SELECT account FROM ledger_checkins UNION SELECT account FROM ledger_session_checks ORDER BY account'),
          ledger.query('SELECT DISTINCT ON (account) account,observed_at,cash_kobo,points_units,source FROM ledger_balance WHERE ($1::text IS NULL OR account=$1) ORDER BY account,observed_at DESC',[account]),
          ledger.query("SELECT side, count(*) FILTER(WHERE status='completed')::text AS entries, sum(amount_kobo) FILTER(WHERE status='completed')::text AS total FROM ledger_history WHERE ($1::text IS NULL OR account=$1) GROUP BY side",[account]),
          ledger.query('SELECT account,id,side,occurred_at,site_time,amount_kobo,status,source FROM ledger_history WHERE side=$1 AND ($2::text IS NULL OR account=$2) ORDER BY occurred_at DESC,account,id LIMIT 41 OFFSET $3',[side,account,offset]),
          ledger.query('SELECT account,phone_tail FROM ledger_profiles'),
          ledger.query("SELECT account,day::text,slot,outcome,logged_at,checkpoint,reward_kobo FROM (SELECT account,day,slot,outcome,logged_at,0::smallint AS checkpoint,NULL::bigint AS reward_kobo FROM ledger_checkins UNION ALL SELECT account,day,slot,outcome,logged_at,checkpoint,reward_kobo FROM ledger_session_checks) AS all_checks WHERE day BETWEEN (now() AT TIME ZONE 'Africa/Lagos')::date - 6 AND (now() AT TIME ZONE 'Africa/Lagos')::date ORDER BY day DESC,slot DESC,account,checkpoint")
        ]);
        return send(res,200,{accounts:aliases.rows.map(a=>a.account),profiles:profiles.rows,checks:checks.rows,balances:latest.rows,totals:totals.rows,history:history.rows.slice(0,40),more:history.rows.length>40});
      }
      if(req.method==='POST'&&path==='/api/profile'){
        const b=await body(req);let key;try{key=alias(b.account);}catch(e){throw new Fail(422,e.message);}
        if(typeof b.phone_tail!=='string'||!/^\d{4}$/.test(b.phone_tail))throw new Fail(422,'Enter only the final four digits.');
        await ledger.query('INSERT INTO ledger_profiles(account,phone_tail) VALUES ($1,$2) ON CONFLICT(account) DO UPDATE SET phone_tail=EXCLUDED.phone_tail',[key,b.phone_tail]);
        return send(res,200,{ok:true});
      }
      if(req.method==='POST'&&path==='/api/checkin'){
        const b=await body(req);let key,reward=null;const step=b.checkpoint??'3';
        try{
          key=alias(b.account);
          if(typeof b.day!=='string'||!/^20\d{2}-\d{2}-\d{2}$/.test(b.day))throw Error('Choose a valid session date.');
          observed(b.day+'T00:00:00+01:00');
          if(!['14','17','20'].includes(b.slot)||!['1','2','3'].includes(step)||!['claimed','no-claim','blocked'].includes(b.outcome))throw Error('Choose a valid session, checkpoint and outcome.');
          if(b.reward!==undefined&&b.reward!==''){
            if(b.outcome!=='claimed')throw Error('Only a claimed outcome can have a displayed reward.');
            reward=units(b.reward,true);
          }
        }catch(e){throw new Fail(422,e.message);}
        const r=await ledger.query("INSERT INTO ledger_session_checks(account,day,slot,outcome,checkpoint,reward_kobo) SELECT $1,$2,$3,$4,$5,$6 WHERE $2::date BETWEEN (now() AT TIME ZONE 'Africa/Lagos')::date - 6 AND (now() AT TIME ZONE 'Africa/Lagos')::date ON CONFLICT(account,day,slot,checkpoint) DO UPDATE SET outcome=EXCLUDED.outcome,reward_kobo=EXCLUDED.reward_kobo,logged_at=now()",[key,b.day,b.slot,b.outcome,step,reward]);
        if(!r.rowCount)throw new Fail(422,'Choose a date from the past seven days.');
        return send(res,200,{ok:true});
      }
      if(req.method==='POST'&&path==='/api/correction'){
        const b=await body(req);let key,at,cash,points,amount;
        try{
          key=alias(b.account);
          if(b.kind==='balance'){
            at=observed(b.key);
            cash=b.cash===''?null:units(b.cash);
            points=b.points===''?null:units(b.points);
            if(cash===null&&points===null)throw Error('Enter at least one balance.');
          }else if(b.kind==='history'){
            if(typeof b.key!=='string'||!(/^[a-f0-9]{64}$/).test(b.key)||!['completed','pending','failed','unknown'].includes(b.status))throw Error('Choose a valid transaction and status.');
            amount=units(b.amount,true);
          }else throw Error('Choose a valid record.');
        }catch(e){throw new Fail(422,e.message);}
        const q=b.kind==='balance'
          ? await ledger.query("UPDATE ledger_balance SET cash_kobo=$3,points_units=$4,source='Manual' WHERE account=$1 AND observed_at=$2",[key,at,cash,points])
          : await ledger.query("UPDATE ledger_history SET amount_kobo=$3,status=$4,source='Manual' WHERE account=$1 AND id=$2",[key,b.key,amount,b.status]);
        if(!q.rowCount)throw new Fail(404,'That record was not found.');
        return send(res,200,{ok:true});
      }
      if(req.method==='POST'&&path==='/api/balance'){
        const b=await body(req);let v;try{v=balance(b);}catch(e){throw new Fail(422,e.message);}
        await ledger.query('INSERT INTO ledger_balance (account,observed_at,cash_kobo,points_units,source) VALUES ($1,$2,$3,$4,$5) ON CONFLICT(account,observed_at) DO UPDATE SET cash_kobo=EXCLUDED.cash_kobo,points_units=EXCLUDED.points_units,source=EXCLUDED.source',[v.account,v.at,v.cash,v.points,v.source]);
        return send(res,200,{ok:true});
      }
      if(req.method==='POST'&&path==='/api/observations'){
        const b=await body(req);let v;try{v=observations(b);}catch(e){throw new Fail(422,e.message);}
        const client=await ledger.connect();
        try{
          await client.query('BEGIN');
          for(const x of v.rows){
            await client.query('INSERT INTO ledger_history (account,id,side,occurred_at,amount_kobo,status,source,site_time) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) ON CONFLICT (account,id) DO UPDATE SET status=EXCLUDED.status WHERE ledger_history.site_time=EXCLUDED.site_time',[x.account,x.id,x.side,x.at,x.amount,x.status,x.source,x.siteTime]);
          }
          if(v.pointSnapshot){
            const x=v.pointSnapshot;
            await client.query("INSERT INTO ledger_balance (account,observed_at,cash_kobo,points_units,source) VALUES ($1,$2,NULL,$3,'Observed') ON CONFLICT(account,observed_at) DO NOTHING",[x.account,x.at,x.points]);
          }
          await client.query('COMMIT');
        }catch(e){await client.query('ROLLBACK').catch(()=>{});throw e;}finally{client.release();}
        return send(res,200,{ok:true,rows:v.rows.length});
      }
      if(req.method==='POST'&&path==='/api/history'){
        const b=await body(req);let v;try{v=transaction(b);}catch(e){throw new Fail(422,e.message);}
        const x=await ledger.query('INSERT INTO ledger_history (account,id,side,occurred_at,amount_kobo,status,source) VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT(account,id) DO UPDATE SET status=EXCLUDED.status WHERE ledger_history.amount_kobo=EXCLUDED.amount_kobo AND ledger_history.occurred_at=EXCLUDED.occurred_at',[v.account,v.id,v.side,v.at,v.amount,v.status,v.source]);
        if(x.rowCount===0)throw new Fail(409,'An existing reference has a different amount or date. Nothing changed.');
        return send(res,200,{ok:true});
      }
      throw new Fail(404,'Not found.');
    }catch(e){
      if(!(e instanceof Fail))console.error('Ledger database/service error:',e.code||e.name);
      if(!res.headersSent)send(res,e instanceof Fail?e.status:503,{error:e instanceof Fail?e.message:'Ledger is temporarily unavailable.'});
    }
  });
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  makeServer().listen(Number(process.env.PORT||8788),'0.0.0.0');
}
