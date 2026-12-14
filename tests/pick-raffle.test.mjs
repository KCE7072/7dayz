import assert from 'node:assert/strict';
import {test} from 'node:test';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {prepare,drawOnce} from '../scripts/pick-raffle-wallet.mjs';
const mint='So11111111111111111111111111111111111111112',eligible='SysvarRent111111111111111111111111111111111',other='11111111111111111111111111111111';
test('only verified buyers who still hold enter; prepare is stable',()=>{
 const snapshot={version:1,mint,slot:500,buyers:[eligible,eligible],holders:[{wallet:other,amount:'7'},{wallet:eligible,amount:'3'}],excluded:[]};
 const p=prepare(JSON.stringify(snapshot),mint);
 assert.deepEqual(p.entries,[eligible]);
 assert.equal(p.hash,prepare(JSON.stringify({...snapshot,holders:[...snapshot.holders].reverse()}),mint).hash);
 assert.throws(()=>prepare(JSON.stringify({...snapshot,buyers:[]}),mint),/No eligible/);
});
test('one result per draw ID; mismatched commitments never select',async()=>{
 const p=prepare(JSON.stringify({version:1,mint,slot:500,buyers:[eligible],holders:[{wallet:eligible,amount:'1'}],excluded:[]}),mint);
 const dir=await mkdtemp(join(tmpdir(),'7dayz-test-'));
 try{
   let selections=0;
   const pick=()=>{selections++;return 0;};
   await assert.rejects(drawOnce(dir,'first-draw',p,'wrong',pick),/does not match/);
   const jobs=await Promise.allSettled([drawOnce(dir,'first-draw',p,p.hash,pick),drawOnce(dir,'first-draw',p,p.hash,pick)]);
   assert.equal(selections,1);
   assert.equal(jobs.filter(x=>x.status==='fulfilled').length,1);
   assert.equal(JSON.parse(await readFile(join(dir,'first-draw.json'),'utf8')).selectedWallet,eligible);
 }finally{await rm(dir,{recursive:true,force:true});}
});
