import {createServer} from 'node:http';
import {createHash,randomBytes,timingSafeEqual} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import pg from 'pg';
import {isAddress} from '../raffle/core.mjs';
import {Problem,schedule,validWindow} from './rules.mjs';
import {scanHolders,holderPage,rosterHash,randomHolder} from './holder-scan.mjs';
const schema=await readFile(new URL('./schema.sql',import.meta.url),'utf8');
const digest=value=>createHash('sha256').update(value).digest();
const key=value=>digest(value).toString('hex');
const allowedMethods=new Set(['GET /healthz','GET /v1/winners','POST /v1/login','POST /v1/logout','GET /v1/draws','POST /v1/scan','GET /v1/holders','POST /v1/publish']);
const visible='draw_date::text AS date, mint, cutoff_at, cutoff_slot::text AS slot, roster_hash, jsonb_array_length(eligible_wallets) AS eligible, winner, picked_at, published_at';
const storageMissing=()=>new Problem(503,'The draw ledger is not connected.');

export function makeApi(env=process.env,{clock=()=>new Date(),fetcher=fetch,scanner=scanHolders,db=env.DATABASE_URL?new pg.Pool({connectionString:env.DATABASE_URL,max:4,connectionTimeoutMillis:5500,statement_timeout:12000}):null}={}){
  const origins=new Set((env.ALLOWED_ORIGINS||'').split(',').map(v=>v.trim()).filter(Boolean));
  const pw=typeof env.DRAW_ADMIN_PASSWORD==='string'&&env.DRAW_ADMIN_PASSWORD.length>=20?digest(env.DRAW_ADMIN_PASSWORD):null;
  const rules=validWindow(env);
  const official=isAddress(env.OFFICIAL_MINT)?env.OFFICIAL_MINT:null;
  const scans=new Map();
  let scanning=false;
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
      if(path==='/v1/logout'){sessions.delete(id);scans.delete(id);return reply(res,200,{ok:true});}
      if(path==='/v1/holders'){
        const scan=scans.get(id);
        if(!scan||scan.id!==url.searchParams.get('scanId')||scan.expires<=now.getTime())throw new Problem(410,'This holder list expired. Scan the CA again.');
        const page=url.searchParams.get('page');
        if(!/^\d{1,5}$/.test(page??''))throw new Problem(400,'That page is not available.');
        return reply(res,200,holderPage(scan,Number(page)));
      }
      const ledger=await storage();
      if(path==='/v1/draws'){
        const day=rules?schedule(now,rules.zone,rules.cutoff):null;
        const {rows}=await ledger.query('SELECT '+visible+' FROM treasure_draws ORDER BY draw_date DESC LIMIT 20');
        return reply(res,200,{draws:rows,day,enabled:!!rules,officialMint:official,zone:rules?.zone,cutoff:rules?.cutoff});
      }
      if(path==='/v1/scan'){
        const {mint}=await body(req);
        if(!isAddress(mint))throw new Problem(400,'Enter a full Solana token CA, not a wallet or pool address.');
        if(scanning)throw new Problem(429,'A holder scan is already running. Try again in a moment.');
        scanning=true;
        try{
          const day=rules?schedule(now,rules.zone,rules.cutoff):null;
          const officialDraw=mint===official&&!!day?.open;
          if(officialDraw){
            const {rows:[prior]}=await ledger.query('SELECT '+visible+' FROM treasure_draws WHERE draw_date=$1',[day.day]);
            if(prior){
              if(prior.mint!==mint||!prior.winner)throw new Problem(409,'Today already has a locked record. No replacement draw was created.');
              return reply(res,200,{draw:prior,message:'Today’s winner is already locked in the draw ledger. No reroll was made.'});
            }
          }
          const when=officialDraw?Math.floor(now.getTime()/60000)*60-day.elapsed*60:undefined;
          const snapshot=await scanner(mint,{env,fetcher,official:officialDraw,notBefore:when,exclude:mint===official});
          const next=clock();
          let draw,message;
          if(officialDraw){
            if(schedule(next,rules.zone,rules.cutoff).day!==day.day)throw new Problem(409,'The draw window changed while scanning. Nothing was picked.');
            const winner=randomHolder(snapshot.holders);
            const {rows:[saved]}=await ledger.query('INSERT INTO treasure_draws (draw_date,mint,cutoff_at,cutoff_slot,roster_hash,eligible_wallets,source_reference,winner,picked_at) VALUES ($1,$2,to_timestamp($3),$4,$5,$6,$7,$8,now()) ON CONFLICT (draw_date) DO NOTHING RETURNING '+visible,[day.day,mint,when,snapshot.slot,rosterHash(mint,snapshot),JSON.stringify(snapshot.holders.map(r=>r.wallet)),'finalized-solana-current-holders-v1',winner]);
            draw=saved;
            if(!draw){
              const {rows:[winnerRow]}=await ledger.query('SELECT '+visible+' FROM treasure_draws WHERE draw_date=$1 AND mint=$2',[day.day,mint]);
              if(!winnerRow?.winner)throw new Problem(409,'Today already has a locked record. No replacement draw was created.');
              return reply(res,200,{draw:winnerRow,message:'Today’s winner is already locked in the draw ledger. No reroll was made.'});
            }
            message='Winner added to the draw ledger. Approve it there to make the address public.';
          }else if(official&&mint===official){
            message=rules?'Official draws run on Tuesdays and Saturdays after the configured start time. No winner was picked.':'Official draw setup is incomplete. No winner was picked.';
          }else{
            message=official?'Holder lookup only. This CA is not the official 7DayZ token. No winner was picked.':'Holder lookup only. The official 7DayZ CA hasn’t been configured. No winner was picked.';
          }
          for(const [session,item] of scans)if(item.expires<=next.getTime())scans.delete(session);
          if(scans.size>=6&&!scans.has(id))scans.delete(scans.keys().next().value);
          const scan={...snapshot,id:randomBytes(16).toString('hex'),mint,expires:next.getTime()+10*60e3};
          scans.set(id,scan);
          return reply(res,draw?201:200,{...holderPage(scan,0),draw,message});
        }finally{scanning=false;}
      }
      if(path==='/v1/publish'){
        const {date,confirmWinner}=await body(req);
        if(typeof date!=='string'||!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(date)||!isAddress(confirmWinner))throw new Problem(422,'Confirm the winner from the draw ledger.');
        if(!official)throw new Problem(409,'Set the official 7DayZ CA before approving winners.');
        const {rows}=await ledger.query('UPDATE treasure_draws SET published_at=now() WHERE draw_date::text=$1 AND winner=$2 AND mint=$3 AND published_at IS NULL RETURNING '+visible,[date,confirmWinner,official]);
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
