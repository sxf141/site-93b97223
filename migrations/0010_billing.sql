CREATE TABLE IF NOT EXISTS billing_subscriptions (
  subscription_id TEXT PRIMARY KEY, buyer TEXT NOT NULL, tier TEXT NOT NULL,
  paid_until TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS billing_buyer ON billing_subscriptions(buyer, paid_until);
