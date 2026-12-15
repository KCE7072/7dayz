CREATE TABLE IF NOT EXISTS ledger_balance (
  account text NOT NULL, observed_at timestamptz NOT NULL,
  cash_kobo bigint CHECK (cash_kobo >= 0),
  points_units bigint CHECK (points_units >= 0),
  source text NOT NULL CHECK (source IN ('Manual','Observed')),
  PRIMARY KEY(account,observed_at)
);
CREATE TABLE IF NOT EXISTS ledger_history (
  account text NOT NULL, id text NOT NULL, side text NOT NULL CHECK (side IN ('deposit','withdrawal')),
  occurred_at timestamptz NOT NULL, site_time text, amount_kobo bigint NOT NULL CHECK (amount_kobo > 0),
  status text NOT NULL CHECK (status IN ('completed','pending','failed','unknown')),
  source text NOT NULL CHECK (source IN ('Manual','Observed')),
  PRIMARY KEY (account,id)
);
CREATE INDEX IF NOT EXISTS ledger_history_filter ON ledger_history(account,side,occurred_at DESC);
