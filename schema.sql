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

CREATE TABLE IF NOT EXISTS ledger_profiles (
  account text PRIMARY KEY CHECK (account ~ '^CR-[0-9]{2,3}$'),
  phone_tail text NOT NULL CHECK (phone_tail ~ '^[0-9]{4}$')
);
CREATE TABLE IF NOT EXISTS ledger_checkins (
  account text NOT NULL CHECK (account ~ '^CR-[0-9]{2,3}$'),
  day date NOT NULL,
  slot text NOT NULL CHECK (slot IN ('14','17','20')),
  outcome text NOT NULL CHECK (outcome IN ('claimed','no-claim','blocked')),
  logged_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(account,day,slot)
);
CREATE INDEX IF NOT EXISTS ledger_checkins_day ON ledger_checkins(day DESC);

CREATE TABLE IF NOT EXISTS ledger_session_checks (
  account text NOT NULL CHECK (account ~ '^CR-[0-9]{2,3}$'),
  day date NOT NULL,
  slot text NOT NULL CHECK (slot IN ('14','17','20')),
  outcome text NOT NULL CHECK (outcome IN ('claimed','no-claim','blocked')),
  checkpoint smallint NOT NULL CHECK (checkpoint BETWEEN 1 AND 3),
  logged_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(account,day,slot,checkpoint)
);
CREATE INDEX IF NOT EXISTS ledger_session_checks_day ON ledger_session_checks(day DESC);
ALTER TABLE ledger_session_checks ADD COLUMN IF NOT EXISTS reward_kobo bigint CHECK (reward_kobo IS NULL OR (outcome='claimed' AND reward_kobo>0));

ALTER TABLE ledger_session_checks ADD COLUMN IF NOT EXISTS balance_at timestamptz;
CREATE TABLE IF NOT EXISTS ledger_phone_links (
  account text PRIMARY KEY CHECK (account ~ '^CR-[0-9]{2,3}$'),
  phone_key text NOT NULL UNIQUE CHECK (phone_key ~ '^[a-f0-9]{64}$')
);
