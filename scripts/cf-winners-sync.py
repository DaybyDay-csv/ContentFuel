#!/usr/bin/env python3
"""cf-winners-sync.py — pull diario de oportunidades ganadas de HighLevel → portal (Pieza 3, atribución).

Convierte ops WON de HighLevel (LeadConnector) en filas de winners del portal:
agrega por video_ref (conversiones = nº ops won, revenue = suma monetaryValue)
y POSTea TOTALES a POST /api/hooks/winners-sync (X-API-KEY = env CF_API_KEY).

El hook REEMPLAZA los totales por (client_id, video_ref) — por eso este script:
· Agrega SIEMPRE la paginación completa antes de un único POST (nunca parcial:
  un parcial reescribiría los totales con un subconjunto).
· Es IDEMPOTENTE: repetir la misma pasada produce el mismo resultado. Sin fichero
  de estado (a diferencia de cf-sync-drops, aquí el hook ya deduplica por diseño).

SUPUESTO HL — POR DEFINIR (sin acceso real se documenta y se valida en activación):
  GET {HL_BASE_URL}/opportunities/?location_id={HL_LOCATION_ID}&status=won&limit=100&offset=N
      headers: Authorization: Bearer <HL_API_KEY> · Version: <HL_API_VERSION, defecto 2021-07-28>
      → {"opportunities": [{"id","name","status","monetaryValue","contactId",...}], ...}
      paginación limit/offset hasta recibir un lote menor que `limit`.
  GET {HL_BASE_URL}/contacts/{contactId}
      → {"contact": {"customFields": [{"id","key","field_value"}, ...]}}
      utm_content = primer customField cuyo `key` contenga 'utm_content' (case-insensitive).
  video_ref = valor de utm_content tal cual (el worker normaliza CF-XXXX/CF_NNNN).
  Si el shape real desviáis de esto, el script falla arriba con [ERROR]/[SKIP] explícito
  y NO postea nada — no se inventa nada. Validar con las credenciales de Rodri.

Modo --dry-run POR DEFECTO: fixture demo integrado, muestra el payload que POSTearía
y valida el shape contra el contrato del hook SIN llamar a nada (ni portal ni HL).
--apply es el modo real (exige todas las env). Sin cron: PREPARADO — se activa con
las credenciales de Rodri (patrón fase F/G).

Env: HL_BASE_URL (defecto https://services.leadconnectorhq.com), HL_API_KEY,
HL_LOCATION_ID, HL_API_VERSION (defecto 2021-07-28), CF_BASE_URL (defecto
https://contentflow.daybydayconsulting.com), CF_API_KEY.
"""

import argparse
import fcntl
import json
import os
import sys
import urllib.error
import urllib.request

LOCK_FILE = "/tmp/cf-winners-sync.lock"
DEFAULT_HL_BASE = "https://services.leadconnectorhq.com"
DEFAULT_CF_BASE = "https://contentflow.daybydayconsulting.com"
PAGINA = 100  # ops por página (máx. razonable del supuesto HL)

# fixture demo — shape EXACTO que se supone a HL; dry-run agrega y muestra el POST
FIXTURE = {
    "opportunities": [
        {"id": "opp_demo_1", "name": "Consulta agenda Laura", "status": "won",
         "monetaryValue": "1500", "contactId": "ct_demo_1"},
        {"id": "opp_demo_2", "name": "Consulta plan full Laura", "status": "won",
         "monetaryValue": 3600, "contactId": "ct_demo_2"},
        {"id": "opp_demo_3", "name": "Otra venta mismo vídeo", "status": "won",
         "monetaryValue": "0", "contactId": "ct_demo_3"},
        {"id": "opp_demo_4", "name": "Won SIN utm_content", "status": "won",
         "monetaryValue": "900", "contactId": "ct_demo_4"},
        {"id": "opp_demo_5", "name": "Esta es open — no entra", "status": "open",
         "monetaryValue": "99999", "contactId": "ct_demo_5"},
        {"id": "opp_demo_6", "name": "Segunda venta del mismo vídeo", "status": "won",
         "monetaryValue": "500", "contactId": "ct_demo_6"},
    ],
    "contacts": {
        "ct_demo_1": {"customFields": [{"id": "cf1", "key": "contact.utm_content", "field_value": "CF_0007"}]},
        "ct_demo_2": {"customFields": [{"id": "cf2", "key": "contact.utm_content", "field_value": "CF-0025"},
                                       {"id": "cfx", "key": "contact.otro", "field_value": "x"}]},
        "ct_demo_3": {"customFields": []},
        "ct_demo_4": {"customFields": [{"id": "cf3", "key": "contact.email", "field_value": "x@y.z"}]},
        "ct_demo_6": {"customFields": [{"id": "cf4", "key": "contact.utm_content", "field_value": "CF_0007"}]},
    },
}


def log(msg: str) -> None:
    print(msg, flush=True)


def http_json(url: str, method: str = "GET", api_key: str | None = None,
              bearer: str | None = None, version: str | None = None,
              body: dict | None = None, timeout: int = 30):
    """(status, dict|None). Nunca lanza por status >= 400."""
    req = urllib.request.Request(url, method=method)
    if api_key:
        req.add_header("X-API-KEY", api_key)
    if bearer:
        req.add_header("Authorization", f"Bearer {bearer}")
    if version:
        req.add_header("Version", version)
    req.add_header("Accept", "application/json")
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


def utm_de_contacto(contact: dict | None) -> str | None:
    """utm_content del contacto (supuesto: primer customField cuyo key contiene 'utm_content')."""
    if not contact:
        return None
    for f in contact.get("customFields") or []:
        key = str(f.get("key", ""))
        if "utm_content" in key.lower():
            val = f.get("field_value")
            if val is not None and str(val).strip():
                return str(val).strip()
    return None


def pull_hl(hl_base: str, hl_key: str, location: str, api_version: str) -> tuple[list[dict], dict]:
    """Toda la paginación de ops won + contacto de cada una. (ops, contacts_por_id)."""
    ops: list[dict] = []
    offset = 0
    while True:
        url = (f"{hl_base}/opportunities/?location_id={location}"
               f"&status=won&limit={PAGINA}&offset={offset}")
        st, data = http_json(url, bearer=hl_key, version=api_version)
        if st != 200 or not isinstance(data, dict):
            raise RuntimeError(f"opportunities respondió {st} — revisa HL_API_KEY/HL_LOCATION_ID/HL_BASE_URL")
        lote = data.get("opportunities")
        if not isinstance(lote, list):
            raise RuntimeError("shape HL inesperado: falta 'opportunities' (lista) — revisa el supuesto del docstring")
        ops.extend(lote)
        if len(lote) < PAGINA:
            break
        offset += PAGINA
    contacts: dict[str, dict] = {}
    for o in ops:
        cid = o.get("contactId")
        if not cid or cid in contacts:
            continue
        st, c = http_json(f"{hl_base}/contacts/{cid}", bearer=hl_key, version=api_version)
        if st == 200 and isinstance(c, dict):
            contacts[cid] = c.get("contact") or {}
        else:
            log(f"[SKIP] contacto {cid} de la opp {o.get('id')} no legible ({st}) — sin utm_content no agrega")
    return ops, contacts


def agregar(ops: list[dict], contacts: dict[str, dict]) -> tuple[list[dict], list[dict]]:
    """(rows válidas ordenadas, descartadas con motivo). filas: {video_ref, conversions, revenue}."""
    agg: dict[str, dict] = {}
    descartadas: list[dict] = []
    for o in ops:
        oid = o.get("id", "?")
        if str(o.get("status", "")).lower() != "won":
            continue  # el filtro ya es status=won; defensa en profundidad
        vref = utm_de_contacto(contacts.get(str(o.get("contactId", ""))))
        if not vref:
            descartadas.append({"opp": oid, "motivo": "contacto sin utm_content"})
            continue
        try:
            revenue = float(o.get("monetaryValue") or 0)
        except (TypeError, ValueError):
            descartadas.append({"opp": oid, "motivo": f"monetaryValue no numérico: {o.get('monetaryValue')!r}"})
            continue
        a = agg.setdefault(vref, {"video_ref": vref, "conversions": 0, "revenue": 0.0})
        a["conversions"] += 1
        a["revenue"] += revenue
    rows = sorted(agg.values(), key=lambda r: r["video_ref"])
    for r in rows:
        r["revenue"] = round(r["revenue"], 2)
    return rows, descartadas


def valida_shape(rows: list[dict]) -> list[str]:
    """Contrato del hook winners-sync: rows[{video_ref str 1..40, conversions int>=0, revenue num}]."""
    fallos = []
    for r in rows:
        vr, cv, rv = r.get("video_ref"), r.get("conversions"), r.get("revenue")
        if not isinstance(vr, str) or not (0 < len(vr) <= 40):
            fallos.append(f"video_ref inválido: {vr!r}")
        if not isinstance(cv, int) or cv < 0:
            fallos.append(f"conversions inválido: {cv!r}")
        if not isinstance(rv, (int, float)) or isinstance(rv, bool):
            fallos.append(f"revenue inválido: {rv!r}")
    return fallos


def main() -> int:
    ap = argparse.ArgumentParser(description="Sync HighLevel ops won → winners del portal (dry-run por defecto).")
    ap.add_argument("--apply", action="store_true", help="llama de verdad a HL y postea al portal (por defecto solo planifica)")
    ap.add_argument("--dry-run", action="store_true", help="explícito: fixture demo + plan, sin llamar a nada (es el comportamiento por defecto)")
    args = ap.parse_args()
    if args.apply and args.dry_run:
        log("[ERROR] --apply y --dry-run son excluyentes")
        return 1
    aplicar = bool(args.apply)

    # patrón Ferra: flock exclusivo — si otra pasada está en curso, no duplicar
    lock_fd = open(LOCK_FILE, "w")
    try:
        fcntl.flock(lock_fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except BlockingIOError:
        log("[SKIP] otra instancia de cf-winners-sync está corriendo (flock activo) — salgo")
        return 0

    cf_base = os.environ.get("CF_BASE_URL", DEFAULT_CF_BASE).rstrip("/")
    hl_base = os.environ.get("HL_BASE_URL", DEFAULT_HL_BASE).rstrip("/")
    hl_version = os.environ.get("HL_API_VERSION", "2021-07-28")
    cf_key = os.environ.get("CF_API_KEY") or None
    hl_key = os.environ.get("HL_API_KEY") or None
    hl_location = os.environ.get("HL_LOCATION_ID") or None

    if aplicar:
        faltan = [n for n, v in [("CF_API_KEY", cf_key), ("HL_API_KEY", hl_key), ("HL_LOCATION_ID", hl_location)] if not v]
        if faltan:
            log(f"[ERROR] faltan env para --apply: {', '.join(faltan)}")
            return 1
        try:
            ops, contacts = pull_hl(hl_base, hl_key, hl_location, hl_version)
        except RuntimeError as e:
            log(f"[ERROR] {e}")
            return 1
        log(f"[HL] {len(ops)} oportunidades won paginadas ({hl_base})")
    else:
        ops = FIXTURE["opportunities"]
        contacts = FIXTURE["contacts"]
        log(f"[FIXTURE] demo integrado: {len(ops)} oportunidades (sin llamar a HL ni al portal)")

    rows, descartadas = agregar(ops, contacts)
    for d in descartadas:
        log(f"[SKIP] opp {d['opp']}: {d['motivo']} (no agrega)")
    for r in rows:
        log(f"[ROW] {r['video_ref']}: conversions={r['conversions']} revenue={r['revenue']}")

    if not rows:
        log("[OK] nada que sincronizar (0 ops won con utm_content)")
        return 0

    fallos = valida_shape(rows)
    if fallos:
        log("[ERROR] shape inválido contra el contrato del hook — NO se postea:")
        for f in fallos:
            log(f"  - {f}")
        return 1
    body = {"rows": rows}
    log("[SHAPE] payload válido contra /api/hooks/winners-sync")
    log("[PAYLOAD] " + json.dumps(body, ensure_ascii=False))

    if not aplicar:
        log(f"[RESUMEN] filas={len(rows)} descartadas={len(descartadas)} modo=DRY-RUN (usa --apply con las env de HL para postear)")
        return 0

    st, resp = http_json(f"{cf_base}/api/hooks/winners-sync", method="POST", api_key=cf_key, body=body)
    if st != 200 or not resp:
        log(f"[ERROR] winners-sync respondió {st} — revisa CF_API_KEY/CF_BASE_URL")
        return 1
    aplicadas = resp.get("aplicadas", 0)
    ignoradas = resp.get("ignoradas") or []
    log(f"[PORTAL] aplicadas={aplicadas} ignoradas={len(ignoradas)}")
    for i in ignoradas:
        log(f"[WARN] ignorada por el portal: {i}")
    log(f"[RESUMEN] filas={len(rows)} aplicadas={aplicadas} modo=APPLY (idempotente: re-ejecutar reemplaza los mismos totales)")
    return 0 if aplicadas == len(rows) else 1


if __name__ == "__main__":
    sys.exit(main())
