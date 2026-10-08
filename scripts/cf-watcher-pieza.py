#!/usr/bin/env python3
"""cf-watcher-pieza.py — abre la task ClickUp de una pieza (Fase F, T6.7).

CUÁNDO: el watcher del NAS (paso de la pieza a 2-REVIEW o drag de Miguel)
llama a este script con la referencia de la pieza (SLUG_CF_NNNN, admite el
formato legacy SLUG_CF-NNNN y el CF_NNNN pelado).

QUÉ HACE:
· Trae los drops ampliados de GET /api/hooks/pending-drops (mismo consumidor
  que cf-sync-drops.py) y filtra las tomas de esa pieza.
· Construye el BRIEF de edición con: cliente, video_ref NNNN, title/stage de
  la pieza, tomas (nombre, MB, fecha) y el style_proposal del cliente — todo
  viene del drop ampliado (T6.7-backend, src/worker.js:629-641).
· Crea (o encuentra, idempotente) la task ClickUp llamada <SLUG_CF_NNNN> en la
  lista CLICKUP_LIST_ID (API v2, env CLICKUP_TOKEN) y la deja en el estado
  inicial de la lista = «to do» («pendiente de edición»). Si la API rechaza el
  status explícito "to do", reintenta sin status (el inicial de la lista ya es
  to do). Doble dedup: fichero de estado local (ref → task_id) + búsqueda por
  nombre en la lista antes de crear. flock exclusivo (patrón Ferra).

SIN CLICKUP_TOKEN: obligatoriamente --dry-run — imprime por pantalla el brief
de la task que CREARÍA, sin llamar a ClickUp. Modo --dry-run POR DEFECTO en
todos los casos: nada crea nada sin --apply.

Env: CF_API_KEY (portal), CF_BASE_URL, CLICKUP_TOKEN, CLICKUP_LIST_ID
(opcionales: sin los de ClickUp solo funciona el dry-run).
"""

import argparse
import fcntl
import json
import os
import re
import sys
import urllib.error
import urllib.request
from pathlib import Path

LOCK_FILE = "/tmp/cf-watcher-pieza.lock"
DEFAULT_BASE = "https://contentfuel.daybydayconsulting.com"
CLICKUP_API = "https://api.clickup.com/api/v2"
RE_REF = re.compile(r"^(?:[A-Za-z0-9]+_)?CF[_-](\d{4})$", re.IGNORECASE)

STAGE_LABELS = {"educar": "EDUCAR", "entretener": "ENTRETENER",
                "conectar": "CONECTAR", "convertir": "CONVERTIR"}
STATUS_LABELS = {"planned": "PLANIFICADO", "grabado": "GRABADO",
                 "editing": "EN EDICIÓN", "scheduled": "PROGRAMADO",
                 "published": "PUBLICADO"}


def log(msg: str) -> None:
    print(msg, flush=True)


def http_json(url: str, method: str = "GET", headers: dict | None = None,
              body: dict | None = None, timeout: int = 30):
    """Devuelve (status, dict|None). Nunca lanza por status >= 400."""
    req = urllib.request.Request(url, method=method)
    for k, v in (headers or {}).items():
        req.add_header(k, v)
    data = None
    if body is not None:
        data = json.dumps(body).encode("utf-8")
        req.add_header("Content-Type", "application/json")
    try:
        with urllib.request.urlopen(req, data=data, timeout=timeout) as r:
            raw = r.read().decode("utf-8", "replace")
            return r.status, (json.loads(raw) if raw else None)
    except urllib.error.HTTPError as e:
        try:
            return e.code, json.loads(e.read().decode("utf-8", "replace"))
        except Exception:
            return e.code, None
    except (urllib.error.URLError, TimeoutError, OSError) as e:
        log(f"[ERROR] red en {method} {url}: {e}")
        return None, None


def normaliza_ref(texto: str):
    """'LAURA_CF_0007', 'CF-0007', 'cf_0007' → ('LAURA', 'CF_0007') | (None,'CF_0007')."""
    t = texto.strip()
    m = RE_REF.match(t)
    if m:
        slug = t.split("_CF")[0].split("-CF")[0].upper() if re.search(r"_CF|-CF", t, re.IGNORECASE) else None
        return slug, "CF_" + m.group(1)
    return None, None


def construir_brief(drop: dict, tomas: list[dict], ref: str) -> str:
    """Brief de edición en texto (description de la task ClickUp)."""
    slug = (drop.get("slug") or "").upper()
    stage = STAGE_LABELS.get(drop.get("stage") or "", (drop.get("stage") or "—").upper())
    estado = STATUS_LABELS.get(drop.get("piece_status") or "", drop.get("piece_status") or "—")
    lineas = [
        f"BRIEF DE EDICIÓN — {slug}_{ref}",
        "",
        f"CLIENTE: {drop.get('client_name', '—')} (slug {slug})",
        f"PIEZA: «{drop.get('title', '—')}» · {drop.get('day', '—')} · formato {drop.get('format', '—')} · etapa {stage}",
        f"ESTADO EN EL PORTAL: {estado} · piece_id {drop.get('piece_id', '—')}",
        "",
        f"TOMAS ({len(tomas)}):",
    ]
    for t in tomas:
        mb = round((t.get("size") or 0) / 1048576, 1)
        lineas.append(f"  · {t.get('filename')} — {mb} MB — subida {str(t.get('uploaded_at', ''))[:16]}")
    lineas += [
        "",
        "ESTILO DEL CLIENTE (style_proposal):",
        str(drop.get("style_proposal") or "(sin propuesta de estilo registrada)"),
        "",
        "CONVENCIÓN NAS: raw en 1-RAW_CONTENT/CF_" + ref.split("_")[1] +
        "/" + slug + "_" + ref + "_Tn/ · aprobado → 2-REVIEW/" + slug + "_" + ref + "_Vn",
        "Al aprobar el cliente (drag a 3-CLIENTE_APPROVED) la cadena fuerza «en edición» "
        "vía POST /api/hooks/editing y la task pasa a in progress.",
    ]
    return "\n".join(lineas)


def main() -> int:
    ap = argparse.ArgumentParser(description="Crea/encuentra la task ClickUp de una pieza (dry-run por defecto).")
    ap.add_argument("ref", metavar="REF", help="referencia de pieza: SLUG_CF_NNNN (o CF_NNNN / legacy CF-NNNN)")
    ap.add_argument("--apply", action="store_true", help="crea la task de verdad (requiere CLICKUP_TOKEN y CLICKUP_LIST_ID)")
    ap.add_argument("--dry-run", action="store_true", help="explícito: solo muestra el brief (es el comportamiento por defecto)")
    ap.add_argument("--from-file", metavar="JSON", help="lee pending-drops de un fichero (test offline) en vez del portal")
    args = ap.parse_args()
    if args.apply and args.dry_run:
        log("[ERROR] --apply y --dry-run son excluyentes")
        return 1

    aplicar = bool(args.apply)
    base = os.environ.get("CF_BASE_URL", DEFAULT_BASE).rstrip("/")
    api_key = os.environ.get("CF_API_KEY") or None
    token = os.environ.get("CLICKUP_TOKEN") or None
    list_id = os.environ.get("CLICKUP_LIST_ID") or None

    slug_ref, ref = normaliza_ref(args.ref)
    if not ref:
        log(f"[ERROR] '{args.ref}' no casa con SLUG_CF_NNNN / CF_NNNN / CF-NNNN")
        return 1

    # patrón Ferra: flock exclusivo
    lock_fd = open(LOCK_FILE, "w")
    try:
        fcntl.flock(lock_fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except BlockingIOError:
        log("[SKIP] otra instancia de cf-watcher-pieza está corriendo (flock activo) — salgo")
        return 0

    # 1. drops ampliados del portal (o fixture)
    if args.from_file:
        drops = json.loads(Path(args.from_file).read_text(encoding="utf-8")).get("drops", [])
    else:
        if not api_key:
            log("[ERROR] falta CF_API_KEY y no hay --from-file")
            return 1
        st, data = http_json(f"{base}/api/hooks/pending-drops", headers={"X-API-KEY": api_key})
        if st != 200 or not data:
            log(f"[ERROR] pending-drops respondió {st}")
            return 1
        drops = data.get("drops", [])

    ref_flexible = ref.replace("_", "-")  # acepta tomas con formato legacy CF-NNNN
    tomas = [d for d in drops
             if ref in str(d.get("filename", "")) or ref_flexible in str(d.get("filename", ""))]
    if not tomas:
        log(f"[WARN] ninguna toma en pending-drops casa con {ref} — ¿está la pieza ya bajada/confirmada?")
        return 0
    drop = tomas[0]

    # 2. brief (siempre se muestra; es la materia prima de la task)
    brief = construir_brief(drop, tomas, ref)
    task_name = f"{slug_ref or (drop.get('slug') or '').upper()}_{ref}"

    if not aplicar:
        log(f"[DRY-RUN] task que CREARÍA en ClickUp (lista {list_id or 'CLICKUP_LIST_ID'}), estado «to do» (pendiente de edición):\n")
        print(f"NAME: {task_name}")
        print("DESCRIPTION:")
        print(brief)
        if not token:
            log("\n[SIN CLICKUP_TOKEN] no se llamará a ClickUp — este dry-run es el límite de lo posible ahora")
        return 0

    # 3. apply real
    if not (token and list_id):
        log("[ERROR] --apply necesita CLICKUP_TOKEN y CLICKUP_LIST_ID en el entorno")
        return 1
    headers = {"Authorization": token}

    # estado local dedup (ref → task_id)
    state_dir = Path(os.environ.get("CF_STATE_DIR", Path.home() / ".local/state/contentflow"))
    state_path = state_dir / "watcher-pieza-state.json"
    state = {}
    if state_path.exists():
        try:
            state = json.loads(state_path.read_text(encoding="utf-8"))
        except Exception:
            state = {}
    if ref in state:
        log(f"[SKIP] {ref} ya tiene task_id {state[ref]} (estado local) — nada que crear")
        return 0

    # doble comprobación contra ClickUp: ¿existe ya una task con ese nombre?
    st, data = http_json(f"{CLICKUP_API}/list/{list_id}/task",
                         headers=headers | {"Content-Type": "application/json"})
    if st == 200 and isinstance(data, dict):
        for t in data.get("tasks", []):
            if t.get("name") == task_name:
                log(f"[SKIP] la task «{task_name}» ya existe en ClickUp (id {t.get('id')}) — nada que crear")
                state[ref] = t["id"]
                state_path.parent.mkdir(parents=True, exist_ok=True)
                state_path.write_text(json.dumps(state, ensure_ascii=False, indent=1), encoding="utf-8")
                return 0
    else:
        log(f"[WARN] no pude listar tasks de la lista ({st}) — sigo con la dedup local")

    # crear en «to do» («pendiente de edición»)
    body = {"name": task_name, "description": brief, "markdown_description": brief,
            "status": "to do"}
    st, resp = http_json(f"{CLICKUP_API}/list/{list_id}/task", method="POST",
                         headers=headers, body=body)
    if st in (400, 422):
        # algunas listas no aceptan el status explícito → reintentar con el estado inicial
        st, resp = http_json(f"{CLICKUP_API}/list/{list_id}/task", method="POST",
                             headers=headers, body={k: v for k, v in body.items() if k != "status"})
    if st != 200 or not resp:
        log(f"[ERROR] ClickUp no creó la task ({st}): {json.dumps(resp, ensure_ascii=False)[:300] if resp else 'sin cuerpo'}")
        return 1
    task_id = resp.get("id", "?")
    state[ref] = task_id
    state_path.parent.mkdir(parents=True, exist_ok=True)
    state_path.write_text(json.dumps(state, ensure_ascii=False, indent=1), encoding="utf-8")
    log(f"[OK] task «{task_name}» creada (id {task_id}) en «to do» — pendiente de edición")
    return 0


if __name__ == "__main__":
    sys.exit(main())
