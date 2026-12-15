const $=id=>document.getElementById(id);
let side='deposit',offset=0,account='all',active=false;
const wat=new Intl.DateTimeFormat('en-NG',{timeZone:'Africa/Lagos',dateStyle:'medium',timeStyle:'short'});
const waf=()=>new Date(Date.now()+3600e3).toISOString().slice(0,16);
for(const id of ['balance-form','history-form'])$(id).elements.at.value=waf();
function fmt(n,cash=false){
  if(n===null||n===undefined)return '—';
  const units=BigInt(n),frac=String(units%100n).padStart(2,'0');
  const whole=(units/100n).toLocaleString('en-NG');return (cash?'₦':'')+whole+(cash||frac!=='00'?'.'+frac:'');
}
function msg(text='',error=false){const p=$(active?'notice':'login-note');p.textContent=text;p.classList.toggle('error',error);}
function ui(state){active=state;$('login').hidden=state;$('desk').hidden=!state;$('logout').hidden=!state;if(!state){$('balances').replaceChildren();$('history').replaceChildren();$('account-view').replaceChildren(new Option('All logged accounts','all'));for(const k of ['cash','points','deposits','withdrawals'])$(k).textContent='—';}}
async function req(path,data){
  const result=await fetch('/api/'+path,{method:data===undefined?'GET':'POST',credentials:'same-origin',headers:data===undefined?{}:{'Content-Type':'application/json'},body:data===undefined?undefined:JSON.stringify(data),cache:'no-store',signal:AbortSignal.timeout(25000)});
  if(result.status===401&&active)ui(false);
  const response=await result.json().catch(()=>({}));if(!result.ok)throw Error(response.error||'Could not reach the ledger.');return response;
}
function out(container,title,detail){
  const line=document.createElement('article');line.className='record';
  const b=document.createElement('b'),p=document.createElement('p');b.textContent=title;p.textContent=detail;line.append(b,p);container.append(line);
}
function render(data){
  $('account-view').replaceChildren(new Option('All logged accounts','all'),...data.accounts.map(x=>new Option(x,x)));
  $('account-view').value=account;
  const balances=data.balances;
  $('cash').textContent=balances.some(x=>x.cash_kobo!==null)?fmt(balances.filter(x=>x.cash_kobo!==null).reduce((n,x)=>n+BigInt(x.cash_kobo),0n),true):'—';
  $('points').textContent=balances.some(x=>x.points_units!==null)?fmt(balances.filter(x=>x.points_units!==null).reduce((n,x)=>n+BigInt(x.points_units),0n)):'—';
  $('deposits').textContent=fmt(data.totals.find(x=>x.side==='deposit')?.total,true);
  $('withdrawals').textContent=fmt(data.totals.find(x=>x.side==='withdrawal')?.total,true);
  $('balances').replaceChildren();$('history').replaceChildren();
  if(!balances.length)out($('balances'),'No balances recorded','Add a timestamped snapshot below.');
  for(const b of balances)out($('balances'),b.account+' · '+b.source,'Cash '+fmt(b.cash_kobo,true)+' · Points '+fmt(b.points_units)+' · '+wat.format(new Date(b.observed_at))+' WAT');
  if(!data.history.length)out($('history'),'No '+(side==='deposit'?'deposit':'withdrawal')+' entries in this view','Use the history form to add a record.');
  for(const h of data.history)out($('history'),h.account+' · '+fmt(h.amount_kobo,true)+' · '+h.status,(h.site_time?h.site_time+' (site time, timezone unverified)':wat.format(new Date(h.occurred_at))+' WAT')+' · '+h.source);
  $('deposit-tab').setAttribute('aria-pressed',String(side==='deposit'));
  $('withdrawal-tab').setAttribute('aria-pressed',String(side==='withdrawal'));
  $('pages').hidden=!data.more&&offset===0;$('prev').disabled=offset===0;$('next').disabled=!data.more;$('page').textContent='Page '+(offset/40+1);
}
async function refresh(){render(await req('ledger?'+new URLSearchParams({account,side,offset:String(offset)})));}
let busy=false;
async function action(fn){if(busy)return;busy=true;msg();try{await fn();}catch(e){msg(e.message,true);}finally{busy=false;}}
$('login-form').addEventListener('submit',e=>{e.preventDefault();action(async()=>{const fields=e.target.elements;const password=fields.password.value;fields.password.value='';await req('login',{password});ui(true);await refresh();});});
$('logout').addEventListener('click',()=>action(async()=>{await req('logout',{});ui(false);msg('Signed out.');}));
for(const [id,path] of [['balance-form','balance'],['history-form','history']]){
  $(id).addEventListener('submit',e=>{e.preventDefault();action(async()=>{const b=Object.fromEntries(new FormData(e.target));b.at+=':00+01:00';await req(path,b);if(path==='history'){side=b.side;offset=0;}await refresh();msg('Private record saved.');});});
}
$('account-view').addEventListener('change',e=>action(async()=>{account=e.target.value;offset=0;await refresh();}));
for(const el of ['deposit','withdrawal'])$(el+'-tab').addEventListener('click',()=>action(async()=>{side=el;offset=0;await refresh();}));
$('prev').addEventListener('click',()=>action(async()=>{offset=Math.max(0,offset-40);await refresh();}));
$('next').addEventListener('click',()=>action(async()=>{offset+=40;await refresh();}));
req('ledger?account=all&side=deposit').then(v=>{ui(true);render(v);}).catch(()=>{});
