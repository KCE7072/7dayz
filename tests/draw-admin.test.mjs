import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {makeApi} from '../draw-api/server.mjs';
import {checkRoster,schedule} from '../draw-api/rules.mjs';
const mint='So11111111111111111111111111111111111111112';
const holderA='11111111111111111111111111111111';
const holderB='TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA';
const at=new Date('2026-12-15T17:05:00Z');
const cutoff=Date.parse('2026-12-15T17:00:00Z')/1000;
const password='local-only-fixture-2856';
const origin='https://7dayz.invalid';
const snapshot={version:1,mint,slot:123,drawDate:'2026-12-15',cutoffUnix:cutoff,sourceReference:'local fixture',coverage:'reviewed-finalized-multi-venue',buyers:[holderA,holderA],holders:[{wallet:holderA,amount:'42'},{wallet:holderB,amount:'42'}],excluded:[]};

test('Tuesday after cutoff opens; before, Wednesday and unset rules do not',()=>{
  assert.deepEqual(schedule(at,'Africa/Lagos','18:00'),{day:'2026-12-15',weekday:'Tue',open:true,elapsed:5});
  assert.equal(schedule(at,'Africa/Lagos','19:00').open,false);
  assert.equal(schedule(new Date('2026-12-16T18:00Z'),'Africa/Lagos','18:00').open,false);
  assert.equal(schedule(new Date('2026-12-19T18:00Z'),'Africa/Lagos','18:00').open,true);
});
test('reviewed snapshot ties the cutoff and hash to eligible buyers who hold',()=>{
  const verified=checkRoster(snapshot,mint,'2026-12-15',cutoff);
  assert.deepEqual(verified.entries,[holderA]);
  assert.equal(verified.hash,checkRoster(snapshot,mint,'2026-12-15',cutoff).hash);
  assert.throws(()=>checkRoster({...snapshot,coverage:'partial'},mint,'2026-12-15',cutoff),/reviewed/);
  assert.throws(()=>checkRoster(snapshot,mint,'2026-12-15',cutoff+1),/cutoff/);
});
test('private operations require a session; origin restrictions and logout are enforced',async t=>{
  const server=makeApi({ALLOWED_ORIGINS:origin,DRAW_ADMIN_PASSWORD:password},{clock:()=>at,db:null});
  server.listen(0,'127.0.0.1');
  t.after(()=>server.close());
  await once(server,'listening');
  const base='http://127.0.0.1:'+server.address().port;
  const req=(path,input,token,originHeader=origin)=>fetch(base+'/v1/'+path,{method:input===undefined?'GET':'POST',headers:{Origin:originHeader,...(input===undefined?{}:{'Content-Type':'application/json'}),...(token?{Authorization:'Bearer '+token}:{})},body:input===undefined?undefined:JSON.stringify(input)});
  for(const action of ['prepare-screenshot','draw','publish'])assert.equal((await req(action,{})).status,401);
  assert.equal((await req('draws')).status,401);
  assert.equal((await req('login',{password},null,'https://example.invalid')).status,403);
  assert.equal((await req('login',{password:'wrong'})).status,401);
  const login=await req('login',{password});assert.equal(login.status,200);assert.equal(login.headers.get('cache-control'),'no-store');
  const {token}=await login.json();
  assert.equal((await req('draws',undefined,token)).status,503);
  assert.equal((await req('logout',{},token)).status,200);
  assert.equal((await req('draws',undefined,token)).status,401);
});

test('screenshot intake rejects shortened addresses, ambiguity and mismatched official CA',async()=>{
  const {findMint,screenshotBytes}=await import('../draw-api/screenshot.mjs');
  assert.equal(findMint('Token CA: '+mint,mint),mint);
  assert.throws(()=>findMint('So1111…1112',mint),/full token CA/);
  assert.throws(()=>findMint(holderB,mint),/does not match/);
  assert.throws(()=>findMint(mint+' '+holderB),/More than one/);
  assert.throws(()=>screenshotBytes('data:image/png;base64,SGVsbG8='),/not a supported/);
  assert.throws(()=>screenshotBytes('data:image/svg+xml;base64,AAAA'),/JPG or PNG/);
});
