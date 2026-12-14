import {checkMint,isAddress} from './core.mjs';
const form=document.querySelector('#mint-form'), input=document.querySelector('#mint'),
  button=document.querySelector('#check-mint'), status=document.querySelector('#mint-result');
let request;
input.addEventListener('input',()=>{request?.abort();button.disabled=false;status.textContent='';});
form.addEventListener('submit',async e=>{
  e.preventDefault();
  const mint=input.value.trim();
  if(!isAddress(mint)){status.textContent='Enter a valid 32-byte Solana mint address.';return;}
  request?.abort();
  const current=new AbortController();
  request=current;
  const timer=setTimeout(()=>current.abort(),10000);
  button.disabled=true;
  status.textContent='Checking Solana mainnet…';
  try {
    const response=await fetch('https://solana-rpc.publicnode.com/',{
      method:'POST',signal:current.signal,headers:{'Content-Type':'application/json'},
      body:JSON.stringify({jsonrpc:'2.0',id:1,method:'getAccountInfo',
        params:[mint,{encoding:'jsonParsed',commitment:'finalized'}]})
    });
    const data=await response.json();
    if(!response.ok||data.error||!data.result||!Object.hasOwn(data.result,'value')) throw new Error('rpc');
    let valid=false;
    try {checkMint(data.result.value);valid=true;} catch {}
    if(request===current&&!current.signal.aborted) status.textContent=valid ?
      'Valid Solana token mint. This lookup does not verify it as the official 7DayZ mint.' :
      'This address is not an initialized token mint on Solana mainnet. Check that you did not paste a pool address.';
  } catch {
    if(request===current&&input.value.trim()===mint) status.textContent='Solana could not complete the lookup. Try again shortly.';
  } finally {
    clearTimeout(timer);
    if(request===current) button.disabled=false;
  }
});
