import {checkMint,isAddress,pickIndex} from './core.mjs';
const ALPHABET='123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
const LIMIT=(1n<<64n)-1n;
const FIELD=(1n<<255n)-19n;
const D=37095705934669439343138083508754565189542113879843219016388785533085940283555n;
const mod=n=>(n%FIELD+FIELD)%FIELD;
function pow(a,n){
  let r=1n;
  for (a=mod(a);n;n>>=1n,a=a*a%FIELD) if(n&1n)r=r*a%FIELD;
  return r;
}
export function onCurve(address){
  if(!isAddress(address))return false;
  let raw=0n,y=0n;
  for(const c of address)raw=raw*58n+BigInt(ALPHABET.indexOf(c));
  for(let i=0;i<32;i++,raw>>=8n)y=y<<8n|(raw&255n);
  const sign=y>>255n;
  y&=(1n<<255n)-1n;
  if(y>=FIELD)return false;
  const yy=y*y%FIELD,u=mod(yy-1n),v=mod(D*yy+1n);
  if(!v)return false;
  return u===0n ? sign===0n : pow(u*v,(FIELD-1n)/2n)===1n;
}
function amount(s){
  if(typeof s!=='string'||!/^[0-9]{1,20}$/.test(s)||BigInt(s)>LIMIT)throw Error('Incomplete balances');
  return BigInt(s);
}
const cfg={encoding:'jsonParsed',commitment:'finalized'};
export async function currentHolderSnapshot(mint,rpc){
  if(!isAddress(mint))throw Error('Paste a valid Solana token CA.');
  const mintView=await rpc('getAccountInfo',[mint,cfg]);
  let program;
  let initialSupply;
  try {initialSupply=amount(checkMint(mintView.value).supply);program=mintView.value.owner;} catch {throw Error('That address is not a Solana token mint. Paste the token CA, not the pool address.');}
  function complete(accounts,mintAccount,slot){
    if(!Number.isSafeInteger(slot)||slot<=0||mintAccount.owner!==program)throw Error('Incomplete snapshot');
    const mintInfo=checkMint(mintAccount),supply=amount(mintInfo.supply),owners=new Map();
    if(accounts.length>40000)throw Error('Too many accounts');
    let total=0n;
    for(const account of accounts){
      if(!account||account.owner!==program||account.data?.parsed?.type!=='account')throw Error('Incomplete token account');
      const info=account.data.parsed.info;
      if(info.mint!==mint||!isAddress(info.owner))throw Error('Unexpected token account');
      const balance=amount(info.tokenAmount?.amount);
      total+=balance;
      if(balance>0n)owners.set(info.owner,(owners.get(info.owner)||0n)+balance);
    }
    if(supply!==total)throw Error('Incomplete token supply');
    const decimals=Number(mintInfo.decimals??0);
    if(!Number.isInteger(decimals)||decimals<0||decimals>255)throw Error('Invalid decimals');
    return {holders:[...owners].map(([wallet,balance])=>({wallet,amount:String(balance)})),slot,decimals};
  }
  // The largest-accounts response is only a discovery shortcut. Pick from it
  // only when one finalized getMultipleAccounts response covers the entire supply.
  try {
    const largest=await rpc('getTokenLargestAccounts',[mint,{commitment:'finalized'}]);
    const addresses=largest.value.map(row=>row.address);
    if(addresses.length>20||new Set(addresses).size!==addresses.length||!addresses.every(isAddress))throw Error();
    const data=await rpc('getMultipleAccounts',[[mint,...addresses],{...cfg,minContextSlot:largest.context.slot}]);
    if(data.value.length!==addresses.length+1)throw Error();
    return complete(data.value.slice(1),data.value[0],data.context.slot);
  }catch {}
  try {
    const filters=[{memcmp:{offset:0,bytes:mint}}];
    if(program.startsWith('Tokenkeg'))filters.push({dataSize:165});
    const view=await rpc('getProgramAccounts',[program,{...cfg,filters,withContext:true}]);
    if(!Array.isArray(view.value)||new Set(view.value.map(a=>a.pubkey)).size!==view.value.length)throw Error();
    const check=await rpc('getAccountInfo',[mint,{...cfg,minContextSlot:view.context.slot}]);
    if(check.context.slot<view.context.slot||(mintView.context?.slot??0)>view.context.slot||amount(checkMint(check.value).supply)!==initialSupply)throw Error();
    return complete(view.value.map(a=>a.account),check.value,view.context.slot);
  }catch {
    throw Error('The Solana provider couldn’t return a complete holder list for this token. No wallet was picked.');
  }
}
export async function currentOwners(mint,rpc){
  const {holders,slot}=await currentHolderSnapshot(mint,rpc);
  return {owners:holders.map(owner=>owner.wallet),slot};
}
export function selectWallet(owners,random=globalThis.crypto){
  const remaining=[...new Set(owners)];
  while(remaining.length){
    const i=pickIndex(remaining.length,random),address=remaining[i];
    if(onCurve(address))return address;
    remaining[i]=remaining.at(-1);remaining.pop();
  }
  throw Error('No current holder wallet was found for this token.');
}
