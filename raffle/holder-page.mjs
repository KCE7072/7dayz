import {currentOwners,selectWallet} from './current-holders.mjs';
const form=document.querySelector('#mint-form'),input=document.querySelector('#mint'),
 button=document.querySelector('#check-mint'),status=document.querySelector('#mint-result'),
 holder=document.querySelector('#holder-card'),address=document.querySelector('#holder-address');
let active;
input.addEventListener('input',()=>{active?.abort();active=null;button.disabled=false;status.textContent='';holder.hidden=true;});
form.addEventListener('submit',async e=>{
 e.preventDefault();
 active?.abort();
 const check=new AbortController();
 active=check;
 button.disabled=true;holder.hidden=true;
 status.textContent='Checking current Solana holders…';
 const rpc=async(method,params)=>{
   const urls=['https://solana-rpc.publicnode.com/','https://solana-mainnet.gateway.tatum.io/'];
   for(const url of urls){
     if(check.signal.aborted)break;
     try {
       const response=await fetch(url,{
         method:'POST',signal:AbortSignal.any([check.signal,AbortSignal.timeout(7500)]),
         headers:{'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params})
       });
       const payload=await response.json();
       if(response.ok&&!payload.error&&payload.result)return payload.result;
     }catch{}
   }
   throw Error('Solana data is unavailable right now. Try again shortly.');
 };
 try{
   const {owners,slot}=await currentOwners(input.value.trim(),rpc);
   if(active!==check||check.signal.aborted)return;
   const wallet=selectWallet(owners);
   address.textContent=wallet;
   address.href='https://explorer.solana.com/address/'+wallet;
   holder.hidden=false;
   status.textContent='Based on finalized Solana balances at slot '+slot.toLocaleString()+'.';
 }catch(err){
   if(active===check)status.textContent=err instanceof TypeError||err.name==='TimeoutError' ?
     'Could not reach Solana. Try again shortly.' : err.message;
 }finally{if(active===check)button.disabled=false;}
});
