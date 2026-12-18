// worker.js — content.fuel: portal de contenido para marcas personales (API + páginas, sin dependencias)
// Endpoints cliente: /api/login /api/logout /api/me /api/today /api/plan /api/assets /api/upload /api/analysis
// Endpoints admin:   /api/admin/login /api/admin/overview /api/admin/clients /api/admin/pieces
//                    /api/admin/pieces/:id /api/admin/metrics /api/admin/drops
//                    /api/admin/links (nuevo/lista/borrar: kw → vídeo → link con UTM, atribución)
//                    /api/admin/attribucion (links + winners con views, panel ATRIBUCIÓN)
//                    Stripe (P1): /api/admin/stripe/setup (producto + 4 prices + 4 payment links,
//                    idempotente) · /api/admin/stripe/links · PATCH /api/admin/{client,lead}/:id/pago
//                    P1 pipeline: /api/admin/client/:id/analizar (arranca recolección; {rama:"yt"}
//                    arranca la rama YouTube largo: yt_recoleccion → yt_redaccion)
//                    /api/admin/client/:id/estrategia (PATCH medios/funnel) · /api/admin/client/:id/material
//                    /api/admin/pieces/:id/gestor-nota (nota del gestor para el redactor)
//                    /api/admin/pieces/:id/thumb (POST sube el diseño de thumbnail a R2 · GET lo sirve)
// Gates de guiones (2026-10-02):  GET /api/admin/client/:id/mandos (journey consolidado + mesa
//                    + forense + acción contextual) · PATCH /api/admin/pieces/:id/guion-ok {ok,nota?}
//                    (aprobado|rechazado) · POST /api/admin/client/:id/plan-enviar (0 sin aprobar
//                    en la quincena propuesta → plan_enviado + resyncCal)
// Ponderaciones (2026-10-09): GET/PATCH /api/admin/client/:id/ponderaciones (propuesta + pesos
//                    manuales) y POST /api/admin/client/:id/ponderaciones/confirmar (gate: la
//                    etapa `ponderaciones` propone → Pablo confirma → la máquina pasa a 'redaccion')
// Forense (vista de Ana): GET /api/admin/forense (global, por cliente: publicadas con métricas +
//                    winners + razones AI) · POST /api/admin/forense/:piece_id (veredictos +
//                    aprendizaje) · POST /api/admin/forense/:piece_id/aprobar (volcado del
//                    aprendizaje a clients.playbook → loop de la redacción)
// Gating cliente:    solo ve piezas review_status='aprobado' (/api/plan, /api/today, /api/assets,
//                    /api/analysis, feed .ics y calendario conectado). El hook pipeline-result
//                    stage='pieces' las crea en 'pendiente'; la mesa las aprueba.
// Redirect público:  GET /l/{slug} → +1 click y 301 al final_url (sin auth, antes de rutas protegidas)
// Hook n8n:          /api/hooks/pending-drops (header X-API-KEY = env.N8N_KEY; con brief T6.7)
//                    /api/hooks/editing (fuerza «en edición» desde la cadena NAS/ClickUp, T6.8)
//                    /api/hooks/referentes-propuesta (propuesta de referentes del agente, T3.1)
//                    /api/hooks/ficha-propuesta (propuesta de ficha del agente, T2.1)
//                    /api/hooks/approved (toma aprobada NAS → slot L-V + scheduled, T7.1-T7.3; auto-link kw_default)
//                    /api/hooks/winners-sync (conversión/revenue por vídeo — totales, UPSERT winners)
//                    P1 pipeline: /api/hooks/pipeline-queue (contexto completo del cliente en etapa activa)
//                    /api/hooks/pipeline-result (router de etapas → columnas + siguiente estado;
//                    incluye yt_recoleccion → yt_playbook → yt_redaccion)
// YouTube (F4):      /api/myyt · /api/yt/connect · /api/yt/callback (OAuth client de GCAL, scopes
//                    youtube.upload + youtube.force-ssl; tokens en social_accounts platform='youtube')
//                    /api/yt/disconnect · /api/admin/yt/upload/:pieceId (trigger manual)
//                    /api/hooks/yt-queue + /api/hooks/yt-run (ramas n8n nuevas; publisher IG intacto)
// TikTok (TT):       /api/mytiktok · /api/tiktok/connect · /api/tiktok/callback · /api/tiktok/disconnect
//                    (Login Kit v2; tokens en social_accounts platform='tiktok'; sin TT_CLIENT_KEY/SECRET
//                    los endpoints devuelven 503 con instrucción). Borradores vía Content Posting API
//                    inbox (scope video.upload): POST /api/tiktok/post {piece_id} (cliente, sus piezas) +
//                    /api/admin/tiktok/draft/:pieceId (trigger manual de prueba; el post real se cablea
//                    a la cola tipo social-queue cuando pase el audit).
// Mini-chat (2026-11-05, PLAN-CAMPANAS-DM — campañas de keywords IG → DM con lead magnet):
//                    Público: GET /m/{slug} (landing del magnet: email obligatorio + pixel + GA4) ·
//                    POST /api/m/descarga (magnet_leads + lead en bandeja + URL firmada) ·
//                    GET /api/m/file/{slug}?exp&sig (fichero R2 firmado 24h).
//                    Admin: /api/admin/magnets (POST multipart/JSON · GET · DELETE — biblioteca con
//                    drag&drop a R2) · /api/admin/campanas (POST crea + AUTO-LINK de UTM con crearLink ·
//                    GET con contadores de embudo · PATCH estado/mensajes/magnet/autoenvío) ·
//                    /api/admin/campanas/:id/interacciones · POST /api/admin/campanas/interaccion/:id
//                    {accion: enviar|manual|followup-hecho} · PATCH/GET /api/admin/tracking (pixel/GA4).
//                    Motor: procesarCampañas (ENCOLA) lo llaman las DOS ingestas de comentarios
//                    (hook n8n /api/hooks/audiencia y «Leer comentarios ahora» admin); el envío lo
//                    hace drainColaDM desde POST /api/hooks/dm-run (cron n8n de 5 min) con el token
//                    dentro del Worker (scope instagram_business_manage_messages). Sin App Review
//                    los DMs solo llegan a cuentas con rol → modo manual interino.

import { head, ico, FAVICON_SVG } from "./brand.js";
import { encolarSetting, procesarSettingInbox } from "./setting-inbox.js";
import { settingArbolPorEtapa } from "./setting-presets.js";
import { launchCampaign, launchResource, launchInteraction } from "./launch-routing.js";
import { loginPage, appPage, landingPage, privacyPage, termsPage, magnetPage, delegarPage, servicioPage } from "./pages-client.js";
import { adminLoginPage, adminPage } from "./pages-admin.js";
import { vslSistema, vslDemo, vslRendimiento, guiaPage, guiaContent, diagnosticoPage, QUIZ_DATA, muestraPage, muestraEntregaPage, muestraNoDisponiblePage, vslLlamada, recursosPage, graciasPage } from "./pages-funnel.js";
import { OG_PNG_B64 } from "./seo-assets.js";
import { FAVICON_ICO, FAVICON_16_PNG, FAVICON_32_PNG, APPLE_TOUCH_ICON_PNG, ICON_192_PNG, ICON_512_PNG, MASKABLE_512_PNG, WEBMANIFEST } from "./icons-assets.js";

// ---- SEO ----
// Fecha de última revisión del contenido indexable: bumpear a mano al tocar landing o legales.
const SEO_LASTMOD = "2026-11-09";
const ROBOTS_TXT = `User-agent: *
Allow: /
Disallow: /app
Disallow: /admin
Disallow: /login
Disallow: /api/
Disallow: /m/
Disallow: /vsl/
Disallow: /guia-mes
Disallow: /diagnostico
Disallow: /muestra
Disallow: /gracias/
Disallow: /recursos

Sitemap: https://content-fuel.com/sitemap.xml
`;
const SITEMAP_XML = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>https://content-fuel.com/</loc><lastmod>${SEO_LASTMOD}</lastmod><changefreq>monthly</changefreq><priority>1.0</priority></url>
  <url><loc>https://content-fuel.com/delegar-redes-sociales</loc><lastmod>${SEO_LASTMOD}</lastmod><changefreq>monthly</changefreq><priority>0.9</priority></url>
  <url><loc>https://content-fuel.com/servicio-de-contenido-para-redes-sociales</loc><lastmod>${SEO_LASTMOD}</lastmod><changefreq>monthly</changefreq><priority>0.9</priority></url>
  <url><loc>https://content-fuel.com/privacidad</loc><lastmod>${SEO_LASTMOD}</lastmod><changefreq>yearly</changefreq><priority>0.2</priority></url>
  <url><loc>https://content-fuel.com/terminos</loc><lastmod>${SEO_LASTMOD}</lastmod><changefreq>yearly</changefreq><priority>0.2</priority></url>
</urlset>
`;
let OG_BYTES = null;
const ogBytes = () => (OG_BYTES ||= Uint8Array.from(atob(OG_PNG_B64), (c) => c.charCodeAt(0)));
// Kit de iconos oficial (branding/renders11/web-icons): caché larga, son estáticos.
const b64Bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const ICONS = {
  "/favicon.ico": [FAVICON_ICO, "image/x-icon"],
  "/favicon-16.png": [FAVICON_16_PNG, "image/png"],
  "/favicon-32.png": [FAVICON_32_PNG, "image/png"],
  "/apple-touch-icon.png": [APPLE_TOUCH_ICON_PNG, "image/png"],
  "/icon-192.png": [ICON_192_PNG, "image/png"],
  "/icon-512.png": [ICON_512_PNG, "image/png"],
  "/maskable-512.png": [MASKABLE_512_PNG, "image/png"],
};

const enc = new TextEncoder();
const JSONH = { "content-type": "application/json; charset=utf-8" };
const COOKIE = "psid";
const MAX_UPLOAD = 250 * 1024 * 1024; // 250 MB

const j = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { ...JSONH, "cache-control": "no-store" } });
const err = (msg, status = 400) => j({ error: msg }, status);
const escHtml = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

async function sha256hex(s) {
  const b = await crypto.subtle.digest("SHA-256", enc.encode(s));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
}
const randHex = (n = 32) => [...crypto.getRandomValues(new Uint8Array(n))].map((x) => x.toString(16).padStart(2, "0")).join("");
// slug corto de links de atribución: 7 chars base62 (62^7 ≈ 3.5e12 combinaciones) — crypto + reintentos por colisión
const B62 = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
const randSlug = () => [...crypto.getRandomValues(new Uint8Array(7))].map((b) => B62[b % 62]).join("");
function cookies(req) {
  const raw = req.headers.get("cookie") || "";
  return Object.fromEntries(raw.split(";").map((p) => p.trim().split("=")).filter((p) => p[0]));
}
const u2 = (u) => new URL(u);
function madridToday() {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Europe/Madrid" }); // YYYY-MM-DD
}

async function createSession(db, subject, role) {
  const token = randHex();
  const exp = Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 30;
  await db.prepare("INSERT INTO sessions (token, subject, role, exp) VALUES (?,?,?,?)").bind(token, subject, role, exp).run();
  const res = new Response(null, { status: 302, headers: { location: role === "admin" ? "/admin" : "/app" } });
  res.headers.append("set-cookie", `${COOKIE}=${token}; Path=/; HttpOnly; Secure; Max-Age=${60 * 60 * 24 * 30}; SameSite=Lax`);
  return res;
}

async function session(db, req) {
  const t = cookies(req)[COOKIE];
  if (!t) return null;
  const row = await db.prepare("SELECT subject, role FROM sessions WHERE token = ? AND exp > ?").bind(t, Math.floor(Date.now() / 1000)).first();
  return row || null;
}
async function requireRole(db, req, role) {
  const s = await session(db, req);
  if (!s || s.role !== role) return null;
  return s;
}

// ---------- scopes de operador del panel (D4, 2026-12-04) ----------
// El subject de la sesión lleva el perfil (admin / admin:ana / admin:miguel). El rol de D1
// sigue siendo 'admin' para todos; aquí se acota QUÉ puede ESCRIBIR cada perfil en /api/admin/*.
// pablo = admin completo · miguel = contenido · ana = performance/bandeja/loop · lectura = resto.
function perfilAdmin(s) {
  const suj = String((s && s.subject) || "");
  if (suj === "admin") return "pablo";
  if (suj === "admin:ana") return "ana";
  if (suj === "admin:miguel") return "miguel";
  return "lectura";
}
// Prohibiciones comunes (D4): pagos/Stripe, borrado de clientes y credenciales (usuarios/secrets).
function adminSoloPablo(method, pathname) {
  if (method === "GET" || method === "HEAD") return false;
  if (/^\/api\/admin\/stripe(\/|$)/.test(pathname)) return true;
  if (/^\/api\/admin\/(?:client|lead)\/\d+\/pago$/.test(pathname)) return true;
  if (method === "DELETE" && /^\/api\/admin\/client\/\d+$/.test(pathname)) return true;
  if (/^\/api\/admin\/client\/\d+\/acceso$/.test(pathname)) return true; // códigos de acceso (secreto)
  if (/^\/api\/admin\/social\/\d+$/.test(pathname)) return true;          // desconectar credenciales
  if (/^\/api\/admin\/tracking$/.test(pathname)) return true;             // PATCH guarda track_ga4_secret (secreto)
  return false;
}
// Áreas de escritura de Miguel (contenido): clientes, campañas, magnets, guiones y piezas.
const ADMIN_WRITE_MIGUEL = [
  /^\/api\/admin\/clients$/,
  /^\/api\/admin\/client\/\d+$/,
  /^\/api\/admin\/client\/\d+\/referentes\/(?:aprobar|descartar)$/,
  /^\/api\/admin\/client\/\d+\/ficha\/(?:aplicar|descartar)$/,
  /^\/api\/admin\/client\/\d+\/(?:estrategia|material|completar-ficha|buscar-referentes|plan-enviar)$/,
  /^\/api\/admin\/onboarding\/\d+$/,
  /^\/api\/admin\/pieces(?:\/|$)/,
  /^\/api\/admin\/(?:yt\/upload|tiktok\/draft|propose|style-ref)\/\d+$/,
  /^\/api\/admin\/cal-resync$/,
  /^\/api\/admin\/links(?:\/|$)/,
  /^\/api\/admin\/magnets(?:\/|$)/,
  /^\/api\/admin\/campanas(?:\/|$)/,
  /^\/api\/admin\/muestra\/\d+(?:\/(?:generar|enviar))?$/,
  /^\/api\/admin\/avisos\/\d+$/,
];
// Áreas de escritura de Ana (performance y loop de aprendizaje): métricas, informes, bandeja,
// audiencia y el copiloto de setting (F6: ella aprueba cada texto).
const ADMIN_WRITE_ANA = [
  /^\/api\/admin\/bandeja(?:\/|$)/,
  /^\/api\/admin\/forense(?:\/|$)/,
  /^\/api\/admin\/metrics$/,
  /^\/api\/admin\/setting(?:\/|$)/,
  /^\/api\/admin\/campanas\/interaccion\/\d+$/,
  /^\/api\/admin\/client\/\d+\/(?:analizar|audiencia-read|estrategia)$/,
  /^\/api\/admin\/client\/\d+\/forense-cliente\/(?:aprobar|descartar)$/,
  /^\/api\/admin\/client\/\d+\/ponderaciones(?:\/confirmar)?$/,
  /^\/api\/admin\/(?:leads|lead\/\d+(?:\/convert)?)$/,
  /^\/api\/admin\/muestra\/\d+(?:\/(?:generar|enviar))?$/,
  /^\/api\/admin\/links(?:\/|$)/,
  /^\/api\/admin\/avisos\/\d+$/,
];
function adminPuedeEscribir(perfil, method, pathname) {
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") return true;
  if (perfil === "pablo") return true;
  if (adminSoloPablo(method, pathname)) return false;
  if (perfil === "miguel") return ADMIN_WRITE_MIGUEL.some((re) => re.test(pathname));
  if (perfil === "ana") return ADMIN_WRITE_ANA.some((re) => re.test(pathname));
  return false; // lectura: el resto del equipo solo lee
}

async function clientFromSession(db, req) {
  const s = await requireRole(db, req, "client");
  if (!s) return null;
  const id = Number(s.subject.split(":")[1]);
  return db.prepare("SELECT id, name, slug, email, strategy, status, tier, style_status, style_proposal FROM clients WHERE id = ? AND status = 'active'").bind(id).first();
}

// objeto JSON de una columna TEXT (razones de la pieza): nunca lanza; {} si falta o está corrupto
const jsonObj = (s) => { try { const o = JSON.parse(s || ""); return o && typeof o === "object" && !Array.isArray(o) ? o : {}; } catch (_) { return {}; } };
const pieceShape = (p) => p && ({
  id: p.id, day: p.day, title: p.title, stage: p.stage, why: p.why,
  bullets: JSON.parse(p.bullets || "[]"), script: p.script, format: p.format, status: p.status,
  caption: p.caption || "", video_ref: p.video_ref || "", staging: p.staging || "",
  // gates de guiones (2026-10-02): estado de revisión (aprobado|pendiente|rechazado) y razones AI
  review_status: p.review_status || "aprobado",
  razones: jsonObj(p.razones),
  // pestaña Ponderaciones (2026-10-09): campos estructurados del redactor v2 (chips de la mesa
  // de guiones y de la pestaña PLAN del cliente). Interfaz worker↔UI: no renombrar sin tocar las dos.
  hook_tipo: p.hook_tipo || "", cta_tipo: p.cta_tipo || "",
  tema: p.tema || "", accion_estrategia: p.accion_estrategia || "",
});
// array JSON de una columna TEXT (tags/shorts de la capa long): nunca lanza; [] si está corrupto
const jsonArr = (s) => { try { const a = JSON.parse(s || "[]"); return Array.isArray(a) ? a : []; } catch (_) { return []; } };

// asigna el siguiente CF_NNNN del contador del cliente (T6.1, fase F: underscores; antes CF-XXXX)
async function nextVideoRef(db, clientId) {
  const r = await db.prepare("UPDATE clients SET video_counter = video_counter + 1 WHERE id = ? RETURNING video_counter").bind(clientId).first();
  const n = r ? r.video_counter : 1;
  return "CF_" + String(n).padStart(4, "0");
}

// T6.1 (fase F, decisión 30-09) — convención de nombrado para NUEVAS tomas:
//   raw:      SLUG_CF_NNNN_Tn.ext   (p. ej. LAURA_CF_0007_T2.mp4)
//   aprobado: SLUG_CF_NNNN_Vn.ext   (versiones del flujo 2-REVIEW / 3-CLIENTE_APPROVED del NAS)
//   carpetas R2 nuevas: <slug>/CF_NNNN/ (sin guión; NNNN = clients.video_counter del cliente)
// Piezas anteriores a la fase F (video_ref CF-NNNN): sus keys R2 NO se migran — la lectura es por
// r2_key de la tabla assets, intacta. Las tomas nuevas de esas piezas normalizan el guión a
// underscore al subir (los keys previos quedan como están).
// Mapping para el watcher NAS (fase G): 1-RAW_CONTENT/CF_<NNNN>/<SLUG>_CF_<NNNN>_Tn/<archivo>
//   → pieza = pieces del cliente con REPLACE(video_ref,'-','_') = 'CF_' || NNNN.
const canonRef = (ref, pieceId) => String(ref || "CF_" + pieceId).replace(/-/g, "_");

// siguiente número de toma de una pieza: MAX(_Tn) de los filenames existentes + 1.
// COUNT(*)+1 colisionaba con el flujo "Reemplazar" (sube la nueva ANTES de borrar la
// vieja): tras cada reemplazo el contador volvía a dar el mismo Tn → todas las tomas
// acababan con el mismo nombre/key y cada subida sobrescribía la anterior en R2.
// El bump por head() de R2 cubre además subidas concurrentes a la misma pieza.
async function nextTakeN(db, env, pieceId, slug, ref, ext) {
  const { results } = await db.prepare("SELECT filename FROM assets WHERE piece_id = ?").bind(pieceId).all();
  let n = 0;
  for (const r of results || []) {
    const m = /_T(\d+)\.[^./]+$/.exec(String(r.filename || ""));
    if (m) n = Math.max(n, Number(m[1]));
  }
  n += 1;
  const nombre = (k) => `${slug.toUpperCase()}_${ref}_T${k}.${ext}`;
  while (env && env.DROPS && (await env.DROPS.head(`${slug}/${ref}/${nombre(n)}`))) n += 1;
  return n;
}

// ---------- motor de quincenas: fase 7/7/1 ----------
// quincena 1 = días 1-15 del mes; quincena 2 = días 16-31
// días 1-7 de la quincena actual: GRABACIÓN (para la quincena siguiente)
// días 8-14: EDICIÓN · día 15: CALENDARIZACIÓN
function quincenaInfo(today) {
  const [y, m, d] = today.split("-").map(Number);
  const esQ1 = d <= 15;
  const diaQuincena = esQ1 ? d : d - 15;
  let fase, faseLabel;
  if (diaQuincena <= 7) { fase = "grabacion"; faseLabel = "Ventana de grabación abierta (día " + diaQuincena + " de 7)"; }
  else if (diaQuincena <= 14) { fase = "edicion"; faseLabel = "Semana de edición (día " + (diaQuincena - 7) + " de 7)"; }
  else { fase = "calendarizacion"; faseLabel = "Calendarización — tu contenido se programa"; }
  const quincenaActual = esQ1 ? 1 : 2;
  return {
    fase, faseLabel, diaQuincena, quincenaActual,
    // la quincena para la que se está grabando (siempre la siguiente a la actual)
    quincenaGrabacion: esQ1 ? 2 : 1,
    mesGrabacion: esQ1 ? m : (m === 12 ? 1 : m + 1),
    anioGrabacion: esQ1 ? y : (m === 12 ? y + 1 : y),
    inicioGrabacion: null, // se calcula abajo
    finGrabacion: null,
  };
}

async function aviso(db, clientId, pieceId, texto) {
  await db.prepare("INSERT INTO avisos (client_id, piece_id, texto) VALUES (?,?,?)").bind(clientId, pieceId, texto).run();
}

// P1 — upsert de piezas de un plan, compartido por POST /api/admin/pieces y el hook
// /api/hooks/pipeline-result (stage='pieces'): pieza nueva → INSERT con video_ref nuevo
// (status inicial 'planned' por el DEFAULT de la tabla); pieza del día existente → UPDATE.
// Devuelve {ok, inserted} o {error}.
// F2/F4 — capa long del redactor-YT: las 5 claves extra del contrato yt_long (titulo_b,
// capitulos, tags, thumbnail, shorts) se persisten aquí en columnas propias para que el
// uploader (ytUpload) las use al publicar (antes se descartaban). tags/shorts llegan como
// arrays y se guardan JSON (igual que bullets).
const longFields = (p) => ({
  titulo_b: String(p.titulo_b ?? "").slice(0, 300),
  capitulos: String(p.capitulos ?? "").slice(0, 4000),
  tags: JSON.stringify(Array.isArray(p.tags) ? p.tags.slice(0, 20).map((t) => String(t).slice(0, 100)) : []),
  thumbnail: String(p.thumbnail ?? "").slice(0, 2000),
  shorts: JSON.stringify(Array.isArray(p.shorts) ? p.shorts.slice(0, 8) : []),
  caption: String(p.caption ?? "").slice(0, 5000), // el redactor la manda en el contrato; sin persistir, ytUpload publicaría sin descripción
});
// gates de guiones (2026-10-02): `review` opcional — el hook /api/hooks/pipeline-result
// (stage='pieces') entra en 'pendiente' (la mesa de guiones la aprueba Pablo antes de que el
// cliente la vea); el alta manual (POST /api/admin/pieces) y ⚡propose se quedan en 'aprobado'
// (default de la columna) para no romper el flujo demo/manual. Un re-upsert del runner sobre una
// pieza ya aprobada la devuelve a 'pendiente' (contenido nuevo = vuelve a pasar el gate).
async function upsertPieces(db, env, ctx, clientId, list, review = "aprobado") {
  if (!Array.isArray(list) || !list.length) return { error: "pieces[] obligatorio" };
  const rs = review === "pendiente" ? "pendiente" : "aprobado";
  let n = 0;
  for (const p of list) {
    if (!p || !p.day || !p.title) return { error: "Pieza sin day/title: " + JSON.stringify(p) };
    const existe = await db.prepare("SELECT id FROM pieces WHERE client_id = ? AND day = ?").bind(clientId, p.day).first();
    const L = longFields(p);
    // razones AI {hook,tema,tono,cta} (hipótesis de éxito): solo se pisan si vienen —
    // un edit manual posterior no las borra.
    const tieneRz = !!(p.razones && typeof p.razones === "object" && !Array.isArray(p.razones));
    const rz = tieneRz ? JSON.stringify(p.razones).slice(0, 8000) : "";
    // pestaña Ponderaciones (2026-10-09): campos estructurados del redactor v2 (hook_tipo H-xx,
    // cta_tipo C-xx, tema, accion_estrategia). Como razones: campo a campo, solo se pisa si viene.
    const pondSets = [], pondVals = [];
    for (const k of ["hook_tipo", "cta_tipo", "tema", "accion_estrategia"]) {
      if (p[k] !== undefined && p[k] !== null) { pondSets.push(k + " = ?"); pondVals.push(String(p[k]).slice(0, 200)); }
    }
    const pondFila = (k) => (p[k] === undefined || p[k] === null) ? "" : String(p[k]).slice(0, 200);
    if (!existe) {
      const vref = await nextVideoRef(db, clientId);
      await db.prepare(
        `INSERT INTO pieces (client_id, day, title, stage, why, bullets, script, format, staging, video_ref, caption, titulo_b, capitulos, tags, thumbnail, shorts, razones, review_status, hook_tipo, cta_tipo, tema, accion_estrategia)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`
      ).bind(clientId, p.day, p.title, p.stage || "educar", p.why || "", JSON.stringify(p.bullets || []), p.script || "", p.format || "reel", p.staging || "", vref, L.caption, L.titulo_b, L.capitulos, L.tags, L.thumbnail, L.shorts, rz, rs, pondFila("hook_tipo"), pondFila("cta_tipo"), pondFila("tema"), pondFila("accion_estrategia")).run();
    } else {
      await db.prepare(
        `UPDATE pieces SET title=?, stage=?, why=?, bullets=?, script=?, format=?, staging=?, caption=?, titulo_b=?, capitulos=?, tags=?, thumbnail=?, shorts=?, ${tieneRz ? "razones=?, " : ""}${pondSets.length ? pondSets.join(", ") + ", " : ""}review_status=?, updated_at=datetime('now') WHERE id=?`
      ).bind(p.title, p.stage || "educar", p.why || "", JSON.stringify(p.bullets || []), p.script || "", p.format || "reel", p.staging || "", L.caption, L.titulo_b, L.capitulos, L.tags, L.thumbnail, L.shorts, ...(tieneRz ? [rz] : []), ...pondVals, rs, existe.id).run();
    }
    n++;
  }
  resyncCal(db, env, ctx, clientId);
  return { ok: true, inserted: n };
}

const htmlAviso = (msg, ok) => `<meta charset='utf-8'><body style='font-family:Helvetica,Arial,sans-serif;background:#FAF8F3;color:#14131A;padding:40px;max-width:560px;margin:0 auto;'><h2>${ok ? ico("check") + " Listo" : "Ups"}</h2><p>${msg}</p><p><a href='/app#funcionalidades'>Volver a content.fuel</a></p></body>`;

// Solicitud de llamada de cualificación (landing) → contact@content-fuel.com
// El binding SEND_EMAIL exige el dominio onboarded en Email Sending; si no lo está,
// la solicitud queda guardada en D1 y visible en /admin (buzón) de todos modos.
async function sendLeadEmail(env, l) {
  if (!env.SEND_EMAIL) return false;
  const fila = (k, v) => `<tr><td style="padding:4px 14px 4px 0;color:#6E6C75;vertical-align:top;">${k}</td><td style="padding:4px 0;">${escHtml(v || "—")}</td></tr>`;
  const titulo = l.tipo === "guia" ? "Nueva descarga de la guía" : l.tipo === "muestra" ? "Nueva solicitud de muestra de 7 guiones" : "Nueva solicitud de llamada de cualificación";
  const html = `<div style="font-family:Helvetica,Arial,sans-serif;max-width:560px;color:#14131A;">
    <h2 style="font-weight:600;">${titulo}</h2>
    <table style="border-collapse:collapse;font-size:15px;">
      ${fila("Nombre", l.nombre)}${fila("Email", l.email)}${fila("Teléfono", l.telefono)}
      ${fila("Marca / nicho", l.marca)}${fila("Instagram", l.instagram)}${fila("Mensaje", l.mensaje)}
      ${fila("Recibida", l.created_at + " UTC")}
    </table></div>`;
  const text = `${titulo}\nNombre: ${l.nombre}\nEmail: ${l.email}\nTeléfono: ${l.telefono || "—"}\nMarca/nicho: ${l.marca}\nInstagram: ${l.instagram || "—"}\nMensaje: ${l.mensaje || "—"}\nRecibida: ${l.created_at} UTC`;
  try {
    await env.SEND_EMAIL.send({
      to: "contact@content-fuel.com",
      from: { email: "no-reply@content-fuel.com", name: "content.fuel" },
      replyTo: l.email,
      subject: (l.tipo === "guia" ? "Guía mensual — " : l.tipo === "muestra" ? "Solicitud de muestra — " : "Solicitud de llamada — ") + l.marca + " (" + l.nombre + ")",
      html, text,
    });
    return true;
  } catch (e) {
    console.error("SEND_EMAIL error:", (e && e.message) || e);
    return false;
  }
}

// Entrega del recurso por email (el que la landing promete). Mismo binding SEND_EMAIL.
async function enviarEmailLead(env, { to, nombre, magnet, url, marca }) {
  if (!env.SEND_EMAIL || !to) return false;
  try {
    await env.SEND_EMAIL.send({
      to,
      from: { email: "no-reply@content-fuel.com", name: marca || "content.fuel" },
      subject: "Tu recurso: " + magnet,
      html: `<div style="font-family:Helvetica,Arial,sans-serif;max-width:560px;color:#14131A;">
        <p>Hola ${escHtml(nombre)},</p><p>Aquí tienes <b>${escHtml(magnet)}</b>:</p>
        <p><a href="${url}" style="display:inline-block;padding:10px 18px;background:#14131A;color:#fff;border-radius:8px;text-decoration:none;">Descargar recurso</a></p>
        <p style="color:#6E6C75;font-size:13px;">El enlace caduca en 24 h — si te pasa, pídelo otra vez en la página y te llega uno nuevo.</p>
        <p>${escHtml(marca || "content.fuel")}</p></div>`,
      text: `Hola ${nombre}: tu recurso ${magnet} está aquí (válido 24 h): ${url}`,
    });
    return true;
  } catch (e) { return false; }
}

// Muestra de 7 guiones: contrato único entre formulario, motor, revisión y entrega.
const MUESTRA_INPUT_LIMITS = {
  perfil: 120, oferta: 200, audiencia: 200, objetivo: 30, cta: 200,
  preguntas: 1000, referentes: 600, grabacion: 600, probado: 600,
};
function normalizaMuestraInputs(value) {
  const src = value && typeof value === "object" && !Array.isArray(value) ? value : {};
  const out = {};
  for (const [key, max] of Object.entries(MUESTRA_INPUT_LIMITS)) out[key] = String(src[key] ?? "").trim().slice(0, max);
  return out;
}
function normalizaMuestraResultado(value) {
  let src = value;
  if (typeof src === "string") src = JSON.parse(src || "{}");
  if (!src || typeof src !== "object" || Array.isArray(src)) throw new Error("El resultado debe ser un objeto JSON");
  const txt = (v, max = 4000) => String(v ?? "").trim().slice(0, max);
  const list = (v, count, max = 500) => Array.isArray(v) ? v.slice(0, count).map((x) => txt(x, max)).filter(Boolean) : [];
  const pb = src.playbook && typeof src.playbook === "object" && !Array.isArray(src.playbook) ? src.playbook : {};
  const guiones = Array.isArray(src.guiones) ? src.guiones.slice(0, 7).filter((g) => g && typeof g === "object" && !Array.isArray(g)).map((g) => ({
    fase: txt(g.fase, 40), titulo: txt(g.titulo, 200), hook: txt(g.hook, 800),
    promesa: txt(g.promesa, 800), desarrollo: txt(g.desarrollo, 2500), payoff: txt(g.payoff, 800), cta: txt(g.cta, 400),
  })) : [];
  return {
    playbook: { temas: list(pb.temas, 5), hooks: list(pb.hooks, 5), ctas: list(pb.ctas, 3), hueco: txt(pb.hueco, 1200) },
    guiones,
    diferente: txt(src.diferente, 4000),
    faltan: txt(src.faltan, 4000),
  };
}
function muestraResultadoListo(value) {
  try {
    const r = normalizaMuestraResultado(value);
    return r.playbook.temas.length === 5 && r.playbook.hooks.length === 5 && r.playbook.ctas.length === 3 && !!r.playbook.hueco &&
      r.guiones.length === 7 && r.guiones.every((g) => g.fase && g.titulo && g.hook && g.promesa && g.desarrollo && g.payoff && g.cta) &&
      !!r.diferente && !!r.faltan;
  } catch (_) {
    return false;
  }
}
function adminMuestra(m) {
  if (!m) return m;
  let resultado = {};
  try { resultado = normalizaMuestraResultado(m.resultado || "{}"); } catch (_) {}
  return { ...m, inputs: normalizaMuestraInputs(jsonObj(m.inputs)), resultado };
}
function muestraPrompts(m) {
  const datos = { nombre: m.nombre, marca: m.marca, inputs: normalizaMuestraInputs(jsonObj(m.inputs)) };
  return {
    system: [
      "Eres el estratega de contenido de content.fuel. Preparas un borrador que una persona revisará antes de entregarlo.",
      "Escribe en español de tú, con claridad y sin jerga de agencia. No inventes métricas, clientes, resultados ni datos del prospecto.",
      "Usa únicamente la información aportada. Si falta un dato, indícalo en 'faltan'; no lo rellenes por intuición.",
      "Cada guion debe tener una función concreta y un solo CTA. Reparte las fases entre educar, conectar y convertir.",
      "Devuelve SOLO JSON válido con esta forma exacta:",
      '{"playbook":{"temas":["5 temas"],"hooks":["5 hooks"],"ctas":["3 CTAs"],"hueco":"texto"},"guiones":[{"fase":"educar|conectar|convertir","titulo":"...","hook":"...","promesa":"...","desarrollo":"...","payoff":"...","cta":"..."}],"diferente":"texto","faltan":"texto"}',
      "Debe haber exactamente 5 temas, 5 hooks, 3 CTAs y 7 guiones.",
    ].join("\n"),
    user: "Prepara la muestra de playbook + 7 guiones con estos datos. No consultes ni simules scraping externo:\n" + JSON.stringify(datos, null, 2),
  };
}
async function enviarEmailMuestra(env, { to, nombre, url }) {
  if (!env.SEND_EMAIL || !to) return false;
  try {
    await env.SEND_EMAIL.send({
      to,
      from: { email: "no-reply@content-fuel.com", name: "content.fuel" },
      replyTo: "contact@content-fuel.com",
      subject: "Tu muestra: playbook + 7 guiones",
      html: `<div style="font-family:Helvetica,Arial,sans-serif;max-width:560px;color:#14131A;">
        <p>Hola ${escHtml(nombre)},</p><p>Tu muestra ya está revisada. Incluye el playbook inicial, 7 guiones y qué haríamos distinto si fueras cliente.</p>
        <p><a href="${url}" style="display:inline-block;padding:10px 18px;background:#413326;color:#F8F4E9;border-radius:8px;text-decoration:none;">Ver mi muestra</a></p>
        <p style="color:#6E6C75;font-size:13px;">Si el botón no funciona, copia este enlace: ${url}</p>
        <p>content.fuel</p></div>`,
      text: `Hola ${nombre}: tu muestra de playbook + 7 guiones ya está revisada. Puedes verla aquí: ${url}`,
    });
    return true;
  } catch (e) { console.error("SEND_EMAIL muestra error:", (e && e.message) || e); return false; }
}

async function upsertCal(db, env, clientId, provider, email, refreshToken) {
  await db.prepare(
    `INSERT INTO cal_accounts (client_id, provider, email, refresh_enc, status)
     VALUES (?,?,?,?, 'activa')
     ON CONFLICT(client_id, provider) DO UPDATE SET email = excluded.email,
       refresh_enc = excluded.refresh_enc, status = 'activa', updated_at = datetime('now')`
  ).bind(clientId, provider, email, await encryptToken(env, refreshToken)).run();
}

// ---------- crypto de tokens sociales (AES-GCM con SOCIAL_KEY hex) ----------
function socialKey(env) {
  if (!env.SOCIAL_KEY) throw new Error("Falta SOCIAL_KEY");
  const raw = new Uint8Array(env.SOCIAL_KEY.match(/.{2}/g).map((b) => parseInt(b, 16)));
  return crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt", "decrypt"]);
}
async function encryptToken(env, plain) {
  const key = await socialKey(env);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const buf = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, enc.encode(plain));
  return [...iv].map((x) => x.toString(16).padStart(2, "0")).join("") + ":" + [...new Uint8Array(buf)].map((x) => x.toString(16).padStart(2, "0")).join("");
}
async function decryptToken(env, stored) {
  const key = await socialKey(env);
  const [ivH, dataH] = stored.split(":");
  const iv = new Uint8Array(ivH.match(/.{2}/g).map((b) => parseInt(b, 16)));
  const buf = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, new Uint8Array(dataH.match(/.{2}/g).map((b) => parseInt(b, 16))));
  return new TextDecoder().decode(buf);
}

// ---------- fetch saliente con allowlist de hosts (anti-SSRF) ----------
// Todo fetch del worker a internet debe pasar por aquí: https + host de la lista.
// Añadir un proveedor nuevo = añadir su host a OUTBOUND_HOSTS, nunca un fetch directo.
const OUTBOUND_HOSTS = new Set([
  "oauth2.googleapis.com",
  "www.googleapis.com",
  "upload.googleapis.com", // F4: Location del resumable upload de YouTube (devuelta por www.googleapis.com)
  "open.tiktokapis.com", // TikTok: token, user info, Content Posting API y su upload_url
  "open.tiktok.com", // TikTok: hosts de API alternativos (previsión de la doc)
  "login.microsoftonline.com",
  "graph.microsoft.com",
  "api.instagram.com",
  "graph.instagram.com",
  "graph.facebook.com",
  "api.stripe.com",
  "www.google-analytics.com", // GA4 Measurement Protocol (eventos server-side del funnel)
  "google-analytics.com",
  "api.deepseek.com", // Agente de setting (2026-11-18): redacción de mensajes del copiloto
]);
function sfFetch(url, init) {
  const u = new URL(url);
  if (u.protocol !== "https:" || !OUTBOUND_HOSTS.has(u.hostname)) {
    throw new Error("Destino externo no permitido: " + u.hostname);
  }
  return fetch(u.toString(), init);
}

// ---------- YouTube long-form (F4/F5, PLAN-YOUTUBE-LARGO) ----------
// Mismo OAuth client que GCAL (secrets GCAL_CLIENT_ID/SECRET). Tokens del cliente en la
// mini-tabla social_accounts (platform='youtube', cifrado AES-GCM/SOCIAL_KEY, igual que IG):
// token_enc = JSON {refresh_token, access_token, exp}. El upload usa resumable (init POST a
// /upload/... + PUT del body leído de R2 al Location, que vive en upload.googleapis.com), manda
// la capa long del redactor-YT (tags al snippet, capítulos a la descripción, thumbnails.set con
// el diseño subido a la pieza) y tras publicar deja el comentario con el link UTM
// (youtube.force-ssl → commentThreads; el «fijado»/pin no existe en la API, es manual).
const LINK_ATRIBUCION = "[LINK-ATRIBUCION]"; // placeholder del redactor-YT: ytUpload lo sustituye por el link real
async function ytAccessToken(db, env, clientId) {
  if (!env.GCAL_CLIENT_ID || !env.GCAL_CLIENT_SECRET) return null;
  const row = await db.prepare("SELECT id, token_enc FROM social_accounts WHERE client_id = ? AND platform = 'youtube' AND status = 'activa'").bind(clientId).first();
  if (!row) return null;
  let tok;
  try { tok = JSON.parse(await decryptToken(env, row.token_enc)); } catch (_) { return null; }
  if (tok.access_token && tok.exp && tok.exp - Math.floor(Date.now() / 1000) > 60) return tok.access_token;
  if (!tok.refresh_token) return null;
  const tk = await sfFetch("https://oauth2.googleapis.com/token", {
    method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: env.GCAL_CLIENT_ID, client_secret: env.GCAL_CLIENT_SECRET, refresh_token: tok.refresh_token, grant_type: "refresh_token" }),
  }).then((r) => r.json()).catch(() => null);
  if (!tk || !tk.access_token) {
    // el refresh falló (permiso revocado o expirado): la conexión queda caducada hasta reconectar
    await db.prepare("UPDATE social_accounts SET status = 'caducada', updated_at = datetime('now') WHERE id = ?").bind(row.id).run();
    return null;
  }
  const nuevo = { refresh_token: tok.refresh_token, access_token: tk.access_token, exp: Math.floor(Date.now() / 1000) + (tk.expires_in || 3600) };
  await db.prepare("UPDATE social_accounts SET token_enc = ?, updated_at = datetime('now') WHERE id = ?")
    .bind(await encryptToken(env, JSON.stringify(nuevo)), row.id).run();
  return nuevo.access_token;
}

// ytUpload: sube la toma de la pieza a YouTube (resumable), guarda videoId en pieces.yt_video_id
// y deja el comentario con el link UTM. Idempotente (si ya tiene yt_video_id, no repite).
// Vídeos con day futuro: se suben como private con publishAt = día de la pieza a las 08:00 UTC
// (YouTube los hace públicos solos a esa hora). Devuelve {ok,...} o {error, status}.
async function ytUpload(db, env, clientId, pieceId) {
  const p = await db.prepare("SELECT id, title, titulo_b, caption, capitulos, tags, thumb_key, day, status, format, video_ref, yt_video_id FROM pieces WHERE id = ? AND client_id = ?").bind(pieceId, clientId).first();
  if (!p) return { error: "Pieza no encontrada", status: 404 };
  if (p.format !== "yt_long") return { error: "La pieza no es yt_long (format: " + p.format + ")", status: 400 };
  if (!["scheduled", "published"].includes(p.status)) return { error: "La pieza no está scheduled/published (status: " + p.status + ")", status: 400 };
  if (p.yt_video_id) return { ok: true, ya_subido: true, video_id: p.yt_video_id };
  const toma = await db.prepare("SELECT r2_key, filename FROM assets WHERE piece_id = ? ORDER BY id DESC LIMIT 1").bind(pieceId).first();
  if (!toma) return { error: "La pieza no tiene tomas en R2", status: 400 };
  const obj = await env.DROPS.get(toma.r2_key);
  if (!obj) return { error: "Objeto R2 no encontrado: " + toma.r2_key, status: 404 };
  const token = await ytAccessToken(db, env, clientId);
  if (!token) return { error: "El cliente no tiene YouTube conectado (o su token está caducado — reconectar en Conexiones)", status: 400 };
  // F5 — link UTM de atribución: se reutiliza el de la pieza (lo crea el auto-link del hook
  // approved) y, si no existe, se crea AQUÍ con el kw_default del cliente (misma lógica): antes
  // solo se buscaba, y una pieza que no pasó por approved publicaba sin link y sin avisar.
  let linkUrl = null;
  const cli = await db.prepare("SELECT kw_default FROM clients WHERE id = ?").bind(clientId).first();
  const kw = String((cli && cli.kw_default) || "").trim();
  if (p.video_ref) {
    const l = await db.prepare("SELECT slug FROM links WHERE client_id = ? AND video_ref = ? LIMIT 1").bind(clientId, p.video_ref).first();
    if (l) {
      linkUrl = env.PUBLIC_BASE + "/l/" + l.slug;
    } else if (kw) {
      const nl = await crearLink(db, env, { clientId, videoRef: p.video_ref, kw: kw.slice(0, 120), destino: env.PUBLIC_BASE, fuente: "youtube" });
      if (!nl.error) linkUrl = nl.url;
    }
  }
  const publicarYa = !p.day || p.day <= madridToday();
  const status = { privacyStatus: publicarYa ? "public" : "private", selfDeclaredMadeForKids: false };
  if (!publicarYa) status.publishAt = p.day + "T08:00:00Z"; // ~09:00-10:00 Madrid según horario
  // Descripción: caption del redactor-YT con el placeholder [LINK-ATRIBUCION] SUSTITUIDO por el
  // link real (el prompt lo deja como placeholder — si no se sustituye, viaja literal a YouTube)
  // + capítulos (líneas «MM:SS Título»; YouTube los detecta en la descripción, el 1º debe ser 00:00).
  let desc = String(p.caption || p.title || "");
  if (linkUrl) {
    desc = desc.includes(LINK_ATRIBUCION) ? desc.split(LINK_ATRIBUCION).join(linkUrl) : desc + "\n\n" + linkUrl;
  } else {
    // sin link (sin kw_default o sin video_ref): se quita el placeholder para no publicarlo literal
    desc = desc.split(LINK_ATRIBUCION).join("").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  }
  const caps = String(p.capitulos || "").trim();
  if (caps) desc += (desc ? "\n\n" : "") + caps;
  const snippet = {
    title: String(p.title || "Vídeo").slice(0, 100),
    description: desc.slice(0, 5000),
    categoryId: "17", // Sports
  };
  // Tags: las del redactor-YT persistidas (columna tags) + kw_default; YouTube limita el total a
  // 500 caracteres (~15 visibles) — se recorta con margen.
  const tags = [];
  try { for (const t of JSON.parse(p.tags || "[]")) { const s = String(t).trim().slice(0, 100); if (s && !tags.includes(s)) tags.push(s); } } catch (_) {}
  if (kw && !tags.includes(kw)) tags.unshift(kw.slice(0, 100));
  const tagsFinal = []; let tagsLen = 0;
  for (const t of tags) { if (tagsLen + t.length + 1 > 450) break; tagsFinal.push(t); tagsLen += t.length + 1; }
  if (tagsFinal.length) snippet.tags = tagsFinal;
  const contentType = /\.webm$/i.test(toma.filename) ? "video/webm" : "video/mp4";
  const init = await sfFetch("https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status", {
    method: "POST",
    headers: { authorization: "Bearer " + token, "content-type": "application/json", "x-upload-content-length": String(obj.size), "x-upload-content-type": contentType },
    body: JSON.stringify({ snippet, status }),
  }).catch((e) => ({ ok: false, _err: e }));
  if (!init.ok) return { error: "init resumable falló: HTTP " + (init.status || "?") + (init._err ? " " + init._err.message : " — " + (await init.text().catch(() => "")).slice(0, 300)), status: 502 };
  const location = init.headers.get("location");
  if (!location) return { error: "init resumable respondió sin Location", status: 502 };
  // el Location apunta a upload.googleapis.com (en la allowlist): stream del body de R2, sin buffer.
  // FixedLengthStream es OBLIGATORIO aquí (doc Workers runtime/Request): un content-length puesto a
  // mano en headers se IGNORA y un ReadableStream cualquiera sale con chunked-encoding — el PUT de
  // YouTube exige Content-Length real. FixedLengthStream(size) lo fija y mantiene el stream sin buffer.
  const put = await sfFetch(location, { method: "PUT", headers: { "content-type": contentType }, body: obj.body.pipeThrough(new FixedLengthStream(obj.size)) });
  if (!put.ok) return { error: "PUT del vídeo falló: HTTP " + put.status + " — " + (await put.text().catch(() => "")).slice(0, 300), status: 502 };
  const vid = await put.json().catch(() => ({}));
  if (!vid || !vid.id) return { error: "El upload terminó sin video id", status: 502 };
  await db.prepare("UPDATE pieces SET yt_video_id = ?, updated_at = datetime('now') WHERE id = ?").bind(vid.id, pieceId).run();
  // Thumbnail por API (F4): si el diseño está subido a la pieza (thumb_key en R2, ≤2 MB — límite
  // de YouTube) se fija con thumbnails.set. Sin diseño, se omite (el brief de la pieza es la entrada).
  let thumb = null;
  if (p.thumb_key) {
    const img = await env.DROPS.get(p.thumb_key);
    if (!img) {
      thumb = "omitida (objeto R2 no encontrado: " + p.thumb_key + ")";
    } else if (img.size > 2 * 1024 * 1024) {
      thumb = "omitida (la imagen supera los 2 MB que acepta YouTube)";
    } else {
      const ct = /\.png$/i.test(p.thumb_key) ? "image/png" : /\.webp$/i.test(p.thumb_key) ? "image/webp" : "image/jpeg";
      const tr = await sfFetch("https://www.googleapis.com/upload/youtube/v3/thumbnails/set?videoId=" + encodeURIComponent(vid.id) + "&uploadType=media", {
        method: "POST", headers: { authorization: "Bearer " + token, "content-type": ct }, body: img.body,
      }).catch((e) => ({ ok: false, _err: e }));
      thumb = tr.ok ? "puesta" : "error (HTTP " + (tr.status || "?") + (typeof tr.text === "function" ? " — " + (await tr.text().catch(() => "")).slice(0, 200) : tr._err ? " " + tr._err.message : "") + ")";
    }
  }
  let comentario = null;
  if (linkUrl) {
    const cm = await sfFetch("https://www.googleapis.com/youtube/v3/commentThreads?part=snippet", {
      method: "POST", headers: { authorization: "Bearer " + token, "content-type": "application/json" },
      body: JSON.stringify({ snippet: { videoId: vid.id, topLevelComment: { snippet: { textOriginal: "El link que menciono en el vídeo: " + linkUrl } } } }),
    }).then((r) => r.ok).catch(() => false);
    comentario = cm ? "creado" : "error (se puede repetir el comentario desde un reintento de ytUpload, el videoId ya está guardado)";
  } else {
    comentario = "sin link de atribución (la pieza no tiene video_ref o el cliente no tiene kw_default): descripción y comentario publicados sin UTM";
  }
  return { ok: true, video_id: vid.id, privacy: status.privacyStatus, publish_at: status.publishAt || null, comentario, link: linkUrl, thumbnail: thumb, tags: tagsFinal.length };
}

// ---------- TikTok Content Posting API (TT-BUILD) ----------
// DECISIÓN DOCUMENTADA (SOP-TIKTOK-CONEXION.md): borradores por el endpoint de INBOX
// (/v2/post/publish/inbox/video/init/, scope video.upload) — es el modo «draft» real: el vídeo cae
// en la bandeja del creador y él lo termina de publicar en la app; el Direct Post público exige el
// audit de TikTok y con la app sin auditar queda restringido a privado. Fuente de vídeo:
// FILE_UPLOAD troceado (chunks de 10 MB, 5-64 MB permitido, en orden; 206 intermedios, 200/201 el
// último) en vez de PULL_FROM_URL — esa exige verificar la propiedad del dominio en el portal de
// TikTok (paso manual) y FILE_UPLOAD es autocontenido. El post REAL (Direct Post audited) se cablea
// al mismo sitio que IG (cola social-queue) cuando la app pase el audit; aquí solo hay trigger manual.
function ttConfigurado(env) { return !!(env.TT_CLIENT_KEY && env.TT_CLIENT_SECRET); }
const TT_FALTA = "TikTok no está configurado todavía: faltan los secrets TT_CLIENT_KEY y TT_CLIENT_SECRET. Súbelas con «npx wrangler secret put TT_CLIENT_KEY» y «npx wrangler secret put TT_CLIENT_SECRET» (ver negocio/sistema-contenido-marcas/SOP-TIKTOK-CONEXION.md) y vuelve a desplegar.";

async function ttAccessToken(db, env, clientId) {
  const row = await db.prepare("SELECT id, token_enc FROM social_accounts WHERE client_id = ? AND platform = 'tiktok' AND status = 'activa'").bind(clientId).first();
  if (!row) return null;
  let tok;
  try { tok = JSON.parse(await decryptToken(env, row.token_enc)); } catch (_) { return null; }
  if (tok.access_token && tok.exp && tok.exp - Math.floor(Date.now() / 1000) > 120) return tok.access_token;
  if (!tok.refresh_token) return null;
  // refresh grant: TikTok puede rotar el refresh_token — se guarda SIEMPRE el que devuelva
  const tk = await sfFetch("https://open.tiktokapis.com/v2/oauth/token/", {
    method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_key: env.TT_CLIENT_KEY, client_secret: env.TT_CLIENT_SECRET, grant_type: "refresh_token", refresh_token: tok.refresh_token }),
  }).then((r) => r.json()).catch(() => null);
  if (!tk || !tk.access_token) {
    await db.prepare("UPDATE social_accounts SET status = 'caducada', updated_at = datetime('now') WHERE id = ?").bind(row.id).run();
    return null;
  }
  const nuevo = {
    access_token: tk.access_token,
    refresh_token: tk.refresh_token || tok.refresh_token, // la doc: puede venir distinto → usar el nuevo
    exp: Math.floor(Date.now() / 1000) + (tk.expires_in || 86400),
    refresh_exp: Math.floor(Date.now() / 1000) + (tk.refresh_expires_in || 31536000),
    open_id: tk.open_id || tok.open_id || "",
  };
  await db.prepare("UPDATE social_accounts SET token_enc = ?, status = 'activa', updated_at = datetime('now') WHERE id = ?")
    .bind(await encryptToken(env, JSON.stringify(nuevo)), row.id).run();
  return nuevo.access_token;
}

// ttPostDraft: envía la toma de la pieza a la bandeja de TikTok como BORRADOR (inbox, FILE_UPLOAD
// troceado). Idempotente por pieces.tt_publish_id (cap de 5 pendientes/24h en TikTok: no duplicar).
// Devuelve {ok,...} o {error,status}.
async function ttPostDraft(db, env, clientId, pieceId) {
  if (!ttConfigurado(env)) return { error: TT_FALTA, status: 503 };
  const p = await db.prepare("SELECT id, title, caption, day, status, tt_publish_id FROM pieces WHERE id = ? AND client_id = ?").bind(pieceId, clientId).first();
  if (!p) return { error: "Pieza no encontrada", status: 404 };
  if (p.tt_publish_id) return { ok: true, ya_enviado: true, publish_id: p.tt_publish_id };
  const toma = await db.prepare("SELECT r2_key, filename FROM assets WHERE piece_id = ? ORDER BY id DESC LIMIT 1").bind(pieceId).first();
  if (!toma) return { error: "La pieza no tiene tomas en R2", status: 400 };
  const obj = await env.DROPS.get(toma.r2_key);
  if (!obj || !obj.size) return { error: "Objeto R2 no encontrado o sin tamaño: " + toma.r2_key, status: 404 };
  const token = await ttAccessToken(db, env, clientId);
  if (!token) return { error: "El cliente no tiene TikTok conectado (o su token está caducado — reconectar en Conexiones)", status: 400 };
  const size = obj.size;
  const CHUNK = 10 * 1024 * 1024; // 10 MB: dentro del rango 5-64 MB de TikTok y seguro con el límite de memoria del worker
  const chunkSize = size <= CHUNK ? size : CHUNK;
  const total = Math.ceil(size / chunkSize);
  const contentType = /\.webm$/i.test(toma.filename) ? "video/webm" : "video/mp4";
  const init = await sfFetch("https://open.tiktokapis.com/v2/post/publish/inbox/video/init/", {
    method: "POST",
    headers: { authorization: "Bearer " + token, "content-type": "application/json; charset=UTF-8" },
    body: JSON.stringify({ source_info: { source: "FILE_UPLOAD", video_size: size, chunk_size: chunkSize, total_chunk_count: total } }),
  }).catch((e) => ({ ok: false, _err: e }));
  const initJson = init.json ? await init.json().catch(() => null) : null;
  const d = initJson && initJson.data;
  const eInit = initJson && initJson.error;
  if (!d || !d.publish_id || !d.upload_url) {
    return { error: "init de TikTok falló: " + ((eInit && (eInit.message || eInit.code)) || (init._err ? init._err.message : "HTTP " + (init.status || "?"))), status: 502 };
  }
  // chunks secuenciales (TikTok NO admite paralelo): cada uno con Content-Range bytes a-b/total.
  // El body es un TypedArray (longitud fija) → el runtime pone el Content-Length solo (los headers
  // manuales de content-length se ignoran en Workers; ver mismo aviso en ytUpload).
  const reader = obj.body.getReader();
  let buf = new Uint8Array(chunkSize);
  let filled = 0, sent = 0, n = 0;
  const putChunk = async (bytes, start) => {
    const len = bytes.length;
    const r = await sfFetch(d.upload_url, {
      method: "PUT",
      headers: { "content-type": contentType, "content-range": `bytes ${start}-${start + len - 1}/${size}` },
      body: bytes,
    }).catch((e) => ({ ok: false, _err: e }));
    if (!r.ok && r.status !== 206) {
      return { error: "chunk " + n + " falló: " + (r._err ? r._err.message : "HTTP " + r.status + " — " + (await r.text().catch(() => "")).slice(0, 200)), status: 502 };
    }
    return { ok: true };
  };
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    let off = 0;
    while (off < value.length) {
      const take = Math.min(chunkSize - filled, value.length - off);
      buf.set(value.subarray(off, off + take), filled);
      filled += take; off += take;
      if (filled === chunkSize) {
        const r = await putChunk(buf, sent);
        if (r.error) return r;
        sent += chunkSize; n++; filled = 0;
      }
    }
  }
  if (filled > 0) {
    const r = await putChunk(buf.subarray(0, filled), sent);
    if (r.error) return r;
    n++;
  }
  if (sent + filled !== size) return { error: "Tamaño enviado (" + (sent + filled) + ") ≠ tamaño del objeto (" + size + ")", status: 500 };
  await db.prepare("UPDATE pieces SET tt_publish_id = ?, updated_at = datetime('now') WHERE id = ?").bind(d.publish_id, pieceId).run();
  return { ok: true, publish_id: d.publish_id, modo: "draft_inbox", chunks: n };
}

// ---------- Stripe (P1: setup de producto, prices y payment links por API) ----------
// Toda llamada a Stripe pasa por stripeCall() → sfFetch (allowlist) con Authorization Bearer y
// body form-encoded (la API de Stripe no acepta JSON). Sin STRIPE_SECRET_KEY los endpoints
// devuelven 503 con la instrucción de subirla.
const STRIPE_API = "https://api.stripe.com";
// Catálogo de precios content.fuel (decisión Pablo, 2026-10): recurring mensual con interval_count,
// unit_amount en céntimos EUR. El nickname con ancla comercial es la clave de idempotencia:
// la API no filtra GET /v1/prices por nickname (params: active/created/currency/limit/lookup_keys/
// product/recurring/type), así que se lista el producto y se compara el nickname exacto en JS.
const STRIPE_PRECIOS = {
  "3m":      { nickname: "Trimestral — 2.997€", unit_amount: 299700, interval_count: 3 },
  "6m":      { nickname: "Semestral — 6.660€ → 5.661€ (−15%)", unit_amount: 566100, interval_count: 6 },
  "12m":     { nickname: "Anual — 13.320€ → 10.656€ (−20%)", unit_amount: 1065600, interval_count: 12 },
  "monthly": { nickname: "Mensual — 999€/mes (fraccionado, mín. 3 meses)", unit_amount: 99900, interval_count: 1 },
};
// stripeCall: devuelve {ok, status, data}; data es SIEMPRE el JSON de Stripe ({error:{message}} si falla).
async function stripeCall(env, method, path, params) {
  if (!env.STRIPE_SECRET_KEY) return { ok: false, status: 503, data: { error: { message: "STRIPE_SECRET_KEY no configurada" } } };
  const headers = { authorization: "Bearer " + env.STRIPE_SECRET_KEY };
  const init = { method, headers };
  if (params) {
    headers["content-type"] = "application/x-www-form-urlencoded";
    init.body = new URLSearchParams(params).toString();
  }
  try {
    const r = await sfFetch(STRIPE_API + path, init);
    return { ok: r.ok, status: r.status, data: await r.json().catch(() => ({})) };
  } catch (e) {
    return { ok: false, status: 0, data: { error: { message: (e && e.message) || "fallo de red contra Stripe" } } };
  }
}
const stripeErrMsg = (q) => (q.data && q.data.error && (q.data.error.message || q.data.error.type)) || "HTTP " + q.status;
// app_config: key/value del portal (ids de Stripe y fecha del setup).
async function configGetAll(db, prefix) {
  const { results } = await db.prepare("SELECT key, value FROM app_config WHERE key LIKE ?").bind(prefix + "%").all();
  const out = {};
  for (const r of results || []) out[r.key] = r.value;
  return out;
}
async function configSet(db, key, value) {
  await db.prepare("INSERT INTO app_config (key, value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value = excluded.value")
    .bind(key, value).run();
}

async function latestAssets(db, pieceIds) {
  if (!pieceIds.length) return {};
  const ph = pieceIds.map(() => "?").join(",");
  const { results } = await db.prepare(
    `SELECT a.* FROM assets a
     JOIN (SELECT piece_id, MAX(id) AS mid FROM assets WHERE piece_id IN (${ph}) GROUP BY piece_id) t
     ON a.id = t.mid`
  ).bind(...pieceIds).all();
  const out = {};
  for (const a of results) out[a.piece_id] = { id: a.id, filename: a.filename, size: a.size, uploaded_at: a.uploaded_at };
  return out;
}

async function latestMetrics(db, pieceIds) {
  if (!pieceIds.length) return {};
  const ph = pieceIds.map(() => "?").join(",");
  const { results } = await db.prepare(
    `SELECT m.* FROM metrics m
     JOIN (SELECT piece_id, MAX(id) AS mid FROM metrics WHERE piece_id IN (${ph}) GROUP BY piece_id) t
     ON m.id = t.mid`
  ).bind(...pieceIds).all();
  const out = {};
  for (const m of results) out[m.piece_id] = { views: m.views, likes: m.likes, comments: m.comments, shares: m.shares, reach: m.reach, captured_at: m.captured_at };
  return out;
}

// ---------- gates de guiones (2026-10-02): quincena propuesta, mesa y forense ----------
// Clave de quincena de un día YYYY-MM-DD: 'YYYY-MM-A' (días 1-15) | 'YYYY-MM-B' (16-fin de mes).
function quincenaKeyOf(day) {
  const s = String(day || "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  return s.slice(0, 7) + (Number(s.slice(8, 10)) <= 15 ? "-A" : "-B");
}
const MESES_LARGO = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
// '2026-10-A' → '1ª quincena de octubre 2026'
function quincenaLabelOf(key) {
  const m = /^(\d{4})-(\d{2})-([AB])$/.exec(String(key || ""));
  if (!m) return "";
  return (m[3] === "A" ? "1ª" : "2ª") + " quincena de " + MESES_LARGO[Number(m[2]) - 1] + " " + m[1];
}
// rango [desde, hasta] de días de una clave de quincena (para filtrar por day)
function rangoDeQ(key) {
  const m = /^(\d{4})-(\d{2})-([AB])$/.exec(String(key || ""));
  if (!m) return null;
  const ultimo = new Date(Date.UTC(Number(m[1]), Number(m[2]), 0)).getUTCDate();
  return m[3] === "A" ? [m[1] + "-" + m[2] + "-01", m[1] + "-" + m[2] + "-15"] : [m[1] + "-" + m[2] + "-16", m[1] + "-" + m[2] + "-" + ultimo];
}
// Mesa de guiones de un cliente: piezas de la quincena propuesta + contadores.
// Quincena propuesta = la de las piezas sin aprobar más antiguas (FIFO: se envía antes la Q que
// lleva más tiempo abierta); si ya no queda ninguna sin aprobar, la de la última pieza insertada
// (el último lote de la redacción — los ids no cambian al aprobar, así la Q sobrevive al gate).
async function mesaDe(db, clientId) {
  const { results } = await db.prepare(
    "SELECT id, day, title, stage, status, review_status FROM pieces WHERE client_id = ? ORDER BY day, id"
  ).bind(clientId).all();
  const rows = results || [];
  const sinAprobar = rows.filter((p) => p.review_status !== "aprobado");
  let key = null;
  if (sinAprobar.length) {
    key = quincenaKeyOf(sinAprobar[0].day);
  } else if (rows.length) {
    const ult = await db.prepare("SELECT day FROM pieces WHERE client_id = ? ORDER BY id DESC LIMIT 1").bind(clientId).first();
    key = ult ? quincenaKeyOf(ult.day) : null;
  }
  const q = key ? rows.filter((p) => quincenaKeyOf(p.day) === key) : [];
  const fuera = key ? rows.filter((p) => quincenaKeyOf(p.day) !== key && p.review_status !== "aprobado").length : 0;
  return {
    quincena: key ? { key, label: quincenaLabelOf(key) } : null,
    total: q.length,
    pendientes: q.filter((p) => p.review_status === "pendiente").length,
    aprobadas: q.filter((p) => p.review_status === "aprobado").length,
    rechazadas: q.filter((p) => p.review_status === "rechazado").length,
    sin_aprobar: q.filter((p) => p.review_status !== "aprobado").length,
    otras_q: fuera, // sin aprobar en OTRA quincena (informativo: no bloquea el envío de esta)
    piezas: q.map((p) => ({ id: p.id, day: p.day, title: p.title, stage: p.stage, status: p.status, review_status: p.review_status })),
  };
}

// Forense (vista de Ana): candidatas de un cliente = piezas publicadas CON métricas (Insights n8n)
// de los últimos 60 días, top por views, con su ficha forense (si existe), winners (€ y
// conversiones) y las razones AI (hipótesis de éxito) o, si la pieza es anterior, su why.
// El «ciclo» de una pieza es su quincena (forense.ciclo).
const FORENSE_DIAS = 60;
// ═══ Score de viralidad (06-11, petición de Pablo) ═══
// Cada métrica se normaliza por vistas (ratio por vista) contra una referencia de IG y con tope
// 1.5× (nada contribuye más de 1.5 «veces la normalidad»). Ponderación DESCENDENTE según su
// prioridad explícita: 1º compartidos 0.40 · 2º guardados 0.30 · 3º comentarios 0.20 · 4º likes 0.10.
// score = 100 × Σ(w·ratio) / (1.5·Σw) → 0-100; en las referencias exactas da ~67. Métricas sin
// capturar (NULL) se excluyen renormalizando el peso — el score ya funciona antes de que n8n
// traiga saves/retención, y mejora solo cuando llegan.
const SCORE_REFS = { shares: 0.02, saves: 0.03, comments: 0.008, likes: 0.05 }; // ratio "normal" por vista
const SCORE_PESOS = { shares: 0.4, saves: 0.3, comments: 0.2, likes: 0.1 };     // orden 1-4 de Pablo
const SCORE_LABELS = [[90, "Viral", "var(--rojo)"], [75, "Top", "var(--esmeralda)"], [60, "Bueno", "#1E8A9E"], [45, "Normal", "var(--oro)"], [0, "Flojo", "var(--gris)"]];
function scoreViralidad(m) {
  const v = Math.max(Number(m.views) || 0, 1);
  const rates = { shares: (m.shares || 0) / v, saves: (m.saves || 0) / v, comments: (m.comments || 0) / v, likes: (m.likes || 0) / v };
  const disponible = {}; let pesoTotal = 0;
  for (const k of Object.keys(SCORE_PESOS)) {
    if (m[k] === null || m[k] === undefined) continue; // aún no capturado → renormaliza
    disponible[k] = Math.min(rates[k] / SCORE_REFS[k], 1.5);
    pesoTotal += SCORE_PESOS[k];
  }
  const bruto = Object.keys(disponible).reduce((a, k) => a + SCORE_PESOS[k] * disponible[k], 0);
  const score = pesoTotal ? Math.round((bruto / (1.5 * pesoTotal)) * 100) : 0;
  const lbl = SCORE_LABELS.find(([min]) => score >= min) || SCORE_LABELS[SCORE_LABELS.length - 1];
  const lider = Object.keys(disponible).sort((a, b) => disponible[b] - disponible[a])[0] || "";
  const flojo = Object.keys(disponible).sort((a, b) => disponible[a] - disponible[b])[0] || "";
  return {
    score, label: lbl[1], color: lbl[2], disponible: Object.keys(disponible),
    rates: { shares: rates.shares, saves: rates.saves, comments: rates.comments, likes: rates.likes },
    lider, flojo, x_lider: disponible[lider] || 0, x_flojo: disponible[flojo] || 0,
  };
}
// pre-análisis determinista del vídeo (la IA del runner lo reescribirá después; esto da a Ana algo
// legible YA). Retención: la API de IG no da curva por segundo — proxy = visualización media del
// reel (ig_reels_avg_watch_time), comparada con la mediana de su quincena.
function preAnalisis(p, sc, medianaWatchMs) {
  const f = (x, dec) => Number(x).toFixed(dec === undefined ? 2 : dec).replace(".", ",");
  const pct = (x) => f(x * 100, x < 0.001 ? 2 : 1) + "%";
  const partes = [];
  if (sc.x_lider) partes.push("Lo que más tira: " + ({ shares: "compartidos", saves: "guardados", comments: "comentarios", likes: "likes" }[sc.lider] || sc.lider) + " (" + pct(sc.rates[sc.lider]) + " de vistas, " + f(sc.x_lider, 2) + "× la referencia)");
  const flojoTxt = { shares: "compartidos", saves: "guardados", comments: "comentarios", likes: "likes" }[sc.flojo];
  if (flojoTxt && sc.x_flojo < 1) partes.push("Su freno: " + flojoTxt + " (" + pct(sc.rates[sc.flojo]) + ", " + f(sc.x_flojo, 2) + "× la referencia) — es la palanca que sube el score primero");
  if (p.avg_watch_ms) {
    const s = Math.round(p.avg_watch_ms / 1000);
    const rel = medianaWatchMs ? p.avg_watch_ms / Math.max(medianaWatchMs, 1) : 0;
    partes.push("Retención: visualización media de " + s + "s" + (rel ? " — " + (rel >= 1.1 ? "por ENCIMA" : rel <= 0.9 ? "por DEBAJO" : "en línea") + " de la mediana de su quincena (" + Math.round(medianaWatchMs / 1000) + "s)" : " (sin comparativa de quincena aún)"));
  } else {
    partes.push("Retención: llegará con la próxima pasada de insights (visualización media del reel)");
  }
  const hook = String((p.razones_obj && p.razones_obj.hook) || p.why || "").trim();
  if (hook) partes.push("Hipótesis del redactor (hook): «" + hook.slice(0, 120) + (hook.length > 120 ? "…" : "") + "»");
  return partes.join(" · ");
}

async function forenseCandidatas(db, env, clientId) {
  const hoy = madridToday();
  const desde = new Date(Date.parse(hoy + "T00:00:00Z") - FORENSE_DIAS * 86400000).toISOString().slice(0, 10);
  const { results } = await db.prepare(
    `SELECT p.id, p.day, p.title, p.stage, p.format, p.why, p.razones, p.video_ref,
            m.views, m.reach, m.likes, m.comments, m.shares, m.saves, m.avg_watch_ms, m.captured_at,
            f.hook_ok, f.tema_ok, f.tono_ok, f.cta_ok, f.nota AS forense_nota, f.aprendizaje,
            f.revisada, f.revisor, f.aprobada, f.ciclo, f.updated_at AS forense_updated_at
     FROM pieces p
     JOIN (SELECT piece_id, MAX(id) AS mid FROM metrics GROUP BY piece_id) t ON t.piece_id = p.id
     JOIN metrics m ON m.id = t.mid
     LEFT JOIN forense f ON f.piece_id = p.id
     WHERE p.client_id = ? AND p.day >= ?
     ORDER BY m.views DESC, p.day DESC
     LIMIT 300`
  ).bind(clientId, desde).all();
  const w = await db.prepare("SELECT video_ref, kw, conversions, revenue FROM winners WHERE client_id = ?").bind(clientId).all();
  const wmap = new Map();
  for (const x of w.results || []) wmap.set(canonRef(x.video_ref, 0), x);
  // vídeo reproducible (tour/pedido de Pablo): última toma en R2 → /media/{key} (ruta pública) +
  // permalink del post publicado en IG como alternativa (estadísticas van mejor allí).
  const vids = await db.prepare(
    `SELECT a.piece_id, a.r2_key, a.filename FROM assets a
     JOIN (SELECT piece_id, MAX(id) AS mid FROM assets WHERE r2_key LIKE '%.mp4' OR r2_key LIKE '%.mov' OR r2_key LIKE '%.webm' GROUP BY piece_id) t ON a.id = t.mid`
  ).all();
  const vidMap = new Map();
  for (const a of vids.results || []) vidMap.set(a.piece_id, a);
  const permas = await db.prepare("SELECT piece_id, permalink FROM social_posts WHERE client_id = ? AND status = 'published' AND permalink != ''").bind(clientId).all();
  const permaMap = new Map();
  for (const sp of permas.results || []) permaMap.set(sp.piece_id, sp.permalink);
  const out = (results || []).map((p) => {
    const win = wmap.get(canonRef(p.video_ref, p.id)) || null;
    const rz = jsonObj(p.razones);
    const ciclo = p.ciclo || quincenaKeyOf(p.day) || "";
    const a = vidMap.get(p.id);
    return {
      piece_id: p.id, day: p.day, title: p.title, stage: p.stage, format: p.format, video_ref: p.video_ref || "",
      ciclo, ciclo_label: quincenaLabelOf(ciclo),
      metrics: { views: p.views || 0, reach: p.reach || 0, likes: p.likes || 0, comments: p.comments || 0, shares: p.shares || 0, saved: p.saves, avg_watch_ms: p.avg_watch_ms, captured_at: p.captured_at },
      dinero: win ? { conversions: win.conversions || 0, revenue: win.revenue || 0, kw: win.kw || "" } : { conversions: null, revenue: null, kw: "" },
      razones: Object.keys(rz).length ? rz : { hook: p.why || "", tema: "", tono: "", cta: "" },
      razones_fuente: Object.keys(rz).length ? "ia" : "why",
      video_url: a ? env.PUBLIC_BASE + "/media/" + a.r2_key : "",
      permalink: permaMap.get(p.id) || "",
      forense: (p.revisada || p.aprobada) ? {
        hook_ok: p.hook_ok || "", tema_ok: p.tema_ok || "", tono_ok: p.tono_ok || "", cta_ok: p.cta_ok || "",
        nota: p.forense_nota || "", aprendizaje: p.aprendizaje || "", revisada: p.revisada || 0,
        revisor: p.revisor || "", aprobada: p.aprobada || 0, updated_at: p.forense_updated_at || null,
      } : null,
    };
  });
  // score por pieza (con los p.razones_obj que necesita el pre-análisis) + orden SIEMPRE por score
  for (const c of out) { c._rz = c.razones; }
  const medianaWatch = (() => {
    const xs = out.map((c) => c.metrics.avg_watch_ms).filter((x) => x > 0).sort((a, b) => a - b);
    return xs.length ? xs[Math.floor(xs.length / 2)] : 0;
  })();
  for (const c of out) {
    c.score_data = scoreViralidad(c.metrics);
    c.pre_analisis = preAnalisis({ razones_obj: c._rz, why: c.metrics.why || "", avg_watch_ms: c.metrics.avg_watch_ms }, c.score_data, medianaWatch);
    delete c._rz;
  }
  out.sort((a, b) => (b.score_data.score - a.score_data.score) || (b.metrics.views - a.metrics.views));
  return out;
}
async function forenseResumen(db, env, clientId) {
  const cands = await forenseCandidatas(db, env, clientId);
  const pend = cands.filter((c) => !c.forense || !c.forense.aprobada).length;
  return { total: cands.length, aprobadas: cands.length - pend, pendientes: pend };
}

// Volcado del aprendizaje validado al playbook del cliente (sección aprendizajes_validados).
// El playbook es el JSON de la etapa playbook {temas,series,hooks,ctas,cuerpos,huecos}: se le añade
// la clave; si el playbook es texto libre (no-JSON), se appendea una sección de texto; si está
// vacío, nace ya como JSON con la sección. El pipeline-queue sirve el playbook tal cual a la
// redacción → el aprendizaje validado entra en el siguiente ciclo (loop cerrado).
function playbookConAprendizaje(playbook, entrada) {
  const base = String(playbook || "").trim();
  let obj = null;
  if (base) { try { const o = JSON.parse(base); if (o && typeof o === "object" && !Array.isArray(o)) obj = o; } catch (_) {} }
  if (!base) obj = {};
  if (obj) {
    const arr = Array.isArray(obj.aprendizajes_validados) ? obj.aprendizajes_validados : [];
    arr.push(entrada);
    obj.aprendizajes_validados = arr.slice(-30); // techo: los 30 últimos aprendizajes validados
    return JSON.stringify(obj);
  }
  const line = "- [" + entrada.fecha + "] «" + entrada.titulo + "» (" + entrada.ciclo_label + "): " + entrada.aprendizaje;
  return base + "\n\n## aprendizajes_validados (forense)\n" + line;
}

// links de atribución con nombre de cliente — compartido por GET /api/admin/links y /api/admin/attribucion
async function listaLinks(db) {
  const { results } = await db.prepare(
    `SELECT l.id, l.slug, l.video_ref, l.kw, l.destino, l.final_url, l.clicks, l.created_at,
            c.name AS client_name
     FROM links l JOIN clients c ON c.id = l.client_id
     ORDER BY l.id DESC LIMIT 200`
  ).all();
  return results || [];
}

// P1 — creación de un link de atribución: slug de 7 base62 con reintentos por colisión contra la
// UNIQUE y UTM (utm_source / medium=organic / campaign=kw normalizado / content=video_ref).
// La MISMA lógica antes inline en POST /api/admin/links/new; ahora compartida con el auto-link
// del hook /api/hooks/approved (kw_default del cliente). El form del admin pasa la URL del funnel
// en destino; el auto-link usa env.PUBLIC_BASE (única URL determinista sin campo por cliente —
// la trazabilidad vive en los UTM: campaign=kw, content=video_ref). Devuelve {id,slug,url,final_url} o {error}.
async function crearLink(db, env, { clientId, videoRef, kw, destino, fuente }) {
  const kwNorm = String(kw || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const finalUrl = destino + (destino.includes("?") ? "&" : "?") +
    "utm_source=" + encodeURIComponent(fuente) +
    "&utm_medium=organic&utm_campaign=" + encodeURIComponent(kwNorm) +
    "&utm_content=" + encodeURIComponent(videoRef);
  let linkId = null, slug = "";
  for (let i = 0; i < 5 && linkId === null; i++) {
    slug = randSlug();
    try {
      const r = await db.prepare(
        "INSERT INTO links (slug, client_id, video_ref, kw, destino, final_url) VALUES (?,?,?,?,?,?)"
      ).bind(slug, clientId, videoRef, kw, destino, finalUrl).run();
      linkId = r.meta?.last_row_id;
    } catch (_) { /* colisión de slug → reintento */ }
  }
  if (!linkId) return { error: "No se pudo generar el slug (colisión repetida)" };
  return { id: linkId, slug, url: env.PUBLIC_BASE + "/l/" + slug, final_url: finalUrl };
}

// ═══════════ Mini-chat interno (2026-11-05, PLAN-CAMPANAS-DM): campañas kw → DM con lead magnet ═══════════
// Cadena: comentario con la kw → campana_interacciones → private reply (DM) con el /l/ de la
// campaña → landing /m/{magnet} (email obligatorio + pixel + GA4) → magnet_leads + lead en bandeja.
// El motor vive en procesarCampañas (encola) y drainColaDM/intentarPrivateReply (envía); la ingesta
// la disparan las DOS rutas que ya leen comentarios (cron n8n vía POST /api/hooks/audiencia y el
// «Leer comentarios ahora» admin).

// normalización para matching de keywords: minúsculas, sin acentos, apóstrofes fuera (viene del kwNorm de crearLink)
const normKw = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’']/g, "");
// mensajes de una campaña (árbol de Ana): [{paso:'apertura',texto:'…'},{paso:'entrega',texto:'…{link}…'},{paso:'followup',retraso_h:24,texto:'…'}]
// apertura (tour 06-11, Ana): pregunta ANTES del recurso — quien responde abre el seguimiento.
// El test de variantes = una apertura distinta por campaña y comparar la tasa de respuesta.
function mensajesDe(camp) {
  try { const m = JSON.parse(camp.mensajes || "[]"); return Array.isArray(m) ? m.filter((x) => x && typeof x.texto === "string" && x.texto.trim()) : []; } catch (_) { return []; }
}
function textoApertura(camp) {
  const a = mensajesDe(camp).find((x) => x.paso === "apertura");
  return a ? a.texto.slice(0, 900) : "";
}
// texto de entrega: primer mensaje (o el de paso='entrega'); {link} → URL del /l/ de la campaña
function textoEntrega(camp, linkUrl) {
  const ms = mensajesDe(camp);
  const m = ms.find((x) => x.paso === "entrega") || ms[0] || { texto: "¡Aquí lo tienes! {link}" };
  return m.texto.split("{link}").join(linkUrl).slice(0, 900);
}
// follow-up: primer paso con retraso_h → ts de vencimiento (SQL, comparable con datetime('now'))
function followupDue(camp) {
  const f = mensajesDe(camp).find((x) => x.paso === "followup" && Number(x.retraso_h) > 0);
  if (!f) return "";
  const h = Math.min(Number(f.retraso_h), 168); // tope: ventana human agent de IG (7 días)
  return new Date(Date.now() + h * 3600 * 1000).toISOString().slice(0, 19).replace("T", " ");
}

// private reply al comentario (Instagram API with Instagram Login): 1 por comentario, responde al
// comment_id sin conocer el IGSID del usuario. Requiere scope instagram_business_manage_messages.
// Devuelve {ok:true} o {ok:false,error} — el error queda en campana_interacciones.dm_error.
async function enviarPrivateReply(env, token, igUserId, commentId, texto) {
  const r = await sfFetch(`https://graph.instagram.com/v21.0/${igUserId}/messages`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: "Bearer " + token },
    body: JSON.stringify({ recipient: { comment_id: commentId }, message: { text: texto } }),
  }).then((x) => x.json().catch(() => null)).catch(() => null);
  if (r && r.recipient_id) return { ok: true, igsid: String(r.recipient_id), mid: String(r.message_id || "") };
  const e = (r && r.error) || {};
  return { ok: false, error: String(e.message || e.type || "sin respuesta de Meta").slice(0, 200),
           code: String(e.code ?? ""), subcode: String(e.error_subcode ?? "") };
}

// DM directo por IGSID (recipient {id}): la usan la ENTREGA tras apertura (C1.4) y los follow-ups
// (C6.2) cuando la respuesta privada del comentario YA SE GASTÓ con la apertura — la ventana de
// 24 h la abrió la respuesta del lead. NO gasta la respuesta privada (esa es 1 por comentario).
async function enviarDMig(env, token, igUserId, igsid, texto) {
  const r = await sfFetch(`https://graph.instagram.com/v21.0/${igUserId}/messages`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: "Bearer " + token },
    body: JSON.stringify({ recipient: { id: igsid }, message: { text: texto } }),
  }).then((x) => x.json().catch(() => null)).catch(() => null);
  if (r && r.recipient_id) return { ok: true, mid: String(r.message_id || "") };
  const e = (r && r.error) || {};
  return { ok: false, error: String(e.message || e.type || "sin respuesta de Meta").slice(0, 200), code: String(e.code ?? "") };
}

// Port de fewchat (repo/fewchat-upstream/src/comments.ts:92-100): reintentar lo transitorio
// (rate limits y fallos de red); el resto (comentario borrado, ya respondido) falla para siempre.
const ERRORES_REINTENTABLES = /rate|limit|too many|temporar|try again|timeout|timed out|network|fetch failed|instagram 5\d\d|code (1|2|4|17|32|613|80002)\b|2534040|thread does not exist/i;
const ERRORES_ESTRANGULADO = /thread does not exist/i; // demasiadas conversaciones nuevas: se enfría
function clasificaErrorMeta(msg) {
  const s = String(msg || "");
  return { reintenta: ERRORES_REINTENTABLES.test(s), estrangulado: ERRORES_ESTRANGULADO.test(s) };
}

// Presupuesto de private replies por cuenta: IG permite 750/h; margen como fewchat
// (comments.ts:89, HOURLY_BUDGET = 700). Cuenta TODO envío (apertura Y entrega): ultimo_envio_at
// lo escribe C1.4 en cualquier éxito, no solo en la entrega.
const DM_PRESUPUESTO_HORA = 700;
async function dmEnviadasUltimaHora(db, clientId) {
  const r = await db.prepare(
    "SELECT COUNT(*) AS n FROM campana_interacciones WHERE client_id = ? AND ultimo_envio_at > datetime('now', '-1 hour')"
  ).bind(clientId).first();
  return r?.n || 0;
}
// Arranque (se ejecuta UNA vez, a mano, antes de activar minichat-dm): la auditoría documenta que
// hoy TODO envío falla por falta de token (motor-dm-01) y cada intento dejó la fila en 'error'.
// Sin esto, el primer drenaje mandaría private replies a comentarios antiguos (hasta 30 por
// cliente cada 5 min). Se cancelan: backlog con más de 7 días y TODO lo que quedó en 'error'
// con el bug del token. Las filas posteriores a esta limpieza son backlog nuevo y sí fluyen.
//   UPDATE campana_interacciones SET estado='caducada', dm_error='backlog previo al arreglo del token'
//    WHERE estado IN ('pendiente','error','encolada')
//      AND (comentario_ts = '' OR comentario_ts < datetime('now','-7 days'));
//   UPDATE campana_interacciones SET estado='caducada', dm_error='backlog previo al arreglo del token'
//    WHERE estado='error' AND (dm_error LIKE '%access_token%' OR dm_error LIKE '%OAuth%' OR dm_error='sin respuesta de Meta');

// intenta el private reply de UNA interacción (la busca completa: campaña + link + cuenta IG).
// modo='entrega' (default): el recurso con el link. modo='apertura': la pregunta previa de Ana —
// no marca la interacción como enviada (eso lo hace la RESPUESTA de la persona, botón «Respondió»).
// Lo llaman drainColaDM (cron, via='cron') y los botones del admin (via='manual'; útil en dev
// mode: la interacción queda registrada y el envío se provoca a mano).
async function intentarPrivateReply(db, env, interaccionId, modo = "entrega", via = "manual") {
  const i = await db.prepare(
    `SELECT i.*, c.keyword, c.mensajes, c.client_id AS c_client, l.slug AS link_slug
     FROM campana_interacciones i
     JOIN campanas c ON c.id = i.campana_id
     LEFT JOIN links l ON l.id = c.link_id
     WHERE i.id = ?`
  ).bind(interaccionId).first();
  if (!i) return { error: "Interacción no encontrada", status: 404 };
  if (await launchCampaign(db,i.campana_id)) {
    const launch = await launchResource(db,i.client_id,i.campana_id,i.media_ref);
    if (!launch) return { error:"El vídeo de origen no está vinculado a su recurso", status:409 };
    i.link_slug = launch.link_slug;
  }
  if (modo === "apertura") {
    if (i.apertura_enviada) return { ok: true, ya_enviada: true };
    if (!textoApertura(i)) return { error: "La campaña no tiene caja de apertura", status: 400 };
  } else {
    if (i.estado === "enviada") return { ok: true, ya_enviada: true };
    if (!i.link_slug) return { error: "La campaña no tiene link de entrega (recrea la campaña)", status: 400 };
  }
  const sa = await db.prepare("SELECT token_enc, ig_user_id FROM social_accounts WHERE client_id = ? AND platform = 'instagram' AND status = 'activa'").bind(i.c_client).first();
  if (!sa || !sa.ig_user_id) return { error: "El cliente no tiene cuenta IG conectada/activa — reconectar en Conexiones", status: 409 };
  const token = await decryptToken(env, sa.token_enc);
  // tracking por entrega: el link de ESTE DM lleva ?d={interaccion_id} — la descarga vuelve marcada
  // con del={id} y queda atada al mensaje exacto que la originó (magnet_leads.interaccion_id).
  const linkEntrega = env.PUBLIC_BASE + "/l/" + i.link_slug + "?d=" + interaccionId;
  const texto = modo === "apertura" ? textoApertura(i) : textoEntrega(i, linkEntrega);
  // TRANSPORTE (regla de una línea): la respuesta privada es 1 POR COMENTARIO. Si la fila ya tiene
  // igsid es que la apertura la gastó — la entrega sale por DM DIRECTO al IGSID (enviarDMig,
  // recipient {id}, ventana de 24 h abierta por la respuesta del lead; mismo patrón que C6.2).
  // enviarPrivateReply (comment_id) queda SOLO para el primer envío de la fila: la apertura, o la
  // entrega directa en campañas sin caja de apertura.
  const r = (modo === "entrega" && i.igsid)
    ? await enviarDMig(env, token, sa.ig_user_id, i.igsid, texto)
    : await enviarPrivateReply(env, token, sa.ig_user_id, i.id_externo, texto);
  if (r.ok) {
    if (modo === "apertura") {
      // la apertura SALE de la cola (estado 'pendiente'): la entrega espera a que la persona
      // responda — hoy el botón «Respondió» + «Enviar recurso» (pages-admin.js:3064-3068) y, desde
      // F5/F6, la respuesta real capturada en dm_mensajes reencola la entrega automáticamente.
      await db.prepare(
        `UPDATE campana_interacciones
         SET apertura_enviada = 1, dm_error = '', intentos = intentos + 1, igsid = ?,
             ultimo_envio_at = datetime('now'),
             estado = CASE WHEN estado = 'enviada' THEN estado ELSE 'pendiente' END
         WHERE id = ?`
      ).bind(r.igsid || i.igsid || "", interaccionId).run();
    } else {
      await db.prepare("UPDATE campana_interacciones SET estado = 'enviada', entregado_at = datetime('now'), ultimo_envio_at = datetime('now'), dm_error = '', error_code = '', intentos = intentos + 1, igsid = ? WHERE id = ?")
        .bind(r.igsid || i.igsid || "", interaccionId).run();
    }
    await ga4Event(db, env, i.c_client, "dm_sent", { campaign: i.keyword, mode: via, delivery: String(interaccionId), paso: modo });
    return { ok: true };
  }
  const cls = clasificaErrorMeta(r.error);
  const intentos = (i.intentos || 0) + 1;
  const dentroVentana = !i.comentario_ts || i.comentario_ts > new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 19).replace("T", " ");
  const reintenta = cls.reintenta && intentos < 12 && dentroVentana;
  const esperaSeg = cls.estrangulado ? 3600 : Math.min(3600, 2 ** intentos * 60); // 2,4,8… min, tope 1 h (port comments.ts:200-203)
  const prox = reintenta ? new Date(Date.now() + esperaSeg * 1000).toISOString().slice(0, 19).replace("T", " ") : "";
  await db.prepare(
    `UPDATE campana_interacciones
     SET estado = CASE WHEN estado = 'enviada' THEN estado ELSE ? END,
         dm_error = ?, error_code = ?, intentos = ?, prox_intento = ?
     WHERE id = ?`
  ).bind(reintenta ? "encolada" : "error", r.error, r.code || "", intentos, prox, interaccionId).run();
  // 'error' = TERMINAL (no reintentable, tope de intentos o fuera de ventana): el drain NO lo toca.
  // 'encolada' = reintentable con prox_intento.
  return { error: r.error, status: 502 };
}

// Port de syncComments (repo/fewchat-upstream/src/comment_sync.ts:23-75) a multi-cliente:
// por media, lee páginas nuevas (hasta 5) hasta llegar a la marca de agua (solape 10 min por si
// los relojes difieren), filtra lo caducado (>7 días) y guarda la marca. Un vídeo viral ya no
// deja comentarios 51+ fuera (arreglo de inesta-02/motor-dm-04/infra-02).
const LECTURA_SOLAPE_MS = 10 * 60 * 1000;
async function leerAudienciaCliente(db, env, clientId, token, maxComentarios = 300) {
  const mediaMap = new Map();
  const sp = await db.prepare("SELECT ig_media_id FROM social_posts WHERE client_id = ? AND ig_media_id != '' AND status = 'published' ORDER BY id DESC LIMIT 25").bind(clientId).all();
  for (const p of sp.results || []) mediaMap.set(p.ig_media_id, { id: p.ig_media_id, comments_count: -1, ts: "" });
  const rMedia = await sfFetch(`https://graph.instagram.com/v21.0/me/media?fields=id,timestamp,comments_count&limit=25&access_token=${encodeURIComponent(token)}`)
    .then((x) => x.json()).catch(() => null);
  if (!rMedia || rMedia.error) {
    const e = (rMedia && rMedia.error) || {};
    if (String(e.code) === "190") { // credencial muerta: sí apaga la cuenta (hoy CUALQUIER fallo la apagaba — ingesta-06)
      await db.prepare("UPDATE social_accounts SET status = 'caducada', updated_at = datetime('now') WHERE client_id = ? AND platform = 'instagram'").bind(clientId).run();
      return { ok: false, fatal: true, error: String(e.message || "token inválido").slice(0, 200) };
    }
    // 429/613/5xx/red: transitorio — no se toca el estado; el próximo pase reintenta
    return { ok: false, fatal: false, error: String(e.message || "sin respuesta de Meta").slice(0, 200) };
  }
  for (const m of rMedia.data || []) {
    const cur = mediaMap.get(m.id);
    if (cur) { cur.comments_count = m.comments_count || 0; cur.ts = m.timestamp || ""; }
    else mediaMap.set(m.id, { id: m.id, comments_count: m.comments_count || 0, ts: m.timestamp || "" });
  }
  const comentarios = []; let leidos = 0, caducados = 0, señales = 0;
  const limiteTs = new Date(Date.now() - 7 * 86400000).toISOString();
  // Presupuesto de subrequests por pase: 60 fetch como máximo (cada página de comentarios es 1).
  // Sin esto, 50 media × 5 páginas = 250 fetch por cliente; con 3 clientes el pase se corta solo.
  let presupuesto = 60;
  // Arranque «desde ahora» (port de comment_sync.ts:29-34): el primer pase de un cliente NO
  // reencola lo comentado en los últimos 7 días que nadie vio; fija la marca en este instante y
  // empieza a leer en el siguiente. Evita un primer drenaje masivo al activar F2.
  const st = await db.prepare("SELECT ultima_lectura FROM audiencia_cliente WHERE client_id = ?").bind(clientId).first();
  const primerPase = !st;
  let mediaProcesados = 0;
  for (const m of mediaMap.values()) {
    if (m.comments_count === 0) continue;
    if (presupuesto <= 0 || mediaProcesados >= 25) break;
    mediaProcesados++;
    const cur = await db.prepare("SELECT leido_hasta FROM audiencia_cursor WHERE client_id = ? AND ig_media_id = ?").bind(clientId, m.id).first();
    if (primerPase) {
      await db.prepare(
        `INSERT OR IGNORE INTO audiencia_cursor (client_id, ig_media_id, leido_hasta, actualizado) VALUES (?,?,?,datetime('now'))`
      ).bind(clientId, m.id, new Date().toISOString().replace("T", " ").slice(0, 19)).run();
      continue; // este pase solo siembra marcas; el siguiente ya lee
    }
    const desdeMs = cur?.leido_hasta ? new Date(cur.leido_hasta.replace(" ", "T") + "Z").getTime() - LECTURA_SOLAPE_MS : 0;
    let url = `https://graph.instagram.com/v21.0/${m.id}/comments?fields=id,text,timestamp,username,like_count,parent_id&limit=50&access_token=${encodeURIComponent(token)}`;
    // Corrección de revisión (F2): la marca arranca en la marca guardada, NUNCA en desdeMs
    // (marca−10 min). Si arrancase en desdeMs, cada pase regrabaría la marca hacia atrás y el
    // comentario más nuevo se re-contaba siempre: «la 2ª pasada da leidos:0» no se cumplía.
    let maxTs = cur?.leido_hasta ? cur.leido_hasta.replace(" ", "T") + "Z" : "";
    let falloPagina = false;
    for (let pagina = 0; pagina < 5 && url && presupuesto > 0; pagina++) {
      presupuesto--;
      const rc = await sfFetch(url).then((x) => x.json()).catch(() => null);
      if (!rc || rc.error) { falloPagina = true; break; } // fallo de ESTA media: se registra, no tumba el pase (ingesta-11)
      let viejo = false;
      for (const c of rc.data || []) {
        const at = c.timestamp ? Date.parse(c.timestamp) : NaN;
        if (!Number.isFinite(at)) continue;
        if (desdeMs && at < desdeMs) { viejo = true; continue; }
        if (at > (Date.parse(maxTs) || 0)) maxTs = c.timestamp;
        if (at < Date.parse(limiteTs)) { caducados++; continue; } // fuera de la ventana de private reply
        // Señales: se MANTIENE el escritor de audiencia_senales (hoy en worker.js:3998) porque de
        // ellas viven la etapa «audiencia» del pipeline (worker.js:2747) y dos vistas del panel
        // (worker.js:3081 y :3687). Retirar «Qué pide tu audiencia» sería un cambio posterior.
        const sig = await db.prepare(
          "INSERT OR IGNORE INTO audiencia_senales (client_id, fuente, id_externo, media_ref, autor, texto, likes, publicado_ts) VALUES (?,?,?,?,?,?,?,?)"
        ).bind(clientId, "comment", String(c.id), String(m.id), String(c.username || "").slice(0, 120),
               String(c.text || "").slice(0, 2000), Number(c.like_count) || 0, String(c.timestamp || "").slice(0, 40)).run();
        // Solo los comentarios NUEVOS cuentan como leídos (el solape de 10 min relee por si los
        // relojes difieren, pero no debe re-contarlos): así una pasada sin novedades da leidos:0.
        if (sig.meta && sig.meta.changes) { señales++; leidos++; }
        comentarios.push({ id_externo: c.id, media_ref: m.id, autor: c.username || "", texto: c.text || "",
                           likes: c.like_count || 0, comentario_ts: String(c.timestamp).slice(0, 19) });
        if (leidos >= maxComentarios) { url = null; break; }
      }
      if (viejo || leidos >= maxComentarios) { url = null; break; }
      // paging.next es una URL ABSOLUTA https de graph.instagram.com: se pasa tal cual (sfFetch la
      // valida contra OUTBOUND_HOSTS, worker.js:367). Recortarla dejaría una URL relativa y
      // sfFetch lanzaría «Invalid URL» — fewchat la re-prefija en su graph(); nosotros no hace falta.
      url = (rc.paging && rc.paging.next) ? rc.paging.next : null;
    }
    if (maxTs) await db.prepare(
      `INSERT INTO audiencia_cursor (client_id, ig_media_id, leido_hasta, actualizado) VALUES (?,?,?,datetime('now'))
       ON CONFLICT(client_id, ig_media_id) DO UPDATE SET leido_hasta = excluded.leido_hasta, actualizado = datetime('now')`
    ).bind(clientId, m.id, maxTs.replace("T", " ").slice(0, 19)).run();
    if (falloPagina) await aviso(db, clientId, null, `Lectura de comentarios falló en media ${m.id} — se reintentará en el próximo pase`);
    if (leidos >= maxComentarios) break;
  }
  await db.prepare(
    `INSERT INTO audiencia_cliente (client_id, ultima_lectura, ultimo_error) VALUES (?, datetime('now'), '')
     ON CONFLICT(client_id) DO UPDATE SET ultima_lectura = datetime('now'), ultimo_error = ''`
  ).bind(clientId).run();
  return { ok: true, leidos, caducados, señales, comentarios, primerPase };
}

// matching de keywords sobre comentarios NUEVOS (idempotente por comentario+campaña). Lo llaman
// las dos rutas de ingesta. Solo ENCOLA: el envío lo hace drainColaDM (cron n8n /api/hooks/dm-run).
async function procesarCampañas(db, env, clientId, comentarios) {
  if (!Array.isArray(comentarios) || !comentarios.length) return { nuevas: 0, caducados: 0 };
  const { results: camps } = await db.prepare("SELECT * FROM campanas WHERE client_id = ? AND estado = 'activa' ORDER BY id").bind(clientId).all();
  if (!camps || !camps.length) return { nuevas: 0, caducados: 0 };
  const scoped = new Set();
  for (const camp of camps) if (await launchCampaign(db,camp.id)) scoped.add(camp.id);
  const limiteTs = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 19).replace("T", " ");
  let nuevas = 0, caducados = 0;
  for (const com of comentarios) {
    const texto = normKw(com.texto);
    const idExt = String(com.id_externo ?? "").trim();
    if (!texto || !idExt) continue;
    const comTs = String(com.comentario_ts || com.publicado_ts || "").slice(0, 19).replace("T", " ");
    if (comTs && comTs < limiteTs) { caducados++; continue; } // private reply: 7 días — no fabricar dead leads
    for (const camp of camps) {
      const kw = normKw(camp.keyword).trim();
      if (!kw || kw.length < 3) continue; // kw muy corta = falsos positivos («el», «de»)
      const re = new RegExp("(^|[^a-z0-9áéíóúüñ])" + kw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "($|[^a-z0-9áéíóúüñ])");
      if (!re.test(texto)) continue;
      const launch = scoped.has(camp.id) ? await launchResource(db,clientId,camp.id,com.media_ref) : null;
      // Las palabras del lanzamiento solo disparan en sus reels vinculados. Nunca enviar otro recurso.
      if (scoped.has(camp.id) && !launch) continue;
      // un DM por persona y campaña (port comments.ts:163-171): si ya tiene una fila viva, no insistir
      const autor = String(com.autor || "").slice(0, 120);
      if (autor) {
        const dup = await db.prepare(
          "SELECT 1 FROM campana_interacciones WHERE campana_id = ? AND ig_username = ? AND estado IN ('pendiente','encolada','enviada','manual')" +
          (launch ? " AND media_ref=?" : "") + " LIMIT 1"
        ).bind(...(launch ? [camp.id, autor, String(com.media_ref)] : [camp.id, autor])).first();
        if (dup) break;
      }
      const due = followupDue(camp);
      const r = await db.prepare(
        `INSERT OR IGNORE INTO campana_interacciones
         (campana_id, client_id, ig_username, tipo, id_externo, media_ref, texto, comentario_ts, estado, prox_intento, followup_due, followup_estado)
         VALUES (?,?,?,?,?,?,?,?, 'encolada', datetime('now'), ?, ?)`
      ).bind(camp.id, clientId, autor, "comment", idExt.slice(0, 120), String(com.media_ref || "").slice(0, 120),
             String(com.texto || "").slice(0, 2000), comTs, due, due ? "pendiente" : "").run(); // F-up fantasma: sin due → sin 'pendiente' (admin-ui-07)
      if (!(r.meta && r.meta.changes)) break;
      nuevas++;
      await ga4Event(db, env, clientId, "ig_interaction", { campaign: camp.keyword, delivery: String(r.meta.last_row_id) });
      break;
    }
  }
  return { nuevas, caducados }; // los llamadores (worker.js:2396 y :4004) solo lo reenvían en el JSON
}

// Port de drainComments (repo/fewchat-upstream/src/comments.ts:342-378): envía encoladas más viejas
// primero, dentro del presupuesto; expira lo que salió de la ventana de 7 días; si Meta pide freno,
// pone un hold por cliente y para el pase (el resto conserva su intento).
async function drainColaDM(db, env, clientId) {
  // Interruptor de arranque: si app_config.dm_enabled no es '1', no se envía nada. Se pone a '1'
  // a mano DESPUÉS de la limpieza de backlog de C1.3 (el primer drenaje no puede disparar cientos
  // de private replies a comentarios antiguos).
  const on = await db.prepare("SELECT value FROM app_config WHERE key = 'dm_enabled'").first();
  if (!on || on.value !== "1") return { enviadas: 0, apagado: true };
  await db.prepare(
    `UPDATE campana_interacciones SET estado = 'caducada', dm_error = 'fuera de la ventana de 7 días'
     WHERE client_id = ? AND estado = 'encolada' AND comentario_ts != ''
       AND comentario_ts < datetime('now', '-7 days')`
  ).bind(clientId).run();
  const hold = await db.prepare("SELECT value FROM app_config WHERE key = ?").bind("dmhold_" + clientId).first();
  const hoy = new Date().toISOString().slice(0, 19).replace("T", " ");
  if (hold && hold.value && hold.value > hoy) return { enviadas: 0, holds: true };
  const room = Math.min(30, DM_PRESUPUESTO_HORA - (await dmEnviadasUltimaHora(db, clientId)));
  if (room <= 0) return { enviadas: 0, presupuesto: true };
  // SOLO 'encolada' (reintentable) con intentos<12: 'error' es TERMINAL y no se toca nunca
  // (fewchat comments.ts:206 escribe 'failed' y :360 solo selecciona 'queued').
  const { results: filas } = await db.prepare(
    `SELECT id FROM campana_interacciones
     WHERE client_id = ? AND estado = 'encolada' AND intentos < 12
       AND (prox_intento = '' OR prox_intento <= datetime('now'))
       AND EXISTS (SELECT 1 FROM campanas c WHERE c.id=campana_interacciones.campana_id
                   AND c.estado='activa' AND c.autoenvio=1)
     ORDER BY id LIMIT ?`
  ).bind(clientId, room).all();
  let enviadas = 0;
  for (const row of filas || []) {
    const s = await intentarPrivateReply(db, env, row.id, (await textoAperturaDe(db, row.id)) ? "apertura" : "entrega", "cron");
    if (s.ok) enviadas++;
    else if (/instagram 429|rate limit|code 4\b/i.test(String(s.error))) {
      await configSet(db, "dmhold_" + clientId, new Date(Date.now() + 300000).toISOString().slice(0, 19).replace("T", " "));
      break; // Meta pide freno: el resto espera al próximo pase (port metaHeld de fewchat)
    }
  }
  return { enviadas, procesadas: (filas || []).length };
}

// Follow-up SOLO si el lead respondió DENTRO DE LAS ÚLTIMAS 24 H. Port del principio documentado
// en fewchat (repo/fewchat-upstream/src/comments.ts:176-183): la respuesta privada NO abre la
// ventana; solo el mensaje del lead. `followup_due` puede caer hasta 168 h después
// (worker.js:966-971), así que no basta con «existe respuesta»: hay que exigir que la ÚLTIMA
// entrada del lead sea de hace ≤24 h (un follow-up fuera de ventana lo rechaza Meta). Sale por
// IGSID (enviarDMig de C1.2), no gasta private reply.
async function procesarFollowups(db, env, clientId) {
  const on = await db.prepare("SELECT value FROM app_config WHERE key='dm_enabled'").first();
  if (on?.value !== "1") return 0;
  const { results } = await db.prepare(
    `SELECT i.id, i.igsid, i.campana_id, c.mensajes, c.link_id
     FROM campana_interacciones i JOIN campanas c ON c.id = i.campana_id
     WHERE i.client_id = ? AND c.estado='activa' AND c.autoenvio=1 AND i.followup_estado = 'pendiente' AND i.followup_due != ''
       AND i.followup_due <= datetime('now') AND i.igsid != ''
       AND (NULLIF(i.apertura_respondida,'') IS NOT NULL
            OR EXISTS (SELECT 1 FROM dm_mensajes m WHERE m.interaccion_id = i.id AND m.direccion = 'in'))
       AND COALESCE(
             (SELECT MAX(m.created_at) FROM dm_mensajes m WHERE m.interaccion_id = i.id AND m.direccion = 'in'),
             i.apertura_respondida
           ) > datetime('now', '-24 hours')
     LIMIT 20`
  ).bind(clientId).all();
  let enviados = 0;
  for (const i of results || []) {
    const paso = (JSON.parse(i.mensajes || "[]") || []).find((x) => x.paso === "followup" && Number(x.retraso_h) > 0);
    if (!paso || !paso.texto) { await db.prepare("UPDATE campana_interacciones SET followup_estado = 'sin_texto' WHERE id = ?").bind(i.id).run(); continue; }
    const l = i.link_id ? await db.prepare("SELECT slug FROM links WHERE id = ?").bind(i.link_id).first() : null;
    const texto = l ? paso.texto.split("{link}").join(env.PUBLIC_BASE + "/l/" + l.slug).slice(0, 900) : paso.texto.slice(0, 900);
    const sa = await db.prepare("SELECT token_enc, ig_user_id FROM social_accounts WHERE client_id = ? AND platform = 'instagram' AND status = 'activa'").bind(clientId).first();
    if (!sa) break;
    const token = await decryptToken(env, sa.token_enc);
    const r = await enviarDMig(env, token, sa.ig_user_id, i.igsid, texto);
    await db.prepare("UPDATE campana_interacciones SET followup_estado = ?, dm_error = ? WHERE id = ?")
      .bind(r.ok ? "hecho" : "error", r.ok ? "" : String(r.error).slice(0, 200), i.id).run();
    if (r.ok) enviados++;
  }
  return enviados;
}

// ¿La interacción tiene caja de apertura AÚN SIN ENVIAR? Solo las filas recién encoladas llegan
// aquí con apertura_enviada=0: tras enviar la apertura, C1.4 las deja en 'pendiente' (fuera de la
// cola), así que este cron nunca reencola la entrega por su cuenta — la entrega sale cuando la
// persona responde (botón «Respondió» + «Enviar recurso», o auto-entrega de F5/F6).
async function textoAperturaDe(db, interaccionId) {
  const i = await db.prepare(
    `SELECT i.apertura_enviada, c.mensajes FROM campana_interacciones i JOIN campanas c ON c.id = i.campana_id WHERE i.id = ?`
  ).bind(interaccionId).first();
  return Boolean(i && !i.apertura_enviada && textoApertura(i));
}

// firma HMAC del link de descarga de un magnet: /api/m/file/{slug}?exp=&sig= (24h, sin estado extra)
async function hmacHex(env, msg) {
  const key = await crypto.subtle.importKey("raw", enc.encode(env.SOCIAL_KEY || "contentfuel-local"), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(msg));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
// Firma HMAC con un secreto EXPLÍCITO (webhook de Meta, F3). hmacHex(env, msg) firma siempre con
// env.SOCIAL_KEY: llamarlo con un string como primer argumento haría env.SOCIAL_KEY === undefined y
// la clave caería al literal público «contentfuel-local» (todo evento real daría 401). Por eso el
// webhook usa este helper y no hmacHex.
async function hmacHexCon(secret, msg) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(msg));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
// base64url → bytes (signed_request de Meta: "<sig>.<payload>").
const b64urlBytes = (s) => Uint8Array.from(atob(String(s).replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
// Puerto literal de repo/fewchat-upstream/src/meta.ts:263-275: valida el HMAC del payload y devuelve
// {user_id} o null (no base64 / no JSON → null, nunca lanza). Firma con hmacHexCon, no con hmacHex.
async function parseSignedRequest(secret, sr) {
  const [sig, payload] = String(sr || "").split(".");
  if (!secret || !sig || !payload) return null;
  try {
    const expected = await hmacHexCon(secret, payload);
    const got = [...b64urlBytes(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
    if (got !== expected) return null;
    const data = JSON.parse(new TextDecoder().decode(b64urlBytes(payload)));
    return data.user_id ? { user_id: String(data.user_id) } : null;
  } catch (_) {
    return null;
  }
}
async function magnetFileUrl(env, slug) {
  const exp = Math.floor(Date.now() / 1000) + 24 * 3600;
  const sig = await hmacHex(env, slug + ":" + exp);
  return `${env.PUBLIC_BASE}/api/m/file/${slug}?exp=${exp}&sig=${sig}`;
}
const MAG_CT = {
  ".pdf": "application/pdf", ".doc": "application/msword", ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".xls": "application/vnd.ms-excel", ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ".csv": "text/csv", ".ppt": "application/vnd.ms-powerpoint", ".pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".gif": "image/gif", ".svg": "image/svg+xml",
  ".heic": "image/heic", ".heif": "image/heif", ".tif": "image/tiff", ".tiff": "image/tiff", ".bmp": "image/bmp", ".avif": "image/avif",
  ".mp4": "video/mp4", ".m4v": "video/mp4", ".mov": "video/quicktime", ".webm": "video/webm", ".mkv": "video/x-matroska", ".avi": "video/x-msvideo",
  ".mp3": "audio/mpeg", ".m4a": "audio/mp4", ".wav": "audio/wav", ".ogg": "audio/ogg", ".aac": "audio/aac", ".flac": "audio/flac",
  ".zip": "application/zip", ".txt": "text/plain; charset=utf-8", ".md": "text/markdown; charset=utf-8",
  ".key": "application/x-iwork-keynote", ".pages": "application/x-iwork-pages", ".numbers": "application/x-iwork-numbers", ".odt": "application/vnd.oasis.opendocument.text",
};
// tipo visible del magnet (chip de la tabla + landing): lo desconocido es 'file' genérico — TODO vale
const MAG_TIPO = { pdf: "pdf", doc: "doc", docx: "doc", odt: "doc", rtf: "doc", txt: "doc", md: "doc", ppt: "doc", pptx: "doc", key: "doc", pages: "doc",
  xls: "xls", xlsx: "xls", csv: "xls", numbers: "xls", png: "img", jpg: "img", jpeg: "img", webp: "img", gif: "img", svg: "img",
  heic: "img", heif: "img", tif: "img", tiff: "img", bmp: "img", avif: "img",
  mp4: "video", m4v: "video", mov: "video", webm: "video", mkv: "video", avi: "video",
  mp3: "audio", m4a: "audio", wav: "audio", ogg: "audio", aac: "audio", flac: "audio" };

// GA4 Measurement Protocol (server-side, 2026-11-05): eventos del funnel que el navegador NO ve —
// ig_interaction (comentario que matcheó una kw) y dm_sent (private reply auto o entrega manual).
// Necesita track_ga4_id (Measurement ID G-XXX) + track_ga4_secret (API secret del flujo en Analytics).
// Silencioso si falta config o falla la llamada: el tracking JAMÁS rompe el funnel. Lo que sí ve el
// navegador (pageview de /m/, magnet_download) lo manda la propia landing con gtag.
function uuidDe(hex) { const h = String(hex || "").padEnd(32, "0").slice(0, 32); return [h.slice(0, 8), h.slice(8, 12), h.slice(12, 16), h.slice(16, 20), h.slice(20, 32)].join("-"); }
async function ga4Event(db, env, clientId, nombre, params) {
  try {
    const t = await configGetAll(db, "track_");
    if (!t.track_ga4_id || !t.track_ga4_secret) return;
    const cid = uuidDe((await sha256hex("ga4-client-" + clientId)).slice(0, 32)); // usuario estable por cliente en GA4
    const limpio = {};
    for (const [k, v] of Object.entries(params || {})) if (v !== undefined && v !== null && v !== "") limpio[k] = String(v).slice(0, 90);
    await sfFetch("https://www.google-analytics.com/mp/collect?measurement_id=" + encodeURIComponent(t.track_ga4_id) + "&api_secret=" + encodeURIComponent(t.track_ga4_secret), {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ client_id: cid, events: [{ name: nombre, params: { engagement_time_msec: 1, ...limpio } }] }),
    }).catch(() => {});
  } catch (_) { /* nunca rompe el funnel */ }
}

// ═══════════ Agente de setting (2026-11-18): copiloto sobre el árbol de Ana ═══════════
// El árbol vive como JSON en setting_flujos.arbol (editable desde el admin). El LLM NO
// decide la estructura: elige la siguiente rama entre las permitidas del nodo actual y
// redacta el mensaje. v1 = copiloto: nada sale a Meta; Ana copia el texto y lo manda.
// Fase 2 (modo 'auto') necesitará webhook de mensajes + App Review; el modelo ya lo soporta.
const SETTING_INICIO = "saludo";
// SEED de la tabla de precios (D2: catálogo de Stripe). La fuente en caliente es
// app_config.setting_precios (editable en el panel); esto solo vale mientras esa clave esté vacía.
const SETTING_PRECIOS = "999 €/mes en el trimestral especial (2.997 € cada 3 meses); trimestral estándar 3.330 € (1.110 €/mes); semestral 5.661 € (cada 6 meses); anual 10.656 € (cada 12 meses); YouTube Extra 2.670 € (8 vídeos), 1.470 € (4 vídeos) y 150 € (vídeo suelto); mantenimiento de atribución 243 € (especial), 270 € (estándar) y 790 € (setup CRM)";
const SETTING_DERIVAR = "derivar";

function settingArbolDe(flujo) {
  try { const a = JSON.parse(flujo && flujo.arbol || "{}"); return Array.isArray(a.nodos) ? a : { nodos: [] }; } catch (_) { return { nodos: [] }; }
}
function settingNodoDe(arbol, id) {
  return (arbol.nodos || []).find((n) => n && n.id === id) || null;
}
function settingRamasDe(nodo) {
  return Array.isArray(nodo && nodo.ramas) ? nodo.ramas.filter((r) => r && r.cuando && r.siguiente) : [];
}
// árbol legible para el prompt: id (tipo) · objetivo · guía · ramas
function settingArbolTexto(flujo) {
  const arbol = settingArbolDe(flujo);
  return arbol.nodos.map((n) => {
    const ramas = settingRamasDe(n).map((r) => r.cuando + "→" + r.siguiente).join("; ");
    return "- " + n.id + (n.tipo ? " (" + n.tipo + ")" : "") + ": " + (n.objetivo || "") +
      (n.guia ? " || guía: " + n.guia : "") + (ramas ? " || ramas: " + ramas : "");
  }).join("\n");
}
// La tabla de precios es la ÚNICA fuente (app_config.setting_precios; D2). Extrae TODAS las cifras
// (€ y «euros», con miles europeos) y exige que cada número esté en la tabla. Fuera de tabla → bloqueo.
function settingPrecioOk(txt, preciosStr) {
  const s = String(txt || "").toLowerCase();
  if (!/€|euros?/.test(s)) return true;               // solo actúa si la respuesta habla de dinero
  const permitidas = new Set(String(preciosStr || "").match(/\d[\d.,]*/g)?.map(normalizaCifra) || []);
  if (!permitidas.size) return false;                  // sin tabla configurada: nada de cifras
  const cifras = s.match(/\d[\d.,]*/g) || [];
  return cifras.every((c) => permitidas.has(normalizaCifra(c)));
}
const normalizaCifra = (c) => String(c).replace(/\./g, "").replace(",", ".").replace(/ €|€| euros?/g, "").trim();
// llamada al LLM (DeepSeek, JSON mode). Devuelve {data} o {error}; nunca lanza.
// El agente de setting usa los defaults; la muestra necesita más tokens y tiempo.
async function settingLLM(env, system, user, opts = {}) {
  if (!env.LLM_API_KEY) return { error: "LLM_API_KEY no configurada en el worker" };
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), Number(opts.timeoutMs) || 20000);
  try {
    const r = await sfFetch("https://api.deepseek.com/chat/completions", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: "Bearer " + env.LLM_API_KEY },
      body: JSON.stringify({
        model: env.LLM_MODEL || "deepseek-chat",
        messages: [{ role: "system", content: system }, { role: "user", content: user }],
        response_format: { type: "json_object" },
        temperature: 0.4,
        max_tokens: Number(opts.maxTokens) || 900,
      }),
      signal: ctrl.signal,
    }).then((x) => x.json().catch(() => null)).catch(() => null);
    const txt = r && r.choices && r.choices[0] && r.choices[0].message && r.choices[0].message.content;
    if (!txt) return { error: (r && r.error && (r.error.message || r.error.type)) || "sin respuesta del modelo" };
    const limpio = String(txt).replace(/^\s*```(json)?/i, "").replace(/```\s*$/, "").trim();
    return { data: JSON.parse(limpio) };
  } catch (e) {
    return { error: String((e && e.message) || e).slice(0, 200) };
  } finally { clearTimeout(timer); }
}
function settingSystem(flujo, vars) {
  const enlace = String((vars && vars.enlace) || "").trim();
  const recurso = String((vars && vars.recurso) || "").trim();
  return [
    "Eres el responsable de setting de content.fuel. Hablas por DM de Instagram con dueños de marcas personales (coaches, consultores, servicios profesionales) que han comentado una palabra clave para recibir un recurso.",
    "",
    "TONO (manda sobre todo): " + (String(flujo.tono || "").trim() || "Cercano, directo, de tú. Frases cortas. Educas, no mandas. Nada de jerga de agencia ni de gurú."),
    "",
    "CONTEXTO DE NEGOCIO: " + (String(flujo.contexto || "").trim() || "content.fuel se encarga de estrategia, guiones, edición y planificación; el cliente solo graba. Oferta: " + SETTING_PRECIOS + "."),
    "",
    "RECURSO QUE HA PEDIDO: " + (recurso || "el recurso de la palabra clave") + ".",
    "ENLACE DEL RECURSO: " + (enlace ? enlace + " — cuando toque entregarlo, escribe esta URL tal cual." : "no disponible en este contexto. Si la guía del nodo menciona un enlace, di que se lo pasas a continuación y NO escribas corchetes ni placeholders."),
    "ENLACE DEL CALENDARIO: " + (String((vars && vars.calendario) || "").trim() ? String(vars.calendario).trim() + " — úsalo cuando toque reservar." : "no disponible: si el nodo pide reservar, di que le pasas el enlace del calendario a continuación, sin corchetes."),
    "",
    "REGLAS DURAS:",
    "1. UN solo mensaje por turno, máximo 350 caracteres, sin listas ni bullets.",
    "2. UNA sola pregunta por mensaje. Nunca dos preguntas seguidas.",
    "3. Precios: SOLO puedes decir los de este contexto: " + SETTING_PRECIOS + ". No inventes cifras, descuentos, plazos ni resultados.",
    "4. No prometas clientes, ingresos ni viralidad. Habla de proceso y de lo que se mide.",
    "5. Si el lead pregunta algo que no sabes, se sale del guion, pide hablar con una persona o se enfada: usa la rama \"derivar\" y dilo con naturalidad.",
    "6. No repitas la pregunta anterior con otras palabras ni vuelvas a preguntar algo que el lead ya respondió; avanza.",
    "7. Español de tú. Sin emojis salvo que el lead los use primero.",
    "8. Trabajas nodo a nodo: solo puedes preguntar lo del nodo actual o lo del destino inmediato de la rama que elijas. Nunca saltes más de un nodo.",
    "",
    "Devuelve SOLO este JSON:",
    "{\"reply\": \"texto exacto del mensaje\", \"nodo\": \"id del nodo\", \"rama\": \"etiqueta o vacío\", \"datos\": {\"campo\": \"valor\"}, \"confianza\": 0.0}",
    "· nodo: OBLIGATORIO. Es el nodo del que trata la PREGUNTA que estás haciendo en reply. Si tu reply ya pregunta lo del nodo destino, pon el destino; si sigues preguntando lo del nodo actual, repite el actual.",
    "· rama: si el último mensaje del lead responde a la pregunta del nodo actual, copia EXACTAMENTE una de las etiquetas de RAMAS PERMITIDAS; si no, deja \"\".",
    "· datos: solo lo que el lead haya dicho de verdad, sin inventar. Claves útiles: nombre, publica, dificultad, objetivo, servicio, rango_precio, inversion, objecion, reserva.",
    "· confianza: 0-1, qué seguro estás de la rama elegida. Si es baja, el sistema derivará a una persona.",
  ].join("\n");
}
function settingUserPrompt(arbol, nodo, ramas, historial, entrada, datos) {
  const hist = (historial || []).slice(-20).map((m) => (m.direccion === "in" ? "LEAD: " : "AGENTE: ") + String(m.texto || "").slice(0, 600)).join("\n");
  const destinos = ramas.length
    ? ramas.map((r) => {
        const n = settingNodoDe(arbol, r.siguiente);
        return "- " + r.cuando + " → " + r.siguiente + (n ? " · objetivo: " + (n.objetivo || "") + " · pregunta: " + (n.guia || "") : "");
      }).join("\n")
    : "(nodo final: no hay destino)";
  return [
    "NODO ACTUAL: " + nodo.id + " — " + (nodo.objetivo || ""),
    "PREGUNTA QUE TOCA HACER AHORA: " + (nodo.guia || "(sin guía)"),
    "",
    "RAMAS PERMITIDAS Y DESTINOS:",
    destinos,
    "",
    "Datos ya recogidos: " + JSON.stringify(datos || {}),
    "",
    "CONVERSACIÓN HASTA AHORA:",
    hist || "(vacía)",
    "",
    "ÚLTIMO MENSAJE DEL LEAD: " + String(entrada || "").slice(0, 1200),
    "",
    "Decide en este orden:",
    "1) ¿El último mensaje del lead RESPONDE a la pregunta del nodo actual?",
    "   · SÍ → elige la rama (copia su etiqueta) y escribe el reply haciendo la pregunta del NODO DESTINO.",
    "   · NO → rama \"\" y el reply reformula o aclara la pregunta del NODO ACTUAL (sin repetirla igual).",
    "2) No avances más de un nodo por turno. No preguntes nada que no sea del nodo actual o del destino inmediato.",
  ].join("\n");
}
// variables del flujo: link real del magnet (campaña → links) y nombre del recurso.
// En el simulador se muestran igual que saldrían; en una conversación real el link
// lleva ?d={interaccion} para que la descarga quede atada al DM exacto.
async function settingVarsDe(db, env, flujo, interaccionId) {
  const vars = {};
  const cfg = await configGetAll(db, "setting_");
  if (cfg.setting_calendario) vars.calendario = String(cfg.setting_calendario).trim();
  if (!flujo || !flujo.campana_id) return vars;
  const launch = interaccionId && await launchCampaign(db,flujo.campana_id)
    ? await launchInteraction(db,interaccionId) : null;
  const cp = launch || await db.prepare("SELECT link_id, magnet_id FROM campanas WHERE id = ?").bind(flujo.campana_id).first();
  if (cp && cp.link_id) {
    const l = await db.prepare("SELECT slug FROM links WHERE id = ?").bind(cp.link_id).first();
    if (l) vars.enlace = env.PUBLIC_BASE + "/l/" + l.slug + (interaccionId ? "?d=" + interaccionId : "");
  }
  if (cp && cp.magnet_id) {
    const m = await db.prepare("SELECT nombre FROM magnets WHERE id = ?").bind(cp.magnet_id).first();
    if (m) vars.recurso = m.nombre;
  }
  return vars;
}
// genera la respuesta del agente: {reply, nodo, datos, confianza, fallback?, error?}
async function settingReply(env, flujo, nodoId, historial, entrada, datos, vars, preciosStr) {
  const arbol = settingArbolDe(flujo);
  if (!arbol.nodos.length) return { error: "El flujo no tiene árbol" };
  const nodo = settingNodoDe(arbol, nodoId) || settingNodoDe(arbol, SETTING_INICIO) || arbol.nodos[0];
  const ramas = settingRamasDe(nodo);
  const r = await settingLLM(env, settingSystem(flujo, vars), settingUserPrompt(arbol, nodo, ramas, historial, entrada, datos));
  if (r.error) return { error: r.error };
  const d = r.data || {};
  let reply = String(d.reply || "").trim().slice(0, 900);
  // el enlace real se inyecta; los placeholders restantes (p. ej. el del calendario, que aún
  // no tiene URL configurada) se limpian para no enviar corchetes.
  const enlace = String((vars && vars.enlace) || "").trim();
  const calendario = String((vars && vars.calendario) || "").trim();
  if (reply.indexOf("[ENLACE") !== -1) {
    reply = reply.replace(/\[ENLACE CALENDARIO\]/gi, calendario || "el enlace del calendario");
    reply = reply.replace(/\[ENLACE\]/gi, enlace || "el enlace");
    reply = reply.replace(/\s*\[ENLACE[^\]]*\]\s*/gi, " ");
    reply = reply.replace(/\s{2,}/g, " ").replace(/\s+([.,!?])/g, "$1").trim();
  }
  // avance: solo al destino de una rama del nodo actual (o derivar). Si el modelo propone un
  // nodo que no es destino válido, se conserva el nodo actual y se marca fallback (setting-07).
  const norm = (x) => String(x || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
  const ramaLbl = norm(d.rama);
  const destinosValidos = new Set(ramas.map((r) => r.siguiente));
  let siguiente = nodo.id;
  let saltoInvalido = false;
  if (ramaLbl) {
    const exacta = ramas.find((x) => norm(x.cuando) === ramaLbl);
    const parcial = exacta || ramas.find((x) => norm(x.cuando).indexOf(ramaLbl) !== -1 || ramaLbl.indexOf(norm(x.cuando)) !== -1);
    if (parcial) siguiente = parcial.siguiente;
  }
  if (siguiente === nodo.id && d.nodo) {
    const n2 = String(d.nodo).trim();
    if (n2 === SETTING_DERIVAR || destinosValidos.has(n2)) siguiente = n2;
    else if (n2 !== nodo.id) saltoInvalido = true; // nodo inventado o salto de más: se queda y se marca
  }
  const confianza = Math.max(0, Math.min(1, Number(d.confianza) || 0));
  const nuevos = (d.datos && typeof d.datos === "object") ? d.datos : {};
  const datosOut = { ...(datos || {}) };
  Object.keys(nuevos).slice(0, 12).forEach((k) => { datosOut[String(k).slice(0, 40)] = String(nuevos[k] ?? "").slice(0, 300); });
  // guardarraíles: si el texto es inválido (vacío o precio inventado) se usa la guía del nodo;
  // si no hay guía, se deriva a una persona. La baja confianza NO corta la conversación: se
  // mantiene la respuesta y se marca fallback para que Ana la revise en el copiloto.
  const invalido = !reply || !settingPrecioOk(reply, preciosStr || SETTING_PRECIOS);
  const dudoso = confianza < 0.55 || saltoInvalido;
  if (invalido || dudoso) {
    // el fallback inyecta el enlace real si el flujo lo tiene (setting-11): no se borra el [ENLACE]
    const guia = String(nodo.guia || "").replace(/[«»]/g, "")
      .replace(/\[ENLACE CALENDARIO\]/gi, calendario || "el enlace del calendario")
      .replace(/\[ENLACE\]/gi, enlace || "el enlace")
      .replace(/\s*\[ENLACE[^\]]*\]\s*/gi, " ").trim();
    if (invalido && !guia && siguiente !== SETTING_DERIVAR) {
      return { reply: "Esto lo ve mejor una persona del equipo. ¿Te escribe Ana y lo habláis?", nodo: SETTING_DERIVAR, datos: datosOut, confianza, fallback: true };
    }
    return { reply: invalido ? guia : reply, nodo: siguiente, datos: datosOut, confianza, fallback: true };
  }
  return { reply, nodo: siguiente, datos: datosOut, confianza };
}

// intención corta por nodo (2-4 palabras): es lo que se pinta en las flechas del árbol.
// Fuente de verdad para el backfill de flujos creados antes de existir este campo.
const SETTING_INTENCIONES = {
  saludo: "abrir conversación", entrega: "entregar guía", cierre_suave: "cerrar sin presión",
  publica: "ver si publica", resultados: "¿da resultados?", freno: "qué le frena",
  como_clientes: "cómo capta hoy", captar_ig: "abrir Instagram", nutrir: "nutrir",
  dificultad: "descubrir dolor", visitas_sin_ventas: "¿escriben o compran?",
  dificultad_tiempo: "¿carga producción?", dificultad_estrategia: "¿tiene cliente ideal?",
  dificultad_constancia: "¿quiere delegar?", objetivo: "objetivo a 3 meses",
  ahora_o_luego: "medir urgencia", seguir_guia: "cierre suave", servicio: "validar servicio",
  recursos: "derivar a recursos", inversion: "¿invierte en delegar?", valor_sin_llamada: "valor sin llamada",
  propuesta: "proponer llamada", objecion: "resolver objeción", calendario: "conseguir reserva",
  reservo: "confirmar y pasar al closer", no_reservo: "recuperar reserva",
  sin_respuesta: "cerrar respetuoso", derivar: "derivar a Ana",
};
function settingIntencion(n) {
  const id = String((n && n.id) || "");
  const propia = String((n && n.intencion) || "").trim();
  if (propia) return propia.slice(0, 60);
  const mapa = SETTING_INTENCIONES[id];
  if (mapa) return mapa;
  const obj = String((n && n.objetivo) || "").trim();
  return obj ? obj.slice(0, 26) : "";
}
// Árbol v1 — transcripción literal del roadmap de Ana (Content_Fuel_Setting_Miro.svg).
// Cada nodo: id, objetivo, guia (texto de Ana), ramas [{cuando, siguiente}], tipo.
function settingSeedArbol() {
  const n = (id, objetivo, guia, ramas, tipo) => ({ id, intencion: SETTING_INTENCIONES[id] || "", objetivo, guia, ramas: ramas || [], tipo: tipo || "pregunta" });
  return { nodos: [
    n("saludo", "Entregar la guía y abrir la conversación", "«¡Hola! ¿Quieres la guía para atraer clientes con tu contenido?»", [{ cuando: "sí", siguiente: "entrega" }, { cuando: "no", siguiente: "cierre_suave" }]),
    n("entrega", "Entregar el enlace y preguntar si usa Instagram para conseguir clientes", "«¡Aquí la tienes! [ENLACE] ¿Utilizas Instagram para conseguir clientes?»", [{ cuando: "sí", siguiente: "publica" }, { cuando: "no", siguiente: "cierre_suave" }]),
    n("cierre_suave", "Cerrar sin presión", "«¡Sin problema!»", [], "fin"),
    n("publica", "Saber si publica contenido", "«¿Publicas contenido?»", [{ cuando: "sí", siguiente: "resultados" }, { cuando: "a veces", siguiente: "freno" }, { cuando: "no", siguiente: "como_clientes" }]),
    n("resultados", "Distinguir si el contenido le trae clientes o no da resultados", "«¿Te llegan clientes o no está dando los resultados esperados?»", [{ cuando: "sí", siguiente: "dificultad" }, { cuando: "no", siguiente: "como_clientes" }]),
    n("freno", "Entender qué le frena para publicar con constancia", "«¿Qué te frena para publicar con constancia?»", [{ cuando: "tiempo", siguiente: "dificultad_tiempo" }, { cuando: "estrategia", siguiente: "dificultad_estrategia" }, { cuando: "constancia", siguiente: "dificultad_constancia" }, { cuando: "otro", siguiente: "dificultad" }]),
    n("como_clientes", "Saber cómo consigue clientes hoy", "«¿Cómo consigues clientes actualmente?»", [{ cuando: "recomendaciones", siguiente: "captar_ig" }, { cuando: "anuncios", siguiente: "captar_ig" }, { cuando: "prospeccion", siguiente: "captar_ig" }, { cuando: "sin negocio", siguiente: "nutrir" }]),
    n("captar_ig", "Abrir la puerta a captar desde Instagram", "«¿Quieres captar oportunidades también desde Instagram?»", [{ cuando: "sí", siguiente: "dificultad" }, { cuando: "no", siguiente: "cierre_suave" }]),
    n("nutrir", "Sin negocio validado: entregar guía y nutrir", "«Sigue con la guía, es el mejor punto de partida. Cuando tengas algo que vender, lo vemos.»", [], "fin"),
    n("dificultad", "Clasificar la dificultad principal", "«¿Qué es lo que más te está costando ahora?»", [{ cuando: "visitas sin ventas", siguiente: "visitas_sin_ventas" }, { cuando: "falta tiempo", siguiente: "dificultad_tiempo" }, { cuando: "sin estrategia", siguiente: "dificultad_estrategia" }, { cuando: "poca constancia", siguiente: "dificultad_constancia" }, { cuando: "sin negocio", siguiente: "nutrir" }]),
    n("visitas_sin_ventas", "Concretar si no le escriben o no le compran", "«¿No te escriben o no compran?»", [{ cuando: "no me escriben", siguiente: "objetivo" }, { cuando: "no compran", siguiente: "objetivo" }]),
    n("dificultad_tiempo", "Ver si carga con toda la producción", "«¿Haces tú guiones, edición y publicación?»", [{ cuando: "sí", siguiente: "objetivo" }, { cuando: "no", siguiente: "objetivo" }]),
    n("dificultad_estrategia", "Ver si tiene definido su cliente ideal", "«¿Tienes definido tu cliente ideal?»", [{ cuando: "sí", siguiente: "objetivo" }, { cuando: "no", siguiente: "objetivo" }]),
    n("dificultad_constancia", "Ver si quiere publicar sin gestionar la producción", "«¿Quieres publicar sin gestionar toda la producción?»", [{ cuando: "sí", siguiente: "objetivo" }, { cuando: "no", siguiente: "objetivo" }]),
    n("objetivo", "Concretar el objetivo a 3 meses", "«¿Qué te gustaría conseguir en los próximos 3 meses?»", [{ cuando: "más clientes", siguiente: "ahora_o_luego" }, { cuando: "más llamadas", siguiente: "ahora_o_luego" }, { cuando: "ahorrar tiempo", siguiente: "ahora_o_luego" }, { cuando: "otro", siguiente: "ahora_o_luego" }]),
    n("ahora_o_luego", "Separar urgencia real de curiosidad", "«¿Quieres trabajarlo ahora o más adelante?»", [{ cuando: "ahora", siguiente: "servicio" }, { cuando: "uno a tres meses", siguiente: "servicio" }, { cuando: "más adelante", siguiente: "seguir_guia" }]),
    n("seguir_guia", "Cierre respetuoso con la guía como excusa", "«Empieza por la guía y lo retomamos cuando sea prioritario.»", [], "fin"),
    n("servicio", "Conocer servicio y rango de precio para validar encaje", "«¿Qué servicio vendes y en qué rango de precio?»", [{ cuando: "encaje", siguiente: "inversion" }, { cuando: "no encaja", siguiente: "recursos" }]),
    n("recursos", "Recomendar recursos y no forzar llamada", "«Te paso recursos que te sirven igual. Cuando encaje, aquí estamos.»", [], "fin"),
    n("inversion", "Comprobar si contempla invertir en delegar", "«¿Contemplas invertir en delegar contenido si la solución encaja?»", [{ cuando: "sí", siguiente: "propuesta" }, { cuando: "no", siguiente: "valor_sin_llamada" }]),
    n("valor_sin_llamada", "Aportar valor ahora, no agendar", "«Sin problema. Quédate con la guía y te voy mandando lo que te sirva.»", [], "fin"),
    n("propuesta", "Proponer la llamada explicando qué hacemos", "«Nos encargamos de estrategia, guiones, edición y planificación; tú grabas. ¿Vemos si encaja en una llamada?»", [{ cuando: "sí", siguiente: "objecion" }, { cuando: "no", siguiente: "cierre_suave" }]),
    n("objecion", "Resolver la objeción antes de mandar el calendario", "«¿Qué es lo que te genera más dudas?»", [{ cuando: "precio", siguiente: "calendario" }, { cuando: "más info", siguiente: "calendario" }, { cuando: "sin tiempo", siguiente: "calendario" }, { cuando: "no interesa", siguiente: "cierre_suave" }]),
    n("calendario", "Conseguir la reserva", "«¡Genial! Reserva aquí: [ENLACE CALENDARIO]»", [{ cuando: "reserva", siguiente: "reservo" }, { cuando: "no reserva", siguiente: "no_reservo" }, { cuando: "sin respuesta", siguiente: "sin_respuesta" }]),
    n("reservo", "Confirmar y preparar el contexto para el closer", "«Reservado. Te llega la invitación. Llego con tu caso mirado.»", [], "fin"),
    n("no_reservo", "Recuperar la reserva sin presionar", "«¿Pudiste ver el calendario o necesitas otro horario?»", [{ cuando: "otro horario", siguiente: "calendario" }, { cuando: "no", siguiente: "sin_respuesta" }]),
    n("sin_respuesta", "Seguimiento limitado y cierre respetuoso", "«Te dejo tranquilo. Si lo retomas, escríbeme y lo vemos.»", [], "fin"),
    n("derivar", "Derivar a una persona del equipo (Ana)", "«Esto lo ve mejor Ana del equipo. ¿Te escribe?»", [], "fin"),
  ] };
}

// T3.1/T3.2 — normaliza la propuesta de referentes: { fiables:[{handle,nombre,razon?}] (1-3), mapa:[{handle,nombre}] (0-5) }
// El handle se normaliza con @ inicial. Devuelve { ok: data } o { error } (→ 400 en los endpoints).
// limpiarHandle: quita el sufijo [SIN VERIFICAR] (candidatos del investigador en modo sin búsqueda) —
// el sufijo es una marca de revisión, no parte del handle: se limpia al aprobar y antes de construir URLs.
function limpiarHandle(x) {
  return String(x ?? "").replace(/\s*\[SIN VERIFICAR\]\s*$/i, "").trim();
}
// 2026-10-07 (forense de cliente): parsea la ficha `canales` (texto libre, p. ej.
// "@cartri.internacional · youtube.com/@cartri") a filas de recolección del contenido PROPIO.
// Devuelve [{plataforma, handle, url}] — máximo una entrada por plataforma.
function parseCanales(txt) {
  const s = String(txt || "");
  const out = [];
  const yt = s.match(/youtube\.com\/@?([A-Za-z0-9._-]{2,60})/i);
  if (yt) {
    const h = "@" + yt[1].replace(/^@/, "");
    out.push({ plataforma: "youtube", handle: h, url: "https://www.youtube.com/" + h });
  }
  // los tramos de YouTube fuera antes de buscar el handle IG (evita capturar su @canal)
  const sinYt = s.replace(/https?:\/\/(www\.)?youtube\.com\/\S*/gi, " ").replace(/youtube\.com\/\S*/gi, " ");
  const ig = sinYt.match(/instagram\.com\/([A-Za-z0-9._]{2,30})/i) || sinYt.match(/@([A-Za-z0-9._]{2,30})/);
  if (ig) {
    const h = "@" + ig[1].replace(/^@/, "").replace(/\/.*$/, "");
    out.push({ plataforma: "instagram", handle: h, url: "https://www.instagram.com/" + h.replace(/^@/, "") + "/" });
  }
  return out;
}
function normReferentes(b) {
  const clean = (x, max) => String(x ?? "").trim().slice(0, max);
  const handle = (x) => {
    let h = String(x ?? "").trim();
    if (!h) return null;
    if (h[0] !== "@") h = "@" + h;
    return h.length <= 61 ? h : null;
  };
  const persona = (x, conRazon) => {
    if (!x || typeof x !== "object") return null;
    const h = handle(x.handle), nombre = clean(x.nombre, 120);
    if (!h || !nombre) return null;
    return conRazon ? { handle: h, nombre, razon: clean(x.razon, 1000) } : { handle: h, nombre };
  };
  const fiables = Array.isArray(b.fiables) ? b.fiables.map((x) => persona(x, true)) : null;
  if (!fiables || !fiables.length || fiables.length > 3 || fiables.some((x) => !x)) return { error: "fiables: entre 1 y 3 entradas, cada una con handle y nombre" };
  const mapa = Array.isArray(b.mapa) ? b.mapa.map((x) => persona(x, false)) : [];
  if (mapa.length > 5 || mapa.some((x) => !x)) return { error: "mapa: entre 0 y 5 entradas, cada una con handle y nombre" };
  const webs = Array.isArray(b.webs) ? b.webs.map((x) => {
    if (!x || typeof x !== "object") return null;
    const url = String(x.url ?? "").trim().slice(0, 300);
    if (!/^https?:\/\//.test(url)) return null;
    return { url, nombre: clean(x.nombre, 120) };
  }) : [];
  if (webs.length > 6 || webs.some((x) => !x)) return { error: "webs: hasta 6 entradas con url válida (https://)" };
  return { ok: { fiables, mapa, webs } };
}

// P1 — valida el payload de estrategia {medios:[strings ≤12], funnel ≤20000}. Compartido por
// PATCH /api/admin/client/:id/estrategia y el hook /api/hooks/pipeline-result (stage='estrategia').
// Devuelve {ok:{mediosJson, funnel}} (null = campo no enviado) o {error}.
function normEstrategia(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) return { error: "payload inválido (objeto {medios, funnel})" };
  let mediosJson = null, funnel = null;
  if (data.medios !== undefined) {
    if (!Array.isArray(data.medios) || data.medios.length > 12 || data.medios.some((m) => typeof m !== "string")) {
      return { error: "medios: array de strings, máximo 12" };
    }
    mediosJson = JSON.stringify(data.medios.map((m) => m.slice(0, 500)));
  }
  if (data.funnel !== undefined) {
    if (typeof data.funnel !== "string") return { error: "funnel: texto" };
    funnel = data.funnel.slice(0, 20000);
  }
  if (mediosJson === null && funnel === null) return { error: "medios o funnel obligatorio" };
  return { ok: { mediosJson, funnel } };
}

// P1 — valida el payload de pago {plan, status, promo} (compartido por PATCH
// /api/admin/client/:id/pago y /api/admin/lead/:id/pago). plan ∈ (3m,6m,12m,monthly,none —
// 'none' se guarda como '' = sin plan) y status ∈ (pendiente, pagado, '').
// Devuelve {ok:{sets,vals}} para el UPDATE o {error}.
function normPago(b) {
  const PLANES = ["3m", "6m", "12m", "monthly", "none"];
  const ESTADOS = ["pendiente", "pagado", ""];
  const sets = [], vals = [];
  if ("plan" in b) {
    if (!PLANES.includes(b.plan)) return { error: "plan no válido (3m, 6m, 12m, monthly, none)" };
    sets.push("pago_plan = ?"); vals.push(b.plan === "none" ? "" : b.plan);
  }
  if ("status" in b) {
    if (!ESTADOS.includes(b.status)) return { error: "status no válido (pendiente, pagado, '')" };
    sets.push("pago_status = ?"); vals.push(b.status);
  }
  if ("promo" in b) { sets.push("pago_promo = ?"); vals.push(String(b.promo ?? "").trim().slice(0, 100)); }
  if (!sets.length) return { error: "Nada que actualizar" };
  return { ok: { sets, vals } };
}

// ---------- pestaña Ponderaciones (2026-10-09, SPEC-PONDERACIONES-ADMIN §F1) ----------
// La etapa `ponderaciones` del runner propone la matriz de nicho, los tops del cliente, la
// demanda de la comunidad y las ofertas. El worker persiste la propuesta (jamás pisa peso_manual
// ni las ofertas fuente='manual'), compone LA fórmula final (única implementación: las dos
// mitades del LLM + la mezcla vigente + los pesos efectivos) y sirve el dato por pipeline-queue
// (el runner lo monta como bloque <PONDERACIONES>) y por los endpoints admin de la ficha.
// Estado de una fila (referente/vídeo) derivado de los estados de sus celdas — no tiene columna
// (una sola implementación, para que runner y UI no lo calculen distinto): ≥2 celdas fuertes →
// fuerte · 1 fuerte + ≥1 medio* → medio_fuerte · ≥2 medio* → medio · resto → flojo.
function estadoFilaPond(cells) {
  const est = (cells || []).map((c) => String((c && c.estado) || ""));
  const fuertes = est.filter((e) => e === "fuerte").length;
  const medios = est.filter((e) => e === "medio" || e === "medio_fuerte").length;
  if (fuertes >= 2) return "fuerte";
  if (fuertes === 1 && medios >= 1) return "medio_fuerte";
  if (medios >= 2) return "medio";
  return "flojo";
}
// peso efectivo de una fila/oferta: el manual manda siempre sobre el propuesto (null = sin dato)
const pesoEfectivo = (r) => {
  if (!r) return null;
  if (r.peso_manual !== null && r.peso_manual !== undefined) return Number(r.peso_manual);
  if (r.peso_propuesto !== null && r.peso_propuesto !== undefined) return Number(r.peso_propuesto);
  return null;
};
// fórmula final de la quincena (texto, ≤4000): mitades CLIENTE/NICHO (texto del LLM) envueltas con
// la mezcla vigente + la ponderación efectiva (manual si la hay, propuesta si no). Es la ÚNICA
// implementación de la fórmula: la usan el POST de la etapa, el PATCH y el confirmar (nada de
// recomponer en Python — el texto persistido siempre sale de aquí).
function componFormulaFinal(fc, fn, mezcla, filas, ofertas) {
  const m = Number.isFinite(Number(mezcla)) ? Math.min(1, Math.max(0, Number(mezcla))) : 0.6;
  const fmt = (x) => String(Math.round(x * 100) / 100);
  const pares = new Map(); // clave → {k (etiqueta), p (peso), manual}
  for (const r of filas || []) {
    if (r.variable === "demanda") continue; // la demanda no lleva ponderación propia en la fórmula
    const p = pesoEfectivo(r);
    if (p === null || !Number.isFinite(p)) continue;
    if (!pares.has(r.fila)) pares.set(r.fila, { k: r.fila, p, manual: r.peso_manual !== null && r.peso_manual !== undefined });
  }
  for (const o of ofertas || []) {
    const p = pesoEfectivo(o);
    if (p === null || !Number.isFinite(p)) continue;
    pares.set("oferta:" + o.id, { k: "oferta «" + String(o.nombre || "") + "»", p, manual: o.peso_manual !== null && o.peso_manual !== undefined });
  }
  const lista = [...pares.values()].sort((a, b) => b.p - a.p).slice(0, 8);
  const linea = "CLIENTE(x" + fmt(m) + "): " + (String(fc || "").trim() || "—") +
                " || NICHO(x" + fmt(1 - m) + "): " + (String(fn || "").trim() || "—");
  const pond = lista.length
    ? "\nPONDERACIÓN (" + (lista.some((x) => x.manual) ? "manual" : "propuesta") + "): " + lista.map((x) => x.k + " " + fmt(x.p)).join(" · ")
    : "";
  return (linea + pond).slice(0, 4000);
}
// normaliza una celda de la matriz (hook/cta: {tipo,verbatim,estado}; tema: {texto,grupo_tema,angulo,estado})
// — acepta también un string suelto (tolerancia con el payload del runner).
function celdaPond(x, tipo) {
  if (x === null || x === undefined) return {};
  if (typeof x === "string") return tipo === "tema" ? { texto: x.slice(0, 200) } : { tipo: x.slice(0, 200) };
  if (typeof x !== "object" || Array.isArray(x)) return {};
  const s = (k, max) => String(x[k] ?? "").slice(0, max);
  const out = { estado: s("estado", 40), refs: s("refs", 300) };
  if (tipo === "tema") { out.texto = s("texto", 200); out.grupo_tema = s("grupo_tema", 200); out.angulo = s("angulo", 200); }
  else { out.tipo = s("tipo", 200); out.verbatim = s("verbatim", 300); }
  if (Number.isFinite(Number(x.peso_propuesto))) out.peso = Number(x.peso_propuesto);
  else if (Number.isFinite(Number(x.peso))) out.peso = Number(x.peso);
  return out;
}
// valida y normaliza el payload del hook stage='ponderaciones' (las 8 claves del contrato) a las
// filas de la tabla `ponderaciones`. Formas aceptadas por fila (nicho/performance):
//   {fila, hook:{tipo,verbatim,estado,peso_propuesto}, tema:{texto,grupo_tema,angulo,estado},
//    cta:{tipo,verbatim,estado}, peso_propuesto?} — o alias planos: hook_tipo/hook_estado,
//   cta_tipo/cta_estado, tema, grupo_tema, angulo. Devuelve {ok:{filas,ofertas,mezcla,fc,fn,huecos}}.
function normPonderaciones(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) return { error: "data (objeto con las 8 claves) obligatorio" };
  const FALTAN = ["matriz_nicho", "performance", "comunidad", "ofertas", "mezcla_propuesta", "formula_cliente", "formula_nicho", "huecos"].filter((k) => !(k in data));
  if (FALTAN.length) return { error: "ponderaciones: faltan claves (" + FALTAN.join(", ") + ")" };
  if (!Array.isArray(data.matriz_nicho) || data.matriz_nicho.length > 8) return { error: "matriz_nicho: array (máx 8 referentes)" };
  if (!Array.isArray(data.performance) || data.performance.length > 12) return { error: "performance: array (máx 12)" };
  if (!Array.isArray(data.comunidad) || data.comunidad.length > 12) return { error: "comunidad: array (máx 12)" };
  if (!Array.isArray(data.ofertas) || data.ofertas.length > 8) return { error: "ofertas: array (máx 8)" };
  if (!Array.isArray(data.huecos) || data.huecos.length > 20) return { error: "huecos: array (máx 20)" };
  if (typeof data.formula_cliente !== "string" || typeof data.formula_nicho !== "string") return { error: "formula_cliente/formula_nicho: texto" };
  const mz = Number(data.mezcla_propuesta);
  if (!Number.isFinite(mz) || mz < 0 || mz > 1) return { error: "mezcla_propuesta: número 0-1" };
  const filas = [];
  const addFila = (x, bloque) => {
    if (!x || typeof x !== "object" || Array.isArray(x)) return;
    const fila = String(x.fila ?? x.handle ?? x.ref ?? "").trim().slice(0, 300);
    if (!fila) return;
    const hook = celdaPond(x.hook ?? x.hook_tipo, "hook");
    const tema = celdaPond(x.tema, "tema");
    const cta = celdaPond(x.cta ?? x.cta_tipo, "cta");
    if (!hook.estado && x.hook_estado) hook.estado = String(x.hook_estado).slice(0, 40);
    if (!cta.estado && x.cta_estado) cta.estado = String(x.cta_estado).slice(0, 40);
    if (!tema.grupo_tema && x.grupo_tema) tema.grupo_tema = String(x.grupo_tema).slice(0, 200);
    if (!tema.angulo && x.angulo) tema.angulo = String(x.angulo).slice(0, 200);
    if (!tema.estado && x.tema_estado) tema.estado = String(x.tema_estado).slice(0, 40);
    // refs (D1: fuentes «[O1] [C2]»): la celda manda; si el LLM solo trae la ref de la FILA
    // (el `ref` del prompt de ponderaciones), se propaga a sus celdas para que la pestaña la pinte
    const refFila = String(x.refs ?? x.ref ?? "").slice(0, 300);
    let pesoFila = null;
    if (Number.isFinite(Number(x.peso_propuesto))) pesoFila = Number(x.peso_propuesto);
    else if (Number.isFinite(Number(x.peso))) pesoFila = Number(x.peso);
    const pv = (c) => (pesoFila !== null ? pesoFila : (c && Number.isFinite(Number(c.peso)) ? Number(c.peso) : null));
    filas.push({ bloque, fila, variable: "hook", tipo: hook.tipo || "", grupo_tema: "", angulo: "", estado: hook.estado || "", peso_propuesto: pv(hook), verbatim: hook.verbatim || "", fuente: "", menciones: 0, refs: hook.refs || refFila });
    filas.push({ bloque, fila, variable: "tema", tipo: "", grupo_tema: tema.grupo_tema || "", angulo: tema.angulo || "", estado: tema.estado || "", peso_propuesto: pv(tema), verbatim: tema.texto || "", fuente: "", menciones: 0, refs: tema.refs || refFila });
    filas.push({ bloque, fila, variable: "cta", tipo: cta.tipo || "", grupo_tema: "", angulo: "", estado: cta.estado || "", peso_propuesto: pv(cta), verbatim: cta.verbatim || "", fuente: "", menciones: 0, refs: cta.refs || refFila });
  };
  for (const x of data.matriz_nicho) addFila(x, "nicho");
  for (const x of data.performance) addFila(x, "performance");
  for (const x of data.comunidad) {
    if (!x || typeof x !== "object" || Array.isArray(x)) continue;
    const verbatim = String(x.verbatim ?? x.fila ?? x.tema ?? "").trim().slice(0, 300);
    const fila = String(x.fila ?? x.tema ?? verbatim).trim().slice(0, 300);
    if (!fila) continue;
    const fRaw = String(x.fuente ?? "").trim().toLowerCase();
    filas.push({
      bloque: "comunidad", fila, variable: "demanda", tipo: "", grupo_tema: "", angulo: "",
      estado: String(x.estado ?? "").slice(0, 40),
      peso_propuesto: Number.isFinite(Number(x.peso_propuesto)) ? Number(x.peso_propuesto) : (Number.isFinite(Number(x.peso)) ? Number(x.peso) : null),
      verbatim, fuente: fRaw === "dm" ? "dm" : "comentario",
      menciones: Math.max(0, Math.floor(Number(x.menciones) || 0)),
      refs: String(x.refs ?? x.ref ?? "").slice(0, 300),
    });
  }
  const ofertas = [];
  let i = 0;
  for (const x of data.ofertas) {
    i++;
    if (!x || typeof x !== "object" || Array.isArray(x)) continue;
    const nombre = String(x.nombre ?? "").trim().slice(0, 200);
    if (!nombre) continue;
    ofertas.push({
      orden: Number.isFinite(Number(x.orden)) ? Math.max(1, Math.floor(Number(x.orden))) : i,
      nombre, descripcion: String(x.descripcion ?? "").slice(0, 2000),
      fuente: String(x.fuente ?? "").slice(0, 40),
      peso_propuesto: Number.isFinite(Number(x.peso_propuesto)) ? Number(x.peso_propuesto) : (Number.isFinite(Number(x.peso)) ? Number(x.peso) : null),
    });
  }
  if (filas.length > 60) return { error: "ponderaciones: demasiadas filas (máx 60)" };
  return { ok: { filas, ofertas, mezcla: mz, fc: data.formula_cliente.slice(0, 3000), fn: data.formula_nicho.slice(0, 3000), huecos: data.huecos.map((h) => String(h).slice(0, 500)) } };
}
// aplica el cuerpo del PATCH (y del POST confirmar, que puede traer los manuales editados):
// pesos manuales por fila — por `id` (contrato) o por {bloque, fila, variable} (UI) —, ofertas por
// `id` o por nombre (bloque='estrategia' / variable='oferta', la forma del UI) y la mezcla (número
// = manual; null = volver a la propuesta de la etapa). Marca 'cambios_pendientes' cuando la
// propuesta ya estaba confirmada. Valida TODO antes de escribir: {ok} o {error} (→ 400).
async function pondAplicaManuales(db, clientId, b) {
  const manuales = Array.isArray(b.manuales) ? b.manuales : [];
  const ofManuales = Array.isArray(b.ofertas) ? b.ofertas : [];
  const tieneMezcla = "mezcla_cliente" in b;
  const flagAuto = ("mezcla_manual" in b) && Number(b.mezcla_manual) === 0;
  if (manuales.length > 300 || ofManuales.length > 50) return { error: "demasiadas filas (máx 300 manuales / 50 ofertas)" };
  if (!manuales.length && !ofManuales.length && !tieneMezcla && !flagAuto) return { error: "Nada que actualizar (manuales, ofertas o mezcla_cliente)" };
  const numPeso = (x) => (x === null || x === "") ? null : (Number.isFinite(Number(x)) && Number(x) >= 0 && Number(x) <= 1 ? Number(x) : NaN);
  const destinos = [], destinosOf = [];
  for (const m of manuales) {
    if (!m || typeof m !== "object") return { error: "manuales: [{id, peso_manual} | {bloque, fila, peso_manual}]" };
    if (!("peso_manual" in m)) return { error: "manuales: falta peso_manual (0-1 o null)" };
    const p = numPeso(m.peso_manual);
    if (Number.isNaN(p)) return { error: "peso_manual (fila " + (m.id ?? m.fila) + "): número 0-1 o null" };
    // ofertas (el UI las manda como bloque='estrategia' / variable='oferta' con el nombre en `fila`)
    if (m.bloque === "estrategia" || m.variable === "oferta") {
      const nombre = String(m.fila ?? m.nombre ?? "").trim().slice(0, 200);
      if (!nombre) return { error: "oferta: falta el nombre en `fila`" };
      const r = await db.prepare("SELECT id FROM ofertas WHERE client_id = ? AND lower(nombre) = lower(?) LIMIT 1").bind(clientId, nombre).first();
      if (!r) return { error: "Oferta «" + nombre + "» no existe en este cliente" };
      destinosOf.push({ id: r.id, peso: p });
      continue;
    }
    if (Number.isInteger(Number(m.id))) {
      const r = await db.prepare("SELECT bloque, fila FROM ponderaciones WHERE id = ? AND client_id = ?").bind(Number(m.id), clientId).first();
      if (!r) return { error: "Fila " + m.id + " no existe en este cliente" };
      destinos.push({ bloque: r.bloque, fila: r.fila, peso: p });
    } else {
      const bloque = String(m.bloque ?? "").trim(), fila = String(m.fila ?? "").trim().slice(0, 300);
      if (!["nicho", "performance", "comunidad"].includes(bloque) || !fila) return { error: "manuales: {id, peso_manual} o {bloque, fila, peso_manual}" };
      const r = await db.prepare("SELECT id FROM ponderaciones WHERE client_id = ? AND bloque = ? AND fila = ? LIMIT 1").bind(clientId, bloque, fila).first();
      if (!r) return { error: "Fila " + bloque + " · " + fila + " no existe en este cliente" };
      destinos.push({ bloque, fila, peso: p });
    }
  }
  for (const o of ofManuales) {
    if (!o || typeof o !== "object" || !("peso_manual" in o)) return { error: "ofertas: [{id, peso_manual (0-1 o null)}]" };
    const p = numPeso(o.peso_manual);
    if (Number.isNaN(p)) return { error: "peso_manual (oferta " + (o.id ?? o.nombre) + "): número 0-1 o null" };
    let idOf = null;
    if (Number.isInteger(Number(o.id))) {
      const r = await db.prepare("SELECT id FROM ofertas WHERE id = ? AND client_id = ?").bind(Number(o.id), clientId).first();
      if (!r) return { error: "Oferta " + o.id + " no existe en este cliente" };
      idOf = r.id;
    } else {
      const nombre = String(o.nombre ?? o.fila ?? "").trim().slice(0, 200);
      if (!nombre) return { error: "ofertas: {id, peso_manual} o {nombre, peso_manual}" };
      const r = await db.prepare("SELECT id FROM ofertas WHERE client_id = ? AND lower(nombre) = lower(?) LIMIT 1").bind(clientId, nombre).first();
      if (!r) return { error: "Oferta «" + nombre + "» no existe en este cliente" };
      idOf = r.id;
    }
    destinosOf.push({ id: idOf, peso: p });
  }
  let mezcla = null;
  if (tieneMezcla) {
    mezcla = numPeso(b.mezcla_cliente);
    if (Number.isNaN(mezcla)) return { error: "mezcla_cliente: número 0-1 o null (null = volver a la propuesta)" };
  }
  // aplicar (ya validado: un id/nombre malo no deja el PATCH a medias)
  for (const d of destinos) {
    // el peso es de FILA (no de casilla): se aplica a sus celdas hook/tema/cta
    await db.prepare("UPDATE ponderaciones SET peso_manual = ?, updated_at = datetime('now') WHERE client_id = ? AND bloque = ? AND fila = ?")
      .bind(d.peso, clientId, d.bloque, d.fila).run();
  }
  for (const d of destinosOf) {
    await db.prepare("UPDATE ofertas SET peso_manual = ?, updated_at = datetime('now') WHERE id = ?").bind(d.peso, d.id).run();
  }
  const cUpd = await db.prepare("SELECT ponderaciones_estado FROM clients WHERE id = ?").bind(clientId).first();
  const setsC = [], valsC = [];
  if (((cUpd && cUpd.ponderaciones_estado) || "") === "confirmada") setsC.push("ponderaciones_estado = 'cambios_pendientes'");
  if (tieneMezcla) {
    if (mezcla === null) setsC.push("mezcla_manual = 0"); // vuelve a la propuesta de la etapa
    else { setsC.push("mezcla_cliente = ?", "mezcla_manual = 1"); valsC.push(mezcla); }
  } else if (flagAuto) setsC.push("mezcla_manual = 0");
  if (setsC.length) await db.prepare(`UPDATE clients SET ${setsC.join(", ")} WHERE id = ?`).bind(...valsC, clientId).run();
  // la fórmula final se recompone siempre (los pesos manuales van en su línea PONDERACIÓN)
  const cF = await db.prepare("SELECT formula_cliente, formula_nicho, mezcla_cliente FROM clients WHERE id = ?").bind(clientId).first();
  const ff = await pondRecompon(db, clientId, cF);
  await db.prepare("UPDATE clients SET formula_final = ? WHERE id = ?").bind(ff, clientId).run();
  return { ok: true, formula_final: ff };
}
// recompone la fórmula final desde lo PERSISTIDO (mitades + mezcla + pesos efectivos) — se usa en
// el POST de la etapa, el PATCH y el confirmar, para que las tres sirvan siempre el mismo texto.
async function pondRecompon(db, clientId, c) {
  const rows = (await db.prepare("SELECT id, fila, variable, peso_propuesto, peso_manual FROM ponderaciones WHERE client_id = ?").bind(clientId).all()).results || [];
  const ofs = (await db.prepare("SELECT id, nombre, peso_propuesto, peso_manual FROM ofertas WHERE client_id = ?").bind(clientId).all()).results || [];
  return componFormulaFinal((c && c.formula_cliente) || "", (c && c.formula_nicho) || "", (c && c.mezcla_cliente) ?? 0.6, rows, ofs);
}
// payload de la pestaña (GET / PATCH / confirmar y el campo `ponderaciones` de pipeline-queue):
// estado del gate + mezcla + fórmula + las tablas (nicho y performance agrupadas por fila, con el
// estado de fila derivado; comunidad por menciones; ofertas por orden).
async function pondPayload(db, clientId) {
  const c = await db.prepare("SELECT id, ponderaciones_estado, mezcla_cliente, mezcla_manual, formula_final, formula_ts FROM clients WHERE id = ?").bind(clientId).first();
  if (!c) return null;
  const rows = (await db.prepare("SELECT id, bloque, fila, variable, tipo, grupo_tema, angulo, estado, peso_propuesto, peso_manual, verbatim, fuente, menciones, refs, updated_at FROM ponderaciones WHERE client_id = ? ORDER BY id").bind(clientId).all()).results || [];
  const ofs = (await db.prepare("SELECT id, orden, nombre, descripcion, fuente, peso_propuesto, peso_manual, updated_at FROM ofertas WHERE client_id = ? ORDER BY orden, id").bind(clientId).all()).results || [];
  const grupos = new Map();
  for (const r of rows) {
    if (r.bloque !== "nicho" && r.bloque !== "performance") continue;
    const k = r.bloque + "\u0000" + r.fila;
    if (!grupos.has(k)) grupos.set(k, { bloque: r.bloque, fila: r.fila, celdas: {} });
    grupos.get(k).celdas[r.variable] = r;
  }
  const lista = [...grupos.values()].map((g) => {
    const cel = (v) => {
      const r = g.celdas[v];
      if (!r) return null;
      return { id: r.id, estado: r.estado || "", tipo: r.tipo || "", verbatim: r.verbatim || "", grupo_tema: r.grupo_tema || "", angulo: r.angulo || "", refs: r.refs || "" };
    };
    const hook = cel("hook"), tema = cel("tema"), cta = cel("cta");
    // la fila del peso (el peso vive en sus celdas — las 3 lo llevan igual): fila cruda, no la celda
    const base = g.celdas.hook || g.celdas.tema || g.celdas.cta || {};
    return {
      id: base.id || null, bloque: g.bloque, fila: g.fila,
      estado: estadoFilaPond([hook, tema, cta]),
      peso_propuesto: base.peso_propuesto ?? null, peso_manual: base.peso_manual ?? null,
      hook: hook || { id: null, estado: "", tipo: "", verbatim: "" },
      tema: tema || { id: null, estado: "", grupo_tema: "", angulo: "", verbatim: "" },
      cta: cta || { id: null, estado: "", tipo: "", verbatim: "" },
    };
  });
  return {
    estado: c.ponderaciones_estado || "",
    mezcla_cliente: (c.mezcla_cliente === null || c.mezcla_cliente === undefined) ? 0.6 : Number(c.mezcla_cliente),
    mezcla_manual: c.mezcla_manual ? 1 : 0,
    formula_final: c.formula_final || "",
    formula_ts: c.formula_ts || "",
    nicho: lista.filter((x) => x.bloque === "nicho"),
    performance: lista.filter((x) => x.bloque === "performance"),
    comunidad: rows.filter((r) => r.bloque === "comunidad").map((r) => ({
      id: r.id, fila: r.fila, fuente: r.fuente || "", menciones: r.menciones || 0, verbatim: r.verbatim || "",
      estado: r.estado || "", peso_propuesto: r.peso_propuesto ?? null, peso_manual: r.peso_manual ?? null,
      refs: r.refs || "", updated_at: r.updated_at,
    })).sort((a, b) => (b.menciones - a.menciones) || (a.id - b.id)),
    ofertas: ofs,
  };
}

// T2.1/T2.2 — columnas de clients que el agente puede proponer en la ficha (whitelist cerrada).
// Fuentes: transcript de venta (leads.venta_transcript / onboarding.call_transcript) + form de Ana
// (leads.ana_form / onboarding.ana_form) + onboarding. Sin dato, «no consta» — nunca inventar.
const FICHA_COLS = ["nicho", "voz", "diferenciador", "historia", "preferencias", "experiencia", "canales", "strategy", "contacto", "notas"];

// Página pública de confirmación del callback data-deletion de Meta (F3). Se sirve en
// /borrado-datos, junto a /privacidad y /terminos y antes del 404 final. Es estática a propósito:
// no refleja ningún parámetro de la URL (el código de confirmación se entrega en la respuesta JSON).
function borradoDatosPage() {
  const css = `
  .bdel{max-width:720px;margin:0 auto;padding:56px 22px 80px;}
  .bdel .marca{font-family:var(--display);font-size:22px;margin-bottom:28px;}
  .bdel h1{font-size:clamp(28px,4vw,40px);margin-bottom:14px;}
  .bdel .lead{font-size:17px;line-height:1.6;color:var(--tinta);margin-bottom:26px;}
  .bdel h2{font-size:18px;margin:26px 0 8px;}
  .bdel p,.bdel li{font-size:15px;line-height:1.65;}
  .bdel ul{margin:8px 0 0 20px;}
  .bdel a{color:var(--bronce);}
  .bdel .pie{margin-top:36px;padding-top:18px;border-top:1px solid var(--linea);font-size:14px;color:var(--piedra);}
  `;
  return `${head("Borrado de datos · content.fuel", css)}
<body>
  <main class="bdel">
    <p class="marca">content.fuel</p>
    <h1>Solicitud de borrado de datos recibida</h1>
    <p class="lead">Hemos recibido la solicitud de eliminación de datos asociada a la aplicación de Instagram de content.fuel.</p>
    <h2>Qué ocurre ahora</h2>
    <p>La cuenta de Instagram afectada queda desconectada del portal y se dejan de tratar sus datos a través de la app. Los datos personales asociados a esa conexión se eliminan en un plazo máximo de <b>30 días</b>, salvo los que la ley obligue a conservar (por ejemplo, facturación).</p>
    <h2>Qué datos se eliminan</h2>
    <ul>
      <li>El identificador de la cuenta de Instagram y el token de acceso guardados en el portal.</li>
      <li>Los comentarios y conversaciones capturados por la app para esa cuenta.</li>
      <li>Las interacciones de campaña y los leads generados desde esa cuenta que no estén vinculados a una relación contractual.</li>
    </ul>
    <h2>Si tienes dudas</h2>
    <p>Escribe a <b>contact@content-fuel.com</b> indicando el código de confirmación que te devolvió Meta al registrar la solicitud. Contestamos en un mes como máximo, como marca el RGPD.</p>
    <p><a href="/">Volver a content.fuel</a> · <a href="/privacidad">Política de privacidad</a></p>
    <p class="pie">content.fuel · Pablo Santirso · contact@content-fuel.com</p>
  </main>
</body></html>`;
}

export default {
  async fetch(req, env, ctx) {
    // ctx real del runtime: sin él, todo waitUntil muere al devolver la respuesta (resync calendario)
    if (!ctx || typeof ctx.waitUntil !== "function") ctx = { waitUntil: (p) => p.catch(() => {}) };
    try { return await handle(req, env, ctx); }
    catch (e) { return err("Error interno: " + (e?.message || e), 500); }
  },
};

const CT_POR_EXT = { ".mp4": "video/mp4", ".mov": "video/mp4", ".m4v": "video/mp4", ".webm": "video/webm" };

// resync del calendario conectado: borra nuestros eventos futuros y recrea los del plan
// syncCal hace el trabajo y devuelve {ok, detalle}; resyncCal solo lo lanza en waitUntil
async function syncCal(db, env, clientId) {
  const acc = await db.prepare("SELECT provider, refresh_enc, status FROM cal_accounts WHERE client_id = ? AND status = 'activa'").bind(clientId).first();
  if (!acc || acc.status !== "activa") return { ok: false, detalle: "sin conexión de calendario activa" };
  const refresh = await decryptToken(env, acc.refresh_enc);
  const today = madridToday();
  // gates de guiones: el calendario conectado del cliente no recibe piezas sin aprobar
  const futuras = await db.prepare("SELECT id, day, title, why, bullets FROM pieces WHERE client_id = ? AND day >= ? AND review_status = 'aprobado' ORDER BY day LIMIT 30").bind(clientId, today).all();
  if (acc.provider === "google") {
    const tok = await sfFetch("https://oauth2.googleapis.com/token", {
      method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ client_id: env.GCAL_CLIENT_ID, client_secret: env.GCAL_CLIENT_SECRET, refresh_token: refresh, grant_type: "refresh_token" }),
    }).then((r) => r.json()).catch(() => null);
    if (!tok || !tok.access_token) return { ok: false, detalle: "token google fallido: " + ((tok && tok.error) || "sin respuesta") };
    const nowIso = new Date().toISOString();
    const list = await sfFetch(`https://www.googleapis.com/calendar/v3/calendars/primary/events?timeMin=${nowIso}&maxResults=100&privateExtendedProperty=cf=1&showDeleted=false`, { headers: { authorization: "Bearer " + tok.access_token } }).then((r) => r.json()).catch(() => null);
    for (const ev of (list && list.items) || []) await sfFetch(`https://www.googleapis.com/calendar/v3/calendars/primary/events/${ev.id}`, { method: "DELETE", headers: { authorization: "Bearer " + tok.access_token } }).catch(() => {});
    for (const p of futuras.results || futuras) {
      const bullets = JSON.parse(p.bullets || "[]").map((b) => "• " + b).join("\n");
      const deep = env.PUBLIC_BASE + "/app#estudio/" + p.id;
      await sfFetch("https://www.googleapis.com/calendar/v3/calendars/primary/events", {
        method: "POST", headers: { authorization: "Bearer " + tok.access_token, "content-type": "application/json" },
        body: JSON.stringify({ summary: "🎬 Grabar: " + p.title, description: [[p.why, bullets].filter(Boolean).join("\n\n"), "📲 Abrir teleprompter: " + deep].filter(Boolean).join("\n\n"), start: { dateTime: p.day + "T09:00:00", timeZone: "Europe/Madrid" }, end: { dateTime: p.day + "T09:20:00", timeZone: "Europe/Madrid" }, extendedProperties: { private: { cf: "1" } } }),
      }).catch(() => {});
    }
    return { ok: true, detalle: (futuras.results || futuras).length + " eventos en Google Calendar" };
  } else if (acc.provider === "outlook") {
    const tok = await sfFetch("https://login.microsoftonline.com/common/oauth2/v2.0/token", {
      method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ client_id: env.MSCAL_CLIENT_ID, client_secret: env.MSCAL_CLIENT_SECRET, refresh_token: refresh, grant_type: "refresh_token" }),
    }).then((r) => r.json()).catch(() => null);
    if (!tok || !tok.access_token) return { ok: false, detalle: "token outlook fallido: " + ((tok && tok.error_description) || "sin respuesta") };
    const H = { authorization: "Bearer " + tok.access_token, "content-type": "application/json" };
    const nowIso = new Date().toISOString();
    const list = await sfFetch(`https://graph.microsoft.com/v1.0/me/calendar/events?$filter=categories/any(a:a eq 'content.fuel') and start/dateTime ge '${nowIso}'&$top=100`, { headers: H }).then((r) => r.json()).catch(() => null);
    for (const ev of (list && list.value) || []) await sfFetch(`https://graph.microsoft.com/v1.0/me/events/${ev.id}`, { method: "DELETE", headers: H }).catch(() => {});
    for (const p of futuras.results || futuras) {
      const bullets = JSON.parse(p.bullets || "[]").map((b) => "• " + b).join("\n");
      const deep = env.PUBLIC_BASE + "/app#estudio/" + p.id;
      await sfFetch("https://graph.microsoft.com/v1.0/me/events", {
        method: "POST", headers: H,
        body: JSON.stringify({ subject: "🎬 Grabar: " + p.title, body: { contentType: "Text", content: [[p.why, bullets].filter(Boolean).join("\n\n"), "📲 Abrir teleprompter: " + deep].filter(Boolean).join("\n\n") }, start: { dateTime: p.day + "T09:00:00.000", timeZone: "Europe/Madrid" }, end: { dateTime: p.day + "T09:20:00.000", timeZone: "Europe/Madrid" }, categories: ["content.fuel"] }),
      }).catch(() => {});
    }
    return { ok: true, detalle: (futuras.results || futuras).length + " eventos en Outlook" };
  }
  return { ok: false, detalle: "proveedor desconocido: " + acc.provider };
}

async function resyncCal(db, env, ctx, clientId) {
  if (!ctx || typeof ctx.waitUntil !== "function") return;
  ctx.waitUntil((async () => {
    try {
      const r = await syncCal(db, env, clientId);
      console.log("resyncCal", clientId, r.ok ? "OK:" : "FALLO:", r.detalle);
    } catch (e) { console.log("resyncCal", clientId, "error", (e && e.message) || e); }
  })());
}

// Hostnames que sirven este producto. El apex es el canónico (10-10-2026: content-fuel.com);
// los .daybydayconsulting.com son los dominios de nacimiento y siguen sirviendo /api/*.
const PRODUCT_HOSTS = /^(content-fuel\.com|(?:contenido|contentflow|contentfuel)\.daybydayconsulting\.com)$/;

function baseDe(req, env) {
  // Base para redirect_uri de OAuth: el hostname REAL de la petición si es uno de los
  // dominios del producto (así el flujo viejo sigue casando con su redirect_uri registrado
  // mientras los paneles externos se actualizan), o el canónico PUBLIC_BASE si no.
  // (www no está aquí: www.content-fuel.com redirige SIEMPRE al apex antes de llegar a OAuth.)
  const h = new URL(req.url).hostname;
  return PRODUCT_HOSTS.test(h) ? `https://${h}` : env.PUBLIC_BASE;
}

async function handle(req, env, ctx) {
  const { pathname, hostname } = new URL(req.url);
  // Migración de dominio (10-10-2026): canónico = content-fuel.com. Los hostnames viejos
  // redirigen el tráfico humano (301), pero /api/* se sirve DIRECTO en el viejo para no romper:
  //  · callbacks OAuth con redirect_uri registrado en las apps (Meta/Google/Azure/TikTok),
  //  · hooks de n8n y del runner (un 301 pierde el header de auth y la petición muere en 401).
  const CANON_HOST = 'content-fuel.com';
  if (hostname === 'www.content-fuel.com') {
    return new Response(null, { status: 301, headers: { location: `https://${CANON_HOST}` + pathname + (u2(req.url).search || '') } });
  }
  if ((hostname === 'contenido.daybydayconsulting.com' || hostname === 'contentflow.daybydayconsulting.com' || hostname === 'contentfuel.daybydayconsulting.com') && !pathname.startsWith('/api/')) {
    return new Response(null, { status: 301, headers: { location: `https://${CANON_HOST}` + pathname + (u2(req.url).search || '') } });
  }
  const db = env.DB;
  const method = req.method;

  // ---------- OAuth Business Login for Instagram (App Review) ----------
  if (method === "GET" && pathname === "/api/ig/connect") {
    const admin = await requireRole(db, req, "admin");
    if (!admin) return err("Solo Pablo puede iniciar la conexión", 401);
    const clientId = Number(new URL(req.url).searchParams.get("client"));
    if (!clientId || !(await db.prepare("SELECT id FROM clients WHERE id = ?").bind(clientId).first())) return err("Cliente no válido", 400);
    if (!env.IG_APP_ID || !env.IG_APP_SECRET) {
      return new Response("<meta charset='utf-8'><body style='font-family:Helvetica,Arial;background:#FAF8F3;padding:40px;'><h2>OAuth todavía no configurado</h2><p>Faltan las variables IG_APP_ID e IG_APP_SECRET — se activan cuando la app de Meta tenga el producto Instagram + Business Login aprobado (App Review). Mientras tanto, usa la ruta manual: token largo en la ficha del cliente.</p></body>", { headers: { "content-type": "text/html; charset=utf-8" } });
    }
    const redirect = `${baseDe(req, env)}/api/ig/callback`;
    // F2: el MISMO nonce va en la cookie y como PREFIJO del state (si se generan dos valores
    // distintos, el callback compara 8 hex con 16 hex y TODA conexión acaba en 400 — el patrón
    // bueno es el de fewchat: mismo valor en cookie y state, index.ts:183-187 y :193-194).
    const nonce = randHex(16);
    const state = `${nonce}.${clientId}`;
    const auth = new URL("https://www.instagram.com/oauth/authorize");
    auth.searchParams.set("client_id", env.IG_APP_ID);
    auth.searchParams.set("redirect_uri", redirect);
    auth.searchParams.set("response_type", "code");
    auth.searchParams.set("scope", "instagram_business_basic,instagram_business_content_publish,instagram_business_manage_insights,instagram_business_manage_comments,instagram_business_manage_messages");
    auth.searchParams.set("state", state);
    // cookie de 15 min que el callback exige (port del STATE_COOKIE de fewchat, index.ts:158-188)
    return new Response(null, { status: 302, headers: {
      location: auth.toString(),
      "set-cookie": `ig_state=${nonce}; Path=/api/ig; HttpOnly; Secure; SameSite=Lax; Max-Age=900`,
    } });
  }
  if (method === "GET" && pathname === "/api/ig/callback") {
    const u = new URL(req.url);
    const code = u.searchParams.get("code");
    const clientId = Number((u.searchParams.get("state") || ".0").split(".").pop());
    // state pinning: solo el navegador con sesión válida que inició la conexión puede completarla
    const s = await session(db, req);
    const html = (msg, ok, extra) => new Response(`<meta charset='utf-8'><body style='font-family:Helvetica,Arial;background:#FAF8F3;color:#14131A;padding:40px;max-width:560px;margin:0 auto;'><h2>${ok ? "Instagram conectada" : "No se pudo conectar"}</h2><p>${msg}</p><p><a href='${s && s.role === "admin" ? "/admin" : "/app#funcionalidades"}'>Volver al portal</a></p></body>`, { status: ok ? 200 : 400, headers: { "content-type": "text/html; charset=utf-8", ...(extra || {}) } });
    // F2: el state debe empezar por el nonce de la cookie de un solo uso (antes de canjear el code)
    const expectedNonce = (req.headers.get("Cookie") || "").match(/(?:^|;\s*)ig_state=([^;]+)/)?.[1];
    const [nonceState] = (u.searchParams.get("state") || "").split(".");
    if (!expectedNonce || !nonceState || nonceState !== expectedNonce) return html("Conexión expirada o abierta en otra pestaña — empieza de nuevo", false);
    if (!code || !clientId) return html("Faltan el código o el cliente en el callback (state).", false);
    if (!s) return html("Tu sesión ha caducado — entra de nuevo en el portal y vuelve a pulsar «Conectar Instagram».", false);
    if (s.role === "client" && Number(s.subject.split(":")[1]) !== clientId) return html("La sesión no coincide con la cuenta que se está conectando.", false);
    if (!env.IG_APP_ID || !env.IG_APP_SECRET) return html("OAuth no configurado (faltan IG_APP_ID / IG_APP_SECRET).", false);
    const redirect = `${baseDe(req, env)}/api/ig/callback`;
    const tk = await sfFetch("https://api.instagram.com/oauth/access_token", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ client_id: env.IG_APP_ID, client_secret: env.IG_APP_SECRET, grant_type: "authorization_code", redirect_uri: redirect, code }),
    }).then((r) => r.json()).catch(() => null);
    if (!tk || !tk.access_token) return html("Error canjeando el código: " + escHtml(tk?.error_message || "sin respuesta de Meta"), false);
    const ll = await sfFetch(`https://graph.instagram.com/access_token?grant_type=ig_exchange_token&client_secret=${encodeURIComponent(env.IG_APP_SECRET)}&access_token=${encodeURIComponent(tk.access_token)}`).then((r) => r.json()).catch(() => null);
    const token = (ll && ll.access_token) || tk.access_token;
    const expIso = ll && ll.expires_in ? new Date(Date.now() + ll.expires_in * 1000).toISOString().slice(0, 10) : new Date(Date.now() + 60 * 86400000).toISOString().slice(0, 10);
    const uid = String(tk.user_id);
    const prof = await sfFetch(`https://graph.instagram.com/v21.0/${uid}?fields=username&access_token=${encodeURIComponent(token)}`).then((r) => r.json()).catch(() => null);
    // F2: permiso de mensajería comprobado con una sonda de 1 mensaje ANTES de guardar. Si falta,
    // la cuenta se guarda 'activa' PERO se avisa (el private reply de la cadena no funcionaría).
    const probe = await sfFetch(`https://graph.instagram.com/v21.0/me/messages?fields=id&limit=1&access_token=${encodeURIComponent(token)}`)
      .then((r) => r.json()).catch(() => null);
    const pe = probe && probe.error;
    const sinMensajeria = pe && (pe.type === "OAuthException" || String(pe.code) === "10" || String(pe.code) === "200");
    await db.prepare(
      `INSERT INTO social_accounts (client_id, platform, ig_user_id, username, token_enc, token_exp, status)
       VALUES (?,?,?,?,?,?, 'activa')
       ON CONFLICT(client_id, platform) DO UPDATE SET ig_user_id = excluded.ig_user_id,
         username = excluded.username, token_enc = excluded.token_enc, token_exp = excluded.token_exp,
         status = 'activa', updated_at = datetime('now')`
    ).bind(clientId, "instagram", uid, (prof && prof.username) || "", await encryptToken(env, token), expIso).run();
    if (sinMensajeria) await aviso(db, clientId, null, "cuenta conectada SIN permiso de mensajería — revisar Advanced Access en Meta");
    return html(`Cuenta <b>@${(prof && prof.username) || uid}</b> conectada. Caduca el ${expIso} — el portal te avisará antes.`, true,
      { "set-cookie": "ig_state=; Path=/api/ig; Max-Age=0; HttpOnly; Secure; SameSite=Lax" });
  }

  // ---------- OAuth YouTube long-form (F4, PLAN-YOUTUBE-LARGO) ----------
  // Mismo OAuth client web de Google que GCAL (proyecto contenflow-510018) con los scopes
  // youtube.upload + youtube.force-ssl (force-ssl da commentThreads para el comentario fijado).
  // El callback va a nivel top (como /api/ig/callback) porque Google llega SIN cookie de portal:
  // hace su propia validación de sesión + state con HTML amable en vez del 401 JSON del área /api/.
  if (method === "GET" && pathname === "/api/yt/callback") {
    const u = new URL(req.url);
    const code = u.searchParams.get("code");
    const clientId = Number((u.searchParams.get("state") || ".0").split(".").pop());
    // state pinning: solo el navegador con sesión válida que inició la conexión puede completarla
    const s = await session(db, req);
    const html = (msg, ok) => new Response(`<meta charset='utf-8'><body style='font-family:Helvetica,Arial;background:#FAF8F3;color:#14131A;padding:40px;max-width:560px;margin:0 auto;'><h2>${ok ? "Canal de YouTube conectado" : "No se pudo conectar"}</h2><p>${msg}</p><p><a href='${s && s.role === "admin" ? "/admin" : "/app#funcionalidades"}'>Volver al portal</a></p></body>`, { status: ok ? 200 : 400, headers: { "content-type": "text/html; charset=utf-8" } });
    if (!code || !clientId) return html("Faltan el código o el cliente en el callback (state).", false);
    if (!s) return html("Tu sesión ha caducado — entra de nuevo en el portal y vuelve a pulsar «Conectar YouTube».", false);
    if (s.role === "client" && Number(s.subject.split(":")[1]) !== clientId) return html("La sesión no coincide con la cuenta que se está conectando.", false);
    if (!env.GCAL_CLIENT_ID || !env.GCAL_CLIENT_SECRET) return html("OAuth no configurado (faltan GCAL_CLIENT_ID / GCAL_CLIENT_SECRET).", false);
    const tk = await sfFetch("https://oauth2.googleapis.com/token", {
      method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ code, client_id: env.GCAL_CLIENT_ID, client_secret: env.GCAL_CLIENT_SECRET, redirect_uri: `${baseDe(req, env)}/api/yt/callback`, grant_type: "authorization_code" }),
    }).then((r) => r.json()).catch(() => null);
    if (!tk || !tk.refresh_token) return html("No se pudo completar el permiso: " + escHtml(tk?.error || tk?.error_description || "error de Google") + ". Vuelve a intentarlo — si Google no ofrece la casilla de permiso permanente, cierra sesión de Google en ese navegador y repite.", false);
    let channelId = "", channelTitle = "";
    try {
      const ch = await sfFetch("https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true", { headers: { authorization: "Bearer " + tk.access_token } }).then((r) => r.json());
      if (ch && ch.items && ch.items[0]) { channelId = ch.items[0].id; channelTitle = (ch.items[0].snippet && ch.items[0].snippet.title) || ""; }
    } catch (_) { /* sin canal info: el upload igual funcionará con el token */ }
    const exp = Math.floor(Date.now() / 1000) + (tk.expires_in || 3600);
    // tokens de YouTube en la mini-tabla social_accounts (mismo cifrado AES-GCM/SOCIAL_KEY que IG):
    // ig_user_id = channelId de YT, username = título del canal, token_enc = JSON {refresh_token, access_token, exp}
    await db.prepare(
      `INSERT INTO social_accounts (client_id, platform, ig_user_id, username, token_enc, token_exp, status)
       VALUES (?,?,?,?,?,?, 'activa')
       ON CONFLICT(client_id, platform) DO UPDATE SET ig_user_id = excluded.ig_user_id,
         username = excluded.username, token_enc = excluded.token_enc, token_exp = excluded.token_exp,
         status = 'activa', updated_at = datetime('now')`
    ).bind(clientId, "youtube", channelId, channelTitle, await encryptToken(env, JSON.stringify({ refresh_token: tk.refresh_token, access_token: tk.access_token || "", exp })), new Date(exp * 1000).toISOString().slice(0, 10)).run();
    return html(`Canal <b>${escHtml(channelTitle || channelId || "de YouTube")}</b> conectado. Los vídeos largos se subirán solos al programarse — cierra esta pestaña.`, true);
  }

  // ---------- OAuth TikTok (TT-BUILD) ----------
  // Login Kit v2 web: authorize en www.tiktok.com/v2/auth/authorize/ (solo redirect, no fetch) y
  // canje del code en open.tiktokapis.com/v2/oauth/token/ (form-encoded, client_key/client_secret).
  // Callback a nivel top (TikTok redirige al navegador): valida sesión + state pinning como IG/YT.
  // Sin TT_CLIENT_KEY/SECRET → 503 con la instrucción exacta (patrón stripeCall sin key).
  if (method === "GET" && pathname === "/api/tiktok/callback") {
    const u = new URL(req.url);
    const s = await session(db, req);
    const html = (msg, ok, status) => new Response(`<meta charset='utf-8'><body style='font-family:Helvetica,Arial;background:#FAF8F3;color:#14131A;padding:40px;max-width:560px;margin:0 auto;'><h2>${ok ? "TikTok conectado" : "No se pudo conectar"}</h2><p>${msg}</p><p><a href='${s && s.role === "admin" ? "/admin" : "/app#funcionalidades"}'>Volver al portal</a></p></body>`, { status: status || (ok ? 200 : 400), headers: { "content-type": "text/html; charset=utf-8" } });
    if (!ttConfigurado(env)) return html(escHtml(TT_FALTA), false, 503);
    const code = u.searchParams.get("code");
    const errQ = u.searchParams.get("error");
    const clientId = Number((u.searchParams.get("state") || ".0").split(".").pop());
    if (errQ) return html("TikTok devolvió un error: " + escHtml(errQ + " " + (u.searchParams.get("error_description") || "")), false);
    if (!code || !clientId) return html("Faltan el código o el cliente en el callback (state).", false);
    if (!s) return html("Tu sesión ha caducado — entra de nuevo en el portal y vuelve a pulsar «Conectar TikTok».", false);
    if (s.role === "client" && Number(s.subject.split(":")[1]) !== clientId) return html("La sesión no coincide con la cuenta que se está conectando.", false);
    const tk = await sfFetch("https://open.tiktokapis.com/v2/oauth/token/", {
      method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ client_key: env.TT_CLIENT_KEY, client_secret: env.TT_CLIENT_SECRET, code, grant_type: "authorization_code", redirect_uri: `${baseDe(req, env)}/api/tiktok/callback` }),
    }).then((r) => r.json()).catch(() => null);
    if (!tk || !tk.access_token) return html("No se pudo completar el permiso: " + escHtml((tk && (tk.error_description || tk.error)) || "sin respuesta de TikTok") + ". Vuelve a intentarlo.", false);
    let displayName = "";
    try {
      const ui = await sfFetch("https://open.tiktokapis.com/v2/user/info/?fields=open_id,display_name", { headers: { authorization: "Bearer " + tk.access_token } }).then((r) => r.json());
      displayName = (ui && ui.data && ui.data.user && ui.data.user.display_name) || "";
    } catch (_) { /* sin display_name: la conexión vale igual */ }
    const exp = Math.floor(Date.now() / 1000) + (tk.expires_in || 86400);
    const refreshExp = Math.floor(Date.now() / 1000) + (tk.refresh_expires_in || 31536000);
    // token_enc = JSON {access_token, refresh_token, exp, refresh_exp, open_id} (AES-GCM/SOCIAL_KEY);
    // ig_user_id = open_id de TikTok (columna compartida de social_accounts), username = display_name
    await db.prepare(
      `INSERT INTO social_accounts (client_id, platform, ig_user_id, username, token_enc, token_exp, status)
       VALUES (?,?,?,?,?,?, 'activa')
       ON CONFLICT(client_id, platform) DO UPDATE SET ig_user_id = excluded.ig_user_id,
         username = excluded.username, token_enc = excluded.token_enc, token_exp = excluded.token_exp,
         status = 'activa', updated_at = datetime('now')`
    ).bind(clientId, "tiktok", tk.open_id || "", displayName, await encryptToken(env, JSON.stringify({ access_token: tk.access_token, refresh_token: tk.refresh_token || "", exp, refresh_exp: refreshExp, open_id: tk.open_id || "" })), new Date(refreshExp * 1000).toISOString().slice(0, 10)).run();
    return html(`Cuenta <b>${escHtml(displayName || tk.open_id || "de TikTok")}</b> conectada. Los borradores llegarán a tu bandeja de TikTok — cierra esta pestaña.`, true);
  }

  // ---------- feed ICS público del calendario del plan ----------
  const mCal = pathname.match(/^\/api\/cal\/([0-9a-f]{16,64})\.ics$/);
  if (method === "GET" && mCal) {
    const c = await db.prepare("SELECT id, name FROM clients WHERE cal_token = ?").bind(mCal[1]).first();
    if (!c) return err("Calendario no encontrado", 404);
    const today = madridToday();
    // gates de guiones: el feed ICS es una superficie pública del cliente — misma regla
    const { results } = await db.prepare(
      "SELECT id, day, title, stage, why, bullets, format FROM pieces WHERE client_id = ? AND day >= ? AND review_status = 'aprobado' ORDER BY day LIMIT 60"
    ).bind(c.id, today).all();
    const dt = (day, h, min) => day.replace(/-/g, "") + "T" + String(h).padStart(2, "0") + String(min).padStart(2, "0") + "00";
    const escIcs = (x) => String(x || "").replace(/([,;])/g, "\\$1").replace(/\n/g, "\\n");
    const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//content.fuel//Plan//ES", "CALSCALE:GREGORIAN", "X-WR-CALNAME:content.fuel — Grabaciones"];
    for (const p of results || []) {
      const bullets = JSON.parse(p.bullets || "[]").map((b) => "• " + b).join("\n");
      const desc = [[p.why, bullets].filter(Boolean).join("\n\n"), "Abrir teleprompter: " + env.PUBLIC_BASE + "/app#estudio/" + p.id].filter(Boolean).join("\n\n");
      lines.push(
        "BEGIN:VEVENT",
        "UID:cf-" + c.id + "-" + p.day + "@content-fuel.com",
        "DTSTAMP:" + dt(today, 12, 0),
        "DTSTART;TZID=Europe/Madrid:" + dt(p.day, 9, 0),
        "DTEND;TZID=Europe/Madrid:" + dt(p.day, 9, 20),
        "SUMMARY:🎬 Grabar: " + escIcs(p.title),
        "DESCRIPTION:" + escIcs(desc),
        "END:VEVENT",
      );
    }
    lines.push("END:VCALENDAR");
    return new Response(lines.join("\r\n"), { headers: { "content-type": "text/calendar; charset=utf-8" } });
  }

  // ---------- imágenes de la landing (públicas, desde R2 con caché inmutable) ----------
  // Solo el prefijo landing/ del bucket y solo .webp: la ruta no puede listar ni salir de ahí.
  const mLpImg = pathname.match(/^\/img\/lp\/([a-z0-9-]+\.webp)$/);
  if (method === "GET" && mLpImg && env.DROPS) {
    const obj = await env.DROPS.get("landing/" + mLpImg[1]);
    if (!obj) return err("No encontrado", 404);
    return new Response(obj.body, {
      headers: { "content-type": "image/webp", "cache-control": "public, max-age=31536000, immutable" },
    });
  }

  // ---------- media público para el rastreador de Meta (claves aleatorias = inguessables) ----------
  const mMedia = pathname.match(/^\/media\/(.+)$/);
  if (method === "GET" && mMedia && env.DROPS) {
    const obj = await env.DROPS.get(decodeURIComponent(mMedia[1]));
    if (!obj) return err("No encontrado", 404);
    const ext = (mMedia[1].match(/\.([a-z0-9]+)$/i) || [])[1]?.toLowerCase();
    return new Response(obj.body, { headers: { "content-type": CT_POR_EXT["." + ext] || obj.httpMetadata?.contentType || "application/octet-stream" } });
  }

  // ---------- redirect público de links de atribución (sin auth; registrado antes de las rutas protegidas) ----------
  // GET /l/{slug} → +1 click y 301 al final_url (destino + UTM del vídeo). Eslabón kw → vídeo → link trazable.
  const mLink = pathname.match(/^\/l\/([A-Za-z0-9]{1,64})$/);
  if (mLink && method === "GET") {
    const l = await db.prepare("SELECT final_url FROM links WHERE slug = ?").bind(mLink[1]).first();
    if (!l) return err("No encontrado", 404);
    await db.prepare("UPDATE links SET clicks = clicks + 1 WHERE slug = ?").bind(mLink[1]).run();
    // tracking por entrega: ?d={interaccion_id} del DM viaja al destino como del= → la landing lo
    // reenvía al POST y la descarga queda atada al mensaje exacto (magnet_leads.interaccion_id).
    let destino = l.final_url;
    const dTok = new URL(req.url).searchParams.get("d");
    if (dTok) {
      try {
        const fu = new URL(destino);
        fu.searchParams.set("del", dTok.slice(0, 24));
        destino = fu.toString();
      } catch (_) { /* final_url raro → redirect limpio */ }
    }
    return new Response(null, { status: 301, headers: { location: destino } });
  }

  // ═════════ mini-chat interno: landing pública del lead magnet (email obligatorio + pixel/GA4) ═════════
  // GET /m/{slug} — la página a la que aterriza el DM. Las UTMs del /l/ de la campaña llegan en la
  // query (GA4 las lee solo) y el form las reenvía en el POST para poder asignar la descarga a la campaña.
  const mMagnet = pathname.match(/^\/m\/([A-Za-z0-9]{1,64})$/);
  if (mMagnet && method === "GET") {
    const m = await db.prepare("SELECT m.*, c.name AS client_name FROM magnets m JOIN clients c ON c.id = m.client_id WHERE m.slug = ?").bind(mMagnet[1]).first();
    if (!m) return err("Recurso no encontrado", 404);
    const track = await configGetAll(db, "track_");
    return new Response(magnetPage({
      slug: m.slug, nombre: m.nombre, descripcion: m.descripcion, tipo: m.tipo, filename: m.filename,
      client_name: m.client_name, pixel_id: track.track_pixel_id || "", ga4_id: track.track_ga4_id || "",
    }), { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
  }

  // POST /api/m/descarga {slug, email, nombre?, utm_campaign?, utm_content?} — registra la descarga
  // (magnet_leads, dedupe email+magnet), crea el lead en la bandeja (si el email es nuevo) y devuelve
  // la URL de descarga firmada (24h) o la externa con las UTMs de la campaña.
  if (method === "POST" && pathname === "/api/m/descarga") {
    const b = await req.json().catch(() => ({}));
    if (b.web) return j({ ok: true, url: "" });           // honeypot: bots fuera, respuesta convincente
    const ipHash = await sha256hex((req.headers.get("cf-connecting-ip") || "") + (req.headers.get("user-agent") || ""));
    // El contador va sobre magnet_descargas (inserta SIEMPRE una fila por intento), no sobre
    // magnet_leads, que tiene UNIQUE(magnet_id,email) y colapsaría 11 intentos del mismo email en 1.
    const recientes = await db.prepare("SELECT COUNT(*) AS n FROM magnet_descargas WHERE ip_hash = ? AND created_at > datetime('now', '-1 hour')").bind(ipHash).first();
    if ((recientes?.n || 0) >= 10) return err("Demasiadas solicitudes — prueba más tarde", 429);
    const email = String(b.email || "").trim().toLowerCase().slice(0, 160);
    const slug = String(b.slug || "").trim().slice(0, 64);
    if (!slug || !/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(email)) return err("Email válido obligatorio");
    const m = await db.prepare("SELECT m.*, c.name AS client_name FROM magnets m JOIN clients c ON c.id = m.client_id WHERE m.slug = ?").bind(slug).first();
    if (!m) return err("Recurso no encontrado", 404);
    // campaña de origen: si el link traía del={interaccion_id} (tracking por entrega) la campaña es
    // EXACTA; si no, se casa utm_campaign (la kw normalizada de crearLink) contra las keywords.
    const utmCampaign = String(b.utm_campaign || "").trim().slice(0, 120);
    const utmContent = String(b.utm_content || "").trim().slice(0, 120);
    const del = Number(b.del) || null;
    let campanaId = null;
    let interaccionId = null;
    if (del) {
      const it = await db.prepare(
        `SELECT i.id, i.campana_id FROM campana_interacciones i JOIN campanas c ON c.id = i.campana_id
         WHERE i.id = ? AND c.client_id = ? AND c.magnet_id = ?`
      ).bind(del, m.client_id, m.id).first();
      if (it) { campanaId = it.campana_id; interaccionId = it.id; }
      // El recurso específico de un reel puede ser distinto al magnet por defecto de su keyword.
      const launch = await launchInteraction(db,del);
      if (launch && launch.magnet_id === m.id) {
        const original = await db.prepare("SELECT campana_id FROM campana_interacciones WHERE id=? AND client_id=?").bind(del,m.client_id).first();
        if (original) { campanaId=original.campana_id; interaccionId=del; }
      } else if (it && launch && launch.magnet_id !== m.id) {
        campanaId=null; interaccionId=null;
      }
    }
    if (!campanaId && utmCampaign) {
      const kwNorm = normKw(utmCampaign).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      if (kwNorm) {
        const camp = await db.prepare("SELECT id, keyword FROM campanas WHERE client_id = ? AND estado IN ('activa','pausada') ORDER BY id DESC").bind(m.client_id).all();
        for (const c of camp.results || []) if (normKw(c.keyword).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") === kwNorm) { campanaId = c.id; break; }
      }
    }
    let url;
    if (m.tipo === "link" && m.url_externa) {
      const u = new URL(m.url_externa);
      if (utmCampaign && !u.searchParams.get("utm_campaign")) u.searchParams.set("utm_campaign", utmCampaign);
      if (utmContent && !u.searchParams.get("utm_content")) u.searchParams.set("utm_content", utmContent);
      url = u.toString();
    } else if (m.r2_key) {
      url = await magnetFileUrl(env, m.slug);
    } else {
      return err("Este magnet no tiene fichero ni URL", 409);
    }
    const nombre = String(b.nombre || "").trim().slice(0, 80) || email.split("@")[0].slice(0, 80);
    const r = await db.prepare(
      "INSERT OR IGNORE INTO magnet_leads (magnet_id, campana_id, client_id, email, nombre, utm_campaign, utm_content, interaccion_id, ip_hash, downloaded_at) VALUES (?,?,?,?,?,?,?,?,?,datetime('now'))"
    ).bind(m.id, campanaId, m.client_id, email, nombre, utmCampaign, utmContent, interaccionId, ipHash).run();
    await db.prepare(
      "INSERT INTO magnet_descargas (magnet_id, campana_id, client_id, email, interaccion_id, ip_hash, utm_campaign, utm_content) VALUES (?,?,?,?,?,?,?,?)"
    ).bind(m.id, campanaId, m.client_id, email, interaccionId, ipHash, utmCampaign, utmContent).run(); // SIEMPRE un evento (embudo-06)
    const nuevo = !!(r.meta && r.meta.changes);
    const ya = await db.prepare("SELECT id, email_enviado FROM magnet_leads WHERE magnet_id = ? AND email = ?").bind(m.id, email).first();
    // lead en la bandeja global solo si el email es nuevo; estado 'recibida' (embudo-01: 'nueva' lo rechaza el PATCH)
    if (!await db.prepare("SELECT 1 FROM leads WHERE lower(email) = lower(?)").bind(email).first()) {
      await db.prepare("INSERT INTO leads (nombre, email, marca, instagram, mensaje, status) VALUES (?,?,?,?,?,'recibida')")
        .bind(nombre, email, m.client_name, "", `Magnet «${m.nombre}»${utmCampaign ? " · kw=" + utmCampaign : ""}${utmContent ? " · vídeo=" + utmContent : ""}`).run();
      // se CONSERVA el aviso interno al equipo que hoy manda este mismo bloque (worker.js:2110): no se
      // toca, solo se mueve dentro del if del email nuevo como ya está.
      sendLeadEmail(env, { nombre, email, marca: m.client_name, mensaje: "Descarga de lead magnet: " + m.nombre, created_at: new Date().toISOString().slice(0, 19) }).catch(() => {});
    }
    // el email que la landing PROMETE (pages-client.js:3153 «aquí te llega el recurso») se manda para
    // TODO magnet, sea fichero (URL firmada 24 h) o tipo 'link' (su url_externa) — antes solo estaba
    // previsto para los de R2 y los de tipo link nunca lo recibían.
    if (!ya?.email_enviado) {
      const urlRecurso = (m.tipo === "link" && m.url_externa) ? url : (m.r2_key ? await magnetFileUrl(env, m.slug) : "");
      if (urlRecurso) ctx.waitUntil((async () => {
        const okMail = await enviarEmailLead(env, { to: email, nombre, magnet: m.nombre, url: urlRecurso, marca: m.client_name });
        if (okMail) await db.prepare("UPDATE magnet_leads SET email_enviado = 1 WHERE magnet_id = ? AND email = ?").bind(m.id, email).run();
      })());
    }
    return j({ ok: true, url }); // ya_registrado fuera: no revelar si ese email ya descargó (embudo-04)
  }

  // GET /api/m/file/{slug}?exp=&sig= — sirve el fichero del magnet (firma HMAC de 24h)
  const mMFile = pathname.match(/^\/api\/m\/file\/([A-Za-z0-9]{1,64})$/);
  if (mMFile && method === "GET") {
    const u = new URL(req.url);
    const exp = Number(u.searchParams.get("exp"));
    const sig = String(u.searchParams.get("sig") || "");
    if (!exp || exp < Math.floor(Date.now() / 1000)) return err("Enlace de descarga caducado — vuelve a pedirlo", 410);
    if (!sig || (await hmacHex(env, mMFile[1] + ":" + exp)) !== sig) return err("Firma no válida", 403);
    const m = await db.prepare("SELECT r2_key, filename FROM magnets WHERE slug = ?").bind(mMFile[1]).first();
    if (!m || !m.r2_key || !env.DROPS) return err("No encontrado", 404);
    const obj = await env.DROPS.get(m.r2_key);
    if (!obj) return err("No encontrado", 404);
    const ext = (m.r2_key.match(/(\.[a-z0-9]+)$/i) || [])[0]?.toLowerCase();
    return new Response(obj.body, { headers: {
      "content-type": MAG_CT[ext] || "application/octet-stream",
      "content-disposition": 'attachment; filename="' + (m.filename || "recurso").replace(/["\\]/g, "") + '"',
    } });
  }

  // ---------- captación propia: quiz / muestra ----------
  if (method === "POST" && pathname === "/api/public/quiz") {
    const b = await req.json().catch(() => ({}));
    if (b.web) return j({ ok: true });
    const ipHash = await sha256hex((req.headers.get("cf-connecting-ip") || "") + (req.headers.get("user-agent") || ""));
    const recientes = await db.prepare("SELECT COUNT(*) AS n FROM quiz_sesiones WHERE ip_hash = ? AND created_at > datetime('now', '-1 hour')").bind(ipHash).first();
    if ((recientes?.n || 0) >= 30) return err("Demasiadas solicitudes desde esta conexión — prueba más tarde", 429);
    const rawAnswers = b.answers && typeof b.answers === "object" && !Array.isArray(b.answers) ? b.answers : {};
    const answers = {};
    const scores = {};
    for (const group of QUIZ_DATA) {
      const source = rawAnswers[group.id];
      if (!Array.isArray(source) || source.length !== group.questions.length) return err("Completa las 14 preguntas antes de enviar el diagnóstico");
      const values = source.map(Number);
      if (values.some((v) => !Number.isInteger(v) || v < 0 || v > 2)) return err("Hay respuestas no válidas en el diagnóstico");
      answers[group.id] = values;
      scores[group.id] = values.reduce((sum, v) => sum + v, 0);
    }
    const debil = Object.keys(scores).reduce((a, b) => scores[b] <= scores[a] ? b : a, Object.keys(scores)[0]);
    const email = String(b.email || "").trim().toLowerCase().slice(0, 160);
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return err("Email no válido");
    const token = randSlug();
    await db.prepare(
      `INSERT INTO quiz_sesiones (token, answers, scores, debil, email, utm_source, utm_medium, utm_campaign, utm_content, ip_hash)
       VALUES (?,?,?,?,?,?,?,?,?,?)`
    ).bind(token, JSON.stringify(answers), JSON.stringify(scores), debil, email,
      String(b.utm_source || "").slice(0, 60), String(b.utm_medium || "").slice(0, 60),
      String(b.utm_campaign || "").slice(0, 60), String(b.utm_content || "").slice(0, 60), ipHash).run();
    return j({ ok: true, token });
  }

  if (method === "POST" && pathname === "/api/public/muestra") {
    const b = await req.json().catch(() => ({}));
    if (b.web) return j({ ok: true });
    const ipHash = await sha256hex((req.headers.get("cf-connecting-ip") || "") + (req.headers.get("user-agent") || ""));
    const recientes = await db.prepare("SELECT COUNT(*) AS n FROM muestras WHERE ip_hash = ? AND created_at > datetime('now', '-1 hour')").bind(ipHash).first();
    if ((recientes?.n || 0) >= 5) return err("Demasiadas solicitudes desde esta conexión — prueba más tarde", 429);
    const nombre = String(b.nombre || "").trim();
    const email = String(b.email || "").trim().toLowerCase();
    const marca = String(b.marca || "").trim();
    const inputs = normalizaMuestraInputs(b.inputs);
    if (nombre.length < 2 || nombre.length > 80 || marca.length < 2 || marca.length > 120) return err("Nombre y nicho son obligatorios");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 160) return err("Email no válido");
    if (!inputs.perfil || !inputs.oferta || !inputs.audiencia || !inputs.cta) return err("Completa perfil, oferta, audiencia y CTA");
    if (!["visibilidad", "contacto", "llamada", "venta"].includes(inputs.objetivo)) return err("Elige un objetivo válido");
    const ya = await db.prepare("SELECT id FROM muestras WHERE lower(email) = lower(?)").bind(email).first();
    if (ya) return j({ ok: true, dedupe: true });
    const token = randHex(12);
    const utms = [b.utm_source, b.utm_medium, b.utm_campaign, b.utm_content].map(x => String(x || "").trim().slice(0, 60));
    await db.prepare(
      `INSERT INTO muestras (token, email, nombre, marca, inputs, ip_hash, utm_source, utm_medium, utm_campaign, utm_content)
       VALUES (?,?,?,?,?,?,?,?,?,?)`
    ).bind(token, email, nombre, marca, JSON.stringify(inputs), ipHash, ...utms).run();
    if (!await db.prepare("SELECT 1 FROM leads WHERE lower(email) = lower(?)").bind(email).first()) {
      await db.prepare("INSERT INTO leads (nombre, email, marca, mensaje, status, origen, utm_source, utm_medium, utm_campaign, utm_content) VALUES (?,?,?,?,'recibida','muestra',?,?,?,?)")
        .bind(nombre, email, marca, "Muestra de playbook + 7 guiones · " + inputs.objetivo, ...utms).run();
    }
    ctx.waitUntil(sendLeadEmail(env, { tipo: "muestra", nombre, email, marca, mensaje: "Solicitud de muestra 7 guiones · " + inputs.objetivo, created_at: new Date().toISOString().slice(0, 16).replace("T", " ") }));
    return j({ ok: true, token });
  }

  // ---------- landings de campaña (VSL / guía / quiz / muestra / llamada) ----------
  if (method === "GET" && pathname === "/vsl/sistema") {
    return new Response(vslSistema(), { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
  }
  if (method === "GET" && pathname === "/vsl/demo") {
    return new Response(vslDemo(), { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
  }
  if (method === "GET" && pathname === "/vsl/rendimiento") {
    return new Response(vslRendimiento(), { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
  }
  if (method === "GET" && pathname === "/guia-mes") {
    return new Response(guiaPage(), { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
  }
  if (method === "GET" && pathname === "/diagnostico") {
    return new Response(diagnosticoPage(), { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
  }
  if (method === "GET" && pathname === "/muestra") {
    return new Response(muestraPage(), { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
  }
  const mMuestraPublica = method === "GET" && pathname.match(/^\/muestra\/([A-Za-z0-9]{7,64})$/);
  if (mMuestraPublica) {
    const m = await db.prepare("SELECT token, nombre, marca, estado, resultado FROM muestras WHERE token = ?").bind(mMuestraPublica[1]).first();
    const disponible = m && ["lista_para_enviar", "enviada"].includes(m.estado) && muestraResultadoListo(m.resultado || "{}");
    const html = disponible ? muestraEntregaPage(m) : muestraNoDisponiblePage();
    return new Response(html, { status: disponible ? 200 : 404, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
  }
  if (method === "GET" && pathname === "/vsl/llamada") {
    const cfg = await configGetAll(db, "setting_");
    return new Response(vslLlamada(String(cfg.setting_calendario || "")), { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
  }
  if (method === "GET" && pathname === "/recursos") {
    return new Response(recursosPage(), { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
  }
  if (method === "GET" && pathname.startsWith("/gracias/")) {
    const tipo = pathname.split("/")[2];
    if (!["sistema", "demo", "rendimiento", "guia", "quiz", "muestra", "llamada"].includes(tipo)) return err("No encontrado", 404);
    const track = await configGetAll(db, "track_");
    const setting = await configGetAll(db, "setting_");
    const guiaHtml = tipo === "guia" ? guiaContent() : "";
    return new Response(graciasPage({ tipo, pixelId: track.track_pixel_id || "", ga4Id: track.track_ga4_id || "", appointmentUrl: String(setting.setting_calendario || ""), guiaHtml }), { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
  }

  // ---------- páginas ----------
  if (method === "GET" && pathname === "/") {
    return new Response(landingPage(), { headers: { "content-type": "text/html; charset=utf-8" } });
  }
  if (method === "GET" && pathname === "/favicon.svg") return new Response(FAVICON_SVG, { headers: { "content-type": "image/svg+xml; charset=utf-8", "cache-control": "public, max-age=86400" } });
  if (method === "GET" && ICONS[pathname]) {
    const bytes = b64Bytes(ICONS[pathname][0]);
    return new Response(bytes, { headers: { "content-type": ICONS[pathname][1], "cache-control": "public, max-age=2592000", "content-length": String(bytes.length) } });
  }
  if (method === "GET" && pathname === "/site.webmanifest") return new Response(WEBMANIFEST, { headers: { "content-type": "application/manifest+json; charset=utf-8", "cache-control": "public, max-age=86400" } });
  if (method === "GET" && pathname === "/og.png") return new Response(ogBytes(), { headers: { "content-type": "image/png", "cache-control": "public, max-age=604800", "content-length": String(ogBytes().length) } });
  if (method === "GET" && pathname === "/robots.txt") return new Response(ROBOTS_TXT, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=86400" } });
  if (method === "GET" && pathname === "/sitemap.xml") return new Response(SITEMAP_XML, { headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=86400" } });
  if (method === "GET" && pathname === "/login") return new Response(loginPage(), { headers: { "content-type": "text/html; charset=utf-8" } });
  if (method === "GET" && pathname === "/privacidad") return new Response(privacyPage(), { headers: { "content-type": "text/html; charset=utf-8" } });
  if (method === "GET" && pathname === "/terminos") return new Response(termsPage(), { headers: { "content-type": "text/html; charset=utf-8" } });
  if (method === "GET" && pathname === "/borrado-datos") return new Response(borradoDatosPage(), { headers: { "content-type": "text/html; charset=utf-8" } });
  if (method === "GET" && pathname === "/delegar-redes-sociales") return new Response(delegarPage(), { headers: { "content-type": "text/html; charset=utf-8" } });
  if (method === "GET" && pathname === "/servicio-de-contenido-para-redes-sociales") return new Response(servicioPage(), { headers: { "content-type": "text/html; charset=utf-8" } });
  if (method === "GET" && pathname === "/app") {
    // Magic link: /app?token=<token de sesión> — valida, fija cookie y redirige limpio
    const tk = new URL(req.url).searchParams.get("token");
    if (tk) {
      const row = await db.prepare("SELECT subject, role FROM sessions WHERE token = ? AND exp > ? AND role = 'client'")
        .bind(tk, Math.floor(Date.now() / 1000)).first();
      if (row) {
        const res = new Response(null, { status: 302, headers: { location: "/app" } });
        res.headers.append("set-cookie", `${COOKIE}=${tk}; Path=/; HttpOnly; Secure; Max-Age=${60 * 60 * 24 * 30}; SameSite=Lax`);
        return res;
      }
    }
    const s = await requireRole(db, req, "client");
    if (!s) return new Response(null, { status: 302, headers: { location: "/login" } });
    return new Response(appPage(), { headers: { "content-type": "text/html; charset=utf-8" } });
  }
  if (method === "GET" && pathname === "/admin") {
    const tk = new URL(req.url).searchParams.get("token");
    if (tk) {
      const row = await db.prepare("SELECT subject, role FROM sessions WHERE token = ? AND exp > ? AND role = 'admin'")
        .bind(tk, Math.floor(Date.now() / 1000)).first();
      if (row) {
        const res = new Response(null, { status: 302, headers: { location: "/admin" } });
        res.headers.append("set-cookie", `${COOKIE}=${tk}; Path=/; HttpOnly; Secure; Max-Age=${60 * 60 * 24 * 30}; SameSite=Lax`);
        return res;
      }
    }
    const s = await requireRole(db, req, "admin");
    return new Response(s ? adminPage() : adminLoginPage(), { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
  }
  // ---------- webhook de Meta (F3): comentarios en tiempo real + callbacks de baja/borrado ----------
  // Las tres rutas van ANTES del guard genérico /api/ (el `if (pathname.startsWith("/api/"))` de más
  // abajo): si cayeran detrás, Meta recibiría 401 en todas y la app no pasaría revisión. GET es el
  // handshake del panel; POST firma X-Hub-Signature-256 en tiempo constante y solo ENCOLA (el envío
  // sigue en drainColaDM, cron n8n). Nada del flujo de campañas cambia: el webhook solo añade una
  // vía de ingesta instantánea junto al cron de 15 min, que queda como red de seguridad.
  if (method === "GET" && pathname === "/api/meta") {
    // Verificación del App Dashboard (port index.ts:34-37)
    const u = new URL(req.url);
    const ok = u.searchParams.get("hub.mode") === "subscribe" && u.searchParams.get("hub.verify_token") === env.META_VERIFY_TOKEN;
    return ok ? new Response(u.searchParams.get("hub.challenge") || "") : new Response("forbidden", { status: 403 });
  }
  if (method === "POST" && pathname === "/api/meta") {
    const raw = await req.text();
    if (!env.META_APP_SECRET) return err("Webhook no configurado", 503);
    const sig = req.headers.get("X-Hub-Signature-256") || "";
    // OJO: el hmacHex del worker es hmacHex(env, msg) y firma con env.SOCIAL_KEY. Llamarlo con un
    // string como primer argumento haría env.SOCIAL_KEY === undefined y la clave caería al literal
    // público «contentfuel-local»: todo evento real daría 401 y un signed_request forjado pasaría.
    // Por eso se firma con hmacHexCon(secret, msg), que recibe el secreto explícito.
    const expected = await hmacHexCon(env.META_APP_SECRET, raw);
    const got = sig.startsWith("sha256=") ? sig.slice(7) : "";
    let diff = got.length === expected.length ? 0 : 1;
    if (!diff) for (let i = 0; i < got.length; i++) diff |= got.charCodeAt(i) ^ expected.charCodeAt(i);
    if (diff) return new Response("bad signature", { status: 401 }); // comparación en tiempo constante: port meta.ts:250-258
    const payload = JSON.parse(raw); // body ya validado por firma; si Meta mandase basura, el catch global devuelve 500 y Meta reintenta
    // parseo de comentarios (port meta.ts:487-501): object=instagram, entry[].changes[].field=comments
    const p = payload || {};
    if (p.object !== "instagram" || !Array.isArray(p.entry)) return new Response("ok");
    const porCuenta = new Map(); // client_id → [{id_externo, media_ref, autor, texto, comentario_ts}]
    for (const entry of p.entry) {
      const cuenta = await db.prepare("SELECT client_id, ig_user_id FROM social_accounts WHERE ig_user_id = ? AND platform = 'instagram' AND status = 'activa'").bind(String(entry.id || "")).first();
      if (!cuenta) continue; // cuenta que no gestionamos (o la propia app): ignorar
      for (const ch of entry.changes || []) {
        const v = ch.value || {};
        const id = v.id || v.comment_id;
        if ((ch.field !== "comments" && ch.field !== "live_comments") || !id || !v.from?.id || !v.text) continue;
        if (String(v.from.id) === String(entry.id)) continue; // comentarios propios (nuestras respuestas públicas futuras)
        const fila = porCuenta.get(cuenta.client_id) || [];
        fila.push({
          id_externo: String(id),
          media_ref: String(v.media?.id || ""),
          autor: v.from.username || "",
          texto: String(v.text).slice(0, 2000),
          comentario_ts: String(v.created_time || v.timestamp || "").slice(0, 19).replace("T", " "),
        });
        porCuenta.set(cuenta.client_id, fila);
      }
    }
    // F5 — respuestas del lead por DM (webhook de mensajes): hilo + ventana de 24 h + reencolado.
    // Port de parseWebhook (fewchat meta.ts:445+, solo kind inbound). El índice UNIQUE de mid
    // absorbe los reintentos de Meta; el reencolado es idempotente (mismo UPDATE que el POST manual).
    for (const entry of p.entry) {
      const cuenta = await db.prepare("SELECT client_id, ig_user_id FROM social_accounts WHERE ig_user_id = ? AND platform = 'instagram' AND status = 'activa'").bind(String(entry.id || "")).first();
      if (!cuenta) continue;
      const eventos = [];
      if (Array.isArray(entry.messaging)) eventos.push(...entry.messaging);
      for (const ch of entry.changes || []) {
        if (ch.field === "messages" || ch.field === "message") eventos.push(ch.value || {});
      }
      for (const ev of eventos) {
        const m = ev.message || {};
        const mid = String(m.mid || "");
        const texto = String(m.text || "").slice(0, 2000);
        if (!mid || !texto || m.is_echo || m.is_deleted || m.is_unsupported) continue; // solo inbound con texto
        const igsid = String((ev.sender && ev.sender.id) || "");
        if (!igsid || igsid === String(entry.id)) continue; // eco/mensaje propio: no es respuesta del lead
        const inter = await db.prepare(
          "SELECT id, client_id, campana_id FROM campana_interacciones WHERE client_id = ? AND igsid = ? ORDER BY id DESC LIMIT 1"
        ).bind(cuenta.client_id, igsid).first();
        if (!inter) continue; // respuesta de alguien sin interacción viva: no hay hilo donde colgarla
        await db.prepare(
          "INSERT OR IGNORE INTO dm_mensajes (interaccion_id, client_id, direccion, texto, mid, origen) VALUES (?,?,'in',?,?,'meta')"
        ).bind(inter.id, inter.client_id, texto, mid).run();
        await db.prepare(
          "UPDATE campana_interacciones SET apertura_respondida = COALESCE(NULLIF(apertura_respondida,''), datetime('now')) WHERE id = ?"
        ).bind(inter.id).run();
        const setting = await encolarSetting(db, inter, mid, texto);
        if (!setting) await db.prepare(
          "UPDATE campana_interacciones SET estado = 'encolada', prox_intento = datetime('now') WHERE id = ? AND apertura_enviada = 1 AND estado = 'pendiente'"
        ).bind(inter.id).run();
      }
    }
    const resumen = [];
    for (const [clientId, items] of porCuenta) {
      const camp = await procesarCampañas(db, env, clientId, items); // encola; nada se envía aquí (fast path barato)
      resumen.push({ client_id: clientId, nuevas: camp.nuevas });
    }
    return new Response("ok"); // 200 SIEMPRE: un error no-2xx hace que Meta reintente en bucle
  }
  // Callbacks de baja y borrado de datos (requisito de Meta; port index.ts:269-283 y meta.ts:262-275).
  // Mismo orden crítico que el webhook: ANTES del guard /api/ o Meta recibe 401.
  if ((pathname === "/api/meta/deauthorize" || pathname === "/api/meta/data-deletion") && method === "POST") {
    const form = await req.formData().catch(() => null);
    const sr = form ? String(form.get("signed_request") || "") : null;
    const live = await parseSignedRequest(env.META_APP_SECRET, sr);
    if (!live) return new Response("bad signed_request", { status: 400 });
    // baja real: desconectar la cuenta IG del cliente propietario de ese user_id
    const sa = await db.prepare("SELECT client_id FROM social_accounts WHERE ig_user_id = ? AND platform = 'instagram'").bind(live.user_id).first();
    if (sa) await db.prepare("UPDATE social_accounts SET status = 'caducada', updated_at = datetime('now') WHERE client_id = ? AND platform = 'instagram'").bind(sa.client_id).run();
    if (pathname === "/api/meta/deauthorize") return new Response("ok");
    const code = crypto.randomUUID();
    return Response.json({ url: `${env.PUBLIC_BASE}/borrado-datos?code=${code}`, confirmation_code: code });
  }
  // C7.1 — salud que mira algo (antes solo {ok,time,r2}, sin tocar D1; verificacion-07).
  // Sirve al cuidador de n8n: si D1 falla, el try global devuelve 500 y el cuidador lo ve.
  if (method === "GET" && pathname === "/api/health") {
    const t = await db.prepare("SELECT COUNT(*) AS n FROM sqlite_master WHERE type = 'table' AND name IN ('campana_interacciones','dm_mensajes','audiencia_cursor','audiencia_cliente','magnet_leads','setting_flujos','_migraciones')").first();
    const cola = await db.prepare("SELECT COUNT(*) AS n FROM campana_interacciones WHERE estado = 'encolada'").first().catch(() => null);
    const fallidas = await db.prepare("SELECT COUNT(*) AS n FROM campana_interacciones WHERE estado = 'error'").first().catch(() => null);
    const dmOn = await db.prepare("SELECT value FROM app_config WHERE key = 'dm_enabled'").first().catch(() => null);
    // clientes atrasados (>2 h sin lectura): por cliente, no global — un cliente desatendido se ve.
    const atras = await db.prepare(
      `SELECT COUNT(*) AS n FROM clients c JOIN social_accounts s ON s.client_id = c.id AND s.platform='instagram' AND s.status='activa'
       LEFT JOIN audiencia_cliente a ON a.client_id = c.id
       WHERE c.status='active' AND (a.ultima_lectura IS NULL OR a.ultima_lectura < datetime('now','-2 hours'))`
    ).first().catch(() => null);
    return j({ ok: true, time: new Date().toISOString(), r2: !!env.DROPS, tablas_minichat: t?.n || 0,
               cola_pendientes: cola?.n ?? null, fallidas: fallidas?.n ?? null, dm_activo: dmOn?.value === "1",
               clientes_atrasados: atras?.n ?? null });
  }

  // ---------- auth cliente ----------
  if (method === "POST" && pathname === "/api/login") {
    const { email, code } = await req.json().catch(() => ({}));
    if (!email || !code) return err("Email y código obligatorios");
    const c = await db.prepare("SELECT id FROM clients WHERE lower(email) = lower(?) AND status = 'active'").bind(String(email).trim()).first();
    if (!c) return err("Credenciales incorrectas", 401);
    const h = await sha256hex(String(code));
    const ok = await db.prepare("SELECT id FROM clients WHERE id = ? AND code_hash = ?").bind(c.id, h).first();
    if (!ok) return err("Credenciales incorrectas", 401);
    return createSession(db, `client:${c.id}`, "client");
  }
  if (method === "POST" && pathname === "/api/logout") {
    const t = cookies(req)[COOKIE];
    if (t) await db.prepare("DELETE FROM sessions WHERE token = ?").bind(t).run();
    const res = new Response(null, { status: 302, headers: { location: "/login" } });
    res.headers.append("set-cookie", `${COOKIE}=; Path=/; Max-Age=0`);
    return res;
  }

  // ---------- solicitud de llamada de cualificación (público, landing) ----------
  if (method === "POST" && pathname === "/api/lead") {
    const b = await req.json().catch(() => ({}));
    // honeypot: si el campo trampa viene relleno, responder OK sin guardar
    if (b.web) return j({ ok: true });
    const v = (x) => String(x ?? "").trim();
    const nombre = v(b.nombre), email = v(b.email), marca = v(b.marca);
    const telefono = v(b.telefono).slice(0, 40), instagram = v(b.instagram).slice(0, 60), mensaje = v(b.mensaje).slice(0, 1000);
    const origen = v(b.origen).slice(0, 40);
    const utms = [b.utm_source, b.utm_medium, b.utm_campaign, b.utm_content].map(x => v(x).slice(0, 60));
    if (nombre.length < 2 || nombre.length > 80 || marca.length < 2 || marca.length > 120) return err("Nombre y marca son obligatorios");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 120) return err("Email no válido");
    // rate limit: máximo 5 solicitudes por IP en la última hora
    const ipHash = await sha256hex((req.headers.get("cf-connecting-ip") || "") + (req.headers.get("user-agent") || ""));
    const recientes = await db.prepare("SELECT COUNT(*) AS n FROM leads WHERE ip_hash = ? AND created_at > datetime('now', '-1 hour')").bind(ipHash).first();
    if ((recientes?.n || 0) >= 5) return err("Demasiadas solicitudes desde esta conexión — prueba más tarde", 429);
    const r = await db.prepare(
      `INSERT INTO leads (nombre, email, telefono, marca, instagram, mensaje, ip_hash, status, origen, utm_source, utm_medium, utm_campaign, utm_content) VALUES (?,?,?,?,?,?,?, 'recibida', ?,?,?,?,?)`
    ).bind(nombre, email, telefono, marca, instagram, mensaje, ipHash, origen, ...utms).run();
    const sent = await sendLeadEmail(env, { tipo: origen, nombre, email, telefono, marca, instagram, mensaje, created_at: new Date().toISOString().slice(0, 16).replace("T", " ") });
    if (sent && r.meta?.last_row_id) await db.prepare("UPDATE leads SET email_sent = 1 WHERE id = ?").bind(r.meta.last_row_id).run();
    return j({ ok: true });
  }

  // ---------- hook n8n (API key, sin sesión) ----------
  if (method === "GET" && pathname === "/api/hooks/social-queue") {
    if (req.headers.get("x-api-key") !== env.N8N_KEY) return err("No autorizado", 401);
    const today = madridToday();
    const { results } = await db.prepare(
      `SELECT p.id AS piece_id, p.client_id, p.caption, p.title, p.day, p.format,
              c.name AS client_name, s.ig_user_id, s.token_enc
       FROM pieces p
       JOIN social_accounts s ON s.client_id = p.client_id AND s.platform = 'instagram' AND s.status = 'activa'
       JOIN clients c ON c.id = p.client_id
       WHERE p.status = 'scheduled' AND p.day <= ?
         AND NOT EXISTS (SELECT 1 FROM social_posts sp WHERE sp.piece_id = p.id AND sp.status IN ('queued','published'))
       ORDER BY p.day LIMIT 20`
    ).bind(today).all();
    const out = [];
    for (const q of results) {
      const toma = await db.prepare(
        `SELECT a.r2_key, a.filename FROM assets a WHERE a.piece_id = ? ORDER BY a.id DESC LIMIT 1`
      ).bind(q.piece_id).first();
      if (!toma) continue;
      out.push({
        piece_id: q.piece_id, client_name: q.client_name, ig_user_id: q.ig_user_id,
        token: await decryptToken(env, q.token_enc),
        video_url: `${env.PUBLIC_BASE}/media/${toma.r2_key}`,
        caption: (q.caption || q.title).slice(0, 2200),
        is_webm: /\.webm$/i.test(toma.filename),
      });
    }
    return j({ queue: out });
  }
  if (method === "POST" && pathname === "/api/hooks/social-posted") {
    if (req.headers.get("x-api-key") !== env.N8N_KEY) return err("No autorizado", 401);
    const b = await req.json().catch(() => ({}));
    if (!b.piece_id) return err("piece_id obligatorio");
    await db.prepare(
      `INSERT INTO social_posts (piece_id, client_id, ig_media_id, permalink, status, error, posted_at)
       VALUES (?,?,?,?,?,?, datetime('now'))
       ON CONFLICT(piece_id) DO UPDATE SET ig_media_id = excluded.ig_media_id,
         permalink = excluded.permalink, status = excluded.status, error = excluded.error,
         posted_at = excluded.posted_at`
    ).bind(Number(b.piece_id), Number(b.client_id || 0), b.ig_media_id || "", b.permalink || "", b.ok === false ? "failed" : "published", b.error || "").run();
    if (b.ok !== false) {
      const q = await db.prepare("SELECT client_id FROM social_posts WHERE piece_id = ?").bind(Number(b.piece_id)).first();
      if (q) {
        await db.prepare("UPDATE pieces SET status = 'published', updated_at = datetime('now') WHERE id = ?").bind(Number(b.piece_id)).run();
        const p = await db.prepare("SELECT title FROM pieces WHERE id = ?").bind(Number(b.piece_id)).first();
        await aviso(db, q.client_id, Number(b.piece_id), "¡Tu pieza «" + (p ? p.title : "") + "» ya está publicada en Instagram!");
      }
    }
    return j({ ok: true });
  }
  // ---------- hooks n8n YouTube long-form (F4; ramas yt independientes — el publisher IG NO se toca) ----------
  // Elección documentada (SOP-YOUTUBE-CONEXION.md): la cola es el "encolado" — una yt_long pasa a
  // scheduled y aparece aquí (mismo patrón que social-queue); n8n llama a yt-run por pieza y el
  // upload CORRE DENTRO del worker (ytUpload), que tiene R2 + token. El run por HTTP evita el límite
  // de 30s post-respuesta de waitUntil para vídeos grandes.
  if (method === "GET" && pathname === "/api/hooks/yt-queue") {
    if (req.headers.get("x-api-key") !== env.N8N_KEY) return err("No autorizado", 401);
    // scheduled O published-sin-video (si el día pasó y el lazy la marcó published antes de subir,
    // la pieza no se pierde de la cola)
    const { results } = await db.prepare(
      `SELECT p.id AS piece_id, p.client_id, p.title, p.day, c.name AS client_name, c.slug
       FROM pieces p
       JOIN social_accounts s ON s.client_id = p.client_id AND s.platform = 'youtube' AND s.status = 'activa'
       JOIN clients c ON c.id = p.client_id
       WHERE p.status IN ('scheduled','published') AND p.format = 'yt_long' AND (p.yt_video_id IS NULL OR p.yt_video_id = '')
       ORDER BY p.day LIMIT 10`
    ).all();
    const out = [];
    for (const q of results) {
      const toma = await db.prepare("SELECT r2_key, filename FROM assets WHERE piece_id = ? ORDER BY id DESC LIMIT 1").bind(q.piece_id).first();
      if (!toma) continue; // sin toma en R2 no hay nada que subir (se reencolará cuando la haya)
      out.push({
        piece_id: q.piece_id, client_name: q.client_name, slug: q.slug, title: q.title, day: q.day,
        video_url: `${env.PUBLIC_BASE}/media/${toma.r2_key}`, filename: toma.filename,
      });
    }
    return j({ queue: out });
  }
  if (method === "POST" && pathname === "/api/hooks/yt-run") {
    if (req.headers.get("x-api-key") !== env.N8N_KEY) return err("No autorizado", 401);
    const b = await req.json().catch(() => ({}));
    const pieceId = Number(b.piece_id);
    if (!pieceId) return err("piece_id obligatorio");
    const p = await db.prepare("SELECT client_id FROM pieces WHERE id = ?").bind(pieceId).first();
    if (!p) return err("Pieza no encontrada", 404);
    const r = await ytUpload(db, env, p.client_id, pieceId);
    if (r.error) return err(r.error, r.status || 502);
    return j(r);
  }
  if (method === "GET" && pathname === "/api/hooks/social-insights") {
    if (req.headers.get("x-api-key") !== env.N8N_KEY) return err("No autorizado", 401);
    const { results } = await db.prepare(
      `SELECT sp.piece_id, sp.ig_media_id, sp.client_id, s.token_enc, s.ig_user_id
       FROM social_posts sp
       JOIN social_accounts s ON s.client_id = sp.client_id AND s.platform = 'instagram' AND s.status = 'activa'
       WHERE sp.status = 'published' AND sp.ig_media_id != '' AND sp.posted_at >= datetime('now', '-30 days')
       ORDER BY sp.id LIMIT 50`
    ).all();
    const out = [];
    for (const r of results) out.push({ piece_id: r.piece_id, ig_media_id: r.ig_media_id, ig_user_id: r.ig_user_id, token: await decryptToken(env, r.token_enc) });
    return j({ posts: out });
  }
  // 2026-10-08 — «Qué pide tu audiencia» (comentarios; DMs fase 2): cola de lectura para el cron
  // n8n. Por cliente con cuenta IG activa: token desencriptado + media a leer (últimos 25 de SU
  // cuenta + los posts que publicamos nosotros), con comments_count para saltar los vacíos.
  if (method === "GET" && pathname === "/api/hooks/audiencia-cola") {
    if (req.headers.get("x-api-key") !== env.N8N_KEY) return err("No autorizado", 401);
    // F2: retirado por defecto — este endpoint entregaba el token descifrado a n8n y rompía la
    // promesa «el token no sale del Worker». El rollback puntual se hace con
    // app_config.legacy_audiencia_cola = '1' (ver 03-CAMBIOS-EXACTOS §C2.2).
    const legacy = await db.prepare("SELECT value FROM app_config WHERE key = 'legacy_audiencia_cola'").first();
    if (!legacy || legacy.value !== "1") return err("Endpoint retirado — la lectura de audiencia la hace POST /api/hooks/audiencia-run", 410);
    const { results } = await db.prepare(
      `SELECT c.id AS client_id, c.name, s.token_enc, s.ig_user_id, s.username
       FROM clients c JOIN social_accounts s ON s.client_id = c.id AND s.platform = 'instagram' AND s.status = 'activa'
       WHERE c.status = 'active' ORDER BY c.id`
    ).all();
    const clientes = [];
    for (const r of results || []) {
      const token = await decryptToken(env, r.token_enc);
      const media = new Map();
      const sp = await db.prepare(
        "SELECT ig_media_id FROM social_posts WHERE client_id = ? AND ig_media_id != '' AND status = 'published' ORDER BY id DESC LIMIT 25"
      ).bind(r.client_id).all();
      for (const p of sp.results || []) if (p.ig_media_id && !media.has(p.ig_media_id)) media.set(p.ig_media_id, { ig_media_id: p.ig_media_id, origen: "publicado", comments_count: -1 });
      // últimos media de su propia cuenta (la comunidad vive ahí, no solo en lo que publicamos)
      const rMedia = await sfFetch(`https://graph.instagram.com/v21.0/me/media?fields=id,timestamp,comments_count&limit=25&access_token=${encodeURIComponent(token)}`)
        .then((x) => x.json()).catch(() => null);
      let aviso = "";
      if (!rMedia || rMedia.error) {
        // token caducado o sin permisos → la cuenta queda marcada para reconectar en Conexiones
        aviso = "token IG sin acceso — reconectar la cuenta (Conexiones)";
        await db.prepare("UPDATE social_accounts SET status = 'caducada', updated_at = datetime('now') WHERE client_id = ? AND platform = 'instagram'").bind(r.client_id).run();
      }
      for (const m of (rMedia && rMedia.data) || []) {
        const cur = media.get(m.id);
        if (cur) cur.comments_count = m.comments_count || 0;
        else media.set(m.id, { ig_media_id: m.id, origen: "cuenta", comments_count: m.comments_count || 0 });
      }
      clientes.push({ client_id: r.client_id, nombre: r.name, username: r.username || "", token, aviso, media: [...media.values()] });
    }
    return j({ clientes });
  }
  // F2 — lectura de audiencia en el Worker (el token no sale de aquí). Rotación: cada pase empieza
  // por el cliente siguiente al último leído, así con 4+ clientes ninguno queda desatendido (un
  // ORDER BY id LIMIT 3 sin cursor dejaba fuera a los últimos).
  if (method === "POST" && pathname === "/api/hooks/audiencia-run") {
    if (req.headers.get("x-api-key") !== env.N8N_KEY) return err("No autorizado", 401);
    const { results: todos } = await db.prepare(
      `SELECT c.id AS client_id, s.token_enc FROM clients c
       JOIN social_accounts s ON s.client_id = c.id AND s.platform = 'instagram' AND s.status = 'activa'
       WHERE c.status = 'active' ORDER BY c.id`
    ).all();
    const lista = todos || [];
    if (!lista.length) return j({ ok: true, resumen: [] });
    const ult = await db.prepare("SELECT value FROM app_config WHERE key = 'audiencia_rotacion'").first();
    const desde = Number(ult?.value || 0);
    const orden = [...lista.filter((c) => c.client_id > desde), ...lista.filter((c) => c.client_id <= desde)].slice(0, 3);
    const resumen = [];
    for (const r of orden) {
      const token = await decryptToken(env, r.token_enc);
      const x = await leerAudienciaCliente(db, env, r.client_id, token).catch((e) => ({ ok: false, fatal: false, error: String(e).slice(0, 200) }));
      if (x.ok && x.comentarios.length) await procesarCampañas(db, env, r.client_id, x.comentarios);
      if (!x.ok && x.error) await db.prepare(
        `INSERT INTO audiencia_cliente (client_id, ultima_lectura, ultimo_error) VALUES (?, '', ?)
         ON CONFLICT(client_id) DO UPDATE SET ultimo_error = excluded.ultimo_error`
      ).bind(r.client_id, x.error).run();
      resumen.push({ client_id: r.client_id, ok: !!x.ok, fatal: !!x.fatal, leidos: x.leidos || 0, caducados: x.caducados || 0, señales: x.señales || 0, error: x.error || "" });
    }
    await configSet(db, "audiencia_rotacion", String(orden[orden.length - 1].client_id));
    return j({ ok: true, resumen });
  }
  // C7.2 — aviso genérico para el cuidador (tabla avisos ya existe; aviso() en worker.js:298).
  // client_id = 0 cuando el aviso es global (la columna es NOT NULL, así que no puede ir NULL).
  if (method === "POST" && pathname === "/api/hooks/avisar") {
    if (req.headers.get("x-api-key") !== env.N8N_KEY) return err("No autorizado", 401);
    const b = await req.json().catch(() => ({}));
    const texto = String(b.texto || "").slice(0, 500);
    if (!texto) return err("texto obligatorio");
    await aviso(db, Number(b.client_id) || 0, null, texto);
    return j({ ok: true });
  }
  // F2 — renovación del token de IG (infra-05/seguridad-10). Renueva los que caducan en <14 días;
  // IG long-lived se renueva con ig_refresh_token y no pierde validez. Lo dispara el cron de F7.
  if (method === "POST" && pathname === "/api/hooks/token-refresh") {
    if (req.headers.get("x-api-key") !== env.N8N_KEY) return err("No autorizado", 401);
    const { results } = await db.prepare(
      `SELECT client_id, token_enc FROM social_accounts WHERE platform = 'instagram' AND status = 'activa'
         AND token_exp != '' AND token_exp <= datetime('now', '+14 days')`
    ).all();
    const hechos = [];
    for (const r of results || []) {
      const token = await decryptToken(env, r.token_enc);
      const x = await sfFetch(`https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token&access_token=${encodeURIComponent(token)}`)
        .then((x) => x.json()).catch(() => null);
      if (x && x.access_token) {
        await db.prepare("UPDATE social_accounts SET token_enc = ?, token_exp = datetime('now', '+60 days'), updated_at = datetime('now') WHERE client_id = ? AND platform = 'instagram'")
          .bind(await encryptToken(env, x.access_token), r.client_id).run();
        hechos.push({ client_id: r.client_id, ok: true });
      } else hechos.push({ client_id: r.client_id, ok: false, error: (x && x.error && x.error.message) || "sin respuesta" });
    }
    return j({ ok: true, revisadas: (results || []).length, hechos });
  }
  // POST /api/hooks/audiencia {client_id, items:[{id_externo, media_ref?, autor?, texto, likes?, publicado_ts?}]}
  // ingesta idempotente (UNIQUE client_id+fuente+id_externo → INSERT OR IGNORE). Máx 500 por POST.
  if (method === "POST" && pathname === "/api/hooks/audiencia") {
    if (req.headers.get("x-api-key") !== env.N8N_KEY) return err("No autorizado", 401);
    const b = await req.json().catch(() => ({}));
    const clientId = Number(b.client_id);
    const items = Array.isArray(b.items) ? b.items.slice(0, 500) : null;
    if (!clientId || !items) return err("client_id y items[] obligatorios");
    let nuevas = 0;
    for (const it of items) {
      const idExt = String(it.id_externo ?? "").trim().slice(0, 120);
      const texto = String(it.texto ?? "").trim().slice(0, 2000);
      if (!idExt || !texto) continue;
      const r = await db.prepare(
        "INSERT OR IGNORE INTO audiencia_senales (client_id, fuente, id_externo, media_ref, autor, texto, likes, publicado_ts) VALUES (?,?,?,?,?,?,?,?)"
      ).bind(clientId, "comment", idExt, String(it.media_ref ?? "").slice(0, 120), String(it.autor ?? "").slice(0, 120), texto,
             Number(it.likes) || 0, String(it.publicado_ts ?? "").slice(0, 40)).run();
      if (r.meta && r.meta.changes) nuevas += 1;
    }
    // mini-chat: keywords de campañas activas en estos comentarios (interacciones + autoenvío)
    const camp = await procesarCampañas(db, env, clientId, items);
    return j({ ok: true, nuevas, total: items.length, campanas: camp });
  }
  // Cron de envío: n8n lo dispara cada 5 min. El Worker hace TODO (el token NUNCA sale del worker:
  // arreglo directo de infra-04/seguridad-02 — hoy /api/hooks/audiencia-cola entrega el token descifrado).
  if (method === "POST" && pathname === "/api/hooks/dm-run") {
    if (req.headers.get("x-api-key") !== env.N8N_KEY) return err("No autorizado", 401);
    const setting = await procesarSettingInbox(db, env, {
      vars: settingVarsDe, reply: settingReply,
      send: async (db, env, clientId, igsid, texto) => {
        const sa = await db.prepare("SELECT token_enc, ig_user_id FROM social_accounts WHERE client_id=? AND platform='instagram' AND status='activa'").bind(clientId).first();
        if (!sa?.ig_user_id) return { ok: false, error: "Instagram no conectado" };
        return enviarDMig(env, await decryptToken(env, sa.token_enc), sa.ig_user_id, igsid, texto);
      }
    });
    const { results: clientes } = await db.prepare(
      `SELECT DISTINCT i.client_id FROM campana_interacciones i
       JOIN social_accounts s ON s.client_id = i.client_id AND s.platform = 'instagram' AND s.status = 'activa'
       WHERE i.estado = 'encolada'
          OR (i.followup_estado = 'pendiente' AND i.followup_due != '' AND i.followup_due <= datetime('now'))
       ORDER BY i.client_id LIMIT 3`
    ).all();
    const resumen = [];
    for (const c of clientes || []) {
      resumen.push({ client_id: c.client_id, ...(await drainColaDM(db, env, c.client_id)), followups: await procesarFollowups(db, env, c.client_id) });
    }
    const pend = await db.prepare("SELECT COUNT(*) AS n FROM campana_interacciones WHERE estado = 'encolada'").first();
    const fallidas = await db.prepare("SELECT COUNT(*) AS n FROM campana_interacciones WHERE estado = 'error'").first();
    return j({ ok: true, resumen, setting, pendientes: pend?.n || 0, fallidas: fallidas?.n || 0 });
  }
  if (method === "POST" && pathname === "/api/hooks/metrics") {
    if (req.headers.get("x-api-key") !== env.N8N_KEY) return err("No autorizado", 401);
    const b = await req.json().catch(() => ({}));
    if (!b.piece_id) return err("piece_id obligatorio");
    // saves/avg_watch_ms: NULL cuando no llegan (el score renormaliza; la próxima pasada las trae)
    await db.prepare("INSERT INTO metrics (piece_id, views, likes, comments, shares, reach, saves, avg_watch_ms) VALUES (?,?,?,?,?,?,?,?)")
      .bind(Number(b.piece_id), b.views || 0, b.likes || 0, b.comments || 0, b.shares || 0, b.reach || 0,
            b.saves === undefined || b.saves === null ? null : Number(b.saves) || 0,
            b.avg_watch_ms === undefined || b.avg_watch_ms === null ? null : Number(b.avg_watch_ms) || 0).run();
    await db.prepare("UPDATE pieces SET status = 'published', updated_at = datetime('now') WHERE id = ? AND status IN ('planned','grabado','editing','scheduled')").bind(Number(b.piece_id)).run();
    return j({ ok: true });
  }
  if (method === "POST" && pathname === "/api/hooks/media") {
    if (req.headers.get("x-api-key") !== env.N8N_KEY) return err("No autorizado", 401);
    if (!env.DROPS) return err("R2 no disponible", 503);
    const form = await req.formData();
    const file = form.get("file");
    const pieceId = Number(form.get("pieceId"));
    if (!file || typeof file === "string" || !pieceId) return err("Archivo y pieceId obligatorios");
    const p = await db.prepare("SELECT id, day, client_id, title, video_ref FROM pieces WHERE id = ?").bind(pieceId).first();
    if (!p) return err("Pieza no encontrada", 404);
    const slug = (await db.prepare("SELECT slug FROM clients WHERE id = ?").bind(p.client_id).first()).slug;
    const ext = (file.name.match(/\.([a-z0-9]+)$/i) || [, "mp4"])[1].toLowerCase();
    // T6.1: nuevas tomas → SLUG_CF_NNNN_Tn.ext y carpeta <slug>/CF_NNNN/ (ver canonRef arriba)
    const ref = canonRef(p.video_ref, pieceId);
    const nToma = await nextTakeN(db, env, pieceId, slug, ref, ext);
    const nombreToma = `${slug.toUpperCase()}_${ref}_T${nToma}.${ext}`;
    const key = `${slug}/${ref}/${nombreToma}`;
    await env.DROPS.put(key, file.stream(), { httpMetadata: { contentType: "video/mp4" } });
    await db.prepare("INSERT INTO assets (piece_id, client_id, r2_key, filename, size) VALUES (?,?,?,?,?)")
      .bind(pieceId, p.client_id, key, nombreToma, file.size).run();
    return j({ ok: true, asset_key: key, filename: nombreToma, size: file.size });
  }
  if (method === "GET" && pathname === "/api/hooks/transcode-queue") {
    if (req.headers.get("x-api-key") !== env.N8N_KEY) return err("No autorizado", 401);
    const { results } = await db.prepare(
      `SELECT a.id AS take_id, a.piece_id, a.client_id, a.r2_key, a.filename, c.slug
       FROM assets a JOIN clients c ON c.id = a.client_id
       WHERE LOWER(a.filename) NOT LIKE '%.mp4'
       ORDER BY a.id DESC LIMIT 20`
    ).all();
    return j({ takes: (results || []).map((r) => ({
      take_id: r.take_id, piece_id: r.piece_id,
      download_url: `${env.PUBLIC_BASE}/media/${r.r2_key}`,
      is_webm: /\.webm$/i.test(r.filename),
    })) });
  }
  if (method === "DELETE" && pathname.match(/^\/api\/hooks\/take\/\d+$/)) {
    if (req.headers.get("x-api-key") !== env.N8N_KEY) return err("No autorizado", 401);
    const tid = Number(pathname.split("/").pop());
    const row = await db.prepare("SELECT id, r2_key FROM assets WHERE id = ?").bind(tid).first();
    if (!row) return err("No encontrada", 404);
    if (env.DROPS) await env.DROPS.delete(row.r2_key);
    await db.prepare("DELETE FROM assets WHERE id = ?").bind(tid).run();
    return j({ ok: true });
  }
  if (method === "GET" && pathname === "/api/hooks/avisos") {
    if (req.headers.get("x-api-key") !== env.N8N_KEY) return err("No autorizado", 401);
    const { results } = await db.prepare(
      `SELECT a.id, a.texto, a.created_at, c.name AS client_name, c.contacto
       FROM avisos a JOIN clients c ON c.id = a.client_id WHERE a.status = 'pendiente' ORDER BY a.id LIMIT 50`
    ).all();
    return j({ avisos: results });
  }
  if (method === "POST" && pathname === "/api/hooks/avisos-marcar") {
    if (req.headers.get("x-api-key") !== env.N8N_KEY) return err("No autorizado", 401);
    const b = await req.json().catch(() => ({}));
    if (!Array.isArray(b.ids) || !b.ids.length) return err("ids[] obligatorio");
    for (const i of b.ids) await db.prepare("UPDATE avisos SET status = 'enviado' WHERE id = ?").bind(Number(i)).run();
    return j({ ok: true, marcados: b.ids.length });
  }
  if (method === "GET" && pathname === "/api/hooks/pending-drops") {
    if (req.headers.get("x-api-key") !== env.N8N_KEY) return err("No autorizado", 401);
    // T6.7 (fase F): cada drop lleva además el style_proposal del cliente (texto tal cual está en la
    // columna, el brief de la task ClickUp lo usa) y el title/stage de la pieza. Añade campos al shape
    // anterior — no quita ni renombra nada (consumidores n8n/watcher compatibles).
    const { results } = await db.prepare(
      `SELECT a.id, a.piece_id, a.r2_key, a.filename, a.size, a.uploaded_at, c.name AS client_name, c.slug,
              p.day, p.title, p.format, p.stage, p.status AS piece_status, c.style_proposal
       FROM assets a JOIN clients c ON c.id = a.client_id JOIN pieces p ON p.id = a.piece_id
       ORDER BY a.id DESC LIMIT 50`
    ).all();
    return j({ drops: results });
  }

  // T6.8 (fase F) — la cadena NAS/ClickUp (Miguel pasa la task a «in progress») fuerza «en edición»
  // en caliente, sin esperar el lazy por fecha de /api/plan. Body: { client_id, video_ref }.
  // video_ref se acepta en ambos formatos (CF_NNNN nuevo y CF-NNNN de piezas anteriores a la fase F).
  // No rebaja piezas ya scheduled/published (el hook llega tarde, no deshace la publicación).
  if (method === "POST" && pathname === "/api/hooks/editing") {
    if (req.headers.get("x-api-key") !== env.N8N_KEY) return err("No autorizado", 401);
    const b = await req.json().catch(() => ({}));
    const clientId = Number(b.client_id);
    const videoRef = String(b.video_ref || "").trim().toUpperCase();
    if (!clientId || !videoRef) return err("client_id y video_ref obligatorios");
    const c = await db.prepare("SELECT id FROM clients WHERE id = ?").bind(clientId).first();
    if (!c) return err("Cliente no encontrado", 404);
    const p = await db.prepare(
      `SELECT id, status FROM pieces WHERE client_id = ? AND (video_ref = ? OR REPLACE(video_ref, '-', '_') = ?)`
    ).bind(clientId, videoRef, videoRef.replace(/-/g, "_")).first();
    if (!p) return err("Pieza no encontrada para ese video_ref", 404);
    if (p.status === "scheduled" || p.status === "published") {
      return j({ ok: false, piece_id: p.id, status: p.status, changed: false, motivo: "la pieza ya pasó de edición" });
    }
    if (p.status !== "editing") {
      await db.prepare("UPDATE pieces SET status = 'editing', updated_at = datetime('now') WHERE id = ?").bind(p.id).run();
    }
    return j({ ok: true, piece_id: p.id, status: "editing", changed: p.status !== "editing" });
  }

  // T3.1/T3.2 — hook del agente investigador: propone 3 referentes fiables + mapa de 5 del nicho
  // (decisión 30-09); Pablo valida en /admin. Estados: '' / 'propuesta' / 'aprobada'.
  if (method === "POST" && pathname === "/api/hooks/referentes-propuesta") {
    if (req.headers.get("x-api-key") !== env.N8N_KEY) return err("No autorizado", 401);
    const b = await req.json().catch(() => ({}));
    const clientId = Number(b.client_id);
    if (!clientId) return err("client_id obligatorio");
    const c = await db.prepare("SELECT id FROM clients WHERE id = ?").bind(clientId).first();
    if (!c) return err("Cliente no encontrado", 404);
    const nr = normReferentes(b);
    if (nr.error) return err(nr.error);
    const json = JSON.stringify({ ...nr.ok, updated_at: new Date().toISOString().slice(0, 19).replace("T", " ") });
    await db.prepare("UPDATE clients SET referentes_propuestos = ?, referentes_estado = 'propuesta' WHERE id = ?")
      .bind(json.slice(0, 100000), clientId).run();
    return j({ ok: true, estado: "propuesta", fiables: nr.ok.fiables.length, mapa: nr.ok.mapa.length });
  }

  // T2.1/T2.2 — hook del agente de ficha: propone {columna: valor} para la ficha del cliente
  // (whitelist FICHA_COLS). NO toca el resto de la fila: guarda el JSON en ficha_propuesta y
  // ficha_estado='propuesta'; Pablo revisa en /admin y aplica (POST /api/admin/client/:id/ficha/aplicar).
  if (method === "POST" && pathname === "/api/hooks/ficha-propuesta") {
    if (req.headers.get("x-api-key") !== env.N8N_KEY) return err("No autorizado", 401);
    const b = await req.json().catch(() => ({}));
    const clientId = Number(b.client_id);
    if (!clientId) return err("client_id obligatorio");
    const c = await db.prepare("SELECT id FROM clients WHERE id = ?").bind(clientId).first();
    if (!c) return err("Cliente no encontrado", 404);
    const prop = b.propuesta;
    if (!prop || typeof prop !== "object" || Array.isArray(prop)) return err("propuesta obligatoria (objeto {columna: valor})");
    const claves = Object.keys(prop);
    if (!claves.length) return err("propuesta vacía");
    const fuera = claves.filter((k) => !FICHA_COLS.includes(k));
    if (fuera.length) return err("Columnas fuera de la whitelist: " + fuera.join(", "));
    const limpia = {};
    for (const k of claves) limpia[k] = String(prop[k] ?? "").slice(0, 100000);
    const json = JSON.stringify({ ...limpia, updated_at: new Date().toISOString().slice(0, 19).replace("T", " ") });
    await db.prepare("UPDATE clients SET ficha_propuesta = ?, ficha_estado = 'propuesta' WHERE id = ?")
      .bind(json.slice(0, 500000), clientId).run();
    return j({ ok: true, estado: "propuesta", columnas: claves.length });
  }

  // T7.1-T7.3 (fase G) — hook del watcher NAS: al arrastrar la versión a */3.*_APPROVED/*.mp4 el
  // watcher hace POST { client_slug, cf_id, version, file }. El PORTAL es la fuente de verdad:
  // valida cliente por slug y pieza por video_ref, y SOLO programa si la pieza tiene tomas
  // (REGLA: se postea solo lo grabado — el drag de APPROVED es la prueba de que existe toma).
  // T7.2: asigna el primer día L-V libre desde max(hoy, day actual de la pieza), ventana 30 días;
  // un día está ocupado si OTRA pieza del mismo cliente con status != 'published' cae en él.
  // T7.3: tras programar, resyncCal del cliente (patrón del guardado de plan).
  if (method === "POST" && pathname === "/api/hooks/approved") {
    if (req.headers.get("x-api-key") !== env.N8N_KEY) return err("No autorizado", 401);
    const b = await req.json().catch(() => ({}));
    const slug = String(b.client_slug || "").trim().toLowerCase();
    const cfId = String(b.cf_id || "").trim().toUpperCase().replace(/-/g, "_");
    if (!slug || !cfId) return err("client_slug y cf_id obligatorios");
    const c = await db.prepare("SELECT id, slug, kw_default FROM clients WHERE lower(slug) = ? AND status = 'active'").bind(slug).first();
    if (!c) return err("Cliente no encontrado", 404);
    // cf_id del watcher = CF_NNNN (piezas de fase F) — se acepta también el CF-NNNN antiguo,
    // normalizando el guión (mismo patrón que /api/hooks/editing)
    const p = await db.prepare(
      `SELECT id, day, status, title, video_ref FROM pieces WHERE client_id = ? AND (video_ref = ? OR REPLACE(video_ref, '-', '_') = ?)`
    ).bind(c.id, cfId, cfId).first();
    if (!p) return err("Pieza no encontrada para ese cf_id", 404);
    const toma = await db.prepare("SELECT id FROM assets WHERE piece_id = ? LIMIT 1").bind(p.id).first();
    if (!toma) return err("La pieza no tiene tomas grabadas — no se programa", 400);
    if (p.status === "scheduled" || p.status === "published") {
      // idempotente: el hook llega tarde, no reprograma ni deshace
      return j({ ok: false, piece_id: p.id, status: p.status, changed: false, motivo: "la pieza ya está " + p.status });
    }
    const today = madridToday();
    const base = p.day && p.day > today ? p.day : today;
    const { results: otras } = await db.prepare(
      `SELECT day, status FROM pieces WHERE client_id = ? AND id != ? AND day >= ? AND day <= date(?, '+30 days')`
    ).bind(c.id, p.id, base, base).all();
    const ocupadas = new Set((otras || []).filter((r) => r.status !== "published").map((r) => r.day));
    // UNIQUE(client_id, day) obliga a saltar TAMBIÉN días con pieza published (en la práctica no
    // existen: published implica day pasado, pero si ocurriera, el UPDATE no puede chocar)
    const bloqueadas = new Set((otras || []).map((r) => r.day));
    const d0 = new Date(base + "T00:00:00Z");
    let slot = null;
    for (let i = 0; i <= 30 && !slot; i++) {
      const dd = new Date(d0.getTime() + i * 86400000);
      const dow = dd.getUTCDay(); // 1=lunes … 5=viernes (patrón del reparto L-V de /api/admin/propose)
      if (dow < 1 || dow > 5) continue;
      const iso = dd.toISOString().slice(0, 10);
      if (ocupadas.has(iso) || bloqueadas.has(iso)) continue;
      slot = iso;
    }
    if (!slot) return err("Sin día L-V libre en los próximos 30 días", 409);
    await db.prepare("UPDATE pieces SET day = ?, status = 'scheduled', updated_at = datetime('now') WHERE id = ?").bind(slot, p.id).run();
    resyncCal(db, env, ctx, c.id); // T7.3: el calendario conectado refleja el nuevo día
    // P1 auto-link: si el cliente tiene kw_default, se garantiza un link de atribución para el
    // vídeo programado (dedup por client_id + video_ref: si ya existe se reutiliza, si no se crea
    // con crearLink — misma lógica que /api/admin/links/new — con kw=kw_default). El destino es
    // env.PUBLIC_BASE (única URL determinista sin campo por cliente; la trazabilidad vive en los
    // UTM: campaign=kw normalizado, content=video_ref). Un fallo del link no invalida el scheduling.
    let link = null;
    const kwDef = String(c.kw_default || "").trim();
    if (kwDef) {
      const vref = p.video_ref || cfId; // el valor real de la pieza (trazable contra pieces)
      const existe = await db.prepare("SELECT id, slug FROM links WHERE client_id = ? AND video_ref = ? LIMIT 1").bind(c.id, vref).first();
      if (existe) {
        link = { slug: existe.slug, url: env.PUBLIC_BASE + "/l/" + existe.slug };
      } else {
        const l = await crearLink(db, env, { clientId: c.id, videoRef: vref, kw: kwDef.slice(0, 120), destino: env.PUBLIC_BASE, fuente: "instagram" });
        if (!l.error) link = { slug: l.slug, url: l.url };
      }
    }
    return j({ ok: true, piece_id: p.id, title: p.title, cf_id: cfId, day: slot, status: "scheduled", prev_status: p.status, link });
  }

  // ---------- hook n8n: sync de winners (conversión/revenue por vídeo, atribución) ----------
  // POST /api/hooks/winners-sync {rows:[{video_ref, conversions, revenue, kw?}]} — el sync envía
  // TOTALES acumulados (no incrementos): el UPSERT reemplaza conversions/revenue y last_sync.
  // Filas sin pieza conocida no cortan el sync: van a ignoradas[] con su motivo (404 parcial).
  if (method === "POST" && pathname === "/api/hooks/winners-sync") {
    if (req.headers.get("x-api-key") !== env.N8N_KEY) return err("No autorizado", 401);
    const b = await req.json().catch(() => ({}));
    if (!Array.isArray(b.rows)) return err("rows[] obligatorio");
    let aplicadas = 0;
    const ignoradas = [];
    for (const r of b.rows) {
      const vref = String(r?.video_ref ?? "").trim().slice(0, 40);
      if (!vref) { ignoradas.push({ video_ref: vref, motivo: "video_ref vacío" }); continue; }
      const pieza = await db.prepare(
        "SELECT id, client_id, video_ref FROM pieces WHERE REPLACE(video_ref,'-','_') = REPLACE(?,'-','_') ORDER BY id DESC LIMIT 1"
      ).bind(vref).first();
      if (!pieza) { ignoradas.push({ video_ref: vref, motivo: "pieza no encontrada" }); continue; }
      const kwFila = String(r?.kw ?? "").trim().slice(0, 120);
      let kw = kwFila;
      if (!kw) {
        const lnk = await db.prepare(
          "SELECT kw FROM links WHERE client_id = ? AND REPLACE(video_ref,'-','_') = REPLACE(?,'-','_') AND kw != '' ORDER BY id DESC LIMIT 1"
        ).bind(pieza.client_id, vref).first();
        kw = (lnk && lnk.kw) || "";
      }
      await db.prepare(
        `INSERT INTO winners (client_id, video_ref, kw, conversions, revenue, last_sync)
         VALUES (?,?,?,?,?, datetime('now'))
         ON CONFLICT(client_id, video_ref) DO UPDATE SET conversions = excluded.conversions,
           revenue = excluded.revenue, kw = excluded.kw, last_sync = datetime('now')`
      ).bind(pieza.client_id, pieza.video_ref, kw, Number(r?.conversions) || 0, Number(r?.revenue) || 0).run();
      aplicadas++;
    }
    return j({ ok: true, aplicadas, ignoradas });
  }

  // ---------- feedback-escritor (2026-10-03) — el runner marca la reescritura aplicada ----------
  // POST /api/hooks/aprendizaje-ok {id}: tras subir la pieza reescrita (stage='pieces'), el
  // runner cierra su cola: aprendizajes.aplicada = 1. Solo acepta filas aún pendientes (idempotente).
  if (method === "POST" && pathname === "/api/hooks/aprendizaje-ok") {
    if (req.headers.get("x-api-key") !== env.N8N_KEY) return err("No autorizado", 401);
    const b = await req.json().catch(() => ({}));
    const idAp = Number(b?.id);
    if (!idAp) return err("id obligatorio");
    const rAp = await db.prepare("UPDATE aprendizajes SET aplicada = 1 WHERE id = ? AND aplicada = 0").bind(idAp).run();
    if (!((rAp.meta && rAp.meta.changes) > 0)) return err("Aprendizaje no encontrado o ya aplicado", 404);
    return j({ ok: true, id: idAp, aplicada: 1 });
  }

  // ---------- P1: pipeline de análisis (máquina de estados en clients.pipeline_status) ----------
  // '' → 'recoleccion' → 'informe' → 'perfil' → 'playbook' → 'estrategia' → 'ponderaciones' →
  // 'redaccion' → 'plan_propuesto' ('ponderaciones' = gate de la fórmula de la quincena, 2026-10-09).
  // Rama YouTube largo (F1/F2): 'yt_recoleccion' → 'yt_redaccion' → 'plan_propuesto' (mismo runner,
  // arrancada desde /api/admin/client/:id/analizar {rama:"yt"}).
  // El runner (n8n) ejecuta UNA etapa por ciclo: lee /api/hooks/pipeline-queue y postea el resultado
  // por /api/hooks/pipeline-result. El worker solo guarda estados y sirve material.
  // GET /api/hooks/pipeline-queue — clientes con etapa activa, con TODO el contexto que cualquier
  // etapa pueda necesitar (ficha, referentes, material, recolección, onboarding, resultados previos).
  // Pestaña Ponderaciones (2026-10-09): los jobs de 'ponderaciones' y 'redaccion' (y toda
  // reescritura en cola) llevan el campo `ponderaciones` = {estado, mezcla_cliente, formula_final,
  // nicho, performance, comunidad, ofertas} — el runner lo monta como bloque <PONDERACIONES>
  // (el worker sirve DATOS; los bloques los compone el runner) y `forense_cliente` (JSON crudo
  // de sus tops, que antes no viajaba en el job).
  // Feedback-escritor (2026-10-03): también entran en cola los clientes con REESCRITURAS PENDIENTES
  // (aprendizajes.aplicada=0 con piece_id, tipo 'guion') aunque su pipeline esté cerrado o en
  // plan_propuesto — el job lleva el bloque `reescritura` (la más antigua: id, feedback y pieza
  // completa) y `aprendizajes` (memoria del cliente, últimos 30) para que el runner ejecute UNA
  // reescritura en vez de la etapa normal.
  // ---------- JEV (2026-10-04): cola de recolección con URL exacta + ingesta de material ----------
  // GET /api/hooks/recoleccion-queue — filas pendientes con la URL EXACTA del perfil (la que JEV
  // necesita para scrapear): instagram.com/{handle}/ · youtube.com/@canal. JEV polla aquí,
  // scrapea cada URL y postea el material por recoleccion-material.
  if (method === "GET" && pathname === "/api/hooks/recoleccion-queue") {
    if (req.headers.get("x-api-key") !== env.N8N_KEY) return err("No autorizado", 401);
    const { results } = await db.prepare(
      `SELECT r.id, r.client_id, c.name AS cliente, r.handle, r.plataforma, r.url, r.tipo
       FROM pipeline_recoleccion r JOIN clients c ON c.id = r.client_id
       WHERE c.status = 'active' AND r.estado != 'hecha' AND r.url != ''
       ORDER BY r.id`
    ).all();
    return j({ tareas: results || [] });
  }
  // POST /api/hooks/recoleccion-material {client_id, handle, material} — JEV (o el equipo) entrega
  // el material scrapeado del perfil: marca la fila 'hecha' con el material ([O*]/[Y*] + textos,
  // transcripciones…). El bloque <MATERIAL> del runner lo consume desde D1 (datos reales).
  if (method === "POST" && pathname === "/api/hooks/recoleccion-material") {
    if (req.headers.get("x-api-key") !== env.N8N_KEY) return err("No autorizado", 401);
    const b = await req.json().catch(() => ({}));
    const clientId = Number(b.client_id);
    const handle = String(b.handle || "").trim().slice(0, 61);
    const material = String(b.material ?? "").slice(0, 400000);
    if (!clientId || !handle || !material.trim()) return err("client_id, handle y material obligatorios");
    const row = await db.prepare(
      "SELECT id FROM pipeline_recoleccion WHERE client_id = ? AND handle = ? AND estado != 'hecha' LIMIT 1"
    ).bind(clientId, handle).first();
    if (!row) return err("No hay fila pendiente para ese client_id + handle", 404);
    await db.prepare(
      "UPDATE pipeline_recoleccion SET estado = 'hecha', material = ? WHERE id = ?"
    ).bind(material, row.id).run();
    return j({ ok: true, fila: row.id, handle });
  }

  if (method === "GET" && pathname === "/api/hooks/pipeline-queue") {
    if (req.headers.get("x-api-key") !== env.N8N_KEY) return err("No autorizado", 401);
    const { results } = await db.prepare(
      `SELECT c.id, c.name, c.slug, c.pipeline_status, c.pipeline_note,
              c.nicho, c.strategy, c.voz, c.diferenciador, c.historia, c.preferencias, c.experiencia, c.canales, c.experiencia_tips,
              c.referentes_propuestos, c.material_bruto, c.material_ready, c.style_proposal,
              c.nicho_informe, c.perfil_cliente, c.playbook, c.yt_playbook,
              c.estrategia_medios, c.estrategia_funnel, c.estrategia_estado, c.kw_default,
              c.ficha_estado, c.referentes_estado, c.forense_cliente_estado, c.forense_cliente, c.audiencia_demanda,
              c.ponderaciones_estado, c.formula_ts,
              o.call_transcript, o.ana_form, o.investigacion, o.notas, o.web
       FROM clients c LEFT JOIN onboarding o ON o.client_id = c.id
       WHERE c.status = 'active' AND (c.pipeline_status IN
             ('ficha','referentes','recoleccion','audiencia','informe','forense_cliente','perfil','playbook','estrategia','ponderaciones','redaccion','yt_recoleccion','yt_redaccion')
             OR EXISTS (SELECT 1 FROM aprendizajes ax
                        WHERE ax.client_id = c.id AND ax.aplicada = 0
                          AND ax.piece_id IS NOT NULL AND ax.tipo = 'guion'))
       ORDER BY c.id`
    ).all();
    const jobs = [];
    for (const c of results || []) {
      const rec = await db.prepare(
        "SELECT id, handle, estado, material, created_at, plataforma, url, tipo FROM pipeline_recoleccion WHERE client_id = ? ORDER BY id"
      ).bind(c.id).all();
      // «Qué pide tu audiencia»: señales recientes (sin spam) para la etapa `audiencia`
      const senalesR = await db.prepare(
        "SELECT autor, texto, likes, media_ref, publicado_ts FROM audiencia_senales WHERE client_id = ? AND clasificacion != 'spam' ORDER BY id DESC LIMIT 300"
      ).bind(c.id).all();
      const audTotal = await db.prepare(
        "SELECT COUNT(*) AS n FROM audiencia_senales WHERE client_id = ?"
      ).bind(c.id).first();
      // feedback-escritor: la reescritura más antigua en cola + memoria de aprendizajes (últimos 30)
      const reescRow = await db.prepare(
        "SELECT id, piece_id, texto AS feedback, created_at FROM aprendizajes WHERE client_id = ? AND aplicada = 0 AND piece_id IS NOT NULL AND tipo = 'guion' ORDER BY id LIMIT 1"
      ).bind(c.id).first();
      let reescritura = { pendientes: 0, id: null, feedback: "", pieza: null };
      if (reescRow) {
        const reescCount = await db.prepare(
          "SELECT COUNT(*) AS n FROM aprendizajes WHERE client_id = ? AND aplicada = 0 AND piece_id IS NOT NULL AND tipo = 'guion'"
        ).bind(c.id).first();
        const piezaR = await db.prepare(
          "SELECT id, day, title, stage, why, bullets, script, format, caption, gestor_nota, razones, video_ref FROM pieces WHERE id = ?"
        ).bind(reescRow.piece_id).first();
        reescritura = {
          pendientes: reescCount?.n || 0,
          id: reescRow.id,
          feedback: reescRow.feedback || "",
          pieza: piezaR ? { ...piezaR, bullets: jsonArr(piezaR.bullets) } : null,
        };
      }
      const aps = await db.prepare(
        "SELECT tipo, texto, created_at FROM aprendizajes WHERE client_id = ? ORDER BY id DESC LIMIT 30"
      ).bind(c.id).all();
      // pestaña Ponderaciones (2026-10-09): el dato de la fórmula viaja en los jobs de la etapa
      // `ponderaciones`, la redacción y las reescrituras en cola (compone_reescritura también la
      // recibe). El runner lo monta como bloque <PONDERACIONES> — el worker sirve DATOS, no bloques.
      const psQueue = c.pipeline_status || "";
      const incluirPond = psQueue === "ponderaciones" || psQueue === "redaccion" || !!reescRow;
      const pondJob = incluirPond ? await pondPayload(db, c.id) : null;
      // sin propuesta ni filas no hay nada que montar: null (el runner no añade un bloque vacío
      // a la redacción de clientes anteriores al gate de ponderaciones)
      const pondConDatos = !!(pondJob && (pondJob.estado || (pondJob.nicho.length + pondJob.performance.length + pondJob.comunidad.length + pondJob.ofertas.length) > 0));
      jobs.push({
        id: c.id, name: c.name, slug: c.slug,
        pipeline_status: c.pipeline_status, pipeline_note: c.pipeline_note || "",
        ficha: {
          nicho: c.nicho || "", strategy: c.strategy || "", voz: c.voz || "",
          diferenciador: c.diferenciador || "", historia: c.historia || "",
          preferencias: c.preferencias || "", experiencia: c.experiencia || "",
          canales: c.canales || "",
          // tips aprobados del desglose de SUS vídeos (forense_cliente) — el redactor/perfil los
          // reciben como parte de la ficha SOLO cuando están aprobados (gate de Pablo/Ana)
          experiencia_tips: (c.forense_cliente_estado === "aprobada" && c.experiencia_tips) ? c.experiencia_tips : "",
        },
        referentes_propuestos: c.referentes_propuestos || "",
        ficha_estado: c.ficha_estado || "", referentes_estado: c.referentes_estado || "",
        forense_cliente_estado: c.forense_cliente_estado || "",
        // 2026-10-09: JSON crudo del desglose vídeo a vídeo de SUS tops (la etapa `ponderaciones`
        // compone con él el bloque <FORENSE>; antes solo viajaba el estado + los tips aprobados)
        forense_cliente: c.forense_cliente || "",
        material_bruto: c.material_bruto || "", material_ready: c.material_ready || 0,
        style_proposal: c.style_proposal || "", // P3: para la etapa perfil (voz/estilo del cliente)
        recoleccion: (rec.results || []).map((r) => ({ id: r.id, handle: r.handle, estado: r.estado, material: r.material || "", created_at: r.created_at, plataforma: r.plataforma || "instagram", url: r.url || "", tipo: r.tipo || "referente" })),
        call_transcript: c.call_transcript || "", ana_form: c.ana_form || "",
        investigacion: c.investigacion || "", onb_notas: c.notas || "", web: c.web || "",
        nicho_informe: c.nicho_informe || "", perfil_cliente: c.perfil_cliente || "", playbook: c.playbook || "",
        yt_playbook: c.yt_playbook || "", // F1/F2: playbook YT (entrada de la etapa yt_redaccion)
        estrategia_medios: c.estrategia_medios || "", estrategia_funnel: c.estrategia_funnel || "",
        estrategia_estado: c.estrategia_estado || "", kw_default: c.kw_default || "",
        audiencia: { total: (audTotal && audTotal.n) || 0, senales: senalesR.results || [] },
        audiencia_demanda: c.audiencia_demanda || "",
        reescritura: reescritura, // feedback-escritor: reescritura pendiente despachable (o vacía)
        aprendizajes: (aps.results || []).map((a) => ({ tipo: a.tipo, texto: a.texto, created_at: a.created_at })),
        // pestaña Ponderaciones (2026-10-09): propuesta vigente + pesos efectivos + fórmula final
        // (mismo objeto que sirve GET /api/admin/client/:id/ponderaciones; null si el job no la usa)
        ponderaciones: pondConDatos ? pondJob : null,
      });
    }
    return j({ jobs });
  }

  // POST /api/hooks/pipeline-result {client_id, stage, data} — router de resultados del runner:
  //   informe → nicho_informe + 'forense_cliente' (2026-10-07: antes pasaba directo a 'perfil');
  //   forense_cliente → clients.forense_cliente (propuesta de desglose + tips; el estado NO avanza
  //            hasta que Pablo apruebe/descarte en la ficha — patrón ficha/referentes) o, con
  //            data.omitida=true (cliente sin canales/contenido propio), avanza a 'perfil';
  //   perfil|playbook → JSON a su columna + siguiente estado;
  //   yt_recoleccion → yt_playbook (rama YT F1) + 'yt_redaccion';
  //   estrategia → estrategia_medios/funnel + estado='propuesta' + 'ponderaciones' (2026-10-09:
  //            antes pasaba a 'redaccion'; ahora el gate de ponderaciones se interpone — la
  //            redacción solo corre cuando Pablo confirma la fórmula de la quincena);
  //   ponderaciones → filas de la matriz + ofertas + fórmula final (2026-10-09, pestaña
  //            Ponderaciones): guarda la propuesta SIN tocar peso_manual ni ofertas
  //            fuente='manual'; 1ª vez → estado='propuesta' y gate (la máquina espera);
  //            si ya hubo confirmación → auto-confirma y avanza a 'redaccion';
  //   pieces → mismas piezas que POST /api/admin/pieces (upsertPieces, status inicial planned) + 'plan_propuesto'
  //            (excepción feedback-escritor: POST marcado reescritura:true NO avanza la máquina);
  //            (también las yt_long de yt_redaccion: el runner postea stage='pieces');
  //   error {message} → pipeline_note='ERROR: …' sin cambiar el estado (para reintento).
  if (method === "POST" && pathname === "/api/hooks/pipeline-result") {
    if (req.headers.get("x-api-key") !== env.N8N_KEY) return err("No autorizado", 401);
    const b = await req.json().catch(() => ({}));
    const clientId = Number(b.client_id);
    const stage = String(b.stage || "").trim();
    const VALID = ["informe", "audiencia", "forense_cliente", "perfil", "playbook", "estrategia", "ponderaciones", "pieces", "yt_recoleccion", "ficha", "referentes", "error"];
    if (!clientId || !VALID.includes(stage)) {
      return err("client_id y stage (informe|audiencia|forense_cliente|perfil|playbook|estrategia|ponderaciones|pieces|yt_recoleccion|ficha|referentes|error) obligatorios");
    }
    const c = await db.prepare("SELECT id, status, pipeline_status FROM clients WHERE id = ?").bind(clientId).first();
    if (!c) return err("Cliente no encontrado", 404);
    if (c.status !== "active") return err("Cliente inactivo", 400);
    const ts = new Date().toISOString().slice(0, 19).replace("T", " ");
    if (stage === "error") {
      const msg = String(b.data?.message ?? "").trim().slice(0, 2000);
      if (!msg) return err("data.message obligatorio en stage=error");
      await db.prepare("UPDATE clients SET pipeline_note = ? WHERE id = ?")
        .bind(("ERROR: " + msg).slice(0, 2000), clientId).run();
      return j({ ok: true, stage, pipeline_status: c.pipeline_status, pipeline_note: "error registrado" });
    }
    const data = b.data;
    if (data === undefined || data === null) return err("data obligatorio");
    if (stage === "estrategia") {
      const ne = normEstrategia(data);
      if (ne.error) return err(ne.error, 400);
      // 2026-10-09 (pestaña Ponderaciones): la estrategia propuesta deja la máquina en
      // 'ponderaciones', NO en 'redaccion' — el gate de la fórmula de la quincena se interpone.
      // Pablo confirma la estrategia (PATCH /estrategia {confirmar:true}); el runner ejecuta la
      // etapa `ponderaciones` en el siguiente ciclo (su guard exige estrategia_estado='confirmada').
      const sets = ["estrategia_estado = 'propuesta'", "pipeline_status = 'ponderaciones'", "pipeline_note = ?"];
      const vals = ["estrategia OK " + ts];
      if (ne.ok.mediosJson !== null) { sets.unshift("estrategia_medios = ?"); vals.unshift(ne.ok.mediosJson); }
      if (ne.ok.funnel !== null) { sets.unshift("estrategia_funnel = ?"); vals.unshift(ne.ok.funnel); }
      await db.prepare(`UPDATE clients SET ${sets.join(", ")} WHERE id = ?`).bind(...vals, clientId).run();
      return j({ ok: true, stage, pipeline_status: "ponderaciones" });
    }
    if (stage === "ponderaciones") {
      // pestaña Ponderaciones (2026-10-09): la etapa `ponderaciones` propone la matriz de nicho,
      // los tops del cliente, la demanda y las ofertas, y el worker guarda la propuesta.
      // Reglas del gate (decisión de Pablo): sin confirmación previa (formula_ts vacío) queda
      // 'propuesta' y la máquina SE QUEDA en 'ponderaciones' (gate); si ya hubo confirmación,
      // auto-confirma (recalcula formula_final) y avanza a 'redaccion'. La etapa JAMÁS toca
      // peso_manual ni las ofertas fuente='manual' (el manual manda).
      const np = normPonderaciones(data);
      if (np.error) return err(np.error, 400);
      const c2 = await db.prepare("SELECT id, formula_ts, formula_cliente, formula_nicho, mezcla_cliente, mezcla_manual FROM clients WHERE id = ?").bind(clientId).first();
      // mezcla vigente: si Pablo la fijó a mano (mezcla_manual=1) la propuesta NO la pisa
      const mezcla = c2.mezcla_manual ? Number(c2.mezcla_cliente) : np.ok.mezcla;
      // 1) filas de la matriz: upsert por (bloque, fila, variable) preservando peso_manual
      //    (el DO UPDATE no lo toca) + borrado de huérfanas (filas que ya no vienen)
      const cur = (await db.prepare("SELECT id, bloque, fila, variable, peso_manual FROM ponderaciones WHERE client_id = ?").bind(clientId).all()).results || [];
      const prev = new Map();
      for (const r of cur) prev.set(r.bloque + "\u0000" + r.fila + "\u0000" + r.variable, r);
      const stmts = [];
      const vistos = new Set();
      for (const f of np.ok.filas) {
        const k = f.bloque + "\u0000" + f.fila + "\u0000" + f.variable;
        vistos.add(k);
        const pv = prev.get(k);
        stmts.push(db.prepare(
          `INSERT INTO ponderaciones (client_id, bloque, fila, variable, tipo, grupo_tema, angulo, estado, peso_propuesto, peso_manual, verbatim, fuente, menciones, refs, updated_at)
           VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?, datetime('now'))
           ON CONFLICT(client_id, bloque, fila, variable) DO UPDATE SET
             tipo = excluded.tipo, grupo_tema = excluded.grupo_tema, angulo = excluded.angulo,
             estado = excluded.estado, peso_propuesto = excluded.peso_propuesto,
             verbatim = excluded.verbatim, fuente = excluded.fuente, menciones = excluded.menciones,
             refs = excluded.refs, updated_at = datetime('now')`
        ).bind(clientId, f.bloque, f.fila, f.variable, f.tipo, f.grupo_tema, f.angulo, f.estado, f.peso_propuesto, (pv ? pv.peso_manual : null), f.verbatim, f.fuente, f.menciones, f.refs));
      }
      for (const r of cur) {
        if (!vistos.has(r.bloque + "\u0000" + r.fila + "\u0000" + r.variable)) stmts.push(db.prepare("DELETE FROM ponderaciones WHERE id = ?").bind(r.id));
      }
      // 2) ofertas: la propuesta reemplaza las NO manuales (el peso_manual de Pablo se conserva
      //    por nombre); las fuente='manual' quedan intactas con su `orden` reservado — la
      //    propuesta entra en los órdenes libres siguientes (UNIQUE(client_id, orden)).
      const ofs = (await db.prepare("SELECT id, orden, nombre, fuente, peso_manual FROM ofertas WHERE client_id = ? ORDER BY orden, id").bind(clientId).all()).results || [];
      const ocupados = new Set((ofs || []).filter((o) => o.fuente === "manual").map((o) => o.orden));
      const prevPeso = new Map();
      for (const o of ofs) {
        if (o.fuente === "manual") continue;
        stmts.push(db.prepare("DELETE FROM ofertas WHERE id = ?").bind(o.id));
        prevPeso.set(String(o.nombre).toLowerCase(), o.peso_manual);
      }
      let libre = 1;
      for (const o of np.ok.ofertas) {
        while (ocupados.has(libre)) libre++;
        ocupados.add(libre);
        stmts.push(db.prepare("INSERT INTO ofertas (client_id, orden, nombre, descripcion, fuente, peso_propuesto, peso_manual) VALUES (?,?,?,?,?,?,?)")
          .bind(clientId, libre, o.nombre, o.descripcion, o.fuente, o.peso_propuesto, prevPeso.get(o.nombre.toLowerCase()) ?? null));
      }
      if (stmts.length) await db.batch(stmts);
      // 3) mitades de la fórmula + mezcla (la propuesta no pisa la mezcla manual)
      await db.prepare("UPDATE clients SET formula_cliente = ?, formula_nicho = ?, mezcla_cliente = ? WHERE id = ?")
        .bind(np.ok.fc, np.ok.fn, mezcla, clientId).run();
      // 4) fórmula final (recompuesta desde lo persistido) + estado del gate
      const c3 = await db.prepare("SELECT formula_cliente, formula_nicho, mezcla_cliente FROM clients WHERE id = ?").bind(clientId).first();
      const ff = await pondRecompon(db, clientId, c3);
      const yaConfirmado = !!(c2.formula_ts && String(c2.formula_ts).trim());
      const estado = yaConfirmado ? "confirmada" : "propuesta";
      const nextPs = yaConfirmado ? "redaccion" : "ponderaciones";
      const note = "ponderaciones OK " + ts + (yaConfirmado ? " — auto-confirmada (fórmula actualizada)" : " — propuesta pendiente de confirmar (gate)");
      await db.prepare("UPDATE clients SET formula_final = ?, formula_ts = ?, ponderaciones_estado = ?, pipeline_status = ?, pipeline_note = ? WHERE id = ?")
        .bind(ff, yaConfirmado ? ts : (c2.formula_ts || ""), estado, nextPs, note, clientId).run();
      return j({ ok: true, stage, pipeline_status: nextPs, pond_estado: estado, auto_confirmada: yaConfirmado, filas: np.ok.filas.length, ofertas: np.ok.ofertas.length });
    }
    if (stage === "ficha") {
      // circuito de arranque (2026-10-02): la propuesta del agente «Completar ficha» queda en
      // clients.ficha_propuesta (misma forma y whitelist FICHA_COLS que el hook ficha-propuesta);
      // Pablo la aplica/descarta en /admin y el aplicar encadena la máquina a 'referentes'.
      if (!data || typeof data !== "object" || Array.isArray(data)) return err("data (objeto {columna: valor}) obligatorio");
      const clavesF = Object.keys(data).filter((k) => FICHA_COLS.includes(k));
      if (!clavesF.length) return err("ficha: ninguna columna válida en la propuesta");
      const limpiaF = {};
      for (const k of clavesF) limpiaF[k] = String(data[k] ?? "").slice(0, 100000);
      const jsonF = JSON.stringify({ ...limpiaF, updated_at: ts });
      await db.prepare("UPDATE clients SET ficha_propuesta = ?, ficha_estado = 'propuesta', pipeline_note = ? WHERE id = ?")
        .bind(jsonF.slice(0, 500000), "ficha propuesta " + ts, clientId).run();
      return j({ ok: true, stage, pipeline_status: "ficha", columnas: clavesF.length });
    }
    if (stage === "referentes") {
      // la propuesta del agente investigador queda en clients.referentes_propuestos (mismo circuito
      // que el hook /api/hooks/referentes-propuesta) y espera aprobación de Pablo en /admin.
      const nr = normReferentes(data);
      if (nr.error) return err(nr.error);
      const jsonR = JSON.stringify({ ...nr.ok, updated_at: ts });
      await db.prepare("UPDATE clients SET referentes_propuestos = ?, referentes_estado = 'propuesta', pipeline_note = ? WHERE id = ?")
        .bind(jsonR.slice(0, 100000), "referentes propuestos " + ts, clientId).run();
      return j({ ok: true, stage, pipeline_status: "referentes", fiables: nr.ok.fiables.length });
    }
    if (stage === "pieces") {
      const list = Array.isArray(data) ? data : (data && Array.isArray(data.pieces) ? data.pieces : null);
      if (!list) return err("data (array de piezas) obligatorio");
      // gates de guiones: las piezas de la redacción entran en 'pendiente' — Pablo las aprueba en
      // la mesa (PATCH /api/admin/pieces/:id/guion-ok) y 'Enviar quincena' las publica al cliente.
      const r = await upsertPieces(db, env, ctx, clientId, list, "pendiente");
      if (r.error) return err(r.error, 400);
      // feedback-escritor (2026-10-04): el POST de una REESCRITURA (el runner lo marca con
      // reescritura:true) NO avanza la máquina — la pieza reescrita vuelve a 'pendiente' (mesa)
      // y el pipeline se queda como esté (un avance pisaría p. ej. la 'redaccion' del plan nuevo).
      if (b.reescritura) {
        return j({ ok: true, stage, pipeline_status: c.pipeline_status, reescritura: true, inserted: r.inserted });
      }
      await db.prepare("UPDATE clients SET pipeline_status = 'plan_propuesto', pipeline_note = ? WHERE id = ?")
        .bind("pieces OK " + ts, clientId).run();
      return j({ ok: true, stage, pipeline_status: "plan_propuesto", inserted: r.inserted });
    }
    if (stage === "audiencia") {
      // «Qué pide tu audiencia»: sin gate — es DATO. La demanda destilada queda en
      // clients.audiencia_demanda y el informe/redaccion la consumen por el pipeline-queue.
      if (data && typeof data === "object" && data.omitida === true) {
        await db.prepare("UPDATE clients SET audiencia_demanda = '', audiencia_updated_at = ?, pipeline_status = 'informe', pipeline_note = ? WHERE id = ?")
          .bind(ts, "audiencia omitida (" + String(data.motivo || "sin señales").slice(0, 200) + ") " + ts, clientId).run();
        return j({ ok: true, stage, pipeline_status: "informe", omitida: true });
      }
      if (!data || typeof data !== "object" || Array.isArray(data)) return err("data (objeto audiencia {senales,demanda,…}) obligatorio");
      await db.prepare("UPDATE clients SET audiencia_demanda = ?, audiencia_updated_at = ?, pipeline_status = 'informe', pipeline_note = ? WHERE id = ?")
        .bind(JSON.stringify(data).slice(0, 400000), ts, "audiencia OK " + ts, clientId).run();
      return j({ ok: true, stage, pipeline_status: "informe" });
    }
    if (stage === "forense_cliente") {
      // desglose vídeo a vídeo de los top del cliente + tips (etapa entre informe y perfil).
      // omitida=true (sin canales/contenido propio): se avanza a 'perfil' con nota — la etapa no existe.
      if (data && typeof data === "object" && data.omitida === true) {
        await db.prepare("UPDATE clients SET forense_cliente_estado = 'omitida', pipeline_status = 'perfil', pipeline_note = ? WHERE id = ?")
          .bind("forense de cliente omitida (" + String(data.motivo || "sin contenido propio").slice(0, 300) + ") " + ts, clientId).run();
        return j({ ok: true, stage, pipeline_status: "perfil", omitida: true });
      }
      if (!data || typeof data !== "object" || Array.isArray(data)) return err("data (objeto forense {videos,tips,…}) obligatorio");
      // se guarda como PROPUESTA y el estado NO avanza: Pablo la revisa/edita en la ficha
      // (POST /api/admin/client/:id/forense-cliente/aprobar|descartar) — mismo circuito que ficha/referentes.
      await db.prepare("UPDATE clients SET forense_cliente = ?, forense_cliente_estado = 'propuesta', pipeline_note = ? WHERE id = ?")
        .bind(JSON.stringify(data).slice(0, 500000), "forense de cliente propuesta " + ts, clientId).run();
      return j({ ok: true, stage, pipeline_status: "forense_cliente", propuesta: true });
    }
    // informe | perfil | playbook | yt_recoleccion → JSON a su columna + etapa siguiente
    const COL = { informe: "nicho_informe", perfil: "perfil_cliente", playbook: "playbook", yt_recoleccion: "yt_playbook" };
    const NEXT = { informe: "forense_cliente", perfil: "playbook", playbook: "estrategia", yt_recoleccion: "yt_redaccion" };
    await db.prepare(`UPDATE clients SET ${COL[stage]} = ?, pipeline_status = ?, pipeline_note = ? WHERE id = ?`)
      .bind(JSON.stringify(data).slice(0, 500000), NEXT[stage], stage + " OK " + ts, clientId).run();
    return j({ ok: true, stage, pipeline_status: NEXT[stage] });
  }

  // ---------- endpoints cliente ----------
  if (pathname.startsWith("/api/")) {
    const isAdmin = pathname.startsWith("/api/admin/");
    const me = pathname !== "/api/login" && !isAdmin ? await clientFromSession(db, req) : null;
    if (!me && pathname !== "/api/login" && !isAdmin) {
      return err("Sesión no válida", 401);
    }

    if (method === "GET" && pathname === "/api/me") {
      return j({
        name: me.name, slug: me.slug, email: me.email, strategy: me.strategy, tier: me.tier || "plan",
        style_status: me.style_status || "pending",
        contact: env.PABLO_CONTACT || "mailto:contact@content-fuel.com",
      });
    }

    // ---------- pre-onboarding: vídeo de referencia para propuesta de estilo ----------
    if (method === "POST" && pathname === "/api/style-upload") {
      if (!env.DROPS) return err("R2 no disponible", 503);
      const form = await req.formData();
      const file = form.get("file");
      if (!file || typeof file === "string") return err("Archivo obligatorio");
      if (me.style_status === "confirmed") return err("Tu estilo ya está definido — no necesitas subir otro vídeo", 409);
      const ext = (file.name.match(/\.([a-z0-9]+)$/i) || [, "mp4"])[1].toLowerCase();
      const key = `${me.slug}/style-ref/${me.slug.toUpperCase()}_REFERENCE.${ext}`;
      await env.DROPS.put(key, file.stream(), { httpMetadata: { contentType: "video/mp4" } });
      await db.prepare("UPDATE clients SET style_ref_key = ?, style_status = 'received' WHERE id = ?").bind(key, me.id).run();
      return j({ ok: true, status: "received" });
    }
    if (method === "GET" && pathname === "/api/style-ref") {
      if (!me.style_ref_key || !env.DROPS) return err("Sin vídeo de referencia", 404);
      const obj = await env.DROPS.get(me.style_ref_key);
      if (!obj) return err("No encontrado", 404);
      return new Response(obj.body, { headers: { "content-type": "video/mp4", "accept-ranges": "bytes" } });
    }

    if (method === "GET" && pathname === "/api/today") {
      const today = madridToday();
      // gates de guiones (2026-10-02): el cliente solo ve piezas review_status='aprobado'
      // (un guion pendiente de la mesa no existe para él — tampoco la pieza «siguiente»).
      const p = await db.prepare("SELECT * FROM pieces WHERE client_id = ? AND day = ? AND review_status = 'aprobado'").bind(me.id, today).first();
      if (p) {
        const assets = await latestAssets(db, [p.id]);
        return j({ piece: { ...pieceShape(p), asset: assets[p.id] || null } });
      }
      const nx = await db.prepare("SELECT * FROM pieces WHERE client_id = ? AND day >= ? AND status = 'planned' AND review_status = 'aprobado' ORDER BY day LIMIT 1").bind(me.id, today).first();
      return j({ piece: null, next: pieceShape(nx) });
    }

    // Gating de quincena (decisión 30-09): se aplica en el RENDER del calendario (pages-client.js renderCal),
    // NO aquí. /api/plan devuelve el plan (ambas quincenas, con guion, staging y días) porque ESTUDIO
    // (select de piezas + teleprompter), el uploader y el detalle de MIS VÍDEOS resuelven contra este
    // payload y la ventana de grabación apunta a la quincena SIGUIENTE. Riesgo aceptado y documentado:
    // un cliente con devtools puede ver la quincena aún oculta en el JSON; el gating visible es solo de UI.
    // Gates de guiones (2026-10-02): ADEMÁS se filtra en el SQL — el cliente no ve NINGUNA pieza que no
    // esté 'aprobado' (la mesa de guiones la aprueba antes; 'Enviar quincena' las publica completas).
    // «Qué pide tu audiencia»: señales leídas + demanda destilada por la etapa `audiencia`.
    if (method === "GET" && pathname === "/api/audiencia") {
      const tot = await db.prepare(
        "SELECT COUNT(*) AS n, MAX(created_at) AS ultima FROM audiencia_senales WHERE client_id = ?"
      ).bind(me.id).first();
      const cli = await db.prepare("SELECT audiencia_demanda, audiencia_updated_at FROM clients WHERE id = ?").bind(me.id).first();
      let demanda = null;
      try { demanda = JSON.parse((cli && cli.audiencia_demanda) || "null"); } catch (_) { demanda = null; }
      return j({ total: (tot && tot.n) || 0, leido_at: (tot && tot.ultima) || "", updated_at: (cli && cli.audiencia_updated_at) || "", demanda });
    }
    if (method === "GET" && pathname === "/api/plan") {
      const today = madridToday();
      // transiciones lazy: grabado→editing cuando pasa su ventana, scheduled→published cuando pasa el día
      await db.prepare("UPDATE pieces SET status = 'editing', updated_at = datetime('now') WHERE client_id = ? AND status = 'grabado' AND day < ?").bind(me.id, today).run();
      await db.prepare("UPDATE pieces SET status = 'published', updated_at = datetime('now') WHERE client_id = ? AND status = 'scheduled' AND day < ?").bind(me.id, today).run();
      const { results } = await db.prepare("SELECT * FROM pieces WHERE client_id = ? AND review_status = 'aprobado' ORDER BY day").bind(me.id).all();
      const assets = await latestAssets(db, results.map((p) => p.id));
      const q = quincenaInfo(today);
      // piezas de la ventana de grabación (quincena siguiente)
      const [gy, gm] = [String(q.anioGrabacion), String(q.mesGrabacion).padStart(2, "0")];
      q.piezasVentana = results.filter((p) => p.day.startsWith(gy + "-" + gm)).length;
      q.piezasGrabadas = results.filter((p) => p.day.startsWith(gy + "-" + gm) && p.status !== "planned").length;
      return j({ today, quincena: q, pieces: results.map((p) => ({ ...pieceShape(p), asset: assets[p.id] || null })) });
    }

    if (method === "GET" && pathname === "/api/assets") {
      // gates de guiones: las tarjetas/selector de MIS VÍDEOS tampoco muestran piezas sin aprobar
      const { results } = await db.prepare(
        `SELECT p.id, p.day, p.title, p.status, p.format, p.stage FROM pieces p WHERE p.client_id = ? AND p.review_status = 'aprobado' ORDER BY p.day`
      ).bind(me.id).all();
      const ids = results.map((r) => r.id);
      let takesByPiece = {};
      if (ids.length) {
        const ph = ids.map(() => "?").join(",");
        const { results: at } = await db.prepare(
          `SELECT id, piece_id, filename, size, uploaded_at FROM assets WHERE piece_id IN (${ph}) ORDER BY id`
        ).bind(...ids).all();
        for (const a of at) (takesByPiece[a.piece_id] = takesByPiece[a.piece_id] || []).push({ id: a.id, filename: a.filename, size: a.size, uploaded_at: a.uploaded_at });
      }
      const metrics = await latestMetrics(db, ids);
      const { results: fb } = await db.prepare(
        `SELECT f.piece_id, f.vote FROM feedback f JOIN pieces p ON p.id = f.piece_id WHERE p.client_id = ?`
      ).bind(me.id).all();
      const votes = {};
      for (const f of fb) votes[f.piece_id] = f.vote;
      return j({
        pieces: results.map((r) => ({ ...r, takes: takesByPiece[r.id] || [], metrics: metrics[r.id] || null, vote: votes[r.id] || null })),
      });
    }

    const mTake = pathname.match(/^\/api\/take\/(\d+)$/);
    if (mTake && (method === "GET" || method === "DELETE")) {
      const row = await db.prepare(
        `SELECT a.id, a.r2_key, a.filename, a.piece_id FROM assets a WHERE a.id = ? AND a.client_id = ?`
      ).bind(Number(mTake[1]), me.id).first();
      if (!row || !env.DROPS) return err("Vídeo no encontrado", 404);
      if (method === "DELETE") {
        await env.DROPS.delete(row.r2_key);
        await db.prepare("DELETE FROM assets WHERE id = ?").bind(row.id).run();
        const restantes = await db.prepare("SELECT COUNT(*) AS n FROM assets WHERE piece_id = ?").bind(row.piece_id).first();
        const p = await db.prepare("SELECT status FROM pieces WHERE id = ?").bind(row.piece_id).first();
        if (p && p.status === "grabado" && (!restantes || restantes.n === 0)) await db.prepare("UPDATE pieces SET status = 'planned', updated_at = datetime('now') WHERE id = ?").bind(row.piece_id).run();
        return j({ ok: true });
      }
      const disposition = `attachment; filename="${row.filename.replace(/[^\w.\-]/g, "_")}"`;
      const rangeH = req.headers.get("range");
      if (rangeH) {
        const m = /bytes=(\d+)-(\d*)/.exec(rangeH);
        if (m) {
          const head = await env.DROPS.head(row.r2_key);
          if (!head) return err("Vídeo no encontrado", 404);
          const total = head.size;
          const start = Number(m[1]);
          const end = m[2] ? Math.min(Number(m[2]), total - 1) : total - 1;
          const obj = await env.DROPS.get(row.r2_key, { range: { offset: start, length: end - start + 1 } });
          if (!obj) return err("Vídeo no encontrado", 404);
          return new Response(obj.body, {
            status: 206,
            headers: {
              "content-type": obj.httpMetadata?.contentType || "video/mp4",
              "content-length": String(end - start + 1),
              "content-range": `bytes ${start}-${end}/${total}`,
              "accept-ranges": "bytes",
            },
          });
        }
      }
      const obj = await env.DROPS.get(row.r2_key);
      if (!obj) return err("Vídeo no encontrado", 404);
      const esDescarga = new URL(req.url).searchParams.get("dl") === "1";
      const headers = { "content-type": obj.httpMetadata?.contentType || "application/octet-stream", "accept-ranges": "bytes" };
      if (esDescarga) headers["content-disposition"] = disposition;
      return new Response(obj.body, { headers });
    }

    if (method === "POST" && pathname === "/api/feedback") {
      const b = await req.json().catch(() => ({}));
      if (!b.piece_id || !["mas", "menos"].includes(b.vote)) return err("piece_id y vote (mas|menos) obligatorios");
      const p = await db.prepare("SELECT id FROM pieces WHERE id = ? AND client_id = ?").bind(Number(b.piece_id), me.id).first();
      if (!p) return err("Pieza no encontrada", 404);
      await db.prepare(
        `INSERT INTO feedback (piece_id, client_id, vote) VALUES (?,?,?)
         ON CONFLICT(piece_id, client_id) DO UPDATE SET vote = excluded.vote, created_at = datetime('now')`
      ).bind(Number(b.piece_id), me.id, b.vote).run();
      return j({ ok: true, vote: b.vote });
    }

    if (method === "POST" && pathname === "/api/requests") {
      const b = await req.json().catch(() => ({}));
      if (!["gancho", "pieza", "sesion", "conexion"].includes(b.tipo)) return err("tipo no válido");
      await db.prepare("INSERT INTO requests (client_id, tipo, nota, para) VALUES (?,?,?,?)")
        .bind(me.id, b.tipo, String(b.nota || "").slice(0, 2000), String(b.para || "").slice(0, 10)).run();
      return j({ ok: true });
    }

    // ---------- feedback del producto (SOS + roadmap) ----------
    if (method === "GET" && pathname === "/api/feature-votes") {
      const { results } = await db.prepare("SELECT nota AS feature, COUNT(*) AS n FROM requests WHERE tipo = 'voto' GROUP BY nota").all();
      const votos = {};
      for (const r of results || []) votos[r.feature] = r.n;
      return j({ votos });
    }

    if (method === "POST" && pathname === "/api/report") {
      const b = await req.json().catch(() => ({}));
      if (!["bug", "feature", "otro"].includes(b.tipo)) return err("tipo no válido");
      if (!String(b.nota || "").trim()) return err("Cuéntame qué pasa");
      const nota = `[${b.donde || "?"}] ${String(b.nota).slice(0, 1500)}${b.contexto ? "\n" + String(b.contexto).slice(0, 400) : ""}`;
      await db.prepare("INSERT INTO requests (client_id, tipo, nota) VALUES (?,?,?)")
        .bind(me.id, b.tipo, nota).run();
      return j({ ok: true });
    }
    if (method === "POST" && pathname === "/api/feature-vote") {
      const b = await req.json().catch(() => ({}));
      const fid = String(b.featureId || "").slice(0, 40);
      if (!fid) return err("featureId obligatorio");
      const dup = await db.prepare("SELECT id FROM requests WHERE client_id = ? AND tipo = 'voto' AND nota = ?").bind(me.id, fid).first();
      if (dup) return j({ ok: true, yaVotada: true });
      await db.prepare("INSERT INTO requests (client_id, tipo, nota) VALUES (?,?,?)").bind(me.id, "voto", fid).run();
      const n = await db.prepare("SELECT COUNT(*) AS n FROM requests WHERE tipo = 'voto' AND nota = ?").bind(fid).first();
      return j({ ok: true, votos: n ? n.n : 1 });
    }

    if (method === "GET" && pathname === "/api/mycalendar") {
      let c = await db.prepare("SELECT id, cal_token FROM clients WHERE id = ?").bind(me.id).first();
      let token = c && c.cal_token;
      if (!token) {
        token = randHex(16);
        await db.prepare("UPDATE clients SET cal_token = ? WHERE id = ?").bind(token, me.id).run();
      }
      return j({ url: `${env.PUBLIC_BASE}/api/cal/${token}.ics` });
    }

    if (method === "GET" && pathname === "/api/cal-connections") {
      const { results } = await db.prepare("SELECT provider, email, status FROM cal_accounts WHERE client_id = ?").bind(me.id).all();
      const out = {};
      for (const r of results || []) out[r.provider] = { conectada: r.status === "activa", email: r.email };
      return j({ conexiones: out });
    }
    if (method === "POST" && pathname === "/api/cal-disconnect") {
      const b = await req.json().catch(() => ({}));
      if (!["google", "outlook"].includes(b.provider)) return err("provider no válido");
      await db.prepare("DELETE FROM cal_accounts WHERE client_id = ? AND provider = ?").bind(me.id, b.provider).run();
      return j({ ok: true });
    }

    // ---------- OAuth calendarios (cliente; requieren secrets configurados) ----------
    if (method === "GET" && pathname === "/api/gcal/connect") {
      if (!env.GCAL_CLIENT_ID || !env.GCAL_CLIENT_SECRET) {
        return new Response(htmlAviso("La conexión con Google Calendar estará disponible en breve — Pablo la activa contigo (la infraestructura ya está montada)."), { headers: { "content-type": "text/html; charset=utf-8" } });
      }
      const state = randHex(8) + "." + me.id;
      const auth = new URL("https://accounts.google.com/o/oauth2/v2/auth");
      auth.searchParams.set("client_id", env.GCAL_CLIENT_ID);
      auth.searchParams.set("redirect_uri", `${baseDe(req, env)}/api/gcal/callback`);
      auth.searchParams.set("response_type", "code");
      auth.searchParams.set("scope", "https://www.googleapis.com/auth/calendar.events openid email");
      auth.searchParams.set("access_type", "offline");
      auth.searchParams.set("prompt", "consent");
      auth.searchParams.set("state", state);
      return new Response(null, { status: 302, headers: { location: auth.toString() } });
    }
    if (method === "GET" && pathname === "/api/gcal/callback") {
      const u = new URL(req.url);
      const code = u.searchParams.get("code");
      const clientId = Number((u.searchParams.get("state") || ".0").split(".").pop());
      if (!code || !clientId) return new Response(htmlAviso("Callback incompleto."), { headers: { "content-type": "text/html; charset=utf-8" }, status: 400 });
      const tk = await sfFetch("https://oauth2.googleapis.com/token", {
        method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ code, client_id: env.GCAL_CLIENT_ID, client_secret: env.GCAL_CLIENT_SECRET, redirect_uri: `${baseDe(req, env)}/api/gcal/callback`, grant_type: "authorization_code" }),
      }).then((r) => r.json()).catch(() => null);
      if (!tk || !tk.refresh_token) return new Response(htmlAviso("No se pudo completar el permiso: " + escHtml(tk?.error || "error de Google") + ". Vuelve a intentarlo."), { headers: { "content-type": "text/html; charset=utf-8" }, status: 400 });
      const email = tk.id_token ? JSON.parse(atob(tk.id_token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).email || "" : "";
      await upsertCal(db, env, clientId, "google", email || "Google Calendar", tk.refresh_token);
      resyncCal(db, env, ctx, clientId);
      return new Response(htmlAviso(ico("check") + " Google Calendar sincronizado con tu plan. Cada pieza aparecerá en tu calendario — cierra esta pestaña.", true), { headers: { "content-type": "text/html; charset=utf-8" } });
    }
    if (method === "GET" && pathname === "/api/mscal/connect") {
      if (!env.MSCAL_CLIENT_ID || !env.MSCAL_CLIENT_SECRET) {
        return new Response(htmlAviso("La conexión con Outlook estará disponible en breve — Pablo la activa contigo (la infraestructura ya está montada)."), { headers: { "content-type": "text/html; charset=utf-8" } });
      }
      const state = randHex(8) + "." + me.id;
      const auth = new URL("https://login.microsoftonline.com/common/oauth2/v2.0/authorize");
      auth.searchParams.set("client_id", env.MSCAL_CLIENT_ID);
      auth.searchParams.set("redirect_uri", `${baseDe(req, env)}/api/mscal/callback`);
      auth.searchParams.set("response_type", "code");
      auth.searchParams.set("scope", "offline_access Calendars.ReadWrite User.Read");
      auth.searchParams.set("state", state);
      return new Response(null, { status: 302, headers: { location: auth.toString() } });
    }
    if (method === "GET" && pathname === "/api/mscal/callback") {
      const u = new URL(req.url);
      const code = u.searchParams.get("code");
      const clientId = Number((u.searchParams.get("state") || ".0").split(".").pop());
      if (!code || !clientId) return new Response(htmlAviso("Callback incompleto."), { headers: { "content-type": "text/html; charset=utf-8" }, status: 400 });
      const tk = await sfFetch("https://login.microsoftonline.com/common/oauth2/v2.0/token", {
        method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ code, client_id: env.MSCAL_CLIENT_ID, client_secret: env.MSCAL_CLIENT_SECRET, redirect_uri: `${baseDe(req, env)}/api/mscal/callback`, grant_type: "authorization_code" }),
      }).then((r) => r.json()).catch(() => null);
      if (!tk || !tk.refresh_token) return new Response(htmlAviso("No se pudo completar el permiso: " + escHtml(tk?.error_description || "error de Microsoft")), { headers: { "content-type": "text/html; charset=utf-8" }, status: 400 });
      let email = "";
      try {
        const me2 = await sfFetch("https://graph.microsoft.com/v1.0/me", { headers: { authorization: "Bearer " + tk.access_token } }).then((r) => r.json());
        email = me2.mail || me2.userPrincipalName || "";
      } catch (_) {}
      await upsertCal(db, env, clientId, "outlook", email || "Outlook Calendar", tk.refresh_token);
      resyncCal(db, env, ctx, clientId);
      return new Response(htmlAviso(ico("check") + " Outlook sincronizado con tu plan. Cada pieza aparecerá en tu calendario — cierra esta pestaña.", true), { headers: { "content-type": "text/html; charset=utf-8" } });
    }

    if (method === "GET" && pathname === "/api/myconnection") {
      const a = await db.prepare("SELECT username, token_exp, status FROM social_accounts WHERE client_id = ? AND platform = 'instagram'").bind(me.id).first();
      return j(a ? { conectada: a.status === "activa", username: a.username, caduca: a.token_exp } : { conectada: false });
    }

    // ---------- OAuth Instagram (el cliente conecta la suya desde PRODUCTO) ----------
    if (method === "GET" && pathname === "/api/myig/connect") {
      if (!env.IG_APP_ID || !env.IG_APP_SECRET) {
        return new Response(htmlAviso("La conexión con Instagram estará disponible en breve — Pablo la activa contigo (la infraestructura ya está montada)."), { headers: { "content-type": "text/html; charset=utf-8" } });
      }
      // F2/F3: la cookie ig_state la exige el callback (/api/ig/callback). El conector del CLIENTE
      // también tiene que ponerla (antes solo la ponía /api/ig/connect de admin y toda conexión del
      // cliente acababa en «Conexión expirada o abierta en otra pestaña»). Mismo nonce en cookie y state.
      const nonce = randHex(16);
      const state = nonce + "." + me.id;
      const auth = new URL("https://www.instagram.com/oauth/authorize");
      auth.searchParams.set("client_id", env.IG_APP_ID);
      auth.searchParams.set("redirect_uri", `${baseDe(req, env)}/api/ig/callback`);
      auth.searchParams.set("response_type", "code");
      auth.searchParams.set("scope", "instagram_business_basic,instagram_business_content_publish,instagram_business_manage_insights,instagram_business_manage_comments,instagram_business_manage_messages");
      auth.searchParams.set("state", state);
      return new Response(null, { status: 302, headers: {
        location: auth.toString(),
        "set-cookie": `ig_state=${nonce}; Path=/api/ig; HttpOnly; Secure; SameSite=Lax; Max-Age=900`,
      } });
    }
    if (method === "POST" && pathname === "/api/myig/disconnect") {
      await db.prepare("DELETE FROM social_accounts WHERE client_id = ? AND platform = 'instagram'").bind(me.id).run();
      return j({ ok: true });
    }

    // ---------- estado + OAuth YouTube (el cliente conecta su canal desde CONEXIONES; F4) ----------
    if (method === "GET" && pathname === "/api/myyt") {
      const a = await db.prepare("SELECT username, token_exp, status FROM social_accounts WHERE client_id = ? AND platform = 'youtube'").bind(me.id).first();
      return j(a ? { conectada: a.status === "activa", username: a.username, caduca: a.token_exp } : { conectada: false });
    }
    if (method === "GET" && pathname === "/api/yt/connect") {
      if (!env.GCAL_CLIENT_ID || !env.GCAL_CLIENT_SECRET) {
        return new Response(htmlAviso("La conexión con YouTube estará disponible en breve — Pablo la activa contigo (la infraestructura ya está montada)."), { headers: { "content-type": "text/html; charset=utf-8" } });
      }
      const state = randHex(8) + "." + me.id;
      const auth = new URL("https://accounts.google.com/o/oauth2/v2/auth");
      auth.searchParams.set("client_id", env.GCAL_CLIENT_ID);
      auth.searchParams.set("redirect_uri", `${baseDe(req, env)}/api/yt/callback`);
      auth.searchParams.set("response_type", "code");
      auth.searchParams.set("scope", "https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.force-ssl");
      auth.searchParams.set("access_type", "offline");
      auth.searchParams.set("prompt", "consent"); // consent → Google devuelve SIEMPRE refresh_token
      auth.searchParams.set("state", state);
      return new Response(null, { status: 302, headers: { location: auth.toString() } });
    }
    if (method === "POST" && pathname === "/api/yt/disconnect") {
      await db.prepare("DELETE FROM social_accounts WHERE client_id = ? AND platform = 'youtube'").bind(me.id).run();
      return j({ ok: true });
    }

    // ---------- estado + OAuth TikTok (TT-BUILD; el botón real solo se pinta si hay secrets) ----------
    if (method === "GET" && pathname === "/api/mytiktok") {
      const a = await db.prepare("SELECT username, token_exp, status FROM social_accounts WHERE client_id = ? AND platform = 'tiktok'").bind(me.id).first();
      // disponible = TT_CLIENT_KEY/TT_CLIENT_SECRET presentes en el worker (booleano, sin exponer nada)
      return j({ disponible: ttConfigurado(env), conectada: !!(a && a.status === "activa"), username: a ? a.username : "", caduca: a ? a.token_exp : "" });
    }
    if (method === "GET" && pathname === "/api/tiktok/connect") {
      if (!ttConfigurado(env)) return new Response(htmlAviso(escHtml(TT_FALTA)), { status: 503, headers: { "content-type": "text/html; charset=utf-8" } });
      const state = randHex(8) + "." + me.id;
      const auth = new URL("https://www.tiktok.com/v2/auth/authorize/");
      auth.searchParams.set("client_key", env.TT_CLIENT_KEY);
      auth.searchParams.set("response_type", "code");
      auth.searchParams.set("scope", "user.info.basic,video.upload"); // video.upload = modo borrador (inbox)
      auth.searchParams.set("redirect_uri", `${baseDe(req, env)}/api/tiktok/callback`);
      auth.searchParams.set("state", state);
      return new Response(null, { status: 302, headers: { location: auth.toString() } });
    }
    if (method === "POST" && pathname === "/api/tiktok/disconnect") {
      if (!ttConfigurado(env)) return err(TT_FALTA, 503);
      await db.prepare("DELETE FROM social_accounts WHERE client_id = ? AND platform = 'tiktok'").bind(me.id).run();
      return j({ ok: true });
    }
    // POST /api/tiktok/post {piece_id}: manda una pieza PROPIA a la bandeja de TikTok como borrador
    // (ttPostDraft). Es el endpoint de publicación al que apunta la comprobación del smoke: sin
    // secrets responde 503 con la instrucción (TT_FALTA) ANTES de validar la pieza; con sesión de un
    // cliente solo puede tocar sus piezas. El trigger admin (/api/admin/tiktok/draft/:pieceId) sigue
    // para pruebas con cualquier pieza; el post real (Direct Post audited) se cablea a la cola
    // social-queue cuando la app pase el audit.
    if (method === "POST" && pathname === "/api/tiktok/post") {
      if (!ttConfigurado(env)) return err(TT_FALTA, 503);
      const b = await req.json().catch(() => ({}));
      const pieceId = Number(b.piece_id);
      if (!pieceId) return err("piece_id obligatorio");
      const p = await db.prepare("SELECT id FROM pieces WHERE id = ? AND client_id = ?").bind(pieceId, me.id).first();
      if (!p) return err("Pieza no encontrada", 404);
      const r = await ttPostDraft(db, env, me.id, pieceId);
      if (r.error) return err(r.error, r.status || 502);
      return j(r);
    }

    // ---------- notas de estudio del cliente ----------
    const mNote = pathname.match(/^\/api\/mynote\/(\d+)$/);
    if (mNote && (method === "GET" || method === "PUT")) {
      const pieceId = Number(mNote[1]);
      const p = await db.prepare("SELECT id FROM pieces WHERE id = ? AND client_id = ?").bind(pieceId, me.id).first();
      if (!p) return err("Pieza no encontrada", 404);
      if (method === "PUT") {
        const b = await req.json().catch(() => ({}));
        await db.prepare(
          `INSERT INTO piece_notes (client_id, piece_id, notes, script_override) VALUES (?,?,?,?)
           ON CONFLICT(client_id, piece_id) DO UPDATE SET notes = excluded.notes,
             script_override = excluded.script_override, updated_at = datetime('now')`
        ).bind(me.id, pieceId, JSON.stringify(Array.isArray(b.notes) ? b.notes.slice(0, 30) : []), String(b.script_override || "").slice(0, 20000)).run();
        return j({ ok: true });
      }
      const n = await db.prepare("SELECT notes, script_override FROM piece_notes WHERE client_id = ? AND piece_id = ?").bind(me.id, pieceId).first();
      return j({ notes: n ? JSON.parse(n.notes || "[]") : [], script_override: n ? n.script_override || "" : "" });
    }

    if (method === "POST" && pathname === "/api/upload") {
      if (!env.DROPS) return err("El almacenamiento de vídeos (R2) todavía no está activado en la cuenta — avísanos y lo encendemos", 503);
      const form = await req.formData();
      const file = form.get("file");
      const pieceId = Number(form.get("pieceId"));
      if (!file || typeof file === "string" || !pieceId) return err("Archivo y pieza obligatorios");
      const p = await db.prepare("SELECT id, day, title, status, video_ref FROM pieces WHERE id = ? AND client_id = ?").bind(pieceId, me.id).first();
      if (!p) return err("Pieza no encontrada", 404);
      // convención NAS (T6.1): CLIENTE_CF_NNNN_Tn.ext (toma = MAX(_Tn) de la pieza + 1;
      // COUNT+1 colisionaba con el flujo Reemplazar — ver nextTakeN)
      const ext = (file.name.match(/\.([a-z0-9]+)$/i) || [, "mp4"])[1].toLowerCase();
      const ref = canonRef(p.video_ref, pieceId);
      const nToma = await nextTakeN(db, env, pieceId, me.slug, ref, ext);
      const nombreToma = `${me.slug.toUpperCase()}_${ref}_T${nToma}.${ext}`;
      const key = `${me.slug}/${ref}/${nombreToma}`;
      await env.DROPS.put(key, file.stream(), { httpMetadata: { contentType: file.type || "video/mp4" } });
      await db.prepare("INSERT INTO assets (piece_id, client_id, r2_key, filename, size) VALUES (?,?,?,?,?)")
        .bind(pieceId, me.id, key, nombreToma, file.size).run();
      await db.prepare("UPDATE pieces SET status = 'grabado', updated_at = datetime('now') WHERE id = ?").bind(pieceId).run();
      await aviso(db, me.id, pieceId, "Tu vídeo «" + p.title + "» llegó bien — ya está con el equipo de edición.");
      return j({ ok: true, filename: nombreToma, size: file.size, status: "grabado" });
    }

    if (method === "GET" && pathname === "/api/analysis") {
      // gates de guiones: ANÁLISIS también excluye lo no aprobado (sin métricas no pinta nada,
      // pero el JSON tampoco debe llevar títulos/guiones sin pasar el gate)
      const { results } = await db.prepare("SELECT * FROM pieces WHERE client_id = ? AND review_status = 'aprobado' ORDER BY day").bind(me.id).all();
      const ids = results.map((p) => p.id);
      const metrics = await latestMetrics(db, ids);
      const assets = await latestAssets(db, ids);
      const { results: fb } = await db.prepare("SELECT piece_id, vote FROM feedback WHERE client_id = ?").bind(me.id).all();
      const votes = {};
      for (const f of fb) votes[f.piece_id] = f.vote;
      return j({
        today: madridToday(),
        pieces: results.map((p) => ({
          ...pieceShape(p),
          // el id que espera /api/take es el del ASSET, no el de la pieza (antes se mandaba p.id y el
          // reproductor de ANÁLISIS/INFORME daba 404: el vídeo salía en negro pese a tener toma)
          takeId: assets[p.id] ? assets[p.id].id : null,
          metrics: metrics[p.id] || null,
          vote: votes[p.id] || null,
        })),
      });
    }
  }

  // ---------- auth admin ----------
  // Accesos del equipo (tour 06-11): mismo panel, perfil distinto. El subject lleva el perfil
  // (admin:ana / admin:miguel) — el auth de /api/admin/* sigue siendo role='admin' para todos.
  if (method === "POST" && pathname === "/api/admin/login") {
    const { code } = await req.json().catch(() => ({}));
    const c = String(code || "");
    const perfil = !c ? "" : (c === String(env.ADMIN_CODE) ? "admin" : (env.ANA_CODE && c === String(env.ANA_CODE) ? "admin:ana" : (env.MIGUEL_CODE && c === String(env.MIGUEL_CODE) ? "admin:miguel" : "")));
    if (!perfil) return err("Código incorrecto", 401);
    return createSession(db, perfil, "admin");
  }

  // GET /api/admin/profile — quién está dentro (para el panel por perfil de pages-admin)
  if (method === "GET" && pathname === "/api/admin/profile") {
    const s2 = await requireRole(db, req, "admin");
    if (!s2) return err("No autorizado", 401);
    const suj = String(s2.subject || "admin");
    return j({ perfil: suj.startsWith("admin:") ? suj.slice(6) : "pablo" });
  }

  if (pathname.startsWith("/api/admin/")) {
    const s = await requireRole(db, req, "admin");
    if (!s) return err("No autorizado", 401);
    // D4: los 3 códigos siguen entrando como admin, pero el subject acota la ESCRITURA. Pablo
    // todo; Miguel contenido; Ana performance/bandeja/loop; cualquier otro perfil solo lectura.
    if (!adminPuedeEscribir(perfilAdmin(s), method, pathname)) return err("Tu perfil no puede escribir en esta sección (solo lectura)", 403);

    if (method === "GET" && pathname === "/api/admin/overview") {
      const clients = await db.prepare(
        `SELECT c.*, (SELECT COUNT(*) FROM pieces p WHERE p.client_id = c.id) AS pieces_total,
                (SELECT COUNT(*) FROM pieces p WHERE p.client_id = c.id AND p.status = 'grabado') AS waiting_edit
         FROM clients c ORDER BY c.id DESC`
      ).all();
      const drops = await db.prepare(
        `SELECT a.*, c.name AS client_name, p.day, p.title FROM assets a
         JOIN clients c ON c.id = a.client_id JOIN pieces p ON p.id = a.piece_id
         ORDER BY a.id DESC LIMIT 25`
      ).all();
      return j({ clients: clients.results || clients, drops: drops.results || drops });
    }

    if (method === "GET" && pathname === "/api/admin/inbox") {
      const { results } = await db.prepare(
        `SELECT r.id, r.tipo, r.nota, r.status, r.created_at, c.name AS client_name
         FROM requests r JOIN clients c ON c.id = r.client_id
         WHERE r.tipo IN ('bug','feature','otro')
         ORDER BY r.id DESC LIMIT 20`
      ).all();
      const { results: votos } = await db.prepare(
        `SELECT nota AS feature, COUNT(*) AS n FROM requests WHERE tipo = 'voto' GROUP BY nota ORDER BY n DESC LIMIT 10`
      ).all();
      const { results: leads } = await db.prepare("SELECT * FROM leads ORDER BY id DESC LIMIT 20").all();
      return j({ reports: results || [], votos: votos || [], leads: leads || [] });
    }

    // ---------- lead magnets propios (quiz / muestra) ----------
    if (method === "GET" && pathname === "/api/admin/funnel") {
      const { results: quiz } = await db.prepare(
        `SELECT id, token, debil, email, utm_campaign, created_at FROM quiz_sesiones ORDER BY id DESC LIMIT 25`
      ).all();
      const { results: muestras } = await db.prepare(
        `SELECT id, token, nombre, email, marca, estado, email_enviado, entregado_manual, created_at FROM muestras ORDER BY id DESC LIMIT 25`
      ).all();
      return j({ quiz: quiz || [], muestras: muestras || [] });
    }
    const mMuestraGenerar = pathname.match(/^\/api\/admin\/muestra\/(\d+)\/generar$/);
    if (mMuestraGenerar && method === "POST") {
      const m = await db.prepare("SELECT * FROM muestras WHERE id = ?").bind(Number(mMuestraGenerar[1])).first();
      if (!m) return err("Muestra no encontrada", 404);
      const prompts = muestraPrompts(m);
      const generated = await settingLLM(env, prompts.system, prompts.user, { maxTokens: 5000, timeoutMs: 60000 });
      if (generated.error) return err("El motor no pudo generar el borrador: " + generated.error, 502);
      let resultado;
      try { resultado = normalizaMuestraResultado(generated.data); } catch (e) { return err("El motor devolvió un JSON que no encaja con la muestra", 502); }
      await db.prepare("UPDATE muestras SET resultado = ?, estado = 'en_revision', revisor = ?, updated_at = datetime('now') WHERE id = ?")
        .bind(JSON.stringify(resultado), perfilAdmin(s), m.id).run();
      const actualizada = await db.prepare("SELECT * FROM muestras WHERE id = ?").bind(m.id).first();
      return j({ ok: true, incompleta: !muestraResultadoListo(resultado), muestra: adminMuestra(actualizada) });
    }
    const mMuestraEnviar = pathname.match(/^\/api\/admin\/muestra\/(\d+)\/enviar$/);
    if (mMuestraEnviar && method === "POST") {
      const m = await db.prepare("SELECT * FROM muestras WHERE id = ?").bind(Number(mMuestraEnviar[1])).first();
      if (!m) return err("Muestra no encontrada", 404);
      if (!["lista_para_enviar", "enviada"].includes(m.estado) || !muestraResultadoListo(m.resultado || "{}")) return err("Primero marca una muestra completa como lista para enviar", 409);
      if (m.email_enviado) return j({ ok: true, dedupe: true, muestra: adminMuestra(m) });
      const base = String(env.PUBLIC_BASE || new URL(req.url).origin).replace(/\/+$/, "");
      const url = base + "/muestra/" + m.token;
      const sent = await enviarEmailMuestra(env, { to: m.email, nombre: m.nombre, url });
      if (!sent) return err("El email no está operativo. Copia el enlace y usa la entrega manual.", 502);
      await db.prepare("UPDATE muestras SET email_enviado = 1, estado = 'enviada', revisor = ?, updated_at = datetime('now') WHERE id = ?").bind(perfilAdmin(s), m.id).run();
      const actualizada = await db.prepare("SELECT * FROM muestras WHERE id = ?").bind(m.id).first();
      return j({ ok: true, url, muestra: adminMuestra(actualizada) });
    }
    const mMuestra = pathname.match(/^\/api\/admin\/muestra\/(\d+)$/);
    if (mMuestra && method === "GET") {
      const m = await db.prepare("SELECT * FROM muestras WHERE id = ?").bind(Number(mMuestra[1])).first();
      if (!m) return err("Muestra no encontrada", 404);
      return j({ muestra: adminMuestra(m) });
    }
    if (mMuestra && method === "PATCH") {
      const b = await req.json().catch(() => ({}));
      const actual = await db.prepare("SELECT * FROM muestras WHERE id = ?").bind(Number(mMuestra[1])).first();
      if (!actual) return err("Muestra no encontrada", 404);
      const ESTADOS = ["recibida", "en_revision", "lista_para_enviar", "enviada", "error"];
      const sets = [];
      const vals = [];
      let resultado = null;
      if ("resultado" in b) {
        try { resultado = normalizaMuestraResultado(b.resultado); } catch (e) { return err(e.message || "Resultado JSON no válido"); }
        sets.push("resultado = ?");
        vals.push(JSON.stringify(resultado));
      }
      if ("estado" in b) {
        if (!ESTADOS.includes(b.estado)) return err("estado no válido");
        if (["lista_para_enviar", "enviada"].includes(b.estado)) {
          const candidato = resultado || actual.resultado || "{}";
          if (!muestraResultadoListo(candidato)) return err("La muestra necesita 5 temas, 5 hooks, 3 CTAs, el hueco, 7 guiones completos y los dos cierres");
        }
        sets.push("estado = ?");
        vals.push(b.estado);
      }
      if ("email_enviado" in b) { sets.push("email_enviado = ?"); vals.push(b.email_enviado ? 1 : 0); }
      if ("entregado_manual" in b) { sets.push("entregado_manual = ?"); vals.push(b.entregado_manual ? 1 : 0); }
      if ("notas" in b) { sets.push("notas = ?"); vals.push(String(b.notas ?? "").slice(0, 10000)); }
      if (!sets.length) return err("Nada que actualizar");
      sets.push("revisor = ?");
      vals.push(perfilAdmin(s));
      sets.push("updated_at = datetime('now')");
      await db.prepare(`UPDATE muestras SET ${sets.join(", ")} WHERE id = ?`).bind(...vals, actual.id).run();
      const m = await db.prepare("SELECT * FROM muestras WHERE id = ?").bind(actual.id).first();
      return j({ ok: true, muestra: adminMuestra(m) });
    }
    // alta manual de solicitud (Ana pasa un contacto por teléfono/WhatsApp)
    if (method === "POST" && pathname === "/api/admin/leads") {
      const b = await req.json().catch(() => ({}));
      const v = (x) => String(x ?? "").trim();
      const nombre = v(b.nombre), email = v(b.email), marca = v(b.marca);
      if (nombre.length < 2 || nombre.length > 80 || marca.length < 2 || marca.length > 120) return err("Nombre y marca son obligatorios");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 120) return err("Email no válido");
      const r = await db.prepare(
        "INSERT INTO leads (nombre, email, telefono, marca, instagram, mensaje, notas, ip_hash, status) VALUES (?,?,?,?,?,?,?, 'manual', 'recibida')"
      ).bind(nombre, email, v(b.telefono).slice(0, 40), marca, v(b.instagram).slice(0, 60), v(b.mensaje).slice(0, 1000), v(b.notas).slice(0, 20000)).run();
      return j({ ok: true, id: r.meta?.last_row_id });
    }

    const mLead = pathname.match(/^\/api\/admin\/lead\/(\d+)$/);
    if (mLead && method === "GET") {
      const l = await db.prepare("SELECT * FROM leads WHERE id = ?").bind(Number(mLead[1])).first();
      if (!l) return err("Solicitud no encontrada", 404);
      return j({ lead: l });
    }
    if (mLead && method === "PATCH") {
      const b = await req.json().catch(() => ({}));
      const ESTADOS = ["recibida", "atendida", "call_venta", "confirmado"];
      if ("status" in b && !ESTADOS.includes(b.status)) return err("status no válido (recibida, atendida, call_venta, confirmado)");
      if (!("status" in b) && !("notas" in b) && !("venta_transcript" in b) && !("ana_form" in b)) return err("Nada que actualizar");
      if ("status" in b) await db.prepare("UPDATE leads SET status = ? WHERE id = ?").bind(b.status, Number(mLead[1])).run();
      if ("notas" in b) await db.prepare("UPDATE leads SET notas = ? WHERE id = ?").bind(String(b.notas ?? "").slice(0, 100000), Number(mLead[1])).run();
      if ("venta_transcript" in b) await db.prepare("UPDATE leads SET venta_transcript = ? WHERE id = ?").bind(String(b.venta_transcript ?? "").slice(0, 400000), Number(mLead[1])).run();
      if ("ana_form" in b) await db.prepare("UPDATE leads SET ana_form = ? WHERE id = ?").bind(String(b.ana_form ?? "").slice(0, 200000), Number(mLead[1])).run();
      const l = await db.prepare("SELECT * FROM leads WHERE id = ?").bind(Number(mLead[1])).first();
      return j({ ok: true, lead: l });
    }
    if (mLead && method === "DELETE") {
      await db.prepare("DELETE FROM leads WHERE id = ?").bind(Number(mLead[1])).run();
      return j({ ok: true });
    }
    // P1 — registro de pago en la solicitud: {plan, status, promo} (lo anota Ana/gestor en la
    // call de venta). plan 'none' borra el plan; status '' limpia el estado.
    const mLeadPago = pathname.match(/^\/api\/admin\/lead\/(\d+)\/pago$/);
    if (mLeadPago && method === "PATCH") {
      const b = await req.json().catch(() => ({}));
      const p = normPago(b);
      if (p.error) return err(p.error);
      const id = Number(mLeadPago[1]);
      const l = await db.prepare("SELECT id FROM leads WHERE id = ?").bind(id).first();
      if (!l) return err("Solicitud no encontrada", 404);
      await db.prepare(`UPDATE leads SET ${p.ok.sets.join(", ")} WHERE id = ?`).bind(...p.ok.vals, id).run();
      const out = await db.prepare("SELECT id, pago_plan, pago_status, pago_promo FROM leads WHERE id = ?").bind(id).first();
      return j({ ok: true, lead: out });
    }
    // confirmado → cliente: crea el cliente, arranca el onboarding y marca el lead
    const mConv = pathname.match(/^\/api\/admin\/lead\/(\d+)\/convert$/);
    if (mConv && method === "POST") {
      const lead = await db.prepare("SELECT * FROM leads WHERE id = ?").bind(Number(mConv[1])).first();
      if (!lead) return err("Solicitud no encontrada", 404);
      if (lead.status !== "confirmado") return err("La solicitud tiene que estar en «confirmado» para crear el cliente");
      if (lead.client_id) return j({ ok: true, client_id: lead.client_id, code: null, existed: true });
      const dup = await db.prepare("SELECT id FROM clients WHERE lower(email) = lower(?)").bind(lead.email).first();
      if (dup) {
        await db.prepare("UPDATE leads SET status = 'cliente', client_id = ? WHERE id = ?").bind(dup.id, lead.id).run();
        return j({ ok: true, client_id: dup.id, code: null, existed: true });
      }
      const base = String(lead.nombre).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "cliente";
      const digitos = [...crypto.getRandomValues(new Uint8Array(2))].map((x) => x % 10).join("");
      const code = base.toUpperCase().slice(0, 8) + "-" + digitos;
      const h = await sha256hex(code);
      const contacto = lead.telefono ? "https://wa.me/" + String(lead.telefono).replace(/[^0-9]/g, "") : "";
      let slug = base, clientId = null;
      for (let i = 0; i < 5 && clientId === null; i++) {
        try {
          const r = await db.prepare("INSERT INTO clients (name, slug, email, code_hash, strategy, contacto) VALUES (?,?,?,?,?,?)")
            .bind(lead.nombre, slug, lead.email, h, "", contacto).run();
          clientId = r.meta?.last_row_id;
        } catch (_) { slug = base + "-" + (i + 2); }
      }
      if (!clientId) return err("No se pudo crear el cliente (conflicto de slug)", 500);
      // la fila nace vacía: el transcript de la call de venta y el form de Ana viajan al onboarding
      await db.prepare("INSERT INTO onboarding (client_id, lead_id, call_transcript, ana_form) VALUES (?,?,?,?)")
        .bind(clientId, lead.id, lead.venta_transcript || "", lead.ana_form || "").run();
      await db.prepare("UPDATE leads SET status = 'cliente', client_id = ? WHERE id = ?").bind(clientId, lead.id).run();
      return j({ ok: true, client_id: clientId, code });
    }
    const mOnb = pathname.match(/^\/api\/admin\/onboarding\/(\d+)$/);
    if (mOnb && method === "PATCH") {
      const b = await req.json().catch(() => ({}));
      const call = String(b.call_transcript ?? "").slice(0, 400000);
      const ana = String(b.ana_brief ?? "").slice(0, 200000);
      const anaForm = String(b.ana_form ?? "").slice(0, 200000);
      const inv = String(b.investigacion ?? "").slice(0, 200000);
      const notas = String(b.notas ?? "").slice(0, 200000);
      const web = String(b.web ?? "").slice(0, 2000);
      await db.prepare(
        `INSERT INTO onboarding (client_id, call_transcript, ana_brief, ana_form, investigacion, notas, web, updated_at)
         VALUES (?,?,?,?,?,?,?, datetime('now'))
         ON CONFLICT(client_id) DO UPDATE SET call_transcript = excluded.call_transcript,
           ana_brief = excluded.ana_brief, ana_form = excluded.ana_form,
           investigacion = excluded.investigacion,
           notas = excluded.notas, web = excluded.web, updated_at = datetime('now')`
      ).bind(Number(mOnb[1]), call, ana, anaForm, inv, notas, web).run();
      return j({ ok: true, updated_at: new Date().toISOString().slice(0, 19).replace("T", " ") });
    }

    if (method === "POST" && pathname === "/api/admin/clients") {
      const b = await req.json().catch(() => ({}));
      if (!b.name || !b.email || !b.code) return err("name, email y code obligatorios");
      const slug = String(b.slug || b.name).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      const h = await sha256hex(String(b.code));
      const r = await db.prepare("INSERT INTO clients (name, slug, email, code_hash, strategy) VALUES (?,?,?,?,?)")
        .bind(b.name, slug, String(b.email).trim(), h, b.strategy || "").run();
      return j({ ok: true, id: r.meta?.last_row_id, slug });
    }

    const mC = pathname.match(/^\/api\/admin\/client\/(\d+)$/);
    if (mC && method === "DELETE") {
      const id = Number(mC[1]);
      const c = await db.prepare("SELECT id, slug FROM clients WHERE id = ?").bind(id).first();
      if (!c) return err("Cliente no encontrado", 404);
      const { results: pids } = await db.prepare("SELECT id FROM pieces WHERE client_id = ?").bind(id).all();
      const ids = (pids || []).map((p) => p.id);
      for (let i = 0; i < ids.length; i += 90) {
        const ph = ids.slice(i, i + 90).map(() => "?").join(",");
        const chunk = ids.slice(i, i + 90);
        await db.prepare(`DELETE FROM feedback WHERE piece_id IN (${ph})`).bind(...chunk).run();
        await db.prepare(`DELETE FROM metrics WHERE piece_id IN (${ph})`).bind(...chunk).run();
        await db.prepare(`DELETE FROM piece_notes WHERE piece_id IN (${ph})`).bind(...chunk).run();
        await db.prepare(`DELETE FROM social_posts WHERE piece_id IN (${ph})`).bind(...chunk).run();
      }
      // vídeos del cliente en R2 (tomas + pre-onboarding), bajo el prefijo slug/
      try {
        if (env.DROPS) {
          let cur;
          do {
            cur = await env.DROPS.list({ prefix: c.slug + "/" });
            if (cur.objects.length) await env.DROPS.delete(cur.objects.map((o) => o.key));
          } while (cur.truncated);
        }
      } catch (_) {}
      await db.prepare("DELETE FROM assets WHERE client_id = ?").bind(id).run();
      await db.prepare("DELETE FROM pieces WHERE client_id = ?").bind(id).run();
      await db.prepare("DELETE FROM sessions WHERE subject = ?").bind("client:" + id).run();
      await db.prepare("DELETE FROM social_accounts WHERE client_id = ?").bind(id).run();
      await db.prepare("DELETE FROM cal_accounts WHERE client_id = ?").bind(id).run();
      await db.prepare("DELETE FROM avisos WHERE client_id = ?").bind(id).run();
      await db.prepare("DELETE FROM requests WHERE client_id = ?").bind(id).run();
      // pestaña Ponderaciones (2026-10-09): las filas del gate no deben quedar huérfanas
      await db.prepare("DELETE FROM ponderaciones WHERE client_id = ?").bind(id).run();
      await db.prepare("DELETE FROM ofertas WHERE client_id = ?").bind(id).run();
      await db.prepare("DELETE FROM onboarding WHERE client_id = ?").bind(id).run();
      // si venía de una solicitud, la solicitud vuelve a «confirmado» para poder reconvertir
      await db.prepare("UPDATE leads SET status = 'confirmado', client_id = NULL WHERE client_id = ?").bind(id).run();
      await db.prepare("DELETE FROM clients WHERE id = ?").bind(id).run();
      return j({ ok: true });
    }
    if (mC && method === "GET") {
      const c = await db.prepare("SELECT * FROM clients WHERE id = ?").bind(Number(mC[1])).first();
      if (!c) return err("Cliente no encontrado", 404);
      const { results: pieces } = await db.prepare("SELECT * FROM pieces WHERE client_id = ? ORDER BY day").bind(c.id).all();
      const metrics = await latestMetrics(db, pieces.map((p) => p.id));
      const pub = pieces.filter((p) => metrics[p.id]);
      const totales = { vistas: 0, alcance: 0, likes: 0, compartidos: 0 };
      for (const p of pub) { totales.vistas += metrics[p.id].views; totales.alcance += metrics[p.id].reach; totales.likes += metrics[p.id].likes; totales.compartidos += metrics[p.id].shares; }
      const top = [...pub].sort((a, b) => metrics[b.id].views - metrics[a.id].views).slice(0, 3)
        .map((p) => ({ id: p.id, day: p.day, title: p.title, views: metrics[p.id].views, likes: metrics[p.id].likes }));
      const reqs = await db.prepare("SELECT * FROM requests WHERE client_id = ? ORDER BY id DESC LIMIT 25").bind(c.id).all();
      const avPend = await db.prepare("SELECT * FROM avisos WHERE client_id = ? AND status = 'pendiente' ORDER BY id DESC LIMIT 25").bind(c.id).all();
      const fbk = await db.prepare(
        `SELECT f.piece_id, f.vote FROM feedback f JOIN pieces p ON p.id = f.piece_id WHERE p.client_id = ?`
      ).bind(c.id).all();
      const onb = await db.prepare("SELECT * FROM onboarding WHERE client_id = ?").bind(c.id).first();
      // P2: tareas de recolección del pipeline (handle + plataforma + URL exacta para JEV + tipo) para la ficha del admin
      const recol = await db.prepare(
        "SELECT id, handle, estado, created_at, plataforma, url, tipo FROM pipeline_recoleccion WHERE client_id = ? ORDER BY id"
      ).bind(c.id).all();
      // «Qué pide tu audiencia»: últimas señales + totales
      const audSen = await db.prepare(
        "SELECT autor, texto, likes, publicado_ts, media_ref FROM audiencia_senales WHERE client_id = ? ORDER BY id DESC LIMIT 30"
      ).bind(c.id).all();
      const audTot = await db.prepare(
        "SELECT COUNT(*) AS n, MAX(created_at) AS ultima FROM audiencia_senales WHERE client_id = ?"
      ).bind(c.id).first();
      return j({
        client: c,
        pieces: pieces.map((p) => ({
          ...pieceShape(p), metrics: metrics[p.id] || null,
          // capa long del redactor-YT (F2/F4) para la sub-fila YT del editor de /admin
          titulo_b: p.titulo_b || "", capitulos: p.capitulos || "", tags: jsonArr(p.tags),
          thumbnail: p.thumbnail || "", shorts: jsonArr(p.shorts), thumb_key: p.thumb_key || "",
          // mesa de guiones (2026-10-02): la nota del gestor se precarga en el detalle de la pieza
          gestor_nota: p.gestor_nota || "",
        })),
        totales, top,
        requests: reqs.results || reqs,
        avisos: avPend.results || avPend,
        feedback: fbk.results || fbk,
        onboarding: onb || null,
        recoleccion: recol.results || [],
        // «Qué pide tu audiencia»: señales recientes + contadores para la ficha del admin
        audiencia: {
          total: (audTot && audTot.n) || 0,
          ultima: (audTot && audTot.ultima) || "",
          senales: audSen.results || [],
        },
      });
    }
    if (mC && method === "PATCH") {
      const b = await req.json().catch(() => ({}));
      // name y email NO van por aquí: solo por POST /api/admin/client/:id/acceso, que valida
      // formato y dedupe (email es UNIQUE y el login compara lower(email) — un PATCH sin
      // validación rompería el acceso con un 500 en vez de un 409 explicativo).
      const fields = ["strategy", "nicho", "voz", "diferenciador", "historia", "preferencias", "experiencia", "contacto", "notas", "status", "tier", "style_status", "style_proposal"];
      const sets = [], vals = [];
      for (const f of fields) if (f in b) { sets.push(`${f} = ?`); vals.push(String(b[f] ?? "")); }
      if (!sets.length) return err("Nada que actualizar");
      vals.push(Number(mC[1]));
      await db.prepare(`UPDATE clients SET ${sets.join(", ")} WHERE id = ?`).bind(...vals).run();
      return j({ ok: true });
    }
    // Contacto y acceso del cliente: nombre, email (validado + dedupe, case-insensitive como el
    // login) y código de acceso. El código se guarda como sha256 (code_hash) — en claro SOLO en
    // la respuesta que lo fija, nunca vuelve a ser legible.
    const mAcc = pathname.match(/^\/api\/admin\/client\/(\d+)\/acceso$/);
    if (mAcc && method === "POST") {
      const b = await req.json().catch(() => ({}));
      const id = Number(mAcc[1]);
      const c = await db.prepare("SELECT id, name, slug, email FROM clients WHERE id = ?").bind(id).first();
      if (!c) return err("Cliente no encontrado", 404);
      const out = {};
      if ("name" in b) {
        const name = String(b.name ?? "").trim().slice(0, 120);
        if (name.length < 2) return err("Nombre demasiado corto");
        await db.prepare("UPDATE clients SET name = ? WHERE id = ?").bind(name, id).run();
        out.name = name;
      }
      if ("email" in b) {
        const email = String(b.email ?? "").trim().toLowerCase().slice(0, 120);
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return err("Email no válido");
        const dup = await db.prepare("SELECT id FROM clients WHERE lower(email) = ? AND id != ?").bind(email, id).first();
        if (dup) return err("Ese email ya lo usa otro cliente (id " + dup.id + ")", 409);
        await db.prepare("UPDATE clients SET email = ? WHERE id = ?").bind(email, id).run();
        out.email = email;
      }
      let codigo = null;
      if (b.generar) {
        // mismo formato que la conversión de solicitud: BASE(-slug)-NN
        const base = String(c.slug || "acceso").toUpperCase().slice(0, 8);
        codigo = base + "-" + [...crypto.getRandomValues(new Uint8Array(2))].map((x) => x % 10).join("");
      } else if ("codigo" in b) {
        codigo = String(b.codigo ?? "").trim();
        if (codigo.length < 6 || codigo.length > 64) return err("El código debe tener entre 6 y 64 caracteres");
      }
      if (codigo) {
        await db.prepare("UPDATE clients SET code_hash = ? WHERE id = ?").bind(await sha256hex(codigo), id).run();
        out.codigo = codigo;
      }
      if (!Object.keys(out).length) return err("Nada que actualizar (name, email, codigo o generar)");
      return j({ ok: true, ...out });
    }
    // P1 — registro de pago en el cliente (mismo esquema que en la solicitud: plan, estado, promo).
    const mCPago = pathname.match(/^\/api\/admin\/client\/(\d+)\/pago$/);
    if (mCPago && method === "PATCH") {
      const b = await req.json().catch(() => ({}));
      const p = normPago(b);
      if (p.error) return err(p.error);
      const id = Number(mCPago[1]);
      const c = await db.prepare("SELECT id FROM clients WHERE id = ?").bind(id).first();
      if (!c) return err("Cliente no encontrado", 404);
      await db.prepare(`UPDATE clients SET ${p.ok.sets.join(", ")} WHERE id = ?`).bind(...p.ok.vals, id).run();
      const out = await db.prepare("SELECT id, pago_plan, pago_status, pago_promo FROM clients WHERE id = ?").bind(id).first();
      return j({ ok: true, client: out });
    }

    // T3.1/T3.2 — circuito de referentes: la propuesta del agente se aprueba (con edits opcionales)
    // o se descarta desde /admin. aprobar acepta body vacío (aprueba lo propuesto) o
    // { fiables, mapa } editados; descartar limpia la propuesta y vuelve al estado ''.
    const mRef = pathname.match(/^\/api\/admin\/client\/(\d+)\/referentes\/(aprobar|descartar)$/);
    if (mRef && method === "POST") {
      const id = Number(mRef[1]);
      const c = await db.prepare("SELECT id, pipeline_status FROM clients WHERE id = ?").bind(id).first();
      if (!c) return err("Cliente no encontrado", 404);
      if (mRef[2] === "descartar") {
        await db.prepare("UPDATE clients SET referentes_propuestos = '', referentes_estado = '' WHERE id = ?").bind(id).run();
        return j({ ok: true, estado: "" });
      }
      const b = await req.json().catch(() => ({}));
      let data;
      if (b.fiables || b.mapa) {
        const nr = normReferentes(b);
        if (nr.error) return err(nr.error);
        data = nr.ok;
      } else {
        const cur = await db.prepare("SELECT referentes_propuestos FROM clients WHERE id = ?").bind(id).first();
        try { data = JSON.parse((cur && cur.referentes_propuestos) || ""); } catch (_) { data = null; }
        if (!data || !Array.isArray(data.fiables) || !data.fiables.length) return err("No hay propuesta válida que aprobar");
        data = { fiables: data.fiables, mapa: Array.isArray(data.mapa) ? data.mapa : [], webs: Array.isArray(data.webs) ? data.webs : [] };
      }
      // el sufijo [SIN VERIFICAR] se limpia al aprobar (contrato del prompt): lo aprobado queda canónico
      data = {
        ...data,
        fiables: data.fiables.map((f) => ({ ...f, handle: limpiarHandle(f && f.handle) })),
        mapa: (Array.isArray(data.mapa) ? data.mapa : []).map((m) => ({ ...m, handle: limpiarHandle(m && m.handle) })),
      };
      const json = JSON.stringify({ ...data, updated_at: new Date().toISOString().slice(0, 19).replace("T", " ") });
      await db.prepare("UPDATE clients SET referentes_propuestos = ?, referentes_estado = 'aprobada' WHERE id = ?")
        .bind(json.slice(0, 100000), id).run();
      // circuito de arranque (2026-10-02): si la máquina estaba en 'referentes' esperando esta
      // aprobación, vuelve a '' — el botón «Analizar» del centro de mandos queda disponible.
      let chain = null;
      if ((c.pipeline_status || "") === "referentes") {
        chain = "";
        await db.prepare("UPDATE clients SET pipeline_status = '', pipeline_note = ? WHERE id = ?")
          .bind("referentes aprobados " + new Date().toISOString().slice(0, 19).replace("T", " ") + " — listo para Analizar", id).run();
      }
      return j({ ok: true, estado: "aprobada", referentes: data, chain });
    }

    // 2026-10-07 — circuito de la forense de cliente (desglose de SUS vídeos + tips): la propuesta
    // (clients.forense_cliente, etapa forense_cliente) se aprueba o descarta desde la ficha. Al
    // resolver, si la máquina estaba en 'forense_cliente' avanza a 'perfil' (el gate humano retiene
    // la etapa, igual que ficha/referentes). Aprobar admite tips/videos editados en el body.
    const mFC = pathname.match(/^\/api\/admin\/client\/(\d+)\/forense-cliente\/(aprobar|descartar)$/);
    if (mFC && method === "POST") {
      const id = Number(mFC[1]);
      const c = await db.prepare("SELECT id, pipeline_status, forense_cliente FROM clients WHERE id = ?").bind(id).first();
      if (!c) return err("Cliente no encontrado", 404);
      const tsFC = new Date().toISOString().slice(0, 19).replace("T", " ");
      const avanzar = async (nota) => {
        if ((c.pipeline_status || "") !== "forense_cliente") return null;
        await db.prepare("UPDATE clients SET pipeline_status = 'perfil', pipeline_note = ? WHERE id = ?").bind(nota + " " + tsFC, id).run();
        return "perfil";
      };
      if (mFC[2] === "descartar") {
        await db.prepare("UPDATE clients SET forense_cliente_estado = 'descartada', experiencia_tips = '' WHERE id = ?").bind(id).run();
        const chain = await avanzar("forense de cliente descartada — sigue el perfil");
        return j({ ok: true, estado: "descartada", chain });
      }
      const b = await req.json().catch(() => ({}));
      let prop;
      try { prop = JSON.parse(c.forense_cliente || ""); } catch (_) { prop = null; }
      if (!prop || typeof prop !== "object") return err("No hay propuesta de forense que aprobar");
      const tips = (b && b.tips && typeof b.tips === "object" && !Array.isArray(b.tips)) ? b.tips : prop.tips;
      if (!tips || typeof tips !== "object" || Array.isArray(tips) || !Object.keys(tips).length) {
        return err("La propuesta no tiene tips válidos que aprobar");
      }
      const videos = (b && Array.isArray(b.videos)) ? b.videos : (Array.isArray(prop.videos) ? prop.videos : []);
      const jsonFC = JSON.stringify({ ...prop, videos, tips, updated_at: tsFC }).slice(0, 500000);
      // los tips aprobados son los que viajan al redactor/perfil (via pipeline-queue → bloque_ficha)
      await db.prepare("UPDATE clients SET forense_cliente = ?, forense_cliente_estado = 'aprobada', experiencia_tips = ? WHERE id = ?")
        .bind(jsonFC, JSON.stringify(tips).slice(0, 200000), id).run();
      const chain = await avanzar("tips de experiencia aprobados — sigue el perfil");
      return j({ ok: true, estado: "aprobada", chain, claves: Object.keys(tips) });
    }

    // T2.1/T2.2 — circuito de ficha: la propuesta del agente (clients.ficha_propuesta) se aplica
    // o se descarta desde /admin. Aplicar respeta los valores existentes no vacíos:
    // col = COALESCE(NULLIF(TRIM(col), ''), propuesta) solo rellena lo que está vacío
    // (TRIM alinea el SQL con la detección JS de la línea siguiente: " " cuenta como vacío).
    const mFicha = pathname.match(/^\/api\/admin\/client\/(\d+)\/ficha\/(aplicar|descartar)$/);
    if (mFicha && method === "POST") {
      const id = Number(mFicha[1]);
      const c = await db.prepare("SELECT id, ficha_propuesta, pipeline_status, referentes_estado FROM clients WHERE id = ?").bind(id).first();
      if (!c) return err("Cliente no encontrado", 404);
      if (mFicha[2] === "descartar") {
        await db.prepare("UPDATE clients SET ficha_propuesta = '', ficha_estado = '' WHERE id = ?").bind(id).run();
        return j({ ok: true, estado: "" });
      }
      let prop;
      try { prop = JSON.parse(c.ficha_propuesta || ""); } catch (_) { prop = null; }
      if (!prop || typeof prop !== "object" || Array.isArray(prop)) return err("No hay propuesta pendiente que aplicar");
      const cols = Object.keys(prop).filter((k) => FICHA_COLS.includes(k));
      if (!cols.length) return err("La propuesta no contiene columnas válidas");
      const cur = await db.prepare(`SELECT ${cols.join(", ")} FROM clients WHERE id = ?`).bind(id).first();
      // vacío alineado con el TRIM de SQL de abajo (solo espacio/tab/LF/CR — NO String.trim(), que quita Unicode: NBSP, \f, \v)
      const sqlTrim = (v) => String(v ?? "").replace(/^[\t\n\r ]+|[\t\n\r ]+$/g, "");
      const aplicadas = cols.filter((k) => !cur[k] || sqlTrim(cur[k]) === "");
      const conservadas = cols.filter((k) => cur[k] && sqlTrim(cur[k]) !== "");
      const sets = cols.map((k) => `${k} = COALESCE(NULLIF(TRIM(${k}, ' ' || char(9) || char(10) || char(13)), ''), ?)`);
      await db.prepare(`UPDATE clients SET ${sets.join(", ")}, ficha_estado = 'confirmada', ficha_propuesta = '' WHERE id = ?`)
        .bind(...cols.map((k) => String(prop[k] ?? "").slice(0, 100000)), id).run();
      // circuito de arranque (2026-10-02): ficha aplicada → si los referentes aún no están
      // aprobados, la máquina encadena sola a 'referentes' (el agente investigador los propone
      // en el siguiente ciclo del runner); si ya lo estaban, vuelve a '' (Analizar disponible).
      const tsF = new Date().toISOString().slice(0, 19).replace("T", " ");
      let chain = null;
      if ((c.pipeline_status || "") === "ficha") {
        if (c.referentes_estado === "aprobada") {
          chain = "";
          await db.prepare("UPDATE clients SET pipeline_status = '', pipeline_note = ? WHERE id = ?")
            .bind("ficha aplicada " + tsF + " — listo para Analizar", id).run();
        } else {
          chain = "referentes";
          await db.prepare("UPDATE clients SET pipeline_status = 'referentes', pipeline_note = ? WHERE id = ?")
            .bind("ficha aplicada " + tsF + " — buscando referentes", id).run();
        }
      }
      return j({ ok: true, estado: "confirmada", aplicadas, conservadas, chain });
    }

    // P1 — POST /api/admin/client/:id/analizar {rama?:"yt"}: arranca el pipeline de análisis. Exige
    // referentes aprobados (el agente recolecta los @handles fiables) y sin pipeline en marcha; crea
    // una tarea pipeline_recoleccion por handle (sin duplicar las no hechas) y pasa a 'recoleccion'.
    // rama="yt" arranca la rama YouTube largo (F1): mismo gate y mismas tareas de recolección, estado
    // inicial 'yt_recoleccion' (el runner la sirve por pipeline-queue y avanza a yt_redaccion).
    // 2026-10-07: además crea la fila del CONTENIDO PROPIO del cliente (tipo='cliente') desde la ficha
    // `canales` — JEV entrega sus métricas + transcripciones de sus top (etapa forense_cliente).
    // La fila del cliente SOLO se crea en la rama normal (la rama YT no la necesita).
    const mAn = pathname.match(/^\/api\/admin\/client\/(\d+)\/analizar$/);
    if (mAn && method === "POST") {
      const id = Number(mAn[1]);
      const bAn = await req.json().catch(() => ({}));
      const ramaYt = bAn && bAn.rama === "yt";
      const c = await db.prepare(
        "SELECT id, pipeline_status, referentes_propuestos, referentes_estado, canales FROM clients WHERE id = ?"
      ).bind(id).first();
      if (!c) return err("Cliente no encontrado", 404);
      if (c.referentes_estado !== "aprobada") return err("El pipeline exige referentes aprobados — revisa y aprueba la propuesta del agente", 409);
      if (c.pipeline_status && c.pipeline_status !== "plan_propuesto") {
        return err("Ya hay un pipeline en marcha (estado: " + c.pipeline_status + ")", 409);
      }
      let refs;
      try { refs = JSON.parse(c.referentes_propuestos || ""); } catch (_) { refs = null; }
      const fiables = refs && Array.isArray(refs.fiables) ? refs.fiables : [];
      // el sufijo [SIN VERIFICAR] (modo sin búsqueda del investigador) no es parte del handle:
      // fuera antes de construir la URL que JEV scrapea (aprobaciones previas a la limpieza en /aprobar)
      const handles = [...new Set(fiables.map((f) => limpiarHandle(f?.handle)).filter(Boolean))];
      if (!handles.length) return err("La propuesta aprobada no tiene referentes fiables con handle", 400);
      for (const h of handles) {
        const handle = h.slice(0, 61); // mismo techo que normReferentes
        const pend = await db.prepare(
          "SELECT id FROM pipeline_recoleccion WHERE client_id = ? AND handle = ? AND estado != 'hecha'"
        ).bind(id, handle).first();
        if (!pend) await db.prepare("INSERT INTO pipeline_recoleccion (client_id, handle, plataforma, url, tipo) VALUES (?,?,?,?, 'referente')").bind(
          id, handle,
          ramaYt ? "youtube" : "instagram",
          ramaYt
            ? (/youtube\.com/.test(handle) ? handle : "https://www.youtube.com/@" + handle.replace(/^@/, ""))
            : "https://www.instagram.com/" + handle.replace(/^@/, "") + "/"
        ).run();
      }
      let clienteTareas = 0;
      if (!ramaYt) {
        for (const ch of parseCanales(c.canales)) {
          const pend = await db.prepare(
            "SELECT id FROM pipeline_recoleccion WHERE client_id = ? AND handle = ? AND estado != 'hecha'"
          ).bind(id, ch.handle).first();
          if (!pend) {
            await db.prepare("INSERT INTO pipeline_recoleccion (client_id, handle, plataforma, url, tipo) VALUES (?,?,?,?, 'cliente')")
              .bind(id, ch.handle, ch.plataforma, ch.url).run();
            clienteTareas++;
          }
        }
      }
      const pendientes = await db.prepare(
        "SELECT COUNT(*) AS n FROM pipeline_recoleccion WHERE client_id = ? AND estado != 'hecha'"
      ).bind(id).first();
      await db.prepare("UPDATE clients SET pipeline_status = ?, pipeline_note = '' WHERE id = ?").bind(ramaYt ? "yt_recoleccion" : "recoleccion", id).run();
      return j({ ok: true, status: ramaYt ? "yt_recoleccion" : "recoleccion", tareas: pendientes?.n || 0, cliente_tareas: clienteTareas });
    }

    // 2026-10-08 — «Leer comentarios ahora» (admin). F2: UNA sola definición de qué se lee — el
    // botón y el cron (/api/hooks/audiencia-run) llaman al mismo leerAudienciaCliente.
    const mAr = pathname.match(/^\/api\/admin\/client\/(\d+)\/audiencia-read$/);
    if (mAr && method === "POST") {
      const id = Number(mAr[1]);
      const sa = await db.prepare(
        "SELECT token_enc, username FROM social_accounts WHERE client_id = ? AND platform = 'instagram' AND status = 'activa'"
      ).bind(id).first();
      if (!sa) return err("El cliente no tiene cuenta de Instagram conectada/activa — conéctala en Conexiones", 409);
      const token = await decryptToken(env, sa.token_enc);
      const x = await leerAudienciaCliente(db, env, id, token, 300);
      if (x.ok && x.comentarios.length) await procesarCampañas(db, env, id, x.comentarios);
      return j({ ok: true, ...x });
    }

    // P1 — PATCH /api/admin/client/:id/estrategia {medios, funnel, confirmar?}: guarda la propuesta
    // de estrategia (redactor del agente o ajuste de Pablo en /admin); confirmar=true fija el estado.
    const mEstr = pathname.match(/^\/api\/admin\/client\/(\d+)\/estrategia$/);
    if (mEstr && method === "PATCH") {
      const id = Number(mEstr[1]);
      const c = await db.prepare("SELECT id FROM clients WHERE id = ?").bind(id).first();
      if (!c) return err("Cliente no encontrado", 404);
      const b = await req.json().catch(() => ({}));
      const tieneDatos = b && ("medios" in b || "funnel" in b);
      const tieneKw = b && "kw_default" in b;
      if (!tieneDatos && !b.confirmar && !tieneKw) return err("medios o funnel obligatorio (o confirmar=true / kw_default)");
      const sets = [], vals = [];
      if (tieneDatos) {
        const ne = normEstrategia(b);
        if (ne.error) return err(ne.error);
        if (ne.ok.mediosJson !== null) { sets.push("estrategia_medios = ?"); vals.push(ne.ok.mediosJson); }
        if (ne.ok.funnel !== null) { sets.push("estrategia_funnel = ?"); vals.push(ne.ok.funnel); }
      }
      if (b.confirmar) sets.push("estrategia_estado = 'confirmada'");
      // P2: kw_default del auto-link UTM se guarda por aquí (mismo PATCH, campo opcional)
      if (tieneKw) {
        if (typeof b.kw_default !== "string") return err("kw_default: texto");
        sets.push("kw_default = ?"); vals.push(b.kw_default.trim().slice(0, 120));
      }
      await db.prepare(`UPDATE clients SET ${sets.join(", ")} WHERE id = ?`).bind(...vals, id).run();
      const after = await db.prepare("SELECT estrategia_estado, kw_default FROM clients WHERE id = ?").bind(id).first();
      return j({ ok: true, estado: after?.estrategia_estado || "", kw_default: after?.kw_default || "" });
    }

    // Pestaña Ponderaciones (2026-10-09) — GET/PATCH del gate y POST confirmar.
    // GET: la propuesta vigente de la pestaña (matriz de nicho, performance, comunidad, ofertas,
    // mezcla y fórmula final). PATCH: pesos manuales por fila/oferta y mezcla (el manual manda);
    // una edición sobre una propuesta CONFIRMADA la deja 'cambios_pendientes' (botón «Aprobar
    // cambios»). POST confirmar: recompone la fórmula vigente, marca 'confirmada' y desbloquea la
    // redacción si la máquina estaba en 'ponderaciones'.
    const mPond = pathname.match(/^\/api\/admin\/client\/(\d+)\/ponderaciones$/);
    if (mPond && (method === "GET" || method === "PATCH")) {
      const id = Number(mPond[1]);
      const payload = await pondPayload(db, id);
      if (!payload) return err("Cliente no encontrado", 404);
      if (method === "GET") return j(payload);
      const b = await req.json().catch(() => ({}));
      const ra = await pondAplicaManuales(db, id, b);
      if (ra.error) return err(ra.error, 400);
      return j({ ok: true, ...(await pondPayload(db, id)) });
    }
    const mPondOk = pathname.match(/^\/api\/admin\/client\/(\d+)\/ponderaciones\/confirmar$/);
    if (mPondOk && method === "POST") {
      const id = Number(mPondOk[1]);
      if (!(await db.prepare("SELECT id FROM clients WHERE id = ?").bind(id).first())) return err("Cliente no encontrado", 404);
      // el botón del UI manda en el MISMO POST los manuales editados: si vienen, se aplican antes
      // de firmar («recalcula formula_final vigente, manuales incluidos»)
      const b = await req.json().catch(() => ({}));
      if (b && (Array.isArray(b.manuales) || Array.isArray(b.ofertas) || "mezcla_cliente" in b || "mezcla_manual" in b)) {
        const ra = await pondAplicaManuales(db, id, b);
        if (ra.error) return err(ra.error, 400);
      }
      const c = await db.prepare("SELECT id, pipeline_status, formula_cliente, formula_nicho, mezcla_cliente FROM clients WHERE id = ?").bind(id).first();
      const tsP = new Date().toISOString().slice(0, 19).replace("T", " ");
      const ff = await pondRecompon(db, id, c);
      const nextPs = (c.pipeline_status || "") === "ponderaciones" ? "redaccion" : (c.pipeline_status || "");
      await db.prepare("UPDATE clients SET ponderaciones_estado = 'confirmada', formula_final = ?, formula_ts = ?, pipeline_status = ?, pipeline_note = ? WHERE id = ?")
        .bind(ff, tsP, nextPs, "ponderaciones confirmadas " + tsP + (nextPs === "redaccion" ? " — redacción desbloqueada" : ""), id).run();
      return j({ ok: true, pipeline_status: nextPs, ...(await pondPayload(db, id)) });
    }

    // P1 — POST /api/admin/client/:id/material {material}: material en bruto (capturas, avisos,
    // datos del nicho) que el agente de análisis consume vía pipeline-queue. material_ready=1.
    const mMat = pathname.match(/^\/api\/admin\/client\/(\d+)\/material$/);
    if (mMat && method === "POST") {
      const id = Number(mMat[1]);
      const c = await db.prepare("SELECT id FROM clients WHERE id = ?").bind(id).first();
      if (!c) return err("Cliente no encontrado", 404);
      const b = await req.json().catch(() => ({}));
      const material = String(b?.material ?? "");
      if (!material.trim()) return err("material obligatorio");
      await db.prepare("UPDATE clients SET material_bruto = ?, material_ready = 1 WHERE id = ?")
        .bind(material.slice(0, 200000), id).run();
      return j({ ok: true, size: Math.min(material.length, 200000) });
    }

    // Circuito de arranque (2026-10-02): «Completar ficha» (el agente de ficha completa/ordena la
    // ficha desde el onboarding + presencia digital → propuesta para aprobar) y «Buscar referentes»
    // (el agente investigador propone fiables + mapa). Ambos mueven la máquina de estados; el runner
    // (cron */5) ejecuta la etapa en el siguiente ciclo y postea a pipeline-result.
    const mCF = pathname.match(/^\/api\/admin\/client\/(\d+)\/completar-ficha$/);
    if (mCF && method === "POST") {
      const id = Number(mCF[1]);
      const c = await db.prepare("SELECT id, pipeline_status, ficha_estado FROM clients WHERE id = ?").bind(id).first();
      if (!c) return err("Cliente no encontrado", 404);
      const ps = c.pipeline_status || "";
      if (ps && ps !== "ficha") return err("Hay un pipeline en marcha (estado: " + ps + ") — termínalo antes de completar la ficha", 409);
      if (ps === "ficha" && c.ficha_estado === "propuesta") return err("Ya hay una propuesta de ficha pendiente — aplícala o descártala antes de relanzar", 409);
      const tsCF = new Date().toISOString().slice(0, 19).replace("T", " ");
      await db.prepare("UPDATE clients SET pipeline_status = 'ficha', pipeline_note = ?, ficha_propuesta = '', ficha_estado = '' WHERE id = ?")
        .bind("ficha: solicitada " + tsCF, id).run();
      return j({ ok: true, pipeline_status: "ficha" });
    }
    const mBR = pathname.match(/^\/api\/admin\/client\/(\d+)\/buscar-referentes$/);
    if (mBR && method === "POST") {
      const id = Number(mBR[1]);
      const c = await db.prepare("SELECT id, pipeline_status, ficha_estado, referentes_estado FROM clients WHERE id = ?").bind(id).first();
      if (!c) return err("Cliente no encontrado", 404);
      if (c.referentes_estado === "aprobada") return err("Los referentes ya están aprobados", 409);
      if (c.referentes_estado === "propuesta") return err("Ya hay una propuesta de referentes pendiente — apruébala o descártala antes de relanzar", 409);
      const ps = c.pipeline_status || "";
      if (ps && ps !== "referentes" && ps !== "ficha") return err("Hay un pipeline en marcha (estado: " + ps + ")", 409);
      if (ps === "ficha" && c.ficha_estado === "propuesta") return err("Aplica o descarta primero la propuesta de ficha pendiente", 409);
      const tsBR = new Date().toISOString().slice(0, 19).replace("T", " ");
      await db.prepare("UPDATE clients SET pipeline_status = 'referentes', pipeline_note = ?, referentes_propuestos = '', referentes_estado = '' WHERE id = ?")
        .bind("referentes: solicitados " + tsBR, id).run();
      return j({ ok: true, pipeline_status: "referentes" });
    }

    // ---------- gates de guiones (2026-10-02): centro de mandos, mesa y plan-enviar ----------
    // GET /api/admin/client/:id/mandos — estado consolidado del journey (13 etapas con estado real
    // hecha/en_curso/pendiente/bloqueada/error + note), contadores de la mesa de guiones (quincena
    // propuesta) y pendientes de forense. Alimenta el Centro de mandos de la ficha (absorbe renderPipeline).
    const mMandos = pathname.match(/^\/api\/admin\/client\/(\d+)\/mandos$/);
    if (mMandos && method === "GET") {
      const id = Number(mMandos[1]);
      const c = await db.prepare(
        `SELECT id, name, slug, status, pipeline_status, pipeline_note, nicho_informe, perfil_cliente, playbook,
                estrategia_estado, estrategia_medios, estrategia_funnel, material_ready, material_bruto, kw_default,
                referentes_estado, ficha_estado, forense_cliente_estado, experiencia_tips, audiencia_demanda, audiencia_updated_at,
                ponderaciones_estado, formula_ts
         FROM clients WHERE id = ?`
      ).bind(id).first();
      if (!c) return err("Cliente no encontrado", 404);
      const mesa = await mesaDe(db, id);
      const forense = await forenseResumen(db, env, id);
      // feedback-escritor: reescrituras en cola del escritor (aprendizajes aplicada=0 con pieza)
      const reescP = await db.prepare(
        "SELECT COUNT(*) AS n FROM aprendizajes WHERE client_id = ? AND aplicada = 0 AND piece_id IS NOT NULL AND tipo = 'guion'"
      ).bind(id).first();
      const recol = await db.prepare(
        `SELECT COUNT(*) AS total, SUM(CASE WHEN estado = 'hecha' THEN 1 ELSE 0 END) AS hechas,
                SUM(CASE WHEN tipo = 'cliente' THEN 1 ELSE 0 END) AS cliente_total,
                SUM(CASE WHEN tipo = 'cliente' AND estado = 'hecha' THEN 1 ELSE 0 END) AS cliente_hechas
         FROM pipeline_recoleccion WHERE client_id = ?`
      ).bind(id).first();
      const recolTotal = (recol && recol.total) || 0, recolHechas = Number(recol && recol.hechas) || 0;
      const cliTotal = Number(recol && recol.cliente_total) || 0, cliHechas = Number(recol && recol.cliente_hechas) || 0;
      const ps = c.pipeline_status || "";
      const ORDER_PS = ["ficha", "referentes", "recoleccion", "audiencia", "informe", "forense_cliente", "perfil", "playbook", "estrategia", "ponderaciones", "redaccion", "plan_propuesto", "plan_enviado", "forense"];
      const idxPs = ORDER_PS.indexOf(ps); // -1 si '' (ciclo cerrado o sin arrancar)
      // piezas de la quincena en curso (hoy); si no hay, las de la quincena propuesta (mesa)
      const qHoy = quincenaKeyOf(madridToday());
      let qJourney = qHoy, piezas = [];
      let rq = rangoDeQ(qJourney);
      if (rq) piezas = (await db.prepare("SELECT status, review_status FROM pieces WHERE client_id = ? AND day >= ? AND day <= ?").bind(id, rq[0], rq[1]).all()).results || [];
      if (!piezas.length && mesa.quincena) {
        qJourney = mesa.quincena.key; rq = rangoDeQ(qJourney);
        if (rq) piezas = (await db.prepare("SELECT status, review_status FROM pieces WHERE client_id = ? AND day >= ? AND day <= ?").bind(id, rq[0], rq[1]).all()).results || [];
      }
      const nP = piezas.length;
      const cuenta = (f) => piezas.filter(f).length;
      const grabadas = cuenta((p) => p.status !== "planned");
      const montadas = cuenta((p) => ["editing", "scheduled", "published"].includes(p.status));
      const programadas = cuenta((p) => ["scheduled", "published"].includes(p.status));
      const publicadas = cuenta((p) => p.status === "published");
      const chip = (hechas, total) => (total === 0 ? "pendiente" : hechas === total ? "hecha" : hechas > 0 ? "en_curso" : "pendiente");
      const etapas = [
        { id: "ficha", label: "Ficha", estado: c.ficha_estado === "confirmada" ? "hecha" : ps === "ficha" ? "en_curso" : "pendiente", note: ps === "ficha" ? (c.ficha_estado === "propuesta" ? "propuesta del agente pendiente de tu aprobación" : "agente completando la ficha…") : (c.ficha_estado === "confirmada" ? "" : "sin completar — «Completar ficha»") },
        { id: "referentes", label: "Referentes", estado: c.referentes_estado === "aprobada" ? "hecha" : ps === "referentes" ? "en_curso" : (c.referentes_estado === "propuesta" ? "en_curso" : "pendiente"), note: ps === "referentes" ? (c.referentes_estado === "propuesta" ? "propuesta del agente pendiente de tu aprobación" : "agente buscando referentes…") : (c.referentes_estado === "propuesta" ? "propuesta por revisar" : "") },
        { id: "recoleccion", label: "Recolección", estado: ps === "recoleccion" ? "en_curso" : idxPs > ORDER_PS.indexOf("recoleccion") ? "hecha" : "pendiente", note: (recolTotal - cliTotal) ? (recolHechas - cliHechas) + "/" + (recolTotal - cliTotal) + " referentes recolectados" : "" },
        { id: "audiencia", label: "Qué pide tu audiencia", estado: c.audiencia_demanda ? "hecha" : ps === "audiencia" ? "en_curso" : "pendiente", note: c.audiencia_demanda ? "demanda destilada (comentarios leídos)" : (c.audiencia_updated_at ? "sin señales todavía — llegan con la lectura de comentarios" : "sin lectura aún (comentarios al conectar/leer)") },
        { id: "informe", label: "Informe de nicho", estado: c.nicho_informe ? "hecha" : ps === "informe" ? "en_curso" : "pendiente", note: "" },
        { id: "forense_cliente", label: "Desglose de sus vídeos", estado: (c.forense_cliente_estado === "aprobada" || c.forense_cliente_estado === "descartada") ? "hecha" : (c.forense_cliente_estado === "propuesta") ? "en_curso" : ps === "forense_cliente" ? "en_curso" : idxPs > ORDER_PS.indexOf("forense_cliente") ? "hecha" : "pendiente", note: c.forense_cliente_estado === "propuesta" ? "propuesta (vídeo a vídeo + tips) pendiente de tu aprobación" : c.forense_cliente_estado === "aprobada" ? "tips aprobados → alimentan al redactor" : c.forense_cliente_estado === "descartada" ? "propuesta descartada" : c.forense_cliente_estado === "omitida" ? "sin contenido propio (canales vacíos en la ficha)" : ps === "forense_cliente" ? "esperando material de sus vídeos (JEV o manual)" : cliTotal ? cliHechas + "/" + cliTotal + " material propio recolectado" : "" },
        { id: "perfil", label: "Perfil del cliente", estado: c.perfil_cliente ? "hecha" : ps === "perfil" ? "en_curso" : "pendiente", note: "" },
        { id: "playbook", label: "Playbook", estado: c.playbook ? "hecha" : ps === "playbook" ? "en_curso" : "pendiente", note: "" },
        { id: "estrategia", label: "Estrategia", estado: c.estrategia_estado === "confirmada" ? "hecha" : (c.estrategia_estado === "propuesta" || ps === "estrategia") ? "en_curso" : "pendiente", note: c.estrategia_estado === "propuesta" ? "propuesta sin confirmar (gate de Pablo)" : "" },
        // gate nuevo (2026-10-09): entre estrategia y redacción — la fórmula de la quincena.
        // El estado de la etapa sale de clients.ponderaciones_estado (propuesta → confirmada).
        { id: "ponderaciones", label: "Ponderaciones", estado: c.ponderaciones_estado === "confirmada" ? "hecha" : ((ps === "ponderaciones" && c.estrategia_estado === "confirmada") || c.ponderaciones_estado === "propuesta" || c.ponderaciones_estado === "cambios_pendientes") ? "en_curso" : "pendiente", note: c.ponderaciones_estado === "propuesta" ? "propuesta del agente pendiente de tu confirmación (gate de redacción)" : c.ponderaciones_estado === "cambios_pendientes" ? "pesos editados sin aprobar («Aprobar cambios»)" : c.ponderaciones_estado === "confirmada" ? ("fórmula confirmada" + (c.formula_ts ? " el " + String(c.formula_ts).slice(0, 16) : "")) : ps === "ponderaciones" ? (c.estrategia_estado === "confirmada" ? "agente calculando la propuesta…" : "espera la estrategia confirmada (gate)") : "" },
        { id: "redaccion", label: "Redacción", estado: ps === "redaccion" ? (c.estrategia_estado === "confirmada" ? "en_curso" : "bloqueada") : idxPs > ORDER_PS.indexOf("redaccion") ? "hecha" : "pendiente", note: ps === "redaccion" && c.estrategia_estado !== "confirmada" ? "gate de estrategia sin confirmar" : "" },
        { id: "plan_propuesto", label: "Propuesta de quincena", estado: ps === "plan_propuesto" ? "en_curso" : ["plan_enviado", "forense"].includes(ps) ? "hecha" : "pendiente", note: ps === "plan_propuesto" ? (mesa.sin_aprobar ? mesa.sin_aprobar + " piezas por revisar en la mesa" : "lista para enviar") : "" },
        { id: "plan_enviado", label: "Quincena enviada", estado: ["plan_enviado", "forense"].includes(ps) ? "hecha" : "pendiente", note: mesa.quincena ? "quincena " + mesa.quincena.label : "" },
        { id: "grabacion", label: "Grabación", estado: chip(grabadas, nP), note: nP ? grabadas + "/" + nP + " piezas grabadas" : "sin piezas en la quincena" },
        { id: "edicion", label: "Edición", estado: chip(montadas, nP), note: nP ? montadas + "/" + nP + " en edición o más" : "" },
        { id: "programado", label: "Programación", estado: chip(programadas, nP), note: nP ? programadas + "/" + nP + " programadas" : "" },
        { id: "publicado", label: "Publicación", estado: chip(publicadas, nP), note: nP ? publicadas + "/" + nP + " publicadas" : "" },
        { id: "forense", label: "Forense", estado: forense.total === 0 ? "pendiente" : forense.pendientes === 0 ? "hecha" : (ps === "forense" || forense.aprobadas > 0 ? "en_curso" : "pendiente"), note: forense.total ? forense.aprobadas + "/" + forense.total + " análisis aprobados" : "sin publicaciones con métricas" },
      ];
      const notaErr = /^ERROR:/.test(c.pipeline_note || "") ? c.pipeline_note : "";
      if (notaErr) {
        // la etapa en curso (o la primera pendiente) se pinta en rojo con el mensaje del runner
        let i = etapas.findIndex((e) => e.estado === "en_curso");
        if (i < 0) i = etapas.findIndex((e) => e.estado === "pendiente");
        if (i >= 0) { etapas[i].estado = "error"; etapas[i].note = notaErr; }
      }
      // acción contextual de la etapa activa (el frontend solo pinta el botón que toque)
      let accion = null;
      if (notaErr) accion = { tipo: "reintentar", label: "Reintentar", note: "el runner reintenta solo (cron */5)" };
      else if (ps === "ficha") accion = c.ficha_estado === "propuesta"
        ? { tipo: "ficha", label: "Revisar propuesta de ficha", note: "aplícala o descártala" }
        : null;
      else if (ps === "referentes") accion = c.referentes_estado === "propuesta"
        ? { tipo: "referentes", label: "Aprobar referentes", note: "propuesta del agente pendiente" }
        : null;
      else if (ps === "forense_cliente" && c.forense_cliente_estado === "propuesta") accion = { tipo: "forense_cliente", label: "Revisar desglose y tips", note: "propuesta del agente pendiente de tu aprobación" };
      else if (ps === "plan_propuesto") accion = mesa.sin_aprobar
        ? { tipo: "mesa", label: "Abrir mesa de guiones", note: mesa.sin_aprobar + " piezas por revisar" }
        : { tipo: "enviar", label: "Enviar quincena al cliente", note: mesa.quincena ? mesa.quincena.label : "" };
      else if (c.estrategia_estado === "propuesta") accion = { tipo: "autorizar", label: "Autorizar redacción", note: "confirma la estrategia propuesta" };
      else if (ps === "ponderaciones" || c.ponderaciones_estado === "propuesta" || c.ponderaciones_estado === "cambios_pendientes") {
        // gate nuevo (2026-10-09): «Revisar ponderaciones» (propuesta) / «Aprobar cambios»
        // (pesos editados tras confirmar); confirmada o sin propuesta todavía → sin botón.
        if (c.ponderaciones_estado === "cambios_pendientes") accion = { tipo: "ponderaciones", label: "Aprobar cambios", note: "has editado pesos — la fórmula vigente se aprueba aquí" };
        else if (c.ponderaciones_estado === "propuesta") accion = { tipo: "ponderaciones", label: "Revisar ponderaciones", note: "propuesta del agente pendiente de tu confirmación" };
        else accion = null;
      }
      else if (ps === "forense") accion = { tipo: "forense", label: "Abrir forense", note: forense.pendientes + " análisis pendientes" };
      else if (!ps) {
        // circuito de arranque (2026-10-02): ficha → referentes → Analizar
        const hayPiezas = nP > 0 || mesa.total > 0;
        if (c.referentes_estado === "aprobada") accion = { tipo: "analizar", label: hayPiezas ? "Volver a correr" : "Analizar", note: "" };
        else if (c.referentes_estado === "propuesta") accion = { tipo: "referentes", label: "Aprobar referentes", note: "propuesta del agente pendiente" };
        else if (c.ficha_estado === "confirmada") accion = { tipo: "buscar-referentes", label: "Buscar referentes", note: "el agente propone el nicho" };
        else accion = { tipo: "completar-ficha", label: "Completar ficha", note: "el agente completa la ficha desde el onboarding" };
      }
      return j({
        client: { id: c.id, name: c.name, slug: c.slug, status: c.status, pipeline_status: ps, pipeline_note: c.pipeline_note || "" },
        etapas, accion, mesa, forense,
        reescrituras_pendientes: reescP?.n || 0,
        referentes: { estado: c.referentes_estado || "" },
        material: { ready: c.material_ready || 0, size: (c.material_bruto || "").length, kw_default: c.kw_default || "" },
        estrategia: { estado: c.estrategia_estado || "", medios: jsonArr(c.estrategia_medios).length, funnel: (c.estrategia_funnel || "").length },
        ponderaciones: { estado: c.ponderaciones_estado || "", formula_ts: c.formula_ts || "" },
        quincena_journey: { key: qJourney, label: quincenaLabelOf(qJourney), total: nP },
      });
    }

    // POST /api/admin/client/:id/plan-enviar — envía la quincena propuesta al cliente (gate de
    // guiones superado): exige que TODAS las piezas de esa quincena estén aprobadas (0 pendientes
    // y 0 rechazadas — el cliente ve la quincena aprobada completa), pasa el pipeline a
    // 'plan_enviado' y resincroniza el calendario conectado. Las piezas sin aprobar de OTRA
    // quincena no bloquean (FIFO) pero se informan en `otras_q`.
    const mEnviar = pathname.match(/^\/api\/admin\/client\/(\d+)\/plan-enviar$/);
    if (mEnviar && method === "POST") {
      const id = Number(mEnviar[1]);
      const c = await db.prepare("SELECT id, pipeline_status FROM clients WHERE id = ?").bind(id).first();
      if (!c) return err("Cliente no encontrado", 404);
      if (c.pipeline_status === "forense") return err("El ciclo está en forense — apruébalo (o ciérralo) antes de enviar una quincena nueva", 409);
      const mesa = await mesaDe(db, id);
      if (!mesa.quincena || !mesa.total) return err("No hay quincena propuesta que enviar (sin piezas)", 409);
      if (mesa.sin_aprobar) {
        return j({
          error: "La quincena " + mesa.quincena.label + " tiene " + mesa.sin_aprobar + " pieza(s) sin aprobar (" + mesa.pendientes + " pendientes, " + mesa.rechazadas + " rechazadas)",
          quincena: mesa.quincena, pendientes: mesa.pendientes, rechazadas: mesa.rechazadas,
        }, 409);
      }
      const ts = new Date().toISOString().slice(0, 19).replace("T", " ");
      await db.prepare("UPDATE clients SET pipeline_status = 'plan_enviado', pipeline_note = ? WHERE id = ?")
        .bind(("plan enviado " + ts + " · " + mesa.quincena.label + " (" + mesa.total + " piezas)").slice(0, 2000), id).run();
      resyncCal(db, env, ctx, id);
      return j({ ok: true, pipeline_status: "plan_enviado", quincena: mesa.quincena, piezas: mesa.total, otras_q: mesa.otras_q });
    }

    if (method === "POST" && pathname === "/api/admin/cal-resync") {
      const b = await req.json().catch(() => ({}));
      const cid = Number(b.client_id);
      if (!cid) return err("client_id obligatorio");
      return j(await syncCal(db, env, cid));
    }

    if (method === "POST" && pathname === "/api/admin/pieces") {
      const b = await req.json().catch(() => ({}));
      const list = Array.isArray(b) ? b : b.pieces;
      const clientId = Array.isArray(b) ? null : Number(b.client_id);
      if (!list?.length || !clientId) return err("client_id y pieces[] obligatorios");
      // P1: la lógica de upsert vive en upsertPieces (compartida con el hook pipeline-result)
      // gates de guiones: review:'pendiente' en el body = el guion vuelve a la mesa (botón
      // Regenerar de la mesa); por defecto 'aprobado' (alta/edición manual de Pablo).
      const review = !Array.isArray(b) && b.review === "pendiente" ? "pendiente" : "aprobado";
      const r = await upsertPieces(db, env, ctx, clientId, list, review);
      if (r.error) return err(r.error);
      return j({ ok: true, inserted: r.inserted, review });
    }

    const mPatch = pathname.match(/^\/api\/admin\/pieces\/(\d+)$/);
    if (mPatch) {
      const id = Number(mPatch[1]);
      const b = await req.json().catch(() => ({}));
      const sets = [], vals = [];
      if (b.status) {
        const valid = ["planned", "grabado", "editing", "scheduled", "published"];
        if (!valid.includes(b.status)) return err("Estado no válido");
        sets.push("status = ?"); vals.push(b.status);
      }
      // titulo_b/capitulos/thumbnail: capa long del redactor-YT (editables desde /admin antes de subir)
      for (const f of ["day", "title", "stage", "why", "script", "format", "caption", "staging", "titulo_b", "capitulos", "thumbnail"]) {
        if (f in b) { sets.push(`${f} = ?`); vals.push(String(b[f] ?? "")); }
      }
      if (Array.isArray(b.bullets)) { sets.push("bullets = ?"); vals.push(JSON.stringify(b.bullets)); }
      if (Array.isArray(b.tags)) { sets.push("tags = ?"); vals.push(JSON.stringify(b.tags.map((t) => String(t)).slice(0, 20))); }
      if (Array.isArray(b.shorts)) { sets.push("shorts = ?"); vals.push(JSON.stringify(b.shorts.slice(0, 8))); }
      if (sets.length) {
        sets.push("updated_at = datetime('now')");
        try {
          await db.prepare(`UPDATE pieces SET ${sets.join(", ")} WHERE id = ?`).bind(...vals, id).run();
        } catch (e) {
          return err("No se pudo guardar (¿día duplicado para este cliente?): " + (e?.message || e), 409);
        }
      }
      if (b.status) {
        const p = await db.prepare("SELECT client_id, title FROM pieces WHERE id = ?").bind(id).first();
        const textos = {
          editing: "Tu pieza «T» ya está en edición.",
          scheduled: "Tu pieza «T» está programada — sale en la fecha acordada.",
          published: "¡Tu pieza «T» está publicada! El rendimiento se refleja en Análisis.",
        };
        if (p && textos[b.status]) await aviso(db, p.client_id, id, textos[b.status].split("«T»").join("«" + p.title + "»"));
      }
      return j({ ok: true });
    }

    // P1 — PATCH /api/admin/pieces/:id/gestor-nota {nota}: nota del gestor sobre la pieza
    // (contexto para el agente redactor vía pipeline-queue; no se muestra al cliente).
    const mNota = pathname.match(/^\/api\/admin\/pieces\/(\d+)\/gestor-nota$/);
    if (mNota && method === "PATCH") {
      const id = Number(mNota[1]);
      const p = await db.prepare("SELECT id, client_id FROM pieces WHERE id = ?").bind(id).first();
      if (!p) return err("Pieza no encontrada", 404);
      const b = await req.json().catch(() => ({}));
      const nota = String(b?.nota ?? "").slice(0, 4000);
      await db.prepare("UPDATE pieces SET gestor_nota = ?, updated_at = datetime('now') WHERE id = ?").bind(nota, id).run();
      return j({ ok: true, piece_id: id, client_id: p.client_id });
    }

    // feedback-escritor (2026-10-03) — PATCH /api/admin/pieces/:id/feedback-escritor {feedback}:
    // guarda el aprendizaje del gestor (aprendizajes tipo 'guion', aplicada=0 = REESCRITURA EN COLA
    // para el runner), devuelve la pieza a review_status='pendiente' (gate de mesa) y fija
    // gestor_nota=feedback (contexto que lee el escritor al reescribir). La reescritura reemplazará
    // la pieza por day vía stage='pieces' y el runner marcará aplicada=1 (/api/hooks/aprendizaje-ok).
    const mFE = pathname.match(/^\/api\/admin\/pieces\/(\d+)\/feedback-escritor$/);
    if (mFE && method === "PATCH") {
      const id = Number(mFE[1]);
      const p = await db.prepare("SELECT id, client_id FROM pieces WHERE id = ?").bind(id).first();
      if (!p) return err("Pieza no encontrada", 404);
      const b = await req.json().catch(() => ({}));
      const feedback = String(b?.feedback ?? "").trim();
      if (feedback.length < 10) return err("feedback obligatorio (mínimo 10 caracteres: qué cambiar y por qué)");
      const ins = await db.prepare(
        "INSERT INTO aprendizajes (client_id, piece_id, tipo, texto, aplicada) VALUES (?,?, 'guion', ?, 0)"
      ).bind(p.client_id, id, feedback.slice(0, 8000)).run();
      await db.prepare("UPDATE pieces SET review_status = 'pendiente', gestor_nota = ?, updated_at = datetime('now') WHERE id = ?")
        .bind(feedback.slice(0, 4000), id).run();
      return j({ ok: true, piece_id: id, client_id: p.client_id, aprendizajes_id: ins.meta?.last_row_id, review_status: "pendiente" });
    }

    // gates de guiones (2026-10-02) — PATCH /api/admin/pieces/:id/guion-ok {ok, nota?}: aprobar
    // (ok=true → 'aprobado') o rechazar (ok=false → 'rechazado') el guion de una pieza de la mesa.
    // Con nota, la nota va a gestor_nota (contexto del redactor: la lee al regenerar/redactar).
    // El cliente solo ve 'aprobado' — ni pendientes ni rechazadas.
    const mGuion = pathname.match(/^\/api\/admin\/pieces\/(\d+)\/guion-ok$/);
    if (mGuion && method === "PATCH") {
      const id = Number(mGuion[1]);
      const p = await db.prepare("SELECT id, client_id FROM pieces WHERE id = ?").bind(id).first();
      if (!p) return err("Pieza no encontrada", 404);
      const b = await req.json().catch(() => ({}));
      if (typeof b.ok !== "boolean") return err("ok (true|false) obligatorio");
      const rs = b.ok ? "aprobado" : "rechazado";
      const sets = ["review_status = ?", "updated_at = datetime('now')"], vals = [rs];
      if ("nota" in b) { sets.push("gestor_nota = ?"); vals.push(String(b.nota ?? "").slice(0, 4000)); }
      await db.prepare(`UPDATE pieces SET ${sets.join(", ")} WHERE id = ?`).bind(...vals, id).run();
      return j({ ok: true, piece_id: id, client_id: p.client_id, review_status: rs });
    }

    // F4 — POST /api/admin/pieces/:id/thumb: sube el DISEÑO de thumbnail de una pieza yt_long a R2
    // (pieces.thumb_key). ytUpload lo fija en YouTube con thumbnails.set al publicar. Límites de
    // YouTube: jpg/png/webp, ≤2 MB. GET sirve la imagen para revisarla en /admin.
    const mThumb = pathname.match(/^\/api\/admin\/pieces\/(\d+)\/thumb$/);
    if (mThumb) {
      const id = Number(mThumb[1]);
      const p = await db.prepare("SELECT id, client_id, thumb_key FROM pieces WHERE id = ?").bind(id).first();
      if (!p) return err("Pieza no encontrada", 404);
      if (method === "GET") {
        if (!p.thumb_key || !env.DROPS) return err("Sin thumbnail subido", 404);
        const o = await env.DROPS.get(p.thumb_key);
        if (!o) return err("No encontrado", 404);
        return new Response(o.body, { headers: { "content-type": (o.httpMetadata && o.httpMetadata.contentType) || "image/jpeg", "cache-control": "no-store" } });
      }
      if (method === "POST") {
        if (!env.DROPS) return err("R2 no disponible", 503);
        const form = await req.formData();
        const file = form.get("file");
        if (!file || typeof file === "string") return err("Archivo obligatorio");
        if (file.size > 2 * 1024 * 1024) return err("La imagen supera los 2 MB que acepta YouTube (thumbnails.set)");
        const ext = (file.name.match(/\.(jpe?g|png|webp)$/i) || [])[1];
        if (!ext) return err("Formato no soportado: jpg, png o webp");
        const extL = ext.toLowerCase() === "jpeg" ? "jpg" : ext.toLowerCase();
        const slug = (await db.prepare("SELECT slug FROM clients WHERE id = ?").bind(p.client_id).first()).slug;
        const key = `${slug}/thumb/CF_${id}.${extL}`;
        const ct = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" }[extL];
        await env.DROPS.put(key, file.stream(), { httpMetadata: { contentType: ct } });
        await db.prepare("UPDATE pieces SET thumb_key = ?, updated_at = datetime('now') WHERE id = ?").bind(key, id).run();
        return j({ ok: true, thumb_key: key, size: file.size });
      }
    }

    // F4 — POST /api/admin/yt/upload/:pieceId: trigger manual del upload YouTube (prueba con
    // @daybydaymkt y reintentos sin n8n). Ejecuta ytUpload síncrono — vídeos grandes pueden
    // tardar; el camino normal es n8n → /api/hooks/yt-queue + /api/hooks/yt-run.
    const mYtUp = pathname.match(/^\/api\/admin\/yt\/upload\/(\d+)$/);
    if (mYtUp && method === "POST") {
      const id = Number(mYtUp[1]);
      const p = await db.prepare("SELECT client_id FROM pieces WHERE id = ?").bind(id).first();
      if (!p) return err("Pieza no encontrada", 404);
      const r = await ytUpload(db, env, p.client_id, id);
      if (r.error) return err(r.error, r.status || 502);
      return j(r);
    }

    // TT-BUILD — POST /api/admin/tiktok/draft/:pieceId: trigger manual del borrador TikTok
    // (prueba cuando Pablo cree la app y suba TT_CLIENT_KEY/TT_CLIENT_SECRET). Sin secrets → 503.
    // El post REAL (audited) se cableará a la cola tipo social-queue, no aquí.
    const mTtDraft = pathname.match(/^\/api\/admin\/tiktok\/draft\/(\d+)$/);
    if (mTtDraft && method === "POST") {
      if (!ttConfigurado(env)) return err(TT_FALTA, 503);
      const id = Number(mTtDraft[1]);
      const p = await db.prepare("SELECT client_id FROM pieces WHERE id = ?").bind(id).first();
      if (!p) return err("Pieza no encontrada", 404);
      const r = await ttPostDraft(db, env, p.client_id, id);
      if (r.error) return err(r.error, r.status || 502);
      return j(r);
    }

    if (method === "POST" && pathname === "/api/admin/metrics") {
      const b = await req.json().catch(() => ({}));
      if (!b.piece_id) return err("piece_id obligatorio");
      await db.prepare("INSERT INTO metrics (piece_id, views, likes, comments, shares, reach) VALUES (?,?,?,?,?,?)")
        .bind(Number(b.piece_id), b.views || 0, b.likes || 0, b.comments || 0, b.shares || 0, b.reach || 0).run();
      const p = await db.prepare("SELECT client_id, title FROM pieces WHERE id = ?").bind(Number(b.piece_id)).first();
      await db.prepare("UPDATE pieces SET status = 'published', updated_at = datetime('now') WHERE id = ? AND status IN ('planned','grabado','editing','scheduled')").bind(Number(b.piece_id)).run();
      if (p) await aviso(db, p.client_id, Number(b.piece_id), "¡Tu pieza «" + p.title + "» está publicada! El rendimiento se refleja en Análisis.");
      return j({ ok: true });
    }

    const mProp = pathname.match(/^\/api\/admin\/propose\/(\d+)$/);
    if (mProp && method === "POST") {
      const cid = Number(mProp[1]);
      const cli = await db.prepare("SELECT id, name FROM clients WHERE id = ?").bind(cid).first();
      if (!cli) return err("Cliente no encontrado", 404);
      // 1) datos: piezas publicadas con métricas + votos ▲▼ + ganchos pedidos
      const { results: piezas } = await db.prepare("SELECT * FROM pieces WHERE client_id = ?").bind(cid).all();
      const ids = piezas.map((p) => p.id);
      const metrics = await latestMetrics(db, ids);
      const { results: fbs } = await db.prepare("SELECT piece_id, vote FROM feedback WHERE client_id = ?").bind(cid).all();
      const votes = {};
      for (const f of fbs) votes[f.piece_id] = f.vote;
      const pub = piezas.filter((p) => metrics[p.id]).map((p) => ({ ...p, m: metrics[p.id], v: votes[p.id] }));
      if (pub.length < 1) return err("Este cliente aún no tiene publicaciones con métricas — el motor necesita datos", 409);
      // 2) ranking: views + bonus por ▲, penalización por ▼
      const score = (p) => (p.m.views || 0) * (p.v === "mas" ? 1.5 : p.v === "menos" ? 0.4 : 1);
      pub.sort((a, b) => score(b) - score(a));
      const ganadores = pub.slice(0, 3);
      const stageWin = {};
      for (const p of ganadores) stageWin[p.stage] = (stageWin[p.stage] || 0) + 1;
      const stageTop = Object.entries(stageWin).sort((a, b) => b[1] - a[1])[0][0];
      const fmtWin = ganadores[0].format || "reel";
      const { results: ganchos } = await db.prepare("SELECT nota FROM requests WHERE client_id = ? AND tipo = 'gancho' AND status = 'nuevo'").bind(cid).all();
      const titulosGanadores = ganadores.map((p) => p.title);
      // 3) plantillas de ángulos sobre los ganchos ganadores
      const angulos = [
        (g) => g,
        (g) => "La segunda parte que me pediste: " + g,
        (g) => g.replace(/^\d+\s*(errores?|cosas?|claves?)/i, (m) => m + " (versión avanzada)") || g,
        (g) => "Nadie te cuenta esto: " + g.charAt(0).toLowerCase() + g.slice(1),
        (g) => "Lo que aprendí probando: " + g.charAt(0).toLowerCase() + g.slice(1),
      ];
      const propuestas = [];
      let gi = 0, ai = 0;
      while (propuestas.length < 10) {
        const base = titulosGanadores[gi % titulosGanadores.length];
        const ganchoPedido = ganchos && ganchos[propuestas.length % 5] ? null : null;
        const titulo = angulos[ai % angulos.length](base);
        if (!propuestas.some((x) => x.title === titulo)) propuestas.push({ title: titulo, base });
        ai++; if (ai % angulos.length === 0) gi++;
      }
      // 4) días: siguiente mes, lunes-viernes, sin chocar con piezas existentes
      const existentes = new Set(piezas.map((p) => p.day));
      const hoy = new Date(madridToday() + "T00:00:00Z");
      let mes = new Date(Date.UTC(hoy.getUTCFullYear(), hoy.getUTCMonth() + 1, 1));
      const dias = [];
      while (dias.length < propuestas.length) {
        const dow = mes.getUTCDay();
        const iso = mes.toISOString().slice(0, 10);
        if (dow >= 1 && dow <= 5 && !existentes.has(iso)) dias.push(iso);
        mes.setUTCDate(mes.getUTCDate() + 1);
        if (mes.getUTCMonth() === (hoy.getUTCMonth() + 2) % 12) break;
      }
      // 5) insertar
      let n = 0;
      for (let i = 0; i < propuestas.length && i < dias.length; i++) {
        const p = propuestas[i];
        const baseG = ganadores.find((g) => g.title === p.base);
        const why = "Propuesta del motor: reutiliza el patrón de «" + p.base + "»" + (baseG ? " (" + (baseG.m.views || 0) + " vistas)" : "") + ". Ajusta lo que quieras.";
        await db.prepare(
          "INSERT INTO pieces (client_id, day, title, stage, why, bullets, script, format) VALUES (?,?,?,?,?,?,?,?) " +
          "ON CONFLICT(client_id, day) DO UPDATE SET title=excluded.title, stage=excluded.stage, why=excluded.why, updated_at=datetime('now')"
        ).bind(cid, dias[i], p.title, stageTop, why, "[]", "", fmtWin).run();
        n++;
      }
      resyncCal(db, env, ctx, cid);
      return j({ ok: true, propuestas: n, mes: dias[0] ? dias[0].slice(0, 7) : "", ganadoras: titulosGanadores, etapa: stageTop, formato: fmtWin });
    }

    const mReq = pathname.match(/^\/api\/admin\/requests\/(\d+)$/);
    if (mReq && method === "PATCH") {
      const b = await req.json().catch(() => ({}));
      if (!["nuevo", "hecho"].includes(b.status)) return err("Estado no válido");
      await db.prepare("UPDATE requests SET status = ? WHERE id = ?").bind(b.status, Number(mReq[1])).run();
      return j({ ok: true });
    }
    const mAv = pathname.match(/^\/api\/admin\/avisos\/(\d+)$/);
    if (mAv && method === "PATCH") {
      const b = await req.json().catch(() => ({}));
      if (!["pendiente", "enviado"].includes(b.status)) return err("Estado no válido");
      await db.prepare("UPDATE avisos SET status = ? WHERE id = ?").bind(b.status, Number(mAv[1])).run();
      return j({ ok: true });
    }

    // ---------- conexión Instagram (ruta manual: token largo pegado por Pablo) ----------
    const mStyleAdm = pathname.match(/^\/api\/admin\/style-ref\/(\d+)$/);
    if (mStyleAdm && method === "GET") {
      const c = await db.prepare("SELECT style_ref_key FROM clients WHERE id = ?").bind(Number(mStyleAdm[1])).first();
      if (!c || !c.style_ref_key || !env.DROPS) return err("Sin vídeo de referencia", 404);
      const obj = await env.DROPS.get(c.style_ref_key);
      if (!obj) return err("No encontrado", 404);
      return new Response(obj.body, { headers: { "content-type": "video/mp4", "accept-ranges": "bytes" } });
    }

    const mSoc = pathname.match(/^\/api\/admin\/social\/(\d+)$/);
    if (mSoc && method === "GET") {
      const a = await db.prepare("SELECT ig_user_id, username, token_exp, status, updated_at FROM social_accounts WHERE client_id = ? AND platform = 'instagram'").bind(Number(mSoc[1])).first();
      return j({ connection: a || null });
    }
    if (mSoc && method === "POST") {
      const b = await req.json().catch(() => ({}));
      if (!b.token) return err("token obligatorio");
      // validar antes de guardar; token de Instagram Login se resuelve con /me, el legacy de FB-Login necesita ig_user_id
      let v = await sfFetch(`https://graph.instagram.com/v21.0/me?fields=id,username&access_token=${encodeURIComponent(b.token)}`).then((r) => r.json()).catch(() => null);
      let uid = v && !v.error && v.id ? String(v.id) : null;
      let uname = v && v.username ? v.username : "";
      if (!uid && b.ig_user_id) {
        v = await sfFetch(`https://graph.facebook.com/v21.0/${encodeURIComponent(b.ig_user_id)}?fields=username&access_token=${encodeURIComponent(b.token)}`).then((r) => r.json()).catch(() => null);
        if (!v || v.error) return err("Token no válido para esa cuenta IG: " + (v?.error?.message || "sin respuesta de Meta"));
        uid = String(b.ig_user_id); uname = v.username || uname;
      }
      if (!uid) return err("Token no válido para esa cuenta IG: " + (v?.error?.message || "sin respuesta de Meta"));
      const exp = new Date(Date.now() + 60 * 86400000).toISOString().slice(0, 10);
      await db.prepare(
        `INSERT INTO social_accounts (client_id, platform, ig_user_id, username, token_enc, token_exp, status)
         VALUES (?,?,?,?,?,?, 'activa')
         ON CONFLICT(client_id, platform) DO UPDATE SET ig_user_id = excluded.ig_user_id,
           username = excluded.username, token_enc = excluded.token_enc, token_exp = excluded.token_exp,
           status = 'activa', updated_at = datetime('now')`
      ).bind(Number(mSoc[1]), "instagram", uid, uname || b.username || "", await encryptToken(env, b.token), exp).run();
      return j({ ok: true, ig_user_id: uid, username: uname || b.username || "", caduca: exp });
    }
    if (mSoc && method === "DELETE") {
      await db.prepare("DELETE FROM social_accounts WHERE client_id = ? AND platform = 'instagram'").bind(Number(mSoc[1])).run();
      return j({ ok: true });
    }

    // ---------- links de atribución (kw → vídeo → link trazable con UTM) ----------
    // POST /api/admin/links/new {video_ref, kw, destino, utm_source?}: valida la pieza por video_ref
    // (acepta CF-XXXX y CF_NNNN: REPLACE('-','_') por la convención de fase F), genera slug de 7
    // base62 con reintentos por colisión contra la UNIQUE y añade utm_source/medium/campaign/content.
    if (method === "POST" && pathname === "/api/admin/links/new") {
      const b = await req.json().catch(() => ({}));
      const v = (x) => String(x ?? "").trim();
      const videoRef = v(b.video_ref).slice(0, 40);
      const destino = v(b.destino).slice(0, 2000);
      const kw = v(b.kw).slice(0, 120);
      const fuente = (v(b.utm_source) || "instagram").slice(0, 60);
      if (!videoRef || !destino) return err("video_ref y destino obligatorios");
      if (!/^https?:\/\/.+/i.test(destino)) return err("destino debe ser una URL http(s)");
      const pieza = await db.prepare(
        "SELECT id, client_id, video_ref FROM pieces WHERE REPLACE(video_ref,'-','_') = REPLACE(?,'-','_') ORDER BY id DESC LIMIT 1"
      ).bind(videoRef).first();
      if (!pieza) return err("No existe ninguna pieza con ese video_ref", 404);
      const vref = pieza.video_ref || videoRef; // el valor real de la pieza (trazable contra pieces)
      const link = await crearLink(db, env, { clientId: pieza.client_id, videoRef: vref, kw, destino, fuente });
      if (link.error) return err(link.error, 500);
      return j({ ok: true, id: link.id, slug: link.slug, url: link.url, final_url: link.final_url });
    }
    if (method === "GET" && pathname === "/api/admin/links") {
      return j({ links: await listaLinks(db) });
    }
    const mDelLink = pathname.match(/^\/api\/admin\/links\/(\d+)$/);
    if (mDelLink && method === "DELETE") {
      await db.prepare("DELETE FROM links WHERE id = ?").bind(Number(mDelLink[1])).run();
      return j({ ok: true });
    }

    // GET /api/admin/attribucion — panel de atribución: links + winners con views de la pieza
    // (ratio €/1k vistas lo calcula el front). piezas[] alimenta el desplegable del form «Crear link».
    if (method === "GET" && pathname === "/api/admin/attribucion") {
      const links = await listaLinks(db);
      const { results: winners } = await db.prepare(
        `SELECT w.id, w.client_id, w.video_ref, w.kw, w.conversions, w.revenue, w.last_sync, c.name AS client_name
         FROM winners w JOIN clients c ON c.id = w.client_id
         ORDER BY w.revenue DESC, w.id DESC LIMIT 200`
      ).all();
      // video_ref canónico → piece_id (la pieza más reciente gana; video_ref es único por cliente)
      const pidPorRef = new Map();
      const { results: pies } = await db.prepare("SELECT id, client_id, video_ref FROM pieces WHERE video_ref != '' ORDER BY id DESC").all();
      for (const p of pies) pidPorRef.set(p.client_id + ":" + canonRef(p.video_ref, p.id), p.id);
      const idsWinners = [];
      for (const w of winners || []) {
        const pid = pidPorRef.get(w.client_id + ":" + canonRef(w.video_ref, w.id));
        w.piece_id = pid || null;
        if (pid) idsWinners.push(pid);
      }
      const metrics = await latestMetrics(db, idsWinners);
      for (const w of winners || []) w.views = w.piece_id && metrics[w.piece_id] ? metrics[w.piece_id].views : null;
      // P2: la nota del gestor viaja con el winner para precargar el input de la UI
      if (idsWinners.length) {
        const ph = idsWinners.map(() => "?").join(",");
        const { results: notas } = await db.prepare(`SELECT id, gestor_nota FROM pieces WHERE id IN (${ph})`).bind(...idsWinners).all();
        const notaMap = {};
        for (const n of notas || []) notaMap[n.id] = n.gestor_nota || "";
        for (const w of winners || []) w.gestor_nota = w.piece_id ? (notaMap[w.piece_id] || "") : null;
      }
      const { results: piezas } = await db.prepare(
        `SELECT p.id, p.client_id, p.video_ref, p.title, c.name AS client_name
         FROM pieces p JOIN clients c ON c.id = p.client_id
         WHERE p.video_ref != '' ORDER BY c.name, p.id DESC LIMIT 500`
      ).all();
      return j({ links, winners: winners || [], piezas: piezas || [] });
    }

    // ═════════ mini-chat interno (PLAN-CAMPANAS-DM): magnets + campañas + interacciones ═════════
    // POST /api/admin/magnets — multipart (client_id, nombre, descripcion?, file) o JSON
    // {client_id, nombre, descripcion?, url_externa} para tipo=link. Fichero a R2 {slug}/magnets/.
    if (method === "POST" && pathname === "/api/admin/magnets") {
      const ct = req.headers.get("content-type") || "";
      let clientId, nombre, descripcion = "", file = null, urlExterna = "";
      if (ct.includes("multipart/form-data")) {
        const form = await req.formData();
        clientId = Number(form.get("client_id"));
        nombre = String(form.get("nombre") || "").trim();
        descripcion = String(form.get("descripcion") || "").trim();
        urlExterna = String(form.get("url_externa") || "").trim();
        const f = form.get("file");
        if (f && typeof f !== "string") file = f;
      } else {
        const b = await req.json().catch(() => ({}));
        clientId = Number(b.client_id); nombre = String(b.nombre || "").trim();
        descripcion = String(b.descripcion || "").trim(); urlExterna = String(b.url_externa || "").trim();
      }
      if (!clientId || !(await db.prepare("SELECT id, slug FROM clients WHERE id = ?").bind(clientId).first())) return err("Cliente no válido", 404);
      nombre = nombre.slice(0, 140); descripcion = descripcion.slice(0, 600);
      if (!nombre) return err("Nombre del magnet obligatorio");
      let tipo = "link", r2Key = "", filename = "";
      if (file) {
        if (!env.DROPS) return err("R2 no disponible", 503);
        if (file.size > 100 * 1024 * 1024) return err("El fichero supera los 100 MB", 413);
        const ext = (file.name.match(/\.([a-z0-9]+)$/i) || [])[1]?.toLowerCase();
        tipo = MAG_TIPO[ext || ""] || "file"; // cualquier formato vale; lo raro cae en 'file' genérico
        filename = file.name.replace(/[\r\n"\\]/g, "").slice(0, 160);
      } else {
        if (!/^https?:\/\/.+/i.test(urlExterna)) return err("URL externa obligatoria para magnets de tipo link");
      }
      // slug del magnet (7 base62, reintentos contra la UNIQUE)
      const cli = await db.prepare("SELECT slug FROM clients WHERE id = ?").bind(clientId).first();
      let magnetId = null, mslug = "";
      for (let i = 0; i < 5 && magnetId === null; i++) {
        mslug = randSlug();
        try {
          const r = await db.prepare("INSERT INTO magnets (client_id, slug, nombre, descripcion, tipo, r2_key, filename, url_externa) VALUES (?,?,?,?,?,?,?,?)")
            .bind(clientId, mslug, nombre, descripcion, tipo, "", "", tipo === "link" ? urlExterna.slice(0, 2000) : "").run();
          magnetId = r.meta?.last_row_id;
        } catch (_) { /* colisión → reintento */ }
      }
      if (!magnetId) return err("No se pudo generar el slug (colisión repetida)", 500);
      if (file) {
        const ext = (file.name.match(/\.([a-z0-9]+)$/i) || [, "bin"])[1].toLowerCase();
        r2Key = `${cli.slug}/magnets/${mslug}_${filename.replace(/\.[a-z0-9]+$/i, "")}.${ext}`;
        try {
          await env.DROPS.put(r2Key, await file.arrayBuffer());
          await db.prepare("UPDATE magnets SET r2_key = ?, filename = ? WHERE id = ?").bind(r2Key, filename, magnetId).run();
        } catch (e) {
          await db.prepare("DELETE FROM magnets WHERE id = ?").bind(magnetId).run(); // sin zombie: rollback del INSERT
          return err("R2 falló al guardar el fichero — reintenta", 503);
        }
      }
      return j({ ok: true, id: magnetId, slug: mslug, url: env.PUBLIC_BASE + "/m/" + mslug, tipo });
    }
    // GET /api/admin/magnets — biblioteca con DMs enviados, descargas y campañas que usan cada magnet
    if (method === "GET" && pathname === "/api/admin/magnets") {
      const { results } = await db.prepare(
        `SELECT m.id, m.slug, m.nombre, m.descripcion, m.tipo, m.filename, m.url_externa, m.created_at,
                c.id AS client_id, c.name AS client_name,
                (SELECT COUNT(*) FROM magnet_leads ml WHERE ml.magnet_id = m.id) AS descargas,
                (SELECT COUNT(*) FROM campanas cp WHERE cp.magnet_id = m.id) AS en_campanas,
                (SELECT COUNT(*) FROM campana_interacciones i JOIN campanas cp2 ON cp2.id = i.campana_id
                  WHERE cp2.magnet_id = m.id AND i.estado IN ('enviada','manual')) AS enviados
         FROM magnets m JOIN clients c ON c.id = m.client_id ORDER BY m.id DESC LIMIT 300`
      ).all();
      return j({ magnets: results || [] });
    }
    // GET /api/admin/magnets/:id/emails?formato=json|csv — lista de emails exportable (datos-09):
    // el borrado del magnet se lleva magnet_leads por delante, así que la lista se puede sacar antes.
    const mEmails = pathname.match(/^\/api\/admin\/magnets\/(\d+)\/emails$/);
    if (mEmails && method === "GET") {
      const id = Number(mEmails[1]);
      const u = new URL(req.url);
      const formato = String(u.searchParams.get("formato") || "json").toLowerCase();
      const offset = Math.max(Number(u.searchParams.get("offset")) || 0, 0);
      const { results } = await db.prepare(
        "SELECT email, nombre, utm_campaign, utm_content, interaccion_id, downloaded_at FROM magnet_leads WHERE magnet_id = ? ORDER BY id DESC LIMIT 500 OFFSET ?"
      ).bind(id, offset).all();
      const filas = results || [];
      if (formato === "csv") {
        const celda = (x) => '"' + String(x ?? "").replace(/"/g, '""') + '"';
        const csv = "email,nombre,utm_campaign,utm_content,interaccion_id,downloaded_at\n" +
          filas.map((f) => [f.email, f.nombre, f.utm_campaign, f.utm_content, f.interaccion_id ?? "", f.downloaded_at ?? ""].map(celda).join(",")).join("\n");
        return new Response(csv, { headers: {
          "content-type": "text/csv; charset=utf-8",
          "content-disposition": 'attachment; filename="magnet-' + id + '-emails.csv"',
        } });
      }
      return j({ emails: filas, offset, limit: 500 });
    }
    const mDelMag = pathname.match(/^\/api\/admin\/magnets\/(\d+)$/);
    if (mDelMag && method === "DELETE") {
      const id = Number(mDelMag[1]);
      const enUso = await db.prepare("SELECT keyword FROM campanas WHERE magnet_id = ?").bind(id).all();
      if ((enUso.results || []).length) return err("En uso por campañas: " + enUso.results.map((c) => c.keyword).join(", ") + " — desasígnalo primero", 409);
      const m = await db.prepare("SELECT r2_key FROM magnets WHERE id = ?").bind(id).first();
      if (m && m.r2_key && env.DROPS) await env.DROPS.delete(m.r2_key).catch(() => {});
      // las descargas del magnet borrado no sobreviven a su FK (el recurso ya no existe)
      await db.prepare("DELETE FROM magnet_leads WHERE magnet_id = ?").bind(id).run();
      await db.prepare("DELETE FROM magnets WHERE id = ?").bind(id).run();
      return j({ ok: true });
    }

    // POST /api/admin/campanas {client_id, keyword, magnet_id, video_ref?, mensajes?, autoenvio?} —
    // crea la campaña y su AUTO-LINK de atribución (crearLink: utm_campaign=kw · utm_content=video_ref
    // · destino=/m/{slug del magnet}). El link es el que viaja en el DM y el que cuenta los clicks.
    if (method === "POST" && pathname === "/api/admin/campanas") {
      const b = await req.json().catch(() => ({}));
      const v = (x) => String(x ?? "").trim();
      const clientId = Number(b.client_id);
      const keyword = v(b.keyword).slice(0, 40);
      const magnetId = Number(b.magnet_id) || null;
      if (!clientId || !keyword) return err("Cliente y keyword obligatorios");
      if (keyword.length < 3) return err("La keyword debe tener 3+ caracteres (el matching es por palabra completa)");
      const kwNorm = normKw(keyword); const dup = await db.prepare("SELECT 1 FROM campanas WHERE client_id = ? AND keyword_norm = ?").bind(clientId, kwNorm).first(); if (dup) return err("Ya existe una campaña equivalente para ese cliente (misma palabra normalizada)", 409);
      const m = await db.prepare("SELECT id, slug, tipo, url_externa FROM magnets WHERE id = ? AND client_id = ?").bind(magnetId, clientId).first();
      if (!m) return err("Magnet no válido para ese cliente", 404);
      let mensajes = [];
      if (Array.isArray(b.mensajes)) mensajes = b.mensajes.slice(0, 10).map((x) => ({
        paso: x && ["apertura", "followup", "entrega"].includes(x.paso) ? x.paso : "entrega",
        retraso_h: x && x.paso === "followup" ? Math.min(Math.max(Number(x.retraso_h) || 24, 1), 168) : undefined,
        texto: String((x && x.texto) || "").slice(0, 900),
      })).filter((x) => x.texto);
      const videoRef = v(b.video_ref).slice(0, 40);
      const link = await crearLink(db, env, { clientId, videoRef: videoRef || "dm", kw: keyword, destino: env.PUBLIC_BASE + "/m/" + m.slug, fuente: "instagram" });
      if (link.error) return err(link.error, 500);
      let campId = null;
      try {
        const r = await db.prepare("INSERT INTO campanas (client_id, keyword, keyword_norm, estado, magnet_id, mensajes, link_id, video_ref, autoenvio) VALUES (?,?,?,?,?,?,?,?,?)")
          .bind(clientId, keyword, kwNorm, "activa", magnetId, JSON.stringify(mensajes), link.id, videoRef, b.autoenvio ? 1 : 0).run();
        campId = r.meta?.last_row_id;
      } catch (e) {
        await db.prepare("DELETE FROM links WHERE id = ?").bind(link.id).run();
        return err(/UNIQUE/.test(String(e)) ? "Ya existe una campaña con esa keyword para el cliente" : "No se pudo crear la campaña", 409);
      }
      return j({ ok: true, id: campId, link: link.url, keyword });
    }
    // POST /api/admin/campanas/normalizar — backfill de un solo uso (datos-12): recalcula keyword_norm
    // con normKw (el lower() de SQL no quita tildes ni apóstrofes) y devuelve las colisiones por
    // (client_id, keyword_norm) para resolverlas a mano. Se ejecuta una vez tras desplegar.
    if (method === "POST" && pathname === "/api/admin/campanas/normalizar") {
      const { results } = await db.prepare("SELECT id, client_id, keyword FROM campanas").all();
      const vistos = new Map(), colisiones = [];
      for (const c of results || []) {
        const k = normKw(c.keyword);
        await db.prepare("UPDATE campanas SET keyword_norm = ? WHERE id = ?").bind(k, c.id).run();
        const clave = c.client_id + "|" + k;
        if (vistos.has(clave)) colisiones.push({ client_id: c.client_id, keyword_norm: k, ids: [vistos.get(clave), c.id] });
        else vistos.set(clave, c.id);
      }
      return j({ ok: true, campanas: (results || []).length, colisiones });
    }
    // Calendario de lanzamiento: una fila por archivo y hora, no una pieza de grabación por día.
    if (method === "GET" && pathname === "/api/admin/contentfuel-launch") {
      const {results} = await db.prepare(
        `SELECT q.*,m.nombre AS magnet_nombre,m.url_externa AS landing,l.slug AS link_slug,
                f.nombre AS flujo_nombre,f.estado AS flujo_estado,c.estado AS campana_estado,
                sa.status AS instagram_estado
         FROM contentfuel_launch q
         LEFT JOIN magnets m ON m.id=q.magnet_id
         LEFT JOIN links l ON l.id=q.link_id
         LEFT JOIN setting_flujos f ON f.id=q.flujo_id
         LEFT JOIN campanas c ON c.id=q.campana_id
         LEFT JOIN social_accounts sa ON sa.client_id=q.client_id AND sa.platform='instagram'
         ORDER BY q.publish_at`
      ).all();
      return j({slots:results||[]});
    }

    // GET /api/admin/campanas — con contadores de embudo: interacciones → entregas → clicks → descargas
    if (method === "GET" && pathname === "/api/admin/campanas") {
      const { results } = await db.prepare(
        `SELECT cp.id, cp.keyword, cp.estado, cp.mensajes, cp.video_ref, cp.autoenvio, cp.created_at,
                c.id AS client_id, c.name AS client_name,
                m.nombre AS magnet_nombre, m.slug AS magnet_slug, m.tipo AS magnet_tipo,
                l.slug AS link_slug, l.final_url, l.clicks,
                (SELECT COUNT(*) FROM campana_interacciones i WHERE i.campana_id = cp.id) AS interacciones,
                (SELECT COUNT(*) FROM campana_interacciones i WHERE i.campana_id = cp.id AND i.estado IN ('enviada','manual')) AS entregas,
                (SELECT COUNT(*) FROM magnet_leads ml WHERE ml.campana_id = cp.id) AS descargas,
                (SELECT COUNT(*) FROM campana_interacciones i WHERE i.campana_id = cp.id AND i.followup_estado = 'pendiente' AND i.followup_due != '' AND i.followup_due <= datetime('now')) AS followups,
                (SELECT COUNT(*) FROM campana_interacciones i WHERE i.campana_id = cp.id AND i.apertura_enviada = 1) AS aperturas,
                (SELECT COUNT(*) FROM campana_interacciones i WHERE i.campana_id = cp.id AND i.apertura_respondida != '') AS respuestas
         FROM campanas cp
         JOIN clients c ON c.id = cp.client_id
         LEFT JOIN magnets m ON m.id = cp.magnet_id
         LEFT JOIN links l ON l.id = cp.link_id
         ORDER BY cp.id DESC LIMIT 200`
      ).all();
      const camps = (results || []).map((r2) => ({ ...r2, mensajes: mensajesDe(r2), link: r2.link_slug ? env.PUBLIC_BASE + "/l/" + r2.link_slug : "" }));
      // piezas con vídeo del cliente (subidas o planificadas): alimenta el select «vídeo de origen»
      const { results: piezasCamp } = await db.prepare(
        `SELECT p.client_id, p.video_ref, p.title, p.day, p.status
         FROM pieces p WHERE p.video_ref != '' ORDER BY p.client_id, p.id DESC LIMIT 500`
      ).all();
      return j({ campanas: camps, piezas: piezasCamp || [] });
    }

    // ---------- Bandeja de conversaciones de Ana (F5) ----------
    // GET /api/admin/bandeja?estado=pendientes|todas|encolada|error|enviada|manual|caducada&client_id=&desde_id=
    // Port de la forma de la bandeja de fewchat (repo/fewchat-upstream/src/thread_view.ts) sobre
    // campana_interacciones: paginada por cursor, con contadores reales por estado.
    if (method === "GET" && pathname === "/api/admin/bandeja") {
      const u = new URL(req.url);
      const estado = String(u.searchParams.get("estado") || "pendientes");
      const clientId = Number(u.searchParams.get("client_id")) || null;
      const desdeId = Number(u.searchParams.get("desde_id")) || 0;
      const conds = [], binds = [];
      if (estado === "pendientes") conds.push("i.estado IN ('pendiente','encolada','error')");
      else if (estado !== "todas") { conds.push("i.estado = ?"); binds.push(estado); }
      if (clientId) { conds.push("i.client_id = ?"); binds.push(clientId); }
      if (desdeId) { conds.push("i.id < ?"); binds.push(desdeId); }
      const where = conds.length ? "WHERE " + conds.join(" AND ") : "";
      const { results } = await db.prepare(
        `SELECT i.*, c.keyword, cl.name AS cliente
         FROM campana_interacciones i JOIN campanas c ON c.id = i.campana_id JOIN clients cl ON cl.id = i.client_id
         ${where} ORDER BY i.id DESC LIMIT 50`
      ).bind(...binds).all();
      const contadores = await db.prepare(
        `SELECT estado, COUNT(*) AS n FROM campana_interacciones GROUP BY estado`
      ).all();
      return j({ items: results || [], contadores: contadores.results || [], siguiente: (results || []).length === 50 ? (results[results.length - 1].id) : null });
    }
    // GET /api/admin/bandeja/:id/mensajes → hilo (dm_mensajes) + la interacción
    // (declaración propia: el worker es ESM strict y una asignación sin declarar rompería TODOS los
    // GET del admin que llegan a esta línea — nada de `(m = pathname.match(...))` en la condición)
    const mBandejaGet = method === "GET" ? pathname.match(/^\/api\/admin\/bandeja\/(\d+)\/mensajes$/) : null;
    if (mBandejaGet) {
      const interaccionId = Number(mBandejaGet[1]);
      const i = await db.prepare(
        `SELECT i.*, c.keyword, c.mensajes AS mensajes_camp FROM campana_interacciones i JOIN campanas c ON c.id = i.campana_id WHERE i.id = ?`
      ).bind(interaccionId).first();
      if (!i) return err("No encontrada", 404);
      const { results: mensajes } = await db.prepare("SELECT * FROM dm_mensajes WHERE interaccion_id = ? ORDER BY id").bind(interaccionId).all();
      return j({ interaccion: i, mensajes: mensajes || [] });
    }
    // POST /api/admin/bandeja/:id/mensajes {direccion:'in'|'out', texto} — Ana pega lo que dijo/llegó
    // a mano (idéntico al patrón de entrada del copiloto) o registra lo que envió.
    const mBandejaMsg = pathname.match(/^\/api\/admin\/bandeja\/(\d+)\/mensajes$/);
    if (mBandejaMsg && method === "POST") {
      const interaccionId = Number(mBandejaMsg[1]);
      const b = await req.json().catch(() => ({}));
      const inter = await db.prepare("SELECT id, client_id FROM campana_interacciones WHERE id = ?").bind(interaccionId).first();
      if (!inter) return err("Interacción no encontrada", 404);
      const texto = String(b.texto || "").slice(0, 2000);
      const direccion = b.direccion === "out" ? "out" : "in";
      if (!texto) return err("Falta el texto");
      await db.prepare("INSERT INTO dm_mensajes (interaccion_id, client_id, direccion, texto, mid, origen) VALUES (?,?,?,?,NULL,'manual')")
        .bind(interaccionId, inter.client_id, direccion, texto).run();
      if (direccion === "in") {
        await db.prepare("UPDATE campana_interacciones SET apertura_respondida = COALESCE(NULLIF(apertura_respondida,''), datetime('now')) WHERE id = ?").bind(interaccionId).run();
        // auto-entrega tras respuesta real (cierra la secuencia apertura→respuesta→entrega de C1.4):
        // si la apertura ya salió y la fila espera en 'pendiente', se REENCOLA la entrega y el cron
        // de F1 la manda dentro de la ventana de 24 h.
        await db.prepare(
          "UPDATE campana_interacciones SET estado = 'encolada', prox_intento = datetime('now') WHERE id = ? AND apertura_enviada = 1 AND estado = 'pendiente'"
        ).bind(interaccionId).run();
      }
      return j({ ok: true });
    }

    const mCamp = pathname.match(/^\/api\/admin\/campanas\/(\d+)$/);
    if (mCamp && method === "PATCH") {
      const id = Number(mCamp[1]);
      const cp = await db.prepare("SELECT * FROM campanas WHERE id = ?").bind(id).first();
      if (!cp) return err("Campaña no encontrada", 404);
      const b = await req.json().catch(() => ({}));
      const sets = [], vals = [];
      if (b.estado !== undefined) {
        if (!["activa", "pausada"].includes(b.estado)) return err("estado: activa | pausada");
        sets.push("estado = ?"); vals.push(b.estado);
      }
      if (b.autoenvio !== undefined) { sets.push("autoenvio = ?"); vals.push(b.autoenvio ? 1 : 0); }
      if (Array.isArray(b.mensajes)) {
        const ms = b.mensajes.slice(0, 10).map((x) => ({
          paso: x && ["apertura", "followup", "entrega"].includes(x.paso) ? x.paso : "entrega",
          retraso_h: x && x.paso === "followup" ? Math.min(Math.max(Number(x.retraso_h) || 24, 1), 168) : undefined,
          texto: String((x && x.texto) || "").slice(0, 900),
        })).filter((x) => x.texto);
        sets.push("mensajes = ?"); vals.push(JSON.stringify(ms));
      }
      // magnet o video_ref cambian → se refresca el link (mismo slug/clicks, destino y UTM nuevos)
      let nuevoMag = null, nuevoVref = null;
      if (b.magnet_id !== undefined) {
        nuevoMag = await db.prepare("SELECT id, slug FROM magnets WHERE id = ? AND client_id = ?").bind(Number(b.magnet_id) || null, cp.client_id).first();
        if (!nuevoMag) return err("Magnet no válido para ese cliente", 404);
        sets.push("magnet_id = ?"); vals.push(nuevoMag.id);
      }
      if (b.video_ref !== undefined) { nuevoVref = String(b.video_ref).trim().slice(0, 40); sets.push("video_ref = ?"); vals.push(nuevoVref); }
      if (sets.length) { vals.push(id); await db.prepare("UPDATE campanas SET " + sets.join(", ") + " WHERE id = ?").bind(...vals).run(); }
      if ((nuevoMag || nuevoVref !== null) && cp.link_id) {
        if (nuevoMag) { // rama 1: magnet distinto → link NUEVO + repunte
          const kw2 = await db.prepare("SELECT keyword, video_ref FROM campanas WHERE id = ?").bind(id).first();
          const nuevoLink = await crearLink(db, env, {
            clientId: cp.client_id,
            videoRef: (kw2 && kw2.video_ref) || "dm",
            kw: kw2 && kw2.keyword,
            destino: env.PUBLIC_BASE + "/m/" + nuevoMag.slug,
            fuente: "instagram",
          });
          if (nuevoLink && !nuevoLink.error) await db.prepare("UPDATE campanas SET link_id = ? WHERE id = ?").bind(nuevoLink.id, id).run();
        } else { // rama 2: solo video_ref → UTM del mismo link (comportamiento actual, worker.js:4810-4815)
          const m2 = await db.prepare("SELECT slug FROM magnets WHERE id = ?").bind(cp.magnet_id).first();
          if (m2) {
            const kw2 = (await db.prepare("SELECT keyword, video_ref FROM campanas WHERE id = ?").bind(id).first()) || {};
            const kwNorm = normKw(kw2.keyword).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
            const destino = env.PUBLIC_BASE + "/m/" + m2.slug;
            const finalUrl = destino + "?utm_source=instagram&utm_medium=organic&utm_campaign=" + encodeURIComponent(kwNorm) + "&utm_content=" + encodeURIComponent(kw2.video_ref || "dm");
            await db.prepare("UPDATE links SET destino = ?, final_url = ? WHERE id = ?").bind(destino, finalUrl, cp.link_id).run();
          }
        }
      }
      return j({ ok: true });
    }
    // GET /api/admin/campanas/:id/interacciones — últimas 100 (bandeja de la campaña)
    const mInts = pathname.match(/^\/api\/admin\/campanas\/(\d+)\/interacciones$/);
    if (mInts && method === "GET") {
      const { results } = await db.prepare(
        `SELECT i.*, l.slug AS link_slug,
                (SELECT COUNT(*) FROM magnet_leads ml WHERE ml.interaccion_id = i.id) AS descargas_dm
         FROM campana_interacciones i
         JOIN campanas c ON c.id = i.campana_id
         LEFT JOIN links l ON l.id = c.link_id
         WHERE i.campana_id = ? ORDER BY i.id DESC LIMIT 100`
      ).bind(Number(mInts[1])).all();
      return j({ interacciones: results || [] });
    }
    // POST /api/admin/campanas/interaccion/:id {accion} — enviar (private reply ahora) | manual
    // (Ana/Pablo la entregó a mano desde IG) | followup-hecho. En dev mode «enviar» también sirve
    // para PROBAR el DM con cuentas tester: la interacción ya está registrada.
    const mAccion = pathname.match(/^\/api\/admin\/campanas\/interaccion\/(\d+)$/);
    if (mAccion && method === "POST") {
      const id = Number(mAccion[1]);
      const b = await req.json().catch(() => ({}));
      const accion = String(b.accion || "");
      if (accion === "enviar") {
        const r = await intentarPrivateReply(db, env, id);
        if (r.error) return err(r.error + " — mientras la app está en dev mode, los DMs solo llegan a cuentas con rol; usa «manual» y envíalo desde Instagram", r.status || 502);
        return j({ ok: true });
      }
      if (accion === "manual") {
        await db.prepare("UPDATE campana_interacciones SET estado = 'manual', responded_at = datetime('now') WHERE id = ?").bind(id).run();
        const meta = await db.prepare("SELECT i.campana_id, c.client_id, c.keyword FROM campana_interacciones i JOIN campanas c ON c.id = i.campana_id WHERE i.id = ?").bind(id).first();
        if (meta) await ga4Event(db, env, meta.client_id, "dm_sent", { campaign: meta.keyword, mode: "manual", delivery: String(id) });
        return j({ ok: true });
      }
      if (accion === "apertura-enviar") {
        const r = await intentarPrivateReply(db, env, id, "apertura");
        if (r.error) return err(r.error + " — mientras la app está en dev mode, los DMs solo llegan a cuentas con rol; cópiala y envíala a mano desde Instagram", r.status || 502);
        return j({ ok: true });
      }
      if (accion === "respondio") {
        await db.prepare("UPDATE campana_interacciones SET apertura_respondida = datetime('now') WHERE id = ? AND apertura_enviada = 1").bind(id).run();
        return j({ ok: true });
      }
      if (accion === "followup-hecho") {
        await db.prepare("UPDATE campana_interacciones SET followup_estado = 'hecho' WHERE id = ?").bind(id).run();
        return j({ ok: true });
      }
      return err("accion: enviar | apertura-enviar | respondio | manual | followup-hecho");
    }

    // ---------- Agente de setting (2026-11-18): flujos, simulador y copiloto ----------
    // El motor vive arriba (settingReply). Aquí solo se persiste y se expone al admin.
    // Interruptor global en app_config.setting_on: apagado = no se genera nada en conversaciones
    // reales; el simulador sigue disponible (es una prueba, no toca a nadie).
    function settingValidaArbol(a, conMagnet) {
      if (!a || !Array.isArray(a.nodos) || !a.nodos.length) return { error: "El árbol necesita al menos un nodo" };
      if (a.nodos.length > 60) return { error: "Máximo 60 nodos" };
      const ids = new Set();
      const nodos = [];
      for (const raw of a.nodos) {
        const id = String((raw && raw.id) || "").trim().toLowerCase();
        if (!/^[a-z0-9_]{2,40}$/.test(id)) return { error: "id de nodo no válido: " + id };
        if (ids.has(id)) return { error: "id repetido: " + id };
        ids.add(id);
        const ramas = Array.isArray(raw.ramas) ? raw.ramas.slice(0, 8).map((r) => ({
          cuando: String((r && r.cuando) || "").trim().slice(0, 120),
          siguiente: String((r && r.siguiente) || "").trim().toLowerCase().slice(0, 40),
        })).filter((r) => r.cuando && r.siguiente) : [];
        nodos.push({
          id,
          intencion: String((raw && raw.intencion) || "").slice(0, 60),
          objetivo: String((raw && raw.objetivo) || "").slice(0, 300),
          guia: String((raw && raw.guia) || "").slice(0, 1200),
          tipo: ["pregunta", "fin", "accion"].includes(raw && raw.tipo) ? raw.tipo : "pregunta",
          ramas,
        });
      }
      for (const n of nodos) for (const r of n.ramas) {
        if (!ids.has(r.siguiente) && r.siguiente !== SETTING_DERIVAR) return { error: "rama de " + n.id + " apunta a un nodo inexistente: " + r.siguiente };
      }
      // aviso (no bloqueo): nodos que entregan enlace sin campaña con magnet dejan el enlace real
      // sin URL que inyectar (setting-11). El editor lo pinta junto al guardado.
      const avisos = [];
      if (!conMagnet && nodos.some((n) => /\[ENLACE/i.test(n.guia))) {
        avisos.push("Hay nodos que citan [ENLACE] y el flujo no tiene campaña con magnet: el enlace real no se inyectará.");
      }
      return { arbol: { nodos }, avisos };
    }
    const SET_TONO_DEF = "Hablas como una persona del equipo, no como un bot. Español de tú, frases cortas (una o dos por mensaje). Educas, no mandas: nada de «deberías». Nada de jerga de agencia ni tono de gurú. Sin mayúsculas gritadas ni cadenas de exclamaciones. Cuando el lead cuenta algo, nómbralo antes de preguntar lo siguiente. Si no sabes algo, dilo.";
    const SET_CTX_DEF = "content.fuel es el departamento de contenido y captación del dueño: estrategia, guiones palabra por palabra, edición, calendarización y posteo. El cliente graba diez minutos al día; nosotros hacemos el resto. Oferta: 999 €/mes en el trimestral especial (2.997 € cada 3 meses); trimestral estándar 3.330 € (1.110 €/mes); semestral 5.661 € (cada 6 meses); anual 10.656 € (cada 12 meses); YouTube Extra 2.670 € (8 vídeos), 1.470 € (4 vídeos) y 150 € (vídeo suelto); mantenimiento de atribución 243 € (especial), 270 € (estándar) y 790 € (setup CRM). ICP: dueño de marca personal con negocio facturando, que ya vende por referidos o servicios. No prometemos ingresos: medimos piezas, contactos atribuidos y clientes.";

    if (method === "GET" && pathname === "/api/admin/setting") {
      const cfg = await configGetAll(db, "setting_");
      const { results } = await db.prepare(
        `SELECT f.*, c.name AS client_name, cp.keyword, m.nombre AS magnet_nombre,
                (SELECT COUNT(*) FROM setting_conversaciones v WHERE v.flujo_id = f.id AND v.es_simulacion = 0) AS conversaciones,
                (SELECT COUNT(*) FROM setting_conversaciones v WHERE v.flujo_id = f.id AND v.estado = 'abierta' AND v.es_simulacion = 0) AS abiertas
         FROM setting_flujos f
         JOIN clients c ON c.id = f.client_id
         LEFT JOIN campanas cp ON cp.id = f.campana_id
         LEFT JOIN magnets m ON m.id = cp.magnet_id
         ORDER BY f.id DESC LIMIT 100`
      ).all();
      const inbox = await db.prepare(
        `SELECT q.estado,q.error,q.interaccion_id,q.mensaje_id,q.created_at,f.nombre AS flujo
         FROM setting_inbox q LEFT JOIN setting_flujos f ON f.id=q.flujo_id
         ORDER BY q.rowid DESC LIMIT 20`
      ).all();
      return j({ on: cfg.setting_on === "1", calendario: cfg.setting_calendario || "", precios: cfg.setting_precios || SETTING_PRECIOS, flujos: results || [], inbox: inbox.results || [] });
    }
    if (method === "POST" && pathname === "/api/admin/setting/on") {
      const b = await req.json().catch(() => ({}));
      if (b.on !== undefined) await configSet(db, "setting_on", b.on ? "1" : "0");
      if (b.calendario !== undefined) await configSet(db, "setting_calendario", String(b.calendario).trim().slice(0, 300));
      if (b.precios !== undefined) await configSet(db, "setting_precios", String(b.precios).slice(0, 4000));
      const cfg = await configGetAll(db, "setting_");
      return j({ ok: true, on: cfg.setting_on === "1", calendario: cfg.setting_calendario || "", precios: cfg.setting_precios || SETTING_PRECIOS });
    }
    if (method === "POST" && pathname === "/api/admin/setting/flujos") {
      const b = await req.json().catch(() => ({}));
      const clientId = Number(b.client_id) || 0;
      const cli = await db.prepare("SELECT id, name FROM clients WHERE id = ?").bind(clientId).first();
      if (!cli) return err("Cliente no válido", 404);
      let campanaId = null;
      let conMagnet = false;
      if (b.campana_id) {
        const cp = await db.prepare("SELECT id, magnet_id FROM campanas WHERE id = ? AND client_id = ?").bind(Number(b.campana_id), clientId).first();
        if (!cp) return err("Campaña no válida para ese cliente", 404);
        campanaId = cp.id;
        conMagnet = Boolean(cp.magnet_id);
      }
      const v = settingValidaArbol(b.arbol || settingArbolPorEtapa(settingSeedArbol(), String(b.etapa || "")), conMagnet);
      if (v.error) return err(v.error);
      const nombre = String(b.nombre || "").trim().slice(0, 120) || (cli.name + " · setting");
      const r = await db.prepare(
        "INSERT INTO setting_flujos (client_id, campana_id, nombre, tono, contexto, arbol, estado, modo) VALUES (?,?,?,?,?,?,?,?)"
      ).bind(clientId, campanaId, nombre,
        String(b.tono || SET_TONO_DEF).slice(0, 4000), String(b.contexto || SET_CTX_DEF).slice(0, 6000),
        JSON.stringify(v.arbol), "borrador", "copiloto").run();
      return j({ ok: true, id: r.meta?.last_row_id, avisos: v.avisos || [] });
    }
    const mSetF = pathname.match(/^\/api\/admin\/setting\/flujo\/(\d+)$/);
    if (mSetF && method === "GET") {
      const f = await db.prepare("SELECT * FROM setting_flujos WHERE id = ?").bind(Number(mSetF[1])).first();
      if (!f) return err("Flujo no encontrado", 404);
      // backfill de intención en flujos creados antes de que existiera el campo
      let out = f;
      try {
        const a = JSON.parse(f.arbol || "{}");
        if (Array.isArray(a.nodos)) {
          a.nodos = a.nodos.map((n) => ({ ...n, intencion: settingIntencion(n) }));
          out = { ...f, arbol: JSON.stringify(a) };
        }
      } catch (_) { out = f; }
      return j({ flujo: out });
    }
    if (mSetF && method === "PATCH") {
      const id = Number(mSetF[1]);
      const f = await db.prepare("SELECT * FROM setting_flujos WHERE id = ?").bind(id).first();
      if (!f) return err("Flujo no encontrado", 404);
      const b = await req.json().catch(() => ({}));
      const sets = [], vals = [];
      let avisos = [];
      if (b.nombre !== undefined) { sets.push("nombre = ?"); vals.push(String(b.nombre).trim().slice(0, 120) || f.nombre); }
      if (b.tono !== undefined) { sets.push("tono = ?"); vals.push(String(b.tono).slice(0, 4000)); }
      if (b.contexto !== undefined) { sets.push("contexto = ?"); vals.push(String(b.contexto).slice(0, 6000)); }
      if (b.estado !== undefined) {
        if (!["borrador", "activo", "pausado"].includes(b.estado)) return err("estado: borrador | activo | pausado");
        sets.push("estado = ?"); vals.push(b.estado);
      }
      if (b.modo !== undefined) {
        if (!["copiloto", "auto"].includes(b.modo)) return err("modo: copiloto | auto");
        sets.push("modo = ?"); vals.push(b.modo);
      }
      if (b.arbol !== undefined) {
        const cp = f.campana_id ? await db.prepare("SELECT magnet_id FROM campanas WHERE id = ?").bind(f.campana_id).first() : null;
        const v = settingValidaArbol(b.arbol, Boolean(cp && cp.magnet_id));
        if (v.error) return err(v.error);
        sets.push("arbol = ?"); vals.push(JSON.stringify(v.arbol));
        avisos = v.avisos || [];
      }
      if (sets.length) { vals.push(id); await db.prepare("UPDATE setting_flujos SET " + sets.join(", ") + ", updated_at = datetime('now') WHERE id = ?").bind(...vals).run(); }
      return j({ ok: true, avisos });
    }
    if (mSetF && method === "DELETE") {
      const id = Number(mSetF[1]);
      await db.prepare("DELETE FROM setting_mensajes WHERE conversacion_id IN (SELECT id FROM setting_conversaciones WHERE flujo_id = ?)").bind(id).run();
      await db.prepare("DELETE FROM setting_conversaciones WHERE flujo_id = ?").bind(id).run();
      await db.prepare("DELETE FROM setting_flujos WHERE id = ?").bind(id).run();
      return j({ ok: true });
    }
    // Simulador: corre el árbol + LLM sin tocar nada (ni Meta ni conversaciones reales).
    const mSetSim = pathname.match(/^\/api\/admin\/setting\/flujo\/(\d+)\/simular$/);
    if (mSetSim && method === "POST") {
      const f = await db.prepare("SELECT * FROM setting_flujos WHERE id = ?").bind(Number(mSetSim[1])).first();
      if (!f) return err("Flujo no encontrado", 404);
      const b = await req.json().catch(() => ({}));
      const historial = Array.isArray(b.historial) ? b.historial.slice(-20).map((m) => ({ direccion: m && m.direccion === "in" ? "in" : "out", texto: String((m && m.texto) || "").slice(0, 800) })) : [];
      const entrada = String(b.entrada || "").slice(0, 1200);
      if (!entrada) return err("Falta el mensaje del lead");
      const nodo = String(b.nodo || SETTING_INICIO).slice(0, 40);
      const vars = await settingVarsDe(db, env, f, null);
      const cfgSet = await configGetAll(db, "setting_"); // el guardarraíl lee la tabla única (C6.4)
      const r = await settingReply(env, f, nodo, historial, entrada, b.datos && typeof b.datos === "object" ? b.datos : {}, vars, cfgSet.setting_precios);
      if (r.error) return err("El agente no pudo responder: " + r.error, 502);
      return j(r);
    }
    const mSetConv = pathname.match(/^\/api\/admin\/setting\/flujo\/(\d+)\/conversaciones$/);
    if (mSetConv && method === "GET") {
      const { results } = await db.prepare(
        `SELECT v.*, (SELECT texto FROM setting_mensajes m WHERE m.conversacion_id = v.id ORDER BY m.id DESC LIMIT 1) AS ultimo,
                (SELECT COUNT(*) FROM setting_mensajes m WHERE m.conversacion_id = v.id) AS mensajes
         FROM setting_conversaciones v WHERE v.flujo_id = ? AND v.es_simulacion = 0 ORDER BY v.id DESC LIMIT 100`
      ).bind(Number(mSetConv[1])).all();
      return j({ conversaciones: results || [] });
    }
    if (method === "POST" && pathname === "/api/admin/setting/conversaciones") {
      const b = await req.json().catch(() => ({}));
      const flujoId = Number(b.flujo_id) || 0;
      const f = await db.prepare("SELECT * FROM setting_flujos WHERE id = ?").bind(flujoId).first();
      if (!f) return err("Flujo no encontrado", 404);
      const usuario = String(b.ig_username || "").replace(/^@/, "").trim().slice(0, 120);
      let conv = usuario ? await db.prepare(
        "SELECT * FROM setting_conversaciones WHERE flujo_id = ? AND ig_username = ? AND estado != 'cerrada' AND es_simulacion = 0 ORDER BY id DESC LIMIT 1"
      ).bind(flujoId, usuario).first() : null;
      if (!conv) {
        const r = await db.prepare(
          "INSERT INTO setting_conversaciones (flujo_id, campana_id, interaccion_id, ig_username, nodo_id, datos, estado) VALUES (?,?,?,?,?,?, 'abierta')"
        ).bind(flujoId, f.campana_id || null, Number(b.interaccion_id) || null, usuario, SETTING_INICIO, "{}").run();
        conv = await db.prepare("SELECT * FROM setting_conversaciones WHERE id = ?").bind(r.meta?.last_row_id).first();
      } else if (b.interaccion_id && Number(conv.interaccion_id) !== Number(b.interaccion_id)) {
        // conversación reutilizada por ig_username: el enlace del copiloto (?d=) debe apuntar a la
        // interacción NUEVA, no a la del comentario anterior (setting-10) — se actualiza antes de devolverla.
        await db.prepare("UPDATE setting_conversaciones SET interaccion_id = ? WHERE id = ?").bind(Number(b.interaccion_id) || null, conv.id).run();
        conv = { ...conv, interaccion_id: Number(b.interaccion_id) || null };
      }
      return j({ ok: true, conversacion: conv });
    }
    const mSetC = pathname.match(/^\/api\/admin\/setting\/conversacion\/(\d+)$/);
    if (mSetC && method === "GET") {
      const conv = await db.prepare("SELECT * FROM setting_conversaciones WHERE id = ?").bind(Number(mSetC[1])).first();
      if (!conv) return err("Conversación no encontrada", 404);
      const { results } = await db.prepare("SELECT * FROM setting_mensajes WHERE conversacion_id = ? ORDER BY id").bind(conv.id).all();
      return j({ conversacion: conv, mensajes: results || [] });
    }
    const mSetIn = pathname.match(/^\/api\/admin\/setting\/conversacion\/(\d+)\/entrada$/);
    if (mSetIn && method === "POST") {
      const conv = await db.prepare("SELECT * FROM setting_conversaciones WHERE id = ?").bind(Number(mSetIn[1])).first();
      if (!conv) return err("Conversación no encontrada", 404);
      // takeover humano (port del pause-on-manual de fewchat autonomy.ts:25): una conversación
      // derivada o cerrada no vuelve al LLM hasta que alguien pulse «Reabrir».
      if (conv.estado === 'derivada' || conv.estado === 'cerrada') return err("Conversación en estado " + conv.estado + " — la lleva una persona; usa «Reabrir» si toca", 409);
      const cfg = await configGetAll(db, "setting_");
      // el flujo se carga ANTES de comprobarlo (antes el interruptor usaba `f` en TDZ → ReferenceError)
      const f = await db.prepare("SELECT * FROM setting_flujos WHERE id = ?").bind(conv.flujo_id).first();
      if (!f) return err("Flujo no encontrado", 404);
      if (!f || cfg.setting_on !== "1" || !(f.setting_on === 1 || f.setting_on === undefined)) return err("El agente de setting está apagado (interruptor global o del flujo)", 409);
      if (f.estado !== "activo") return err("El flujo está en " + f.estado + " — actívalo para conversar", 409);
      const b = await req.json().catch(() => ({}));
      const entrada = String(b.texto || "").slice(0, 1200);
      if (!entrada) return err("Falta el mensaje del lead");
      await db.prepare("INSERT INTO setting_mensajes (conversacion_id, direccion, texto, nodo_id, origen) VALUES (?, 'in', ?, ?, 'humano')")
        .bind(conv.id, entrada, conv.nodo_id || SETTING_INICIO).run();
      const { results: hist } = await db.prepare("SELECT direccion, texto FROM setting_mensajes WHERE conversacion_id = ? ORDER BY id").bind(conv.id).all();
      let datos = {};
      try { datos = JSON.parse(conv.datos || "{}"); } catch (_) { datos = {}; }
      const vars = await settingVarsDe(db, env, f, conv.interaccion_id);
      const r = await settingReply(env, f, conv.nodo_id || SETTING_INICIO, hist || [], entrada, datos, vars, cfg.setting_precios);
      if (r.error) return err("El agente no pudo responder: " + r.error, 502);
      const ins = await db.prepare("INSERT INTO setting_mensajes (conversacion_id, direccion, texto, nodo_id, origen, confianza, fallback) VALUES (?, 'out', ?, ?, 'llm', ?, ?)")
        .bind(conv.id, r.reply, r.nodo, Number(r.confianza) || 0, r.fallback ? 1 : 0).run();
      const estado = r.nodo === SETTING_DERIVAR ? "derivada" : "abierta";
      await db.prepare("UPDATE setting_conversaciones SET nodo_id = ?, datos = ?, estado = ?, ultima_actividad = datetime('now') WHERE id = ?")
        .bind(r.nodo, JSON.stringify(r.datos || {}), estado, conv.id).run();
      return j({ ok: true, reply: r.reply, nodo: r.nodo, datos: r.datos, confianza: r.confianza, fallback: !!r.fallback, estado, mensaje_id: ins.meta?.last_row_id });
    }
    // Reabrir una conversación que lleva una persona (takeover): vuelve al copiloto y deja la
    // traza en el hilo. Sin esto, el 409 del takeover no tendría salida (setting-08).
    const mSetReabrir = pathname.match(/^\/api\/admin\/setting\/conversacion\/(\d+)\/reabrir$/);
    if (mSetReabrir && method === "POST") {
      const id = Number(mSetReabrir[1]);
      const conv = await db.prepare("SELECT id FROM setting_conversaciones WHERE id = ?").bind(id).first();
      if (!conv) return err("Conversación no encontrada", 404);
      await db.prepare("UPDATE setting_conversaciones SET estado='abierta' WHERE id = ?").bind(id).run();
      await db.prepare("INSERT INTO setting_mensajes (conversacion_id, direccion, texto, nodo_id, origen) VALUES (?, 'out', ?, '', 'sistema')")
        .bind(id, "Conversación reabierta por una persona del equipo.").run();
      return j({ ok: true, estado: "abierta" });
    }
    const mSetClose = pathname.match(/^\/api\/admin\/setting\/conversacion\/(\d+)\/cerrar$/);
    if (mSetClose && method === "POST") {
      await db.prepare("UPDATE setting_conversaciones SET estado = 'cerrada', ultima_actividad = datetime('now') WHERE id = ?").bind(Number(mSetClose[1])).run();
      return j({ ok: true });
    }
    const mSetSent = pathname.match(/^\/api\/admin\/setting\/mensaje\/(\d+)\/enviado$/);
    if (mSetSent && method === "POST") {
      await db.prepare("UPDATE setting_mensajes SET enviado = 1 WHERE id = ?").bind(Number(mSetSent[1])).run();
      return j({ ok: true });
    }

    // PATCH /api/admin/tracking {pixel_id?, ga4_id?, ga4_secret?} — ids de Meta Pixel y GA4 (la
    // landing /m/ dispara pageview+Lead+magnet_download con los ids; el secret activa los eventos
    // server-side Measurement Protocol: ig_interaction y dm_sent).
    if (method === "GET" && pathname === "/api/admin/tracking") {
      const track = await configGetAll(db, "track_");
      return j({ pixel_id: track.track_pixel_id || "", ga4_id: track.track_ga4_id || "", ga4_secret: track.track_ga4_secret || "" });
    }
    if (method === "PATCH" && pathname === "/api/admin/tracking") {
      const b = await req.json().catch(() => ({}));
      if (b.pixel_id !== undefined) await configSet(db, "track_pixel_id", String(b.pixel_id).trim().slice(0, 60));
      if (b.ga4_id !== undefined) await configSet(db, "track_ga4_id", String(b.ga4_id).trim().slice(0, 60));
      if (b.ga4_secret !== undefined) await configSet(db, "track_ga4_secret", String(b.ga4_secret).trim().slice(0, 120));
      const track = await configGetAll(db, "track_");
      return j({ ok: true, pixel_id: track.track_pixel_id || "", ga4_id: track.track_ga4_id || "", ga4_secret: track.track_ga4_secret || "" });
    }

    // ---------- gates de guiones (2026-10-02): forense (vista GLOBAL de Ana) ----------
    // GET /api/admin/forense — top performers de TODOS los clientes: piezas publicadas con métricas
    // de los últimos 60 días por cliente (top por views), con € / conversiones (winners), las 4
    // razones AI (o el why si la pieza es anterior) y la ficha forense si existe. El volcado al loop
    // (playbook) SOLO ocurre al aprobar el análisis.
    if (method === "GET" && pathname === "/api/admin/forense") {
      const { results: cls } = await db.prepare("SELECT id, name, slug, pipeline_status FROM clients WHERE status = 'active' ORDER BY name").all();
      const clientes = [];
      const totales = { clientes: 0, piezas: 0, pendientes: 0, aprobadas: 0 };
      for (const cl of cls || []) {
        const cands = await forenseCandidatas(db, env, cl.id);
        if (!cands.length) continue;
        const pend = cands.filter((x) => !x.forense || !x.forense.aprobada).length;
        clientes.push({
          client_id: cl.id, name: cl.name, slug: cl.slug, pipeline_status: cl.pipeline_status || "",
          abierto: pend > 0, total: cands.length, pendientes: pend, aprobadas: cands.length - pend,
          piezas: cands.slice(0, 20), // top 20 por views para la vista; los contadores van sobre TODAS
        });
        totales.clientes++; totales.piezas += cands.length; totales.pendientes += pend; totales.aprobadas += cands.length - pend;
      }
      clientes.sort((a, b) => (b.pendientes - a.pendientes) || String(a.name).localeCompare(String(b.name)));
      return j({ clientes, totales, ventana_dias: FORENSE_DIAS });
    }
    // POST /api/admin/forense/:piece_id {hook_ok,tema_ok,tono_ok,cta_ok,nota,aprendizaje,revisor?}:
    // guarda/actualiza la ficha forense de una pieza (veredictos ok|regular|mal, aprendizaje y
    // revisor). UPSERT parcial: solo pisa los campos enviados. Si el cliente venía de un ciclo
    // enviado, el ciclo pasa a 'forense' (queda en revisión hasta que se apruebe todo).
    const mForense = pathname.match(/^\/api\/admin\/forense\/(\d+)$/);
    if (mForense && method === "POST") {
      const pieceId = Number(mForense[1]);
      const p = await db.prepare("SELECT id, client_id, title, day FROM pieces WHERE id = ?").bind(pieceId).first();
      if (!p) return err("Pieza no encontrada", 404);
      const b = await req.json().catch(() => ({}));
      const campos = {};
      for (const f of ["hook_ok", "tema_ok", "tono_ok", "cta_ok"]) {
        if (f in b) {
          const v = String(b[f] ?? "").trim().toLowerCase();
          if (!["ok", "regular", "mal", ""].includes(v)) return err(f + " no válido (ok|regular|mal|'')");
          campos[f] = v;
        }
      }
      if ("nota" in b) campos.nota = String(b.nota ?? "").slice(0, 4000);
      if ("aprendizaje" in b) campos.aprendizaje = String(b.aprendizaje ?? "").slice(0, 8000);
      if ("revisor" in b) campos.revisor = String(b.revisor ?? "").slice(0, 60);
      const keys = Object.keys(campos);
      if (!keys.length) return err("nada que guardar (hook_ok, tema_ok, tono_ok, cta_ok, nota, aprendizaje, revisor)");
      const ciclo = quincenaKeyOf(p.day) || "";
      const upd = await db.prepare(
        `UPDATE forense SET ${keys.map((k) => k + " = ?").join(", ")}, revisada = 1, updated_at = datetime('now') WHERE piece_id = ?`
      ).bind(...keys.map((k) => campos[k]), pieceId).run();
      if (!((upd.meta && upd.meta.changes) > 0)) {
        const cols = ["piece_id", "client_id", "ciclo", "revisada", ...keys];
        try {
          await db.prepare(`INSERT INTO forense (${cols.join(", ")}) VALUES (${cols.map(() => "?").join(",")})`)
            .bind(pieceId, p.client_id, ciclo, 1, ...keys.map((k) => campos[k])).run();
        } catch (_) { /* carrera con otra escritura: la fila existe, el UPDATE volverá */ }
      }
      // el ciclo del cliente entra en revisión forense (solo si venía de un ciclo enviado/propuesto)
      const cl = await db.prepare("SELECT id, pipeline_status FROM clients WHERE id = ?").bind(p.client_id).first();
      let pipelineStatus = cl ? cl.pipeline_status || "" : "";
      if (cl && ["plan_propuesto", "plan_enviado"].includes(cl.pipeline_status)) {
        await db.prepare("UPDATE clients SET pipeline_status = 'forense' WHERE id = ?").bind(cl.id).run();
        pipelineStatus = "forense";
      }
      return j({ ok: true, piece_id: pieceId, client_id: p.client_id, ciclo, campos: keys, pipeline_status: pipelineStatus });
    }
    // POST /api/admin/forense/:piece_id/aprobar — cierra el análisis forense de una pieza:
    // aprobada=1 + volcado del aprendizaje a clients.playbook (sección aprendizajes_validados),
    // que el pipeline-queue ya sirve a la siguiente redacción → loop cerrado. Cuando no queda
    // ninguna candidata pendiente del cliente, el ciclo se cierra (pipeline_status vuelve a '').
    const mForenseOk = pathname.match(/^\/api\/admin\/forense\/(\d+)\/aprobar$/);
    if (mForenseOk && method === "POST") {
      const pieceId = Number(mForenseOk[1]);
      const p = await db.prepare("SELECT id, client_id, title, day FROM pieces WHERE id = ?").bind(pieceId).first();
      if (!p) return err("Pieza no encontrada", 404);
      const f = await db.prepare("SELECT * FROM forense WHERE piece_id = ?").bind(pieceId).first();
      if (!f) return err("No hay análisis forense guardado para esa pieza — guarda los veredictos primero", 409);
      const b = await req.json().catch(() => ({}));
      const aprendizaje = String(("aprendizaje" in b ? b.aprendizaje : f.aprendizaje) ?? "").trim();
      if (!aprendizaje) return err("Guarda el aprendizaje antes de aprobar (es lo que se vuelca al playbook)", 409);
      const revisor = String(("revisor" in b ? b.revisor : f.revisor) ?? "").slice(0, 60);
      await db.prepare("UPDATE forense SET aprobada = 1, revisada = 1, aprendizaje = ?, revisor = ?, updated_at = datetime('now') WHERE piece_id = ?")
        .bind(aprendizaje.slice(0, 8000), revisor, pieceId).run();
      const c = await db.prepare("SELECT id, playbook, pipeline_status FROM clients WHERE id = ?").bind(p.client_id).first();
      const ciclo = f.ciclo || quincenaKeyOf(p.day) || "";
      const entrada = {
        fecha: madridToday(), piece_id: pieceId, titulo: p.title,
        ciclo, ciclo_label: quincenaLabelOf(ciclo) || ciclo, aprendizaje: aprendizaje.slice(0, 8000),
        veredictos: { hook: f.hook_ok || "", tema: f.tema_ok || "", tono: f.tono_ok || "", cta: f.cta_ok || "" },
        revisor,
      };
      const playbook = playbookConAprendizaje(c ? c.playbook : "", entrada);
      const cands = await forenseCandidatas(db, env, p.client_id);
      const pendientes = cands.filter((x) => !x.forense || !x.forense.aprobada).length;
      const ts = new Date().toISOString().slice(0, 19).replace("T", " ");
      const sets = ["playbook = ?"], vals = [playbook];
      let cicloCerrado = false;
      if (pendientes === 0 && c && c.pipeline_status === "forense") {
        sets.push("pipeline_status = ''", "pipeline_note = ?");
        vals.push(("forense cerrada " + ts + " · " + cands.length + " análisis aprobados").slice(0, 2000));
        cicloCerrado = true;
      }
      await db.prepare(`UPDATE clients SET ${sets.join(", ")} WHERE id = ?`).bind(...vals, p.client_id).run();
      // feedback-escritor (2026-10-03): memoria unificada — el aprendizaje validado también entra
      // en aprendizajes (tipo 'forense', aplicada=1: no genera reescritura en cola; el escritor lo
      // recibe junto a los de tipo 'guion' en cada reescritura).
      await db.prepare(
        "INSERT INTO aprendizajes (client_id, piece_id, tipo, texto, aplicada) VALUES (?,?, 'forense', ?, 1)"
      ).bind(p.client_id, pieceId, aprendizaje.slice(0, 8000)).run();
      return j({ ok: true, piece_id: pieceId, aprobada: 1, aprendizaje_volcado: true, aprendizaje: entrada.aprendizaje, pendientes_forense: pendientes, ciclo_cerrado: cicloCerrado });
    }

    // ---------- Stripe (P1): setup idempotente de producto + 4 prices + 4 payment links ----------
    // POST /api/admin/stripe/setup: reutiliza el producto (metadata[app]=contentflow), cada price
    // (nickname exacto del catálogo STRIPE_PRECIOS) y cada payment link ya guardado en app_config;
    // solo crea lo que falte. Deja en app_config: stripe_product_id, stripe_price_{3m,6m,12m,monthly},
    // stripe_plink_{3m,6m,12m,monthly} y stripe_setup_at. Los payment links se crean con
    // allow_promotion_codes=true (ahí va el código de promo, p. ej. ANA −10% del dashboard).
    if (method === "POST" && pathname === "/api/admin/stripe/setup") {
      if (!env.STRIPE_SECRET_KEY) return err("Sube la key: npx wrangler secret put STRIPE_SECRET_KEY", 503);
      const cfg = await configGetAll(db, "stripe_");
      // 1) producto: el id guardado sigue vivo; si no, se busca por metadata; si no, se crea
      let productId = cfg.stripe_product_id || null;
      if (productId) {
        const g = await stripeCall(env, "GET", "/v1/products/" + encodeURIComponent(productId));
        if (!g.ok || (g.data && g.data.deleted)) productId = null;
      }
      if (!productId) {
        // la API live de esta cuenta rechaza metadata[...] como filtro de listado
        // ("unknown parameter: metadata"): se lista y se compara en JS (nombre + metadata)
        const q = await stripeCall(env, "GET", "/v1/products?limit=100");
        if (!q.ok) return err("Stripe: no se pudieron listar los productos — " + stripeErrMsg(q), 502);
        const found = (q.data.data || []).find((p) => p.metadata && p.metadata.app === "contentflow" && !p.deleted);
        if (found) productId = found.id;
      }
      if (!productId) {
        const c = await stripeCall(env, "POST", "/v1/products", { name: "content.fuel", "metadata[app]": "contentflow" });
        if (!c.ok) return err("Stripe: no se pudo crear el producto — " + stripeErrMsg(c), 502);
        productId = c.data.id;
      }
      await configSet(db, "stripe_product_id", productId);
      // 2) prices: match por nickname exacto sobre los prices activos del producto
      const lista = await stripeCall(env, "GET", "/v1/prices?product=" + encodeURIComponent(productId) + "&limit=100");
      if (!lista.ok) return err("Stripe: no se pudieron listar los prices — " + stripeErrMsg(lista), 502);
      const porNickname = new Map((lista.data.data || []).map((p) => [p.nickname, p.id]));
      const prices = {};
      for (const [k, def] of Object.entries(STRIPE_PRECIOS)) {
        let priceId = porNickname.get(def.nickname) || null;
        if (!priceId) {
          const c = await stripeCall(env, "POST", "/v1/prices", {
            product: productId, currency: "eur", unit_amount: String(def.unit_amount),
            "recurring[interval]": "month", "recurring[interval_count]": String(def.interval_count),
            nickname: def.nickname,
          });
          if (!c.ok) return err("Stripe: no se pudo crear el price " + k + " — " + stripeErrMsg(c), 502);
          priceId = c.data.id;
        }
        await configSet(db, "stripe_price_" + k, priceId);
        prices[k] = priceId;
      }
      // 3) payment links: reutiliza el guardado en app_config; si no hay, créalo con cupones activados
      const links = {};
      for (const k of Object.keys(STRIPE_PRECIOS)) {
        let url = cfg["stripe_plink_" + k] || null;
        if (!url) {
          const c = await stripeCall(env, "POST", "/v1/payment_links", {
            "line_items[0][price]": prices[k], "line_items[0][quantity]": "1", allow_promotion_codes: "true",
          });
          if (!c.ok) return err("Stripe: no se pudo crear el payment link " + k + " — " + stripeErrMsg(c), 502);
          url = c.data.url;
        }
        await configSet(db, "stripe_plink_" + k, url);
        links[k] = url;
      }
      if (!cfg.stripe_setup_at) await configSet(db, "stripe_setup_at", new Date().toISOString().slice(0, 19).replace("T", " "));
      return j({ ok: true, product: productId, prices, links });
    }
    // GET /api/admin/stripe/links: los 4 payment links para el funnel + fechas del setup.
    // Sin setup completo → {setup: false}.
    if (method === "GET" && pathname === "/api/admin/stripe/links") {
      const cfg = await configGetAll(db, "stripe_");
      if (!cfg.stripe_product_id || Object.keys(STRIPE_PRECIOS).some((k) => !cfg["stripe_plink_" + k])) {
        return j({ setup: false });
      }
      const links = {}, prices = {};
      for (const k of Object.keys(STRIPE_PRECIOS)) { links[k] = cfg["stripe_plink_" + k]; prices[k] = cfg["stripe_price_" + k] || null; }
      return j({ setup: true, product: cfg.stripe_product_id, setup_at: cfg.stripe_setup_at || null, links, prices });
    }
  }

  return err("No encontrado", 404);
}
