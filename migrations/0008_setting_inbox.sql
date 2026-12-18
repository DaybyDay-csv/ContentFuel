CREATE TABLE IF NOT EXISTS setting_inbox (
  mid TEXT PRIMARY KEY,
  interaccion_id INTEGER NOT NULL,
  flujo_id INTEGER NOT NULL,
  texto TEXT NOT NULL,
  estado TEXT NOT NULL DEFAULT 'pendiente',
  mensaje_id INTEGER,
  error TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_setting_inbox_estado ON setting_inbox(estado, created_at);
INSERT OR IGNORE INTO _migraciones (fichero) VALUES ('0008_setting_inbox.sql');
