// Generador determinista del planificador público de 20 vídeos.
// Las funciones se prueban en Node y se inyectan en el navegador con plannerRuntime().
function planDateAdd(iso, weekdays) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ""));
  if (!match) return "";
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  if (Number.isNaN(date.getTime())) return "";
  let remaining = Number(weekdays) || 0;
  while (remaining > 0) {
    date.setUTCDate(date.getUTCDate() + 1);
    const day = date.getUTCDay();
    if (day !== 0 && day !== 6) remaining--;
  }
  return date.toISOString().slice(0, 10);
}

function planNextDate(iso) {
  return planDateAdd(iso, 1);
}

function planBuild(profile) {
  const clean = (value, max = 160) => String(value ?? "").trim().slice(0, max);
  const nicho = clean(profile.nicho, 100);
  const audiencia = clean(profile.audiencia, 140);
  const oferta = clean(profile.oferta, 160);
  const objetivo = ["visibilidad", "contacto", "llamada", "venta"].includes(profile.objetivo) ? profile.objetivo : "contacto";
  const pillars = String(profile.pilares || "").split(/[,\n]/).map((x) => clean(x, 70)).filter(Boolean).slice(0, 4);
  if (!nicho || !audiencia || !oferta || !pillars.length || !/^\d{4}-\d{2}-\d{2}$/.test(profile.inicio || "")) return [];
  const ctaCustom = clean(profile.cta, 140);
  const ctaByObjective = {
    visibilidad: "Guárdalo y compártelo con alguien que lo necesite",
    contacto: ctaCustom || "Escríbeme por DM y cuéntame tu caso",
    llamada: ctaCustom || "Reserva una llamada y vemos tu caso",
    venta: ctaCustom || "Pide los detalles de " + oferta,
  };
  const stages = ["educar", "educar", "conectar", "educar", "convertir"];
  const formats = ["explicación", "error", "ejemplo", "opinión", "pregunta"];
  const pieces = [];
  for (let week = 0; week < 4; week++) {
    for (let slot = 0; slot < 5; slot++) {
      const index = week * 5 + slot;
      const pillar = pillars[(week + slot) % pillars.length];
      const format = formats[slot];
      const stage = stages[slot];
      const topics = {
        "explicación": `${pillar}: qué necesitas saber`,
        "error": `El error más común con ${pillar}`,
        "ejemplo": `Un ejemplo de ${pillar} aplicado a ${oferta}`,
        "opinión": `Lo que casi nadie cuenta de ${pillar}`,
        "pregunta": `Una duda real sobre ${pillar}`,
      };
      const hooks = {
        "explicación": `Si trabajas en ${nicho}, empieza por entender ${pillar}`,
        "error": `Para ${audiencia}: evita este error con ${pillar}`,
        "ejemplo": `Así se ve ${pillar} en la práctica`,
        "opinión": `Mi forma de trabajar ${pillar}, sin humo`,
        "pregunta": `La pregunta sobre ${pillar} que siempre recibo`,
      };
      const cta = stage === "convertir" ? ctaByObjective[objetivo] : (stage === "conectar" ? (ctaCustom || "Cuéntame en comentarios cómo lo haces ahora") : "Guárdalo para cuando lo necesites");
      pieces.push({
        id: `video-${index + 1}`,
        semana: week + 1,
        dia: planDateAdd(profile.inicio, index),
        etapa: stage,
        formato: format,
        tema: topics[format],
        hook: hooks[format],
        cta,
        estado: "planificado",
      });
    }
  }
  return pieces;
}

function planCsvCell(value) {
  let text = String(value ?? "").replace(/\r?\n/g, " ");
  if (/^[=+\-@]/.test(text)) text = "'" + text;
  return '"' + text.replace(/"/g, '""') + '"';
}

function planCsv(pieces) {
  const rows = [["Semana", "Día", "Etapa", "Formato", "Tema", "Hook", "CTA", "Estado"]];
  for (const piece of pieces || []) rows.push([piece.semana, piece.dia, piece.etapa, piece.formato, piece.tema, piece.hook, piece.cta, piece.estado]);
  return "\ufeff" + rows.map((row) => row.map(planCsvCell).join(",")).join("\r\n") + "\r\n";
}

function planIcsText(value) {
  return String(value ?? "").replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/;/g, "\\;").replace(/,/g, "\\,");
}

function planIcs(profile, pieces) {
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//content.fuel//Planificador 20 vídeos//ES", "CALSCALE:GREGORIAN", "METHOD:PUBLISH"];
  for (const piece of pieces || []) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(piece.dia || "")) continue;
    const end = planNextDate(piece.dia);
    lines.push(
      "BEGIN:VEVENT",
      `UID:${planIcsText(piece.id)}-${String(piece.dia).replace(/-/g, "")}@content-fuel.com`,
      `DTSTART;VALUE=DATE:${String(piece.dia).replace(/-/g, "")}`,
      `DTEND;VALUE=DATE:${String(end).replace(/-/g, "")}`,
      `SUMMARY:${planIcsText("Grabar: " + piece.tema)}`,
      `DESCRIPTION:${planIcsText(`Semana ${piece.semana} · ${piece.etapa} · ${piece.formato}\nHook: ${piece.hook}\nCTA: ${piece.cta}\nMarca: ${profile.nicho}\nAudiencia: ${profile.audiencia}`)}`,
      "STATUS:TENTATIVE",
      "TRANSP:TRANSPARENT",
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  return lines.join("\r\n") + "\r\n";
}

function plannerRuntime() {
  return [planDateAdd, planNextDate, planBuild, planCsvCell, planCsv, planIcsText, planIcs]
    .map((fn) => fn.toString()).join("\n\n");
}

export { planBuild, planCsv, planIcs, plannerRuntime };
