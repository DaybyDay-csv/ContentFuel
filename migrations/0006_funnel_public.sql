-- Cabecera ledger (§2): SOLO el nombre de este fichero.
CREATE TABLE IF NOT EXISTS _migraciones (fichero TEXT PRIMARY KEY, aplicado TEXT NOT NULL DEFAULT (datetime('now')));

-- Lead magnets internos (VSL / guía / quiz / muestra): origen de captación sobre la bandeja global.
ALTER TABLE leads ADD COLUMN origen TEXT DEFAULT '';

-- Quiz `/diagnostico`: una fila por intento; sin email hasta que el propio usuario lo ponga.
CREATE TABLE IF NOT EXISTS quiz_sesiones (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  token TEXT NOT NULL UNIQUE,                 -- token corto base62 para el resultado público
  answers TEXT NOT NULL DEFAULT '{}',         -- JSON: {eslabon:[p1,p2]}
  scores TEXT NOT NULL DEFAULT '{}',          -- JSON: {eslabon:score}
  debil TEXT NOT NULL DEFAULT '',
  email TEXT DEFAULT '',                      -- solo si el usuario lo da; sin dedupe forzado
  utm_source TEXT DEFAULT '',
  utm_medium TEXT DEFAULT '',
  utm_campaign TEXT DEFAULT '',
  utm_content TEXT DEFAULT '',
  ip_hash TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'completado',  -- completado | abandonado
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_quiz_created ON quiz_sesiones(created_at);

-- Muestra `/muestra`: entrada del motor + revisión humana antes del envío.
CREATE TABLE IF NOT EXISTS muestras (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  token TEXT NOT NULL UNIQUE,                 -- token corto base62 para la página pública
  email TEXT NOT NULL,
  nombre TEXT NOT NULL,
  marca TEXT DEFAULT '',
  inputs TEXT NOT NULL DEFAULT '{}',          -- JSON limpio del formulario (sin URLs arbitrarias)
  estado TEXT NOT NULL DEFAULT 'recibida',    -- recibida | en_revision | lista_para_enviar | enviada | error
  resultado TEXT DEFAULT '',                  -- JSON de guiones/playbook generado
  revisor TEXT DEFAULT '',
  ip_hash TEXT DEFAULT '',
  utm_source TEXT DEFAULT '',
  utm_medium TEXT DEFAULT '',
  utm_campaign TEXT DEFAULT '',
  utm_content TEXT DEFAULT '',
  email_enviado INTEGER NOT NULL DEFAULT 0,
  entregado_manual INTEGER NOT NULL DEFAULT 0,
  notas TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_muestras_created ON muestras(created_at);
CREATE INDEX IF NOT EXISTS idx_muestras_estado ON muestras(estado);
CREATE INDEX IF NOT EXISTS idx_muestras_email ON muestras(email);

INSERT OR IGNORE INTO _migraciones (fichero) VALUES ('0006_funnel_public.sql');
