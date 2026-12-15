import {createHash} from 'node:crypto';
export function alias(s){
  if(typeof s!=='string'||!/^CR-[0-9]{2,3}$/.test(s))throw Error('Use an alias such as CR-01. Do not enter a real phone number.');
  return s;
}
export function units(s,positive=false){
  if(typeof s!=='string'||!/^\d{1,10}(?:\.\d{1,2})?$/.test(s))throw Error('Enter a number with up to two decimal places.');
  const [whole,part='']=s.split('.');
  const n=BigInt(whole)*100n+BigInt((part+'00').slice(0,2));
  if(positive&&n<=0n)throw Error('The transaction amount must be greater than zero.');
  return String(n);
}
export function observed(s){
  if(typeof s!=='string'||!/^20\d{2}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?(?:Z|\+01:00)$/.test(s))throw Error('Supply a valid date and time.');
  const at=new Date(s);
  if(!Number.isFinite(at.getTime())||at.getTime()>Date.now()+10*60e3)throw Error('Entry time cannot be in the future.');
  const offset=s.endsWith('+01:00')?3600e3:0;
  const nominal=new Date(at.getTime()+offset).toISOString().slice(0,19);
  if(nominal!==s.slice(0,19))throw Error('Supply a real date and time.');
  return at.toISOString();
}
export function balance(v,source='Manual'){
  return {account:alias(v.account),at:observed(v.at),cash:units(v.cash),points:units(v.points),source};
}
export function transaction(v,source='Manual'){
  const account=alias(v.account),at=observed(v.at),amount=units(v.amount,true);
  const {side,status}=v;
  if(!['deposit','withdrawal'].includes(side)||!['completed','pending','failed','unknown'].includes(status))throw Error('Select a valid type and status.');
  const ref=v.ref??'';
  if(typeof ref!=='string'||(ref&&!/^[A-Za-z0-9_-]{4,100}$/.test(ref)))throw Error('Use a short reference with letters, numbers, underscores or hyphens.');
  const id=createHash('sha256').update(JSON.stringify(ref?[side,ref]:[side,at,amount])).digest('hex');
  return {account,id,side,at,amount,status,source};
}

export function fromSiteTime(raw){
  const m=typeof raw==='string'&&raw.match(/^(\d{2})\/(\d{2})\/(20\d{2}) (\d{2}):(\d{2}):(\d{2}) (AM|PM)$/);
  if(!m||+m[4]<1||+m[4]>12)throw Error('One observed site timestamp is unrecognized.');
  const h=String(+m[4]%12+(m[7]==='PM'?12:0)).padStart(2,'0');
  // Preserve the exact displayed time separately; nominal ordering is not evidence of timezone.
  return observed(m[3]+'-'+m[1]+'-'+m[2]+'T'+h+':'+m[5]+':'+m[6]+'Z');
}
export function observations(v){
  const account=alias(v.account);
  if(!Array.isArray(v.rows)||v.rows.length>40)throw Error('Expected at most 40 observed rows.');
  const rows=v.rows.map(x=>{
    if(!x||typeof x!=='object')throw Error('Invalid observed row.');
    const siteTime=x.siteTime,at=fromSiteTime(siteTime);
    return {...transaction({account,at,side:x.side,amount:x.amount,status:x.status},'Observed'),siteTime};
  });
  const pointSnapshot=v.points===undefined?null:{account,at:observed(v.at),points:units(v.points)};
  return {rows,pointSnapshot};
}
