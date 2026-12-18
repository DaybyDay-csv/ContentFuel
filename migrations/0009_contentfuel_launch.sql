-- Calendario de lanzamiento: slots por hora, independientes del plan de grabación
-- (pieces impone UNIQUE(client_id, day), incompatible con RAW + Founder el mismo día).
CREATE TABLE IF NOT EXISTS contentfuel_launch (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  client_id INTEGER NOT NULL REFERENCES clients(id),
  video_ref TEXT NOT NULL,
  serie TEXT NOT NULL CHECK(serie IN ('RAW','FOUNDER')),
  filename TEXT NOT NULL,
  publish_at TEXT NOT NULL, -- ISO UTC; UI Europe/Madrid
  keyword TEXT NOT NULL DEFAULT '',
  temperatura TEXT NOT NULL DEFAULT '',
  promesa TEXT NOT NULL DEFAULT '',
  magnet_id INTEGER REFERENCES magnets(id),
  campana_id INTEGER REFERENCES campanas(id),
  flujo_id INTEGER REFERENCES setting_flujos(id),
  link_id INTEGER REFERENCES links(id),
  media_ref TEXT NOT NULL DEFAULT '',
  estado TEXT NOT NULL DEFAULT 'bloqueado' CHECK(estado IN ('bloqueado','preparado','programado','publicado')),
  bloqueo TEXT NOT NULL DEFAULT '',
  UNIQUE(client_id, video_ref),
  UNIQUE(client_id, publish_at)
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_contentfuel_launch_media ON contentfuel_launch(client_id, media_ref) WHERE media_ref <> '';
INSERT OR IGNORE INTO _migraciones (fichero) VALUES ('0009_contentfuel_launch.sql');
