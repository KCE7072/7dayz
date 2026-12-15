# 7DayZ Treasure Draw

The private crew portal is at `/admin/`. Paste the token CA, press **Scan holders & auto-pick**, and review the finalized slot, wallet addresses and balances. There is no upload or manual winner picker. The public `/raffle/` page looks up published winning addresses only. The crew uses **Approve & publish** on the saved official winner. No payout is sent by the site.

## Which wallets enter?

The scan counts one entry per qualifying on-curve owner with a positive token balance at the finalized scan slot. Multiple token accounts belonging to one wallet are combined. It does not check purchase history. Configure known treasury, team or other excluded wallets in `DRAW_EXCLUDED_WALLETS` where the published rules require it. On-curve does not alone establish who controls an address. Publish the eligibility rules and the timing of the scan before inviting entries.

The API reads the complete account set from a trusted Solana mainnet RPC. The 20-largest response is used only to find accounts and only accepted when those accounts and the mint are read together, and the balances account for the entire supply. The indexed fallback checks for duplicate accounts, validates mint and account data, checks that reported supply agrees before and after the scan, and reconciles balances to supply. Separate calls are not an atomic historical snapshot. If the RPC will not return the full list, supply does not reconcile, or a token extension prevents reconciliation, no wallet is picked. Official draws also require a fresh mainnet slot at or after the configured start. A current scan is not a historical cutoff snapshot.

## Server setup

- Node 22+. Build from repo root with `npm ci --prefix draw-api` and start with `npm start --prefix draw-api`.
- Set `DATABASE_URL` for a dedicated TLS Postgres ledger, `DRAW_ADMIN_PASSWORD` to a unique password of at least 20 characters, and `ALLOWED_ORIGINS` to the static frontend origins. Never put secrets in Git or frontend code.
- Confirm the official CA, timezone, Tuesday/Saturday draw start and any exclusions. Set `OFFICIAL_MINT`, `DRAW_TIME_ZONE` (IANA), `DRAW_CUTOFF` (HH:MM local start), `SOLANA_RPC_URL` (trusted indexed HTTPS mainnet RPC), and `DRAW_RULES_APPROVED=yes` only once official rules and applicable requirements are confirmed. Public fallback RPCs can be used for lookup-only mode, not official prize draws.
- Use the existing static site and the separate draw API. Configure the HTTPS API in `raffle/api-origin.mjs` and the admin CSP on a host change. `/healthz` only confirms that the server started.

A successful scan of the official CA within the configured Tuesday/Saturday window locks the roster and records its automatically selected wallet atomically as one database row. A unique date constraint prevents rerolls and concurrent publication of multiple winners. A repeated submission returns the same saved result. A different CA only shows wallet balances; it never selects a winner or enters the draw ledger. Outside an official draw window, scanning the configured official CA can show balances but cannot pick. The random choice uses Node cryptographic randomness; it isn't independently verifiable randomness. Keep the locked roster for audit and never delete it to reroll.

Holder details are private to the authenticated crew session, paginated, and retained in memory for ten minutes. The public API never returns balances, nonwinners or unpublished winners.
