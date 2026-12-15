import {apiOrigin} from '../raffle/api-origin.mjs';

const get=id=>document.getElementById(id);
let token='',busy=false,active=false;
function status(message='',error=false){get('status').textContent=message;get('status').classList.toggle('error',error);}
function setActive(state){active=state;get('login').hidden=state;get('dashboard').hidden=!state;if(!state){token='';get('draws').replaceChildren();get('prepare-form').reset();clearImageResult();}}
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
  if(!s.draws.length){get('draws').textContent='No draw has been recorded yet.';return;}
  for(const d of s.draws){
    const item=document.createElement('article');item.className='record';
    const head=document.createElement('h3');head.textContent=d.date+' · '+(d.published_at?'Published':d.winner?'Draft winner':'Roster locked');
    const meta=document.createElement('p');meta.textContent=d.eligible+' eligible wallet'+(d.eligible===1?'':'s')+' · Finalized slot '+d.slot;
    const hash=document.createElement('small');hash.textContent='Roster hash: '+d.roster_hash;
    item.append(head,meta,hash);
    if(d.winner){const wallet=document.createElement('p');const code=document.createElement('code');code.textContent=d.winner;wallet.append(code);item.append(wallet);}
    if(!d.winner&&d.date===s.day?.day&&s.day.open)item.append(button('Pick one winner',async()=>{
      if(!window.confirm('Pick the winner for '+d.date+'? This cannot be rerun.'))return;
      await request('draw',{date:d.date,mint:d.mint,hash:d.roster_hash});
      await refresh();status('Winner picked. The address is still private.');
    }));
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
  finally{busy=false;document.querySelectorAll('button').forEach(b=>b.disabled=false);}
}
get('login-form').addEventListener('submit',e=>{
  e.preventDefault();run(async()=>{
    const password=get('password').value;get('password').value='';
    const response=await request('login',{password});token=response.token;setActive(true);await refresh();
  });
});
get('refresh').addEventListener('click',()=>run(refresh));
get('logout').addEventListener('click',()=>run(async()=>{try{await request('logout',{});}finally{setActive(false);status('Signed out.');}}));
function clearImageResult(){
  get('image-result').hidden=true;
  get('image-address').textContent='';
  get('image-message').textContent='';
}
get('snapshot').addEventListener('change',clearImageResult);
get('prepare-form').addEventListener('submit',e=>{
  e.preventDefault();run(async()=>{
    if(!active)return;
    clearImageResult();
    const file=get('snapshot').files[0];
    if(!file||!['image/png','image/jpeg'].includes(file.type)||file.size>5*1024*1024)
      throw Error('Choose a JPG or PNG screenshot under 5 MB.');
    status('Reading the screenshot…');
    const image=await new Promise((resolve,reject)=>{
      const reader=new FileReader();
      reader.onload=()=>resolve(reader.result);
      reader.onerror=()=>reject(Error('Could not read the image. Try choosing it again.'));
      reader.readAsDataURL(file);
    });
    const answer=await request('prepare-screenshot',{image});
    if(answer.prepared)await refresh();
    get('prepare-form').reset();
    get('image-address').textContent=answer.mint;
    get('image-message').textContent=answer.prepared?'Eligibility locked. Review the draw ledger before picking a winner.':answer.message;
    get('image-result').hidden=false;
    status();
  });
});
