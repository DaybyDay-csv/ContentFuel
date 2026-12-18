CREATE TABLE IF NOT EXISTS _migraciones (fichero TEXT PRIMARY KEY, aplicado TEXT NOT NULL DEFAULT (datetime('now')));
ALTER TABLE leads ADD COLUMN utm_source TEXT DEFAULT '';
ALTER TABLE leads ADD COLUMN utm_medium TEXT DEFAULT '';
ALTER TABLE leads ADD COLUMN utm_campaign TEXT DEFAULT '';
ALTER TABLE leads ADD COLUMN utm_content TEXT DEFAULT '';
INSERT OR IGNORE INTO _migraciones (fichero) VALUES ('0007_leads_utm.sql');
