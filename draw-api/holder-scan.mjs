import {randomInt,createHash} from 'node:crypto';
import {currentHolderSnapshot,onCurve} from '../raffle/current-holders.mjs';
import {Problem} from './rules.mjs';
export const PAGE_SIZE=20;
const LIMIT=24*1024*1024;
const FALLBACKS=['https://solana-rpc.publicnode.com','https://api.mainnet-beta.solana.com'];
export function configuredRpc(env){
  try {
    const u=new URL(env.SOLANA_RPC_URL);
    return u.protocol==='https:'&&!u.username&&!u.password&&!u.hash?u.href:null;
  }catch{return null;}
}
function makeRpc(url,fetcher,deadline){
  return async(method,params)=>{
    const res=await fetcher(url,{method:'POST',redirect:'error',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({jsonrpc:'2.0',id:1,method,params}),signal:AbortSignal.any([deadline,AbortSignal.timeout(8000)])});
    if(!res.ok||!res.body||Number(res.headers.get('content-length')||0)>LIMIT)throw Error('RPC unavailable');
    let size=0;
    const chunks=[];
    for await(const part of res.body){size+=part.length;if(size>LIMIT)throw Error('RPC response exceeds limit');chunks.push(part);}
    const rpc=JSON.parse(Buffer.concat(chunks).toString());
    if(!rpc.result||rpc.error||rpc.id!==1)throw Error('RPC unavailable');
    return rpc.result;
  };
}
export async function scanHolders(mint,{env=process.env,fetcher=fetch,official=false,notBefore,exclude=official}={}){
  const custom=configuredRpc(env);
  const urls=custom?[custom]:FALLBACKS;
  const deadline=AbortSignal.timeout(38000);
  let candidate;
  let invalidMint=false;
  for(const endpoint of urls){
    if(deadline.aborted)break;
    try{
      const rpc=makeRpc(endpoint,fetcher,deadline);
      if(official&&await rpc('getGenesisHash',[])!=='5eykt4UsFv8P8NJdTREpY1vzqKqZKvdpKuc147dw2N9d')throw Error('Not mainnet');
      const snap=await currentHolderSnapshot(mint,rpc);
      if(official){
        const time=await rpc('getBlockTime',[snap.slot]),now=Math.floor(Date.now()/1000);
        if(!Number.isSafeInteger(time)||time<notBefore||time>now+30||now-time>180)throw Error('Stale snapshot');
        snap.blockTime=time;
      }
      candidate=snap;
      break;
    }
    catch(e){invalidMint ||= e.message.startsWith('That address is not a Solana token mint');}
  }
  if(!candidate){
    if(invalidMint)throw new Problem(422,'That CA is not an initialized Solana token mint. Paste the token mint, not a wallet or pool address.');
    throw new Problem(503,'Solana didn’t return a complete holder list for this token. No wallet was picked.');
  }
  const excluded=new Set(exclude?(env.DRAW_EXCLUDED_WALLETS||'').split(',').map(x=>x.trim()).filter(Boolean):[]);
  const holders=candidate.holders.filter(row=>!excluded.has(row.wallet)&&onCurve(row.wallet));
  if(!holders.length)throw new Problem(422,'No eligible wallet currently holds this token. No wallet was picked.');
  holders.sort((a,b)=>{const left=BigInt(a.amount),right=BigInt(b.amount);return left===right?(a.wallet<b.wallet?-1:1):left>right?-1:1;});
  return {...candidate,holders};
}
export function randomHolder(holders){
  return holders[randomInt(holders.length)].wallet;
}
export function rosterHash(mint,snapshot){
  const holders=[...snapshot.holders].sort((a,b)=>a.wallet<b.wallet?-1:1);
  return createHash('sha256').update(JSON.stringify({mint,slot:snapshot.slot,holders})).digest('hex');
}
export function holderPage(scan,page){
  if(!Number.isInteger(page)||page<0||page>=Math.ceil(scan.holders.length/PAGE_SIZE))throw new Problem(400,'That page is not available.');
  return {scanId:scan.id,mint:scan.mint,slot:scan.slot,decimals:scan.decimals,total:scan.holders.length,page,pageSize:PAGE_SIZE,
    holders:scan.holders.slice(page*PAGE_SIZE,page*PAGE_SIZE+PAGE_SIZE)};
}
