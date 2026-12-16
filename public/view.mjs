const $=id=>document.getElementById(id);
let side='deposit',offset=0,account='all',active=false,edit=null,state=null;
const labels=new Map();
const wat=new Intl.DateTimeFormat('en-NG',{timeZone:'Africa/Lagos',dateStyle:'medium',timeStyle:'short'});
const waf=()=>new Date(Date.now()+3600e3).toISOString().slice(0,16);
for(const id of ['balance-form','history-form'])$(id).elements.at.value=waf();
function fmt(n,cash=false){
  if(n===null||n===undefined)return '—';
  const units=BigInt(n),frac=String(units%100n).padStart(2,'0');
  const whole=(units/100n).toLocaleString('en-NG');return (cash?'₦':'')+whole+(cash||frac!=='00'?'.'+frac:'');
}
function msg(text='',error=false){const p=$(active?'notice':'login-note');p.textContent=text;p.classList.toggle('error',error);}
function ui(mode){active=mode;$('login').hidden=mode;$('desk').hidden=!mode;$('logout').hidden=!mode;if(!mode){state=null;edit=null;account='all';side='deposit';offset=0;labels.clear();$('manage').open=false;$('edit-form').hidden=true;$('manage-note').textContent='';$('check-summary').replaceChildren();for(const f of document.querySelectorAll('#manage form'))f.reset();for(const s of document.querySelectorAll('.account-input'))s.replaceChildren();$('edit-fields').replaceChildren();$('balances').replaceChildren();$('history').replaceChildren();$('account-view').replaceChildren(new Option('All accounts','all'));for(const k of ['cash','points','deposits','withdrawals'])$(k).textContent='—';}}
async function req(path,data){
  const result=await fetch('/api/'+path,{method:data===undefined?'GET':'POST',credentials:'same-origin',headers:data===undefined?{}:{'Content-Type':'application/json'},body:data===undefined?undefined:JSON.stringify(data),cache:'no-store',signal:typeof AbortSignal.timeout==='function'?AbortSignal.timeout(path==='login'?65000:25000):undefined});
  if(result.status===401&&active)ui(false);
  const response=await result.json().catch(()=>({}));if(!result.ok)throw Error(response.error||'Could not reach the ledger.');return response;
}
function out(container,title,detail,onEdit){
  const line=document.createElement('article');line.className='record';
  const b=document.createElement('b'),p=document.createElement('p');b.textContent=title;p.textContent=detail;const copy=document.createElement('div');copy.append(b,p);line.append(copy);
  if(onEdit){const btn=document.createElement('button');btn.type='button';btn.textContent='Edit';btn.setAttribute('aria-label','Edit '+title);btn.addEventListener('click',onEdit);line.append(btn);}container.append(line);
}
function name(id){const digits=labels.get(id);return digits?'Phone •••• '+digits+(Array.from(labels.values()).filter(x=>x===digits).length>1?' · '+id:''):id;}
function render(data){
  state=data;
  labels.clear();for(const p of data.profiles)labels.set(p.account,p.phone_tail);
  const n=Array.from({length:999},(_,i)=>'CR-'+String(i+1).padStart(2,'0')).find(x=>!data.accounts.includes(x));
  for(const s of document.querySelectorAll('.account-input')){
    const previous=s.value;
    s.replaceChildren(...data.accounts.map(x=>new Option(name(x),x)));
    if(s.form.id==='profile-form'&&n)s.add(new Option('Add an account',n));
    if([...s.options].some(o=>o.value===previous))s.value=previous;
    else if(account!=='all'&&data.accounts.includes(account))s.value=account;
    for(const b of s.form.querySelectorAll('button[type=submit],button:not([type])'))b.disabled=!s.value;
  }
  renderChecks();
  $('account-view').replaceChildren(new Option('All accounts','all'),...data.accounts.map(x=>new Option(name(x),x)));
  $('account-view').value=account;
  const balances=data.balances;
  $('cash').textContent=balances.some(x=>x.cash_kobo!==null)?fmt(balances.filter(x=>x.cash_kobo!==null).reduce((n,x)=>n+BigInt(x.cash_kobo),0n),true):'—';
  $('points').textContent=balances.some(x=>x.points_units!==null)?fmt(balances.filter(x=>x.points_units!==null).reduce((n,x)=>n+BigInt(x.points_units),0n)):'—';
  $('deposits').textContent=fmt(data.totals.find(x=>x.side==='deposit')?.total,true);
  $('withdrawals').textContent=fmt(data.totals.find(x=>x.side==='withdrawal')?.total,true);
  $('balances').replaceChildren();$('history').replaceChildren();
  if(!balances.length)out($('balances'),'No balances recorded','Add a timestamped snapshot below.');
  for(const b of balances)out($('balances'),name(b.account)+' · '+b.source,'Cash '+fmt(b.cash_kobo,true)+' · Points '+fmt(b.points_units)+' · '+wat.format(new Date(b.observed_at))+' WAT',()=>openEditor('balance',b));
  if(!data.history.length)out($('history'),'No '+(side==='deposit'?'deposit':'withdrawal')+' entries in this view','Use the history form to add a record.');
  for(const h of data.history)out($('history'),name(h.account)+' · '+fmt(h.amount_kobo,true)+' · '+h.status,(h.site_time?h.site_time+' (site time, timezone unverified)':wat.format(new Date(h.occurred_at))+' WAT')+' · '+h.source,()=>openEditor('history',h));
  $('deposit-tab').setAttribute('aria-pressed',String(side==='deposit'));
  $('withdrawal-tab').setAttribute('aria-pressed',String(side==='withdrawal'));
  $('pages').hidden=!data.more&&offset===0;$('prev').disabled=offset===0;$('next').disabled=!data.more;$('page').textContent='Page '+(offset/40+1);
}
async function refresh(){render(await req('ledger?'+new URLSearchParams({account,side,offset:String(offset)})));}
let busy=false;
async function action(fn,where){if(busy)return;busy=true;const p=where?$('manage-note'):null;const update=(s='',error=false)=>{if(!p){msg(s,error);return;}p.textContent=s;p.classList.toggle('error',error);};update();try{await fn(update);}catch(e){if(active||!p)update(e.message,true);else msg(e.message,true);}finally{busy=false;}}
$('login-form').addEventListener('submit',e=>{
  e.preventDefault();action(async()=>{
    const field=e.target.elements.password,button=$('login-submit');
    const password=field.value.trim();if(!password)throw Error('Enter the ledger password.');
    button.disabled=true;button.textContent='Opening…';msg('Checking your password…');
    const waiting=setTimeout(()=>msg('The server is waking up. Please wait.'),2500);
    try{
      await req('login',{password});clearTimeout(waiting);field.value='';
      ui(true);msg('Loading your saved records…');await refresh();msg();
    }catch(e){
      if(e.name==='TimeoutError'||e.name==='AbortError')throw Error('The server took too long. Tap Open ledger to retry.');
      throw e;
    }finally{clearTimeout(waiting);button.disabled=false;button.textContent='Open ledger';}
  });
});
$('export-report').addEventListener('click',async()=>{
  const button=$('export-report'),note=$('export-note'),kind=$('report-kind').value;
  const query=new URLSearchParams({kind,account});button.disabled=true;note.textContent='Preparing report…';
  try{
    const response=await fetch('/api/export?'+query,{credentials:'same-origin',cache:'no-store'});
    if(response.status===401){ui(false);msg('Sign in again to download a report.',true);return;}
    if(!response.ok)throw Error((await response.json().catch(()=>({}))).error||'The report could not be downloaded.');
    if(!response.headers.get('Content-Type')?.startsWith('text/csv'))throw Error('The report is not ready. Try again.');
    const url=URL.createObjectURL(await response.blob()),link=document.createElement('a');
    link.href=url;link.download='grind-ledger-'+kind+'.csv';document.body.append(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),30000);note.textContent='Report downloaded.';
  }catch(e){note.textContent=e.message;}
  finally{button.disabled=false;}
});
$('logout').addEventListener('click',()=>action(async()=>{await req('logout',{});ui(false);msg('Signed out.');}));
for(const [id,path] of [['balance-form','balance'],['history-form','history']]){
  $(id).addEventListener('submit',e=>{e.preventDefault();action(async update=>{const b=Object.fromEntries(new FormData(e.target));b.at+=':00+01:00';await req(path,b);if(path==='history'){side=b.side;offset=0;}await refresh();update('Private record saved.');},true);});
}
$('account-view').addEventListener('change',e=>action(async()=>{account=e.target.value;offset=0;for(const s of document.querySelectorAll('.account-input'))if(account!=='all'&&[...s.options].some(o=>o.value===account))s.value=account;await refresh();}));
for(const el of ['deposit','withdrawal'])$(el+'-tab').addEventListener('click',()=>action(async()=>{side=el;offset=0;await refresh();}));
$('prev').addEventListener('click',()=>action(async()=>{offset=Math.max(0,offset-40);await refresh();}));
$('next').addEventListener('click',()=>action(async()=>{offset+=40;await refresh();}));

const outcomes={'claimed':'Claimed','no-claim':'No claim','blocked':'Blocked'};
const slots={'14':'14:00–14:59','17':'17:00–17:59','20':'20:00–20:59'};
const checkForm=$('check-form'), reward=checkForm.elements.reward;
const rewardState=()=>{reward.disabled=checkForm.elements.outcome.value!=='claimed';if(reward.disabled)reward.value='';};
checkForm.elements.outcome.addEventListener('change',rewardState);rewardState();
for(const key of ['account','slot','checkpoint'])checkForm.elements[key].addEventListener('change',()=>{checkForm.elements.cash.value='';checkForm.elements.points.value='';});
const day=$('check-day');
day.value=waf().slice(0,10);day.max=day.value;day.min=new Date(Date.now()+3600e3-6*86400e3).toISOString().slice(0,10);
function renderChecks(){
  $('editor-day').textContent=day.value;
  $('check-balances').disabled=day.value!==waf().slice(0,10);
  $('check-balances').hidden=$('check-balances').disabled;
  const target=$('check-summary');target.replaceChildren();
  if(!state)return;
  for(const slot of Object.keys(slots)){
    const rows=state.checks.filter(x=>x.day===day.value&&x.slot===slot);
    const groups=state.accounts.map(id=>({id,rows:rows.filter(r=>r.account===id)}));
    const box=document.createElement('article');box.className='check-card';
    const title=document.createElement('strong');title.textContent=slots[slot]+' WAT';
    const complete=groups.filter(g=>g.rows.filter(r=>Number(r.checkpoint)>0).length===3);
    const statusOf=rows=>rows.some(x=>x.outcome==='claimed')?'claimed':(rows.at(-1)?.outcome??'');
    const recorded=groups.map(g=>g.rows.filter(r=>r.outcome==='claimed'&&r.reward_kobo!=null).sort((a,b)=>b.checkpoint-a.checkpoint)[0]).filter(Boolean);
    const p=document.createElement('p');
    p.textContent=complete.length+' / '+state.accounts.length+' accounts complete';
    const list=document.createElement('ul');
    for(const g of groups){
      const checks=g.rows.filter(r=>Number(r.checkpoint)>0).sort((a,b)=>a.checkpoint-b.checkpoint);
      const li=document.createElement('li'), line=document.createElement('div'), stages=document.createElement('div');
      li.className='check-account';line.className='check-account-head';stages.className='stage-track';
      const legacy=g.rows.find(r=>!Number(r.checkpoint)), status=statusOf(checks.length?checks:legacy?[legacy]:[]);
      const label=document.createElement('b');label.textContent=name(g.id);
      const outcome=document.createElement('span');outcome.textContent=status?outcomes[status]:'Not started';outcome.dataset.outcome=status;
      line.append(label,outcome);li.append(line);
      for(const step of [1,2,3]){
        const r=checks.find(x=>Number(x.checkpoint)===step), mark=document.createElement('button');
        mark.type='button';
        mark.textContent=r?'✓':step;
        mark.title='Check '+step+': '+(r?outcomes[r.outcome]+' · '+wat.format(new Date(r.logged_at))+' WAT':'Not logged');
        mark.setAttribute('aria-label',name(g.id)+' · '+slots[slot]+' WAT · '+mark.title);
        if(r)mark.dataset.outcome=r.outcome;
        mark.addEventListener('click',()=>{
          $('manage').open=true;
          const f=checkForm.elements;
          f.account.value=g.id;f.slot.value=slot;f.checkpoint.value=String(step);
          f.outcome.value=r?.outcome??'no-claim';
          rewardState();reward.value=moneyField(r?.reward_kobo);
          f.cash.value=moneyField(r?.cash_kobo);f.points.value=moneyField(r?.points_units);
          checkForm.querySelector('[name=outcome]').focus();
        });
        stages.append(mark);
      }
      li.append(stages);
      if(legacy&&!checks.length){const info=document.createElement('small');info.textContent='Earlier single check-in';li.append(info);}
      list.append(li);
    }
    if(!groups.length){const li=document.createElement('li');li.textContent='No accounts added';list.append(li);}
    box.append(title,p,list);
    if(recorded.length){
      const rewards=document.createElement('p');rewards.className='session-total';
      rewards.textContent='Rewards shown: '+fmt(recorded.reduce((n,r)=>n+BigInt(r.reward_kobo),0n),true);
      box.append(rewards);
    }
    if(complete.length){
      const total=document.createElement('p');total.className='session-total';
      const outcomesSeen=complete.map(g=>statusOf(g.rows.filter(r=>Number(r.checkpoint)>0).sort((a,b)=>a.checkpoint-b.checkpoint)));
      total.textContent=(complete.length===groups.length?'Final: ':'Completed so far: ')+Object.keys(outcomes).map(x=>outcomesSeen.filter(y=>x===y).length+' '+outcomes[x].toLowerCase()).join(' · ');
      box.append(total);
    }
    target.append(box);
  }
}
day.addEventListener('change',()=>{checkForm.elements.cash.value='';checkForm.elements.points.value='';renderChecks();});
$('phone-find').addEventListener('submit',e=>{
  e.preventDefault();
  action(async update=>{
    const phone=e.target.elements.phone.value;e.target.elements.phone.value='';
    const result=await req('phone',{action:'find',phone});account=result.account;offset=0;
    for(const s of document.querySelectorAll('.account-input'))if([...s.options].some(o=>o.value===account))s.value=account;
    await refresh();update(name(account)+' selected.'); 
  },true);
});
$('manage-link').addEventListener('click',()=>$('manage').open=true);
for(const [form,path] of [['profile-form','phone'],['check-form','checkin']]){
  $(form).addEventListener('submit',e=>{
    e.preventDefault();
    action(async update=>{
      const b=Object.fromEntries(new FormData(e.target));
      if(path==='checkin')b.day=day.value;
      if(path==='phone'){b.action='link';e.target.elements.phone.value='';}
      const result=await req(path,b);
      await refresh();
      if(path==='phone'){
        $('profile-form').elements.account.value=result.account;
        checkForm.elements.account.value=result.account;
        update('Phone linked to '+name(result.account)+'.');return;
      }
      reward.value='';checkForm.elements.cash.value='';checkForm.elements.points.value='';
      if(Number(b.checkpoint)<3)e.target.elements.checkpoint.value=String(Number(b.checkpoint)+1);
      update(result.balancesSaved?'Check '+b.checkpoint+' and balances saved.':'Check '+b.checkpoint+' saved to the session summary.');
    },true);
  });
}
function moneyField(units){
  if(units==null)return '';
  const n=BigInt(units);return String(n/100n)+'.'+String(n%100n).padStart(2,'0');
}
function openEditor(kind,row){
  edit={kind,account:row.account,key:kind==='balance'?row.observed_at:row.id};
  const field=(title,key,value,options)=>{
    const label=document.createElement('label');label.textContent=title;
    const input=document.createElement(options?'select':'input');input.name=key;
    if(options)for(const o of options)input.add(new Option(o,o));else input.inputMode='decimal';
    input.value=value;label.append(input);return label;
  };
  $('edit-title').textContent=kind==='balance'?'Edit balance':'Edit transaction';
  $('edit-context').textContent=name(row.account)+' · '+(kind==='balance'?wat.format(new Date(row.observed_at))+' WAT':(row.site_time||wat.format(new Date(row.occurred_at))));
  $('edit-fields').replaceChildren(...(kind==='balance'
    ?[field('Main cash (₦)','cash',moneyField(row.cash_kobo)),field('Points','points',moneyField(row.points_units))]
    :[field('Amount (₦)','amount',moneyField(row.amount_kobo)),field('Status','status',row.status,['completed','pending','failed','unknown'])]));
  $('manage').open=true;$('edit-form').hidden=false;$('edit-fields').querySelector('input').focus();
}
$('edit-cancel').addEventListener('click',()=>{edit=null;$('edit-form').hidden=true;$('manage').querySelector('summary').focus();});
$('edit-form').addEventListener('submit',e=>{
  e.preventDefault();if(!edit)return;
  action(async update=>{
    await req('correction',{...edit,...Object.fromEntries(new FormData(e.target))});
    edit=null;$('edit-form').hidden=true;await refresh();$('manage').querySelector('summary').focus();update('Correction saved.');
  },true);
});
req('ledger?account=all&side=deposit').then(v=>{ui(true);render(v);}).catch(()=>{});

$('login-submit').disabled=false;
if(!active && $('login-note').textContent==='Loading sign-in controls…')msg();
