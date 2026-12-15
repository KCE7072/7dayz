import {createHash} from 'node:crypto';
import {isAddress,roster} from '../raffle/core.mjs';
export class Problem extends Error {
  constructor(status,message){super(message);this.status=status;}
}
export function schedule(now,zone,cutoff){
  const parts=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',weekday:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(now).map(({type,value})=>[type,value]));
  const day=parts.year+'-'+parts.month+'-'+parts.day;
  const delta=([h,m])=>Number(h)*60+Number(m);
  const [h,m]=cutoff.split(':');
  const elapsed=delta([parts.hour,parts.minute])-delta([h,m]);
  return {day,weekday:parts.weekday,open:['Tue','Sat'].includes(parts.weekday)&&elapsed>=0,elapsed};
}
export function checkRoster(snapshot, mint, day, when){
  if(!snapshot || snapshot.drawDate!==day || !Number.isSafeInteger(snapshot.cutoffUnix) || snapshot.cutoffUnix!==when ||
     typeof snapshot.sourceReference!=='string' || !/^[\x20-\x7E]{6,200}$/.test(snapshot.sourceReference) ||
     snapshot.coverage!=='reviewed-finalized-multi-venue'){
    throw new Problem(422,'Use the reviewed multi-venue snapshot for today’s exact draw cutoff.');
  }
  let entries;
  try{entries=roster(snapshot,mint);}catch(e){throw new Problem(422,e.message);}
  if(!entries.length)throw new Problem(422,'There are no qualifying wallets in the snapshot.');
  return {entries, slot:snapshot.slot, hash:createHash('sha256').update(JSON.stringify({mint,drawDate:day,cutoffUnix:when,slot:snapshot.slot,entries})).digest('hex')};
}
export function validWindow(env){
  if (!isAddress(env.OFFICIAL_MINT)||!env.DRAW_TIME_ZONE||!env.DRAW_CUTOFF||!env.SOLANA_RPC_URL||
      !/^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(env.DRAW_CUTOFF)||env.DRAW_RULES_APPROVED!=='yes')return null;
  try { new Intl.DateTimeFormat('en',{timeZone:env.DRAW_TIME_ZONE}); if(new URL(env.SOLANA_RPC_URL).protocol!=='https:')return null; }catch{return null;}
  return {zone:env.DRAW_TIME_ZONE,cutoff:env.DRAW_CUTOFF,mint:env.OFFICIAL_MINT,rpc:env.SOLANA_RPC_URL};
}
