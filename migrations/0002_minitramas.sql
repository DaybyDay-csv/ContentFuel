-- Cabecera ledger (ver §2): SOLO el nombre de este fichero.
CREATE TABLE IF NOT EXISTS _migraciones (fichero TEXT PRIMARY KEY, aplicado TEXT NOT NULL DEFAULT (datetime('now')));
INSERT OR IGNORE INTO _migraciones (fichero) VALUES ('0002_minitramas.sql');

-- Outbox del DM (port de la tabla comments de fewchat, repo/fewchat-upstream/schema.sql:102-114,
-- sobre campana_interacciones). estado gana 'encolada' | 'caducada'; 'error' = fallo TERMINAL.
ALTER TABLE campana_interacciones ADD COLUMN intentos INTEGER NOT NULL DEFAULT 0;
ALTER TABLE campana_interacciones ADD COLUMN prox_intento TEXT NOT NULL DEFAULT '';   -- próxima fecha de reintento (SQL now)
ALTER TABLE campana_interacciones ADD COLUMN error_code TEXT NOT NULL DEFAULT '';    -- error.code de Meta
ALTER TABLE campana_interacciones ADD COLUMN igsid TEXT NOT NULL DEFAULT '';         -- recipient_id que devuelve Meta
ALTER TABLE campana_interacciones ADD COLUMN comentario_ts TEXT NOT NULL DEFAULT ''; -- fecha del comentario IG (ventana 7 días)
ALTER TABLE campana_interacciones ADD COLUMN entregado_at TEXT;                      -- CUÁNDO SE ENTREGÓ el recurso (responded_at queda legacy)
ALTER TABLE campana_interacciones ADD COLUMN ultimo_envio_at TEXT;                   -- CUÁNDO salió cualquier envío (apertura o entrega): base del presupuesto 700/h

-- Hilo de la conversación por interacción (modelo messages de fewchat, schema.sql:13-24, mínimo)
CREATE TABLE IF NOT EXISTS dm_mensajes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  interaccion_id INTEGER NOT NULL,
  client_id INTEGER NOT NULL,
  direccion TEXT NOT NULL,                    -- 'in' (lead) | 'out' (nosotros)
  texto TEXT NOT NULL,
  mid TEXT,                                   -- message_id de Meta; NULL en mensajes pegados a mano
  origen TEXT NOT NULL DEFAULT '',            -- 'bot' | 'manual' | 'meta'
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_dmmsg_mid ON dm_mensajes(mid) WHERE mid IS NOT NULL AND mid != '';
CREATE INDEX IF NOT EXISTS idx_dmmsg_interaccion ON dm_mensajes(interaccion_id, id);
CREATE INDEX IF NOT EXISTS idx_dmmsg_client ON dm_mensajes(client_id, id);

-- Índices del consumidor de la cola y de la bandeja
CREATE INDEX IF NOT EXISTS idx_cint_cola ON campana_interacciones(client_id, estado, prox_intento);
CREATE INDEX IF NOT EXISTS idx_cint_campana ON campana_interacciones(campana_id, created_at);
CREATE INDEX IF NOT EXISTS idx_cint_entregado ON campana_interacciones(client_id, entregado_at);
