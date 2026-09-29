#!/usr/bin/env python3
"""cf-sync-drops.py — baja las tomas pendientes del portal al NAS (Fase F, T6.6).

CONSUMIDOR de GET /api/hooks/pending-drops (X-API-KEY = env CF_API_KEY, igual
que N8N_KEY en el worker). Para cada toma escribe el árbol canónico del NAS:

  <CF_DROPS_DEST>/01.<SLUG>/1-RAW_CONTENT/CF_<NNNN>/<SLUG>_CF_<NNNN>_Tn/<archivo>

· Crea carpeta de cliente y de toma si no existen.
· NNNN sale del nombre de la toma (SLUG_CF_NNNN_Tn.ext; acepta el formato
  legacy SLUG_CF-NNNN_Tn). Keys R2 antiguos NO se migran: solo tomas nuevas.
· IDEMPOTENTE: fichero de estado JSON (dedup por asset id) + flock exclusivo
  (patrón Ferra: si otra instancia está corriendo, sale sin duplicar trabajo).
· Confirmación: tras escribir cada toma intenta POST /api/hooks/sync-drops-done
  SEGÚN CF_SYNC_DONE_HOOK (auto|on|off). IMPORTANTE: ese hook NO existe hoy en
  el worker (src/worker.js) — en auto se hace UN probe por ejecución; si
  responde 404 el hook no está expuesto → NO se inventa nada: las tomas quedan
  escritas con confirmada=false y se anota en el log. Cuando el worker exponga
  el hook, basta CF_SYNC_DONE_HOOK=on (o auto) sin tocar el script.

Modo --dry-run POR DEFECTO: no baja ni escribe nada, solo muestra el plan.
--apply es lo que escribe. Con --from-file fixture.json no se llama a prod
(ruta de test; download_url puede ser file:// local).

Env: CF_API_KEY (obligatorio salvo dry-run con --from-file), CF_BASE_URL
(defecto: https://contentflow.daybydayconsulting.com), CF_DROPS_DEST
(obligatorio; p. ej. /Volumes/MB STUDIOS/1.AUDIOVISUAL CONTENT/03.CONTENTFLOW).
"""

import argparse
import fcntl
import json
import os
import re
import shutil
import sys
import tempfile
import urllib.error
import urllib.request
from pathlib import Path

LOCK_FILE = "/tmp/cf-sync-drops.lock"
DEFAULT_BASE = "https://contentflow.daybydayconsulting.com"
# SLUG_CF_NNNN_Tn.ext — también SLUG_CF-NNNN_Tn.ext (tomas anteriores a fase F)
RE_TOMA = re.compile(r"^(?P<slug>[A-Za-z0-9]+)_CF[_-](?P<nnnn>\d{4})_T(?P<n>\d+)\.(?P<ext>[A-Za-z0-9]+)$")


def log(msg: str) -> None:
    print(msg, flush=True)


def http_json(url: str, method: str = "GET", api_key: str | None = None,
              body: dict | None = None, timeout: int = 30):
    """Devuelve (status, dict|None). Nunca lanza por status >= 400."""
    req = urllib.request.Request(url, method=method)
    if api_key:
        req.add_header("X-API-KEY", api_key)
    data = None
    if body is not None:
        data = json.dumps(body).encode("utf-8")
        req.add_header("Content-Type", "application/json")
    try:
        with urllib.request.urlopen(req, data=data, timeout=timeout) as r:
            raw = r.read().decode("utf-8", "replace")
            return r.status, (json.loads(raw) if raw else None)
    except urllib.error.HTTPError as e:
        raw = ""
        try:
            raw = e.read().decode("utf-8", "replace")
        except Exception:
            pass
        try:
            return e.code, json.loads(raw)
        except Exception:
            return e.code, None
    except (urllib.error.URLError, TimeoutError, OSError) as e:
        log(f"[ERROR] red en {method} {url}: {e}")
        return None, None


def ruta_de_toma(dest: Path, drop: dict):
    """(ruta_destino, nnnn) o (None, None) si el nombre no casa con la convención."""
    m = RE_TOMA.match(drop.get("filename", ""))
    if not m:
        return None, None
    slug = m.group("slug").upper()
    nnnn = m.group("nnnn")
    nombre_carpeta_toma = f"{slug}_CF_{nnnn}_T{m.group('n')}"
    ruta = dest / f"01.{slug}" / "1-RAW_CONTENT" / f"CF_{nnnn}" / nombre_carpeta_toma / drop["filename"]
    return ruta, nnnn


def bajar_fichero(url: str, destino: Path, api_key: str | None) -> bool:
    """Descarga a destino (tmp + rename atómico). Soporta file:// para tests."""
    destino.parent.mkdir(parents=True, exist_ok=True)
    if url.startswith("file://"):
        origen = Path(url[len("file://"):])
        shutil.copyfile(origen, destino)
        return True
    req = urllib.request.Request(url)
    if api_key:
        req.add_header("X-API-KEY", api_key)
    with urllib.request.urlopen(req, timeout=600) as r, \
            tempfile.NamedTemporaryFile(dir=destino.parent, delete=False) as tmp:
        shutil.copyfileobj(r, tmp)
        tmp_path = Path(tmp.name)
    tmp_path.replace(destino)
    return True


def main() -> int:
    ap = argparse.ArgumentParser(description="Baja tomas pendientes del portal al NAS (dry-run por defecto).")
    ap.add_argument("--apply", action="store_true", help="escribe de verdad (por defecto solo planifica)")
    ap.add_argument("--dry-run", action="store_true", help="explícito: solo planifica (es el comportamiento por defecto)")
    ap.add_argument("--from-file", metavar="JSON",
                    help="lee la respuesta de pending-drops de un fichero (test offline) en vez de llamar al portal")
    ap.add_argument("--limit", type=int, default=0, help="máx. tomas a procesar (0 = todas las nuevas)")
    args = ap.parse_args()
    if args.apply and args.dry_run:
        log("[ERROR] --apply y --dry-run son excluyentes")
        return 1

    aplicar = bool(args.apply)
    base = os.environ.get("CF_BASE_URL", DEFAULT_BASE).rstrip("/")
    api_key = os.environ.get("CF_API_KEY") or None
    modo_hook = os.environ.get("CF_SYNC_DONE_HOOK", "auto").strip().lower()
    if modo_hook not in ("auto", "on", "off"):
        log(f"[ERROR] CF_SYNC_DONE_HOOK='{modo_hook}' no válido (auto|on|off)")
        return 1

    dest_str = os.environ.get("CF_DROPS_DEST", "")
    if not dest_str:
        log("[ERROR] falta CF_DROPS_DEST (p. ej. '/Volumes/MB STUDIOS/1.AUDIOVISUAL CONTENT/03.CONTENTFLOW')")
        return 1
    dest = Path(dest_str)

    # patrón Ferra: flock exclusivo — si otra pasada está en curso, no duplicar
    lock_fd = open(LOCK_FILE, "w")
    try:
        fcntl.flock(lock_fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except BlockingIOError:
        log("[SKIP] otra instancia de cf-sync-drops está corriendo (flock activo) — salgo")
        return 0

    # 1. obtener drops
    if args.from_file:
        drops = json.loads(Path(args.from_file).read_text(encoding="utf-8")).get("drops", [])
        log(f"[FUENTE] fixture {args.from_file}: {len(drops)} drops (sin llamar al portal)")
    else:
        if not api_key:
            log("[ERROR] falta CF_API_KEY (header X-API-KEY) y no hay --from-file")
            return 1
        status, data = http_json(f"{base}/api/hooks/pending-drops", api_key=api_key)
        if status != 200 or not data:
            log(f"[ERROR] pending-drops respondió {status} — revisa CF_API_KEY/CF_BASE_URL")
            return 1
        drops = data.get("drops", [])
        log(f"[PORTAL] {len(drops)} drops pendientes")
    if not drops:
        log("[OK] nada pendiente")
        return 0

    # 2. estado dedup (viaja con el destino)
    state_path = dest / ".cf-sync-state.json"
    state = {}
    if state_path.exists():
        try:
            state = json.loads(state_path.read_text(encoding="utf-8"))
        except Exception:
            log(f"[WARN] estado ilegible ({state_path}) — empiezo estado nuevo")
            state = {}

    # 3. probe del hook de confirmación (solo si vamos a escribir)
    hook_disponible = None  # None = no lo sabemos aún
    if aplicar and modo_hook == "auto":
        st, _ = http_json(f"{base}/api/hooks/sync-drops-done", method="POST",
                          api_key=api_key, body={})
        hook_disponible = (st == 200)
        if not hook_disponible:
            log(f"[INFO] POST /api/hooks/sync-drops-done no disponible ({st}) — NO se inventa: "
                "las tomas quedan escritas sin confirmar y anotadas en el log")
    elif aplicar and modo_hook == "on":
        hook_disponible = True

    nuevas = saltadas = errores = descartados = 0
    for d in drops:
        aid = str(d.get("id", ""))
        if not aid or aid in state:
            saltadas += 1
            continue
        ruta, nnnn = ruta_de_toma(dest, d)
        if ruta is None:
            log(f"[WARN] drop {aid} '{d.get('filename')}' no casa con SLUG_CF_NNNN_Tn.ext — no se escribe")
            descartados += 1
            continue
        if not aplicar:
            log(f"[DRY-RUN] {aid} → {ruta}  ({d.get('client_name','')}, pieza {d.get('piece_id')}, CF_{nnnn})")
            nuevas += 1
            continue
        # url de descarga: el worker sirve el key en /media/<r2_key>
        url = d.get("download_url") or f"{base}/media/{d.get('r2_key', '')}"
        try:
            bajar_fichero(url, ruta, api_key)
        except Exception as e:
            log(f"[ERROR] no pude bajar {aid} ({d.get('filename')}): {e}")
            errores += 1
            continue
        nuevas += 1
        mb = round((d.get("size") or 0) / 1048576, 1)
        log(f"[OK] escrito {ruta}  ({mb} MB, cliente {d.get('client_name','?')}, CF_{nnnn})")
        entrada = {"escrito": ruta.as_posix(), "cuando": d.get("uploaded_at", ""),
                   "confirmada": False}
        if hook_disponible:
            st, resp = http_json(f"{base}/api/hooks/sync-drops-done", method="POST",
                                 api_key=api_key, body={"asset_id": aid})
            if st == 200:
                entrada["confirmada"] = True
                log(f"[OK] confirmada en el portal (asset {aid})")
            else:
                log(f"[WARN] confirmación de {aid} falló ({st}) — queda pendiente de confirmar")
        else:
            log(f"[INFO] drop {aid} sin confirmar: el hook sync-drops-done no está expuesto "
                "en el worker; el drop queda en pending-drops hasta que exista")
        state[aid] = entrada
        if args.limit and nuevas >= args.limit:
            log(f"[INFO] --limit {args.limit} alcanzado")
            break

    if aplicar and state:
        state_path.parent.mkdir(parents=True, exist_ok=True)
        state_path.write_text(json.dumps(state, ensure_ascii=False, indent=1), encoding="utf-8")
    log(f"[RESUMEN] nuevas={nuevas} ya-tratadas={saltadas} descartadas-sin-convencion={descartados} "
        f"errores={errores} modo={'APPLY' if aplicar else 'DRY-RUN'}"
        + ("" if aplicar else " (usa --apply para escribir)"))
    return 1 if errores else 0


if __name__ == "__main__":
    sys.exit(main())
