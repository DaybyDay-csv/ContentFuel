// Capturas reales del portal para la landing (escritorio 1066x600 y móvil 390x520) y las dos
// piezas de foto/diagrama del paso "Editamos".
// Los ficheros viven en R2 bajo landing/ y se sirven por GET /img/lp/<name>.webp con caché
// inmutable, así el HTML de la landing no carga megas de base64.
// Regenerar: captura de /app (viewport 1280 escritorio / 390 móvil) + ffmpeg crop +
// libwebp -quality 80/82 + `wrangler r2 object put portal-drops/landing/<name>.webp`.
export const LP_IMG = {
  hero: "/img/lp/hero.webp",
  // 1 investigamos · 2 guionizamos · 3 editamos (foto) · 4 publicamos (calendario) · 5 medimos
  p1d: "/img/lp/p1final.webp", p1m: "/img/lp/m1.webp",
  p2d: "/img/lp/p2final.webp", p2m: "/img/lp/m2.webp",
  p3d: "/img/lp/edita2-d.webp", p3m: "/img/lp/edita2-m.webp",
  p4d: "/img/lp/p3final.webp", p4m: "/img/lp/m3.webp",
  p5d: "/img/lp/p4final.webp", p5m: "/img/lp/m4.webp",
};
