// brand.js — tokens de marca content.fuel + helpers de página (compartido cliente/admin)
// Canon: guía visual v1.2 (06-10) + branding/dossier/recursos/tokens.css.
// Regla dura del canon: Bodoni Moda SOLO display ≥28px; Inter todo lo que se lee;
// datos en Inter con cifras tabulares; el oro viejo es acento de acción, nunca texto sobre claro.

export const T = {
  crema: "#F8F4E9", marca: "#413326", carbon: "#17161C",
  tinta: "#413326",      // texto sobre crema = grafito marrón (la pareja de la marca)
  elevado: "#17161C",    // superficie oscura = carbón (la base oscura del sistema)
  hueso: "#E4E0D8", piedra: "#8A867D", oro: "#B8860B", bronce: "#726329",
  esmeralda: "#12855A", azul: "#2A6BA8", teal: "#1E8A9E", ciruela: "#A569BD",
  rojo: "#C0392B",
  gris: "#8A867D", grisSuave: "#8A867D", linea: "#E4E0D8",
};

// El logotipo: el medidor (aro + aguja + hub) y la F glifo dibujado — maestro positivo sin tile,
// una tinta currentColor (sobre claro va en marrón, sobre oscuro hereda el crema del padre).
// bbox del arte según canon: 220 × 112 aprox → viewBox recortada al arte.
export const LOGO_SVG = `<svg width="38" height="19" viewBox="33.5 79.5 188 96" fill="none" aria-hidden="true"><g transform="translate(6.65 23.75) scale(0.85)"><path d="M 44 152 A 74 74 0 0 1 174.69 104.43" stroke="currentColor" stroke-width="24"/><path d="M 118 152 L 180 152" stroke="currentColor" stroke-width="22"/><circle cx="118" cy="152" r="21" fill="currentColor"/><path fill="currentColor" d="M 0 2.5 Q 0 0 2.5 0 L 45.5 0 Q 48 0 48 2.5 L 48 13.5 Q 48 16 45.5 16 L 18.5 16 Q 16 16 16 18.5 L 16 21.5 Q 16 24 18.5 24 L 31.5 24 Q 34 24 34 26.5 L 34 37.5 Q 34 40 31.5 40 L 18.5 40 Q 16 40 16 42.5 L 16 55.5 Q 16 58 13.5 58 L 2.5 58 Q 0 58 0 55.5 L 0 2.5 Z" transform="translate(204 120)"/></g></svg>`;

// Las fases del indicador — bajo (reposo) · medio (en marcha) · full (al publicar).
// El canon: la aguja barre el dial y la F es el depósito (contorno → hasta la barra media → entera).
// La fase full admite tinta oro (acento oficial de la publicación).
const FASE_ARO = '<path d="M 44 152 A 74 74 0 0 1 174.69 104.43" stroke="C" stroke-width="24"/>';
const FASE_F_CONTORNO = '<path d="M 0 2.5 Q 0 0 2.5 0 L 45.5 0 Q 48 0 48 2.5 L 48 13.5 Q 48 16 45.5 16 L 18.5 16 Q 16 16 16 18.5 L 16 21.5 Q 16 24 18.5 24 L 31.5 24 Q 34 24 34 26.5 L 34 37.5 Q 34 40 31.5 40 L 18.5 40 Q 16 40 16 42.5 L 16 55.5 Q 16 58 13.5 58 L 2.5 58 Q 0 58 0 55.5 L 0 2.5 Z" fill="none" stroke="C" stroke-width="4" transform="translate(204 121)"/>';
const FASE_F_MEDIA = '<path d="M 0 24 L 34 24 L 34 40 L 16 40 L 16 58 L 0 58 Z" fill="C" transform="translate(204 121)"/>';
const FASE_F_LLENA = '<path fill="C" d="M 0 2.5 Q 0 0 2.5 0 L 45.5 0 Q 48 0 48 2.5 L 48 13.5 Q 48 16 45.5 16 L 18.5 16 Q 16 16 16 18.5 L 16 21.5 Q 16 24 18.5 24 L 31.5 24 Q 34 24 34 26.5 L 34 37.5 Q 34 40 31.5 40 L 18.5 40 Q 16 40 16 42.5 L 16 55.5 Q 16 58 13.5 58 L 2.5 58 Q 0 58 0 55.5 L 0 2.5 Z" transform="translate(204 120)"/>';
const FASE_AGUJA = {
  bajo: '<path d="M 118 152 L 66 152" stroke="C" stroke-width="22"/>',
  medio: '<path d="M 118 152 L 118 100" stroke="C" stroke-width="22"/>',
  full: '<path d="M 118 152 L 180 152" stroke="C" stroke-width="22"/>',
};
const FASE_DEPOSITO = {
  bajo: FASE_F_CONTORNO,
  medio: FASE_F_CONTORNO + FASE_F_MEDIA,
  full: FASE_F_LLENA,
};
export function faseSVG(fase = "full", color = "#413326", ancho = 30) {
  const c = FASE_AGUJA[fase] ? color : "#413326";
  const f = FASE_AGUJA[fase] ? fase : "full";
  const aguja = FASE_AGUJA[f].replaceAll("C", c);
  return `<svg width="${ancho}" height="${Math.round(ancho / 1.96)}" viewBox="33.5 79.5 188 96" fill="none" aria-hidden="true"><g transform="translate(6.65 23.75) scale(0.85)">${FASE_ARO.replaceAll("C", c)}${aguja}<circle cx="118" cy="152" r="21" fill="${c}"/>${FASE_DEPOSITO[f].replaceAll("C", c)}</g></svg>`;
}

// Favicon oficial: el medidor sin F sobre tile marrón (el corte del canon: <48px sin F).
export const FAVICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256"><title>content.fuel</title><rect width="256" height="256" rx="52" fill="#413326"/><g transform="translate(-15 4)"><path d="M 44 152 A 74 74 0 0 1 174.69 104.43" fill="none" stroke="#F8F4E9" stroke-width="24"/><path d="M 118 152 L 180 152" fill="none" stroke="#F8F4E9" stroke-width="22"/><circle cx="118" cy="152" r="21" fill="#F8F4E9"/></g></svg>`;

export const BRAND_CSS = `
  :root{
    --crema:#F8F4E9; --tinta:#413326; --carbon:#17161C; --elevado:#17161C;
    --marca:#413326; --hueso:#E4E0D8; --piedra:#8A867D; --oro:#B8860B; --bronce:#726329; --esmeralda:#12855A;
    --gris:#8A867D; --gris-suave:#8A867D; --linea:#E4E0D8; --rojo:#C0392B;
    --azul:#2A6BA8; --teal:#1E8A9E; --ciruela:#A569BD;
    --display:'Bodoni Moda', Georgia, serif;
  }
  *{margin:0;padding:0;box-sizing:border-box;}
  html,body{background:var(--crema);color:var(--tinta);}
  body{font-family:Inter,Arial,sans-serif;}
  .mono{font-family:Inter,Arial,sans-serif;}
  h1,h2,h3{margin:0;font-weight:700;}
  h1{font-family:var(--display);font-weight:700;letter-spacing:-.01em;}
  h2,h3{font-family:Inter,Arial,sans-serif;}
  .display{font-family:var(--display);font-weight:700;}
  .num{font-variant-numeric:tabular-nums;}
  a{color:inherit;}
  button{font-family:inherit;cursor:pointer;}
  input,select,textarea{font-family:inherit;color:inherit;}
  ::selection{background:var(--marca);color:var(--crema);}
  :focus-visible{outline:2px solid var(--oro);outline-offset:2px;border-radius:4px;}
`;

export function head(title, extraCss = "", meta = "") {
  return `<!doctype html>
<html lang="es">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#F8F4E9">
<title>${title}</title>
${meta}
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bodoni+Moda:ital,opsz,wght@0,6..96,400;0,6..96,500;0,6..96,700;1,6..96,500;1,6..96,700&family=Inter:wght@400;500;600;700;800&display=swap">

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
  magnet: '<path d="M5 4h4v7a3 3 0 0 0 6 0V4h4v7a7 7 0 0 1-14 0z"/><path d="M5 4v3h4V4M15 4v3h4V4"/>',
  subida: '<path d="M12 16V4M6.5 9.5 12 4l5.5 5.5"/><path d="M4 20h16"/>',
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
    const ico = (n, s) => { const p = ICONOS[n]; return p ? '<svg width="' + (s || 16) + '" height="' + (s || 16) + '" ' + ICO_ATTRS + '>' + p + '</svg>' : ''; };
    const FASE_AGUJA_RT = { bajo: 'M 118 152 L 66 152', medio: 'M 118 152 L 118 100', full: 'M 118 152 L 180 152' };
    const faseSVG = (fase, color, ancho) => {
      const f = FASE_AGUJA_RT[fase] ? fase : 'full'; const c = color || '#413326'; const a = ancho || 30;
      const fLlena = 'M 0 2.5 Q 0 0 2.5 0 L 45.5 0 Q 48 0 48 2.5 L 48 13.5 Q 48 16 45.5 16 L 18.5 16 Q 16 16 16 18.5 L 16 21.5 Q 16 24 18.5 24 L 31.5 24 Q 34 24 34 26.5 L 34 37.5 Q 34 40 31.5 40 L 18.5 40 Q 16 40 16 42.5 L 16 55.5 Q 16 58 13.5 58 L 2.5 58 Q 0 58 0 55.5 L 0 2.5 Z';
      const fContorno = '<path d="' + fLlena + '" fill="none" stroke="' + c + '" stroke-width="4" transform="translate(204 121)"/>';
      const deposito = f === 'bajo' ? fContorno : (f === 'medio' ? fContorno + '<path d="M 0 24 L 34 24 L 34 40 L 16 40 L 16 58 L 0 58 Z" fill="' + c + '" transform="translate(204 121)"/>' : '<path d="' + fLlena + '" fill="' + c + '" transform="translate(204 120)"/>');
      return '<svg width="' + a + '" height="' + Math.round(a / 1.96) + '" viewBox="33.5 79.5 188 96" fill="none" aria-hidden="true"><g transform="translate(6.65 23.75) scale(0.85)"><path d="M 44 152 A 74 74 0 0 1 174.69 104.43" stroke="' + c + '" stroke-width="24"/><path d="' + FASE_AGUJA_RT[f] + '" stroke="' + c + '" stroke-width="22"/><circle cx="118" cy="152" r="21" fill="' + c + '"/>' + deposito + '</g></svg>';
    };`;

export const STAGE_LABELS = {
  educar: "EDUCAR", entretener: "ENTRETENER", conectar: "CONECTAR", convertir: "CONVERTIR",
};

export const STATUS_LABELS = {
  planned: "PLANIFICADO", grabado: "GRABADO", editing: "EN EDICIÓN",
  scheduled: "PROGRAMADO", published: "PUBLICADO",
};
