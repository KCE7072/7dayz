import { checkMint, isAddress, roster, pickIndex } from './core.mjs';
const byId = id => document.getElementById(id);
const mint = byId('mint'), mintStatus = byId('mint-status'), status = byId('roster-status'),
      result = byId('result'), draw = byId('draw'), file = byId('snapshot'), verify = byId('verify');
let checked = '', entries = [], sequence = 0, upload = 0, sample = false;
function reset(message = 'No roster loaded.') {
  upload++;
  file.value = '';
  entries = [];
  draw.disabled = true;
  status.textContent = message;
  result.textContent = '';
}
mint.addEventListener('input', () => {
  sequence++;
  verify.disabled = false;
  checked = '';
  mintStatus.textContent = 'Check the address before importing a snapshot.';
  if (!sample) reset();
});
byId('mint-form').addEventListener('submit', async e => {
  e.preventDefault();
  const address = mint.value.trim(), id = ++sequence;
  checked = '';
  if (!sample) reset();
  if (!isAddress(address)) { mintStatus.textContent = 'Enter a valid 32-byte Solana address.'; return; }
  verify.disabled = true;
  mintStatus.textContent = 'Checking the mint on Solana mainnet…';
  try {
    const res = await fetch('https://api.mainnet-beta.solana.com', {
      method:'POST', headers:{'Content-Type':'application/json'}, signal:AbortSignal.timeout(12000),
      body: JSON.stringify({jsonrpc:'2.0', id:1, method:'getAccountInfo',
        params:[address, {encoding:'jsonParsed', commitment:'finalized'}]})
    });
    if (!res.ok) throw Error('Solana RPC could not complete the check. Try again later.');
    const rpc = await res.json();
    if (rpc.error || !rpc.result || !Object.hasOwn(rpc.result,'value')) throw Error('Solana RPC did not return account data. Try again later.');
    const info = checkMint(rpc.result.value);
    if (id !== sequence) return;
    checked = address;
    mintStatus.textContent = 'Valid Solana token mint (' + info.decimals + ' decimals). This does not verify it as 7DayZ.';
  } catch (err) {
    if (id !== sequence) return;
    mintStatus.textContent = err.name === 'TypeError' || err.name === 'TimeoutError' ?
      'Could not reach Solana RPC. The address was not verified.' : err.message;
  } finally {
    if (id === sequence) verify.disabled = false;
  }
});
const demo = {buyers:['Sample wallet A','Sample wallet A','Sample wallet B','Sample wallet C','Sample wallet E'],
  holders:[{wallet:'Sample wallet A',amount:'2'},{wallet:'Sample wallet A',amount:'3'},{wallet:'Sample wallet B',amount:'0'},
    {wallet:'Sample wallet C',amount:'8'},{wallet:'Sample wallet D',amount:'1'},{wallet:'Sample wallet E',amount:'5'}],
  excluded:['Sample wallet E']};
byId('sample').addEventListener('click', () => {
  reset();
  sample = true;
  entries = roster(demo, null, true);
  status.textContent = entries.length + ' eligible sample wallets. Fictional data, no prizes.';
  draw.disabled = false;
});
file.addEventListener('change', async () => {
  const selected = file.files[0];
  reset();
  const id = upload;
  sample = false;
  if (!selected) return;
  try {
    if (!checked) throw Error('Verify the matching Solana mint first.');
    if (selected.size > 8000000) throw Error('Choose a snapshot smaller than 8 MB.');
    const data = JSON.parse(await selected.text());
    if (id !== upload) return;
    entries = roster(data, checked);
    status.textContent = entries.length + ' eligible wallets in this imported snapshot (slot ' + data.slot + '). Not independently verified.';
    draw.disabled = entries.length === 0;
  } catch (err) {
    if (id === upload) status.textContent = err instanceof SyntaxError ? 'This file is not valid JSON.' : err.message;
  }
});
draw.addEventListener('click', () => {
  if (!entries.length || draw.disabled) return;
  try {
    result.textContent = 'Test selection only: ' + entries[pickIndex(entries.length)] + '. No winner announced.';
    draw.disabled = true;
  } catch {
    result.textContent = 'Secure randomness is unavailable. Open this preview over HTTPS.';
  }
});
