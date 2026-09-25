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
  .mono{font-family:'IBM Plex Mono', ui-monospace, monospace;}
  a{color:inherit;}
  button{font-family:inherit;cursor:pointer;}
  input,select,textarea{font-family:inherit;color:inherit;}
  ::selection{background:var(--tinta);color:var(--crema);}
  :focus-visible{outline:2px solid var(--tinta);outline-offset:2px;border-radius:4px;}
  h1,h2,h3{margin:0;font-weight:500;}
`;

export function head(title, extraCss = "") {
  return `<!doctype html>
<html lang="es">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Source+Serif+4:ital,opsz,wght@0,8..60,300..700;1,8..60,300..700&family=IBM+Plex+Mono:wght@400;500;600&display=swap" rel="stylesheet">
<style>${BRAND_CSS}${extraCss}</style>
</head>`;
}

export const STAGE_LABELS = {
  educar: "EDUCAR", entretener: "ENTRETENER", conectar: "CONECTAR", convertir: "CONVERTIR",
};

export const STATUS_LABELS = {
  planned: "PLANIFICADO", grabado: "GRABADO", editing: "EN EDICIÓN",
  scheduled: "PROGRAMADO", published: "PUBLICADO",
};
