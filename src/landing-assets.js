// Capturas del portal para la landing, a 2x (escritorio 2094x1178 / 16:9, móvil 780x1040 / 3:4).
// Viven en R2 bajo landing/ y se sirven por GET /img/lp/<name>.webp con caché inmutable.
// Regenerar: proxy local con la cookie de sesión + Chrome headless --force-device-scale-factor=2
// (viewports 1280 y 390) + ffmpeg crop + libwebp q88 + wrangler r2 object put (CLAVE NUEVA:
// la caché es immutable y una misma clave nunca se sobreescribe).
export const LP_IMG = {
  p1d: "/img/lp/d-p1.webp", p1m: "/img/lp/m-p1.webp",
  // 2 guionizamos: recorte del teleprompter (sin la caja de cámara, que en headless sale vacía)
  p2d: "/img/lp/d-p2c.webp", p2m: "/img/lp/m-p2.webp",
  // 3 editamos: foto propia (mesa de montaje); la original es 724px, no hay versión 2x
  p3d: "/img/lp/edita2-d.webp", p3m: "/img/lp/edita2-m.webp",
  p4d: "/img/lp/d-p4c.webp", p4m: "/img/lp/m-p4c.webp",
  p5d: "/img/lp/d-p5.webp", p5m: "/img/lp/m-p5.webp",
};
