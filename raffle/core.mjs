export const PROGRAMS = new Set([
  'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA',
  'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb'
]);
const BASE58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
export function isAddress(s) {
  if (typeof s !== 'string' || !/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(s)) return false;
  let value = 0n;
  for (const c of s) value = value * 58n + BigInt(BASE58.indexOf(c));
  const leading = s.match(/^1*/)[0].length;
  const bytes = value === 0n ? 0 : Math.ceil(value.toString(16).length / 2);
  return leading + bytes === 32;
}
export function checkMint(account) {
  if (!account || account.executable || !PROGRAMS.has(account.owner) ||
      account.data?.parsed?.type !== 'mint' || account.data.parsed.info?.isInitialized !== true) {
    throw Error('That address is not an initialized SPL or Token-2022 mint on Solana mainnet.');
  }
  return account.data.parsed.info;
}
const balance = a => typeof a === 'string' && /^[0-9]{1,20}$/.test(a) && BigInt(a) <= 18446744073709551615n;
export function roster(data, mint, sample = false) {
  if (!data || !Array.isArray(data.buyers) || !Array.isArray(data.holders) || !Array.isArray(data.excluded) ||
      (!sample && (data.version !== 1 || !isAddress(mint) || data.mint !== mint ||
      !Number.isSafeInteger(data.slot) || data.slot <= 0))) throw Error('Use a version 1 snapshot with the checked mint and a positive finalized slot.');
  if (data.buyers.length + data.holders.length + data.excluded.length > 100000) throw Error('Snapshot has too many rows.');
  const valid = sample ? x => typeof x === 'string' && /^Sample wallet [A-Z]$/.test(x) : isAddress;
  const buyers = new Set(data.buyers);
  const excluded = new Set(data.excluded);
  if (![...buyers, ...excluded].every(valid)) throw Error('Snapshot contains an invalid wallet address.');
  const holdings = new Map();
  for (const row of data.holders) {
    if (!valid(row?.wallet) || !balance(row.amount)) throw Error('Snapshot contains an invalid holder or balance.');
    holdings.set(row.wallet, (holdings.get(row.wallet) || 0n) + BigInt(row.amount));
  }
  return [...buyers].filter(w => (holdings.get(w) || 0n) > 0n && !excluded.has(w)).sort();
}
export function pickIndex(count, random = globalThis.crypto) {
  const range = 2 ** 32;
  if (!Number.isSafeInteger(count) || count < 1 || count > range) throw Error('No eligible wallet can be selected.');
  const cutoff = range - range % count;
  const word = new Uint32Array(1);
  do { random.getRandomValues(word); } while (word[0] >= cutoff);
  return word[0] % count;
}
