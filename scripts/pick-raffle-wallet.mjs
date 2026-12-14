import {createHash, randomInt} from 'node:crypto';
import {mkdir,open,readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {homedir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {isAddress,roster} from '../raffle/core.mjs';

export function prepare(raw,mint){
  if(!isAddress(mint)) throw Error('Enter the full official Solana mint, not a pool address.');
  const snapshot=JSON.parse(raw);
  const entries=roster(snapshot,mint);
  if(!entries.length) throw Error('No eligible wallets. No result recorded.');
  const hash=createHash('sha256').update(JSON.stringify({mint,slot:snapshot.slot,entries})).digest('hex');
  return {mint,slot:snapshot.slot,entries,hash};
}

export async function drawOnce(ledger,id,prepared,expected,choose=randomInt){
  if(typeof id!=='string'||!/^[a-z0-9][a-z0-9-]{2,62}$/.test(id)) throw Error('Use a lowercase draw ID such as 2026-12-19.');
  if(prepared.hash!==expected) throw Error('Roster does not match the acknowledged hash. No draw run.');
  await mkdir(ledger,{recursive:true,mode:0o700});
  let file;
  try { file=await open(join(ledger,id+'.json'),'wx',0o600); }
  catch(e){ if(e.code==='EEXIST') throw Error('This draw ID is already reserved in this ledger. Do not reroll it.'); throw e; }
  try {
    const result={drawId:id,mint:prepared.mint,cutoffSlot:prepared.slot,eligibleWallets:prepared.entries.length,
      rosterSha256:prepared.hash,selectedWallet:prepared.entries[choose(prepared.entries.length)],selectedAt:new Date().toISOString()};
    await file.writeFile(JSON.stringify(result,null,2)+'\n');
    await file.sync();
    return result;
  } finally {await file.close();}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  try {
    const [mode,mint,path,id,hash]=process.argv.slice(2);
    if(!['prepare','draw'].includes(mode)||!path) throw Error('Usage: pick-raffle-wallet.mjs prepare MINT SNAPSHOT | draw MINT SNAPSHOT DRAW-ID ROSTER-SHA256');
    const prepared=prepare(await readFile(path,'utf8'),mint);
    const result=mode==='draw' ?
      await drawOnce(process.env.RAFFLE_LEDGER_DIR||join(homedir(),'.7dayz-draws'),id,prepared,hash) :
      {mint,slot:prepared.slot,eligibleWallets:prepared.entries.length,rosterSha256:prepared.hash};
    console.log(JSON.stringify(result,null,2));
  } catch(e){console.error(e.message);process.exitCode=1;}
}
