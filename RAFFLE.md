# 7DayZ Treasure Draw

The homepage links to the public page at `/raffle/`. It shows eligibility and results status. It has no public picker, upload, wallet connection, transaction signing, or payment controls. Prizes are paid separately by the 7DayZ team.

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
