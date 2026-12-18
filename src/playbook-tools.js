// Borrador instantáneo de playbook + 7 guiones. Plantillas deterministas con las palabras
// del visitante: sin IA, sin red y sin datos de terceros. Es un punto de partida editable.
const PLAY_FASES = ["educar", "educar", "conectar", "educar", "convertir", "conectar", "convertir"];
const PLAY_OBJETIVOS = ["contacto", "visibilidad", "llamada", "venta"];
const PLAY_DEFAULT_CTA = {
  contacto: "Comenta «{keyword}» y te escribo",
  visibilidad: "Sígueme para no perderte la siguiente",
  llamada: "Reserva hueco en el enlace de la bio",
  venta: "Míralo en el enlace de la bio",
};
const PLAY_CTA = {
  contacto: ["Mándame «{keyword}» por privado y te cuento cómo funciona", "Si tienes una duda, déjala en los comentarios: la respondo"],
  visibilidad: ["Sígueme: la siguiente pieza sigue con «{oferta}»", "Guarda este vídeo para cuando te toque decidir"],
  llamada: ["Mándame «{keyword}» por privado y te paso el enlace para reservar", "Si prefieres, reserva directamente desde el enlace de la bio"],
  venta: ["Échale un ojo en el enlace de la bio", "Si tienes dudas, escríbeme por privado y te cuento cómo probarlo"],
};
const PLAY_LIMITS = { titulo: 200, hook: 800, promesa: 800, desarrollo: 2500, payoff: 800, cta: 400 };
const PLAY_FIELD_LABELS = { titulo: "Título", hook: "Hook", promesa: "Promesa", desarrollo: "Desarrollo (guía para grabar)", payoff: "Payoff", cta: "CTA" };

function playClean(text, max = 200) {
  return String(text == null ? "" : text).replace(/\s+/g, " ").trim().slice(0, max).trim();
}

// Encaja la audiencia detrás de "para" o "de": quita preposiciones y artículos iniciales.
function playAudience(text) {
  let out = playClean(text, 120);
  let next = out.replace(/^(?:a(?:l)?|para|de(?:l)?|los|las|el|la|un(?:o|a)?|unos|unas|sus?|mi)\s+/i, "");
  while (next !== out) { out = next; next = out.replace(/^(?:a(?:l)?|para|de(?:l)?|los|las|el|la|un(?:o|a)?|unos|unas|sus?|mi)\s+/i, ""); }
  return out;
}

function playKeyword(cta) {
  const match = String(cta || "").match(/(?:comenta|escribe|env[ií]a|m[eá]ndame|escr[ií]beme|palabra)\s+(?:(?:por|la)\s+)?(?:dm|privado|privacidad|palabra)?\s*["«']?([A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9]+)/i);
  const word = match ? match[1].toUpperCase().slice(0, 20) : "INFO";
  return ["dm", "privado", "por", "y", "te", "la", "el", "un", "una", "tu"].includes(word.toLowerCase()) ? "INFO" : word;
}

function playValidate(brief) {
  const b = brief && typeof brief === "object" ? brief : {};
  if (playClean(b.oferta, 160).length < 3) return "Cuéntanos qué vendes o en qué ayudas (al menos tres letras).";
  if (playClean(b.audiencia, 120).length < 3) return "Dinos a quién te diriges (al menos tres letras).";
  return "";
}

function playBuild(input) {
  const b = input && typeof input === "object" ? input : {};
  const oferta = playClean(b.oferta, 160);
  const audiencia = playClean(b.audiencia, 120);
  const objetivo = PLAY_OBJETIVOS.includes(b.objetivo) ? b.objetivo : "contacto";
  const ctaPropio = playClean(b.cta, 160);
  const keyword = playKeyword(ctaPropio);
  const preguntas = String(b.preguntas || "").split(/\r?\n/).map((line) => playClean(line, 160)).filter(Boolean).slice(0, 3);
  const quien = playAudience(audiencia) || "quien está empezando";
  const q = (text) => `«${text}»`;
  const cap = (text) => text.charAt(0).toUpperCase() + text.slice(1);
  const fill = (text) => text.replace("{oferta}", oferta).replace("{keyword}", keyword);
  const temas = [
    `El error más caro de ${quien} con ${q(oferta)}`,
    `Cómo decidir si ${q(oferta)} es para ti`,
    `Lo que nadie te cuenta sobre ${q(oferta)}`,
    `Tres señales de que toca revisar ${q(oferta)}`,
    `Cómo funciona ${q(oferta)} por dentro, paso a paso`,
  ];
  const hooks = [
    `Para ${quien}: lo que nadie te cuenta sobre ${q(oferta)}`,
    `Si estás a punto de decidir sobre ${q(oferta)}, espera a ver esto`,
    `${cap(oferta)}: el detalle que casi siempre se pasa por alto`,
    `No es falta de esfuerzo. Es que nadie te explicó ${q(oferta)} así`,
    `Tres preguntas que debes hacerte antes de elegir ${q(oferta)}`,
  ];
  const ctas = [ctaPropio || fill(PLAY_DEFAULT_CTA[objetivo]), fill(PLAY_CTA[objetivo][0]), fill(PLAY_CTA[objetivo][1])];
  const hueco = `Con lo que nos has contado, el hueco está en explicar ${q(oferta)} con ejemplos concretos dirigidos a ${quien}: muchas cuentas de un sector se quedan en el qué y no enseñan el cómo ni el para quién. Siete piezas que enseñan, cuentan cómo trabajas y terminan pidiendo una sola acción cubren ese espacio.`;
  const guiones = [
    { fase: "educar", titulo: temas[0], hook: hooks[0], promesa: "Al final vas a saber detectarlo antes de que te cueste tiempo o dinero.", desarrollo: "Nombra el error en una frase. Cuenta una situación concreta en la que aparece. Explica por qué pasa: casi siempre es falta de información, no de intención. Cierra con la alternativa en una sola línea.", payoff: "Si reconoces el error, ya estás a un paso de evitarlo.", cta: ctas[0] },
    { fase: "educar", titulo: temas[3], hook: hooks[3], promesa: "Tres señales concretas. Si te identificas con dos, este vídeo es para ti.", desarrollo: "Enumera las tres señales, una por una, con un ejemplo real en cada una. Sin prisa: una señal, un ejemplo.", payoff: "Detectarlo a tiempo es la diferencia entre corregir y pagar el error.", cta: ctas[2] },
    { fase: "conectar", titulo: `Por qué trabajo con ${q(oferta)} (y para quién no)`, hook: `No todo el mundo necesita ${q(oferta)}. Te cuento para quién sí.`, promesa: "Te lo cuento para que decidas con contexto, no por impulso.", desarrollo: "Cuenta en primera persona qué te trajo hasta aquí. Di con quién trabajas mejor y, sobre todo, con quién no. Una anécdota corta vale más que tres frases bonitas.", payoff: "Si te ves reflejado, lo que venga a continuación te va a servir.", cta: "Sígueme si quieres ver cómo lo hacemos" },
    { fase: "educar", titulo: temas[4], hook: hooks[2], promesa: "En menos de un minuto ves el proceso completo, sin jerga.", desarrollo: "Explica el proceso en tres pasos. Un paso por frase: qué se hace, quién lo hace y cuánto suele tardar. Termina con el detalle que casi nadie explica.", payoff: "Verlo por dentro hace que decidir sea mucho más fácil.", cta: ctas[1] },
    { fase: "convertir", titulo: temas[1], hook: hooks[1], promesa: "Tres criterios. Si cumples los tres, probablemente sea para ti.", desarrollo: "Lista los tres criterios con un ejemplo breve de cada uno. Di en voz alta quién no debería contratarte: genera más confianza que cualquier promesa.", payoff: "Decidir con criterios ahorra más tiempo que decidir rápido.", cta: ctas[0] },
    { fase: "conectar", titulo: `Lo que preguntan sobre ${q(oferta)}`, hook: preguntas.length ? `Me habéis preguntado: «${preguntas[0]}». Vamos con eso.` : `Si tienes una duda sobre ${q(oferta)}, probablemente esté en este vídeo.`, promesa: "Respondo sin rodeos, con lo que le diría a un amigo.", desarrollo: preguntas.length ? preguntas.map((p, i) => `${i + 1}. «${p}»: respuesta directa, un ejemplo, siguiente.`).join("\n") : "Elige las tres preguntas que más te repiten y responde cada una en menos de veinte segundos: respuesta directa, un ejemplo, siguiente.", payoff: "Si tu pregunta no estaba, escríbemela: la respondo en la próxima pieza.", cta: "Déjame tu pregunta en los comentarios" },
    { fase: "convertir", titulo: `Si estás pensando en ${q(oferta)}, haz esto antes de decidir`, hook: `Si ${q(oferta)} está en tus planes, esto te interesa.`, promesa: "Te dejo el siguiente paso concreto, sin letra pequeña.", desarrollo: "Recapitula en tres frases lo que debe tener claro quien ha llegado hasta aquí. Explica qué pasa cuando alguien te escribe o reserva: qué va a ocurrir, cuánto suele tardar y qué necesitas de esa persona.", payoff: "Saber qué va a pasar quita casi toda la fricción de dar el paso.", cta: ctas[0] },
  ];
  const faltan = ["tu perfil público", "tres referentes que admiras", "cómo grabas hoy", "qué has probado antes"];
  if (!preguntas.length) faltan.splice(1, 0, "tres preguntas que te hace tu audiencia");
  return {
    brief: { oferta, audiencia, objetivo, cta: ctaPropio, preguntas: preguntas.join("\n") },
    keyword,
    playbook: { temas, hooks, ctas, hueco },
    guiones,
    diferente: "Este borrador sale de plantillas con tus propias palabras. La muestra revisada usa además tu perfil real y tus referentes, se escribe entera palabra por palabra con tu voz y la revisa una persona antes de enviártela.",
    faltan: `Para afinar la muestra revisada nos falta: ${faltan.join(", ")}. Cuanto más concreto seas, menos tendremos que suponer.`,
  };
}

// Texto plano del borrador, para copiar o descargar.
function playText(draft) {
  if (!draft) return "";
  const pb = draft.playbook;
  const numbered = (items) => items.map((item, i) => `${i + 1}. ${item}`).join("\n");
  const faseLabel = (fase) => ({ educar: "EDUCAR", conectar: "CONECTAR", convertir: "CONVERTIR" })[fase] || String(fase).toUpperCase();
  const lines = [
    "PLAYBOOK + 7 GUIONES · borrador instantáneo de content.fuel",
    `Qué vendes: ${draft.brief.oferta}`,
    `Para quién: ${draft.brief.audiencia}`,
    `Objetivo: ${draft.brief.objetivo}`,
    "",
    "PLAYBOOK",
    "Temas",
    numbered(pb.temas), "", "Hooks", numbered(pb.hooks), "", "CTAs", numbered(pb.ctas), "",
    "El hueco de contenido", pb.hueco, "",
  ];
  draft.guiones.forEach((g, i) => {
    lines.push(`GUION ${String(i + 1).padStart(2, "0")} · ${faseLabel(g.fase)}`);
    ["titulo", "hook", "promesa", "desarrollo", "payoff", "cta"].forEach((key) => {
      lines.push(`${PLAY_FIELD_LABELS[key].replace(/ \(.*\)$/, "")}: ${g[key]}`);
    });
    lines.push("");
  });
  lines.push("QUÉ AÑADE LA VERSIÓN REVISADA", draft.diferente, "", draft.faltan);
  return lines.join("\n");
}

// Texto de un guion listo para el teleprompter.
function playScriptText(guion) {
  return ["hook", "promesa", "desarrollo", "payoff", "cta"].map((key) => String(guion[key] || "").trim()).filter(Boolean).join("\n\n");
}

function playClip(text, max) {
  return typeof text === "string" ? text.trim().slice(0, max) : "";
}

// Reconstruye el borrador desde localStorage; si la forma no encaja, no hay borrador.
function playHydrate(saved) {
  const empty = { brief: { oferta: "", audiencia: "", objetivo: "contacto", cta: "", preguntas: "" }, draft: null, edited: false };
  if (!saved || typeof saved !== "object") return empty;
  const b = saved.brief && typeof saved.brief === "object" ? saved.brief : {};
  const brief = {
    oferta: playClean(b.oferta, 160),
    audiencia: playClean(b.audiencia, 120),
    objetivo: PLAY_OBJETIVOS.includes(b.objetivo) ? b.objetivo : "contacto",
    cta: playClean(b.cta, 160),
    preguntas: typeof b.preguntas === "string" ? b.preguntas.slice(0, 600) : "",
  };
  let draft = null;
  const d = saved.draft;
  if (d && typeof d === "object" && d.playbook && Array.isArray(d.guiones) && d.guiones.length === 7 &&
      Array.isArray(d.playbook.temas) && d.playbook.temas.length === 5 && Array.isArray(d.playbook.hooks) && d.playbook.hooks.length === 5 && Array.isArray(d.playbook.ctas) && d.playbook.ctas.length === 3) {
    draft = {
      brief: { ...brief },
      keyword: playClean(d.keyword, 20) || "INFO",
      playbook: {
        temas: d.playbook.temas.map((x) => playClip(x, 300)),
        hooks: d.playbook.hooks.map((x) => playClip(x, 300)),
        ctas: d.playbook.ctas.map((x) => playClip(x, 300)),
        hueco: playClip(d.playbook.hueco, 1200),
      },
      guiones: d.guiones.map((g, i) => {
        const src = g && typeof g === "object" ? g : {};
        const out = { fase: PLAY_FASES[i] };
        ["titulo", "hook", "promesa", "desarrollo", "payoff", "cta"].forEach((key) => { out[key] = playClip(src[key], PLAY_LIMITS[key]); });
        return out;
      }),
      diferente: playClip(d.diferente, 1000),
      faltan: playClip(d.faltan, 1000),
    };
    if (draft.playbook.temas.some((x) => !x) || draft.guiones.some((g) => !g.titulo || !g.hook)) draft = null;
  }
  return { brief, draft, edited: !!saved.edited && !!draft };
}

function playRuntime() {
  const constants =
    "const PLAY_FASES = " + JSON.stringify(PLAY_FASES) + ";\n" +
    "const PLAY_OBJETIVOS = " + JSON.stringify(PLAY_OBJETIVOS) + ";\n" +
    "const PLAY_DEFAULT_CTA = " + JSON.stringify(PLAY_DEFAULT_CTA) + ";\n" +
    "const PLAY_CTA = " + JSON.stringify(PLAY_CTA) + ";\n" +
    "const PLAY_LIMITS = " + JSON.stringify(PLAY_LIMITS) + ";\n" +
    "const PLAY_FIELD_LABELS = " + JSON.stringify(PLAY_FIELD_LABELS) + ";\n";
  return constants + [playClean, playAudience, playKeyword, playValidate, playBuild, playText, playScriptText, playClip, playHydrate].map((fn) => fn.toString()).join("\n\n") + "\n";
}

export { playClean, playAudience, playKeyword, playValidate, playBuild, playText, playScriptText, playHydrate, playRuntime };
