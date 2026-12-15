import {apiOrigin} from './api-origin.mjs';
import {isAddress} from './core.mjs';

const form=document.getElementById('mint-form');
const mintInput=document.getElementById('mint');
const button=document.getElementById('check-mint');
const note=document.getElementById('mint-result');
const list=document.getElementById('winner-list');
form.addEventListener('submit',async event=>{
  event.preventDefault();
  if(button.disabled)return;
  list.replaceChildren();
  const mint=mintInput.value.trim();
  if(!isAddress(mint)){note.textContent='Enter the full Solana token CA.';return;}
  note.textContent='Checking the official draw ledger…';
  button.disabled=true;
  try{
    const url=new URL(apiOrigin+'/v1/winners');
    url.searchParams.set('mint',mint);
    const res=await fetch(url,{signal:AbortSignal.timeout(75000),cache:'no-store'});
    if(!res.ok)throw Error();
    const {winners}=await res.json();
    if(!Array.isArray(winners))throw Error();
    for(const row of winners){
      if(!isAddress(row.winner)||!/^\d{4}-\d{2}-\d{2}$/.test(row.date))continue;
      const article=document.createElement('article');article.className='winner-record';
      const title=document.createElement('h3');title.textContent=(list.childElementCount?'Winning wallet · ':'Latest winning wallet · ')+row.date;
      const address=document.createElement('a');address.textContent=row.winner;address.href='https://solscan.io/account/'+row.winner;address.target='_blank';address.rel='noopener noreferrer';
      article.append(title,address);list.append(article);
    }
    note.textContent=list.childElementCount?'':'No winner has been published for this token CA.';
  }catch{note.textContent='Results are temporarily unavailable. Try again shortly.';}
  finally{button.disabled=false;}
});
