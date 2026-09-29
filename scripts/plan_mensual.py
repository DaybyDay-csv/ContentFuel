#!/usr/bin/env python3
"""plan_mensual.py — motor OPCIONAL del agente redactor (T4.1, Fase D).

Genera el plan MENSUAL de piezas (2 quincenas, ~10 piezas L-V por quincena)
con los campos EXACTOS de la tabla `pieces` (schema.sql:137-153) y el cuerpo
que traga `POST /api/admin/pieces` (upsert por día, src/worker.js:1292-1316):
{client_id, mes, pieces} — solo hay que rellenar `client_id` antes de postear.

Dos modos:
  · DEFAULT (sin --llm): DEMO dry-run — plan ficticio marcado [DEMO], solo
    para validar el pipeline y el esquema. NO es contenido real.
  · --llm: 1 llamada al endpoint OpenAI-compatible (GLM del Gen10) con el
    prompt maestro PROMPT-AGENTE-REDACCTOR.md como system prompt + las
    entradas del cliente. Env obligatorios: GLM_BASE_URL, GLM_API_KEY,
    GLM_MODEL (nunca hardcodeados; si falta uno, error claro y exit 1).

NUNCA sube al portal: la subida la hace Pablo a mano vía /admin
(POST /api/admin/pieces + resyncCal) tras revisar pieza a pieza. Ver
negocio/sistema-contenido-marcas/FASE-D-REDACCION.md.

Estilo de la casa: Python stdlib (cero dependencias), mensajes en español,
errores claros, dry-run por defecto.
"""

import argparse
import calendar
import datetime
import json
import os
import re
import sys
import urllib.error
import urllib.request
from pathlib import Path

# Ruta por defecto del prompt maestro, relativa al proyecto (este fichero está
# en contentflow/repo/portal-contenido/scripts/ → 3 niveles arriba = contentflow/).
def _default_prompt() -> Path:
    try:
        return (Path(__file__).resolve().parents[3]
                / "negocio" / "sistema-contenido-marcas" / "PROMPT-AGENTE-REDACCTOR.md")
    except IndexError:  # copia suelta fuera del árbol (p. ej. /tmp de un servidor)
        return Path("negocio/sistema-contenido-marcas/PROMPT-AGENTE-REDACCTOR.md")


DEFAULT_PROMPT = _default_prompt()

STAGES = ("educar", "entretener", "conectar", "convertir")
# Campos EXACTOS de la tabla pieces que exige la salida (el endpoint traga
# además `staging`; caption es campo de tabla que hoy persiste solo PATCH,
# worker.js:1328-1331 — se incluye igualmente, ver PROMPT-AGENTE-REDACCTOR.md).
CAMPOS_PIEZA = ("day", "title", "stage", "why", "bullets", "script", "format", "caption")
RE_MES = re.compile(r"^\d{4}-(0[1-9]|1[0-2])$")
TEMPERATURA = 0.5  # moderada, en la línea del 0.4 que usa agent-api


# ── utilidades ────────────────────────────────────────────────────────────────

def leer_texto(ruta: Path, etiqueta: str) -> str:
    """Lee un fichero de entrada; error claro si no existe o está vacío."""
    if not ruta.is_file():
        sys.exit(f"ERROR: {etiqueta} no encontrada: {ruta}")
    texto = ruta.read_text(encoding="utf-8").strip()
    if not texto:
        sys.exit(f"ERROR: {etiqueta} está vacía: {ruta}")
    return texto


def dias_lv_del_mes(mes: str):
    """Días L-V del mes `YYYY-MM` como objetos date, en orden."""
    anio, m = int(mes[:4]), int(mes[5:7])
    ultimo = calendar.monthrange(anio, m)[1]
    return [
        datetime.date(anio, m, d)
        for d in range(1, ultimo + 1)
        if datetime.date(anio, m, d).weekday() < 5  # 0-4 = lunes a viernes
    ]


def quincena_de(day: str) -> int:
    """Q1 = días 1-15, Q2 = 16-31 (ciclo quincenal, decisión 30-09)."""
    return 1 if int(day[8:10]) <= 15 else 2


# ── prompt compuesto ─────────────────────────────────────────────────────────

def construir_user_prompt(ficha: str, informe: str, skill_nicho: str,
                          skill_copy: str, mes: str) -> str:
    """Bloques <INPUT> exactamente como los define PROMPT-AGENTE-REDACCTOR.md."""
    bloques = [f'<INPUT tipo="ficha">\n{ficha}\n</INPUT>',
               f'<INPUT tipo="informe-exito">\n{informe}\n</INPUT>']
    if skill_nicho:
        bloques.append(f'<INPUT tipo="skill-nicho">\n{skill_nicho}\n</INPUT>')
    if skill_copy:
        bloques.append(f'<INPUT tipo="skill-copy">\n{skill_copy}\n</INPUT>')
    bloques.append(
        '<INPUT tipo="logistica">\n'
        f"mes objetivo: {mes}\n"
        "client_id: lo fija Pablo al subir vía /admin — no lo inventes ni lo "
        "rellenes; deja el placeholder si el formato lo pide.\n"
        "</INPUT>"
    )
    return "\n\n".join(bloques)


# ── llamada LLM (OpenAI-compatible) ──────────────────────────────────────────

def llamar_llm(base_url: str, api_key: str, model: str, system: str, user: str) -> str:
    """1 llamada a {base_url}/chat/completions con el prompt compuesto."""
    url = base_url.rstrip("/") + "/chat/completions"
    cuerpo = json.dumps({
        "model": model,
        "temperature": TEMPERATURA,
        "messages": [
            {"role": "system", "content": system},
            {"role": "user", "content": user},
        ],
    }).encode("utf-8")
    peticion = urllib.request.Request(
        url, data=cuerpo,
        headers={"Content-Type": "application/json",
                 "Authorization": f"Bearer {api_key}"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(peticion, timeout=300) as r:
            datos = json.loads(r.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        detalle = e.read().decode("utf-8", "replace")[:300]
        sys.exit(f"ERROR: la API respondió {e.code}: {detalle}")
    except urllib.error.URLError as e:
        sys.exit(f"ERROR: no se pudo conectar a {url}: {e.reason}")
    try:
        return datos["choices"][0]["message"]["content"]
    except (KeyError, IndexError, TypeError):
        sys.exit(f"ERROR: respuesta sin choices[0].message.content: {str(datos)[:300]}")


def extraer_json(texto: str):
    """Extrae el primer objeto JSON balanceado del texto (tolera fences ```)."""
    inicio = texto.find("{")
    if inicio == -1:
        sys.exit("ERROR: la salida del LLM no contiene ningún objeto JSON.")
    en_string = escape = False
    for i in range(inicio, len(texto)):
        c = texto[i]
        if en_string:
            if escape:
                escape = False
            elif c == "\\":
                escape = True
            elif c == '"':
                en_string = False
        elif c == '"':
            en_string = True
        elif c == "}":
            fragmento = texto[inicio:i + 1]
            try:
                return json.loads(fragmento)
            except json.JSONDecodeError:
                continue  # llave de un string interior; sigue buscando
    sys.exit("ERROR: no se pudo extraer un objeto JSON válido de la salida del LLM.")


# ── validación (contrasta con schema.sql:137-153 y worker.js:1292-1316) ──────

def validar_plan(plan, mes: str):
    """Devuelve (errores, avisos). Errores ⇒ no se escribe plan.json (exit 1)."""
    errores, avisos = [], []
    if not isinstance(plan, dict):
        return [f"la salida no es un objeto JSON: {type(plan).__name__}"], avisos
    piezas = plan.get("pieces")
    if not isinstance(piezas, list) or not piezas:
        return ["falta 'pieces' o no es un array con contenido"], avisos
    for clave in plan:  # claves extra toleradas (diagnostico, client_id, mes…)
        if clave not in ("pieces", "mes"):
            avisos.append(f"clave extra '{clave}' en la salida (el endpoint la ignora)")
    if "diagnostico" in plan and isinstance(plan["diagnostico"], str) and plan["diagnostico"]:
        avisos.append("diagnostico presente — se imprime para revisión, no va al plan.json")

    vistos, por_quincena, por_stage = set(), {1: 0, 2: 0}, {s: 0 for s in STAGES}
    for i, p in enumerate(piezas, 1):
        tag = f"pieza {i}"
        if not isinstance(p, dict):
            errores.append(f"{tag}: no es un objeto"); continue
        for campo in CAMPOS_PIEZA:
            if campo not in p:
                errores.append(f"{tag}: falta el campo '{campo}'")
        for campo in ("day", "title", "stage", "why", "script", "format", "caption"):
            if campo in p and (not isinstance(p[campo], str) or not p[campo].strip()):
                errores.append(f"{tag}: '{campo}' vacío o no es string")
        # day: formato, mes dado, L-V, sin duplicados (UNIQUE(client_id, day))
        day = p.get("day")
        if isinstance(day, str):
            if not re.match(r"^\d{4}-\d{2}-\d{2}$", day):
                errores.append(f"{tag}: day '{day}' no tiene formato YYYY-MM-DD")
            else:
                if not day.startswith(mes + "-"):
                    errores.append(f"{tag}: day '{day}' no pertenece al mes {mes}")
                try:
                    if datetime.date.fromisoformat(day).weekday() >= 5:
                        errores.append(f"{tag}: day '{day}' no es lunes a viernes")
                except ValueError:
                    errores.append(f"{tag}: day '{day}' no es una fecha real")
                if day in vistos:
                    errores.append(f"{tag}: day duplicado '{day}' (upsert sobrescribiría)")
                vistos.add(day)
                if isinstance(day, str) and re.match(r"^\d{4}-\d{2}-\d{2}$", day):
                    try:
                        por_quincena[quincena_de(day)] += 1
                    except KeyError:
                        pass
        # stage: enum estricto (el endpoint NO valida: hace p.stage || "educar")
        stage = p.get("stage")
        if "stage" in p and stage not in STAGES:
            errores.append(f"{tag}: stage '{stage}' fuera de {'|'.join(STAGES)}")
        elif stage in STAGES:
            por_stage[stage] += 1
        # bullets: array de strings, nunca string (el endpoint hace JSON.stringify)
        bullets = p.get("bullets")
        if "bullets" in p:
            if not isinstance(bullets, list) or not bullets:
                errores.append(f"{tag}: 'bullets' debe ser un array no vacío de strings "
                               "(nunca un string: el endpoint lo serializa tal cual)")
            elif not all(isinstance(b, str) and b.strip() for b in bullets):
                errores.append(f"{tag}: 'bullets' contiene elementos vacíos o no string")
            elif not 3 <= len(bullets) <= 5:
                avisos.append(f"{tag}: {len(bullets)} bullets (el prompt pide 3-5)")

    # reparto razonable: ~10 piezas/quincena (aviso, no error: un plan parcial
    # de pruebas es válido; el DEMO genera el 10/10 exacto)
    for q in (1, 2):
        n = por_quincena[q]
        if n == 0:
            avisos.append(f"Q{q} sin piezas")
        elif not 8 <= n <= 12:
            avisos.append(f"Q{q} tiene {n} piezas (reparto razonable ≈ 10/quincena)")
    if sum(por_quincena.values()) not in (0, 20):
        avisos.append(f"{sum(por_quincena.values())} piezas en total (el plan mensual completo son 20)")
    return errores, avisos


# ── plan DEMO (dry-run por defecto) ──────────────────────────────────────────

DEMO_STAGES = (  # 10 por quincena: sin convertir los 2 primeros días, 1 convertir
    "educar", "entretener", "educar", "conectar", "educar",
    "entretener", "conectar", "educar", "entretener", "convertir",
)
DEMO_WHY = {
    "educar": "DEMO — derriba una creencia del nicho con el mechanism ficticio. Apertura, sin conversión dura.",
    "entretener": "DEMO — pieza ligera para relación y alcance. Sin ask de venta.",
    "conectar": "DEMO — historia vivida del cliente (FICTICIA) que abre conversación en DM.",
    "convertir": "DEMO — cierre de quincena: una sola acción de venta, coste honesto, sin urgencia falsa.",
}
DEMO_SCRIPT = (
    "Esto es un guion DEMO ficticio para validar el pipeline, palabra por palabra. "
    "No es contenido real y no debe grabarse ni publicarse. En una pieza real, aquí "
    "iría el guión hablado de 30-60 segundos, en primera persona, con la voz del "
    "cliente: apertura sin intro, una sola idea, re-hooks cada pocos beats y un "
    "único cierre. Si faltara un dato del cliente, escribiría [POR DEFINIR] y lo "
    "anotaría en el campo why."
)
DEMO_CAPTION = {
    "educar": "DEMO — guarda esto para cuando te pase.\n\n¿Te suena? Cuéntame tu caso en comentarios.",
    "entretener": "DEMO — etiqueta a quien le pase esto 👇",
    "conectar": "DEMO — ¿te ha pasado? Escríbemelo por DM y te cuento.",
    "convertir": "DEMO — si quieres el paso completo, escribe «PLAN» y te mando el enlace. Sin prisa: esto sigue aquí.",
}


def generar_demo(mes: str) -> dict:
    """Plan DEMO determinista: 10 piezas L-V por quincena, todo marcado [DEMO]."""
    piezas = []
    for q, filtro in ((1, lambda d: d.day <= 15), (2, lambda d: d.day >= 16)):
        dias = [d for d in dias_lv_del_mes(mes) if filtro(d)][:10]
        for n, dia in enumerate(dias):
            stage = DEMO_STAGES[n]
            piezas.append({
                "day": dia.isoformat(),
                "title": f"[DEMO] Gancho de prueba {q}.{n + 1} — pieza ficticia de validación",
                "stage": stage,
                "why": DEMO_WHY[stage],
                "bullets": [
                    f"DEMO — punto 1 de la pieza {q}.{n + 1} ({stage})",
                    "DEMO — punto 2 con dato [POR DEFINIR] a cerrar por Pablo",
                    "DEMO — punto 3 de cierre con una sola acción",
                ],
                "script": DEMO_SCRIPT,
                "format": "reel",
                "caption": DEMO_CAPTION[stage],
            })
    return {"mes": mes, "pieces": piezas}


# ── main ─────────────────────────────────────────────────────────────────────

def parse_args(argv=None):
    p = argparse.ArgumentParser(
        description="Motor plan mensual (T4.1): genera piezas con los campos de la tabla pieces. "
                    "Sin --llm genera un plan DEMO (dry-run seguro).",
        epilog="NUNCA sube al portal: la subida es MANUAL de Pablo vía /admin "
               "(POST /api/admin/pieces + resyncCal) tras revisión pieza a pieza. "
               "Ver negocio/sistema-contenido-marcas/FASE-D-REDACCION.md.\n\n"
               "Con --llm lee del entorno: GLM_BASE_URL, GLM_API_KEY, GLM_MODEL "
               "(endpoint OpenAI-compatible; GLM_BASE_URL sin /chat/completions final).",
        formatter_class=argparse.RawDescriptionHelpFormatter,
    )
    p.add_argument("--ficha", required=True, metavar="ARCHIVO.md",
                   help="ficha de cliente VALIDADA (T2.2, export de D1 clients)")
    p.add_argument("--informe", required=True, metavar="ARCHIVO.md",
                   help="informe de éxito del nicho (T3.5)")
    p.add_argument("--skill-copy", metavar="ARCHIVO.md",
                   help="skill-copy-<cliente> (T2.3). Si falta: tono genérico humanizado (aviso)")
    p.add_argument("--skill-nicho", metavar="ARCHIVO.md",
                   help="skill-nicho/<nicho> (T3.6)")
    p.add_argument("--mes", required=True, metavar="YYYY-MM",
                   help="mes objetivo del plan (p. ej. 2026-10)")
    p.add_argument("--llm", action="store_true",
                   help="llama al LLM real (GLM del Gen10). Sin esto: plan DEMO")
    p.add_argument("--out", default="plan.json", metavar="PLAN.json",
                   help="fichero de salida (default: plan.json)")
    p.add_argument("--prompt", default=str(DEFAULT_PROMPT), metavar="ARCHIVO.md",
                   help="prompt maestro (default: PROMPT-AGENTE-REDACCTOR.md del proyecto)")
    return p.parse_args(argv)


def main(argv=None) -> int:
    args = parse_args(argv)

    if not RE_MES.match(args.mes):
        sys.exit(f"ERROR: --mes '{args.mes}' no tiene formato YYYY-MM")
    system = leer_texto(Path(args.prompt), "el prompt maestro (--prompt)")
    ficha = leer_texto(Path(args.ficha), "la ficha (--ficha)")
    informe = leer_texto(Path(args.informe), "el informe (--informe)")
    skill_nicho = leer_texto(Path(args.skill_nicho), "la skill-nicho (--skill-nicho)") if args.skill_nicho else ""
    skill_copy = leer_texto(Path(args.skill_copy), "la skill-copy (--skill-copy)") if args.skill_copy else ""

    if args.skill_copy:
        print(f"voz: skill-copy cargada ({args.skill_copy}) — manda sobre las skills genéricas de estilo")
    else:
        print("sin skill-copy: tono genérico humanizado")
        print("  (aviso: sin la voz destilada del cliente; genera skill-copy-<cliente> antes de producción)")

    # 1 · obtener el plan (demo o LLM)
    if args.llm:
        env = {v: os.getenv(v, "").strip() for v in ("GLM_BASE_URL", "GLM_API_KEY", "GLM_MODEL")}
        faltan = [k for k, v in env.items() if not v]
        if faltan:
            sys.exit(f"ERROR: faltan variables de entorno para --llm: {', '.join(faltan)}")
        user = construir_user_prompt(ficha, informe, skill_nicho, skill_copy, args.mes)
        print(f"llamando al LLM ({env['GLM_MODEL']}) con el prompt maestro + entradas…")
        contenido = llamar_llm(env["GLM_BASE_URL"], env["GLM_API_KEY"], env["GLM_MODEL"], system, user)
        plan = extraer_json(contenido)
        if isinstance(plan, dict) and isinstance(plan.get("diagnostico"), str) and plan["diagnostico"].strip():
            print("\n── diagnostico (para revisión de Pablo) " + "─" * 30)
            print(plan["diagnostico"].strip())
            print("─" * 60 + "\n")
    else:
        print("MODO DEMO (dry-run): plan FICTICIO marcado [DEMO], solo valida pipeline y esquema.")
        print("  NO es contenido real: no grabar, no publicar, no subir.")
        plan = generar_demo(args.mes)

    # 2 · validar (los campos EXACTOS de la tabla pieces)
    errores, avisos = validar_plan(plan, args.mes)
    for a in avisos:
        print(f"AVISO: {a}")
    if errores:
        print(f"\nERROR: plan inválido ({len(errores)} errores) — NO se escribe {args.out}:")
        for e in errores:
            print(f"  · {e}")
        return 1

    # 3 · escribir salida {client_id: null, mes, pieces} — cuerpo de
    # POST /api/admin/pieces; Pablo rellena client_id antes de postear
    # (Number(null)=0 ⇒ el endpoint responde 400 si se sube sin rellenar)
    salida = {"client_id": None,
              "mes": args.mes,
              "pieces": [{k: p[k] for k in CAMPOS_PIEZA} for p in plan["pieces"]]}
    try:
        Path(args.out).write_text(
            json.dumps(salida, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    except OSError as e:
        sys.exit(f"ERROR: no se pudo escribir {args.out}: {e}")

    por_q = {1: 0, 2: 0}
    por_stage = {s: 0 for s in STAGES}
    for p in salida["pieces"]:
        por_q[quincena_de(p["day"])] += 1
        por_stage[p["stage"]] += 1
    print(f"\nOK: {args.out} — {len(salida['pieces'])} piezas · "
          f"Q1={por_q[1]} Q2={por_q[2]} · " +
          " ".join(f"{s}={n}" for s, n in por_stage.items() if n))
    print("Siguiente paso (manual): Pablo revisa pieza a pieza y sube vía /admin "
          "(POST /api/admin/pieces + resyncCal). Este script NUNCA sube al portal.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
