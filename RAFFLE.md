# 7DayZ Treasure Draw

- Public: `/raffle/`. Paste the official token CA to see published winners only. No public picker, signing, payment or wallet connection.
- Crew: `/admin/`. Enter the crew password and upload a clear JPG or PNG showing the full token CA. The portal reads the CA and, after the configured cutoff, locks the roster only from its connected eligibility source. Pick once, then publish after reviewing the winning address. No payout automation.
- The public site stays on its existing Render Static Site. The Node draw API is separate and only allows the configured browser origins. Postgres stores the locked roster, picked winner and publication state across restarts.

## Enable the crew dashboard

Use Node 22+, `npm ci --prefix draw-api` and `npm start --prefix draw-api`. Deploy from the repo root because the API shares the raffle validation module. Set `DATABASE_URL` to a dedicated TLS Postgres database. The API applies its idempotent schema before serving results. Set `DRAW_ADMIN_PASSWORD` to a unique, generated password of at least 20 characters in the API environment, never in the static site, Git or chat. Sign-in grants a 45-minute session held only in memory; a restart or page reload requires sign-in. A shared password does not identify individual operators. Rotate it if access changes.

Configure `ALLOWED_ORIGINS` with the frontend origins, and `raffle/api-origin.mjs` and the admin page CSP with the HTTPS API origin. Do not expose generic RPC forwarding. `/healthz` confirms the API process is up, not that draws have been enabled.

Before activating draws, confirm the official Solana mint, timezone, cutoff (HH:MM), qualifying venues, minimum balance if any, entry and exclusion rules, and applicable prize-draw requirements. Set `OFFICIAL_MINT`, `DRAW_TIME_ZONE` (IANA), `DRAW_CUTOFF`, a trusted mainnet `SOLANA_RPC_URL` and then `DRAW_RULES_APPROVED=yes`. No pick or roster import is possible before the configured cutoff, or on dates other than Tuesday and Saturday in that timezone. A picked result can be published later.

## Verify eligibility before locking the roster

One entry per buyer wallet with a positive balance at the announced cutoff, excluding vaults, treasury and other ineligible owners. Transfers and airdrops alone do not qualify. Use a trusted transaction indexer with complete finalized successful swap coverage, including direct fills and aggregator routes on all supported Solana venues. Verify the mint, fill recipient owner, and exact historical holder snapshot at the finalized cutoff slot. Do not substitute Raydium-only exports, recent balances, 20-largest accounts, partial pages or guessed winners. Only lock a reviewed snapshot. The dashboard does not fetch or certify complete purchase or historical balance data; its RPC check validates that the submitted slot was finalized near the cutoff, not the roster contents. The operator must independently verify the exact slot, supply reconciliation, and source completeness.

Screenshots are processed in memory on the draw API and are not retained. OCR identifies the token address, not the eligible wallets. The screenshot form never accepts JSON or trusts wallet lists shown in an image.

Configure a trusted HTTPS snapshot endpoint with `DRAW_SNAPSHOT_SOURCE_URL` and optional `DRAW_SNAPSHOT_SOURCE_TOKEN`; the API requests the exact mint, draw date and cutoff via `mint`, `date` and `cutoffUnix` query parameters. The response is the version 1 snapshot (mint, slot, buyers, holders with wallet and integer-string amount, excluded) plus `drawDate` (YYYY-MM-DD), `cutoffUnix` (seconds), `coverage: "reviewed-finalized-multi-venue"`, and a private `sourceReference` for the reviewed export. The existing `scripts/raffle-snapshot.mjs` reads *current* finalized accounts, not exact historical holdings, and does not independently verify purchase history. It is a preparation aid, not authority for a production snapshot.

The roster is hashed before the pick. Postgres row locking and one dated record prevent rerolls and concurrent duplicate draws. The server uses unbiased Node cryptographic randomness. This is not independent, publicly verifiable randomness. If the operator’s published rules require independently verifiable randomness, add it before activation. Don't delete ledger rows to rerun a draw. Back up the database and retain reviewed snapshot evidence privately.
