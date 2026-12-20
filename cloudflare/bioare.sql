-- Cloudflare D1 only. Leaves all original Notify tables intact.
CREATE TABLE IF NOT EXISTS bioare_mito_meter (
 id TEXT PRIMARY KEY, uses INTEGER NOT NULL DEFAULT 0,
 expires INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS bioare_mito_expiry ON bioare_mito_meter(expires);
