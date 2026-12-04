-- Cabecera de TODAS las migraciones numeradas. REGLA: cada fichero registra SOLO su propio
-- nombre (si registrara también los demás, el runner los daría por aplicados y los saltaría).
CREATE TABLE IF NOT EXISTS _migraciones (
  fichero TEXT PRIMARY KEY,
  aplicado TEXT NOT NULL DEFAULT (datetime('now'))
);
INSERT OR IGNORE INTO _migraciones (fichero) VALUES ('0001_setting.sql'); -- ← el nombre DE ESTE fichero, y solo ese

-- 2026-11-18 · Agente de setting (copiloto sobre el árbol de Ana)
-- Aplicar con: wrangler d1 execute portal-contenido --remote --file=migrations/2026-11-18-setting.sql
CREATE TABLE IF NOT EXISTS setting_flujos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  client_id INTEGER NOT NULL REFERENCES clients(id),
  campana_id INTEGER REFERENCES campanas(id),
  nombre TEXT NOT NULL,
  tono TEXT DEFAULT '',
  contexto TEXT DEFAULT '',
  arbol TEXT NOT NULL DEFAULT '{"nodos":[]}',
  estado TEXT NOT NULL DEFAULT 'borrador',
  modo TEXT NOT NULL DEFAULT 'copiloto',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_setflujo_client ON setting_flujos(client_id, created_at);

CREATE TABLE IF NOT EXISTS setting_conversaciones (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  flujo_id INTEGER NOT NULL REFERENCES setting_flujos(id),
  campana_id INTEGER,
  interaccion_id INTEGER,
  ig_username TEXT DEFAULT '',
  igsid TEXT DEFAULT '',
  nodo_id TEXT DEFAULT '',
  datos TEXT NOT NULL DEFAULT '{}',
  estado TEXT NOT NULL DEFAULT 'abierta',
  es_simulacion INTEGER NOT NULL DEFAULT 0,
  ultima_actividad TEXT NOT NULL DEFAULT (datetime('now')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_setconv_flujo ON setting_conversaciones(flujo_id, created_at);

CREATE TABLE IF NOT EXISTS setting_mensajes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  conversacion_id INTEGER NOT NULL REFERENCES setting_conversaciones(id),
  direccion TEXT NOT NULL,
  texto TEXT NOT NULL,
  nodo_id TEXT DEFAULT '',
  origen TEXT NOT NULL DEFAULT 'llm',
  enviado INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_setmsg_conv ON setting_mensajes(conversacion_id, id);
