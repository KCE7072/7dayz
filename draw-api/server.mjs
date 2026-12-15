import {createServer} from 'node:http';
import {createHash,randomBytes,randomInt,timingSafeEqual} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import pg from 'pg';
import {isAddress} from '../raffle/core.mjs';
import {Problem,schedule,checkRoster,validWindow} from './rules.mjs';
import {screenshotBytes,findMint,readScreenshot,maxImageBytes} from './screenshot.mjs';
const schema=await readFile(new URL('./schema.sql',import.meta.url),'utf8');
const digest=value=>createHash('sha256').update(value).digest();
const key=value=>digest(value).toString('hex');
const allowedMethods=new Set(['GET /healthz','GET /v1/winners','POST /v1/login','POST /v1/logout','GET /v1/draws','POST /v1/prepare-screenshot','POST /v1/draw','POST /v1/publish']);
const visible='draw_date::text AS date, mint, cutoff_at, cutoff_slot::text AS slot, roster_hash, jsonb_array_length(eligible_wallets) AS eligible, winner, picked_at, published_at';
const storageMissing=()=>new Problem(503,'The draw ledger is not connected.');

export function makeApi(env=process.env,{clock=()=>new Date(),fetcher=fetch,ocr=readScreenshot,db=env.DATABASE_URL?new pg.Pool({connectionString:env.DATABASE_URL,max:4,connectionTimeoutMillis:5500,statement_timeout:12000}):null}={}){
  const origins=new Set((env.ALLOWED_ORIGINS||'').split(',').map(v=>v.trim()).filter(Boolean));
  const pw=typeof env.DRAW_ADMIN_PASSWORD==='string'&&env.DRAW_ADMIN_PASSWORD.length>=20?digest(env.DRAW_ADMIN_PASSWORD):null;
  const rules=validWindow(env);
  const official=isAddress(env.OFFICIAL_MINT)?env.OFFICIAL_MINT:null;
  let snapshotSource;
  try{
    const source=new URL(env.DRAW_SNAPSHOT_SOURCE_URL);
    if(source.protocol==='https:'&&!source.username&&!source.password&&!source.hash)snapshotSource=source;
  }catch{}
  const sessions=new Map();
  const loginTimes=[];
  let initialization;
  async function storage(){
    if(!db)throw storageMissing();
    try{await (initialization??=db.query(schema).catch(e=>{initialization=null;throw e;}));return db;}
    catch{throw storageMissing();}
  }
  function throttle(now){
    while(loginTimes.length&&loginTimes[0]<now-5*60e3)loginTimes.shift();
    if(loginTimes.length>=30)throw new Problem(429,'Too many login attempts. Try again in five minutes.');
    loginTimes.push(now);
  }
  function auth(req,now){
    const token=req.headers.authorization?.match(/^Bearer ([A-Za-z0-9_-]{43})$/)?.[1];
    const id=token&&key(token);
    if(!id||!(sessions.get(id)>now)){if(id)sessions.delete(id);throw new Problem(401,'Sign in to the crew dashboard.');}
    return id;
  }
  async function body(req,max=4096){
    if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))throw new Problem(415,'Send JSON.');
    if(Number(req.headers['content-length']||0)>max){req.resume();throw new Problem(413,'The upload is too large.');}
    const chunks=[];let size=0;
    for await(const chunk of req){size+=chunk.length;if(size>max){req.resume();throw new Problem(413,'The upload is too large.');}chunks.push(chunk);}
    try{const json=JSON.parse(Buffer.concat(chunks).toString());if(!json||typeof json!=='object'||Array.isArray(json))throw Error();return json;}
    catch{throw new Problem(400,'Send a valid JSON object.');}
  }
  function adminDay(now){
    if(!rules)throw new Problem(503,'Draws aren’t enabled. Set the official CA, draw cutoff and verified data source first.');
    return schedule(now,rules.zone,rules.cutoff);
  }
  function requireOpen(now,mint){
    const d=adminDay(now);
    if(!isAddress(mint)||mint!==rules.mint)throw new Problem(422,'Enter the official 7DayZ token CA.');
    if(!d.open)throw new Problem(409,'Draws can only run on Tuesdays or Saturdays after the configured cutoff.');
    return d;
  }
  async function rpc(method,params){
    try{
      const res=await fetcher(rules.rpc,{method:'POST',redirect:'error',headers:{'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params}),signal:AbortSignal.timeout(10000)});
      if(!res.ok)throw Error();
      const json=await res.json();if(json.error||json.id!==1)throw Error();return json.result;
    }catch{throw new Problem(503,'Could not verify the snapshot slot with Solana. Nothing was saved.');}
  }
  function reply(res,status,body){
    res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});
    res.end(JSON.stringify(body));
  }
  return createServer(async(req,res)=>{
    res.setHeader('Cache-Control','no-store');
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('Vary','Origin');
    const origin=req.headers.origin;
    try{
      const url=new URL(req.url,'http://localhost'),path=url.pathname;
      if(origin && origins.has(origin)){
        res.setHeader('Access-Control-Allow-Origin',origin);
        res.setHeader('Access-Control-Allow-Methods','GET, POST, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers','Authorization, Content-Type');
        res.setHeader('Access-Control-Max-Age','600');
      }
      if(origin&&!origins.has(origin))throw new Problem(403,'Origin not allowed.');
      if(req.method==='OPTIONS'){res.writeHead(204);return res.end();}
      if(!allowedMethods.has(req.method+' '+path))throw new Problem(404,'Not found.');
      const now=clock();
      if(path==='/healthz')return reply(res,200,{ok:true});
      if(path==='/v1/winners'){
        const mint=url.searchParams.get('mint');
        if(!isAddress(mint))throw new Problem(400,'Enter the full Solana token CA.');
        const ledger=await storage();
        const {rows}=await ledger.query('SELECT draw_date::text AS date,winner,published_at FROM treasure_draws WHERE mint=$1 AND published_at IS NOT NULL ORDER BY draw_date DESC LIMIT 12',[mint]);
        return reply(res,200,{winners:rows});
      }
      if(path==='/v1/login'){
        if(!pw)throw new Problem(503,'Crew sign-in isn’t configured yet.');
        throttle(now.getTime());
        const {password}=await body(req);
        if(typeof password!=='string'||!timingSafeEqual(pw,digest(password)))throw new Problem(401,'That password didn’t match.');
        for(const [id,exp] of sessions)if(exp<=now.getTime())sessions.delete(id);
        if(sessions.size>=64)sessions.delete(sessions.keys().next().value);
        const token=randomBytes(32).toString('base64url');
        sessions.set(key(token),now.getTime()+45*60e3);
        return reply(res,200,{token});
      }
      const id=auth(req,now.getTime());
      if(path==='/v1/logout'){sessions.delete(id);return reply(res,200,{ok:true});}
      const ledger=await storage();
      if(path==='/v1/draws'){
        const day=rules?schedule(now,rules.zone,rules.cutoff):null;
        const {rows}=await ledger.query('SELECT '+visible+' FROM treasure_draws ORDER BY draw_date DESC LIMIT 20');
        return reply(res,200,{draws:rows,day,enabled:!!rules&&!!snapshotSource,zone:rules?.zone,cutoff:rules?.cutoff});
      }
      if(path==='/v1/prepare-screenshot'){
        const {image}=await body(req,Math.ceil(maxImageBytes/3)*4+1024);
        const mint=findMint(await ocr(screenshotBytes(image)),official);
        if(!rules||!snapshotSource)return reply(res,200,{mint,prepared:false,message:'Address read. Draw setup is incomplete: the official CA, cutoff and verified eligibility source must be connected.'});
        const day=schedule(now,rules.zone,rules.cutoff);
        if(!day.open)return reply(res,200,{mint,prepared:false,message:'Official CA matched. The roster can only be locked on a draw day after the cutoff.'});
        const when=Math.floor(now.getTime()/60000)*60-day.elapsed*60;
        const endpoint=new URL(snapshotSource);
        endpoint.searchParams.set('mint',mint);
        endpoint.searchParams.set('date',day.day);
        endpoint.searchParams.set('cutoffUnix',String(when));
        let snapshot;
        try{
          const response=await fetcher(endpoint,{redirect:'error',headers:{Accept:'application/json',...(env.DRAW_SNAPSHOT_SOURCE_TOKEN?{Authorization:'Bearer '+env.DRAW_SNAPSHOT_SOURCE_TOKEN}:{})},signal:AbortSignal.timeout(10000)});
          if(!response.ok||!response.body)throw Error();
          let size=0;
          const chunks=[];
          for await(const chunk of response.body){
            size+=chunk.length;
            if(size>9*1024*1024)throw Error();
            chunks.push(chunk);
          }
          snapshot=JSON.parse(Buffer.concat(chunks).toString());
        }catch{throw new Problem(503,'The verified eligibility source could not confirm this draw. No roster was locked.');}
        const {entries,slot,hash}=checkRoster(snapshot,mint,day.day,when);
        const [time,finalized]=await Promise.all([rpc('getBlockTime',[slot]),rpc('getSlot',[{commitment:'finalized'}])]);
        if(!Number.isSafeInteger(finalized)||slot>finalized||!Number.isSafeInteger(time)||time>when||time<when-90)
          throw new Problem(422,'The snapshot slot is not finalized at the configured cutoff.');
        const {rows}=await ledger.query('INSERT INTO treasure_draws (draw_date,mint,cutoff_at,cutoff_slot,roster_hash,eligible_wallets,source_reference) VALUES ($1,$2,to_timestamp($3),$4,$5,$6,$7) ON CONFLICT (draw_date) DO NOTHING RETURNING '+visible,[day.day,mint,when,slot,hash,JSON.stringify(entries),snapshot.sourceReference]);
        if(!rows.length)throw new Problem(409,'A snapshot is already locked for this draw. Refresh the ledger.');
        return reply(res,201,{mint,prepared:true,draw:rows[0]});
      }
      if(path==='/v1/draw'){
        const {mint,date,hash}=await body(req);
        const day=requireOpen(now,mint);
        if(date!==day.day||typeof hash!=='string'||!(/^[a-f0-9]{64}$/.test(hash)))throw new Problem(409,'Open today’s locked roster first.');
        const client=await ledger.connect();
        try{
          await client.query('BEGIN');
          const {rows:[row]}=await client.query('SELECT eligible_wallets,winner FROM treasure_draws WHERE draw_date=$1 AND mint=$2 AND roster_hash=$3 FOR UPDATE',[date,mint,hash]);
          if(!row||row.winner||!row.eligible_wallets?.length)throw new Problem(409,'No unlocked draw. Refresh the ledger; a picked winner cannot be redrawn.');
          const winner=row.eligible_wallets[randomInt(row.eligible_wallets.length)];
          const {rows}=await client.query('UPDATE treasure_draws SET winner=$2,picked_at=now() WHERE draw_date=$1 RETURNING '+visible,[date,winner]);
          await client.query('COMMIT');
          return reply(res,200,{draw:rows[0]});
        }catch(e){await client.query('ROLLBACK').catch(()=>{});throw e;}finally{client.release();}
      }
      if(path==='/v1/publish'){
        const {date,confirmWinner}=await body(req);
        if(typeof date!=='string'||!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(date)||!isAddress(confirmWinner))throw new Problem(422,'Confirm the winner from the draw ledger.');
        const {rows}=await ledger.query('UPDATE treasure_draws SET published_at=now() WHERE draw_date::text=$1 AND winner=$2 AND published_at IS NULL RETURNING '+visible,[date,confirmWinner]);
        if(!rows.length)throw new Problem(409,'This winner is already public or is not available to publish.');
        return reply(res,200,{draw:rows[0]});
      }
    }catch(e){
      if(!(e instanceof Problem))console.error('Draw API error:',e.code||e.name);
      if(!res.headersSent)reply(res,e instanceof Problem?e.status:503,{error:e instanceof Problem?e.message:'The draw service is temporarily unavailable. Refresh the ledger before retrying.'});
    }
  });
}
if(import.meta.url===new URL(process.argv[1],'file:').href){
  makeApi().listen(process.env.PORT||8787,'0.0.0.0');
}
