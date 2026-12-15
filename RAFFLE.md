# 7DayZ Treasure Draw

The homepage links to the public page at `/raffle/`. It shows eligibility and results status. It has no public picker, upload, wallet connection, transaction signing, or payment controls. Prizes are paid separately by the 7DayZ team.

The public eligibility copy is platform-neutral. Before any official draw, the team must verify qualifying swaps across supported Solana venues or aggregators; a Raydium-only export is not sufficient. The current snapshot script does not discover these trades automatically.

## Prepare a real-data eligibility snapshot

1. Verify the **official mint**, funded Raydium pool address and launch slot. A Raydium pool address is not the mint.
2. Obtain a **finalized, complete** Raydium buy export from a trusted Solana transaction indexer. Include only successful qualifying swaps into the mint, not token transfers, liquidity deposits, sells or airdrops. Resolve the receiving wallet owner, not its token account or the transaction fee payer. Example shape (angle-bracket strings are placeholders):

   ```json
   {"mint":"<token mint>","events":[{"wallet":"<buyer owner>","pool":"<verified Raydium pool>","signature":"<swap signature>","slot":123}],"excluded":["<treasury or pool-vault owner>"]}
   ```

3. Use Node 20+ and a mainnet RPC with token-mint indexing and untruncated `getProgramAccounts` support. Set `SOLANA_RPC_URL` in your shell, not in public site configuration. Run:

   ```sh
   node scripts/raffle-snapshot.mjs MINT verified-raydium-buys.json > roster.json
   ```

   The helper queries finalized token accounts, sums balances by owner using integers, filters out purchase rows after the holder slot, and checks classic SPL balances against reported supply. Supply reconciliation is a sanity check, not proof of indexer coverage or an atomic supply read. Token-2022 extensions can affect holder accounting; verify coverage with the provider before using a Token-2022 launch. The tool accepts externally verified purchase rows; it **does not index or independently verify purchase history**. It cannot show whether a remaining balance consists of the originally acquired units or whether it was held continuously.
4. Review and reconcile the export before any official drawing. Do not distribute the raw operator file as an official result. One owner is eligible only when its positive finalized holdings match a qualifying buy and it is not excluded.

## Production activation checklist

- Confirm the official mint, qualifying Raydium pool(s), minimum balance (if any), purchase/holding window, cutoff timezone and exclusions. Determine applicable rules for token purchase and chance-based SOL prizes before enabling entry or a prize draw.
- Connect a server-side transaction indexer for complete finalized Raydium buy history, validate the program/pool/mint, and reconcile the holder snapshot at the cutoff slot. A current balance alone does not prove a buy.
- Add authenticated draw operations, persist and commit the eligibility snapshot before randomness, use independently verifiable randomness, and enforce a single immutable result per draw ID. Publish the rules, eligibility hash, cutoff and verification proof. Keep prize transfers separate from the picker.
- Treat insufficient data, incomplete indexing and RPC failures as blockers; never draw from a partial roster or substitute the 20-largest-accounts endpoint.

References: [Solana getProgramAccounts](https://solana.com/developers/docs/rpc/http/getprogramaccounts), [Raydium API](https://docs.raydium.io/raydium/protocol/developers/api).

## Team-only wallet picker

On the public page, **Check mint** sends the public token address to PublicNode for a read-only verification. It does not set the official mint or allow visitors to choose a winner.

On the team computer, after reviewing the finalized snapshot and published eligibility rules, run these commands with the exact same file and mint both times:

```sh
node scripts/pick-raffle-wallet.mjs prepare MINT roster.json
node scripts/pick-raffle-wallet.mjs draw MINT roster.json DRAW-ID ROSTER-SHA256
```

The first command hashes the sorted, unique eligible wallets alongside the mint and cutoff slot. Record that hash before the draw. The second command checks the hash, selects one eligible wallet with Node’s unbiased cryptographic random integer generator, and records the result before printing it. It refuses to reuse a draw ID in the same ledger. Use one designated team computer and a durable ledger (`~/.7dayz-draws` by default, configurable via `RAFFLE_LEDGER_DIR`). Do not delete or move that ledger between attempts. A crash after reservation requires review, not a reroll. The local ledger is not a hosted admin account, a cross-device lock, or independent proof of fairness.

The picker cannot independently validate a purchase export. Do not select or announce a live winner until the team verifies the official mint, qualifying Raydium pool, first cutoff and complete purchase/holder data. No payouts are made by the picker.

## Public current-holder picker

The Treasure Draw page accepts a Solana mainnet token mint and selects a single distinct on-curve owner with a positive balance. This is an independent lookup, not a verified Raydium purchase check or official prize result. It never sends SOL. PublicNode and Tatum can receive the token mint and relevant public account lookups.

The no-key endpoint only supports a quick path for mints whose top token accounts contain the full outstanding supply. The picker re-reads those accounts with the mint in the same finalized response and checks their integer balances against supply. If those accounts do not cover the supply, it requests the full indexed list. The shared public RPC may reject indexed access or large queries; the picker reports that instead of choosing from a biased sample. Token extensions that prevent supply reconciliation also fail closed. To support larger holder lists reliably, deploy a server-side indexed RPC route with a project-owned credential, request limits, and a bounded snapshot cache; do not publish that credential in the frontend.
