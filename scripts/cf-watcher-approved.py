#!/usr/bin/env python3
# Watcher APPROVED de ContentFlow — corre EN el Synology de Miguel (usuario miguel, sin sudo).
# Vigila recursivamente las carpetas 3.*_APPROVED de 03.CONTENTFLOW y, cuando aparece un
# MP4 estable, hace POST {WEBHOOK_URL} con X-API-KEY {WEBHOOK_TOKEN} y el parseo del naming:
#   CLIENTE_CF_NNNN_Vn.mp4  →  {client_slug, cf_id: CF_NNNN, version}
# Patrón Ferra (polling + estabilidad + outbox sqlite idempotente) adaptado:
#   - respuesta 404 del portal = pieza/cliente no encontrado → se marca inválido y NO se reintenta
#   - 401/5xx/timeout → outbox reintentando con backoff
# Env (.env): WATCH_DIR, WEBHOOK_URL, WEBHOOK_TOKEN, HEALTH_PORT, DB_PATH, SCAN_INTERVAL_SECONDS,
#             STABILITY_SECONDS, OUTBOX_MAX_ATTEMPTS
import hashlib
import json
import os
import re
import sqlite3
import threading
import time
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

WATCH_DIR = Path(os.getenv("WATCH_DIR", "/volume1/MB STUDIOS/1.AUDIOVISUAL CONTENT/03.CONTENTFLOW"))
DB_PATH = Path(os.getenv("DB_PATH", "/volume1/docker/CONTENTFLOW_WATCHER/watcher.sqlite3"))
SCAN_INTERVAL_SECONDS = max(1, int(os.getenv("SCAN_INTERVAL_SECONDS", "15")))
STABILITY_SECONDS = max(1, int(os.getenv("STABILITY_SECONDS", "90")))
WEBHOOK_URL = os.getenv("WEBHOOK_URL", "").strip()
WEBHOOK_TOKEN = os.getenv("WEBHOOK_TOKEN", "").strip()
WEBHOOK_TIMEOUT_SECONDS = int(os.getenv("WEBHOOK_TIMEOUT_SECONDS", "30"))
HEALTH_PORT = int(os.getenv("HEALTH_PORT", "8081"))
OUTBOX_MAX_ATTEMPTS = int(os.getenv("OUTBOX_MAX_ATTEMPTS", "8"))

APPROVED_DIR_RE = re.compile(r"(?:^|/)3\.[^/]*APPROVED(?:/|$)", re.IGNORECASE)
FILENAME_RE = re.compile(r"^(?P<client>.+?)_CF_(?P<num>\d{4})_V(?P<ver>\d+)\.mp4$", re.IGNORECASE)

STOP_EVENT = threading.Event()
HEALTH_LOCK = threading.Lock()
HEALTH = {"last_scan_at": None, "last_scan_error": None, "sent_ok": 0, "outbox_pending": 0, "invalid": 0}


def utc_now_iso():
    return datetime.now(timezone.utc).isoformat()


def log(msg):
    print(f"[{utc_now_iso()}] {msg}", flush=True)


def db():
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    con = sqlite3.connect(DB_PATH, timeout=30)
    con.execute(
        "CREATE TABLE IF NOT EXISTS processed ("
        " fingerprint TEXT PRIMARY KEY, path TEXT, posted_at TEXT, status TEXT, attempts INTEGER DEFAULT 0)"
    )
    con.execute(
        "CREATE TABLE IF NOT EXISTS outbox ("
        " id INTEGER PRIMARY KEY AUTOINCREMENT, fingerprint TEXT, payload TEXT,"
        " attempts INTEGER DEFAULT 0, next_try_at TEXT, last_status TEXT)"
    )
    return con


def fingerprint(path: Path):
    st = path.stat()
    seed = f"{path}|{st.st_size}|{int(st.st_mtime)}"
    return hashlib.sha256(seed.encode()).hexdigest()[:32]


def is_stable(path: Path):
    try:
        s1 = path.stat()
        time.sleep(2)
        s2 = path.stat()
        return s1.st_size == s2.st_size and s1.st_mtime == s2.st_mtime
    except OSError:
        return False


def candidates(con):
    """MP4 estables en carpetas 3.*_APPROVED aún no procesados."""
    out = []
    for path in WATCH_DIR.rglob("*.mp4"):
        rel = str(path.relative_to(WATCH_DIR)).replace(os.sep, "/")
        if not APPROVED_DIR_RE.search(rel):
            continue
        if not is_stable(path):
            continue
        fp = fingerprint(path)
        seen = con.execute("SELECT 1 FROM processed WHERE fingerprint = ?", (fp,)).fetchone()
        queued = con.execute("SELECT 1 FROM outbox WHERE fingerprint = ?", (fp,)).fetchone()
        if seen or queued:
            continue
        m = FILENAME_RE.match(path.name)
        if not m:
            continue  # archivos que no siguen el naming no se marcan ni se reintentan
        out.append((path, fp, m.group("client").strip(), f"CF_{m.group('num')}", int(m.group("ver"))))
    return out


def post_webhook(payload):
    # POST vía curl (subprocess): el fingerprint TLS de python urllib recibe 403 de
    # Cloudflare (Browser Integrity Check) en el Synology; curl pasa verificado.
    body = json.dumps(payload)
    cmd = [
        "curl", "-s", "-o", "/dev/stderr", "-w", "%{http_code}",
        "-X", "POST", WEBHOOK_URL,
        "-H", "Content-Type: application/json",
        "-H", f"x-api-key: {WEBHOOK_TOKEN}",
        "--max-time", str(WEBHOOK_TIMEOUT_SECONDS),
        "--data-binary", body,
    ]
    try:
        proc = subprocess.run(cmd, capture_output=True, text=True, timeout=WEBHOOK_TIMEOUT_SECONDS + 5)
        return int(proc.stdout or 0), proc.stderr[:500]
    except (subprocess.TimeoutExpired, OSError) as e:
        return 0, str(e)


def mark_processed(con, fp, path, status):
    con.execute(
        "INSERT OR REPLACE INTO processed (fingerprint, path, posted_at, status) VALUES (?,?,?,?)",
        (fp, str(path), utc_now_iso(), status),
    )


def drain_outbox(con):
    rows = con.execute(
        "SELECT id, fingerprint, payload, attempts, next_try_at FROM outbox ORDER BY id"
    ).fetchall()
    now = datetime.now(timezone.utc)
    for oid, fp, payload, attempts, next_try_at in rows:
        if next_try_at and next_try_at > now.isoformat():
            continue
        status, body = post_webhook(json.loads(payload))
        if status in (200, 201):
            con.execute("DELETE FROM outbox WHERE id = ?", (oid,))
            con.execute("UPDATE processed SET status = 'sent' WHERE fingerprint = ?", (fp,))
            log(f"outbox: entregado {fp}")
        elif status == 404:
            con.execute("DELETE FROM outbox WHERE id = ?", (oid,))
            con.execute("UPDATE processed SET status = 'invalid_404' WHERE fingerprint = ?", (fp,))
            with HEALTH_LOCK:
                HEALTH["invalid"] += 1
            log(f"outbox: 404 definitivo (pieza/cliente no encontrado) {fp} — no se reintenta")
        else:
            attempts += 1
            if attempts >= OUTBOX_MAX_ATTEMPTS:
                con.execute("DELETE FROM outbox WHERE id = ?", (oid,))
                con.execute("UPDATE processed SET status = 'abandoned' WHERE fingerprint = ?", (fp,))
                log(f"outbox: abandonado tras {attempts} intentos {fp}")
            else:
                delay = min(3600, 30 * (2 ** attempts))
                nxt = datetime.fromtimestamp(time.time() + delay, timezone.utc).isoformat()
                con.execute("UPDATE outbox SET attempts = ?, next_try_at = ?, last_status = ? WHERE id = ?",
                            (attempts, nxt, f"{status}:{body[:120]}", oid))
            log(f"outbox: reintento {attempts} (HTTP {status}) {fp}")


def scan_once(con):
    drain_outbox(con)
    for path, fp, client, cf_id, ver in candidates(con):
        payload = {"client_slug": client, "cf_id": cf_id, "version": ver, "file": str(path)}
        status, body = post_webhook(payload)
        if status in (200, 201):
            mark_processed(con, fp, path, "sent")
            with HEALTH_LOCK:
                HEALTH["sent_ok"] += 1
            log(f"enviado: {path.name} → {body[:120]}")
        elif status == 404:
            mark_processed(con, fp, path, "invalid_404")
            with HEALTH_LOCK:
                HEALTH["invalid"] += 1
            log(f"inválido (404 del portal, no se reintenta): {path.name}")
        else:
            con.execute(
                "INSERT INTO outbox (fingerprint, payload, attempts, next_try_at, last_status) VALUES (?,?,?,?,?)",
                (fp, json.dumps(payload), 0, "", f"{status}:{body[:120]}"),
            )
            log(f"a outbox (HTTP {status}): {path.name}")


def health_server():
    from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

    class H(BaseHTTPRequestHandler):
        def do_GET(self):
            with HEALTH_LOCK:
                snap = dict(HEALTH)
            snap["outbox_pending"] = sqlite3.connect(DB_PATH).execute("SELECT COUNT(*) FROM outbox").fetchone()[0]
            body = json.dumps(snap).encode()
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def log_message(self, *a):
            pass

    ThreadingHTTPServer(("0.0.0.0", HEALTH_PORT), H).serve_forever()


def main():
    if not WEBHOOK_URL or not WEBHOOK_TOKEN:
        raise SystemExit("WEBHOOK_URL y WEBHOOK_TOKEN obligatorios en .env")
    con = db()
    threading.Thread(target=health_server, daemon=True).start()
    log(f"watcher APPROVED arrancado: {WATCH_DIR} → {WEBHOOK_URL}")
    while not STOP_EVENT.is_set():
        try:
            scan_once(con)
            with HEALTH_LOCK:
                HEALTH["last_scan_at"] = utc_now_iso()
                HEALTH["last_scan_error"] = None
        except Exception as e:  # el loop nunca muere: el error queda en health
            with HEALTH_LOCK:
                HEALTH["last_scan_error"] = str(e)
            log(f"ERROR ciclo: {e}")
        STOP_EVENT.wait(SCAN_INTERVAL_SECONDS)


if __name__ == "__main__":
    main()
