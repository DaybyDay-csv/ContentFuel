// brand.js — tokens de marca DaybyDay + helpers de página (compartido cliente/admin)

export const T = {
  crema: "#FAF8F3", tinta: "#14131A", elevado: "#1C1B24",
  gris: "#6E6C75", grisSuave: "#A9A6B0", linea: "#DCD8CE", rojo: "#B3362B",
};

export const LOGO_SVG = `<svg width="34" height="34" viewBox="0 0 200 200" fill="none" aria-hidden="true">
  <circle cx="100" cy="100" r="41.5" stroke="currentColor" stroke-width="14"/>
  <circle cx="141.5" cy="100" r="13" fill="currentColor"/><circle cx="124.4" cy="133.6" r="13" fill="currentColor"/>
  <circle cx="92.8" cy="140.9" r="13" fill="currentColor"/><circle cx="64.4" cy="121.4" r="13" fill="currentColor"/>
  <circle cx="64.1" cy="79.3" r="13" fill="currentColor"/><circle cx="92.8" cy="59.1" r="13" fill="currentColor"/>
  <circle cx="124.4" cy="66.4" r="13" fill="currentColor"/><circle cx="100" cy="100" r="13" fill="currentColor"/>
</svg>`;

export const BRAND_CSS = `
  :root{
    --crema:#FAF8F3; --tinta:#14131A; --elevado:#1C1B24;
    --gris:#6E6C75; --gris-suave:#A9A6B0; --linea:#DCD8CE; --rojo:#B3362B;
  }
  *{margin:0;padding:0;box-sizing:border-box;}
  html,body{background:var(--crema);color:var(--tinta);}
  body{font-family:'Source Serif 4', Georgia, serif;}
  .mono{font-family:'Helvetica Neue', Helvetica, Arial, sans-serif;}
  h1,h2,h3{font-family:'Source Serif 4', Georgia, serif;}
  a{color:inherit;}
  button{font-family:inherit;cursor:pointer;}
  input,select,textarea{font-family:inherit;color:inherit;}
  ::selection{background:var(--tinta);color:var(--crema);}
  :focus-visible{outline:2px solid var(--tinta);outline-offset:2px;border-radius:4px;}
  h1,h2,h3{margin:0;font-weight:500;}
`;

export function head(title, extraCss = "", meta = "") {
  return `<!doctype html>
<html lang="es">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#FAF8F3">
<title>${title}</title>
${meta}
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>

<style>${BRAND_CSS}${extraCss}</style>
</head>`;
}

// ---------- iconografía de la casa (cero emojis) ----------
// Línea fina (stroke 1.6), monocromo (currentColor), viewBox 24, fill none. Trazos geométricos
// simples para que aguanten a 14-16 px. `ico(nombre, tam)` se usa en el servidor (plantillas de
// las páginas) y `ICO_RUNTIME` se inyecta en el <script> inline para tener el mismo helper en el
// navegador — una sola fuente para ambos (ICONOS).
export const ICONOS = {
  rayo: '<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  calendario: '<rect x="3" y="4.5" width="18" height="17" rx="2"/><path d="M8 2.5v4M16 2.5v4M3 10h18"/>',
  tarjeta: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>',
  grafico: '<path d="M3 20.5h18M7 20.5V11M12 20.5V4M17 20.5v-6"/>',
  ojo: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/>',
  play: '<path d="M6.5 4.2 19 12 6.5 19.8V4.2z"/>',
  candado: '<rect x="4" y="10.5" width="16" height="10.5" rx="2"/><path d="M8 10.5V7a4 4 0 0 1 8 0v3.5"/>',
  flecha: '<path d="M4 12h14.5M13 6.5l5.5 5.5-5.5 5.5"/>',
  refresco: '<path d="M19.6 14.6a8 8 0 1 1-1.9-8.2L21 9"/><path d="M21.2 3.6V9H15.8"/>',
  alerta: '<path d="M10.3 4.1 2 18.2A2 2 0 0 0 3.7 21h16.6a2 2 0 0 0 1.7-2.8L13.7 4.1a2 2 0 0 0-3.4 0z"/><path d="M12 9.5v4"/><path d="M12 17.2h.01"/>',
  dinero: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.4"/><path d="M6 12h.01M18 12h.01"/>',
  video: '<rect x="2.5" y="6" width="13" height="12" rx="2"/><path d="M15.5 11.2 21.5 7.5v9l-6-3.7z"/>',
  tijera: '<circle cx="6" cy="6" r="2.6"/><circle cx="6" cy="18" r="2.6"/><path d="M8.2 7.6 20 18M20 6 8.2 16.4"/>',
  enlace: '<path d="M10 13.5a4.6 4.6 0 0 0 6.9.5l2.8-2.8a4.6 4.6 0 0 0-6.5-6.5l-1.6 1.6"/><path d="M14 10.5a4.6 4.6 0 0 0-6.9-.5l-2.8 2.8a4.6 4.6 0 0 0 6.5 6.5l1.6-1.6"/>',
  usuario: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7.5" r="3.8"/>',
};
const ICO_ATTRS = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-.14em;flex:none" aria-hidden="true"';
export function ico(nombre, tam = 16) {
  const p = ICONOS[nombre];
  if (!p) return "";
  return `<svg width="${tam}" height="${tam}" ${ICO_ATTRS}>${p}</svg>`;
}
// mismo helper para el <script> inline de las páginas (el navegador no importa módulos ESM)
export const ICO_RUNTIME = `const ICONOS = ${JSON.stringify(ICONOS)};
    const ICO_ATTRS = '${ICO_ATTRS}';
    const ico = (n, s) => { const p = ICONOS[n]; return p ? '<svg width="' + (s || 16) + '" height="' + (s || 16) + '" ' + ICO_ATTRS + '>' + p + '</svg>' : ''; };`;

export const STAGE_LABELS = {
  educar: "EDUCAR", entretener: "ENTRETENER", conectar: "CONECTAR", convertir: "CONVERTIR",
};

export const STATUS_LABELS = {
  planned: "PLANIFICADO", grabado: "GRABADO", editing: "EN EDICIÓN",
  scheduled: "PROGRAMADO", published: "PUBLICADO",
};
