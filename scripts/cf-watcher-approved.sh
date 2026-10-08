#!/usr/bin/env bash
# cf-watcher-approved.sh — watcher recursivo ÚNICO de piezas aprobadas (fase G, T7.1).
#
# PREPARADO, NO ACTIVADO (decisión 30-09): el NAS 192.168.100.22 no responde
# desde gen10-1 (ping 3 transmitted, 0 received, 100% packet loss). Se activa
# A MANO cuando el NAS vuelva a estar montado — sin cron, sin launchd:
#   CF_API_KEY="$(tr -d '\n' < /srv/daybyday/secrets/contentflow-n8n-key)" \
#     ./cf-watcher-approved.sh
# Chequeo rápido sin NAS ni red: ./cf-watcher-approved.sh --selftest
#
# QUÉ HACE
# · inotifywait -m -r sobre $CF_ROOT: escucha close_write y moved_to SOLO en
#   */3.*_APPROVED/*.mp4 — el drag del cliente a 3.*_APPROVED ES la aprobación.
# · Dedup idempotente (patrón Ferra): fichero de estado, una línea por archivo
#   ya visto (RESULTADO<TAB>ruta<TAB>fecha). El mismo archivo nunca se procesa
#   dos veces, aunque inotify repita el evento o se reinicie el watcher.
#   Se marcan los desenlaces permanentes: OK (200) y rechazos del portal
#   (400/404/409). Los transitorios (red caída, 5xx, 429, 401 por key mala)
#   NO se marcan: el siguiente evento o un reinicio los reintenta.
# · flock exclusivo en $CF_LOCK: una sola instancia.
# · Parsea SLUG_CF_NNNN_Vn del basename → client_slug, cf_id (CF_NNNN, admite
#   el legacy CF-NNNN) y version, y hace POST {client_slug, cf_id, version,
#   file} a $CF_PORTAL/api/hooks/approved. El PORTAL es la fuente de verdad:
#   404 = cliente o pieza no existe → log claro, se marca en el estado y NO se
#   reintenta (nada de bucles infinitos). 409 = sin hueco L-V en 30 días →
#   permanente. Reintentos con backoff (5s, 10s, …) SOLO red/5xx/429.
# · Defensa en profundidad: aunque el --include dejara pasar algo, el loop solo
#   POSTea basenames que encajan la convención; y si el portal ya vio la pieza,
#   el hook es idempotente (2º POST → ok:false, changed:false).
#
# Env: CF_ROOT (default: NAS montado en el Mac), CF_API_KEY (obligatoria, SIN
# default), CF_PORTAL, CF_STATE, CF_LOCK, CF_LOG, CF_MAX_REINTENTOS (3).

set -euo pipefail

CF_ROOT="${CF_ROOT:-/Volumes/MB STUDIOS/1.AUDIOVISUAL CONTENT/03.CONTENTFLOW}"
CF_PORTAL="${CF_PORTAL:-https://contentfuel.daybydayconsulting.com}"
CF_STATE="${CF_STATE:-${HOME}/.cache/cf-watcher-approved.state}"
CF_LOCK="${CF_LOCK:-/tmp/cf-watcher-approved.lock}"
CF_LOG="${CF_LOG:-${HOME}/.cache/cf-watcher-approved.log}"
CF_MAX_REINTENTOS="${CF_MAX_REINTENTOS:-3}"

RE_APROBADO='^([A-Za-z0-9]+)_CF[_-]([0-9]{4})_V([0-9]+)\.mp4$'

log() { printf '%s %s\n' "$(date '+%Y-%m-%d %H:%M:%S')" "$*" | tee -a "$CF_LOG"; }

# --- dedup (patrón Ferra): estado con RESULTADO<TAB>ruta<TAB>fecha ---
ya_procesado() {
  [[ -f "$CF_STATE" ]] || return 1
  awk -F'\t' -v p="$1" '$2 == p { f = 1; exit } END { exit f ? 0 : 1 }' "$CF_STATE"
}
marcar() { # marcar <resultado> <ruta>
  printf '%s\t%s\t%s\n' "$1" "$2" "$(date '+%Y-%m-%d %H:%M:%S')" >> "$CF_STATE"
}

# --- parseo del nombre de convención fase F: SLUG_CF_NNNN_Vn.mp4 ---
# case-insensitive (el portal normaliza slug y cf_id; el watcher no descarta
# una aprobación real por mayúsculas/minúsculas del editor)
PARSE_SLUG=""; PARSE_CF=""; PARSE_VER=""
parse_nombre() {
  local base="${1##*/}" ok=0
  shopt -s nocasematch
  if [[ "$base" =~ $RE_APROBADO ]]; then ok=1; fi
  shopt -u nocasematch
  if (( ok )); then
    PARSE_SLUG="$(printf '%s' "${BASH_REMATCH[1]}" | tr '[:upper:]' '[:lower:]')"
    PARSE_CF="CF_${BASH_REMATCH[2]}"
    PARSE_VER="V${BASH_REMATCH[3]}"
    return 0
  fi
  return 1
}

# --- POST al portal con reintentos con backoff; 404/400/409 permanentes ---
post_aprobado() {
  local slug="$1" cf="$2" ver="$3" ruta="$4"
  local payload tmp http rc intento espera
  payload=$(printf '{"client_slug":"%s","cf_id":"%s","version":"%s","file":"%s"}' \
    "$slug" "$cf" "$ver" "${ruta##*/}")
  tmp=$(mktemp)
  for ((intento = 1; intento <= CF_MAX_REINTENTOS; intento++)); do
    log "[POST] $cf ($slug, $ver) → $CF_PORTAL/api/hooks/approved (intento $intento/$CF_MAX_REINTENTOS)"
    rc=0
    http=$(curl -sS --max-time 30 -o "$tmp" -w '%{http_code}' \
      -X POST "$CF_PORTAL/api/hooks/approved" \
      -H "content-type: application/json" \
      -H "X-API-KEY: $CF_API_KEY" \
      --data "$payload" 2>>"$CF_LOG") || rc=$?
    if (( rc == 0 )); then
      log "[RESP] HTTP $http — $(tr -d '\n' < "$tmp")"
      case "$http" in
        200)
          marcar "OK" "$ruta"; rm -f "$tmp"; return 0 ;;
        404)
          log "[404] el portal no conoce el cliente o la pieza ($slug / $cf) — marcada en el estado, NO se reintenta"
          marcar "404" "$ruta"; rm -f "$tmp"; return 0 ;;
        400 | 409)
          log "[$http] rechazo permanente del portal — marcada en el estado, NO se reintenta"
          marcar "$http" "$ruta"; rm -f "$tmp"; return 0 ;;
        401)
          log "[401] CF_API_KEY rechazada — revisa la key; NO se marca (cuando la corrijas, el evento pendiente se reprocesa)"
          rm -f "$tmp"; return 0 ;;
        *)
          log "[HTTP $http] error del portal — reintento con backoff" ;;
      esac
    else
      log "[RED] curl rc=$rc, sin respuesta del portal — reintento con backoff"
    fi
    if (( intento < CF_MAX_REINTENTOS )); then
      espera=$(( intento * 5 ))
      log "[ESPERA] ${espera}s antes del reintento"
      sleep "$espera"
    fi
  done
  rm -f "$tmp"
  log "[AGOTADO] ${ruta##*/} — reintentos agotados; NO se marca en el estado (un evento futuro o un reinicio lo reintentará)"
}

# --- selftest: parseo + dedup con rutas con espacios (las del NAS real) ---
selftest() {
  local fallos=0
  echo "== selftest cf-watcher-approved (sin NAS, sin red) =="
  local nombre esp_slug esp_cf esp_ver debe
  while IFS='|' read -r nombre esp_slug esp_cf esp_ver debe; do
    [[ -z "$nombre" ]] && continue
    if parse_nombre "$nombre"; then
      if [[ "$debe" == "si" && "$PARSE_SLUG" == "$esp_slug" && "$PARSE_CF" == "$esp_cf" && "$PARSE_VER" == "$esp_ver" ]]; then
        echo "OK    $nombre → $PARSE_SLUG / $PARSE_CF / $PARSE_VER"
      else
        echo "FALLO $nombre → $PARSE_SLUG/$PARSE_CF/$PARSE_VER (esperaba $esp_slug/$esp_cf/$esp_ver)"
        fallos=$((fallos + 1))
      fi
    elif [[ "$debe" == "no" ]]; then
      echo "OK    $nombre → rechazado (fuera de convención)"
    else
      echo "FALLO $nombre → rechazado y esperaba parseo ($esp_slug/$esp_cf/$esp_ver)"
      fallos=$((fallos + 1))
    fi
  done <<'EOF'
LAURA_CF_0016_V2.mp4|laura|CF_0016|V2|si
laura_cf_0007_v1.mp4|laura|CF_0007|V1|si
LAURA_CF-0001_V1.mp4|laura|CF_0001|V1|si
MIGUEL_CF_9999_V12.mp4|miguel|CF_9999|V12|si
video.mp4||||no
LAURA_CF_16_V1.mp4||||no
LAURA_CF_0016.mp4||||no
LAURA_CF_0016_V2.mov||||no
LAURA_CF_0016_V2.mp4.exe||||no
EOF
  local TMPST ruta
  TMPST=$(mktemp); CF_STATE="$TMPST"
  ruta="/Volumes/MB STUDIOS/1.AUDIOVISUAL CONTENT/03.CONTENTFLOW/LAURA/3.CLIENTE_APPROVED/LAURA_CF_0016_V2.mp4"
  if ya_procesado "$ruta"; then
    echo "FALLO estado: dice ya-procesado sobre un estado vacío"; fallos=$((fallos + 1))
  else
    echo "OK    estado vacío: ruta nueva no marcada"
  fi
  marcar "OK" "$ruta"
  marcar "404" "/otra/ruta con espacios/OTRA_CF_0001_V1.mp4"
  if ya_procesado "$ruta"; then
    echo "OK    estado: ruta con espacios marcada y detectada"
  else
    echo "FALLO estado: no detecta la ruta marcada (¿problema de espacios?)"; fallos=$((fallos + 1))
  fi
  if ya_procesado "/NO/ESTA/ESTA_OTRA_CF_0002_V1.mp4"; then
    echo "FALLO estado: falso positivo sobre ruta ajena"; fallos=$((fallos + 1))
  else
    echo "OK    estado: ruta ajena no da falso positivo"
  fi
  rm -f "$TMPST"
  if (( fallos )); then
    echo "== selftest FALLO: $fallos caso(s) =="
    return 1
  fi
  echo "== selftest TODO OK =="
}

# --- main (no se ejecuta en --selftest: ese modo corre sin dependencias) ---
if [[ "${1:-}" == "--selftest" ]]; then
  selftest
  exit $?
fi

mkdir -p "$(dirname "$CF_STATE")" "$(dirname "$CF_LOG")"

if [[ -z "${CF_API_KEY:-}" ]]; then
  log "[FALTA] CF_API_KEY sin definir (header X-API-KEY del portal — sin default a propósito)."
  log "[FALTA] Pista operador: casa:/srv/daybyday/secrets/contentflow-n8n-key (quitar el \\n final)."
  exit 1
fi

for dep in inotifywait curl flock; do
  if ! command -v "$dep" >/dev/null 2>&1; then
    log "[FALTA] dependencia '$dep' no disponible — el watcher corre en Linux (gen10-1), no en macOS"
    exit 1
  fi
done

if [[ ! -d "$CF_ROOT" ]]; then
  log "[FALTA] CF_ROOT no existe (¿está montado el NAS?): $CF_ROOT"
  exit 1
fi

# patrón Ferra: flock exclusivo, una sola instancia
exec 9>"$CF_LOCK"
if ! flock -n 9; then
  log "[SKIP] otra instancia corre ya (flock $CF_LOCK) — salgo"
  exit 0
fi

log "[ARRANQUE] raíz=$CF_ROOT portal=$CF_PORTAL estado=$CF_STATE"
log "[WATCH] inotifywait -m -r -e close_write,moved_to --include '*/3.*_APPROVED/*.mp4' — esperando drags de aprobación…"

inotifywait -m -r -q -e close_write,moved_to \
  --include '*/3.*_APPROVED/*.mp4' \
  --format '%w%f' \
  "$CF_ROOT" | while IFS= read -r ruta; do
    [[ -f "$ruta" ]] || continue
    if ! parse_nombre "$ruta"; then
      log "[SKIP] nombre fuera de convención (SLUG_CF_NNNN_Vn.mp4): ${ruta##*/}"
      continue
    fi
    if ya_procesado "$ruta"; then
      log "[DUP] ya procesada antes (estado) — ignoro: ${ruta##*/}"
      continue
    fi
    post_aprobado "$PARSE_SLUG" "$PARSE_CF" "$PARSE_VER" "$ruta"
  done
