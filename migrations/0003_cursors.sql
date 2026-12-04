-- Cabecera ledger (§2): SOLO el nombre de este fichero.
CREATE TABLE IF NOT EXISTS _migraciones (fichero TEXT PRIMARY KEY, aplicado TEXT NOT NULL DEFAULT (datetime('now')));
INSERT OR IGNORE INTO _migraciones (fichero) VALUES ('0003_cursors.sql');

-- Marca de agua por media (port del watermark de fewchat, repo/fewchat-upstream/src/comment_sync.ts:30-33)
CREATE TABLE IF NOT EXISTS audiencia_cursor (
  client_id INTEGER NOT NULL,
  ig_media_id TEXT NOT NULL,
  leido_hasta TEXT NOT NULL DEFAULT '',     -- timestamp IG del comentario más nuevo ya leído
  actualizado TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (client_id, ig_media_id)
);

-- Estado de lectura POR CLIENTE: última pasada y última fila procesada (para rotar clientes y
-- para que F7 detecte al cliente desatendido; una clave global en app_config no lo permite).
CREATE TABLE IF NOT EXISTS audiencia_cliente (
  client_id INTEGER PRIMARY KEY,
  ultima_lectura TEXT NOT NULL DEFAULT '',
  ultimo_error TEXT NOT NULL DEFAULT ''
);
