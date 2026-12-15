import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {makeServer} from './server.mjs';
import {units,alias,observed,transaction,observations} from './validate.mjs';
test('precision, alias validation and idempotent history keys',()=>{
 assert.equal(units('1000.05'),'100005');assert.throws(()=>alias('07087654321'));assert.throws(()=>units('1e6'));
 assert.throws(()=>observed('2026-11-31T12:00:00Z'));
 const x={account:'CR-01',at:'2026-11-16T14:19:03+01:00',amount:'1000',side:'deposit',status:'completed'};
 assert.equal(transaction(x).id,transaction({...x,status:'pending'}).id);
 const obs=observations({account:'CR-01',rows:[{siteTime:'11/16/2026 02:19:03 PM',amount:'1000',side:'deposit',status:'completed'}]});
 assert.equal(obs.rows[0].at,'2026-11-16T14:19:03.000Z');assert.equal(obs.rows[0].siteTime,'11/16/2026 02:19:03 PM');
});
test('unauthorized and cross-origin ledger requests are denied',async t=>{
 const pw='local-fixture-passphrase-only';
 const db={query:async()=>({rows:[]})};
 const app=makeServer({LEDGER_PASSWORD:pw},{secure:false,db});app.listen(0,'127.0.0.1');t.after(()=>app.close());await once(app,'listening');
 const base='http://127.0.0.1:'+app.address().port;
 assert.equal((await fetch(base+'/api/ledger')).status,401);
 const request=(p,data,origin=base,cookie)=>fetch(base+p,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json',...(cookie?{cookie}:{})},body:JSON.stringify(data)});
 assert.equal((await request('/api/login',{password:pw},'http://example.invalid')).status,403);
 const login=await request('/api/login',{password:pw});assert.equal(login.status,200);
 const header=login.headers.get('set-cookie');assert.match(header,/HttpOnly/);assert.match(header,/SameSite=Strict/);
 const cookie=header.split(';')[0];
 assert.deepEqual(await (await fetch(base+'/api/ledger',{headers:{cookie}})).json(),{accounts:[],balances:[],totals:[],history:[],more:false});
 assert.equal((await request('/api/balance',{account:'07087654321'},base,cookie)).status,422);
 assert.equal((await request('/api/logout',{},base,cookie)).status,200);
 assert.equal((await fetch(base+'/api/ledger',{headers:{cookie}})).status,401);
});
