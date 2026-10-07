#!/usr/bin/env python3
"""cf-media.py — Cadena de MEDIOS del pipeline: descarga → transcripción → frames → visión → material.

LA pieza que convierte el análisis en datos reales del producto: baja el vídeo (IG/YT), lo
transcribe de verdad (ASR local), extrae frames, los analiza con un modelo de visión y compone
el bloque de material que consume el runner por el hook /api/hooks/recoleccion-material.

Se ejecuta con el wrapper (entorno uv con deps):  bash cf-media.sh [args]
Patrón de casa: dry-run POR DEFECTO (no descarga nada), --apply ejecuta. Idempotente por vídeo.

Uso típico:
  bash cf-media.sh --client-id 8 --handle @cartri.internacional --tipo cliente \
      --url https://www.instagram.com/cartri.internacional/reel/C7e3H1itNWq/ --apply

Flags:
  --url URL            (repetible) URL de reel/vídeo (IG o YouTube)
  --urls-file F        fichero con una URL por línea
  --client-id N        cliente del portal (requerido junto a --handle para postear)
  --handle @x          cuenta de la fila de recolección (para el POST)
  --tipo               referente (def) | cliente  → prefijo [O#] / [C#]
  --views N[,N,…]      views por URL en el mismo orden (opcional; para el bloque)
  --out DIR            carpeta de trabajo (def: ./.media-work)
  --apply              ejecuta de verdad (def: dry-run)
  --force              reprocesa aunque exista material.txt
  --no-vision          salta el análisis visual (aunque haya key)
  --whisper-model M    def: small (env CF_WHISPER_MODEL)
  --cookies-from-browser B  chrome|safari|firefox|edge (def: env CF_MEDIA_BROWSER o chrome)
  --cookies FILE       cookies.txt alternativo

Env: CF_API_KEY (para postear), CF_BASE_URL, VISION_API_KEY (Gemini), VISION_MODEL
     (def gemini-2.0-flash), VISION_MAX_IMGS (def 4).

Salida local (auditoría): <out>/<shortcode>/  con video.mp4, audio.wav, sheet.jpg, key_*.jpg,
transcript.txt, visual.json y material.txt (el bloque exacto que se postea).
"""

import argparse
import json
import os
import shutil
import subprocess
import sys
import urllib.request
from pathlib import Path

BASE_DEFECTO = "https://contentflow.daybydayconsulting.com"
VISION_BASE = "https://generativelanguage.googleapis.com/v1beta/models"
UA_PIPELINE = "contentflow-pipeline/1.0"

PROMPT_VISION = (
    "Eres analista de vídeo short-form para una productora de contenido. Recibes el CONTACT SHEET "
    "con ~25 fotogramas uniformes del vídeo completo en orden (izquierda->derecha, arriba->abajo) "
    "y 2-3 FOTOGRAMAS CLAVE del arranque (0s, 1s, 3s, en ese orden si van etiquetados). "
    "Desglosa SOLO lo que se ve, en JSON estricto sin markdown ni comentarios con estas claves: "
    '{"intro": "qué se ve en los primeros segundos (plano, personas, texto en pantalla, escenario)", '
    '"edicion": {"ritmo_cortes": "rápido/medio/lento y nº aproximado de cambios de plano visibles en el sheet", '
    '"texto_pantalla": "qué textos aparecen y en qué momento", "broll": "recursos visuales que no son cara a cámara", '
    '"subtitulos": "sí/no y estilo", "transiciones": "si se distinguen"}, '
    '"planos": "tipos de plano dominantes y cambios", '
    '"otros": "cualquier elemento relevante: cara a cámara, cancha, producto, logos, cierre visual"}. '
    'Si un apartado no es visible, escribe "NO VISIBLE". No inventes.'
)


def log(msg):
    print(msg, flush=True)


def run(cmd, **kw):
    return subprocess.run(cmd, capture_output=True, text=True, **kw)


def which(nombre):
    return shutil.which(nombre)


def shortcode(url):
    partes = [p for p in url.rstrip("/").split("/") if p]
    return partes[-1] if partes else "video"


def descarga(url, destino: Path, cookies_browser=None, cookies_file=None):
    """yt-dlp → destino/video.mp4. Devuelve (ok, mensaje)."""
    # bestvideo+bestaudio fuerza el merge con audio (algunos reels llegan en vp9 sin pista de audio
    # si se pide "mp4/best" directo); --merge-output-format deja un mp4 reproducible para ffmpeg.
    cmd = ["yt-dlp", "--no-playlist", "-f", "bestvideo*+bestaudio/best",
           "--merge-output-format", "mp4", "-o", str(destino / "video.%(ext)s"), url]
    if cookies_file:
        cmd += ["--cookies", cookies_file]
    elif cookies_browser:
        cmd += ["--cookies-from-browser", cookies_browser]
    r = run(cmd)
    if r.returncode != 0:
        return False, (r.stderr or r.stdout or "yt-dlp falló").strip().splitlines()[-1][:300]
    # el fichero puede llamarse video.mp4/webm/mkv…
    vids = list(destino.glob("video.*"))
    if not vids:
        return False, "yt-dlp no dejó fichero de vídeo"
    if vids[0].name != "video.mp4":
        vids[0].rename(destino / ("video" + vids[0].suffix))
    return True, "ok"


def duracion(video: Path):
    r = run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(video)])
    try:
        return float(r.stdout.strip())
    except ValueError:
        return 0.0


def extrae_audio(video: Path, wav: Path):
    return run(["ffmpeg", "-v", "error", "-y", "-i", str(video), "-vn", "-ac", "1", "-ar", "16000",
                "-c:a", "pcm_s16le", str(wav)]).returncode == 0


def extrae_frames(video: Path, destino: Path, dur: float):
    """Contact sheet uniforme (~25 frames) + frames clave del arranque (0/1/3s)."""
    frames = []
    fps = max(25.0 / dur, 1.0 / 60) if dur > 0 else 0.5
    sheet = destino / "sheet.jpg"
    r = run(["ffmpeg", "-v", "error", "-y", "-i", str(video),
             "-vf", f"fps={fps:.4f},scale=320:-1,tile=5x5", "-frames:v", "1", str(sheet)])
    if r.returncode == 0 and sheet.exists():
        frames.append(sheet)
    for t in (0, 1, 3):
        if dur > 0 and t >= dur:
            continue
        f = destino / f"key_{t}.jpg"
        run(["ffmpeg", "-v", "error", "-y", "-ss", str(t), "-i", str(video), "-frames:v", "1", str(f)])
        if f.exists():
            frames.append(f)
    return frames


def transcribe(wav: Path, modelo: str):
    """ASR local con faster-whisper. Devuelve (ok, segmentos[(seg, texto)], idioma) o error."""
    try:
        import wave
        import numpy as np
        from faster_whisper import WhisperModel
    except ImportError as e:
        return False, f"faltan deps ASR ({e}) — usa el wrapper cf-media.sh", None
    try:
        w = wave.open(str(wav), "rb")
        pcm = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768.0
        m = WhisperModel(modelo, device="cpu", compute_type="int8")
        segs, info = m.transcribe(pcm, beam_size=5, vad_filter=True, condition_on_previous_text=False)
        out = []
        for s in segs:
            t = s.text.strip()
            if t:
                out.append((int(s.start), t))
        return True, out, getattr(info, "language", "?")
    except Exception as e:  # ASR best-effort: un fallo no invalida el resto del material
        return False, f"ASR falló: {e}", None


def guion_con_timestamps(segs):
    lineas = []
    for seg, txt in segs:
        mm, ss = divmod(seg, 60)
        lineas.append(f"[{mm:02d}:{ss:02d}] {txt}")
    return " ".join(lineas)


def analiza_frames(frames, api_key, modelo):
    """Gemini: describe edición/visual a partir del sheet + frames clave. Devuelve (ok, dict|error)."""
    import base64
    if not api_key:
        return False, "sin VISION_API_KEY"
    if not frames:
        return False, "sin frames"
    parts = [{"text": PROMPT_VISION}]
    for f in frames:
        b64 = base64.b64encode(f.read_bytes()).decode()
        parts.append({"inline_data": {"mime_type": "image/jpeg", "data": b64}})
    cuerpo = {"contents": [{"parts": parts}], "generationConfig": {"temperature": 0.2}}
    url = f"{VISION_BASE}/{modelo}:generateContent?key={api_key}"
    req = urllib.request.Request(url, data=json.dumps(cuerpo).encode(),
                                 headers={"content-type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=120) as r:
            data = json.loads(r.read())
        texto = data["candidates"][0]["content"]["parts"][0]["text"].strip()
        ini, fin = texto.find("{"), texto.rfind("}")
        if ini >= 0 and fin > ini:
            return True, json.loads(texto[ini:fin + 1])
        return False, f"respuesta no-JSON: {texto[:200]}"
    except Exception as e:
        return False, f"visión falló: {e}"


def post_material(base, api_key, client_id, handle, material):
    req = urllib.request.Request(
        f"{base}/api/hooks/recoleccion-material",
        data=json.dumps({"client_id": client_id, "handle": handle, "material": material}).encode(),
        headers={"x-api-key": api_key, "content-type": "application/json", "user-agent": UA_PIPELINE})
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            return True, json.loads(r.read())
    except Exception as e:
        return False, str(e)


def main():
    ap = argparse.ArgumentParser(description="Cadena de medios content.fuel (dry-run por defecto)")
    ap.add_argument("--url", action="append", default=[])
    ap.add_argument("--urls-file")
    ap.add_argument("--client-id", type=int)
    ap.add_argument("--handle")
    ap.add_argument("--tipo", choices=["referente", "cliente"], default="referente")
    ap.add_argument("--views")
    ap.add_argument("--out", default=".media-work")
    ap.add_argument("--apply", action="store_true")
    ap.add_argument("--force", action="store_true")
    ap.add_argument("--no-vision", action="store_true")
    ap.add_argument("--whisper-model", default=os.environ.get("CF_WHISPER_MODEL", "small"))
    ap.add_argument("--cookies-from-browser", default=os.environ.get("CF_MEDIA_BROWSER", "chrome"))
    ap.add_argument("--cookies")
    args = ap.parse_args()

    urls = list(args.url)
    if args.urls_file:
        urls += [l.strip() for l in Path(args.urls_file).read_text().splitlines() if l.strip() and not l.startswith("#")]
    if not urls:
        log("[ERROR] sin URLs (--url / --urls-file)")
        return 1

    cf_key = os.environ.get("CF_API_KEY")
    base = os.environ.get("CF_BASE_URL", BASE_DEFECTO).rstrip("/")
    vision_key = os.environ.get("VISION_API_KEY")
    vision_model = os.environ.get("VISION_MODEL", "gemini-2.0-flash")
    out = Path(args.out)
    prefijo = "C" if args.tipo == "cliente" else "O"
    views = [v.strip() for v in (args.views or "").split(",") if v.strip()]

    log(f"[CF-MEDIA] {len(urls)} vídeo(s) · tipo={args.tipo} (prefijo [{prefijo}#]) · out={out}")
    log(f"[CF-MEDIA] herramientas: yt-dlp={'ok' if which('yt-dlp') else 'FALTA'} "
        f"ffmpeg={'ok' if which('ffmpeg') else 'FALTA'} ffprobe={'ok' if which('ffprobe') else 'FALTA'} "
        f"whisper={args.whisper_model} · visión={'SÍ (' + vision_model + ')' if (vision_key and not args.no_vision) else 'NO (se declarará hueco visual)'}")

    if not args.apply:
        log("[DRY-RUN] plan por vídeo: yt-dlp (cookies=" +
            (args.cookies if args.cookies else args.cookies_from_browser) +
            ") → ffprobe → ffmpeg audio → ASR " + args.whisper_model + " → frames (sheet 5x5 + 0/1/3s) → visión → material")
        for i, u in enumerate(urls):
            log(f"  [{prefijo}{i+1}] {u} → {out / shortcode(u)}/")
        if args.client_id and args.handle:
            log(f"[DRY-RUN] POST {base}/api/hooks/recoleccion-material client_id={args.client_id} handle={args.handle}")
        log("[DRY-RUN] nada ejecutado — añade --apply")
        return 0

    if args.client_id and not (cf_key and args.handle):
        log("[ERROR] para postear: CF_API_KEY + --handle")
        return 1

    ok_n, post_n = 0, 0
    for i, u in enumerate(urls):
        idx = i + 1
        code = shortcode(u)
        work = out / code
        work.mkdir(parents=True, exist_ok=True)
        mat_txt = work / "material.txt"
        if mat_txt.exists() and not args.force:
            log(f"[{prefijo}{idx}] {code}: ya procesado (material.txt existe) — skip (usa --force)")
            ok_n += 1
            continue
        log(f"\n[{prefijo}{idx}] {code} — {u}")
        video = work / "video.mp4"
        if not video.exists():
            ok, msg = descarga(u, work, args.cookies_from_browser if not args.cookies else None, args.cookies)
            if not ok:
                log(f"  [ERROR] descarga: {msg}")
                continue
            log("  [OK] descargado " + video.name)
        dur = duracion(video)
        audio = work / "audio.wav"
        hay_audio = extrae_audio(video, audio)
        if not hay_audio:
            log("  [AVISO] sin pista de audio extraíble — se sigue con frames (el material lo declara)")
        else:
            log(f"  [OK] audio (duración {dur:.1f}s)")
        ok_asr, segs_or_msg, idioma = (False, "sin pista de audio", None) if not hay_audio else transcribe(audio, args.whisper_model)
        if ok_asr:
            segs = segs_or_msg
            guion = guion_con_timestamps(segs)
            (work / "transcript.txt").write_text(guion)
            log(f"  [OK] transcripción ({idioma}, {len(segs)} segmentos, {len(guion)} chars)")
        else:
            guion = ""
            log(f"  [AVISO] {segs_or_msg} — el material declarará el hueco")
        frames = extrae_frames(video, work, dur)
        log(f"  [OK] frames ({len(frames)})")
        visual = None
        if vision_key and not args.no_vision:
            ok_v, vis = analiza_frames(frames, vision_key, vision_model)
            if ok_v:
                visual = vis
                (work / "visual.json").write_text(json.dumps(vis, ensure_ascii=False, indent=1))
                log("  [OK] análisis visual (Gemini)")
            else:
                log(f"  [AVISO] visión: {vis}")
        else:
            log("  [—] visión desactivada/sin key (hueco visual)")

        # ── bloque de material (contrato v3) ──
        partes = [f"[{prefijo}{idx}] url={u}, formato=reel, duracion={dur:.1f}s"]
        if i < len(views):
            partes.append(f"views={views[i]}")
        meta = ", ".join(partes)
        avisos = []
        if not hay_audio:
            avisos.append("sin pista de audio en la descarga (posible vídeo mudo)")
        if not guion or len(guion) < 40:
            avisos.append("sin voz transcribible clara (música/texto en pantalla) — la transcripción sale mínima"
                          if guion else "ASR no disponible en esta ejecución")
        if visual is None:
            avisos.append("sin análisis visual (frames sin modelo de visión)")
        bloque = f"{meta}"
        if guion:
            bloque += f' | guion (transcripción ASR con timestamps): "{guion}"'
        if visual:
            bloque += f" | visual: {json.dumps(visual, ensure_ascii=False)}"
        if avisos:
            bloque += " | AVISO: " + "; ".join(avisos)
        mat_txt.write_text(bloque)
        ok_n += 1
        log(f"  [OK] material compuesto ({len(bloque)} chars) → {mat_txt}")

    # ── POST único con todos los bloques (si procede) ──
    if args.client_id and args.handle:
        bloques = []
        for i, u in enumerate(urls):
            f = out / shortcode(u) / "material.txt"
            if f.exists():
                bloques.append(f.read_text())
        if bloques:
            material = ("captura: cadena de medios del producto (cf-media.py) — descarga yt-dlp + ASR "
                        f"faster-whisper {args.whisper_model} + frames ffmpeg + visión "
                        f"{vision_model if vision_key else 'no'}\nposts:\n" + "\n".join(bloques))
            if args.apply:
                ok, resp = post_material(base, cf_key, args.client_id, args.handle, material)
                log(f"[POST] recoleccion-material {args.handle} → {'OK ' + json.dumps(resp) if ok else 'ERROR: ' + str(resp)}")
                post_n = 1 if ok else 0
    log(f"\n[RESUMEN] vídeos procesados={ok_n}/{len(urls)} · POST={'sí' if post_n else 'no (dry o sin client-id)'}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
