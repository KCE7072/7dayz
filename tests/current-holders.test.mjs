import test from 'node:test';
import assert from 'node:assert/strict';
import {currentOwners,onCurve,selectWallet} from '../raffle/current-holders.mjs';
const mint='So11111111111111111111111111111111111111112';
const program='TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA';
const holder='11111111111111111111111111111111';
const holder2='SysvarRent111111111111111111111111111111111';
const account=(owner,amount)=>({owner:program,data:{parsed:{type:'account',info:{mint,owner,tokenAmount:{amount}}}}});
const mintAccount=(supply)=>({owner:program,data:{parsed:{type:'mint',info:{isInitialized:true,supply}}}});
const slot=777;
test('one entry per owning address; only accepts a complete same-response balance total',async()=>{
 const rpc=async method=>method==='getAccountInfo'?{value:mintAccount('9')}:
  method==='getTokenLargestAccounts'?{context:{slot},value:[{address:holder},{address:holder2}]}:
  {context:{slot},value:[mintAccount('9'),account(holder,'4'),account(holder,'5')]};
 assert.deepEqual(await currentOwners(mint,rpc),{owners:[holder],slot});
});
test('reject an incomplete top-holder response when full data is not available',async()=>{
 const rpc=async method=>{
  if(method==='getAccountInfo')return {value:mintAccount('9')};
  if(method==='getTokenLargestAccounts')return {context:{slot},value:[{address:holder}]};
  if(method==='getMultipleAccounts')return {context:{slot},value:[mintAccount('9'),account(holder,'7')]};
  throw Error('index not available');
 };
 await assert.rejects(currentOwners(mint,rpc),/No wallet was picked/);
});
test('fall back to reconciled full indexed accounts; ignore zero balances',async()=>{
 const rpc=async(method,args)=>{
   if(method==='getTokenLargestAccounts')throw Error('disabled');
   if(method==='getAccountInfo')return {value:mintAccount('9'),context:{slot}};
   assert.equal(args[1].filters[0].memcmp.bytes,mint);
   return {context:{slot},value:[{pubkey:holder,account:account(holder,'9')},{pubkey:holder2,account:account(holder2,'0')}]};
 };
 assert.deepEqual(await currentOwners(mint,rpc),{owners:[holder],slot});
});
test('curve validation and selection',()=>{
 assert.equal(onCurve(holder),true);
 assert.equal(onCurve('not-a-wallet'),false);
 assert.equal(selectWallet([holder,holder],{getRandomValues(arr){arr[0]=0;}}),holder);
 assert.throws(()=>selectWallet([]),/No current holder/);
});
