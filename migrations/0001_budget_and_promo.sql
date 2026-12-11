-- Neuron budget per UTC day (day = 'YYYY-MM-DD').
CREATE TABLE daily_usage (
  day TEXT PRIMARY KEY,
  public_neurons INTEGER NOT NULL DEFAULT 0,
  promo_neurons INTEGER NOT NULL DEFAULT 0
);

-- Promo codes are never stored in plaintext: hash = hex(HMAC-SHA256(PROMO_PEPPER, normalizedCode)).
-- label is for the owner only (batch name); never store emails here.
CREATE TABLE promo_codes (
  hash TEXT PRIMARY KEY,
  uses_left INTEGER NOT NULL,
  expires_at TEXT NOT NULL,
  label TEXT,
  created_at TEXT,
  last_used_at TEXT
);

CREATE INDEX promo_codes_label ON promo_codes (label);
