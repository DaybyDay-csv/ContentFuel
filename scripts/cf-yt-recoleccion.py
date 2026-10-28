#!/usr/bin/env python3
"""cf-yt-recoleccion.py — consumidor de la cola de recolección YouTube del portal content-fuel.

Rellena el hueco del «lanzador JEV» para la rama yt (yt_recoleccion → yt_redaccion): polla
GET /api/hooks/recoleccion-queue (X-API-KEY), toma las filas con plataforma='youtube', scrapea
el canal con yt-dlp (SIN login; solo lectura) y entrega el material por
POST /api/hooks/recoleccion-material {client_id, handle, material} — la fila queda 'hecha'
en D1 y el runner (cf-pipeline.py, cron */5) la consume como <MATERIAL> del playbook YT.

El material sigue el contrato del PROMPT-AGENTE-INVESTIGADOR-YT: filas [Y#] del universo de
longs (fecha, duracion, vistas, edad_semanas, vistas_semana, likes, comentarios | "título"
@canal) + para los TOP (fórmula p90 canal / mediana universo, la misma del prompt F1):
descripción+capítulos, comentarios verbatim y auto-subs cuando YouTube los tiene (sin ASR —
eso es territorio de cf-media.py). Sin scraping, lo que falte va a [HUECOS], jamás inventado.

Operativa:
- DRY-RUN por defecto: scrapea y compone pero NO escribe en el portal (audit en local).
  --apply es el modo real. Modo silencioso si la cola no trae filas YouTube.
- Resume-safe: caché por vídeo en yt_recoleccion/<handle>/cache/ — un re-run no refetch.
- Cortesía (corta-corrientes IP): secuencial, sleep entre peticiones, caps por tarea
  (universo 48 · tops 4 · comentarios 25/vídeo · subs 2 tops).
- Bot-check de YouTube → la tarea FALLA sin marcarse hecha (reintento del cron) y apunta
  backoff 6 h para no machacar. Cookies opcionales: /srv/daybyday/secrets/youtube-cookies.txt
  (receta de la memoria: exportar con "Get cookies.txt LOCALLY", re-exportar cada 4-8 semanas).
- Flock + log en yt_recoleccion.log. Cron sugerido: */30 (1 llamada a la cola si no hay nada).

Cron (root): */30 * * * * /srv/daybyday/know-how/contentflow/venv-yt/bin/python3 \
  /srv/daybyday/know-how/contentflow/cf-yt-recoleccion.py --apply >> \
  /srv/daybyday/know-how/contentflow/yt_recoleccion.log 2>&1

Env: CF_API_KEY (o --key-file; defecto /srv/daybyday/secrets/contentflow-n8n-key),
CF_BASE_URL (defecto https://content-fuel.com).
"""

import argparse
import fcntl
import json
import os
import re
import subprocess
import sys
import time
import urllib.error
import urllib.request
from datetime import datetime, timezone

DIR = os.path.dirname(os.path.abspath(__file__))
LOCK = "/tmp/cf-yt-recoleccion.lock"
LOG = os.path.join(DIR, "yt_recoleccion.log")
AUDIT = os.path.join(DIR, "yt_recoleccion")
KEY_FILE = "/srv/daybyday/secrets/contentflow-n8n-key"
COOKIES = "/srv/daybyday/secrets/youtube-cookies.txt"

BASE_URL = os.environ.get("CF_BASE_URL", "https://content-fuel.com")

# Caps de cortesía (una IP residential sin cookies: poco y despacio)
CAP_UNIVERSO = 48      # vídeos con detalle del universo
CAP_TOPS = 4           # tops con descripción + comentarios
CAP_COMMENTS = 25      # comentarios por top
CAP_SUBS = 2           # tops con auto-subs (2 peticiones extra cada uno)
MIN_DUR = 180          # universo = long-form: ≥3 min (regla de oro 6 del prompt F1)
SLEEP_VID = 1.2
BACKOFF_FILE = os.path.join(AUDIT, "backoff.json")
BACKOFF_S = 6 * 3600


def log(msg):
    # solo stdout: el cron/nohup redirige a yt_recoleccion.log (escribir aquí también duplicaba líneas)
    print(f"[{datetime.now().strftime('%m-%d %H:%M:%S')}] {msg}", flush=True)


def api_key():
    k = os.environ.get("CF_API_KEY")
    if k:
        return k.strip()
    try:
        return open(KEY_FILE).read().strip()
    except OSError:
        return ""


def http(url, key, payload=None):
    req = urllib.request.Request(url, method="POST" if payload is not None else "GET")
    # UA propia: la de urllib por defecto come un 403 (CF error 1010) — mismo fix que cf-pipeline.py
    req.add_header("User-Agent", "contentflow-pipeline/1.0 (+https://content-fuel.com)")
    req.add_header("x-api-key", key)
    data = None
    if payload is not None:
        data = json.dumps(payload).encode()
        req.add_header("Content-Type", "application/json")
    with urllib.request.urlopen(req, data=data, timeout=30) as r:
        return json.loads(r.read().decode())


# ── yt-dlp ────────────────────────────────────────────────────────────────────

def ytdlp(args, timeout=120):
    # -4 obligatorio: el Gen10 resuelve AAAA pero no tiene ruta IPv6 (cuelga sin esto)
    cmd = [sys.executable, "-m", "yt_dlp", "-4"] + args
    if os.path.exists(COOKIES):
        cmd[4:4] = ["--cookies", COOKIES]
    try:
        p = subprocess.run(cmd, capture_output=True, text=True, timeout=timeout)
    except subprocess.TimeoutExpired:
        raise RuntimeError(f"timeout yt-dlp ({timeout}s)")
    if p.returncode != 0:
        raise RuntimeError(p.stderr.strip().splitlines()[-1] if p.stderr.strip() else f"exit {p.returncode}")
    return p.stdout


def es_bot_check(err):
    e = (err or "").lower()
    return "sign in to confirm" in e or "not a bot" in e or "cookies" in e and "use" in e and "browser" in e


def listar_canal(url):
    """Universo del canal: ids + títulos de la pestaña /videos (longs; fuera shorts y streams)."""
    u = url.rstrip("/") + "/videos"
    out = ytdlp(["--flat-playlist", "--dump-json", "--playlist-end", str(CAP_UNIVERSO * 2), u], timeout=240)
    vids = []
    for line in out.splitlines():
        line = line.strip()
        if not line.startswith("{"):
            continue
        e = json.loads(line)
        dur = e.get("duration")
        if dur is not None and dur < MIN_DUR:
            continue
        vids.append({"id": e.get("id"), "titulo": e.get("title") or "", "dur_flat": dur})
    return vids


def detalle(video_id, con_comentarios=False):
    """Ficha completa de un vídeo (1 petición; +comentarios si toca)."""
    args = ["--dump-json", "--skip-download", "--no-warnings", f"https://www.youtube.com/watch?v={video_id}"]
    if con_comentarios:
        args += ["--write-comments", "--extractor-args", f"youtube:max_comments={CAP_COMMENTS}"]
    d = json.loads(ytdlp(args, timeout=180).strip().splitlines()[-1])
    return d


def autosubs(video_id, cache_dir):
    """Auto-subs si YouTube los tiene (es/en). Devuelve texto plano o ''. 2 peticiones."""
    for lang in ("es", "en"):
        pref = os.path.join(cache_dir, video_id)
        try:
            ytdlp(["--write-auto-sub", "--sub-lang", lang, "--sub-format", "vtt",
                   "--skip-download", "-o", pref, f"https://www.youtube.com/watch?v={video_id}"], timeout=120)
        except RuntimeError:
            continue
        for suf in (f".{lang}.vtt", f".{lang}-orig.vtt"):
            p = pref + suf
            if os.path.exists(p):
                return vtt_text(open(p, encoding="utf-8", errors="ignore").read())
    return ""


def vtt_text(vtt):
    """VTT → texto: fuera cabeceras/tiempos/etiquetas, dedupe de líneas (auto-subs repiten)."""
    lines, last = [], None
    for raw in vtt.splitlines():
        l = raw.strip()
        if not l or l == "WEBVTT" or "-->" in l or re.match(r"^\d+$", l) or l.startswith(("Kind:", "Language:", "NOTE", "STYLE")):
            continue
        l = re.sub(r"<[^>]+>", "", l).strip()
        if not l or l == last:
            continue
        # auto-subs alternan dos líneas por cue: si la nueva empieza dentro de la anterior, córtala
        if last and (l in last or last.endswith(l[: max(8, len(l) // 2)])):
            continue
        lines.append(l)
        last = l
    return " ".join(lines)


# ── análisis del universo (fórmula del prompt F1) ────────────────────────────

def mmss(s):
    s = int(s or 0)
    return f"{s // 60}:{s % 60:02d}"


def analizar(universo, handle):
    """universo = [detalle yt-dlp] → (filas [Y#], tops_ids, metricas_txt)"""
    ahora = time.time()
    filas, meta = [], {}
    for d in universo:
        vid = d.get("id")
        if not vid:
            continue
        up = d.get("upload_date") or ""
        try:
            ts = datetime.strptime(up, "%Y%m%d").replace(tzinfo=timezone.utc).timestamp()
            fecha = f"{up[:4]}-{up[4:6]}-{up[6:]}"
            edad = max((ahora - ts) / 86400 / 7, 1.0)
        except ValueError:
            fecha, edad = "NO CONSTA", None
        vistas = d.get("view_count") or 0
        vs = round(vistas / edad) if edad else "NO CONSTA"
        meta[vid] = {"fecha": fecha, "duracion": mmss(d.get("duration")), "vistas": vistas,
                     "edad_semanas": round(edad, 1) if edad else "NO CONSTA", "vistas_semana": vs,
                     "likes": d.get("like_count") or 0, "comentarios": d.get("comment_count") or 0,
                     "titulo": d.get("title") or ""}
    orden = sorted(meta, key=lambda v: -(meta[v]["vistas_semana"] if isinstance(meta[v]["vistas_semana"], int) else 0))
    for i, vid in enumerate(orden, 1):
        m = meta[vid]
        filas.append(f'[Y{i}] fecha={m["fecha"]}, duracion={m["duracion"]}, vistas={m["vistas"]}, '
                     f'edad_semanas={m["edad_semanas"]}, vistas_semana≈{m["vistas_semana"]}, '
                     f'likes={m["likes"]}, comentarios={m["comentarios"]} | "{m["titulo"]}" {handle}')
        meta[vid]["ref"] = f"[Y{i}]"
    vs_list = sorted(m["vistas_semana"] for m in meta.values() if isinstance(m["vistas_semana"], int))
    if len(vs_list) >= 4:
        import statistics
        p90 = vs_list[max(0, int(round(0.9 * (len(vs_list) - 1))))]
        mediana = statistics.median(vs_list)
        nota = "" if len(vs_list) >= 8 else " (universo pequeño: percentil frágil, se marca)"
        umbral = max(p90, mediana)
        tops = [v for v in orden if isinstance(meta[v]["vistas_semana"], int) and meta[v]["vistas_semana"] >= umbral][:CAP_TOPS]
        metricas = (f"[MÉTRICAS] universo: {len(meta)} longs analizados (uploads recientes ≥3 min). "
                    f"Top = vistas/semana ≥ max(p90 del canal = {p90:,}, mediana = {mediana:,.0f}){nota}. "
                    f"Corte de orden por vistas/semana.")
    else:
        tops, umbral = orden[:CAP_TOPS], None
        metricas = f"[MÉTRICAS] universo: {len(meta)} longs — demasiado pequeño para percentiles; tops provisionales por vistas/semana."
    return filas, [meta[v]["ref"] for v in tops], metricas, {meta[v]["ref"]: v for v in orden}


def tareas_pendientes(key):
    d = http(f"{BASE_URL}/api/hooks/recoleccion-queue", key)
    return [t for t in d.get("tareas", []) if t.get("plataforma") == "youtube"]


def en_backoff(handle):
    try:
        b = json.load(open(BACKOFF_FILE))
        return time.time() - b.get(handle, 0) < BACKOFF_S
    except Exception:
        return False


def marcar_backoff(handle):
    try:
        b = json.load(open(BACKOFF_FILE)) if os.path.exists(BACKOFF_FILE) else {}
        b[handle] = time.time()
        json.dump(b, open(BACKOFF_FILE, "w"))
    except OSError:
        pass


def construir_material(tarea, limite):
    """Scrapea el canal y devuelve (material_txt, resumen_log). Nunca inventa: falta → [HUECOS]."""
    handle = tarea["handle"]
    url = tarea["url"]
    adir = os.path.join(AUDIT, handle.strip("@"))
    cdir = os.path.join(adir, "cache")
    os.makedirs(cdir, exist_ok=True)

    log(f"  [{handle}] universo del canal ({url})…")
    base = listar_canal(url)
    if limite:
        base = base[:limite]
    universo = []
    for v in base:
        cf = os.path.join(cdir, f"{v['id']}.json")
        if os.path.exists(cf):
            universo.append(json.load(open(cf)))
            continue
        time.sleep(SLEEP_VID)
        d = detalle(v["id"])
        json.dump(d, open(cf, "w"))
        universo.append(d)
        log(f"  [{handle}]   {v['id']} ok ({len(universo)}/{len(base)})")
    if not universo:
        return None, "canal sin longs ≥3 min (o vacío)"

    filas, tops, metricas, ref2vid = analizar(universo, handle)
    partes = [metricas, "posts:", "\n".join(filas), f"[TOPS] {' '.join(tops)} (por vistas/semana)"]

    huecos = []
    for i, ref in enumerate(tops):
        vid = ref2vid[ref]
        d = detalle(vid, con_comentarios=True)
        # la ficha con comentarios pisa comment_count con los fetched: cachea APARTE para no envenenar
        json.dump(d, open(os.path.join(cdir, f"{vid}.c.json"), "w"))
        desc = (d.get("description") or "").strip()
        caps = " | ".join(f"{c.get('start_time', 0):.0f}s {c.get('title', '')}" for c in (d.get("chapters") or [])[:12])
        bloque = [f"{ref} descripción ({len(desc)} chars): {desc[:600]!r}"]
        if caps:
            bloque.append(f"{ref} capítulos: {caps}")
        partes.append("\n".join(bloque))
        for c in sorted((d.get("comments") or []), key=lambda x: -(x.get("like_count") or 0))[:CAP_COMMENTS]:
            txt = (c.get("text") or "").replace("\n", " ")[:280]
            autor = str(c.get("author", "?")).lstrip("@")
            partes.append(f'{ref} comentario @{autor} ({c.get("like_count", 0)} likes): "{txt}"')
        time.sleep(SLEEP_VID)
        if i < CAP_SUBS:
            t = autosubs(vid, cdir)
            if t:
                partes.append(f"{ref} guion (auto-subs, sin revisar): {t[:4500]}")
            else:
                huecos.append(f"{ref} sin auto-subs (transcripción real → cf-media.py)")

    if huecos:
        partes.append("[HUECOS] " + "; ".join(huecos))
    material = "\n".join(partes)
    os.makedirs(adir, exist_ok=True)
    open(os.path.join(adir, f"material-{datetime.now().strftime('%Y%m%d-%H%M%S')}.txt"), "w").write(material)
    return material, f"universo={len(universo)} tops={len(tops)} chars={len(material)}"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--apply", action="store_true", help="escribe el material en el portal (defecto: dry-run)")
    ap.add_argument("--client", type=int, help="solo este client_id")
    ap.add_argument("--handle", help="solo este handle (@canal)")
    ap.add_argument("--url", help="scrape standalone de esta URL de canal (impide --apply; para probar)")
    ap.add_argument("--limit", type=int, help="cap de vídeos del universo (pruebas)")
    a = ap.parse_args()

    fcntl.flock(open(LOCK, "w"), fcntl.LOCK_EX | fcntl.LOCK_NB)

    if a.url:
        if a.apply:
            sys.exit("--url es modo prueba: no admite --apply")
        tarea = {"client_id": 0, "handle": "@" + re.sub(r"^@|https?://(www\.)?youtube\.com/@?", "", a.url),
                 "plataforma": "youtube", "url": a.url, "tipo": "referente"}
        tareas = [tarea]
    else:
        key = api_key()
        if not key:
            sys.exit(f"sin CF_API_KEY (env o {KEY_FILE})")
        tareas = tareas_pendientes(key)
        log(f"[COLA] {len(tareas)} tarea(s) YouTube pendientes")
        if a.client:
            tareas = [t for t in tareas if t["client_id"] == a.client]
        if a.handle:
            tareas = [t for t in tareas if t["handle"].lower() == a.handle.lower()]
        tareas = [t for t in tareas if not en_backoff(t["handle"])]

    for t in tareas:
        log(f"[TAREA] client={t['client_id']} {t['handle']} tipo={t['tipo']} ({t['url']})")
        try:
            material, resumen = construir_material(t, a.limit)
        except RuntimeError as e:
            if es_bot_check(str(e)):
                marcar_backoff(t["handle"])
                log(f"  BOT-CHECK de YouTube — backoff {BACKOFF_S // 3600} h (tarea sigue pendiente; "
                    f"solución: cookies.txt en {COOKIES})")
            else:
                log(f"  [ERROR] scrape: {e}")
            continue
        if not material:
            log(f"  [SKIP] {resumen}")
            continue
        log(f"  material compuesto: {resumen}")
        if a.apply:
            try:
                http(f"{BASE_URL}/api/hooks/recoleccion-material", api_key(),
                     {"client_id": t["client_id"], "handle": t["handle"], "material": material})
                log(f"  [OK] entregado al portal — fila hecha")
            except urllib.error.HTTPError as e:
                log(f"  [ERROR] POST portal {e.code}: {e.read().decode()[:200]}")
        else:
            log("  [DRY-RUN] NO posteado (--apply para entregarlo)")

    if not tareas:
        log("[OK] nada que hacer")


if __name__ == "__main__":
    main()
