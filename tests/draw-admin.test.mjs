import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {makeApi} from '../draw-api/server.mjs';
import {checkRoster,schedule} from '../draw-api/rules.mjs';
const mint='So11111111111111111111111111111111111111112';
const holderA='11111111111111111111111111111111';
const holderB='TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA';
const at=new Date('2026-12-19T17:05:00Z');
const cutoff=Date.parse('2026-12-19T17:00:00Z')/1000;
const password='local-only-fixture-2856';
const origin='https://7dayz.invalid';
const snapshot={version:1,mint,slot:123,drawDate:'2026-12-19',cutoffUnix:cutoff,sourceReference:'local fixture',coverage:'reviewed-finalized-multi-venue',buyers:[holderA,holderA],holders:[{wallet:holderA,amount:'42'},{wallet:holderB,amount:'42'}],excluded:[]};

test('only Saturday in the configured timezone at or after cutoff opens',()=>{
  assert.deepEqual(schedule(at,'Africa/Lagos','18:00'),{day:'2026-12-19',weekday:'Sat',open:true,elapsed:5});
  assert.equal(schedule(at,'Africa/Lagos','19:00').open,false);
  assert.equal(schedule(new Date('2026-12-19T17:00Z'),'Africa/Lagos','18:00').open,true);
  assert.equal(schedule(new Date('2026-12-19T17:00Z'),'America/Los_Angeles','18:00').open,false);
  assert.equal(schedule(new Date('2026-12-15T18:00Z'),'Africa/Lagos','18:00').open,false);
  assert.equal(schedule(new Date('2026-12-20T18:00Z'),'Africa/Lagos','18:00').open,false);
});
test('reviewed snapshot ties the cutoff and hash to eligible buyers who hold',()=>{
  const verified=checkRoster(snapshot,mint,'2026-12-19',cutoff);
  assert.deepEqual(verified.entries,[holderA]);
  assert.equal(verified.hash,checkRoster(snapshot,mint,'2026-12-19',cutoff).hash);
  assert.throws(()=>checkRoster({...snapshot,coverage:'partial'},mint,'2026-12-19',cutoff),/reviewed/);
  assert.throws(()=>checkRoster(snapshot,mint,'2026-12-19',cutoff+1),/cutoff/);
});
test('private operations require a session; origin restrictions and logout are enforced',async t=>{
  const server=makeApi({ALLOWED_ORIGINS:origin,DRAW_ADMIN_PASSWORD:password},{clock:()=>at,db:null});
  server.listen(0,'127.0.0.1');
  t.after(()=>server.close());
  await once(server,'listening');
  const base='http://127.0.0.1:'+server.address().port;
  const req=(path,input,token,originHeader=origin)=>fetch(base+'/v1/'+path,{method:input===undefined?'GET':'POST',headers:{Origin:originHeader,...(input===undefined?{}:{'Content-Type':'application/json'}),...(token?{Authorization:'Bearer '+token}:{})},body:input===undefined?undefined:JSON.stringify(input)});
  for(const action of ['scan','publish'])assert.equal((await req(action,{})).status,401);
  assert.equal((await req('draws')).status,401);
  assert.equal((await req('login',{password},null,'https://example.invalid')).status,403);
  assert.equal((await req('login',{password:'wrong'})).status,401);
  const login=await req('login',{password});assert.equal(login.status,200);assert.equal(login.headers.get('cache-control'),'no-store');
  const {token}=await login.json();
  assert.equal((await req('draws',undefined,token)).status,503);
  assert.equal((await req('logout',{},token)).status,200);
  assert.equal((await req('draws',undefined,token)).status,401);
});

test('CA scan picks the only eligible holder once and hides it until publication',async t=>{
  let row,scans=0,now=new Date('2026-12-15T17:05:00Z');
  const ledger={async query(sql,args){
    if(sql.includes('CREATE TABLE'))return {rows:[]};
    if(sql.startsWith('INSERT')){
      assert.equal(row,undefined);
      assert.equal(args[7],holderA);
      row={date:args[0],mint:args[1],winner:args[7],eligible:1,slot:String(args[3]),published_at:null};
      return {rows:[row]};
    }
    if(sql.startsWith('UPDATE')){
      assert.deepEqual(args,['2026-12-19',holderA,mint]);
      row={...row,published_at:at.toISOString()};
      return {rows:[row]};
    }
    if(sql.includes('published_at IS NOT NULL'))return {rows:row?.published_at?[row]:[]};
    return {rows:row?[row]:[]};
  }};
  const env={ALLOWED_ORIGINS:origin,DRAW_ADMIN_PASSWORD:password,OFFICIAL_MINT:mint,DRAW_TIME_ZONE:'Africa/Lagos',DRAW_CUTOFF:'18:00',SOLANA_RPC_URL:'https://example.invalid',DRAW_RULES_APPROVED:'yes'};
  const server=makeApi(env,{clock:()=>now,db:ledger,scanner:async(_mint,opts)=>{
    if(now===at){assert.equal(opts.official,true);assert.equal(opts.notBefore,cutoff);scans++;}
    else {assert.equal(opts.official,false);assert.equal(opts.notBefore,undefined);}
    return {holders:[{wallet:holderA,amount:'42'}],slot:123,decimals:2};
  }});
  server.listen(0,'127.0.0.1');t.after(()=>server.close());await once(server,'listening');
  const base='http://127.0.0.1:'+server.address().port+'/v1/';
  async function hit(path,{data,token}={}){
    return fetch(base+path,{method:data?'POST':'GET',headers:{Origin:origin,...(data?{'Content-Type':'application/json'}:{}),...(token?{Authorization:'Bearer '+token}:{})},body:data?JSON.stringify(data):undefined});
  }
  const {token}=await (await hit('login',{data:{password}})).json();
  const closed=await hit('scan',{data:{mint},token});
  assert.equal(closed.status,200);
  const lookup=await closed.json();
  assert.match(lookup.message,/Saturdays only/);
  assert.equal(lookup.draw,undefined);
  assert.equal(row,undefined);
  now=at;
  const saturdayLogin=await hit('login',{data:{password}});
  const {token:saturdayToken}=await saturdayLogin.json();
  const resp=await hit('scan',{data:{mint},token:saturdayToken});assert.equal(resp.status,201);
  const scan=await resp.json();assert.equal(scan.draw.winner,holderA);assert.equal(scan.holders[0].amount,'42');
  assert.deepEqual((await (await hit('holders?scanId='+scan.scanId+'&page=0',{token:saturdayToken})).json()).holders,scan.holders);
  const retry=await (await hit('scan',{data:{mint},token:saturdayToken})).json();assert.equal(retry.draw.winner,holderA);assert.equal(scans,1);
  assert.deepEqual((await (await hit('winners?mint='+mint)).json()).winners,[]);
  const pub=await hit('publish',{data:{date:'2026-12-19',confirmWinner:holderA},token:saturdayToken});assert.equal(pub.status,200);
  assert.equal((await (await hit('winners?mint='+mint)).json()).winners[0].winner,holderA);
});
test('another token never gets an official pick or crew approval without a configured official CA',async t=>{
  const ledger={async query(sql){assert.match(sql,/CREATE TABLE/);return {rows:[]};}};
  const server=makeApi({DRAW_ADMIN_PASSWORD:password},{clock:()=>at,db:ledger,scanner:async()=>({holders:[{wallet:holderA,amount:'100'}],slot:123,decimals:2})});
  server.listen(0,'127.0.0.1');t.after(()=>server.close());await once(server,'listening');
  const base='http://127.0.0.1:'+server.address().port+'/v1/';
  const post=(path,body,token)=>fetch(base+path,{method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body)});
  const {token}=await (await post('login',{password})).json();
  const data=await (await post('scan',{mint},token)).json();
  assert.equal(data.holders[0].wallet,holderA);
  assert.match(data.message,/No winner was picked/);
  assert.equal(data.draw,undefined);
  assert.equal(data.previewWinner,undefined);
  assert.equal((await post('publish',{date:'2026-12-19',confirmWinner:holderA},token)).status,409);
});
