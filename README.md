# Private Cash Rain Ledger

A dedicated Render web service for manually entered points, cash and deposit/withdrawal records. No AK.BET credentials, account numbers or outbound account interactions. It does not transfer funds. Every history row has a source and reconciliation status. Each account uses an alias such as CR-01. A bank/mobile-wallet identity never belongs in this tracker.

npm ci && npm start. Set DATABASE_URL to a dedicated TLS PostgreSQL database and LEDGER_PASSWORD to a generated value of at least 20 characters in the service environment. The database schema initializes idempotently when the app is used. Authenticated sessions are HTTP-only, origin-bound for writes, and expire after 45 minutes. Never commit either variable. /healthz checks the process only.

Balances retain timestamped observations and aggregate the newest entry per account. Totals reflect only recorded completed transactions, not external lifetime totals. Confirm the account and date filters at the provider before interpreting coverage. History deduplicates by a private hashed reference supplied by the operator, or by account/type/timestamp/amount if unavailable; use a short nonsecret reference to separate otherwise identical legitimate records.

A future read-only collector needs a reliably verifiable wallet history view (including confirmed dates/statuses and pagination) and account-owner authorization. Do not give this app wagering, redemption, deposit or withdrawal capabilities.
