import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isAddress, checkMint, roster, pickIndex } from '../raffle/core.mjs';
import { rehearsalSnapshot } from '../scripts/raffle-snapshot.mjs';

const mint = 'So11111111111111111111111111111111111111112';
const pool = '11111111111111111111111111111111';
const program = 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA';
const buyer = 'SysvarRent111111111111111111111111111111111';
const transferred = 'SysvarC1ock11111111111111111111111111111111';
const sold = 'SysvarRecentB1ockHashes11111111111111111111';
const mintData = { owner:program, data:{parsed:{type:'mint',info:{isInitialized:true,decimals:9}}} };

test('address validation checks decoded length; rejects a pool instead of a mint', () => {
  assert.equal(isAddress(mint), true);
  assert.equal(isAddress('1'.repeat(33)),false);
  assert.equal(isAddress('Z'.repeat(32)),false);
  assert.equal(checkMint(mintData).decimals,9);
  assert.throws(()=>checkMint({ ...mintData, data:{parsed:{type:'account'}}}), /not an initialized/);
});
test('intersection rejects transfers-only and sold wallets; deduplicates and applies exclusions', () => {
  const data = {version:1,mint,slot:17,buyers:[buyer,buyer,sold,pool],holders:[
    {wallet:buyer,amount:'1'},{wallet:buyer,amount:'5'},{wallet:sold,amount:'0'},
    {wallet:transferred,amount:'99'},{wallet:pool,amount:'2'}],excluded:[pool]};
  assert.deepEqual(roster(data,mint),[buyer]);
  assert.throws(()=>roster({...data,mint:pool},mint),/matching|checked mint/);
  assert.throws(()=>roster({...data,holders:[{wallet:buyer,amount:'-1'}]},mint),/invalid holder/);
});
test('cryptographic picker drops the modulo-bias tail and refuses empty rosters', () => {
  const words=[4294967295, 4];
  assert.equal(pickIndex(3,{getRandomValues(x){x[0]=words.shift();}}),1);
  assert.equal(words.length,0);
  assert.throws(()=>pickIndex(0), /No eligible/);
});
test('scanner reads finalized rows, checks supply and excludes future buys', async ()=>{
  const row=(pubkey,owner,amount)=>({pubkey,account:{owner:program,data:{parsed:{type:'account',info:{mint,owner,tokenAmount:{amount}}}}}});
  const accountRows=[row(pool,buyer,'6'),row(transferred,transferred,'2')];
  const rpc=async(method,args)=>{
    assert.ok(args.some(a=>a?.commitment==='finalized'));
    if(method==='getAccountInfo') return {value:mintData};
    if(method==='getProgramAccounts') return {context:{slot:18},value:accountRows};
    return {context:{slot:18},value:{amount:'8'}};
  };
  const data={mint,excluded:[],events:[
    {wallet:buyer,pool,signature:'A'.repeat(88),slot:17},
    {wallet:transferred,pool,signature:'B'.repeat(88),slot:19}]};
  assert.deepEqual(roster(await rehearsalSnapshot(rpc,mint,data),mint),[buyer]);
  await assert.rejects(rehearsalSnapshot(async(m,p)=>m==='getTokenSupply'?{context:{slot:18},value:{amount:'9'}}:rpc(m,p),mint,data),/did not reconcile/);
  await assert.rejects(rehearsalSnapshot(async(m,p)=>m==='getProgramAccounts'?{context:{slot:18},value:[accountRows[0],accountRows[0]]}:rpc(m,p),mint,data),/duplicate/);
});
