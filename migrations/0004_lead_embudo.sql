-- Cabecera ledger (§2): SOLO el nombre de este fichero.
CREATE TABLE IF NOT EXISTS _migraciones (fichero TEXT PRIMARY KEY, aplicado TEXT NOT NULL DEFAULT (datetime('now')));
INSERT OR IGNORE INTO _migraciones (fichero) VALUES ('0004_lead_embudo.sql');

ALTER TABLE magnet_leads ADD COLUMN email_enviado INTEGER NOT NULL DEFAULT 0;
ALTER TABLE magnet_leads ADD COLUMN ip_hash TEXT NOT NULL DEFAULT '';     -- freno por IP (port /api/lead)

-- Log de eventos de descarga (port del modelo clicks de fewchat, schema.sql:132-138):
-- magnet_leads sigue siendo "una fila por email+magnet"; cada descarga añade aquí un evento.
CREATE TABLE IF NOT EXISTS magnet_descargas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  magnet_id INTEGER NOT NULL,
  campana_id INTEGER,
  client_id INTEGER NOT NULL,
  email TEXT NOT NULL,
  interaccion_id INTEGER,
  ip_hash TEXT NOT NULL DEFAULT '',           -- freno por IP (el contador vive aquí, no en magnet_leads)
  utm_campaign TEXT DEFAULT '',
  utm_content TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_mdesc_magnet ON magnet_descargas(magnet_id, id);
CREATE INDEX IF NOT EXISTS idx_mdesc_campana ON magnet_descargas(campana_id);
CREATE INDEX IF NOT EXISTS idx_mdesc_ip ON magnet_descargas(ip_hash, created_at);

-- Índices que el embudo ya usa sin ellos (datos-06, embudo-11)
CREATE INDEX IF NOT EXISTS idx_mlead_campana ON magnet_leads(campana_id);
CREATE INDEX IF NOT EXISTS idx_mlead_interaccion ON magnet_leads(interaccion_id);
CREATE INDEX IF NOT EXISTS idx_mlead_magnet ON magnet_leads(magnet_id);

-- Forma canónica de la keyword (datos-12). El backfill NO es lower() en SQL: la normalización
-- canónica es normKw del worker (sin tildes ni apóstrofes, worker.js:948); la recalcula C4.4 con un
-- endpoint de un solo uso. Aquí solo se crea la columna vacía.
ALTER TABLE campanas ADD COLUMN keyword_norm TEXT NOT NULL DEFAULT '';
CREATE INDEX IF NOT EXISTS idx_campanas_kwnorm ON campanas(client_id, keyword_norm);
