# 7DayZ treasure draw rehearsal

Open `/raffle/` on the existing site. The preview isn't linked from the homepage and is marked noindex; it is not an admin access control. The mint check sends only the entered public address to PublicNode’s mainnet RPC and is read-only and verifies an initialized mainnet SPL/Token-2022 mint, not that it belongs to 7DayZ or that Raydium has launched it. No wallet connection, payments, official results, or scheduling is enabled.

## Scan holders and rehearse with a real-data export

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
4. Check the same mint on the raffle page and import `roster.json`. A positive balance and a purchase row yield one entry per owner, except excluded addresses. The roster is processed locally. The test draw uses browser cryptographic randomness without modulo bias, but page reloads can rerun it: it is **not** an official drawing mechanism.

## Production activation checklist

- Confirm the official mint, qualifying Raydium pool(s), minimum balance (if any), purchase/holding window, cutoff timezone and exclusions. Determine applicable rules for token purchase and chance-based SOL prizes before enabling entry or a prize draw.
- Connect a server-side transaction indexer for complete finalized Raydium buy history, validate the program/pool/mint, and reconcile the holder snapshot at the cutoff slot. A current balance alone does not prove a buy.
- Add authenticated draw operations, persist and commit the eligibility snapshot before randomness, use independently verifiable randomness, and enforce a single immutable result per draw ID. Publish the rules, eligibility hash, cutoff and verification proof. Keep prize transfers separate from the picker.
- Treat insufficient data, incomplete indexing and RPC failures as blockers; never draw from a partial roster or substitute the 20-largest-accounts endpoint.

References: [Solana getProgramAccounts](https://solana.com/developers/docs/rpc/http/getprogramaccounts), [Raydium API](https://docs.raydium.io/raydium/protocol/developers/api).
