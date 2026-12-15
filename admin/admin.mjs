import {apiOrigin} from '../raffle/api-origin.mjs';
import {isAddress} from '../raffle/core.mjs';

const get=id=>document.getElementById(id);
let token='',busy=false,active=false,listPage=null;
function status(message='',error=false){get('status').textContent=message;get('status').classList.toggle('error',error);}
function setActive(state){active=state;get('login').hidden=state;get('dashboard').hidden=!state;if(!state){token='';get('draws').replaceChildren();get('prepare-form').reset();clearScan();}}
async function request(path,input){
  const headers=token?{Authorization:'Bearer '+token}:{};
  const res=await fetch(apiOrigin+'/v1/'+path,{method:input===undefined?'GET':'POST',headers:input===undefined?headers:{...headers,'Content-Type':'application/json'},body:input===undefined?undefined:JSON.stringify(input),signal:AbortSignal.timeout(75000),cache:'no-store'});
  const data=await res.json().catch(()=>({}));
  if(res.status===401&&token)setActive(false);
  if(!res.ok)throw Error(data.error||'The draw service is unavailable. Try again shortly.');
  return data;
}
function button(label,handler){const el=document.createElement('button');el.type='button';el.textContent=label;el.className='primary';el.addEventListener('click',e=>run(()=>handler(e)));return el;}
function render(s){
  get('schedule').textContent=s.enabled?('Tuesdays & Saturdays · '+s.cutoff+' '+s.zone+' · '+(s.day.open?'Today’s draw is open':'Outside the draw window')):'Draw setup is not complete.';
  get('draws').replaceChildren();
  if(!s.draws.length){
    const empty=document.createElement('div'),mark=document.createElement('span'),title=document.createElement('strong'),info=document.createElement('small');
    empty.className='empty-ledger';mark.textContent='◇';mark.setAttribute('aria-hidden','true');title.textContent='No winners yet';info.textContent='A saved winner will appear here, ready for review.';empty.append(mark,title,info);get('draws').append(empty);return;
  }
  for(const d of s.draws){
    const item=document.createElement('article');item.className='record';
    const head=document.createElement('h3');head.textContent=d.date+' · '+(d.published_at?'Published':d.winner?'Draft winner':'Roster locked');
    const meta=document.createElement('p');meta.textContent=d.eligible+' eligible wallet'+(d.eligible===1?'':'s')+' · Finalized slot '+d.slot;
    const hash=document.createElement('small');hash.textContent='Roster hash: '+d.roster_hash;
    item.append(head,meta,hash);
    if(d.winner){const wallet=document.createElement('p');const code=document.createElement('code');code.textContent=d.winner;wallet.append(code);item.append(wallet);}
    if(d.winner&&!d.published_at)item.append(button('Publish winner',async()=>{
      if(!window.confirm('Make this address public? '+d.winner))return;
      await request('publish',{date:d.date,confirmWinner:d.winner});
      await refresh();status('Winner published on the public results page.');
    }));
    get('draws').append(item);
  }
}
async function refresh(){render(await request('draws'));}
async function run(fn){
  if(busy)return;
  busy=true;status();document.querySelectorAll('button').forEach(b=>b.disabled=true);
  try{await fn();}
  catch(e){status(e.name==='TypeError'||e.name==='TimeoutError'?'Could not reach the draw service. Refresh the ledger before retrying.':e.message,true);}
  finally{busy=false;document.querySelectorAll('button').forEach(b=>b.disabled=false);pageButtons();}
}
get('login-form').addEventListener('submit',e=>{
  e.preventDefault();run(async()=>{
    const password=get('password').value;get('password').value='';
    const response=await request('login',{password});token=response.token;setActive(true);await refresh();
  });
});
get('refresh').addEventListener('click',()=>run(refresh));
get('logout').addEventListener('click',()=>run(async()=>{try{await request('logout',{});}finally{setActive(false);status('Signed out.');}}));
function clearScan(){
  listPage=null;
  get('scan-result').hidden=true;
  get('preview-winner').hidden=true;
  get('preview-address').textContent='';
  get('holder-list').replaceChildren();
}
function pageButtons(){
  get('holder-pagination').hidden=!listPage||listPage.total<=listPage.pageSize;
  get('prev-list').disabled=!listPage||listPage.page===0;
  get('next-list').disabled=!listPage||(listPage.page+1)*listPage.pageSize>=listPage.total;
}
function amount(raw,decimals){
  const s=raw.padStart(decimals+1,'0');
  if(!decimals)return s;
  const tail=s.slice(-decimals).replace(/0+$/,'');
  return s.slice(0,-decimals)+(tail?'.'+tail:'');
}
function showHolders(data){
  listPage=data;
  get('scan-result').hidden=false;
  const first=data.page*data.pageSize+1,last=first+data.holders.length-1;
  get('scan-summary').textContent=String(data.total)+' wallet'+(data.total===1?'':'s')+' · Finalized slot '+data.slot+' · Showing '+first+'–'+last;
  get('holder-list').replaceChildren();
  for(const h of data.holders){
    const li=document.createElement('li'),link=document.createElement('a'),bal=document.createElement('span');
    link.href='https://solscan.io/account/'+h.wallet;
    link.target='_blank';link.rel='noopener noreferrer';link.textContent=h.wallet;
    bal.className='holder-balance';bal.textContent=amount(h.amount,data.decimals)+' tokens';
    li.append(link,bal);get('holder-list').append(li);
  }
  pageButtons();
}
function openPage(delta){
  if(!listPage)return;
  run(async()=>showHolders(await request('holders?'+new URLSearchParams({scanId:listPage.scanId,page:String(listPage.page+delta)}))));
}
get('prev-list').addEventListener('click',()=>openPage(-1));
get('next-list').addEventListener('click',()=>openPage(1));
get('prepare-form').addEventListener('submit',e=>{
  e.preventDefault();run(async()=>{
    if(!active)return;
    clearScan();
    const mint=get('mint').value.trim();
    if(!isAddress(mint))throw Error('Paste the full Solana token CA.');
    status('Checking finalized holders on Solana…');
    const answer=await request('scan',{mint});
    if(answer.holders){
      showHolders(answer);
      get('scan-message').textContent=answer.message;
      if(answer.previewWinner){get('preview-winner').hidden=false;get('preview-address').textContent=answer.previewWinner;}
      status();
    }else status(answer.message);
    if(answer.draw)await refresh();
  });
});
