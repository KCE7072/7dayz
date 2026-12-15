CREATE TABLE IF NOT EXISTS treasure_draws (
  draw_date date PRIMARY KEY,
  mint text NOT NULL,
  cutoff_at timestamptz NOT NULL,
  cutoff_slot bigint NOT NULL CHECK (cutoff_slot > 0),
  roster_hash text NOT NULL,
  eligible_wallets jsonb NOT NULL,
  source_reference text NOT NULL,
  prepared_at timestamptz NOT NULL DEFAULT now(),
  winner text,
  picked_at timestamptz,
  published_at timestamptz,
  CHECK ((winner IS NULL) = (picked_at IS NULL)),
  CHECK (published_at IS NULL OR picked_at IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS treasure_draws_public ON treasure_draws (mint, draw_date DESC) WHERE published_at IS NOT NULL;
