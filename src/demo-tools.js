// Estado y reglas de la demo pública. Datos 100% sintéticos, sin API ni persistencia remota.
const DEMO_STATUS_ORDER = ["planned", "grabado", "editing", "scheduled", "published"];
const DEMO_STATUS_LABELS = { planned: "Planificado", grabado: "Grabado", editing: "En edición", scheduled: "Programado", published: "Publicado" };
const DEMO_VIEWS = ["hoy", "estudio", "calendario", "analisis", "atribucion"];
const DEMO_FONT_STEPS = [0.8, 0.9, 1, 1.15, 1.3, 1.5];
const DEMO_SPEED_STEPS = [0.6, 0.8, 1, 1.3, 1.6];
const DEMO_UTM_DEFAULTS = { base: "https://content-fuel.com/guia-mes", source: "instagram", medium: "organic", campaign: "quincena_demo" };

function demoInitialState() {
  const script = "Publicar más no siempre te dice qué contenido trae contactos.\n\nSi una pieza alcanza a muchas personas pero nadie sabe qué hacer después, estás midiendo atención, no captación.\n\nPrueba a cerrar tu próximo vídeo con una sola acción y anota de qué vídeo viene cada conversación.\n\nAsí podrás comparar interés y contactos, no solo visualizaciones.";
  return {
    view: "hoy",
    selectedId: "CF_DEMO_001",
    mode: "script",
    fontScale: 1,
    theme: "dark",
    speed: 1,
    playing: false,
    edited: {},
    copied: {},
    utm: { ...DEMO_UTM_DEFAULTS },
    pieces: [
      { id:"CF_DEMO_001", day:"Lun", week:1, title:"Por qué tus vídeos no traen contactos", topic:"captación", stage:"convertir", status:"planned", keyword:"CONTACTO", hook:"Publicar más no siempre te dice qué contenido trae contactos", bullets:["Atención no es lo mismo que captación.","Una sola acción al final de cada pieza.","Registra de qué vídeo viene cada contacto."], script, metrics:null },
      { id:"CF_DEMO_002", day:"Mar", week:1, title:"Tres errores al escribir un hook", topic:"guiones", stage:"educar", status:"editing", keyword:"HOOK", hook:"Tu hook no necesita gritar; necesita señalar un problema", bullets:["Nombra una situación reconocible.","Evita promesas genéricas.","Haz que la primera frase tenga un destino."], script:"Tu hook no necesita gritar.\n\nNecesita que la persona adecuada reconozca su problema y quiera escuchar la siguiente frase.", metrics:null },
      { id:"CF_DEMO_003", day:"Mié", week:1, title:"Qué significa un guardado", topic:"métricas", stage:"educar", status:"scheduled", keyword:"GUARDADO", hook:"Un guardado dice algo distinto a un like", bullets:["Mide por vista.","Compara dentro de la cuenta.","Úsalo para decidir la próxima prueba."], script:"Un guardado no es solo un botón.\n\nEs una señal de que la persona quiere volver a ese contenido. Compáralo por vista y dentro de la misma cuenta.", metrics:null },
      { id:"CF_DEMO_004", day:"Jue", week:1, title:"El vídeo que explica tu oferta", topic:"oferta", stage:"convertir", status:"published", keyword:"OFERTA", hook:"Si no sabes cómo explicar tu oferta, empieza por el problema", bullets:["Problema antes que servicio.","Un ejemplo concreto.","Una invitación, no cinco."], script:"Si tu oferta tarda treinta segundos en entenderse, empieza por el problema.\n\nCuenta una situación concreta, explica el paso que resuelves y cierra con una invitación.", metrics:{ views:10000, shares:120, saves:600, comments:100, likes:500, retention_s:12.4, leads:12 } },
      { id:"CF_DEMO_005", day:"Vie", week:1, title:"De un comentario a un contacto", topic:"atribución", stage:"convertir", status:"published", keyword:"DM", hook:"No todo el que comenta acaba en la misma página", bullets:["Keyword reconocible.","Enlace por entrega.","Contacto conectado a la pieza."], script:"Un comentario puede ser el principio de una cadena medible.\n\nKeyword, mensaje, enlace y contacto tienen que quedar conectados a la misma pieza.", metrics:{ views:8000, shares:240, saves:80, comments:20, likes:400, retention_s:15.1, leads:2 } },
      { id:"CF_DEMO_006", day:"Lun", week:2, title:"Una semana de contenido en quince minutos", topic:"planificación", stage:"conectar", status:"planned", keyword:"SEMANA", hook:"No empieces el lunes buscando ideas", bullets:["Un objetivo por semana.","Un tema por pieza.","Una revisión al terminar."], script:"No empieces el lunes buscando ideas.\n\nEmpieza con un objetivo, reparte las preguntas y deja cada pieza con una sola acción pendiente.", metrics:null },
    ],
  };
}

function demoNextStatus(status) {
  const index = DEMO_STATUS_ORDER.indexOf(status);
  return index >= 0 && index < DEMO_STATUS_ORDER.length - 1 ? DEMO_STATUS_ORDER[index + 1] : null;
}

function demoActionLabel(status) {
  return { planned:"Simular drop y marcar grabado", grabado:"Enviar a edición", editing:"Programar publicación", scheduled:"Publicar en la demo", published:"Publicada" }[status] || "Avanzar";
}

function demoNextHint(state, piece) {
  if (!piece) return "";
  if (piece.status === "published") {
    return state.copied[piece.id]
      ? "Circuito cerrado: guion, grabación, publicación y enlace atribuido."
      : "Copia su enlace con UTM en Atribución para saber qué contactos trae.";
  }
  if (piece.status === "scheduled") return "Ya está en el calendario. Publícala en la demo para verla en Análisis.";
  if (piece.status === "editing") return "Producción la está montando. Cuando esté lista, prográmala.";
  if (piece.status === "grabado") return "Producción tiene la toma. Pásala a edición.";
  return state.edited[piece.id]
    ? "Guion ajustado a tu voz. Marca el drop cuando tengas la toma."
    : "Antes de grabar, abre Estudio y ajusta el guion a tu voz.";
}

function demoProgress(state, piece) {
  if (!piece) return { edited:false, recorded:false, published:false, linked:false, count:0 };
  const tasks = {
    edited: !!state.edited[piece.id],
    recorded: DEMO_STATUS_ORDER.indexOf(piece.status) >= DEMO_STATUS_ORDER.indexOf("grabado"),
    published: piece.status === "published",
    linked: !!state.copied[piece.id],
  };
  tasks.count = Object.values(tasks).filter(Boolean).length;
  return tasks;
}

// Siguiente paso de una escala (tamaño de letra, velocidad) sin salirse de sus extremos.
function demoStep(steps, value, direction) {
  let index = steps.indexOf(value);
  if (index < 0) index = Math.max(0, steps.indexOf(1));
  return steps[Math.max(0, Math.min(steps.length - 1, index + (direction < 0 ? -1 : 1)))];
}

function demoValidUrl(base) {
  try {
    const url = new URL(String(base || "").trim());
    return ["http:", "https:"].includes(url.protocol) ? url : null;
  } catch (_) { return null; }
}

function demoUtm(base, piece, params = {}) {
  const url = demoValidUrl(base) || new URL(DEMO_UTM_DEFAULTS.base);
  url.searchParams.set("utm_source", String(params.source || DEMO_UTM_DEFAULTS.source).slice(0, 60));
  url.searchParams.set("utm_medium", String(params.medium || DEMO_UTM_DEFAULTS.medium).slice(0, 60));
  url.searchParams.set("utm_campaign", String(params.campaign || DEMO_UTM_DEFAULTS.campaign).slice(0, 80));
  url.searchParams.set("utm_content", String(piece && piece.id || "demo").slice(0, 80));
  return url.toString();
}

// Lectura de las piezas publicadas con métricas: señales por 1.000 vistas y qué repetir.
function demoInsights(pieces) {
  const done = pieces.filter((p) => p.metrics && Number(p.metrics.views) > 0);
  if (!done.length) return { rows: [], notes: [] };
  const per1k = (m, key) => +(((Number(m[key]) || 0) / m.views) * 1000).toFixed(1);
  const rows = done.map((p) => ({
    id: p.id, title: p.title, views: p.metrics.views,
    sharesPer1k: per1k(p.metrics, "shares"), savesPer1k: per1k(p.metrics, "saves"),
    commentsPer1k: per1k(p.metrics, "comments"), likesPer1k: per1k(p.metrics, "likes"),
    retention: Number(p.metrics.retention_s) || 0,
    leads: Number(p.metrics.leads) || 0,
    leadsPer1k: +(((Number(p.metrics.leads) || 0) / p.metrics.views) * 1000).toFixed(2),
  }));
  const by = (key) => rows.slice().sort((a, b) => b[key] - a[key] || b.views - a.views)[0];
  const bestLeads = by("leadsPer1k"), mostViews = by("views"), mostShared = by("sharesPer1k");
  const notes = [];
  if (bestLeads.leads === 0) notes.push("Ninguna pieza publicada ha traído contactos todavía. Revisa la invitación final antes de producir más.");
  else if (bestLeads.id === mostViews.id) notes.push(`«${bestLeads.title}» es la que más vistas y más contactos por vista trae: repite su enfoque.`);
  else notes.push(`«${mostViews.title}» tiene más vistas, pero «${bestLeads.title}» trae más contactos por vista. Para captar, repite el enfoque de la segunda.`);
  if (mostShared.id !== bestLeads.id) notes.push(`«${mostShared.title}» se comparte más: sirve para dar a conocerte. «${bestLeads.title}» convierte mejor: sirve para captar.`);
  return { rows: rows.sort((a, b) => b.leadsPer1k - a.leadsPer1k || b.views - a.views), notes };
}

function demoFlagMap(value, pieces) {
  const out = {};
  if (!value || typeof value !== "object") return out;
  pieces.forEach((p) => { if (value[p.id] === true) out[p.id] = true; });
  return out;
}

// Reconstruye el estado desde lo guardado en localStorage, ignorando cualquier dato que no encaje.
function demoHydrate(saved) {
  const state = demoInitialState();
  if (!saved || typeof saved !== "object") return state;
  if (Array.isArray(saved.pieces)) {
    saved.pieces.forEach((entry) => {
      if (!entry || typeof entry !== "object") return;
      const target = state.pieces.find((p) => p.id === entry.id);
      if (!target) return;
      if (DEMO_STATUS_LABELS[entry.status]) target.status = entry.status;
      if (typeof entry.script === "string" && entry.script.trim() && entry.script.length <= 5000) target.script = entry.script;
    });
  }
  state.edited = demoFlagMap(saved.edited, state.pieces);
  state.copied = demoFlagMap(saved.copied, state.pieces);
  if (state.pieces.some((p) => p.id === saved.selectedId)) state.selectedId = saved.selectedId;
  if (DEMO_VIEWS.includes(saved.view)) state.view = saved.view;
  if (saved.mode === "bullets") state.mode = "bullets";
  if (DEMO_FONT_STEPS.includes(saved.fontScale)) state.fontScale = saved.fontScale;
  if (DEMO_SPEED_STEPS.includes(saved.speed)) state.speed = saved.speed;
  if (saved.theme === "light") state.theme = "light";
  if (saved.utm && typeof saved.utm === "object") {
    ["base", "source", "medium", "campaign"].forEach((key) => {
      if (typeof saved.utm[key] === "string") state.utm[key] = saved.utm[key].slice(0, key === "base" ? 300 : 80);
    });
  }
  return state;
}

function demoRuntime() {
  const constants =
    "const DEMO_STATUS_ORDER = " + JSON.stringify(DEMO_STATUS_ORDER) + ";\n" +
    "const DEMO_STATUS_LABELS = " + JSON.stringify(DEMO_STATUS_LABELS) + ";\n" +
    "const DEMO_VIEWS = " + JSON.stringify(DEMO_VIEWS) + ";\n" +
    "const DEMO_FONT_STEPS = " + JSON.stringify(DEMO_FONT_STEPS) + ";\n" +
    "const DEMO_SPEED_STEPS = " + JSON.stringify(DEMO_SPEED_STEPS) + ";\n" +
    "const DEMO_UTM_DEFAULTS = " + JSON.stringify(DEMO_UTM_DEFAULTS) + ";\n";
  return constants + [demoInitialState, demoNextStatus, demoActionLabel, demoNextHint, demoProgress, demoStep, demoValidUrl, demoUtm, demoInsights, demoFlagMap, demoHydrate].map((fn) => fn.toString()).join("\n\n") + "\n";
}

export { demoInitialState, demoNextStatus, demoActionLabel, demoNextHint, demoProgress, demoStep, demoValidUrl, demoUtm, demoInsights, demoHydrate, demoRuntime };
