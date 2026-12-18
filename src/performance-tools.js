// Analizador público de rendimiento. Sin red ni IA: fórmula y recomendaciones explicables.
const PERF_REFS = { shares: 0.02, saves: 0.03, comments: 0.008, likes: 0.05 };
const PERF_WEIGHTS = { shares: 0.4, saves: 0.3, comments: 0.2, likes: 0.1 };
const PERF_LABELS = { shares: "compartidos", saves: "guardados", comments: "comentarios", likes: "likes" };
const PERF_FIELDS = ["title", "topic", "format", "hook", "views", "shares", "saves", "comments", "likes", "retention_s", "leads"];

function perfNum(value, decimal = false) {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value === "number") return Number.isFinite(value) && value >= 0 ? value : null;
  let text = String(value).trim().replace(/[\s\u00a0]/g, "");
  if (!text) return null;
  if (decimal) {
    if (text.includes(",") && text.includes(".")) text = text.replace(/\./g, "").replace(",", ".");
    else if (text.includes(",")) text = text.replace(",", ".");
  } else {
    const thousand = text.match(/[.,]\d{3}(?:$|[.,])/);
    if (thousand) text = text.replace(/[.,]/g, "");
    else text = text.replace(",", ".");
  }
  const number = Number(text.replace(/[^\d.\-]/g, ""));
  return Number.isFinite(number) && number >= 0 ? number : null;
}

function perfClean(video) {
  const out = {};
  for (const key of PERF_FIELDS) {
    if (["title", "topic", "format", "hook"].includes(key)) out[key] = String(video && video[key] || "").trim().slice(0, key === "hook" ? 300 : 180);
    else out[key] = perfNum(video && video[key], key === "retention_s");
  }
  out.views = out.views === null ? null : Math.round(out.views);
  for (const key of ["shares", "saves", "comments", "likes", "leads"]) out[key] = out[key] === null ? null : Math.round(out[key]);
  return out;
}

function perfScore(video) {
  const v = perfClean(video);
  const views = Math.max(v.views || 0, 1);
  const rates = {}, normalized = {};
  let weightTotal = 0;
  for (const key of Object.keys(PERF_WEIGHTS)) {
    rates[key] = (v[key] || 0) / views;
    if (v[key] === null || v[key] === undefined) continue;
    normalized[key] = Math.min(rates[key] / PERF_REFS[key], 1.5);
    weightTotal += PERF_WEIGHTS[key];
  }
  const raw = Object.keys(normalized).reduce((sum, key) => sum + PERF_WEIGHTS[key] * normalized[key], 0);
  const score = weightTotal ? Math.round((raw / (1.5 * weightTotal)) * 100) : 0;
  const label = score >= 90 ? "Viral" : score >= 75 ? "Top" : score >= 60 ? "Bueno" : score >= 45 ? "Normal" : "Flojo";
  const available = Object.keys(normalized).sort((a, b) => normalized[b] - normalized[a]);
  const weakest = Object.keys(normalized).sort((a, b) => normalized[a] - normalized[b])[0] || "";
  return { score, label, rates, normalized, available, leader: available[0] || "", weakest, weightTotal };
}

function perfMedian(values) {
  const nums = values.filter((v) => Number.isFinite(v)).sort((a, b) => a - b);
  if (!nums.length) return null;
  const mid = Math.floor(nums.length / 2);
  return nums.length % 2 ? nums[mid] : (nums[mid - 1] + nums[mid]) / 2;
}

function perfAnalyze(input) {
  const videos = (input || []).map(perfClean).filter((v) => v.title && (v.views || 0) > 0).map((v, index) => ({ ...v, originalIndex: index, analysis: perfScore(v) }));
  videos.sort((a, b) => b.analysis.score - a.analysis.score || (b.views - a.views));
  const watchMedian = perfMedian(videos.map((v) => v.retention_s));
  const recommendations = [];
  const incomplete = videos.filter((v) => ["shares", "saves", "comments", "likes"].some((key) => v[key] === null));
  if (!videos.length) {
    return { videos, watchMedian, recommendations, summary: { total: 0, views: 0, leads: 0, average: 0, top: "" }, incomplete: 0 };
  }
  const best = videos[0];
  const bestReason = best.analysis.leader ? `Su punto más fuerte es ${PERF_LABELS[best.analysis.leader]} por vista.` : "Es la pieza con más señal dentro de este conjunto.";
  recommendations.push({ kind: "repetir", title: `Repite el patrón de «${best.title}»`, text: `${bestReason} Prepara una variante${best.topic ? ` sobre ${best.topic}` : ""}${best.format ? ` en formato ${best.format}` : ""}, cambiando el hook para probar una hipótesis distinta.` });
  const weakest = videos[videos.length - 1];
  if (videos.length > 1) {
    const weakMetric = weakest.analysis.weakest ? PERF_LABELS[weakest.analysis.weakest] : "interacción";
    recommendations.push({ kind: "revisar", title: `Revisa «${weakest.title}» antes de producir más de lo mismo`, text: `Tiene la menor señal del conjunto y ${weakMetric} es su métrica más débil. Prueba otro hook y deja un solo CTA claro; no atribuyas el resultado a la edición sin probarlo.` });
  }
  const retentionLeader = watchMedian !== null ? [...videos].sort((a, b) => (b.retention_s || 0) - (a.retention_s || 0))[0] : null;
  if (retentionLeader && retentionLeader.retention_s > watchMedian) {
    recommendations.push({ kind: "cta", title: `Convierte la atención de «${retentionLeader.title}» en una acción`, text: `Su tiempo medio (${retentionLeader.retention_s.toFixed(1)} s) supera la mediana de este grupo (${watchMedian.toFixed(1)} s). Haz una variante con el mismo tema y un CTA más directo para comprobar si la atención se convierte en contacto.` });
  } else {
    recommendations.push({ kind: "cta", title: "Haz una prueba aislada de CTA", text: `Usa «${best.title}» como control y publica una variante cambiando solo el CTA. Registra contactos por pieza para poder atribuir el resultado.` });
  }
  if (incomplete.length) recommendations.push({ kind: "datos", title: "Completa los datos antes de sacar conclusiones", text: `${incomplete.length} pieza(s) tienen métricas sin capturar. El score renormaliza lo disponible, pero no debe compararse como si todos los campos estuvieran completos.` });
  return {
    videos, watchMedian, recommendations, incomplete: incomplete.length,
    summary: {
      total: videos.length,
      views: videos.reduce((sum, v) => sum + (v.views || 0), 0),
      leads: videos.reduce((sum, v) => sum + (v.leads || 0), 0),
      average: Math.round(videos.reduce((sum, v) => sum + v.analysis.score, 0) / videos.length),
      top: best.title,
    },
  };
}

function perfCsvRows(text) {
  const rows = [];
  let row = [], field = "", quoted = false;
  const source = String(text || "").replace(/^\ufeff/, "");
  for (let i = 0; i < source.length; i++) {
    const char = source[i];
    if (char === '"') {
      if (quoted && source[i + 1] === '"') { field += '"'; i++; }
      else quoted = !quoted;
    } else if ((char === "," || char === ";") && !quoted) {
      row.push(field); field = "";
    } else if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && source[i + 1] === "\n") i++;
      row.push(field); field = "";
      if (row.some((cell) => cell.trim())) rows.push(row);
      row = [];
    } else field += char;
  }
  row.push(field);
  if (row.some((cell) => cell.trim())) rows.push(row);
  return rows;
}

function perfHeader(value) {
  return String(value || "").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
}

function perfParseCsv(text) {
  const rows = perfCsvRows(text);
  if (rows.length < 2) throw new Error("Pega una cabecera y al menos una fila de datos");
  const aliases = {
    titulo: "title", title: "title", nombre: "title", tema: "topic", topic: "topic", formato: "format", format: "format", hook: "hook", gancho: "hook",
    views: "views", vistas: "views", visualizaciones: "views", shares: "shares", compartidos: "shares", saves: "saves", guardados: "saves",
    comments: "comments", comentarios: "comments", likes: "likes", me_gusta: "likes", retention_s: "retention_s", retencion_s: "retention_s",
    tiempo_medio_s: "retention_s", avg_watch_s: "retention_s", leads: "leads", contactos: "leads",
  };
  const headers = rows[0].map(perfHeader);
  const titleIndex = headers.findIndex((h) => aliases[h] === "title");
  const viewsIndex = headers.findIndex((h) => aliases[h] === "views");
  if (titleIndex === -1 || viewsIndex === -1) throw new Error("La cabecera necesita titulo y views");
  return rows.slice(1).map((row) => {
    const video = {};
    headers.forEach((header, index) => {
      const key = aliases[header];
      if (key) video[key] = String(row[index] ?? "").trim();
    });
    return perfClean(video);
  }).filter((video) => video.title || video.views !== null);
}

function perfCsvCell(value) {
  let text = String(value ?? "").replace(/\r?\n/g, " ");
  if (/^[=+\-@]/.test(text)) text = "'" + text;
  return '"' + text.replace(/"/g, '""') + '"';
}

function perfExport(input) {
  const analysis = perfAnalyze(input);
  const rows = [["titulo", "tema", "formato", "hook", "views", "shares", "saves", "comments", "likes", "retention_s", "leads", "score", "label"]];
  for (const video of analysis.videos) rows.push([video.title, video.topic, video.format, video.hook, video.views, video.shares, video.saves, video.comments, video.likes, video.retention_s, video.leads, video.analysis.score, video.analysis.label]);
  return "\ufeff" + rows.map((row) => row.map(perfCsvCell).join(",")).join("\r\n") + "\r\n";
}

function perfTemplate() {
  return "\ufefftitulo,tema,formato,hook,views,shares,saves,comments,likes,retention_s,leads\r\n";
}

function performanceRuntime() {
  const constants = "const PERF_REFS = " + JSON.stringify(PERF_REFS) + ";\n" +
    "const PERF_WEIGHTS = " + JSON.stringify(PERF_WEIGHTS) + ";\n" +
    "const PERF_LABELS = " + JSON.stringify(PERF_LABELS) + ";\n" +
    "const PERF_FIELDS = " + JSON.stringify(PERF_FIELDS) + ";\n";
  return constants + [perfNum, perfClean, perfScore, perfMedian, perfAnalyze, perfCsvRows, perfHeader, perfParseCsv, perfCsvCell, perfExport, perfTemplate]
    .map((fn) => fn.toString()).join("\n\n") + "\n";
}

export { perfClean, perfScore, perfAnalyze, perfParseCsv, perfExport, perfTemplate, performanceRuntime };
