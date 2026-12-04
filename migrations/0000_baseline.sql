-- Cabecera de TODAS las migraciones numeradas. REGLA: cada fichero registra SOLO su propio
-- nombre (si registrara también los demás, el runner los daría por aplicados y los saltaría).
CREATE TABLE IF NOT EXISTS _migraciones (
  fichero TEXT PRIMARY KEY,
  aplicado TEXT NOT NULL DEFAULT (datetime('now'))
);
INSERT OR IGNORE INTO _migraciones (fichero) VALUES ('0000_baseline.sql'); -- ← el nombre DE ESTE fichero, y solo ese

-- schema.sql — Portal de contenido DaybyDay (D1/SQLite)
--
-- Regenerado desde la D1 remota (portal-contenido, sqlite_master) el 2026-09-29.
-- Actualizado 2026-09-30 con las ALTER/CREATE del pipeline de análisis (P1):
-- clients.pipeline_* / estrategia_* / material_* / kw_default, pieces.gestor_nota y
-- la tabla pipeline_recoleccion.
-- Actualizado 2026-10-02 (build YouTube/TikTok): pieces.review_status/razones y la tabla
-- forense (revisión de piezas, ya en D1 remoto), pieces.titulo_b/capitulos/tags/thumbnail/
-- shorts/thumb_key (capa long del redactor-YT) y clients.yt_playbook (etapa F1 YT).
-- Actualizado 2026-10-03 (feedback-escritor): tabla aprendizajes (memoria por cliente:
-- feedback de la mesa tipo 'guion' con reescritura en cola aplicada=0, y aprendizaje
-- validado de la forense tipo 'forense').
-- Actualizado 2026-10-07 (forense de vídeos del cliente): clients.canales/forense_cliente/
-- forense_cliente_estado/experiencia_tips y pipeline_recoleccion.tipo (referente | cliente).
-- Actualizado 2026-10-08 (Qué pide tu audiencia): tabla audiencia_senales (comentarios IG
-- ingeridos; DMs fase 2) + clients.audiencia_demanda/audiencia_updated_at.
-- Actualizado 2026-10-09 (pestaña Ponderaciones): tablas ponderaciones y ofertas (matriz de
-- nicho + variables de cliente + ofertas ponderables), clients.ponderaciones_estado/mezcla_*/
-- formula_* (gate «Confirmar ponderaciones» entre estrategia y redacción) y las 4 columnas
-- estructuradas del redactor v2 en pieces (hook_tipo/cta_tipo/tema/accion_estrategia).
-- Orden de columnas, tipos, defaults y constraints son los reales de producción:
-- las columnas añadidas por ALTER TABLE conservan su posición al final (p.ej.
-- clients: nicho..notas y luego tier..style_ref_key tras created_at).
-- Índices: los 7 de la D1 remota (2026-09-29) más los que fue añadiendo cada actualización
-- (p. ej. los UNIQUE de ponderaciones/ofertas, 2026-10-09).
-- No se declaran: _cf_KV (interna de D1) ni sqlite_sequence (se crea sola con
-- AUTOINCREMENT).

-- P1 Stripe (2026-10-01): configuración key/value del portal — ids de Stripe escritos por
-- POST /api/admin/stripe/setup (stripe_product_id, stripe_price_*, stripe_plink_*, stripe_setup_at).
CREATE TABLE IF NOT EXISTS app_config (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS assets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  piece_id INTEGER NOT NULL REFERENCES pieces(id),
  client_id INTEGER NOT NULL,
  r2_key TEXT NOT NULL,
  filename TEXT NOT NULL,
  size INTEGER DEFAULT 0,
  uploaded_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_assets_piece ON assets(piece_id);

CREATE TABLE IF NOT EXISTS avisos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  client_id INTEGER NOT NULL,
  piece_id INTEGER,
  texto TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pendiente',  -- pendiente | enviado
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS cal_accounts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  client_id INTEGER NOT NULL,
  provider TEXT NOT NULL,         -- google | outlook
  email TEXT DEFAULT '',
  refresh_enc TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'activa',
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(client_id, provider)
);

CREATE TABLE IF NOT EXISTS clients (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL UNIQUE,
  code_hash TEXT NOT NULL,
  strategy TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'active',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  -- añadidas por ALTER TABLE (orden real de la D1):
  nicho TEXT DEFAULT '',
  voz TEXT DEFAULT '',
  diferenciador TEXT DEFAULT '',
  historia TEXT DEFAULT '',
  preferencias TEXT DEFAULT '',
  experiencia TEXT DEFAULT '',
  contacto TEXT DEFAULT '',
  notas TEXT DEFAULT '',
  tier TEXT NOT NULL DEFAULT 'plan',              -- tier del cliente (default 'plan')
  cal_token TEXT DEFAULT '',                      -- token de acceso al calendario
  video_counter INTEGER NOT NULL DEFAULT 0,
  style_status TEXT NOT NULL DEFAULT 'pending',   -- pending | received | confirmed
  style_proposal TEXT DEFAULT '',
  style_ref_key TEXT DEFAULT '',                  -- R2 key de la referencia de estilo
  -- añadidas por ALTER TABLE (2026-09-29, T3.1/T3.2 referentes):
  referentes_propuestos TEXT DEFAULT '',          -- JSON {fiables:[{handle,nombre,razon}], mapa:[{handle,nombre}]}
  referentes_estado TEXT DEFAULT '',              -- '' | 'propuesta' | 'aprobada'
  -- añadidas por ALTER TABLE (2026-09-29, T2.1/T2.2 ficha):
  ficha_propuesta TEXT DEFAULT '',                -- JSON {columna: valor} propuesto por el agente (circuito propuesta→revisión→aplicar)
  ficha_estado TEXT DEFAULT '',                   -- '' (sin propuesta) | 'propuesta' | 'confirmada'
  -- añadidas por ALTER TABLE (2026-09-30, P1 pipeline de análisis):
  pipeline_status TEXT DEFAULT '',                -- '' | recoleccion | informe | perfil | playbook | estrategia | redaccion | plan_propuesto
  pipeline_note TEXT DEFAULT '',                  -- última anotación del runner (etapa OK + timestamp, o ERROR: mensaje)
  nicho_informe TEXT DEFAULT '',                  -- JSON del informe de nicho (etapa informe)
  perfil_cliente TEXT DEFAULT '',                 -- JSON del perfil del cliente (etapa perfil)
  playbook TEXT DEFAULT '',                       -- JSON del playbook (etapa playbook)
  estrategia_medios TEXT DEFAULT '',              -- JSON array de strings (máx 12 medios)
  estrategia_funnel TEXT DEFAULT '',              -- funnel propuesto (≤20000 chars)
  estrategia_estado TEXT DEFAULT '',              -- '' | propuesta | confirmada
  material_bruto TEXT DEFAULT '',                 -- material en bruto del cliente (≤200000 chars)
  material_ready INTEGER DEFAULT 0,               -- 1 cuando hay material servible para el agente
  kw_default TEXT DEFAULT '',                     -- kw por defecto para el auto-link de atribución en approved
  -- añadidas por ALTER TABLE (2026-10-01, P1 Stripe): registro de pago
  pago_plan TEXT DEFAULT '',                      -- '' | 3m | 6m | 12m | monthly
  pago_status TEXT DEFAULT '',                    -- '' | pendiente | pagado
  pago_promo TEXT DEFAULT '',                     -- código de promo aplicado (p. ej. ANA)
  -- añadida por ALTER TABLE (2026-10-02, F1/F2 YouTube): playbook YT del investigador
  -- (JSON: metricas/temas/titulos/duraciones/retencion/cta_midroll/huecos). La etapa
  -- yt_recoleccion lo escribe y pasa a yt_redaccion (hooks pipeline-queue/pipeline-result).
  yt_playbook TEXT DEFAULT '',
  -- añadidas por ALTER TABLE (2026-10-07, forense de vídeos del cliente):
  canales TEXT DEFAULT '',                        -- redes del propio cliente (texto libre: "@handle IG · youtube.com/@canal" — Analizar crea la fila tipo='cliente')
  forense_cliente TEXT DEFAULT '',                -- JSON del desglose vídeo a vídeo de SUS top (etapa forense_cliente: videos[], tips, huecos)
  forense_cliente_estado TEXT DEFAULT '',         -- '' | 'propuesta' | 'aprobada' | 'descartada' | 'omitida'
  experiencia_tips TEXT DEFAULT '',               -- JSON de los tips aprobados (hooks/cuerpos/temas/ctas/autoridad/explainers) — alimenta al redactor y al perfil
  -- añadidas por ALTER TABLE (2026-10-08, Qué pide tu audiencia):
  audiencia_demanda TEXT DEFAULT '',              -- JSON de la demanda destilada por la etapa `audiencia` (demanda[], objeciones[], temas_emergentes[], ponderacion, huecos[])
  audiencia_updated_at TEXT DEFAULT '',           -- última pasada de la etapa `audiencia`
  -- añadidas por ALTER TABLE (2026-10-09, pestaña Ponderaciones): gate «Confirmar ponderaciones»
  -- entre estrategia y redacción (la etapa `ponderaciones` propone; Pablo edita/confirma)
  ponderaciones_estado TEXT DEFAULT '',           -- '' | propuesta | confirmada | cambios_pendientes
  mezcla_cliente REAL DEFAULT 0.6,                -- mezcla cliente↔nicho de la quincena (0-1; default 0,6)
  formula_final TEXT DEFAULT '',                  -- fórmula de la quincena compuesta por el worker (mitades + mezcla + ponderación vigente) ≤4000
  formula_ts TEXT DEFAULT '',                     -- timestamp de la última confirmación ('' = nunca confirmada)
  formula_cliente TEXT DEFAULT '',                -- mitad CLIENTE de la fórmula (texto del LLM): el worker recompone formula_final con la mezcla vigente (única implementación)
  formula_nicho TEXT DEFAULT '',                  -- mitad NICHO de la fórmula (texto del LLM)
  mezcla_manual INTEGER NOT NULL DEFAULT 0        -- 1 = mezcla fijada a mano (la propuesta de la etapa no la pisa; el manual manda)
);

CREATE TABLE IF NOT EXISTS feedback (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  piece_id INTEGER NOT NULL,
  client_id INTEGER NOT NULL,
  vote TEXT NOT NULL,           -- mas | menos
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(piece_id, client_id)
);

-- forense (2026-10-02, ya en la D1 remota): ficha de revisión forense por pieza
-- (checklist hook/tema/tono/CTA + nota, aprendizaje y estado de revisión).
CREATE TABLE IF NOT EXISTS forense (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  piece_id INTEGER NOT NULL UNIQUE REFERENCES pieces(id),
  client_id INTEGER NOT NULL,
  ciclo TEXT DEFAULT '',
  hook_ok TEXT DEFAULT '',
  tema_ok TEXT DEFAULT '',
  tono_ok TEXT DEFAULT '',
  cta_ok TEXT DEFAULT '',
  nota TEXT DEFAULT '',
  aprendizaje TEXT DEFAULT '',
  revisada INTEGER NOT NULL DEFAULT 0,
  revisor TEXT DEFAULT '',
  aprobada INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_forense_client ON forense(client_id);

CREATE TABLE IF NOT EXISTS leads (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre TEXT NOT NULL,
  email TEXT NOT NULL,
  telefono TEXT DEFAULT '',
  marca TEXT NOT NULL,
  instagram TEXT DEFAULT '',
  mensaje TEXT DEFAULT '',
  ip_hash TEXT DEFAULT '',
  email_sent INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'nueva',   -- nueva | atendida | call_venta | confirmado | cliente
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  notas TEXT DEFAULT '',
  client_id INTEGER,                      -- relleno al convertir en cliente
  -- añadidas por ALTER TABLE (2026-09-29, captura de la call de venta):
  venta_transcript TEXT DEFAULT '',       -- transcript de la call de venta (Google Meet)
  ana_form TEXT DEFAULT '',               -- form que rellena Ana al captar (viaja al onboarding)
  -- añadidas por ALTER TABLE (2026-10-01, P1 Stripe): registro de pago
  pago_plan TEXT DEFAULT '',              -- '' | 3m | 6m | 12m | monthly
  pago_status TEXT DEFAULT '',            -- '' | pendiente | pagado
  pago_promo TEXT DEFAULT ''              -- código de promo aplicado (p. ej. ANA)
);
CREATE INDEX IF NOT EXISTS idx_leads_created ON leads(created_at);

CREATE TABLE IF NOT EXISTS links (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,                      -- slug corto aleatorio (7 chars base62) → /l/{slug}
  client_id INTEGER NOT NULL REFERENCES clients(id),
  video_ref TEXT NOT NULL,                        -- CF_NNNN de la pieza (eslabón kw → vídeo → link)
  kw TEXT DEFAULT '',
  destino TEXT NOT NULL,                          -- URL de destino sin UTM
  final_url TEXT NOT NULL,                        -- destino + utm_source/medium/campaign/content
  clicks INTEGER DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS metrics (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  piece_id INTEGER NOT NULL REFERENCES pieces(id),
  views INTEGER DEFAULT 0,
  likes INTEGER DEFAULT 0,
  comments INTEGER DEFAULT 0,
  shares INTEGER DEFAULT 0,
  reach INTEGER DEFAULT 0,
  saves INTEGER,                            -- guardados (insights IG; NULL = aún no capturado)
  avg_watch_ms INTEGER,                     -- visualización media del reel en ms (retención, proxy sin curva por segundo)
  captured_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_metrics_piece ON metrics(piece_id);

CREATE TABLE IF NOT EXISTS onboarding (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  client_id INTEGER NOT NULL UNIQUE,
  lead_id INTEGER,
  call_transcript TEXT DEFAULT '',  -- transcript de la call de cualificación/venta
  ana_brief TEXT DEFAULT '',        -- dossier que pasa Ana de antemano
  investigacion TEXT DEFAULT '',    -- nicho, referentes, ganchos que funcionan
  notas TEXT DEFAULT '',            -- redacción y plan de contenido
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  ana_form TEXT DEFAULT '',         -- añadida por ALTER TABLE (2026-09-29): form de Ana heredado del lead
  web TEXT DEFAULT ''               -- añadida por ALTER TABLE (2026-10-02): web de la marca (análisis de presencia del agente de ficha)
);

CREATE TABLE IF NOT EXISTS piece_notes (
  client_id INTEGER NOT NULL,
  piece_id INTEGER NOT NULL,
  notes TEXT DEFAULT '[]',        -- JSON [{i: bulletIndex, t: texto}]
  script_override TEXT DEFAULT '',-- guión editado por el cliente (opcional)
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(client_id, piece_id)
);

CREATE TABLE IF NOT EXISTS pieces (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  client_id INTEGER NOT NULL REFERENCES clients(id),
  day TEXT NOT NULL,                              -- YYYY-MM-DD
  title TEXT NOT NULL,
  stage TEXT NOT NULL DEFAULT 'educar',           -- educar|entretener|conectar|convertir
  why TEXT DEFAULT '',                            -- info mínima para mentalizarse
  bullets TEXT DEFAULT '[]',                      -- JSON array de strings
  script TEXT DEFAULT '',                         -- guión palabra por palabra
  format TEXT DEFAULT 'reel',
  status TEXT NOT NULL DEFAULT 'planned',         -- planned|grabado|editing|scheduled|published
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  caption TEXT DEFAULT '',                        -- caption IG (opcional; fallback título)
  video_ref TEXT DEFAULT '',                      -- referencia de vídeo elegida por el cliente
  staging TEXT DEFAULT '',                        -- staging de vídeo en curso
  -- añadida por ALTER TABLE (2026-09-30, P1): nota del gestor para el agente redactor
  gestor_nota TEXT DEFAULT '',
  -- añadidas por ALTER TABLE (2026-10-02, revisión admin): estado de revisión de la pieza y razones
  review_status TEXT NOT NULL DEFAULT 'aprobado', -- aprobado | pendiente (índice parcial idx_pieces_pendientes)
  razones TEXT DEFAULT '',
  -- añadida por ALTER TABLE (2026-10-02, F4 YouTube): videoId del upload resumable (idempotencia yt-queue/yt-run)
  yt_video_id TEXT DEFAULT '',
  -- añadida por ALTER TABLE (2026-10-02, TT): publish_id del borrador TikTok (Content Posting API inbox; idempotencia)
  tt_publish_id TEXT DEFAULT '',
  -- añadidas por ALTER TABLE (2026-10-02, F2/F4 YouTube): capa long del redactor-YT — las persiste
  -- upsertPieces (13 claves del contrato: 8 base + estas 5) y las consume ytUpload.
  titulo_b TEXT DEFAULT '',                       -- título B del A/B (Pablo elige A o B antes de subir)
  capitulos TEXT DEFAULT '',                      -- capítulos «MM:SS Título» (ytUpload los añade a la descripción; YouTube los detecta)
  tags TEXT DEFAULT '[]',                         -- JSON array de strings (tags del vídeo; ytUpload las manda en el snippet)
  thumbnail TEXT DEFAULT '',                      -- brief de thumbnail (idea visual + texto ≤4 palabras) para el diseño de Miguel
  shorts TEXT DEFAULT '[]',                       -- JSON array [{n,titulo,hook,rango,cta}] — plan de recycling de shorts
  thumb_key TEXT DEFAULT '',                      -- R2 key del diseño de thumbnail subido (ytUpload → thumbnails.set; ≤2 MB)
  -- añadidas por ALTER TABLE (2026-10-09, pestaña Ponderaciones): campos estructurados que el
  -- redactor v2 produce por pieza (chips de la mesa de guiones y de la pestaña PLAN del cliente)
  hook_tipo TEXT DEFAULT '',                      -- tipo de hook de la pieza («H-05 · Verdad inesperada»)
  cta_tipo TEXT DEFAULT '',                       -- tipo de CTA de la pieza («C-02 · Guardado»)
  tema TEXT DEFAULT '',                           -- tema corto de la pieza (≤200 chars)
  accion_estrategia TEXT DEFAULT '',              -- qué oferta/etapa de funnel empuja la pieza ('' si ninguna)
  UNIQUE(client_id, day)
);
CREATE INDEX IF NOT EXISTS idx_pieces_client_day ON pieces(client_id, day);
CREATE INDEX IF NOT EXISTS idx_pieces_pendientes ON pieces(client_id) WHERE review_status = 'pendiente';

-- P1 pipeline de análisis (2026-09-30): una fila por referente fiable a recolectar.
-- El runner marca estado='hecha' al postear material por /api/hooks/pipeline-result.
-- JEV entrega el material por POST /api/hooks/recoleccion-material (marca 'hecha').
CREATE TABLE IF NOT EXISTS pipeline_recoleccion (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  client_id INTEGER NOT NULL REFERENCES clients(id),
  handle TEXT NOT NULL,                           -- @handle del referente fiable (IG) o canal YT
  estado TEXT NOT NULL DEFAULT 'pendiente',       -- pendiente | hecha
  material TEXT DEFAULT '',                       -- material recolectado del handle
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  plataforma TEXT DEFAULT 'instagram',            -- añadida por ALTER (2026-10-04): instagram | youtube | web
  url TEXT DEFAULT '',                            -- añadida por ALTER (2026-10-04): URL EXACTA del perfil — la que JEV necesita para scrapear
  tipo TEXT DEFAULT 'referente'                   -- añadida por ALTER (2026-10-07): referente | cliente (contenido propio: métricas + transcripciones de sus top)
);

-- Feedback-escritor (2026-10-03): memoria de aprendizajes por cliente.
-- tipo 'guion'   → feedback del gestor en la mesa sobre una pieza (piece_id); aplicada=0
--                  = REESCRITURA EN COLA (el runner la ejecuta en su ciclo y marca aplicada=1
--                  por POST /api/hooks/aprendizaje-ok). La pieza vuelve a review_status
--                  'pendiente' (gate de mesa) hasta que la reescritura la reemplace por day.
-- tipo 'forense' → aprendizaje validado por Ana al aprobar el análisis (además de volcarse
--                  al playbook); aplicada=1 porque no genera reescritura: es memoria que el
--                  escritor recibe junto a los de tipo 'guion' en cada reescritura.
CREATE TABLE IF NOT EXISTS aprendizajes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  client_id INTEGER NOT NULL REFERENCES clients(id),
  tipo TEXT NOT NULL DEFAULT 'guion',             -- guion | forense
  piece_id INTEGER,                               -- pieza objetivo (guion) | null (forense)
  texto TEXT NOT NULL,
  aplicada INTEGER NOT NULL DEFAULT 0,            -- 0 = reescritura en cola | 1 = aplicada/memoria
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_aprendizajes_pendientes ON aprendizajes(client_id) WHERE aplicada = 0;

CREATE TABLE IF NOT EXISTS requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  client_id INTEGER NOT NULL,
  tipo TEXT NOT NULL,           -- tipo de solicitud
  nota TEXT DEFAULT '',
  para TEXT DEFAULT '',         -- fecha objetivo (YYYY-MM-DD) o ''
  status TEXT NOT NULL DEFAULT 'nuevo',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  subject TEXT NOT NULL,        -- client:<id> | admin
  role TEXT NOT NULL,           -- client | admin
  exp INTEGER NOT NULL          -- epoch seconds
);

CREATE TABLE IF NOT EXISTS social_accounts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  client_id INTEGER NOT NULL,
  platform TEXT NOT NULL DEFAULT 'instagram',
  ig_user_id TEXT DEFAULT '',
  username TEXT DEFAULT '',
  token_enc TEXT NOT NULL,        -- AES-GCM con SOCIAL_KEY
  token_exp TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'activa',  -- activa | caducada
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(client_id, platform)
);

CREATE TABLE IF NOT EXISTS social_posts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  piece_id INTEGER NOT NULL,
  client_id INTEGER NOT NULL,
  ig_media_id TEXT DEFAULT '',
  permalink TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'queued',  -- queued | published | failed
  error TEXT DEFAULT '',
  posted_at TEXT
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_social_posts_piece ON social_posts(piece_id);

-- «Qué pide tu audiencia» (2026-10-08): señales de la comunidad del cliente ingeridas desde la
-- API de Meta (comentarios de sus posts y de los publicados por nosotros; DMs = fase 2 con el
-- mismo esquema, fuente='dm'). Alimentan la etapa `audiencia` del pipeline.
CREATE TABLE IF NOT EXISTS audiencia_senales (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  client_id INTEGER NOT NULL REFERENCES clients(id),
  fuente TEXT NOT NULL DEFAULT 'comment',         -- comment | dm (fase 2)
  id_externo TEXT NOT NULL,                       -- id del comentario/mensaje en Meta (dedupe)
  media_ref TEXT DEFAULT '',                      -- ig_media_id del post comentado
  autor TEXT DEFAULT '',                          -- @username público
  texto TEXT DEFAULT '',
  likes INTEGER DEFAULT 0,
  publicado_ts TEXT DEFAULT '',
  clasificacion TEXT DEFAULT '',                  -- la escribe la etapa `audiencia`
  tema TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(client_id, fuente, id_externo)
);
CREATE INDEX IF NOT EXISTS idx_audiencia_client ON audiencia_senales(client_id, publicado_ts);

CREATE TABLE IF NOT EXISTS winners (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  client_id INTEGER NOT NULL REFERENCES clients(id),
  video_ref TEXT NOT NULL,
  kw TEXT DEFAULT '',
  conversions INTEGER DEFAULT 0,
  revenue REAL DEFAULT 0,
  last_sync TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(client_id, video_ref)
);

-- Pestaña Ponderaciones (2026-10-09, SPEC-PONDERACIONES-ADMIN §F1): una fila por celda de las
-- tablas de la pestaña. bloque='nicho' → matriz referentes × (hook|tema|cta) con el estado que
-- fija el clasificador determinista del runner; bloque='performance' → tops del propio cliente;
-- bloque='comunidad' → demanda (fuente comentario|dm). peso_propuesto lo escribe la etapa
-- `ponderaciones`; peso_manual lo escribe Pablo (NULL = sin override — el manual manda).
-- `estado` de la FILA (referente/vídeo) no tiene columna: se deriva en lectura (worker) de los
-- estados de sus celdas — una sola implementación (regla ≥2 fuertes / 1 fuerte + medio* / ≥2 medio*).
CREATE TABLE IF NOT EXISTS ponderaciones (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  client_id INTEGER NOT NULL REFERENCES clients(id),
  bloque TEXT NOT NULL,                 -- nicho | performance | comunidad
  fila TEXT NOT NULL,                   -- handle del referente | CF_NNNN del vídeo | texto corto de la demanda
  variable TEXT NOT NULL,               -- hook | tema | cta | demanda
  tipo TEXT DEFAULT '',                 -- etiqueta taxonómica del forense («H-05 · Verdad inesperada», «C-02 · Guardado»; '' en temas y demanda)
  grupo_tema TEXT DEFAULT '',           -- familia temática (solo variable='tema')
  angulo TEXT DEFAULT '',               -- subgrupo dentro del grupo_tema (solo variable='tema')
  estado TEXT DEFAULT '',               -- fuerte | medio_fuerte | medio | flojo (clasificador del runner; '' = sin clasificar)
  peso_propuesto REAL,                  -- peso de la fila propuesto por la etapa (NULL = sin propuesta)
  peso_manual REAL,                     -- override de Pablo (NULL = sin override; el manual manda)
  verbatim TEXT DEFAULT '',             -- hook/CTA/demanda en texto corto (≤120 chars)
  fuente TEXT DEFAULT '',               -- comunidad: comentario | dm (DMs = fase 2, sin ingesta todavía)
  menciones INTEGER DEFAULT 0,          -- comunidad: nº real de señales que tocan la demanda
  refs TEXT DEFAULT '',                 -- fuentes citadas («[O1] [C2] [S3]»)
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(client_id, bloque, fila, variable)
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_pond_unica ON ponderaciones(client_id, bloque, fila, variable);

-- Ofertas de la estrategia (2026-10-09): las estructura el agente desde el onboarding/transcripts
-- (fuente=transcript|ana_form|notas); Pablo corrige pesos a mano (peso_manual). Las filas con
-- fuente='manual' son de Pablo: la etapa `ponderaciones` JAMÁS las toca ni las borra.
CREATE TABLE IF NOT EXISTS ofertas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  client_id INTEGER NOT NULL REFERENCES clients(id),
  orden INTEGER NOT NULL DEFAULT 1,     -- orden de la oferta en la estrategia (UNIQUE por cliente)
  nombre TEXT NOT NULL,                 -- «Plan 12 semanas», «Lead magnet…»
  descripcion TEXT DEFAULT '',
  fuente TEXT DEFAULT '',               -- transcript | ana_form | notas | manual
  peso_propuesto REAL,                  -- peso de quincena propuesto por la etapa
  peso_manual REAL,                     -- override de Pablo (NULL = sin override; el manual manda)
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(client_id, orden)
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_ofertas_unica ON ofertas(client_id, orden);

-- ═══ Mini-chat interno (2026-11-05, PLAN-CAMPANAS-DM): campañas de keywords IG → DM con lead magnet ═══
-- Cadena: kw en el CTA del vídeo → comentario → interacción → DM (private reply) con link /l/{slug}
-- (UTM de crearLink) → landing /m/{slug} (email obligatorio + pixel + GA4) → magnet_leads + lead en
-- bandeja. content.fuel es el cliente piloto; todo client-scoped para activarlo por cliente sin tocar código.

-- Lead magnets: fichero en R2 o URL externa. Uno por campaña (varias campañas pueden compartirlo).
CREATE TABLE IF NOT EXISTS magnets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  client_id INTEGER NOT NULL REFERENCES clients(id),
  slug TEXT NOT NULL UNIQUE,            -- 7 chars base62 → landing pública /m/{slug}
  nombre TEXT NOT NULL,
  descripcion TEXT DEFAULT '',
  tipo TEXT NOT NULL DEFAULT 'pdf',     -- pdf | doc | xls | link
  r2_key TEXT DEFAULT '',               -- fichero en R2 {client_slug}/magnets/… ('' si tipo=link)
  filename TEXT DEFAULT '',
  url_externa TEXT DEFAULT '',          -- solo tipo=link
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Campañas: keyword UNIQUE por cliente. mensajes = árbol de Ana versionado como JSON
-- [{paso:'entrega', texto:'…{link}…'}, {paso:'followup', retraso_h:24, texto:'…'}]. {link} se
-- sustituye al enviar por el /l/ corto de la campaña (UTM utm_campaign=kw · utm_content=video_ref).
CREATE TABLE IF NOT EXISTS campanas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  client_id INTEGER NOT NULL REFERENCES clients(id),
  keyword TEXT NOT NULL,
  estado TEXT NOT NULL DEFAULT 'activa',      -- activa | pausada
  magnet_id INTEGER REFERENCES magnets(id),
  mensajes TEXT NOT NULL DEFAULT '[]',
  link_id INTEGER,                            -- links.id del auto-link UTM (crearLink)
  video_ref TEXT DEFAULT '',                  -- pieza de origen (utm_content); '' → 'dm'
  autoenvio INTEGER NOT NULL DEFAULT 0,       -- 1 = private reply automático al detectar la kw
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(client_id, keyword)
);

-- Interacciones: un comentario que disparó una campaña (dedupe por comentario). estado:
-- pendiente (vista, sin responder) | enviada (private reply automático OK) | manual (Ana/Pablo
-- la entregó a mano desde IG — modo interino sin App Review) | error (Meta rechazó el envío).
CREATE TABLE IF NOT EXISTS campana_interacciones (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  campana_id INTEGER NOT NULL,
  client_id INTEGER NOT NULL,
  ig_username TEXT DEFAULT '',
  tipo TEXT NOT NULL DEFAULT 'comment',
  id_externo TEXT NOT NULL,                   -- id del comentario IG (private reply + dedupe)
  media_ref TEXT DEFAULT '',
  texto TEXT DEFAULT '',
  estado TEXT NOT NULL DEFAULT 'pendiente',
  dm_error TEXT DEFAULT '',
  responded_at TEXT,
  apertura_enviada INTEGER NOT NULL DEFAULT 0, -- apertura (pregunta previa al recurso) ya enviada
  apertura_respondida TEXT DEFAULT '',         -- ts en que la persona RESPONDIÓ la apertura (habilita entrega)
  followup_due TEXT DEFAULT '',               -- ts en que toca el follow-up (now + retraso_h)
  followup_estado TEXT DEFAULT '',            -- '' | pendiente | hecho
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(campana_id, id_externo)
);
CREATE INDEX IF NOT EXISTS idx_cint_client ON campana_interacciones(client_id, created_at);

-- Descargas de magnets (la lista de mailing): una por email+magnet. Llega de la landing /m/
-- con las UTMs que viajaron por el /l/ de la campaña (campaign=kw, content=video_ref).
CREATE TABLE IF NOT EXISTS magnet_leads (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  magnet_id INTEGER NOT NULL REFERENCES magnets(id),
  campana_id INTEGER,                         -- NULL si la descarga no vino por campaña identificable
  client_id INTEGER NOT NULL,
  email TEXT NOT NULL,
  nombre TEXT DEFAULT '',
  ig_username TEXT DEFAULT '',
  utm_campaign TEXT DEFAULT '',
  utm_content TEXT DEFAULT '',
  interaccion_id INTEGER,                     -- tracking por entrega (2026-11-05): DM exacto que originó la descarga (/l/{slug}?d={id})
  downloaded_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(magnet_id, email)
);

-- ═══════════ Agente de setting (2026-11-18, árbol de Ana) ═══════════
-- Copiloto de conversación: el árbol vive como JSON editable desde el admin y el LLM
-- redacta cada mensaje respetando nodo, ramas y tono. v1 NO envía nada a Meta: Ana
-- copia el mensaje y lo manda desde Instagram; el modo 'auto' queda para cuando el
-- webhook de mensajes + App Review estén disponibles.
CREATE TABLE IF NOT EXISTS setting_flujos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  client_id INTEGER NOT NULL REFERENCES clients(id),
  campana_id INTEGER REFERENCES campanas(id),   -- hereda keyword + magnet + link de atribución
  nombre TEXT NOT NULL,
  tono TEXT DEFAULT '',                          -- instrucciones de voz (ficha v6 condensada, editable)
  contexto TEXT DEFAULT '',                      -- oferta, ICP, precios permitidos, casos
  arbol TEXT NOT NULL DEFAULT '{"nodos":[]}',    -- {nodos:[{id,objetivo,guia,datos,ramas,tipo}]}
  estado TEXT NOT NULL DEFAULT 'borrador',       -- borrador | activo | pausado
  modo TEXT NOT NULL DEFAULT 'copiloto',         -- copiloto | auto (auto = fase 2, requiere webhook)
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_setflujo_client ON setting_flujos(client_id, created_at);

CREATE TABLE IF NOT EXISTS setting_conversaciones (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  flujo_id INTEGER NOT NULL REFERENCES setting_flujos(id),
  campana_id INTEGER,
  interaccion_id INTEGER,                        -- campana_interacciones.id cuando nace de un comentario
  ig_username TEXT DEFAULT '',
  igsid TEXT DEFAULT '',                         -- fase 2: id de mensajería para envío libre
  nodo_id TEXT DEFAULT '',                       -- nodo actual del árbol
  datos TEXT NOT NULL DEFAULT '{}',              -- datos extraídos (servicio, precio, objeción…)
  estado TEXT NOT NULL DEFAULT 'abierta',        -- abierta | derivada | cerrada
  es_simulacion INTEGER NOT NULL DEFAULT 0,      -- 1 = prueba del simulador (no es un lead real)
  ultima_actividad TEXT NOT NULL DEFAULT (datetime('now')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_setconv_flujo ON setting_conversaciones(flujo_id, created_at);

CREATE TABLE IF NOT EXISTS setting_mensajes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  conversacion_id INTEGER NOT NULL REFERENCES setting_conversaciones(id),
  direccion TEXT NOT NULL,                       -- in (lead) | out (agente/Ana)
  texto TEXT NOT NULL,
  nodo_id TEXT DEFAULT '',
  origen TEXT NOT NULL DEFAULT 'llm',            -- llm | humano | sistema
  enviado INTEGER NOT NULL DEFAULT 0,            -- 1 = Ana ya lo copió y lo mandó desde IG (copiloto)
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_setmsg_conv ON setting_mensajes(conversacion_id, id);
