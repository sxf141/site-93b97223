CREATE TABLE IF NOT EXISTS billing_orders (
 ref TEXT PRIMARY KEY, project TEXT NOT NULL, store TEXT NOT NULL, mode TEXT NOT NULL,
 buyer TEXT NOT NULL, product TEXT NOT NULL, tier TEXT NOT NULL, period TEXT NOT NULL,
 currency TEXT NOT NULL, cents INTEGER NOT NULL, coupon TEXT,
 session_id TEXT UNIQUE, order_id TEXT, created_at TEXT NOT NULL,
 UNIQUE(store,mode,order_id)
);
CREATE INDEX IF NOT EXISTS billing_orders_buyer ON billing_orders(buyer,created_at);
