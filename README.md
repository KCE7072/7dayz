# Private Cash Rain Ledger

A dedicated Render web service for manually entered points, cash and deposit/withdrawal records. No AK.BET credentials, account numbers or outbound account interactions. It does not transfer funds. Every history row has a source and reconciliation status. Each account uses an internal alias such as CR-01. In Manage records, save the final four phone digits as a display label without changing past entries or sharing a full phone number. A bank/mobile-wallet identity never belongs in this tracker.

npm ci && npm start. Set DATABASE_URL to a dedicated TLS PostgreSQL database and LEDGER_PASSWORD to a generated value of at least 20 characters in the service environment. The database schema initializes idempotently when the app is used. Authenticated sessions are HTTP-only, origin-bound for writes, and expire after 45 minutes. Never commit either variable. /healthz checks the process only.

Balances retain timestamped observations and aggregate the newest entry per account. Totals reflect only recorded completed transactions, not external lifetime totals. Confirm the account and date filters at the provider before interpreting coverage. History deduplicates by a private hashed reference supplied by the operator, or by account/type/timestamp/amount if unavailable; use a short nonsecret reference to separate otherwise identical legitimate records.

A future read-only collector needs a reliably verifiable wallet history view (including confirmed dates/statuses and pagination) and account-owner authorization. Do not give this app wagering, redemption, deposit or withdrawal capabilities.

## Using the dashboard

- Account labels, balance snapshots, transactions and check-ins are private behind the existing ledger password.
- Use Manage records at the bottom to register an account label, enter new records, or log an outcome for 2:00, 5:00 or 8:00 p.m. WAT. The daily session cards summarize saved outcomes across all accounts for the selected date. The past seven days can be viewed; each account gets three separately editable checkpoints per date and slot. Earlier single check-ins remain visible but do not count as completed three-checkpoint sessions.
- Use Edit beside a listed snapshot or transaction to correct the numeric values and transaction status without creating another row. A correction marks the entry as Manual and preserves the original record date.
- The ledger is manual. Session slots do not trigger reminders, account logins, claims, deposits, wagers or withdrawals.

Optional displayed rewards are recorded separately from verified cash or withdrawals. The session total uses the latest supplied claimed reward per account, never a sum of repeated sightings.

Tap any numbered check in the dashboard to open its editable outcome and displayed reward directly. The portal remains manual; there is no scheduled login or claim worker.

### Phone-linked balances
Use the signed-in Ledger panel to link an existing account or add a new one by phone, then find it by the exact number. The browser never receives a stored full number; the server uses a secret-keyed lookup and retains only the masked label and lookup token. `LEDGER_PHONE_KEY` is a 32-byte random hexadecimal secret in Render; keep it stable across redeploys. Link each phone only once. No betting-site login or credentials are stored.
For today's session, save the check outcome, displayed reward, and observed cash/points together. A correction to the same checkpoint updates the existing snapshot, and does not double-subtract fees or add to a wagering balance.

### Private CSV reports

In Transaction ledger, choose the account and a report type, then select **Download CSV**. Downloads include saved transaction history, balance observations, or session check-ins. They require a valid ledger session and never include full phone numbers or credentials. Kobo and hundredths of points are exported as exact integers; blank means not recorded. A report over 5,000 rows is rejected rather than silently truncated.
