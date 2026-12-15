import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { checkMint, isAddress, roster } from '../raffle/core.mjs';

export async function rehearsalSnapshot(rpc, mint, exportData) {
  if (!isAddress(mint)) throw Error('Invalid Solana mint address.');
  if (exportData?.mint !== mint || !Array.isArray(exportData.events) || !Array.isArray(exportData.excluded)) {
    throw Error('The externally verified Solana purchase export must match the mint and include events and exclusions.');
  }
  const mintResult = await rpc('getAccountInfo', [mint, { commitment:'finalized', encoding:'jsonParsed' }]);
  const info = checkMint(mintResult?.value);
  const program = mintResult.value.owner;
  const result = await rpc('getProgramAccounts', [program, {
    commitment:'finalized', encoding:'jsonParsed', withContext:true,
    filters:[{memcmp:{ offset:0, bytes:mint }}, ...(program.startsWith('Tokenkeg') ? [{dataSize:165}] : [])]
  }]);
  if (!Number.isSafeInteger(result?.context?.slot) || !Array.isArray(result?.value)) {
    throw Error('RPC did not return a finalized token-account snapshot. No roster produced.');
  }
  const slot = result.context.slot;
  const members = new Map(), accounts = new Set();
  let total = 0n;
  for (const row of result.value) {
    const parsed = row.account?.data?.parsed, h = parsed?.info;
    if (!isAddress(row.pubkey) || accounts.has(row.pubkey) || row.account?.owner !== program ||
      parsed?.type !== 'account' || h?.mint !== mint || !isAddress(h?.owner) ||
      !/^[0-9]{1,20}$/.test(h?.tokenAmount?.amount ?? '') || typeof h.tokenAmount.amount !== 'string') {
      throw Error('Unexpected or duplicate token account; no roster produced.');
    }
    accounts.add(row.pubkey);
    const amount = BigInt(h.tokenAmount.amount);
    if (amount > 18446744073709551615n) throw Error('Invalid token balance.');
    total += amount;
    if (amount > 0n) members.set(h.owner, (members.get(h.owner) ?? 0n) + amount);
  }
  if (program.startsWith('Tokenkeg')) {
    const supply = await rpc('getTokenSupply', [mint, {commitment:'finalized'}]);
    if (typeof supply?.value?.amount !== 'string' || !/^[0-9]+$/.test(supply.value.amount) ||
        !Number.isSafeInteger(supply?.context?.slot) || supply.context.slot < slot ||
        total !== BigInt(supply.value.amount)) {
      throw Error('Holder balances did not reconcile against token supply. No roster produced.');
    }
  }
  const buyers = [];
  for (const event of exportData.events) {
    if (!isAddress(event?.wallet) || !isAddress(event?.pool) ||
        typeof event.signature !== 'string' || !/^[1-9A-HJ-NP-Za-km-z]{64,88}$/.test(event.signature) ||
        !Number.isSafeInteger(event.slot) || event.slot < 1) {
      throw Error('Invalid purchase evidence. Provide wallet, verified liquidity pool, transaction signature and finalized slot.');
    }
    if (event.slot <= slot) buyers.push(event.wallet);
  }
  const snapshot = {version:1, mint, slot, decimals:info.decimals, buyers:[...new Set(buyers)].sort(),
    holders:[...members].map(([wallet,amount])=>({wallet,amount:String(amount)})).sort((a,b)=>a.wallet > b.wallet ? 1 : -1),
    excluded:[...new Set(exportData.excluded)].sort()};
  roster(snapshot, mint);
  return snapshot;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const [mint, file] = process.argv.slice(2);
    const endpoint = new URL(process.env.SOLANA_RPC_URL ?? 'https://api.mainnet-beta.solana.com');
    if (endpoint.protocol !== 'https:') throw Error('Use an HTTPS mainnet Solana RPC.');
    if (!mint || !file) throw Error('Usage: node scripts/raffle-snapshot.mjs MINT verified-solana-buys.json');
    const raw = await readFile(file, 'utf8');
    const rpc = async (method,params) => {
      const res = await fetch(endpoint, {method:'POST', headers:{'Content-Type':'application/json'},
        signal:AbortSignal.timeout(45000), body:JSON.stringify({jsonrpc:'2.0',id:1,method,params})});
      if (!res.ok) throw Error(method + ' rejected by the RPC (HTTP ' + res.status + ').');
      const payload = await res.json();
      if (payload.error || !Object.hasOwn(payload,'result')) throw Error(method + ' failed. Check mainnet indexing and RPC limits.');
      return payload.result;
    };
    const snapshot = await rehearsalSnapshot(rpc, mint, JSON.parse(raw));
    process.stdout.write(JSON.stringify(snapshot, null, 2) + '\n');
  } catch (err) {
    console.error(err.message);
    process.exitCode = 1;
  }
}
