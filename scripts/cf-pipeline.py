#!/usr/bin/env python3
"""cf-pipeline.py — runner del pipeline de análisis del portal (P3, orquestador).

Ejecuta UNA etapa por pasada para el PRIMER cliente de la cola del pipeline:
GET /api/hooks/pipeline-queue (X-API-KEY) → ejecuta la etapa que indica
clients.pipeline_status → POST /api/hooks/pipeline-result. La máquina de estados
vive en D1 (worker): '' → ficha → referentes → recoleccion → audiencia → informe → forense_cliente →
perfil → playbook → estrategia → ponderaciones → redaccion → plan_propuesto. El runner NUNCA borra
datos y en fallo postea stage='error' (pipeline_note) sin avanzar el estado.

Ciclo por estado:
· ficha        → PROMPT-AGENTE-FICHA.md con el onboarding (transcript, form de Ana,
                 web del cliente) + material del equipo → limpia la propuesta (fuera
                 NO CONSTA) → POST stage='ficha' (clients.ficha_propuesta; espera tu
                 aprobación en /admin → aplicar encadena a referentes).
· referentes   → PROMPT-AGENTE-INVESTIGADOR.md con la ficha → valida {fiables 1-3,
                 mapa ≤5} → POST stage='referentes' (espera aprobación; MODO SIN
                 BÚSQUEDA: candidatos marcados «por verificar» — JEV llega al pilotaje).
· recoleccion  → si JEV_ENABLED: stub documentado (el lanzador JEV real — externo —
                 consume GET /api/hooks/recoleccion-queue y postea por
                 POST /api/hooks/recoleccion-material; aquí solo se registra la
                 intención; llega con el pilotaje). Sin JEV:
                 - sin material listo → SKIP (se espera material; no es error).
                 - con material (material_ready=1 o todas las filas de recolección
                   con material) → compone los bloques <MATERIAL> (filas +
                   material_bruto) y ejecuta la ETAPA INFORME (LLM +
                   PROMPT-AGENTE-ANALISIS.md) → POST stage='informe' (el avance
                   recolección→informe lo decide el runner: la nota está en el ask).
· informe      → ídem (mismo análisis; estado intermedio, p. ej. fijado a mano).
· audiencia    → PROMPT-AGENTE-AUDIENCIA.md con las señales de la comunidad (comentarios):
                 clasifica, agrupa demanda + objeciones y pondera → POST stage='audiencia'
                 (clients.audiencia_demanda). Sin señales → omitida y avanza al informe.
· forense_cliente → PROMPT-AGENTE-FORENSE-CLIENTE.md con ficha + informe + material del
                 CONTENIDO PROPIO (filas tipo='cliente') → desglose vídeo a vídeo + tips
                 → POST stage='forense_cliente' (PROPUESTA; el estado NO avanza hasta tu
                 aprobación en la ficha). Sin filas de cliente → POST omitida y avanza;
                 con filas sin material → SKIP (se espera a JEV/manual; no es error).
· perfil       → PROMPT-ETAPA-PERFIL.md con ficha + style_proposal + material →
                 valida {voz, tono, muletillas, estructuras, temas, tabues, huecos}.
· playbook     → PROMPT-ETAPA-PLAYBOOK.md con el informe (nicho_informe) → valida
                 {temas, series, hooks, ctas, cuerpos, huecos}.
· estrategia   → PROMPT-ETAPA-ESTRATEGIA.md con call_transcript + ana_form →
                 valida {medios[≤12], funnel}.
· ponderaciones → PROMPT-ETAPA-PONDERACIONES.md (contrato v1 2026-10-09) con ficha + onboarding
                 (call_transcript + ana_form + notas), informe, forense del cliente, demanda de
                 audiencia y estrategia CONFIRMADA. GUARD: sin estrategia confirmada la etapa se
                 salta (la máquina solo llega aquí tras confirmar en /admin — el POST stage=
                 'estrategia' del worker pasa a 'ponderaciones'). Tras el LLM, el CLASIFICADOR
                 DETERMINISTA (Python, jamás el LLM) pinta estados por celda (hook/CTA: etiqueta en
                 ≥2 referentes → fuerte, en 1 → flojo; tema: grupo+ángulo → medio_fuerte/medio/flojo),
                 calcula el estado y el peso por fila (mapa 3/2/1/0,5 normalizado), los pesos de
                 ofertas (1/0,75/0,5…) → POST stage='ponderaciones' (el worker compone LA fórmula
                 final — única implementación — y aplica el gate: la 1ª vez para en 'ponderaciones'
                 hasta «Confirmar ponderaciones»; con confirmación previa el worker auto-confirma
                 y avanza a 'redaccion').
· redaccion    → PROMPT-AGENTE-REDACCTOR.md con ficha + informe + playbook +
                 estrategia (+ skill-copy-<slug>.md si existe en PROMPT_DIR) + <INPUT
                 tipo="ponderaciones"> si el job trae la fórmula vigente (el worker la sirve como
                 DATO en job.ponderaciones; el runner monta el bloque) →
                 valida {client_id, pieces[]} (8 campos por pieza + hook_tipo/cta_tipo/tema/
                 accion_estrategia del contrato v2) → POST stage='pieces' (el worker hace el mismo
                 upsert que /admin).
· yt_recoleccion → PROMPT-AGENTE-INVESTIGADOR-YT.md (PLAN-YOUTUBE-LARGO F1/F2) con
                 ficha + referentes + material (filas [Y*] de YouTube por la
                 recolección F1 o captura manual) → valida el playbook YT
                 {metricas, temas, titulos, duraciones, retencion, cta_midroll,
                 huecos} → POST stage='yt_recoleccion'.
· yt_redaccion  → PROMPT-AGENTE-REDACCION-YT.md con ficha + playbook-yt + informe +
                 skill-copy → valida pieces yt_long (8 claves base + titulo_b,
                 capitulos, tags, thumbnail, shorts[]) → POST stage='pieces' (ruta
                 existente del worker: upsertPieces con format='yt_long').

RAMA YT (ACTIVA desde 2026-10-02, build de reparación): el worker ya sirve los estados
'yt_recoleccion'/'yt_redaccion' en pipeline-queue (WHERE con los 8 estados), expone
clients.yt_playbook en cada job y acepta stage='yt_recoleccion' en pipeline-result
(escribe yt_playbook → siguiente estado 'yt_redaccion'); yt_redaccion postea las piezas
yt_long por la ruta stage='pieces' de siempre (el upsert las persiste con la capa long).
Se arranca desde /admin con «⚡ Analizar (YouTube largo)» → POST
/api/admin/client/:id/analizar {rama:"yt"}.

LLM: 1 llamada por etapa contra AGENT_API_BASE (OpenAI-compatible
/chat/completions), temperatura moderada, parseo JSON tolerante (extrae el primer
objeto balanceado de la respuesta, con o sin fences) y UN reintento simple. En
fallo → POST stage='error' {message} y el estado NO avanza.

Reescritura (feedback-escritor, 2026-10-03): el job de pipeline-queue lleva el
bloque `reescritura` (pendientes, id, feedback y pieza completa) cuando hay
aprendizajes aplicada=0 con pieza (tipo 'guion'). Si el cliente está en un estado
DESPACHABLE ('' o 'plan_propuesto'), el runner ejecuta UNA reescritura en vez de
la etapa normal: PROMPT-AGENTE-REDACCTOR.md + ficha + informe + playbook +
estrategia + TODOS los aprendizajes del cliente (guion + forense, últimos 30) +
la pieza actual + el feedback concreto → valida que vuelve UNA pieza con la MISMA
day (misma quincena, no se reubica) + los 4 campos del contrato v2 → POST
stage='pieces' marcado reescritura:true (el upsert la reemplaza por day y vuelve a
'pendiente', gate de mesa; el worker NO avanza la máquina en ese POST) → POST
/api/hooks/aprendizaje-ok {id} (aplicada=1). En estados de gate (ficha,
referentes, recoleccion, informe, perfil, playbook, estrategia, ponderaciones,
redaccion, yt_*) la reescritura NO salta la cola: se espera a que el ciclo esté
despachable.
'redaccion' se excluyó el 2026-10-04: allí la etapa pendiente es la redacción del
plan nuevo y una reescritura la pisaría (bug: la máquina saltaba a
plan_propuesto y el plan nuevo nunca se redactaba). 'ponderaciones' (2026-10-09)
es gate por la misma razón: una reescritura postearía pieces pisando la
ponderación pendiente.

Idempotente: flock sobre su lock + re-GET de la cola justo antes del POST (si el
estado ya avanzó respecto a la lectura inicial, NO postea — otra pasada o instancia
ya lo hizo). Cero secretos hardcodeados: todo por env.

Modo --dry-run POR DEFECTO: fixture demo integrado (job completo + respuestas LLM
simuladas) que recorre el arranque (ficha → referentes), las 6 etapas reels encadenadas
(estrategia → ponderaciones → redaccion), el ciclo YT (yt_recoleccion, yt_redaccion) y el
ciclo de reescritura, y muestra qué haría SIN llamar a nada (ni portal ni LLM). --apply es
el modo real.

Env: CF_BASE_URL (defecto https://content-fuel.com), CF_API_KEY,
AGENT_API_BASE (URL base OpenAI-compatible del agent-api, p. ej.
http://gen10.local:8000/v1), AGENT_API_KEY, AGENT_MODEL, PROMPT_DIR (defecto
/srv/daybyday/know-how/contentflow/prompts), JEV_ENABLED (opcional; "1"/"true").

Hueco conocido (documentado, no tapado): las stats de piezas del cliente (views/
votos) NO viajan en pipeline-queue hoy — el prompt de perfil funciona con ficha +
style_proposal + material_bruto y tira de «NO CONSTA» para lo demás. JEV: el stub
no encola nada — el lanzador real llega con el pilotaje.
"""

import argparse
import fcntl
import json
import os
import re
import sys
import urllib.error
import urllib.request
from collections import Counter

LOCK_FILE = "/tmp/cf-pipeline.lock"
DEFAULT_CF_BASE = "https://content-fuel.com"
DEFAULT_PROMPT_DIR = "/srv/daybyday/know-how/contentflow/prompts"
LLM_TIMEOUT = 240  # etapas de redacción pueden ser largas
HTTP_TIMEOUT = 30
LLM_REINTENTOS = 2  # 1 intento + 1 reintento

# El Browser Integrity Check de Cloudflare (zona daybydayconsulting.com) bloquea el
# User-Agent por defecto de urllib en /api/hooks/* (403, CF error 1010) aunque la
# X-API-KEY sea válida. UA propio y estable = el borde lo deja pasar; la auth real
# sigue siendo la X-API-KEY del worker. (Medido en casa 2026-10-02; ver PIPELINE-MONTADO.md §3.)
USER_AGENT = "contentflow-pipeline/1.0 (+https://content-fuel.com)"

ETAPAS_LLM = ["informe", "forense_cliente", "perfil", "playbook", "estrategia", "ponderaciones", "redaccion"]
# PLAN-YOUTUBE-LARGO F2: etapas long — requieren estados yt_* en el worker (ver docstring)
ETAPAS_YT = ["yt_recoleccion", "yt_redaccion"]
# Feedback-escritor (2026-10-03): estados en los que una reescritura pendiente puede despacharse
# en vez de la etapa normal. NO en gates abiertos (ficha/referentes/recoleccion/informe/perfil/
# playbook/estrategia/ponderaciones/yt_*): una reescritura postearía pieces y saltaría la máquina a
# plan_propuesto pisando el gate. Tampoco en plan_enviado/forense (ciclo ya enviado o en revisión).
# NI en 'redaccion' (2026-10-04): allí la etapa pendiente es la redacción del plan nuevo — una
# reescritura se despacharía ANTES que ella y su POST pisaría la máquina (fix: ver reescritura:true).
# NI en 'ponderaciones' (2026-10-09): gate nuevo entre estrategia y redaccion — la ponderación
# pendiente de confirmar se pisa igual que la redacción (contrato v1 de la pestaña Ponderaciones).
ESTADOS_REESCRITURA = {"", "plan_propuesto"}


def log(msg: str) -> None:
    print(msg, flush=True)


def http_json(url: str, method: str = "GET", api_key: str | None = None,
              body: dict | None = None, timeout: int = HTTP_TIMEOUT):
    """(status, dict|None). Nunca lanza por status >= 400."""
    req = urllib.request.Request(url, method=method)
    req.add_header("User-Agent", USER_AGENT)
    if api_key:
        req.add_header("X-API-KEY", api_key)
    req.add_header("Accept", "application/json")
    data = None
    if body is not None:
        data = json.dumps(body, ensure_ascii=False).encode("utf-8")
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


# ---------- parseo JSON tolerante ----------

def extraer_json(texto: str):
    """Primer objeto JSON balanceado del texto (con o sin fences, con o sin ruido)."""
    limpio = re.sub(r"```(?:json)?", "", texto or "")
    inicio = limpio.find("{")
    while inicio != -1:
        profundidad, en_string, escape = 0, False, False
        for i in range(inicio, len(limpio)):
            c = limpio[i]
            if en_string:
                if escape:
                    escape = False
                elif c == "\\":
                    escape = True
                elif c == '"':
                    en_string = False
                continue
            if c == '"':
                en_string = True
            elif c == "{":
                profundidad += 1
            elif c == "}":
                profundidad -= 1
                if profundidad == 0:
                    try:
                        return json.loads(limpio[inicio:i + 1])
                    except json.JSONDecodeError:
                        break
        inicio = limpio.find("{", inicio + 1)
    return None


# ---------- validadores por etapa (contrato de cada prompt) ----------

CLAVES_INFORME = ["material", "piezas", "diagnostico", "estructuras", "destilado", "perfiles", "huecos"]


def valida_informe(d: dict) -> str | None:
    faltan = [k for k in CLAVES_INFORME if k not in d]
    if faltan:
        return f"informe sin las 7 claves del maestro ANALISIS — faltan: {', '.join(faltan)}"
    if not isinstance(d.get("piezas"), list):
        return "informe: piezas debe ser una lista (el desglose por pieza del top)"
    return None


def valida_perfil(d: dict) -> str | None:
    faltan = [k for k in ["voz", "tono", "muletillas", "estructuras", "temas", "tabues"] if k not in d]
    if faltan:
        return f"perfil sin claves del contrato — faltan: {', '.join(faltan)}"
    if not isinstance(d.get("muletillas"), list) or not isinstance(d.get("temas"), list) or not isinstance(d.get("tabues"), list):
        return "perfil: muletillas/temas/tabues deben ser arrays"
    return None


def valida_playbook(d: dict) -> str | None:
    faltan = [k for k in ["temas", "series", "hooks", "ctas", "cuerpos"] if k not in d]
    if faltan:
        return f"playbook sin las 5 claves del contrato — faltan: {', '.join(faltan)}"
    malos = [k for k in ["temas", "series", "hooks", "ctas", "cuerpos"] if not isinstance(d.get(k), list)]
    if malos:
        return f"playbook: {', '.join(malos)} deben ser arrays"
    return None


def valida_estrategia(d: dict) -> str | None:
    if "medios" not in d or "funnel" not in d:
        return "estrategia sin claves del contrato (medios, funnel)"
    medios = d["medios"]
    if not isinstance(medios, list) or len(medios) > 12 or any(not isinstance(m, str) for m in medios):
        return "estrategia: medios debe ser un array de strings (máx 12)"
    if not isinstance(d["funnel"], str):
        return "estrategia: funnel debe ser un string"
    return None


def valida_redaccion(d: dict, client_id: int) -> str | None:
    piezas = d.get("pieces")
    if not isinstance(piezas, list) or not piezas:
        return "redaccion: falta pieces[] (array no vacío)"
    if not isinstance(d.get("client_id"), int):
        return "redaccion: falta client_id (int)"
    for i, p in enumerate(piezas):
        if not isinstance(p, dict):
            return f"pieces[{i}] no es un objeto"
        if not p.get("day") or not p.get("title"):
            return f"pieces[{i}] sin day/title"
        if not re.match(r"^\d{4}-\d{2}-\d{2}$", str(p["day"])):
            return f"pieces[{i}] day no es YYYY-MM-DD: {p['day']!r}"
        if not isinstance(p.get("bullets", []), list):
            return f"pieces[{i}] bullets debe ser un array"
        # razones AI (2026-10-02): hipótesis de éxito {hook,tema,tono,cta} — OPCIONAL por
        # compatibilidad (una redacción antigua sin razones sigue valiendo; el worker las
        # persiste en pieces.razones y la forense cae al why si faltan). Si vienen, se valida
        # la forma para no guardar basura.
        rz = p.get("razones")
        if rz is not None:
            if not isinstance(rz, dict) or isinstance(rz, list):
                return f"pieces[{i}] razones debe ser un objeto {{hook,tema,tono,cta}}"
            malas = [k for k in ("hook", "tema", "tono", "cta") if k in rz and not isinstance(rz[k], str)]
            if malas:
                return f"pieces[{i}] razones.{malas[0]} debe ser texto"
        # v2 ponderaciones (2026-10-09): cada pieza declara los 4 campos que la fórmula de la
        # quincena gobierna (SPEC §1.4). hook_tipo/cta_tipo con la taxonomía del sistema
        # (H-xx / C-xx), tema ≤120 y accion_estrategia ≤160 ('' = la pieza no empuja oferta).
        hook_tipo = str(p.get("hook_tipo") or "").strip()
        if not re.match(r"^H-\d{2}\b", hook_tipo):
            return f"pieces[{i}] hook_tipo debe ser una etiqueta H-xx (llegó {p.get('hook_tipo')!r})"
        cta_tipo = str(p.get("cta_tipo") or "").strip()
        if not re.match(r"^C-\d{2}\b", cta_tipo):
            return f"pieces[{i}] cta_tipo debe ser una etiqueta C-xx (llegó {p.get('cta_tipo')!r})"
        tema = str(p.get("tema") or "").strip()
        if not tema:
            return f"pieces[{i}] sin tema (≤120 chars: el grupo/tema de la fórmula)"
        if len(tema) > 120:
            return f"pieces[{i}] tema demasiado largo ({len(tema)} > 120 chars)"
        if "accion_estrategia" not in p:
            return f"pieces[{i}] sin accion_estrategia (≤160 chars; '' si la pieza no empuja oferta)"
        accion = str(p.get("accion_estrategia") or "").strip()
        if len(accion) > 160:
            return f"pieces[{i}] accion_estrategia demasiado larga ({len(accion)} > 160 chars)"
    if d["client_id"] != client_id:
        log(f"[WARN] el LLM devolvió client_id={d['client_id']} ≠ job {client_id} — el worker manda: se postea el del job")
    return None


def valida_yt_recoleccion(d: dict) -> str | None:
    """Contrato del playbook YT (PROMPT-AGENTE-INVESTIGADOR-YT.md): 7 claves exactas."""
    claves = ["metricas", "temas", "titulos", "duraciones", "retencion", "cta_midroll", "huecos"]
    faltan = [k for k in claves if k not in d]
    if faltan:
        return f"yt_recoleccion sin las 7 claves del playbook YT — faltan: {', '.join(faltan)}"
    if not isinstance(d.get("metricas"), dict):
        return "yt_recoleccion: metricas debe ser un objeto"
    malos = [k for k in claves[1:] if not isinstance(d.get(k), list)]
    if malos:
        return f"yt_recoleccion: {', '.join(malos)} deben ser arrays"
    return None


def valida_yt_redaccion(d: dict, client_id: int) -> str | None:
    """Contrato del redactor long (PROMPT-AGENTE-REDACCION-YT.md): 8 claves base + 5 de long."""
    piezas = d.get("pieces")
    if not isinstance(piezas, list) or not piezas:
        return "yt_redaccion: falta pieces[] (array no vacío)"
    if not isinstance(d.get("client_id"), int):
        return "yt_redaccion: falta client_id (int)"
    for i, p in enumerate(piezas):
        if not isinstance(p, dict):
            return f"pieces[{i}] no es un objeto"
        if not p.get("day") or not p.get("title"):
            return f"pieces[{i}] sin day/title"
        if not re.match(r"^\d{4}-\d{2}-\d{2}$", str(p["day"])):
            return f"pieces[{i}] day no es YYYY-MM-DD: {p['day']!r}"
        if p.get("format") != "yt_long":
            return f"pieces[{i}] format debe ser 'yt_long'"
        if not isinstance(p.get("bullets", []), list):
            return f"pieces[{i}] bullets debe ser un array"
        for k in ("titulo_b", "capitulos", "thumbnail"):
            if not str(p.get(k) or "").strip():
                return f"pieces[{i}] sin {k} (contrato long)"
        if not isinstance(p.get("tags"), list) or not p.get("tags"):
            return f"pieces[{i}] tags debe ser un array no vacío"
        shorts = p.get("shorts")
        if not isinstance(shorts, list) or not (1 <= len(shorts) <= 5):
            return f"pieces[{i}] shorts debe ser un array de 1-5 momentos (contrato: 3-5)"
        for s in shorts:
            if not isinstance(s, dict) or not all(str(s.get(k) or "").strip() for k in ("titulo", "hook", "rango", "cta")):
                return f"pieces[{i}] short sin titulo/hook/rango/cta"
    if d["client_id"] != client_id:
        log(f"[WARN] el LLM devolvió client_id={d['client_id']} ≠ job {client_id} — el worker manda: se postea el del job")
    return None


# ---------- circuito de arranque (2026-10-02): ficha y referentes ----------
# La whitelist espeja FICHA_COLS del worker (el hook ficha-propuesta valida lo mismo).
FICHA_COLS_RUNNER = ["nicho", "voz", "diferenciador", "historia", "preferencias", "experiencia", "strategy", "contacto", "notas"]


def limpia_ficha(d: dict) -> dict:
    """Fuera las cajas «NO CONSTA»/vacías: a /admin solo viaja lo que el agente SÍ propone
    (el aplicar del worker rellena solo cajas vacías — un NO CONSTA literal las ensuciaría)."""
    out = {}
    for k, v in (d or {}).items():
        s = str(v if v is not None else "").strip()
        if k in FICHA_COLS_RUNNER and s and s.upper() != "NO CONSTA":
            out[k] = s
    return out


def valida_ficha(d: dict) -> str | None:
    if not isinstance(d, dict) or not d:
        return "ficha: el agente no encontró datos utilizables (todo NO CONSTA o vacío)"
    malos = [k for k in d if k not in FICHA_COLS_RUNNER]
    if malos:
        return "ficha: columnas fuera de la whitelist — " + ", ".join(malos)
    return None


def valida_referentes(d: dict) -> str | None:
    """Contrato espejo de normReferentes del worker: fiables 1-3 (handle+nombre), mapa ≤5."""
    if not isinstance(d, dict):
        return "referentes: la respuesta no es un objeto"
    fiables = d.get("fiables")
    if not isinstance(fiables, list) or not (1 <= len(fiables) <= 3):
        return "referentes: fiables debe ser una lista de 1 a 3"
    for f in fiables:
        if not isinstance(f, dict) or not str(f.get("handle") or "").strip() or not str(f.get("nombre") or "").strip():
            return "referentes: cada fiable necesita handle y nombre"
    mapa = d.get("mapa") or []
    if not isinstance(mapa, list) or len(mapa) > 5:
        return "referentes: mapa debe ser una lista de hasta 5"
    for m in mapa:
        if not isinstance(m, dict) or not str(m.get("handle") or "").strip() or not str(m.get("nombre") or "").strip():
            return "referentes: cada entrada del mapa necesita handle y nombre"
    webs = d.get("webs") or []
    if not isinstance(webs, list) or len(webs) > 6:
        return "referentes: webs debe ser una lista de hasta 6"
    for w in webs:
        if not isinstance(w, dict) or not re.match(r"^https?://", str(w.get("url") or "").strip()):
            return "referentes: cada web necesita url (https://)"
    return None


def fetch_web_texto(url: str) -> str:
    """Texto visible de la web del cliente (best-effort, para el análisis de presencia del
    agente de ficha). Fallo, URL vacía o red caída → '' (el agente sigue sin ese material)."""
    u = (url or "").strip()
    if not u:
        return ""
    if not re.match(r"^https?://", u, flags=re.IGNORECASE):
        u = "https://" + u
    try:
        req = urllib.request.Request(u, headers={"User-Agent": USER_AGENT})
        with urllib.request.urlopen(req, timeout=10) as r:
            raw = r.read(300000).decode("utf-8", "ignore")
    except Exception as e:
        log(f"[WARN] web del cliente no legible ({u}): {e}")
        return ""
    raw = re.sub(r"(?is)<(script|style)[^>]*>.*?</\1>", " ", raw)
    txt = re.sub(r"(?s)<[^>]+>", " ", raw)
    txt = re.sub(r"\s+", " ", txt).strip()
    return txt[:20000]


def valida_forense_cliente(d: dict) -> str | None:
    """Contrato de la forense de cliente: {material, metricas, videos[], tips{}, huecos[]}."""
    faltan = [k for k in ["material", "metricas", "videos", "tips", "huecos"] if k not in d]
    if faltan:
        return f"forense_cliente sin claves del contrato — faltan: {', '.join(faltan)}"
    if not isinstance(d.get("videos"), list):
        return "forense_cliente: videos debe ser una lista"
    if not isinstance(d.get("huecos"), list):
        return "forense_cliente: huecos debe ser una lista"
    if not d["videos"] and not d["huecos"]:
        return "forense_cliente: sin videos ni huecos — si el material no trae transcripciones hay que declararlo en huecos"
    CAMPOS_PIEZA = ["intro", "time_to_value", "distribucion_valor", "autoridad", "why_should_see", "destino_cta", "elementos_estrategia"]
    for v in d["videos"]:
        if not isinstance(v, dict) or not str(v.get("ref") or "").strip():
            return "forense_cliente: cada vídeo necesita ref (p. ej. [C2])"
        faltan_v = [k for k in CAMPOS_PIEZA if k not in v]
        if faltan_v:
            return f"forense_cliente: al vídeo {v.get('ref')} le faltan apartados del estándar — {', '.join(faltan_v)}"
        if not isinstance(v.get("hook"), dict) or not isinstance(v.get("estructura_guion"), dict) or not isinstance(v.get("edicion"), dict) or not isinstance(v.get("cta"), dict):
            return "forense_cliente: cada vídeo necesita hook/estructura_guion/edicion/cta (objetos)"
        if not isinstance(v.get("tiene"), list) or not isinstance(v.get("falta"), list):
            return "forense_cliente: cada vídeo necesita tiene[] y falta[]"
    tips = d.get("tips")
    if not isinstance(tips, dict):
        return "forense_cliente: tips debe ser un objeto"
    for k in ["hooks", "cuerpos", "temas", "ctas", "autoridad", "explainers"]:
        if not isinstance(tips.get(k), list):
            return f"forense_cliente: tips.{k} debe ser una lista"
    return None


def valida_audiencia(d: dict) -> str | None:
    """Contrato «Qué pide tu audiencia»: 7 claves (material, senales, demanda, objeciones,
    temas_emergentes, ponderacion, huecos)."""
    faltan = [k for k in ["material", "senales", "demanda", "objeciones", "temas_emergentes", "ponderacion", "huecos"] if k not in d]
    if faltan:
        return f"audiencia sin las 7 claves del contrato — faltan: {', '.join(faltan)}"
    for k in ("senales", "demanda", "objeciones", "temas_emergentes", "huecos"):
        if not isinstance(d.get(k), list):
            return f"audiencia: {k} debe ser una lista"
    if not str(d.get("ponderacion") or "").strip():
        return "audiencia: ponderacion obligatoria (el texto que alimenta a la redacción)"
    for x in d["senales"]:
        if not isinstance(x, dict) or not str(x.get("ref") or "").strip() or not str(x.get("tipo") or "").strip():
            return "audiencia: cada señal necesita ref y tipo"
    for x in d["demanda"]:
        if not isinstance(x, dict) or not str(x.get("tema") or "").strip():
            return "audiencia: cada demanda necesita tema"
    return None


# Contrato v1 (2026-10-09) del PROMPT-ETAPA-PONDERACIONES.md: 8 claves en orden fijo.
# El runner NO valida estados/pesos (no vienen del LLM: los calcula él mismo después —
# ver procesa_ponderaciones) pero sí exige la forma y los topes de tamaño (D1: verbatim ≤120).
CLAVES_PONDERACIONES = ["matriz_nicho", "performance", "comunidad", "ofertas",
                        "mezcla_propuesta", "formula_cliente", "formula_nicho", "huecos"]


def _valida_fila_taxa(fila, donde: str) -> str | None:
    """Fila de matriz_nicho/performance: fila (handle/CF-XXXX) + hook/tema/cta tipificados."""
    if not isinstance(fila, dict):
        return f"ponderaciones: {donde} no es un objeto"
    if not str(fila.get("fila") or "").strip():
        return f"ponderaciones: {donde} sin fila (handle del referente / CF-XXXX del vídeo)"
    if len(str(fila.get("fila"))) > 200:
        return f"ponderaciones: {donde} fila demasiado larga (≤200)"
    for var in ("hook", "cta"):
        celda = fila.get(var)
        if not isinstance(celda, dict):
            return f"ponderaciones: {donde} sin {var} ({{tipo, verbatim}})"
        if len(str(celda.get("tipo") or "")) > 200 or len(str(celda.get("verbatim") or "")) > 120:
            return f"ponderaciones: {donde}.{var} fuera de tamaño (tipo ≤200, verbatim ≤120)"
    tema = fila.get("tema")
    if not isinstance(tema, dict) or not str(tema.get("texto") or "").strip():
        return f"ponderaciones: {donde} sin tema ({{texto, grupo_tema, angulo}})"
    if (len(str(tema.get("texto") or "")) > 200 or len(str(tema.get("grupo_tema") or "")) > 120
            or len(str(tema.get("angulo") or "")) > 160):
        return f"ponderaciones: {donde}.tema fuera de tamaño (texto ≤200, grupo_tema ≤120, angulo ≤160)"
    return None


def valida_ponderaciones(d: dict) -> str | None:
    """Contrato del agente de ponderaciones: 8 claves, topes del prompt (matriz_nicho ≤8,
    performance ≤12, comunidad ≤12, ofertas ≤8, huecos ≤20 — los mismos que re-valida el worker
    en normPonderaciones) y strings cortos.
    «Sin inventar» (cada fila con su fuente) es regla del prompt; aquí se exige que cada fila
    traiga dato útil: una fila sin tipificar va a huecos, no a la matriz."""
    faltan = [k for k in CLAVES_PONDERACIONES if k not in d]
    if faltan:
        return f"ponderaciones sin las 8 claves del contrato — faltan: {', '.join(faltan)}"
    for k in ("matriz_nicho", "performance", "comunidad", "ofertas", "huecos"):
        if not isinstance(d.get(k), list):
            return f"ponderaciones: {k} debe ser una lista"
    for k, tope in (("matriz_nicho", 8), ("performance", 12), ("comunidad", 12), ("ofertas", 8), ("huecos", 20)):
        if len(d[k]) > tope:
            return f"ponderaciones: {k} ≤{tope} filas (llegan {len(d[k])})"
    for i, fila in enumerate(d["matriz_nicho"]):
        fallo = _valida_fila_taxa(fila, f"matriz_nicho[{i}]")
        if fallo:
            return fallo
    for i, fila in enumerate(d["performance"]):
        fallo = _valida_fila_taxa(fila, f"performance[{i}]")
        if fallo:
            return fallo
    for i, c in enumerate(d["comunidad"]):
        if not isinstance(c, dict) or not str(c.get("fila") or "").strip():
            return f"ponderaciones: comunidad[{i}] sin fila (la demanda)"
        if str(c.get("fuente") or "").strip().lower() not in ("comentario", "dm"):
            return f"ponderaciones: comunidad[{i}] fuente debe ser comentario|dm (llegó {c.get('fuente')!r})"
        if len(str(c.get("verbatim") or "")) > 120:
            return f"ponderaciones: comunidad[{i}] verbatim demasiado largo (≤120)"
        try:
            if int(c.get("menciones")) < 0:
                raise ValueError(c.get("menciones"))
        except (TypeError, ValueError):
            return f"ponderaciones: comunidad[{i}] menciones debe ser un entero ≥0 (llegó {c.get('menciones')!r})"
    for i, o in enumerate(d["ofertas"]):
        if not isinstance(o, dict) or not str(o.get("nombre") or "").strip():
            return f"ponderaciones: ofertas[{i}] sin nombre"
        try:
            if int(o.get("orden")) < 1:
                raise ValueError(o.get("orden"))
        except (TypeError, ValueError):
            return f"ponderaciones: ofertas[{i}] orden debe ser un entero ≥1 (llegó {o.get('orden')!r})"
    mez = d.get("mezcla_propuesta")
    if isinstance(mez, bool) or not isinstance(mez, (int, float)) or not (0 <= mez <= 1):
        return f"ponderaciones: mezcla_propuesta debe ser un número 0-1 (llegó {mez!r})"
    for k in ("formula_cliente", "formula_nicho"):
        if not str(d.get(k) or "").strip():
            return f"ponderaciones: {k} obligatoria (texto; «SIN DATOS» si no consta)"
    if not isinstance(d.get("huecos"), list):
        return "ponderaciones: huecos debe ser una lista"
    return None


VALIDADORES = {
    "informe": valida_informe,
    "forense_cliente": valida_forense_cliente,
    "audiencia": valida_audiencia,
    "perfil": valida_perfil,
    "playbook": valida_playbook,
    "estrategia": valida_estrategia,
    "ponderaciones": valida_ponderaciones,
    "yt_recoleccion": valida_yt_recoleccion,
    "ficha": valida_ficha,
    "referentes": valida_referentes,
}


# ---------- ponderaciones (2026-10-09): clasificador determinista + pesos ----------
# Contrato v1: el LLM emite TIPOS y GRUPOS; el runner cuenta coincidencias y fija estados
# (fuerte | medio_fuerte | medio | flojo) y pesos. Jamás el LLM. La fórmula FINAL la compone el
# worker (única implementación) desde las mitades + la mezcla + los pesos efectivos.
PESOS_ESTADO = {"fuerte": 3.0, "medio_fuerte": 2.0, "medio": 1.0, "flojo": 0.5}


def _etiqueta(valor) -> str:
    """Etiqueta taxonómica limpia; '' si vacía o SIN DATOS (no computa coincidencia ni grupo)."""
    s = str(valor if valor is not None else "").strip()
    if not s or s.upper().startswith("SIN DATOS"):
        return ""
    return s


def clasifica_etiquetas(etiquetas: list) -> list:
    """Columna de taxonomía cerrada (hook/cta): etiqueta presente en ≥2 filas → 'fuerte' en todas
    esas celdas; presente en 1 → 'flojo'; sin etiqueta ('' o SIN DATOS) → '' (no computa).
    Nunca da 'medio'."""
    limpias = [_etiqueta(e) for e in etiquetas]
    cuenta = Counter(e for e in limpias if e)
    return [("fuerte" if cuenta[e] >= 2 else "flojo") if e else "" for e in limpias]


def clasifica_temas(temas: list) -> list:
    """Columna de TEMA (abierta, agrupada por el LLM): grupo_tema presente en ≥2 filas → si un
    mismo ángulo aparece en ≥2 de ellas, 'medio_fuerte' en esas filas y 'medio' en el resto del
    grupo (grupo comparte, ángulo sin pareja); si los ángulos son todos distintos → 'medio';
    grupo único → 'flojo'; sin grupo → '' (no computa). El tema nunca da 'fuerte'."""
    grupos = [_etiqueta(t.get("grupo_tema")) for t in temas]
    angulos = [str(t.get("angulo") or "").strip() for t in temas]
    cuenta_grupo = Counter(g for g in grupos if g)
    cuenta_angulo = Counter((g, a) for g, a in zip(grupos, angulos) if g and a)
    estados = []
    for g, a in zip(grupos, angulos):
        if not g:
            estados.append("")
        elif cuenta_grupo[g] < 2:
            estados.append("flojo")
        elif a and cuenta_angulo[(g, a)] >= 2:
            estados.append("medio_fuerte")
        else:
            estados.append("medio")
    return estados


def estado_fila(celdas: list) -> str:
    """Estado por FILA (referente/vídeo), regla del contrato: ≥2 celdas fuertes → 'fuerte';
    1 fuerte + ≥1 medio* → 'medio_fuerte'; ≥2 medio* → 'medio'; resto → 'flojo'.
    OJO: con la estructura de celdas del contrato (hook/CTA ∈ {fuerte, flojo}, tema ∈
    {medio_fuerte, medio, flojo}) 'medio' no llega a darse en la práctica — queda implementado
    por contrato; la UI/el worker deben derivar el estado de fila con ESTA misma regla."""
    n_fuerte = sum(1 for c in celdas if c == "fuerte")
    n_medio = sum(1 for c in celdas if c in ("medio_fuerte", "medio"))
    if n_fuerte >= 2:
        return "fuerte"
    if n_fuerte == 1 and n_medio >= 1:
        return "medio_fuerte"
    if n_medio >= 2:
        return "medio"
    return "flojo"


def _normaliza_a_uno(pesos: list) -> list:
    """Pesos → normalizados a suma 1 (redondeo a 4 decimales); todos 0 si no hay señal."""
    total = sum(pesos)
    if not total:
        return [0.0 for _ in pesos]
    return [round(p / total, 4) for p in pesos]


def _clasifica_bloque(filas: list) -> None:
    """Añade en sitio estado por celda, estado de fila y peso_propuesto a matriz_nicho/performance."""
    for var in ("hook", "cta"):
        etiquetas = []
        for fila in filas:
            celda = fila.get(var) if isinstance(fila.get(var), dict) else {}
            fila[var] = celda
            etiquetas.append(_etiqueta(celda.get("tipo")))
        for celda, estado in zip((f.get(var) for f in filas), clasifica_etiquetas(etiquetas)):
            celda["estado"] = estado
    temas = []
    for fila in filas:
        celda = fila.get("tema") if isinstance(fila.get("tema"), dict) else {}
        fila["tema"] = celda
        temas.append(celda)
    for celda, estado in zip(temas, clasifica_temas(temas)):
        celda["estado"] = estado
    sumas = []
    for fila in filas:
        celdas = [fila[var].get("estado") or "" for var in ("hook", "tema", "cta")]
        celdas = [c for c in celdas if c]
        fila["estado"] = estado_fila(celdas)
        sumas.append(sum(PESOS_ESTADO[c] for c in celdas))
    for fila, peso in zip(filas, _normaliza_a_uno(sumas)):
        fila["peso_propuesto"] = peso


def compone_formula_final(d: dict) -> str:
    """RETIRADO (integración 2026-10-09): la fórmula final tiene UNA sola implementación, en el
    worker (`componFormulaFinal`, worker.js — mitades del LLM + mezcla vigente + pesos efectivos,
    recompuesta en POST/PATCH/confirmar). El runner ya NO compone ni postea `data.formula_final`:
    el worker la compone al persistir la propuesta y el redactor la recibe en
    `job.ponderaciones.formula_final` (bloque <INPUT tipo="ponderaciones">)."""
    raise NotImplementedError("la fórmula final la compone el worker (única implementación)")


def procesa_ponderaciones(d: dict) -> dict:
    """Clasificación determinista + pesos (después del LLM, antes del POST).
    Devuelve el data enriquecido que se postea a stage='ponderaciones'. Comunidad: `fuente` y
    `menciones` viajan crudos (la tabla D1 tiene SUS columnas — schema.sql:408-409) y el peso
    propuesto es la normalización de las menciones dentro del bloque. El estado por FILA viaja
    calculado (`estado`), pero NO tiene columna en D1: worker y UI lo derivan de las celdas con
    la misma regla (estado_fila — el worker ya la implementa igual en estadoFilaPond).
    La FÓRMULA FINAL no se compone aquí (integración 2026-10-09): la compone el worker desde las
    mitades + la mezcla vigente + los pesos efectivos (única implementación — si viniera también
    del runner habría dos textos)."""
    datos = json.loads(json.dumps(d))  # copia: el fixture compartido no se muta
    for bloque in ("matriz_nicho", "performance"):
        _clasifica_bloque(datos.get(bloque) or [])
    comunidad = datos.get("comunidad") or []
    menciones = []
    for fila in comunidad:
        try:
            n = max(0, int(fila.get("menciones")))
        except (TypeError, ValueError):
            n = 0
        fila["menciones"] = n
        menciones.append(n)
    for fila, peso in zip(comunidad, _normaliza_a_uno(menciones)):
        fila["peso_propuesto"] = peso
    for i, oferta in enumerate(datos.get("ofertas") or []):
        try:
            orden = max(1, int(oferta.get("orden")))
        except (TypeError, ValueError):
            orden = i + 1
        oferta["orden"] = orden
        # reparto por orden propuesto: 1 · 0,75 · 0,5 · 0,25 · 0 (salvo manual, que pone Pablo)
        oferta["peso_propuesto"] = round(max(0.0, 1.0 - 0.25 * (orden - 1)), 4)
    return datos


def bloque_material(job: dict, tipo: str | None = None) -> str:
    """Bloques <MATERIAL> para el análisis: filas de recolección + material_bruto.
    tipo=None → todas las filas; tipo="referente" (informe del nicho) o "cliente"
    (forense del contenido propio) filtran por pipeline_recoleccion.tipo."""
    partes = []
    refs = []
    if tipo != "cliente":
        try:
            refs = [f.get("handle") for f in (json.loads(job.get("referentes_propuestos") or "{}") or {}).get("fiables", [])]
        except json.JSONDecodeError:
            refs = []
        if refs:
            partes.append("<REFERENTES aprobados>" + ", ".join(refs) + "</REFERENTES>")
    sin_material = []
    for fila in job.get("recoleccion") or []:
        if tipo and (fila.get("tipo") or "referente") != tipo:
            continue
        material = (fila.get("material") or "").strip()
        handle = fila.get("handle", "?")
        if not material:
            sin_material.append(handle)
            continue
        partes.append(
            f'<MATERIAL tipo="organico" referente="{handle}" plataforma="{fila.get("plataforma", "instagram")}">\n'
            f"  captura: recolección pipeline (manual/JEV), fila #{fila.get('id', '?')} creada {fila.get('created_at', 's/f')}\n"
            + (f"  perfil: {fila.get('url')}\n" if fila.get("url") else "")
            + f"  posts:\n{material}\n</MATERIAL>"
        )
    bruto = (job.get("material_bruto") or "").strip()
    if job.get("material_ready") == 1 and bruto:
        partes.append(f'<MATERIAL tipo="bruto" referente="cliente">\n{bruto}\n</MATERIAL>')
    if sin_material:
        partes.append(f"[AVISO] Filas de recolección SIN material (van como huecos): {', '.join(sin_material)}")
    return "\n\n".join(partes)


def bloque_ficha(job: dict, extra: list | None = None) -> str:
    f = job.get("ficha") or {}
    lineas = [f"{k}: {f.get(k, '')}" for k in ["nicho", "strategy", "voz", "diferenciador", "historia", "preferencias", "experiencia"]]
    if f.get("canales"):
        lineas.append(f"canales: {f.get('canales')}")
    # tips aprobados de la forense de cliente (experiencia propia) — solo llegan si están aprobados
    if f.get("experiencia_tips"):
        lineas.append(f"experiencia_tips (aprobados — hooks/cuerpos/temas/ctas que YA le funcionan): {f.get('experiencia_tips')}")
    if extra:
        lineas.extend(extra)
    return "<FICHA>" + "\n".join(lineas) + "</FICHA>"


def bloque_ponderaciones(job: dict) -> str:
    """<INPUT tipo="ponderaciones"> del redactor (etapas redaccion y reescritura) — contrato v1:
    la fórmula confirmada MANDA. El worker sirve los DATOS en job.ponderaciones
    {estado, mezcla_cliente, formula_final, nicho[], performance[], comunidad[], ofertas[]} y el
    runner monta el bloque aquí (los <INPUT>/<MATERIAL> los compone el runner, no el worker).
    Cada fila usa su peso vigente (peso_manual si no es NULL, si no peso_propuesto)."""
    pond = job.get("ponderaciones")
    if isinstance(pond, str):  # compatibilidad: si algún día el worker sirve el bloque ya montado
        return pond if pond.lstrip().startswith("<INPUT") else f'<INPUT tipo="ponderaciones">{pond}</INPUT>'
    if not isinstance(pond, dict) or not pond:
        return ""
    lineas = []
    if pond.get("formula_final"):
        lineas.append("FÓRMULA FINAL: " + str(pond["formula_final"]))
    try:
        mezcla = float(pond.get("mezcla_cliente"))
    except (TypeError, ValueError):
        mezcla = None
    if mezcla is not None:
        lineas.append(f"MEZCLA: cliente {mezcla:g} · nicho {max(0.0, 1 - mezcla):g}")

    def _peso(fila: dict) -> str:
        for clave in ("peso_manual", "peso_propuesto", "peso"):
            v = fila.get(clave)
            if isinstance(v, (int, float)):
                return f"{v:g}"
        return "s/p"

    def _taxa(celda) -> str:
        if not isinstance(celda, dict):
            return "SIN DATOS"
        return str(celda.get("tipo") or "").strip() or "SIN DATOS"

    def _tema(fila) -> str:
        # el payload del worker sirve el texto del tema en `verbatim` (columna única) y en el
        # POST del runner viaja en `texto` — se aceptan las dos formas
        celda = fila.get("tema") if isinstance(fila.get("tema"), dict) else {}
        for clave in ("texto", "verbatim"):
            v = str(celda.get(clave) or "").strip()
            if v:
                return v
        return str(celda.get("grupo_tema") or "").strip() or "SIN DATOS"

    for fila in pond.get("nicho") or []:
        if not isinstance(fila, dict):
            continue
        lineas.append(f"[nicho] {fila.get('fila') or '?'} · peso {_peso(fila)} · hook {_taxa(fila.get('hook'))} "
                      f"· tema {_tema(fila)} · cta {_taxa(fila.get('cta'))}")
    for fila in pond.get("performance") or []:
        if not isinstance(fila, dict):
            continue
        lineas.append(f"[cliente] {fila.get('fila') or fila.get('ref') or '?'} · peso {_peso(fila)} · hook {_taxa(fila.get('hook'))} "
                      f"· tema {_tema(fila)} · cta {_taxa(fila.get('cta'))}")
    for fila in pond.get("comunidad") or []:
        if not isinstance(fila, dict):
            continue
        lineas.append(f"[comunidad] {fila.get('fila') or '?'} · {fila.get('menciones', '?')} menciones "
                      f"({fila.get('fuente') or 'comentario'}) · peso {_peso(fila)}")
    for oferta in pond.get("ofertas") or []:
        if not isinstance(oferta, dict):
            continue
        lineas.append(f"[oferta] {oferta.get('orden', '?')} · {oferta.get('nombre') or '?'} · peso {_peso(oferta)}"
                      + (f" · etapa {oferta.get('etapa')}" if oferta.get("etapa") else ""))
    return '<INPUT tipo="ponderaciones">' + "\n".join(lineas) + "</INPUT>"


def ponderaciones_para_job(data: dict) -> dict:
    """Job.ponderaciones tal como lo sirve el worker (DATO) — usado por el dry-run para simular
    el pipeline-queue tras confirmar. Filas con peso vigente = peso_propuesto (sin manuales).
    `formula_final` no se simula aquí: la compone el worker (única implementación, worker.js
    componFormulaFinal) desde las mitades + mezcla + pesos — el runner ya no la compone.
    En producción el bloque del redactor lleva además la línea FÓRMULA FINAL del worker."""
    return {
        "estado": "confirmada",
        "mezcla_cliente": data.get("mezcla_propuesta"),
        "nicho": data.get("matriz_nicho") or [],
        "performance": data.get("performance") or [],
        "comunidad": data.get("comunidad") or [],
        "ofertas": data.get("ofertas") or [],
    }


def compone_usuario(stage: str, job: dict) -> str:
    """Mensaje user del LLM según la etapa (los prompts definen los bloques)."""
    if stage in ("recoleccion", "informe"):
        partes = [bloque_material(job, "referente")]
        # la demanda destilada de la audiencia pondera en el informe (si existe)
        if job.get("audiencia_demanda"):
            partes.append(f'<AUDIENCIA>{job["audiencia_demanda"]}</AUDIENCIA>')
        return "\n\n".join(partes)
    if stage == "audiencia":
        aud = job.get("audiencia") or {}
        senales = aud.get("senales") or []
        lineas = []
        for i, x in enumerate(senales, 1):
            autor = x.get("autor") or "?"
            extra = ", ".join([p for p in [f"{x.get('likes')} likes" if x.get("likes") else "", (x.get("publicado_ts") or "")[:10]] if p])
            lineas.append(f'  [S{i}] {autor}{" (" + extra + ")" if extra else ""}: "{x.get("texto", "")}"')
        partes = [
            bloque_ficha(job),
            f'<AUDIENCIA total="{aud.get("total", len(senales))}">\n' + "\n".join(lineas) + "\n</AUDIENCIA>",
        ]
        if job.get("audiencia_demanda"):
            partes.append(f'<DEMANDA_ANTERIOR>{job.get("audiencia_demanda")}</DEMANDA_ANTERIOR>')
        return "\n\n".join(partes)
    if stage == "forense_cliente":
        return "\n\n".join([
            bloque_ficha(job),
            f"<INFORME_NICHO>{job.get('nicho_informe') or ''}</INFORME_NICHO>",
            bloque_material(job, "cliente"),
        ])
    if stage == "perfil":
        partes = [bloque_ficha(job),
                  f"<STYLE_PROPOSAL>{job.get('style_proposal') or ''}</STYLE_PROPOSAL>",
                  f"<MATERIAL_CLIENTE>{(job.get('material_bruto') or '') if job.get('material_ready') == 1 else ''}</MATERIAL_CLIENTE>"]
        return "\n\n".join(partes)
    if stage == "playbook":
        return f"<INFORME>{job.get('nicho_informe') or ''}</INFORME>"
    if stage == "estrategia":
        partes = [f"<CALL_TRANSCRIPT>{job.get('call_transcript') or ''}</CALL_TRANSCRIPT>",
                  f"<ANA_FORM>{job.get('ana_form') or ''}</ANA_FORM>",
                  f"<FICHA_STRATEGY>{(job.get('ficha') or {}).get('strategy', '')}</FICHA_STRATEGY>"]
        return "\n\n".join(partes)
    if stage == "ponderaciones":
        # bloques del contrato v1: ficha (con onboarding), informe, forense del cliente,
        # audiencia y estrategia confirmada. El prompt espera <FORENSE_CLIENTE> (nombre exacto).
        onboarding = [f"call_transcript: {job.get('call_transcript') or ''}",
                      f"ana_form: {job.get('ana_form') or ''}",
                      f"notas: {job.get('onb_notas') or ''}"]
        estrategia = (f"medios: {job.get('estrategia_medios') or 'SIN DATOS'} · "
                      f"funnel: {job.get('estrategia_funnel') or 'SIN DATOS'}")
        return "\n\n".join([
            bloque_ficha(job, extra=onboarding),
            f"<INFORME>{job.get('nicho_informe') or 'SIN DATOS'}</INFORME>",
            f"<FORENSE_CLIENTE>{job.get('forense_cliente') or 'SIN DATOS (la forense de sus vídeos no llegó al job)'}</FORENSE_CLIENTE>",
            f"<AUDIENCIA>{job.get('audiencia_demanda') or 'SIN DATOS (sin señales de audiencia)'}</AUDIENCIA>",
            f"<ESTRATEGIA>{estrategia}</ESTRATEGIA>",
        ])
    if stage == "redaccion":
        partes = [
            f'<INPUT tipo="ficha">{bloque_ficha(job)}</INPUT>',
            f'<INPUT tipo="informe-exito">{job.get("nicho_informe") or ""}</INPUT>',
            f'<INPUT tipo="skill-nicho">playbook validado: {job.get("playbook") or ""}</INPUT>',
            f'<INPUT tipo="objetivo">estrategia confirmada — medios: {job.get("estrategia_medios") or "NO CONSTA"} · funnel: {job.get("estrategia_funnel") or "NO CONSTA"}</INPUT>',
            f'<INPUT tipo="logistica">client_id {job.get("id")} · cliente {job.get("name")} (slug {job.get("slug")}) · nota del gestor en piezas: ver ficha</INPUT>',
        ]
        # «Qué pide tu audiencia»: la demanda documentada pondera por encima — prioridad de temas
        if job.get("audiencia_demanda"):
            partes.append(f'<INPUT tipo="audiencia">{job.get("audiencia_demanda")}</INPUT>')
        # v2 ponderaciones (2026-10-09): la fórmula de la quincena MANDA (hook/tema/CTA por pieza
        # y mezcla cliente↔nicho) — el worker la sirve como job.ponderaciones (DATO)
        bloque_pond = bloque_ponderaciones(job)
        if bloque_pond:
            partes.append(bloque_pond)
        skill = job.get("_skill_copy")  # relleno por el llamador si existe el fichero
        if skill:
            partes.insert(2, f'<INPUT tipo="skill-copy">{skill}</INPUT>')
        return "\n\n".join(partes)
    if stage == "yt_recoleccion":
        # misma materia prima que el informe reels: filas de recolección + material bruto;
        # el material de YouTube viaja como filas [Y*] (recolección F1 / captura manual / JEV)
        return "\n\n".join([
            bloque_ficha(job),
            bloque_material(job),
            "[CONTEXTO] Etapa YouTube long (PLAN-YOUTUBE-LARGO F1/F2): el material de YouTube viaja como "
            "filas [Y*] — fecha, duracion, vistas, edad_semanas, vistas_semana, likes, comentarios | "
            '"título" @canal. Sin filas [Y*] ni material de YouTube en esta ejecución, la regla de oro del '
            "prompt manda playbook vacío + huecos: no rellenar con conocimiento general.",
        ])
    if stage == "yt_redaccion":
        partes = [
            f'<INPUT tipo="ficha">{bloque_ficha(job)}</INPUT>',
            f'<INPUT tipo="playbook-yt">{job.get("yt_playbook") or ""}</INPUT>',
            f'<INPUT tipo="informe-exito">{job.get("nicho_informe") or ""}</INPUT>',
            f'<INPUT tipo="logistica">client_id {job.get("id")} · cliente {job.get("name")} (slug {job.get("slug")}) · kw_default {job.get("kw_default") or "NO CONSTA"} · pack: cuántos longs y días, ver logística del cliente</INPUT>',
        ]
        skill = job.get("_skill_copy")  # relleno por el llamador si existe el fichero
        if skill:
            partes.insert(3, f'<INPUT tipo="skill-copy">{skill}</INPUT>')
        return "\n\n".join(partes)
    if stage == "ficha":
        # circuito de arranque: el onboarding (venta/form/web/equipo) + la ficha actual como
        # contexto; el prompt exige la regla de oro (NO CONSTA cuando no conste).
        f = job.get("ficha") or {}
        partes = ["<MATERIAL tipo=\"ficha_actual\">" + "\n".join(
            f"{k}: {f.get(k, '')}" for k in ["nicho", "strategy", "voz", "diferenciador", "historia", "preferencias", "experiencia"]
        ) + "</MATERIAL>"]
        if job.get("call_transcript"):
            partes.append(f'<MATERIAL tipo="venta">{job.get("call_transcript")}</MATERIAL>')
        if job.get("ana_form"):
            partes.append(f'<MATERIAL tipo="ana_form">{job.get("ana_form")}</MATERIAL>')
        if job.get("investigacion"):
            partes.append(f'<MATERIAL tipo="equipo">investigación/notas aportadas por el equipo — {job.get("investigacion")}</MATERIAL>')
        if job.get("onb_notas"):
            partes.append(f'<MATERIAL tipo="equipo">notas de redacción — {job.get("onb_notas")}</MATERIAL>')
        if job.get("web"):
            partes.append(f'<MATERIAL tipo="web">URL de la marca: {job.get("web")}</MATERIAL>')
        if job.get("_web_fetch"):
            partes.append(f'<MATERIAL tipo="web_fetch">texto leído de la web de la marca:\n{job.get("_web_fetch")}</MATERIAL>')
        partes.append("[CONTEXTO] Propón valor para las cajas vacías/débiles y NO CONSTA en las que no consten: el aplicar del equipo solo rellena cajas vacías. Esta ejecución no tiene herramientas de búsqueda: rige la regla de oro.")
        return "\n\n".join(partes)
    if stage == "referentes":
        # el investigador espera su bloque <FICHA> con los campos de su contrato.
        f = job.get("ficha") or {}
        partes = ["<FICHA>\n" + "\n".join([
            "nicho: " + str(f.get("nicho") or ""),
            "que_vende: " + str(f.get("diferenciador") or ""),
            "a_quien_ayuda: " + str(f.get("preferencias") or ""),
            "estrategia: " + str(f.get("strategy") or ""),
            "referentes_cliente: " + str(job.get("investigacion") or "")[:3000],
        ]) + "\n</FICHA>"]
        if job.get("web"):
            partes.append(f'<MATERIAL tipo="web">URL de la marca: {job.get("web")}</MATERIAL>')
        partes.append("[CONTEXTO] Esta ejecución NO dispone de herramientas de búsqueda web: aplica el MODO SIN BÚSQUEDA (candidatos marcados «candidato por verificar — sin búsqueda» en `razon` y declarado en `nota`); el equipo edita y aprueba antes de usar.")
        return "\n\n".join(partes)
    return ""


PROMPT_FICHEROS = {
    "informe": "PROMPT-AGENTE-ANALISIS.md",
    "forense_cliente": "PROMPT-AGENTE-FORENSE-CLIENTE.md",
    "audiencia": "PROMPT-AGENTE-AUDIENCIA.md",
    "perfil": "PROMPT-ETAPA-PERFIL.md",
    "playbook": "PROMPT-ETAPA-PLAYBOOK.md",
    "estrategia": "PROMPT-ETAPA-ESTRATEGIA.md",
    "ponderaciones": "PROMPT-ETAPA-PONDERACIONES.md",
    "redaccion": "PROMPT-AGENTE-REDACCTOR.md",
    "yt_recoleccion": "PROMPT-AGENTE-INVESTIGADOR-YT.md",
    "yt_redaccion": "PROMPT-AGENTE-REDACCION-YT.md",
    "ficha": "PROMPT-AGENTE-FICHA.md",
    "referentes": "PROMPT-AGENTE-INVESTIGADOR.md",
}


def resolver_prompt_dir(prompt_dir: str) -> str | None:
    """PROMPT_DIR si existe; si no, fallback local al repo (dry-run sin /srv montado)."""
    if os.path.isdir(prompt_dir):
        return prompt_dir
    local = os.path.normpath(os.path.join(os.path.dirname(__file__), "..", "..", "..", "negocio", "sistema-contenido-marcas"))
    if os.path.isdir(local):
        return local
    return None


def cargar_prompt(prompt_dir: str, stage: str) -> str:
    ruta = os.path.join(prompt_dir, PROMPT_FICHEROS[stage])
    if not os.path.isfile(ruta):
        raise RuntimeError(f"prompt de etapa no encontrado: {ruta} (PROMPT_DIR={prompt_dir})")
    with open(ruta, encoding="utf-8") as f:
        return f.read()


def skill_copy_si_existe(prompt_dir: str, slug: str) -> str | None:
    ruta = os.path.join(prompt_dir, f"skill-copy-{slug}.md")
    if os.path.isfile(ruta):
        with open(ruta, encoding="utf-8") as f:
            return f.read()
    return None


# ---------- LLM (OpenAI-compatible) ----------

def llamar_llm(base: str, key: str, model: str, system: str, user: str,
               simulada: str | None = None) -> str:
    """1 llamada chat/completions con 1 reintento simple. Devuelve el texto de la respuesta."""
    if simulada is not None:
        return simulada
    url = base.rstrip("/") + "/chat/completions"
    payload = {
        "model": model,
        "temperature": 0.7,  # moderada: creatividad controlada con contratos estrictos de salida
        "max_tokens": 8192,  # el informe con piezas[] (11 apartados × N piezas) supera el default de 4096
        "messages": [{"role": "system", "content": system}, {"role": "user", "content": user}],
    }
    ultimo = "sin intento"
    for intento in range(LLM_REINTENTOS):
        st, data = http_json_bearer(url, method="POST", token=key, body=payload, timeout=LLM_TIMEOUT)
        if st == 200 and isinstance(data, dict):
            try:
                texto = data["choices"][0]["message"]["content"]
                if isinstance(texto, str) and texto.strip():
                    return texto
                ultimo = f"respuesta sin content utilizable (status 200): {str(data)[:200]}"
            except (KeyError, IndexError, TypeError) as e:
                ultimo = f"shape de respuesta inesperado: {e} — {str(data)[:200]}"
        else:
            ultimo = f"status {st} del LLM — revisa AGENT_API_BASE/AGENT_API_KEY/AGENT_MODEL"
        log(f"[WARN] intento {intento + 1}/{LLM_REINTENTOS} falló: {ultimo}")
    raise RuntimeError(f"LLM sin respuesta utilizable tras {LLM_REINTENTOS} intentos: {ultimo}")


# http_json del patrón casa lleva X-API-KEY (hooks del portal); el LLM necesita Bearer — variante aparte

def http_json_bearer(url: str, method: str = "GET", token: str | None = None,
                     body: dict | None = None, timeout: int = HTTP_TIMEOUT):
    req = urllib.request.Request(url, method=method)
    if token:
        req.add_header("Authorization", f"Bearer {token}")
    req.add_header("Accept", "application/json")
    data = None
    if body is not None:
        data = json.dumps(body, ensure_ascii=False).encode("utf-8")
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


# ---------- fixture demo (dry-run) ----------

FIXTURE_JOB = {
    "id": 1, "name": "Laura Demo", "slug": "laura",
    "pipeline_status": "recoleccion", "pipeline_note": "",
    "ficha": {
        "nicho": "entrenamiento online · mujeres 40-55", "strategy": "capta por IG en frío; plan de 12 semanas a 390 €",
        "voz": "directa, sin humo, «no es gimnasio ni milagros: fuerza y constancia»",
        "diferenciador": "yo misma pasé la menopausia entrenando", "historia": "entrenadora, 40+, compite en fuerza",
        "preferencias": "reels cara a cámara, serie «mito del lunes», IG", "experiencia": "reels de mitos >100k vistas",
    },
    "referentes_propuestos": '{"fiables":[{"handle":"@fuerza40real","nombre":"F40"},{"handle":"@menopausiaenforma","nombre":"MEN"},{"handle":"@entrenafuerte50","nombre":"EF50"}],"mapa":[]}',
    "material_bruto": "Captura manual de @laura: su reel «mito del lunes» tiene 210k vistas; comentarios piden plan de fuerza.",
    "material_ready": 1,
    "recoleccion": [
        {"id": 1, "handle": "@fuerza40real", "estado": "hecha", "created_at": "2026-09-30 10:00", "tipo": "referente",
         "material": '[O1] fecha=2026-09-12, views=310000, likes=18000, comments=1200 | "Nadie te dice que a los 45 tu entrenamiento de treintañera te está lesionando…"'},
        {"id": 2, "handle": "@menopausiaenforma", "estado": "hecha", "created_at": "2026-09-30 10:05", "tipo": "referente",
         "material": '[O2] fecha=2026-09-20, views=150000, likes=9200, comments=810 | "Deja de hacer cardio en ayunas si tienes 48 años…"'},
        {"id": 7, "handle": "@entrenafuerte50", "estado": "hecha", "created_at": "2026-09-30 10:10", "tipo": "referente",
         "material": '[O3] fecha=2026-09-25, views=98000, likes=5100, comments=430 | "Si a los 50 te duele la espalda al levantarte, no es la cama: es cómo cargas…"'},
        {"id": 5, "handle": "@laura.demo", "estado": "hecha", "created_at": "2026-10-07 09:00", "tipo": "cliente",
         "material": '[C1] url=https://instagram.com/reel/demo1, fecha=2026-08-10, formato=reel, views=42000, likes=2600, comments=180 | titulo: "El error que casi todas cometen con la sentadilla" | guion: "No es tu rodilla, es tu cadera. Pruébalo conmigo en una pierna… y ahora mete la pelvis. Diez segundos y ya lo notas. Guárdalo para tu próximo entrenamiento."'},
        {"id": 6, "handle": "@laura.demo", "estado": "hecha", "created_at": "2026-10-07 09:01", "tipo": "cliente",
         "material": "[C2] url=https://instagram.com/reel/demo2, fecha=2026-09-01, formato=reel, views=18500, likes=900, comments=60 | titulo: \"Tres ejercicios para la cadera\"  (sin transcripción — top por fórmula sin guion, el fixture lo declara en huecos)"},
    ],
    "audiencia": {"total": 3, "senales": [
        {"autor": "@laura_fan", "likes": 4, "publicado_ts": "2026-10-01", "texto": "¿Y si me duele la rodilla al hacer sentadillas?"},
        {"autor": "@otra_user", "likes": 0, "publicado_ts": "2026-09-30", "texto": "Haz un vídeo de la sentadilla búlgara por favor"},
        {"autor": "@tercera", "likes": 1, "publicado_ts": "2026-09-29", "texto": "¿Sirve si voy a clases presenciales?"},
    ]},
    "audiencia_demanda": "",
    "call_transcript": "«…yo ahora mismo solo Instagram. La venta es por DM: me escriben, les mando el link de una llamada y cierro ahí mi plan de 12 semanas, 390 euros. En ads no estoy metida.»",
    "ana_form": "Objetivo: llenar 5 plazas del plan. No menciona inversión ni más canales.",
    "style_proposal": "Reel cara a cámara, luz natural, energía alta sin gritar; cortes secos.",
    "nicho_informe": "", "perfil_cliente": "", "playbook": "",
    "estrategia_medios": "", "estrategia_funnel": "", "estrategia_estado": "", "kw_default": "entrenamiento menopausia",
    "ficha_estado": "", "referentes_estado": "", "web": "https://ejemplo-laura.demo", "investigacion": "", "onb_notas": "",
}

# respuestas LLM simuladas por etapa (lo mínimo para recorrer el ciclo del fixture)
FIXTURE_LLM = {
    "ficha": {"nicho": "Fuerza y movilidad para mujeres 40-55 — plan de 12 semanas (fixture)",
              "voz": "Directa, de tú, imperativos cortos; «sin humo ni milagros» (dicho en la call)",
              "diferenciador": "NO CONSTA", "historia": "NO CONSTA", "preferencias": "NO CONSTA",
              "experiencia": "NO CONSTA", "strategy": "NO CONSTA", "contacto": "NO CONSTA", "notas": "NO CONSTA"},
    "referentes": {"fiables": [
        {"handle": "@fuerza40real", "nombre": "Fuerza 40+", "razon": "ya citado en el material del nicho; candidato por verificar — sin búsqueda en esta ejecución"},
        {"handle": "@menopausiaenforma", "nombre": "Menopausia en forma", "razon": "candidato por verificar — sin búsqueda en esta ejecución"},
        {"handle": "@entrenafuerte50", "nombre": "Entrena Fuerte 50", "razon": "candidato por verificar — sin búsqueda en esta ejecución"}],
        "mapa": [{"handle": "@fuerza40real", "nombre": "Fuerza 40+"}, {"handle": "@menopausiaenforma", "nombre": "Menopausia en forma"}],
        "nota": "Candidatos de conocimiento general — esta ejecución no dispone de búsqueda; verificar en recolección (fixture demo)."},
    "audiencia": {
        "material": {"captura": "3 comentarios (fixture) del 29-09 al 01-10; 3 útiles.", "avisos": ""},
        "senales": [
            {"ref": "[S1]", "tipo": "pregunta", "tema": "adaptar con dolor de rodilla", "autor": "@laura_fan", "cita": "¿Y si me duele la rodilla al hacer sentadillas?"},
            {"ref": "[S2]", "tipo": "peticion", "tema": "vídeo sentadilla búlgara", "autor": "@otra_user", "cita": "Haz un vídeo de la sentadilla búlgara por favor"},
            {"ref": "[S3]", "tipo": "objecion", "tema": "solape con clases presenciales", "autor": "@tercera", "cita": "¿Sirve si voy a clases presenciales?"},
        ],
        "demanda": [
            {"tema": "Ejercicios adaptados con molestias (rodilla)", "tipo": "serie", "menciones": 1, "citas": ["[S1]"], "por_que": "señal única — provisional: pregunta clara sobre adaptación.", "uso_sugerido": "serie"},
            {"tema": "Vídeo de la sentadilla búlgara", "tipo": "contenido", "menciones": 1, "citas": ["[S2]"], "por_que": "petición explícita; no está cubierto.", "uso_sugerido": "pieza"},
        ],
        "objeciones": [{"objecion": "«¿sirve si ya voy a clases?» — solape con presencial", "menciones": 1, "citas": ["[S3]"], "respuesta_sugerida": "Pieza educar mostrando el extra de planificación del plan online."}],
        "temas_emergentes": [{"tema": "Adaptación a molestias", "menciones": 1, "senal": "señal única — provisional (fixture)."}],
        "ponderacion": "La demanda cruza con el miedo de compra: entrar con serie de adaptación y resolver el solape con clases en el cierre de las convertir ([S1] [S3]).",
        "huecos": ["Fixtures: universo de 3 señales por diseño."],
    },
    "forense_cliente": {
        "material": {"captura": "JEV 2026-10-07 (fixture): universo de 2 piezas de @laura.demo + 1 transcripción.", "avisos": "[C2] sin transcripción."},
        "metricas": {"universo": "2 piezas; views 42.000 y 18.500; mediana 30.250.", "top": "[C1] 42.000 (score ≈ 0,075).", "criterio": "IG T3.3 (likes+3×comments)/views con piso mediana; 1 transcripción recibida (fixture) — [C2] top por views sin guion → huecos."},
        "videos": [{"ref": "[C1]", "url": "https://instagram.com/reel/demo1", "titulo": "El error que casi todas cometen con la sentadilla",
                    "metricas": "42.000 views · 2.600 likes · 180 comments",
                    "intro": "0-2 s: alumna de espaldas en sentadilla; rótulo «no es tu rodilla» ([C1] visual).",
                    "hook": {"tipo": "H-03 · Coste / error revelado", "verbatim": "«No es tu rodilla, es tu cadera.»", "mecanica": "Reencuadre del culpable en 6 palabras, 2ª persona.", "como_se_ve": "Cara a cámara + corte a la alumna; texto en pantalla.", "veredicto": "fuerte"},
                    "time_to_value": "[00:04] — primer valor con la prueba en una pierna.",
                    "estructura_guion": {"tipo": "S-13 · Mito→Verdad→Aplicación", "beats": ["[00:00] culpable falso", "[00:04] prueba en una pierna", "[00:12] ajuste de pelvis", "[00:24] CTA"], "re_hooks": "Re-hook en [00:12]."},
                    "distribucion_valor": "Dosis escalonada rápida; todo el valor en el primer tercio.",
                    "autoridad": "Demo con la alumna real en sesión ([C1]).",
                    "why_should_see": "Alumna 40+ que ya culpó a la rodilla sin resultado ([C1]).",
                    "edicion": {"ritmo_cortes": "5 cortes en 24 s", "texto_pantalla": "hook 0-4 s; «pelvis» [00:12]", "broll": "detalle de pies y pelvis", "subtitulos": "sí ES"},
                    "cta": {"tipo": "C-02 · Guardado", "verbatim": "«Guárdalo para tu próximo entrenamiento»", "momento": "final"},
                    "destino_cta": "SIN DATOS (caption sin link).", "elementos_estrategia": "Ninguno visible.",
                    "tiene": ["hook de reencuadre con culpable falso", "time-to-value de 4 s", "demo con alumna = autoridad sin decirla"],
                    "falta": ["sin CTA de serie para enganchar el siguiente vídeo"]}],
        "tips": {"hooks": ["Abrir reencuadrando el culpable («no es X, es Y») — fuente: [C1]"],
                 "cuerpos": ["Culpable falso → prueba en cámara → ajuste accionable → CTA — fuente: [C1]"],
                 "temas": ["Errores de técnica con culpable falso en alumnas 40+ — fuente: [C1]"],
                 "ctas": ["Guardado tras entregar el valor (C-02) — fuente: [C1]"],
                 "autoridad": ["Sesión real con alumna como prueba, sin presentarse — fuente: [C1]"],
                 "explainers": []},
        "huecos": ["[C2] es top por views pero llegó sin transcripción — pedir su guion para desglosarla.", "Con 1 vídeo transcrito los patrones son señal única — provisional (fixture)."]},
    "informe": {"material": {"captura": "Save2Skill manual, 2026-09-30", "avisos": ""},
                "piezas": [{"ref": "[O1]", "url": "https://instagram.com/reel/demo", "metricas": "310000 views",
                            "intro": "0-2 s: alumna cargando la barra; rótulo «no es tu edad» ([O1] visual).",
                            "hook": {"tipo": "H-05 · Verdad inesperada", "verbatim": "«Nadie te dice que…»", "mecanica": "Mito-verdad 2.ª persona.", "como_se_ve": "Cara a cámara + texto en pantalla.", "veredicto": "fuerte"},
                            "time_to_value": "[00:06] — primer valor con el mecanismo.",
                            "estructura_guion": {"tipo": "S-13 · Mito→Verdad→Aplicación", "beats": ["[00:00] mito", "[00:06] mecanismo", "[00:18] mini-plan", "[00:42] CTA"], "re_hooks": "Re-hook en [00:18]."},
                            "distribucion_valor": "Dosis escalonadas; payoff completo en el primer tercio.",
                            "autoridad": "Demostración con clientas reales.", "why_should_see": "Mujer 40+ que ya entrena con molestias.",
                            "edicion": {"ritmo_cortes": "rápido 10 s; medio después", "texto_pantalla": "hook + palabras clave", "broll": "inserts de barra", "subtitulos": "sí ES"},
                            "cta": {"tipo": "C-02 · Guardado", "verbatim": "«Guárdalo…»", "momento": "final"},
                            "destino_cta": "SIN DATOS", "elementos_estrategia": "Ninguno visible.",
                            "tiene": ["hook mito-verdad", "valor escalonado"], "falta": ["destino medible del CTA"]}],
                "diagnostico": {"deseo_dominante": "fuerza sin lesionarse", "awareness": "3 de 5 — comparan soluciones [O2]",
                                "sofisticacion": "3 de 5 — mecanismo gana a claim plana [O1]", "evidencia": "[O1] [O2]"},
                "estructuras": [{"nombre": "Mito → mecanismo → mini-plan", "esqueleto": "proclamación → mecanismo → pasos → CTA",
                                 "ejemplo_verbatim": "«Nadie te dice que…»", "fuentes": "[O1] [O2]"}],
                "destilado": {"reglas": "abre desmontando creencia [O1]", "angulos": "edad falsa culpable [O1]",
                              "hooks": "«nadie te dice que…» [O1]", "temas": "fuerza en menopausia [O1] [O2]",
                              "tabues": "SIN DATOS SUFICIENTES"},
                "perfiles": [{"handle": "@fuerza40real", "voz": "directa", "formato": "reel", "angulos": "mito edad", "frecuencia": "NO CONSTA"},
                             {"handle": "@menopausiaenforma", "voz": "didáctica", "formato": "reel", "angulos": "cardio", "frecuencia": "NO CONSTA"}],
                "huecos": []},
    "perfil": {"voz": "Directa, de tú, imperativos cortos (declarado en ficha + material_bruto).",
               "tono": "Coloquial enérgico con disciplina (declarado: «directa, sin humo»).",
               "muletillas": ["«sin excusa ni historia»"], "estructuras": [{"nombre": "Contra-lo-que-crees", "como_suena": "niega creencia y aterriza en hábito"}],
               "temas": ["fuerza y constancia (ficha)"], "tabues": ["promesas de milagro (ficha.voz)"], "huecos": []},
    "playbook": {"temas": ["La edad como falsa culpable — fuente: destilado.angulos [O1]"],
                 "series": [{"nombre": "El mito del X", "jugada": "una creencia desmontada por semana", "fuente": "estructura «Mito → mecanismo» [O1] [O2]"}],
                 "hooks": ["«nadie te dice que…» — fuente: destilado.hooks [O1]"],
                 "ctas": ["guardar/comentar (awareness 3) — fuente: diagnostico.awareness [O2]"],
                 "cuerpos": ["proclamación → mecanismo 2-3 frases → pasos → CTA suave — fuente: estructura «Mito → mecanismo»"],
                 "huecos": []},
    "estrategia": {"medios": ["Instagram"],
                   "funnel": "TIPO DE FUNNEL: orgánico IG → DM → llamada de cierre (dijo: «me escriben, les mando el link de una llamada»).\nMAIN OFFER: plan 12 semanas 390 € · INVERSIÓN PUB: NO CONSTA como gasto (dijo: «en ads no estoy metida») · CRM: NO CONSTA · ETAPAS: IG → DM → llamada · HUECOS: sin CRM ni ads.\nREPARTO: educar 60% · entretener 20% · conectar 10% · convertir 10% [PROPUESTA]",
                   "huecos": ["CRM: preguntar en onboarding.", "REPARTO [PROPUESTA]: validar su mezcla real de contenido en el primer seguimiento."]},
    # ponderaciones (contrato v1, 2026-10-09): el LLM emite SOLO tipos/grupos/textos — estados,
    # pesos y fórmula final los calcula el runner (procesa_ponderaciones). Fixture calibrado para
    # ejercitar el clasificador: 3 referentes (hook/CTA compartidos + familia con ángulo repetido),
    # 2 ofertas, mezcla 0.6, performance con [C2] SIN DATOS (no pondera) y comunidad por menciones.
    "ponderaciones": {
        "matriz_nicho": [
            {"fila": "@fuerza40real", "ref": "[O1]", "titulo": "Nadie te dice que a los 45 tu entrenamiento de treintañera te está lesionando",
             "hook": {"tipo": "H-05 · Verdad inesperada", "verbatim": "«Nadie te dice que a los 45 tu entrenamiento de treintañera te está lesionando»"},
             "tema": {"texto": "Entrenamiento de treintañera que lesiona a los 45", "grupo_tema": "Rutinas heredadas que ya no encajan", "angulo": "programa de otra edad aplicado a los 45"},
             "cta": {"tipo": "C-02 · Guardado", "verbatim": "«Guárdalo para tu próximo entrenamiento»"}},
            {"fila": "@menopausiaenforma", "ref": "[O2]", "titulo": "Deja de hacer cardio en ayunas si tienes 48 años",
             "hook": {"tipo": "H-05 · Verdad inesperada", "verbatim": "«Nadie te dice que el cardio en ayunas a los 48 te resta fuerza»"},
             "tema": {"texto": "Cardio en ayunas heredado de los 30", "grupo_tema": "Rutinas heredadas que ya no encajan", "angulo": "programa de otra edad aplicado a los 45"},
             "cta": {"tipo": "C-01 · Comenta palabra", "verbatim": "«Comenta AYUNAS y te mando la guía»"}},
            {"fila": "@entrenafuerte50", "ref": "[O3]", "titulo": "Si a los 50 te duele la espalda al levantarte, no es la cama",
             "hook": {"tipo": "H-07 · Identificación/dolor", "verbatim": "«Si a los 50 te duele la espalda al levantarte…»"},
             "tema": {"texto": "Dolor de espalda al entrenar fuerza", "grupo_tema": "Adaptar cargas con molestias", "angulo": "carga ajustada al dolor"},
             "cta": {"tipo": "C-02 · Guardado", "verbatim": "«Guárdalo y pruébalo esta semana»"}},
        ],
        "performance": [
            {"fila": "[C1]", "ref": "[C1]", "titulo": "El error que casi todas cometen con la sentadilla", "metrica": "42.000 views · 2.600 likes · 180 comments",
             "hook": {"tipo": "H-03 · Coste / error revelado", "verbatim": "«No es tu rodilla, es tu cadera»"},
             "tema": {"texto": "Culpable falso de un dolor (rodilla → cadera)", "grupo_tema": "Técnica y dolor", "angulo": "reencuadre del culpable"},
             "cta": {"tipo": "C-02 · Guardado", "verbatim": "«Guárdalo para tu próximo entrenamiento»"}},
            {"fila": "[C2]", "ref": "[C2]", "titulo": "Tres ejercicios para la cadera", "metrica": "18.500 views · 900 likes · 60 comments (top por views, llegó sin transcripción)",
             "hook": {"tipo": "SIN DATOS", "verbatim": ""},
             "tema": {"texto": "Tres ejercicios para la cadera", "grupo_tema": "SIN DATOS", "angulo": ""},
             "cta": {"tipo": "SIN DATOS", "verbatim": ""}},
        ],
        "comunidad": [
            {"fila": "Ejercicios adaptados con molestias (rodilla)", "fuente": "comentario", "verbatim": "¿Y si me duele la rodilla al hacer sentadillas?", "menciones": 1},
            {"fila": "Vídeo de la sentadilla búlgara", "fuente": "comentario", "verbatim": "Haz un vídeo de la sentadilla búlgara por favor", "menciones": 1},
        ],
        "ofertas": [
            {"orden": 1, "nombre": "Plan de 12 semanas (390 €)", "descripcion": "Programa online de fuerza y movilidad; cierre por DM → llamada.", "fuente": "transcript"},
            {"orden": 2, "nombre": "Guía de rodillas (lead magnet)", "descripcion": "Guía para captar DMs y subir al plan.", "fuente": "ana_form"},
        ],
        "mezcla_propuesta": 0.6,
        "formula_cliente": "Hook de error revelado de su top [C1] (42.000 views) + tema de la demanda más repetida (adaptación con molestias) + CTA de guardado, hacia la oferta 1.",
        "formula_nicho": "Hook de verdad inesperada compartido por @fuerza40real y @menopausiaenforma + familia «rutinas heredadas que ya no encajan» + CTA de guardado (C-02) en dos referentes.",
        "huecos": ["[C2] llega sin transcripción → SIN DATOS en performance: no pondera (provisional por título).",
                   "DMs sin ingesta (fase 2): comunidad solo con comentarios."],
    },
    "redaccion": {"diagnostico": "awareness 3 · sofisticación 3 · jugada: mechanism propio · REPARTO [PROPUESTA] 60/20/10/10 sobre 10 piezas de la quincena → educar 6 · entretener 2 · conectar 1 · convertir 1 (redondeo: mayor resto primero); muestra del fixture: 1 educar + 1 entretener",
                  "client_id": 1,
                  "pieces": [
                      {"day": "2026-10-01", "title": "A los 45 no necesitas motivación. Necesitas esto.", "stage": "educar",
                       "hook_tipo": "H-05 · Verdad inesperada", "cta_tipo": "C-02 · Guardado",
                       "tema": "La motivación no es sistema: mecanismo propio", "accion_estrategia": "",
                       "why": "Apertura de quincena, sin conversión dura.", "bullets": ["la motivación no es sistema", "qué cambia a los 40", "mínimo viable"],
                       "script": "Si llevas meses esperando tener ganas, te digo algo incómodo: las ganas no vienen…", "format": "reel",
                       "caption": "Las ganas no vienen. El sistema sí se construye.",
                       "razones": {"hook": "anti-creencia del informe [O1] (mito → mecanismo): promete mecanismo, no ánimo.",
                                   "tema": "mecanismo propio de la ficha — pieza 1 de las 6 educar del REPARTO (60%); prepara las conectar/convertir del final.",
                                   "tono": "directa y sin humo, voz del perfil; sin skill-copy en el fixture.",
                                   "cta": "guardar/seguir (CTA fija de educar): el link/DM solo va en las convertir del funnel (DM → llamada)."}},
                      {"day": "2026-10-02", "title": "El ejercicio que tus rodillas agradecen a los 50", "stage": "entretener",
                       "hook_tipo": "H-07 · Identificación/dolor", "cta_tipo": "C-01 · Comenta palabra",
                       "tema": "El ejercicio que las rodillas agradecen", "accion_estrategia": "Ninguna oferta: etapa entretener del REPARTO — el micro-reto vive en comentarios.",
                       "why": "Mini-reto visual (entretener según el REPARTO [PROPUESTA]): demo que invita a probar — sin conversión dura.",
                       "bullets": ["rodillas y edad", "el ejercicio", "progresión"], "script": "Tus rodillas no fallan por la edad…", "format": "reel",
                       "caption": "Rodillas fuertes sin milagros. ¿Cuántos segundos aguantas en la última? Cuéntamelo en comentarios.",
                       "razones": {"hook": "patrón «nadie te dice que…» del material [O1]: demo jugable que invita a probar en casa.",
                                   "tema": "entretener con mini-reto — 1 de las 2 entretener del REPARTO (20%); el patrón sale del playbook, cero invención.",
                                   "tono": "enérgico y directo, coherente con el perfil; sin skill-copy en el fixture.",
                                   "cta": "comentar/reaccionar (CTA fija de entretener): el micro-reto en comentarios, sin pedir venta."}},
                  ]},
    "yt_recoleccion": {
        "metricas": {"universo_videos": 2,
                     "piso_nicho": "mediana vistas/semana = 17.750 (2 longs [Y1] [Y2] — universo pequeño: provisional)",
                     "por_referente": [{"handle": "@fuerza40real", "videos_analizados": 2,
                                        "p90_vistas_semana": "p75 = 30.833 (solo 2 longs: percentil frágil)"}],
                     "criterio": "top = vistas/semana ≥ max(p90 del referente, mediana del nicho); con universo de 2, top = ≥ mediana y se marca provisional"},
        "temas": [{"tema": "Entrenamiento guiado follow-along para 40+", "por_que": "el long con mejor ritmo de vistas/semana del universo es un follow-along", "fuente": "[Y1] @fuerza40real"}],
        "titulos": [{"formato": "promesa + duración explícita", "regla": "40-55 caracteres, número concreto de minutos, cero clickbait genérico",
                     "ejemplos_verbatim": ["Entrenamiento de fuerza completo para mujeres 40+ (síguelo conmigo)"], "fuente": "[Y1]"}],
        "duraciones": [{"rango": "8-12 min", "senyal": "el long de 11:42 rinde 6,6× más vistas/semana que el de 18:05 ([Y1] vs [Y2]) — señal débil con 2 vídeos, provisional", "fuente": "[Y1] [Y2]"}],
        "retencion": [{"estructura": "follow-along por bloques cronometrados", "detalle": "duración declarada en el título; retención real sin medir", "fuente": "[Y1] @fuerza40real", "confianza": "hipótesis"}],
        "cta_midroll": [],
        "huecos": ["Universo de 2 longs: pedir la recolección F1 con 20-30 longs por referente antes de cerrar el playbook",
                   "cta_midroll vacío: sin descripciones ni comentarios capturados (scraping JEV pendiente)"]},
    "yt_redaccion": {
        "diagnostico": "awareness 3 · sofisticación 3 · jugada: follow-along propio · duración objetivo: 8-12 min (playbook) · avisos: ninguno",
        "client_id": 1,
        "pieces": [
            {"day": "2026-10-05", "title": "La rutina de 12 minutos que arregló mis rodillas a los 45", "stage": "educar",
             "why": "Tema follow-along del playbook YT ([Y1]); apertura de pack sin conversión dura.",
             "bullets": ["por qué duelen las rodillas a los 40", "la rutina de 12 minutos", "progresar sin dolor la semana que viene"],
             "script": "[BLOQUE 0 · HOOK 0:00-0:30 — palabra por palabra]\nSi tus rodillas llevan meses pidiéndote tregua cada vez que bajas las escaleras, esto es para ti…\n[BLOQUE 1 · Por qué duelen las rodillas a los 40 (~0:30-2:30)]\n- la edad no es la causa: carga sin fuerza que la sostenga\n[CTA blando 1 · ~2:00] Guarda esto para el jueves.\n[SHORT 1 · 2:10-2:45]\nMomento «no es la edad» con la demo de la escalera.\n[BLOQUE final · CTA final]\n- el link de la descripción lleva al plan completo",
             "format": "yt_long",
             "caption": "Rutina de rodillas para mujeres de 40 y 50 años sin equipo\n\nDoce minutos, cuatro movimientos y una progresión semanal.\n\n[LINK-ATRIBUCION] Aquí tienes el plan completo.",
             "titulo_b": "A los 45 tus rodillas no fallan por la edad. Fallan por esto.",
             "capitulos": "00:00 Gancho\n00:30 Por qué duelen las rodillas a los 40\n02:30 La rutina de 12 minutos",
             "tags": ["rodillas 40", "dolor rodillas mujeres", "entrenamiento menopausia", "rutina rodillas sin equipo"],
             "thumbnail": "señalando la rodilla, gesto «aquí está el problema»; texto: «NO ES LA EDAD»",
             "shorts": [{"n": 1, "titulo": "No es la edad: es esto", "hook": "Bajas las escaleras y te duelen las rodillas. Todos te dicen que es la edad. Mienten.", "rango": "2:10-2:45", "cta": "Guarda esto para tu próxima subida de escaleras."}]},
        ]},
    # feedback-escritor (2026-10-03): respuesta LLM simulada de la reescritura — UNA pieza,
    # MISMA day que la original (contrato de reescritura), razones citando el feedback.
    "reescritura": {"diagnostico": "reescritura id=77 · feedback aplicado: CTA única + tono bajado en la segunda frase",
                    "client_id": 1,
                    "pieces": [
                        {"day": "2026-10-01", "title": "A los 45 no necesitas motivación. Necesitas esto.", "stage": "educar",
                         "hook_tipo": "H-05 · Verdad inesperada", "cta_tipo": "C-02 · Guardado",
                         "tema": "La motivación no es sistema: mecanismo propio", "accion_estrategia": "",
                         "why": "Reescrita por feedback del gestor: misma day, cierre reescrito sin segundo ask.",
                         "bullets": ["la motivación no es sistema", "qué cambia a los 40", "mínimo viable"],
                         "script": "Si llevas meses esperando tener ganas, te digo algo incómodo: las ganas no vienen. Nadie se levanta un martes con ganas de sentadillas. Lo que sí puedes construir es un sistema que no dependa de las ganas…",
                         "format": "reel",
                         "caption": "Las ganas no vienen. El sistema sí se construye.\n\nGuarda esto para tu próximo martes sin energía.",
                         "razones": {"hook": "se mantiene: el patrón anti-creencia [O1] es el de mejor retención (aprendizaje forense).",
                                     "tema": "misma pieza y day (2026-10-01) — el feedback solo pide tono y CTA, no reubica la pieza.",
                                     "tono": "segunda frase bajada de intensidad como pide el feedback del gestor.",
                                     "cta": "guardar/seguir, UNA sola acción (aprendizaje guion: las CTAs dobles rinden menos)"}},
                    ]},
}


# ---------- núcleo: una etapa ----------

def ejecutar_etapa(stage: str, job: dict, cfg: dict, prompt_dir: str, simulada_llm: dict | None):
    """Ejecuta UNA etapa y devuelve el body a postear. Lanza RuntimeError en fallo LLM/validación."""
    cliente = job["id"]
    if stage == "recoleccion":
        # el avance recolección→informe lo decide el runner: con material listo ejecuta el análisis
        listo = job.get("material_ready") == 1 or (
            (job.get("recoleccion") or []) and all((f.get("material") or "").strip() for f in job["recoleccion"]))
        if not listo:
            return None  # skip esperando material (no es error)
        # con material listo: si hay señales de audiencia, la etapa es `audiencia` (clasifica y
        # pondera la demanda); si no, directo al informe como siempre
        tiene_senales = bool((job.get("audiencia") or {}).get("senales"))
        stage = "audiencia" if tiene_senales else "informe"
    # circuito de arranque (2026-10-02): con propuesta ya pendiente de aprobación en /admin,
    # la etapa NO se repite (el estado se queda hasta que se aplique o descarte).
    if stage == "ficha" and (job.get("ficha_estado") or "") == "propuesta":
        return None
    if stage == "referentes" and (job.get("referentes_estado") or "") == "propuesta":
        return None
    if stage == "ponderaciones":
        if (job.get("estrategia_estado") or "") != "confirmada":
            # gate (contrato v1): la máquina solo pasa a 'ponderaciones' tras confirmar la estrategia
            # en /admin; sin confirmación la etapa NO corre (el estado se queda esperando).
            return None
        pond_prev = job.get("ponderaciones")
        if isinstance(pond_prev, dict) and pond_prev.get("estado") == "propuesta":
            # propuesta ya pendiente de confirmar en la pestaña (patrón de los guards de ficha/
            # referentes/forense): la etapa NO se repite — sin esto el runner re-llamaría al LLM
            # en cada tick mientras el gate sigue abierto.
            return None
    if stage == "audiencia":
        if not ((job.get("audiencia") or {}).get("senales") or []):
            # sin señales (comentarios por leer/cuenta sin conectar): se omite y avanza al informe
            return {"client_id": cliente, "stage": "audiencia",
                    "data": {"omitida": True, "motivo": "sin señales de audiencia todavía (comentarios por leer o cuenta sin conectar)"}}
    if stage == "forense_cliente":
        if (job.get("forense_cliente_estado") or "") == "propuesta":
            return None  # propuesta pendiente de aprobación en la ficha (gate — el estado no avanza)
        filas_cli = [f for f in (job.get("recoleccion") or []) if (f.get("tipo") or "referente") == "cliente"]
        if not filas_cli:
            # sin contenido propio declarado (ficha.canales vacía): la etapa se omite y avanza
            return {"client_id": cliente, "stage": "forense_cliente",
                    "data": {"omitida": True, "motivo": "sin filas de contenido propio (canales vacíos en la ficha) — la etapa se omite"}}
        if not any((f.get("material") or "").strip() for f in filas_cli):
            return None  # skip esperando el material del cliente (JEV o manual; no es error)
    if stage == "ficha" and not simulada_llm:
        # presencia digital: si el onboarding trae URL, se lee la web (best-effort) como material
        job = dict(job)
        job["_web_fetch"] = fetch_web_texto(job.get("web") or "")
    system = cargar_prompt(prompt_dir, stage)
    if stage in ("redaccion", "yt_redaccion"):
        job = dict(job)
        job["_skill_copy"] = skill_copy_si_existe(prompt_dir, job.get("slug", ""))
        if job["_skill_copy"]:
            log(f"[SKILL] skill-copy-{job.get('slug')}.md encontrada — se incluye como bloque")
    user = compone_usuario(stage, job)
    log(f"[LLM] etapa={stage} model={cfg['model']} prompt={os.path.basename(PROMPT_FICHEROS[stage])} user={len(user)} chars")
    simulada = simulada_llm.get(stage) if simulada_llm else None
    if simulada is not None:
        data = simulada  # dry-run: respuesta LLM ya simulada como objeto — sin llamada ni parseo
    else:
        texto = llamar_llm(cfg["base"], cfg["key"], cfg["model"], system, user)
        data = extraer_json(texto)
        if data is None or not isinstance(data, dict):
            raise RuntimeError("la respuesta del LLM no contiene un objeto JSON parseable")
    if stage == "ficha":
        data = limpia_ficha(data)  # fuera NO CONSTA/vacíos antes de validar y postear
    if stage == "redaccion":
        fallo = valida_redaccion(data, cliente)
    elif stage == "yt_redaccion":
        fallo = valida_yt_redaccion(data, cliente)
    else:
        fallo = VALIDADORES[stage](data)
    if fallo:
        raise RuntimeError(f"JSON fuera de contrato: {fallo}")
    log(f"[JSON] contrato de {stage} OK ({len(json.dumps(data))} bytes)")
    if stage == "ponderaciones":
        # CLASIFICADOR DETERMINISTA (contrato v1): después del LLM y antes del POST — jamás el LLM.
        data = procesa_ponderaciones(data)
        log("[PONDERACIONES] " + " · ".join(
            f"{f.get('fila')}={f.get('estado')}({f.get('peso_propuesto')})" for f in (data.get("matriz_nicho") or [])))
        log("[PONDERACIONES] la fórmula final la compone el worker (única implementación) desde las mitades + mezcla + pesos")
    stage_post = "pieces" if stage in ("redaccion", "yt_redaccion") else stage
    data_out = {"pieces": data["pieces"]} if stage in ("redaccion", "yt_redaccion") else data
    return {"client_id": cliente, "stage": stage_post, "data": data_out}


# ---------- feedback-escritor (2026-10-03): reescritura de UNA pieza con feedback ----------

def compone_reescritura(job: dict) -> str:
    """Mensaje user del LLM para UNA reescritura: mismo prompt maestro que la redacción
    (PROMPT-AGENTE-REDACCTOR.md) + aprendizajes del cliente + pieza actual + feedback."""
    reesc = job.get("reescritura") or {}
    pieza = reesc.get("pieza") or {}
    partes = [
        '<INPUT tipo="ficha">' + bloque_ficha(job) + '</INPUT>',
        f'<INPUT tipo="informe-exito">{job.get("nicho_informe") or ""}</INPUT>',
        f'<INPUT tipo="skill-nicho">playbook validado: {job.get("playbook") or ""}</INPUT>',
        f'<INPUT tipo="objetivo">estrategia confirmada — medios: {job.get("estrategia_medios") or "NO CONSTA"} · funnel: {job.get("estrategia_funnel") or "NO CONSTA"}</INPUT>',
    ]
    if job.get("audiencia_demanda"):
        partes.append(f'<INPUT tipo="audiencia">{job.get("audiencia_demanda")}</INPUT>')
    # v2 ponderaciones: la reescritura también recibe la fórmula vigente (el prompt v2 gobierna
    # los dos modos; sin bloque, la pieza reescrita no podría declarar los 4 campos del contrato)
    bloque_pond = bloque_ponderaciones(job)
    if bloque_pond:
        partes.append(bloque_pond)
    skill = job.get("_skill_copy")
    if skill:
        partes.append(f'<INPUT tipo="skill-copy">{skill}</INPUT>')
    # logistica: el prompt maestro exige client_id (si falta el bloque, escribiría <CLIENT_ID_D1>
    # y valida_redaccion lo rechazaría — lo cazó el verificador; misma solución que la redacción)
    partes.append(
        f'<INPUT tipo="logistica">client_id {job.get("id")} · cliente {job.get("name")} '
        f'(slug {job.get("slug")}) · reescritura por feedback del gestor</INPUT>'
    )
    aps = job.get("aprendizajes") or []
    if aps:
        lineas = "\n".join(f'- [{a.get("tipo", "?")}] {a.get("texto", "")} ({a.get("created_at", "s/f")})' for a in aps)
        partes.append(
            f'<INPUT tipo="aprendizajes">memoria del cliente — últimos {len(aps)} aprendizajes (feedback de la mesa '
            f"[guion] y veredictos validados de la forense [forense]). OBLIGATORIO respetarlos:\n{lineas}</INPUT>"
        )
    partes.append('<INPUT tipo="pieza_actual">' + json.dumps(pieza, ensure_ascii=False) + '</INPUT>')
    partes.append(f'<INPUT tipo="feedback_gestor">{reesc.get("feedback") or ""}</INPUT>')
    partes.append(
        '[CONTEXTO] REESCRITURA (feedback-escritor): reescribe SOLO esta pieza aplicando el feedback del gestor. '
        f'Devuelves {{"client_id": {job.get("id")}, "pieces": [UNA pieza]}} con las 8 claves + razones. La day es OBLIGATORIAMENTE '
        f'la misma ({pieza.get("day", "?")}) — la pieza ocupa su día, misma quincena, no se reubica. El stage puede '
        'cambiar si el feedback lo pide; si no, respeta el REPARTO de la estrategia y los aprendizajes. '
        'Cero invención: solo ficha + informe + playbook + estrategia + aprendizajes.'
    )
    return "\n\n".join(partes)


def valida_reescritura(d: dict, client_id: int, day_original: str | None) -> str | None:
    """Contrato de la reescritura: el de la redacción + EXACTAMENTE 1 pieza + misma day (misma quincena)."""
    fallo = valida_redaccion(d, client_id)
    if fallo:
        return fallo
    piezas = d.get("pieces") or []
    if len(piezas) != 1:
        return f"reescritura: se espera EXACTAMENTE 1 pieza (llegan {len(piezas)})"
    if day_original and str(piezas[0].get("day")) != str(day_original):
        return f"reescritura: day obligatoria {day_original} — la pieza no se reubica (llegó {piezas[0].get('day')!r})"
    return None


def ejecutar_reescritura(job: dict, cfg: dict, prompt_dir: str, cf_key: str | None, cf_base: str) -> bool:
    """UNA reescritura completa: LLM → valida contrato → POST stage='pieces' reescritura:true
    (vuelve a 'pendiente', gate de mesa; el worker NO avanza la máquina) → POST
    /api/hooks/aprendizaje-ok (aplicada=1). Devuelve True si cerró su ciclo."""
    cliente = job["id"]
    reesc = job.get("reescritura") or {}
    pieza = reesc.get("pieza") or {}
    log(f"[REESCRITURA] job={cliente} pieza={pieza.get('id', '?')} day={pieza.get('day', '?')} · "
        f"reescritura id={reesc.get('id')} · feedback={len(reesc.get('feedback') or '')} chars")
    job = dict(job)
    job["_skill_copy"] = skill_copy_si_existe(prompt_dir, job.get("slug", ""))
    system = cargar_prompt(prompt_dir, "redaccion")
    user = compone_reescritura(job)
    log(f"[LLM] etapa=reescritura model={cfg['model']} prompt=PROMPT-AGENTE-REDACCTOR.md user={len(user)} chars")
    try:
        texto = llamar_llm(cfg["base"], cfg["key"], cfg["model"], system, user)
        data = extraer_json(texto)
        if data is None or not isinstance(data, dict):
            raise RuntimeError("la respuesta del LLM no contiene un objeto JSON parseable")
    except (RuntimeError, OSError) as e:
        log(f"[ERROR] reescritura job {cliente}: {e}")
        http_json(f"{cf_base}/api/hooks/pipeline-result", method="POST", api_key=cf_key,
                  body={"client_id": cliente, "stage": "error", "data": {"message": f"reescritura: {str(e)[:1900]}"}})
        return False
    fallo = valida_reescritura(data, cliente, pieza.get("day"))
    if fallo:
        log(f"[ERROR] {fallo}")
        http_json(f"{cf_base}/api/hooks/pipeline-result", method="POST", api_key=cf_key,
                  body={"client_id": cliente, "stage": "error", "data": {"message": str(fallo)[:2000]}})
        return False
    log(f"[JSON] contrato de reescritura OK ({len(json.dumps(data))} bytes)")
    # idempotencia: re-GET — si esta reescritura ya no está pendiente, otra pasada la hizo
    st3, cola3 = http_json(f"{cf_base}/api/hooks/pipeline-queue", api_key=cf_key)
    if st3 == 200 and isinstance(cola3, dict):
        actual = next((j2 for j2 in cola3.get("jobs") or [] if j2.get("id") == cliente), None)
        pend = (actual or {}).get("reescritura") or {}
        if not pend.get("pendientes") or pend.get("id") != reesc.get("id"):
            log(f"[SKIP] la reescritura {reesc.get('id')} ya no está pendiente — NO repito")
            return True
    st4, resp = http_json(f"{cf_base}/api/hooks/pipeline-result", method="POST", api_key=cf_key,
                          body={"client_id": cliente, "stage": "pieces", "reescritura": True,
                                "data": {"pieces": data["pieces"]}})
    if st4 != 200 or not resp:
        log(f"[ERROR] pipeline-result respondió {st4} — {str(resp)[:300]}")
        return False
    log(f"[PORTAL] pieza reescrita subida (stage=pieces) → review_status='pendiente', de nuevo en la mesa")
    st5, _ = http_json(f"{cf_base}/api/hooks/aprendizaje-ok", method="POST", api_key=cf_key,
                       body={"id": reesc.get("id")})
    if st5 != 200:
        log(f"[WARN] aprendizaje-ok respondió {st5} — la reescritura se aplicó pero la cola sigue abierta (reintento con idempotencia)")
        return False
    log(f"[PORTAL] aprendizaje {reesc.get('id')} marcado aplicada=1 — cola cerrada")
    return True


def main() -> int:
    ap = argparse.ArgumentParser(description="Runner del pipeline de análisis (dry-run por defecto).")
    ap.add_argument("--apply", action="store_true", help="ciclo real: 1 etapa contra portal + LLM (por defecto solo planifica con fixture)")
    ap.add_argument("--dry-run", action="store_true", help="explícito: fixture demo + plan, sin llamar a nada (es el comportamiento por defecto)")
    args = ap.parse_args()
    if args.apply and args.dry_run:
        log("[ERROR] --apply y --dry-run son excluyentes")
        return 1
    aplicar = bool(args.apply)

    # patrón casa: flock exclusivo — si otra pasada está en curso, no duplicar etapas
    lock_fd = open(LOCK_FILE, "w")
    try:
        fcntl.flock(lock_fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except BlockingIOError:
        log("[SKIP] otra instancia de cf-pipeline está corriendo (flock activo) — salgo")
        return 0

    cf_base = os.environ.get("CF_BASE_URL", DEFAULT_CF_BASE).rstrip("/")
    agent_base = (os.environ.get("AGENT_API_BASE") or "").rstrip("/")
    agent_key = os.environ.get("AGENT_API_KEY") or ""
    model = os.environ.get("AGENT_MODEL") or ""
    prompt_dir = os.environ.get("PROMPT_DIR", DEFAULT_PROMPT_DIR)
    jev = os.environ.get("JEV_ENABLED", "").strip().lower() in ("1", "true", "yes")
    cf_key = os.environ.get("CF_API_KEY") or None

    if aplicar:
        faltan = [n for n, v in [("CF_API_KEY", cf_key), ("AGENT_API_BASE", agent_base),
                                 ("AGENT_API_KEY", agent_key), ("AGENT_MODEL", model)] if not v]
        if faltan:
            log(f"[ERROR] faltan env para --apply: {', '.join(faltan)}")
            return 1
        if not os.path.isdir(prompt_dir):
            log(f"[ERROR] PROMPT_DIR no existe: {prompt_dir} — copia allí los prompts (know-how/contentflow/prompts)")
            return 1

    if not aplicar:
        # ---- DRY-RUN: recorre el ciclo completo con fixture, sin llamar a nada ----
        dir_efectivo = resolver_prompt_dir(prompt_dir)
        if dir_efectivo:
            log(f"[FIXTURE] demo integrado: job Laura (id 1) + respuestas LLM simuladas — sin portal ni LLM")
            log(f"[FIXTURE] prompts leídos de: {dir_efectivo}{' (fallback local; en casa: ' + prompt_dir + ')' if dir_efectivo != prompt_dir else ''}")
            prompt_dir = dir_efectivo
        else:
            log(f"[FIXTURE] demo integrado: job Laura (id 1) + respuestas LLM simuladas — sin portal ni LLM")
            log(f"[WARN] PROMPT_DIR no existe ({prompt_dir}) ni fallback local: el ciclo fallará en cargar_prompt (así se ve el fallo)")
        job = dict(FIXTURE_JOB)
        estados = ["ficha", "referentes", "recoleccion", "informe", "forense_cliente", "perfil", "playbook", "estrategia", "ponderaciones", "redaccion"]
        total_post = 0
        ejecutadas = []  # etapas reales (no estados): alimenta el [RESUMEN] final
        for estado in estados:
            job["pipeline_status"] = estado
            log(f"\n[CICLO] pipeline_status={estado}")
            if estado == "recoleccion" and jev:
                log(f"  [JEV] JEV_ENABLED activo: el lanzador JEV real (externo) consume GET /api/hooks/recoleccion-queue y entrega por POST /api/hooks/recoleccion-material — STUB aquí (llega con el pilotaje); nada se encola desde el runner")
                continue
            if estado == "recoleccion":
                log("  [MATERIAL] material_ready=1 y 3/3 referentes con material → el runner ejecuta el informe (y después el forense de cliente)")
            try:
                body = ejecutar_etapa(estado, job, {"base": agent_base, "key": agent_key, "model": model},
                                      prompt_dir, simulada_llm=FIXTURE_LLM)
            except (RuntimeError, OSError) as e:
                log(f"  [ERROR] {e}")
                log(f'  [POST] POST {cf_base}/api/hooks/pipeline-result {{"client_id": 1, "stage": "error", "data": {{"message": "…"}}}} (el estado NO avanza)')
                continue
            if body is None:
                log("  [SKIP] sin material listo — se espera (no marca error)")
                continue
            total_post += 1
            ejecutadas.append(body["stage"] if body["stage"] != "pieces" else estado)
            resumen = json.dumps(body["data"], ensure_ascii=False)
            log(f"  [VALIDA] contrato de {body['stage']} OK")
            log(f"  [POST] POST {cf_base}/api/hooks/pipeline-result {{client_id: {body['client_id']}, stage: '{body['stage']}'}} · data={resumen[:180]}{'…' if len(resumen) > 180 else ''}")
            if body["stage"] == "informe":
                job["nicho_informe"] = json.dumps(body["data"], ensure_ascii=False)  # como haría el worker
            elif body["stage"] == "perfil":
                job["perfil_cliente"] = json.dumps(body["data"], ensure_ascii=False)
            elif body["stage"] == "playbook":
                job["playbook"] = json.dumps(body["data"], ensure_ascii=False)
            elif body["stage"] == "estrategia":
                job["estrategia_medios"] = json.dumps(body["data"]["medios"], ensure_ascii=False)
                job["estrategia_funnel"] = body["data"]["funnel"]
                job["estrategia_estado"] = "propuesta"
                log("  [GATE] en real: la estrategia queda PROPUESTA hasta que Pablo la confirma en /admin — al confirmar, la máquina pasa a 'ponderaciones' (simulado: confirmada)")
                job["estrategia_estado"] = "confirmada"
            elif body["stage"] == "ponderaciones":
                # el worker guarda la propuesta, compone LA fórmula final (única implementación) y
                # sirve mezcla + fórmula + filas (peso vigente) en job.ponderaciones
                job["ponderaciones"] = dict(ponderaciones_para_job(body["data"]), estado="propuesta")
                log("  [PONDERACIONES] clasificador determinista + peso por fila compuestos por el runner; la fórmula final la compone el worker (el LLM no emite nada de esto)")
                log("  [GATE] en real: la 1ª vez la máquina SE QUEDA en 'ponderaciones' (botón «Revisar y confirmar ponderaciones»); con formula_ts previo se auto-confirma; al confirmar pasa a 'redaccion' (simulado: confirmada)")
                if ejecutar_etapa("ponderaciones", job, {"base": agent_base, "key": agent_key, "model": model},
                                  prompt_dir, simulada_llm=FIXTURE_LLM) is None:
                    log("  [SKIP] otra pasada con la propuesta aún pendiente → el guard NO repite la etapa (no quema LLM en cada tick)")
                job["ponderaciones"]["estado"] = "confirmada"
                log('  [EFECTO] filas vigentes + mezcla viajan en el job (y en real también la formula_final del worker) → la redacción las recibe como <INPUT tipo="ponderaciones">')
            elif body["stage"] == "ficha":
                job["ficha_estado"] = "propuesta"
                log("  [GATE] en real: clients.ficha_propuesta pendiente de tu aprobación en /admin — al aplicarla el worker encadena a 'referentes' (simulado: aplicada)")
                job["ficha_estado"] = "confirmada"
            elif body["stage"] == "audiencia":
                job["audiencia_demanda"] = json.dumps(body["data"], ensure_ascii=False)  # como haría el worker
                log("  [EFECTO] la demanda destilada viaja ya en el job (informe y redacción la reciben)")
            elif body["stage"] == "forense_cliente":
                job["forense_cliente_estado"] = "propuesta"
                log("  [GATE] en real: clients.forense_cliente queda en PROPUESTA — al aprobar los tips en la ficha el worker avanza a 'perfil' (simulado: aprobada)")
                job["forense_cliente_estado"] = "aprobada"
            elif body["stage"] == "referentes":
                job["referentes_estado"] = "propuesta"
                log("  [GATE] en real: Referentes en /admin pendientes de aprobación — al aprobarlos la máquina vuelve a '' y «Analizar» queda disponible")
            elif body["stage"] == "pieces":
                log(f"  [EFECTO] el worker haría el upsert de {len(body['data']['pieces'])} pieza(s) (mismo código que POST /api/admin/pieces) y pasaría a plan_propuesto")

        # ciclo YT (PLAN-YOUTUBE-LARGO F2): mismo patrón una-etapa-por-ciclo sobre los estados
        # yt_* — servidos por el worker desde el build de reparación (ver docstring); el fixture
        # demuestra el ciclo completo. Filas [Y*] demo añadidas SOLO para este ciclo.
        job["recoleccion"] = list(job["recoleccion"]) + [
            {"id": 3, "handle": "@fuerza40real", "estado": "hecha", "created_at": "2026-10-01 09:00",
             "material": '[Y1] fecha=2026-08-20, duracion=11:42, vistas=185000, edad_semanas=6, vistas_semana≈30833, likes=9800, comentarios=610 | "Entrenamiento de fuerza completo para mujeres 40+ (síguelo conmigo)"'},
            {"id": 4, "handle": "@fuerza40real", "estado": "hecha", "created_at": "2026-10-01 09:05",
             "material": '[Y2] fecha=2026-07-30, duracion=18:05, vistas=42000, edad_semanas=9, vistas_semana≈4667, likes=2100, comentarios=310 | "La rutina que salvó mis rodillas a los 50 — 18 minutos, sin equipo"'},
        ]
        for estado in ETAPAS_YT:
            job["pipeline_status"] = estado
            log(f"\n[CICLO-YT] pipeline_status={estado}")
            try:
                body = ejecutar_etapa(estado, job, {"base": agent_base, "key": agent_key, "model": model},
                                      prompt_dir, simulada_llm=FIXTURE_LLM)
            except (RuntimeError, OSError) as e:
                log(f"  [ERROR] {e}")
                log(f'  [POST] POST {cf_base}/api/hooks/pipeline-result {{"client_id": 1, "stage": "error", "data": {{"message": "…"}}}} (el estado NO avanza)')
                continue
            total_post += 1
            ejecutadas.append(body["stage"] if body["stage"] != "pieces" else estado)
            resumen = json.dumps(body["data"], ensure_ascii=False)
            log(f"  [VALIDA] contrato de {body['stage']} OK")
            log(f"  [POST] POST {cf_base}/api/hooks/pipeline-result {{client_id: {body['client_id']}, stage: '{body['stage']}'}} · data={resumen[:180]}{'…' if len(resumen) > 180 else ''}")
            if body["stage"] == "yt_recoleccion":
                job["yt_playbook"] = json.dumps(body["data"], ensure_ascii=False)  # como haría el worker (columna yt_playbook)
            elif body["stage"] == "pieces":
                log(f"  [EFECTO] el worker haría el upsert de {len(body['data']['pieces'])} pieza(s) yt_long (mismo código que POST /api/admin/pieces) y pasaría a plan_propuesto")

        # ciclo REESCRITURA (feedback-escritor 2026-10-03): fixture mínimo del dispatch — compone el
        # prompt de reescritura y valida el contrato con la respuesta simulada, SIN llamar a nada
        # (los POST se muestran, no se envían; así se valida el guardarraíl same-day sin saldo).
        job_reesc = dict(job)
        job_reesc["pipeline_status"] = "plan_propuesto"
        job_reesc["reescritura"] = {
            "pendientes": 1, "id": 77,
            "feedback": "La CTA suena a anuncio (dos asks: guardar y comentar). Cambia el cierre a UNA acción (guardar) y baja el tono de la segunda frase.",
            "pieza": {"id": 101, "day": "2026-10-01", "title": "A los 45 no necesitas motivación. Necesitas esto.",
                      "stage": "educar", "hook_tipo": "H-05 · Verdad inesperada", "cta_tipo": "C-02 · Guardado",
                      "tema": "La motivación no es sistema: mecanismo propio", "accion_estrategia": "",
                      "why": "Apertura de quincena, sin conversión dura.",
                      "bullets": ["la motivación no es sistema", "qué cambia a los 40", "mínimo viable"],
                      "script": "Si llevas meses esperando tener ganas, te digo algo incómodo: las ganas no vienen…",
                      "format": "reel", "caption": "Las ganas no vienen. El sistema sí se construye.",
                      "gestor_nota": "", "video_ref": "CF_0001"},
        }
        job_reesc["aprendizajes"] = [
            {"tipo": "guion", "texto": "Las CTAs dobles (guardar Y comentar) rinden menos que una sola acción.", "created_at": "2026-10-02 10:00"},
            {"tipo": "forense", "texto": "El hook anti-creencia («no necesitas X») es el patrón con mejor retención del nicho [O1].", "created_at": "2026-10-01 12:00"},
        ]
        log("\n[CICLO-REESCRITURA] pipeline_status=plan_propuesto · reescritura pendiente id=77 (feedback del gestor en la mesa)")
        user_reesc = compone_reescritura(job_reesc)
        fallo_reesc = valida_reescritura(FIXTURE_LLM["reescritura"], job_reesc["id"], job_reesc["reescritura"]["pieza"]["day"])
        if fallo_reesc:
            log(f"  [ERROR] {fallo_reesc}")
        else:
            log(f"  [LLM] etapa=reescritura prompt=PROMPT-AGENTE-REDACCTOR.md user={len(user_reesc)} chars (respuesta simulada del fixture)")
            log(f"  [VALIDA] contrato de reescritura OK — 1 pieza, misma day 2026-10-01 (misma quincena), razones citan el feedback")
            log(f"  [POST] POST {cf_base}/api/hooks/pipeline-result {{client_id: 1, stage: 'pieces', reescritura: true, pieces: [la pieza reescrita]}} → review_status='pendiente' (gate de mesa; el worker NO avanza la máquina)")
            log(f"  [POST] POST {cf_base}/api/hooks/aprendizaje-ok {{id: 77}} → aplicada=1 (cola cerrada)")
            total_post += 1
            ejecutadas.append("reescritura")
        log(f"\n[RESUMEN] etapas ejecutadas en el ciclo={total_post}: {' → '.join(ejecutadas)} modo=DRY-RUN "
            f"(usa --apply con las env del portal y del agent-api)")
        return 0

    # ---- APPLY: ciclo real, UNA etapa ----
    st, cola = http_json(f"{cf_base}/api/hooks/pipeline-queue", api_key=cf_key)
    if st != 200 or not isinstance(cola, dict) or not isinstance(cola.get("jobs"), list):
        log(f"[ERROR] pipeline-queue respondió {st} — revisa CF_API_KEY/CF_BASE_URL")
        return 1
    jobs = cola["jobs"]
    if not jobs:
        log("[OK] cola vacía — ningún cliente con etapa activa")
        return 0
    # feedback-escritor (2026-10-03): si algún job trae reescritura pendiente DESPACHABLE,
    # se ejecuta UNA reescritura en vez de la etapa normal de ese job (la cola de reescrituras
    # va primero; en estados de gate la reescritura espera — ver ESTADOS_REESCRITURA).
    reesc_job = next((j2 for j2 in jobs
                      if (j2.get("reescritura") or {}).get("pendientes")
                      and (j2.get("reescritura") or {}).get("pieza")
                      and (j2.get("pipeline_status") or "") in ESTADOS_REESCRITURA), None)
    if reesc_job is not None:
        log(f"[COLA] {len(jobs)} job(s) — reescritura pendiente en id={reesc_job['id']} {reesc_job['name']} "
            f"(estado={reesc_job.get('pipeline_status') or ''}): despacho UNA reescritura")
        ok_r = ejecutar_reescritura(reesc_job, {"base": agent_base, "key": agent_key, "model": model},
                                    prompt_dir, cf_key, cf_base)
        log(f"[RESUMEN] job={reesc_job['id']} etapa=reescritura modo=APPLY "
            f"{'OK (aplicada=1)' if ok_r else 'CON FALLO (revisar log; la cola sigue abierta)'}")
        return 0 if ok_r else 1
    # UNA etapa por ciclo: el primer job ACCIONABLE de la cola. Los jobs parados en
    # un gate (skip: material pendiente, propuesta esperando aprobación en /admin) o
    # bajo el stub JEV ya no bloquean al resto — antes jobs[0] atascaba la cola entera.
    for job in jobs:
        estado = job.get("pipeline_status", "")
        log(f"[COLA] {len(jobs)} job(s) — procesando id={job['id']} {job['name']} en estado={estado}")
        if estado == "recoleccion" and jev:
            log("[JEV] JEV_ENABLED activo: el lanzador JEV real (externo) consume GET /api/hooks/recoleccion-queue y entrega por POST /api/hooks/recoleccion-material — STUB documentado (llega con el pilotaje). Sigo con el siguiente job.")
            continue
        try:
            body = ejecutar_etapa(estado, job, {"base": agent_base, "key": agent_key, "model": model}, prompt_dir, simulada_llm=None)
        except (RuntimeError, OSError) as e:
            log(f"[ERROR] etapa {estado} (job {job['id']}): {e}")
            st2, _ = http_json(f"{cf_base}/api/hooks/pipeline-result", method="POST", api_key=cf_key,
                               body={"client_id": job["id"], "stage": "error", "data": {"message": str(e)[:2000]}})
            log(f"[PORTAL] error registrado (stage=error, estado sin avanzar): POST respondió {st2} — sigo con el siguiente job")
            continue
        if body is None:
            log(f"[SKIP] estado={estado}: sin nada que ejecutar ahora (espera de material, o propuesta pendiente de aprobación en /admin; no es error) — sigo con el siguiente job")
            continue

        # idempotencia: re-GET justo antes del POST — si el estado ya avanzó, otra pasada lo hizo
        st3, cola3 = http_json(f"{cf_base}/api/hooks/pipeline-queue", api_key=cf_key)
        if st3 == 200 and isinstance(cola3, dict):
            actual = next((j for j in cola3.get("jobs") or [] if j.get("id") == job["id"]), None)
            if actual is None:
                log(f"[SKIP] el job {job['id']} ya no está en cola (plan_propuesto o fuera) — el estado avanzó: NO repito")
                continue
            if actual.get("pipeline_status") != estado:
                log(f"[SKIP] el estado del job {job['id']} ya avanzó ({estado} → {actual.get('pipeline_status')}) — NO repito")
                continue

        st4, resp = http_json(f"{cf_base}/api/hooks/pipeline-result", method="POST", api_key=cf_key, body=body)
        if st4 != 200 or not resp:
            log(f"[ERROR] pipeline-result respondió {st4} — {str(resp)[:300]} (portal caído: no intento más jobs este ciclo)")
            return 1
        log(f"[PORTAL] etapa {body['stage']} aplicada → pipeline_status={resp.get('pipeline_status')} (job {job['id']})")
        log(f"[RESUMEN] job={job['id']} etapa={body['stage']} modo=APPLY (idempotente: re-ejecutar sin material nuevo no repite)")
        return 0
    log(f"[OK] ningún job accionable este ciclo ({len(jobs)} en cola, todos en gate/skip)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
