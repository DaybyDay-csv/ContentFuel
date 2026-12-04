# portal-contenido — Portal del cliente (sistema de contenido DaybyDay)

El software del servicio de contenido para marcas personales: el cliente entra,
ve "Hoy te toca grabar X" con su etapa de funnel, bullets o guión palabra por
palabra, suelta el vídeo grabado, ve sus estados y el rendimiento de lo publicado.

**Producción:** https://content-fuel.com · admin en `/admin`
**Fallback workers.dev:** https://portal-contenido.bitter-smoke-89c0.workers.dev
**Dominios legados** (sirven `/api/*` directo; el tráfico humano 301 al canónico):
`contentfuel.` / `contentflow.` / `contenido.daybydayconsulting.com` y `www.content-fuel.com` → apex.

## Stack

Cloudflare Workers (una sola app, sin dependencias) + D1 (SQLite) + R2 (drops,
pendiente de activar en la cuenta). Auth: email + código de acceso (hash SHA-256 en
D1) y magic links (`/app?token=…`, `/admin?token=…`). Sesiones en D1 (30 días).

## Estructura

- `src/worker.js` — API + routing + auth + upload a R2. Sin frameworks.
- `src/brand.js` — tokens de marca + helpers compartidos.
- `src/pages-client.js` — login + app del cliente (HOY / CALENDARIO / ANÁLISIS).
- `src/pages-admin.js` — panel interno: clientes, ficha de onboarding editable por
  cliente (conectada a redacción y rendimiento), plan mensual en TABLA editable (hoja de cálculo: día, gancho, etapa, why, bullets, guión, formato, estado, rendimiento) con guardar-cambios por lotes, estados,
  métricas, drops.
- `schema.sql` — tablas D1 (clients, pieces, assets, metrics, sessions).
- `seed/demo.sql` — cliente demo "Laura Martín" (15 piezas con guiones + métricas).

## Estados de una pieza

`planned → grabado (al soltar el cliente) → editing → scheduled → published`
(métricas guardadas marcan automáticamente `published`).

## API

Cliente (sesión): `POST /api/login` `{email, code}` · `GET /api/me` · `GET /api/today` ·
`GET /api/plan` · `GET /api/assets` · `POST /api/upload` (FormData pieceId+file) ·
`GET /api/analysis`.

Admin (sesión): `POST /api/admin/login` `{code}` · `GET /api/admin/overview` ·
`POST /api/admin/clients` `{name,email,code,strategy}` · `POST /api/admin/pieces`
`{client_id, pieces:[{day,title,stage,why,bullets,script,format}]}` (upsert por día) ·
`PATCH /api/admin/pieces/:id` `{status}` · `POST /api/admin/metrics` `{piece_id, views,
likes, comments, shares, reach}`.

Hook n8n (header `X-API-KEY: $N8N_KEY`): `GET /api/hooks/pending-drops` → últimos
drops con cliente, pieza y `r2_key` (para mover a NAS/ClickUp en sprint 2).

## Operar

```bash
wrangler deploy                                   # desplegar
wrangler d1 execute portal-contenido --remote -y --file=schema.sql
wrangler d1 execute portal-contenido --remote -y --file=seed/demo.sql
printf '%s' "NUEVOCODIGO" | wrangler secret put ADMIN_CODE   # rotar código admin
wrangler tail                                     # logs en vivo
```

Secrets en el Worker: `ADMIN_CODE` (panel interno), `N8N_KEY` (hook). Para el botón
"Hablar con Pablo", cambia `[vars].PABLO_CONTACT` en `wrangler.toml`
(p. ej. `https://wa.me/346…`) y re-despliega.

### Mini-chat: operar

Validación pre-deploy (obligatoria antes de `wrangler deploy`):

```bash
npm run validate   # node --check de los 7 módulos de src/ + node:vm de los <script>
                   # inline de las 11 variantes de página + chequeos legales
```

Migraciones (cadena numerada, cada fichero registra solo su propio nombre en `_migraciones`;
el runner comprueba y aplica lo que falte, en orden):

```bash
npm run migra      # sh scripts/migra.sh
```

`migrations/0000_baseline.sql` es copia literal de `schema.sql` (no-op en producción: sirve
para reproducir la base en un entorno nuevo); `0001_setting.sql` es el agente de setting.

Secrets: se fijan con `wrangler secret put` (nunca en el repo). Los exports de n8n que se
versionan llevan `REDACTED_n8n_api_key_prod` en el header `X-API-KEY`; la clave real se pega
solo en la UI de n8n al importar el workflow.

Crons en n8n (regla de casa: no hay `[triggers]` en `wrangler.toml`; el worker solo atiende fetch):

- `n8n/minichat-dm.json` — cada 5 min → `POST /api/hooks/dm-run` (cola de DMs y follow-ups).
- lectura de audiencia cada 15 min → `POST /api/hooks/audiencia-run`.
- `n8n/minichat-cuidador.json` — cada 10 min → dm-run + audiencia-run + `GET /api/health` y alerta
  (`cola_pendientes > 100`, `clientes_atrasados > 0` o DM apagado con cola) por email y aviso en el
  portal; y diario 09:00 → `POST /api/hooks/token-refresh` (renueva los tokens IG que caducan).

Secrets nuevos del webhook de Meta (F3): `META_VERIFY_TOKEN` (cadena aleatoria, la misma que se
pega en el panel de Meta) y `META_APP_SECRET` (App Secret, distinto de `SOCIAL_KEY`). Rotación de
`N8N_KEY`: `wrangler secret put N8N_KEY` y actualizar la clave en los workflows de n8n a la vez.

Smoke post-deploy (solo lecturas + honeypot):

```bash
node scripts/smoke.mjs                       # contra https://content-fuel.com
BASE=https://content-fuel.com node scripts/smoke.mjs
```

Comprueba `/api/health` (ok + `tablas_minichat >= 6`), `/l/noexiste` y `/m/noexiste` → 404,
`/api/m/descarga` con honeypot → `{ok:true}` y `/api/meta` sin firma → 401 (OMITIDO si F3 no está).

## Pendientes

- **Nombre del producto:** cambiar `routes[0].pattern` + `PUBLIC_BASE` en
  `wrangler.toml` y re-desplegar (el DNS del custom domain se crea solo).
- **Calendario del cliente** (sync Google Calendar) y análisis de competidores: fase 2.
- R2 activado y verificado end-to-end el 2026-09-25 (drop → R2 → D1 → hook).
  Nota: `wrangler r2 object get` puede devolver "key does not exist" sobre claves
  recién escritas aunque existan — verificar con list/head, no con get del CLI.
