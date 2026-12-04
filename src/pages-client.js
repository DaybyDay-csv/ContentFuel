// pages-client.js — App del cliente: rail + HOY · CALENDARIO · ANÁLISIS · FUNCIONALIDADES (tiers)
import { BRAND_CSS, LOGO_SVG, STAGE_LABELS, STATUS_LABELS, ico, ICO_RUNTIME } from "./brand.js";
import { LP_IMG } from "./landing-assets.js";

// clientHead — el esqueleto de brand.js:72-88 con el sello de la familia cliente. BRAND_CSS entra
// intacto salvo la familia de UI (misma pila, ahora token); el resto de tokens vive en :root.
const BRAND_UI = BRAND_CSS
  .replace("body{font-family:Inter,Arial,sans-serif;}", "body{font-family:var(--fuente-ui);}")
  .replace(".mono{font-family:Inter,Arial,sans-serif;}", ".mono{font-family:var(--fuente-ui);}")
  .replace("h2,h3{font-family:Inter,Arial,sans-serif;}", "h2,h3{font-family:var(--fuente-ui);}");
const CLIENT_STAMP = `/* Hallmark · páginas cliente content.fuel · tokens de brand.js intactos · posture: editorial */
/* Hallmark · pre-emit critique: P5 H4 E5 S4 R5 V5 · weakest: E, el sistema de marca está bloqueado; el arreglo es mecánico y conserva la identidad del hero condensado */
html,body{overflow-x:clip;}`;
const CLIENT_ROOT = `
  :root{
    --fuente-ui:Inter,Arial,sans-serif;
    --fuente-cond:'HelveticaNeue-CondensedBlack','Helvetica Neue Condensed Black',Anton,'Arial Narrow',sans-serif;
    --papel:#FFFCF5;
    --sombra-suave:rgba(20,19,26,.08); --sombra-media:rgba(20,19,26,.22); --sombra-fuerte:rgba(20,19,26,.25);
    --velo:rgba(20,19,26,.55); --velo-fuerte:rgba(20,19,26,.78); --velo-barra:rgba(20,19,26,.85); --velo-total:rgba(20,19,26,.9);
    --velo-tenue:rgba(20,19,26,.25); --velo-piel:rgba(20,19,26,.45); --velo-solido:rgba(20,19,26,.92);
    --crema-08:rgba(248,244,233,.08); --crema-12:rgba(248,244,233,.12); --crema-18:rgba(248,244,233,.18);
    --crema-20:rgba(248,244,233,.2); --crema-25:rgba(248,244,233,.25); --crema-30:rgba(248,244,233,.3);
    --crema-35:rgba(248,244,233,.35); --crema-45:rgba(248,244,233,.45); --crema-50:rgba(248,244,233,.5);
    --crema-72:rgba(248,244,233,.72); --crema-78:rgba(248,244,233,.78);
    --tp-sombra:rgba(0,0,0,.9); --tp-sombra-fuerte:rgba(0,0,0,.95); --tp-borde:rgba(128,128,128,.4);
    --esmeralda-fondo:#E1E9DB; --esmeralda-borde:#BFD8C5; --esmeralda-claro:#B7D9BF; --esmeralda-texto:#0F6B4A;
    --rojo-fondo:#F6EFEA; --rojo-borde:#EFD8CD;
    /* tokens de la landing y del teleprompter (regla 48: ni un color ni una familia fuera de aquí) */
    --gris-texto:#5C5147; --gris-placeholder:#6E665C;
    --sombra-calida:rgba(65,51,38,.15);
    --fuente-tp:'Helvetica Neue',Helvetica,Arial,sans-serif;
    /* Etapas: un color sólido por etapa (se asocia de un vistazo). Estados: color suave + punto. */
    --st-educar:#35485C; --st-entretener:#A8492C; --st-conectar:#7C4A64; --st-convertir:#8A6410;
    --est-plan:#F1EEE7; --est-plan-t:#6B6259;
    --est-grab:#E7E2D9; --est-grab-t:#3E332A;
    --est-edit:#E4E9EE; --est-edit-t:#35485C;
    --est-prog:#F6ECD4; --est-prog-t:#8A6410;
    --est-pub:#E1E9DB; --est-pub-t:#0F6B4A;
  }`;
// cada CSS de página va sellado con su propio :root: un render que monte la página con head() de
// brand.js en vez de clientHead() recibe igualmente --papel, --fuente-ui y --fuente-cond.
const sellar = (css) => `${CLIENT_STAMP}${CLIENT_ROOT}${css}`;

// ---- SEO ----
// Canónico, robots y sociales en un solo sitio. La imagen OG vive en /og.png (src/seo-assets.js).
const CANON = "https://content-fuel.com";
const OG_IMAGE = CANON + "/og.png";
const escAttr = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function seoMeta({ title, desc, path = "/", robots = "index,follow", type = "website" }) {
  const url = CANON + (path === "/" ? "/" : path.replace(/\/$/, ""));
  const t = escAttr(title || "content.fuel");
  const d = escAttr(desc || "");
  return `<meta name="description" content="${d}">
<link rel="canonical" href="${url}">
<meta name="robots" content="${robots}">
<meta property="og:type" content="${type}">
<meta property="og:site_name" content="content.fuel">
<meta property="og:locale" content="es_ES">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${t}">
<meta property="og:description" content="${d}">
<meta property="og:image" content="${OG_IMAGE}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="content.fuel: tu equipo de contenido para tu marca personal">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${t}">
<meta name="twitter:description" content="${d}">
<meta name="twitter:image" content="${OG_IMAGE}">`;
}

// Datos estructurados de la landing: organización + servicio + las preguntas que se ven en la página.
function landingJsonLd() {
  const data = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": CANON + "/#organizacion",
        name: "content.fuel",
        url: CANON + "/",
        logo: CANON + "/favicon.svg",
        image: OG_IMAGE,
        email: "contact@content-fuel.com",
        description: "Servicio de contenido para marcas personales: investigación del nicho, guion, edición y publicación en redes.",
        areaServed: { "@type": "Country", name: "España" }
      },
      {
        "@type": "Service",
        "@id": CANON + "/#servicio",
        name: "Contenido para marcas personales",
        serviceType: "Investigación, guion, edición y publicación de contenido en redes sociales",
        provider: { "@id": CANON + "/#organizacion" },
        areaServed: { "@type": "Country", name: "España" },
        description: "Investigamos el nicho del cliente, escribimos con su voz, editamos y publicamos 20 vídeos al mes en Instagram, TikTok, YouTube Shorts y LinkedIn. El cliente graba 20 minutos al día."
      },
      {
        "@type": "FAQPage",
        "@id": CANON + "/#faq",
        mainEntity: [
          {
            "@type": "Question",
            name: "¿Cómo sé que esto está funcionando?",
            acceptedAnswer: { "@type": "Answer", text: "Cada pieza sale con su link de atribución, así que cuando alguien llega por ella sabemos qué vídeo lo trajo. En tu portal ves vistas, guardados y alcance de cada vídeo; en la sesión mensual cruzamos esa medición con los contactos que entraron y decidimos qué repetir." }
          },
          {
            "@type": "Question",
            name: "¿Me obligáis a leer un guión robótico?",
            acceptedAnswer: { "@type": "Answer", text: "No. Cada pieza viene con la información justa para mentalizarte y unos bullets para hacerlo con tus palabras. El guión palabra por palabra es opcional, para los días que no quieres pensar." }
          },
          {
            "@type": "Question",
            name: "¿En qué redes publicáis?",
            acceptedAnswer: { "@type": "Answer", text: "Instagram (Reels), TikTok, YouTube Shorts y LinkedIn. En el onboarding acordamos dónde vive tu audiencia y qué frecuencia quieres." }
          },
          {
            "@type": "Question",
            name: "¿Por qué mínimo 3 meses?",
            acceptedAnswer: { "@type": "Answer", text: "Porque el mes 1 arrancamos el motor (investigación, plan, primeros vídeos), el mes 2 optimizamos con datos reales y el mes 3 escalamos lo que funciona. No es un experimento de dos semanas." }
          },
          {
            "@type": "Question",
            name: "¿Cuánto tiempo necesito yo al día?",
            acceptedAnswer: { "@type": "Answer", text: "Entre 10 y 20 minutos de grabación. Del resto nos encargamos nosotros." }
          }
        ]
      }
    ]
  };
  return `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>`;
}

function clientHead(title, extraCss = "", meta = "") {
  return `<!doctype html>
<html lang="es">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#F8F4E9">
<title>${title}</title>
${meta}
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png">
<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16.png">
<link rel="shortcut icon" href="/favicon.ico" sizes="32x32">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bodoni+Moda:ital,opsz,wght@0,6..96,400;0,6..96,500;0,6..96,700;1,6..96,500;1,6..96,700&family=Inter:wght@400;500;600;700;800&display=swap">

<style>${CLIENT_STAMP}
${BRAND_UI}${extraCss}</style>
</head>`;
}

const APP_CSS = sellar(`
  body{min-height:100vh;}
  /* disciplina tipográfica estilo landing: serif SOLO en titulares grandes, sans en todo lo funcional */
  body{font-family:var(--fuente-ui);}
  .saludo,.titulo,.modal h3,#dragov .dz .big{font-family:var(--display);}
  .rail{position:fixed;left:0;top:0;bottom:0;width:232px;background:var(--tinta);color:var(--crema);display:flex;flex-direction:column;padding:26px 18px 22px;z-index:5;}
  .rail .brand{display:flex;align-items:center;gap:10px;color:var(--crema);padding:0 10px;}
  .rail .brand span{font-family:var(--fuente-ui);font-size:11.5px;font-weight:600;}
  .rail nav{margin-top:30px;display:flex;flex-direction:column;gap:4px;}
  .rail nav button{background:none;border:none;color:var(--gris-suave);text-align:left;padding:12px 12px;font-family:var(--fuente-ui);font-size:12px;font-weight:600;border-radius:8px;cursor:pointer;transition:background .12s;}
  .rail nav button:hover{color:var(--crema);}
  .rail nav button.on{background:var(--crema-12);color:var(--crema);}
  .rail .bottom{margin-top:auto;display:flex;flex-direction:column;gap:10px;}
  .tierchip{display:block;width:100%;background:var(--crema-08);border:1px solid var(--crema-18);border-radius:10px;color:var(--crema);padding:11px 12px;cursor:pointer;text-align:left;}
  .tierchip .k,.tierchip .v,.tierchip .m{display:block;}
  .tierchip .k{font-family:var(--fuente-ui);font-size:11px;color:var(--gris-suave);}
  .tierchip .v{font-family:var(--fuente-ui);font-size:13px;font-weight:600;margin-top:3px;}
  .tierchip .m{font-size:11.5px;color:var(--gris-suave);margin-top:5px;font-style:italic;}
  .rail a.pablo{display:block;text-align:center;background:var(--crema);color:var(--tinta);border-radius:8px;padding:11px;font-family:var(--fuente-ui);font-size:11px;font-weight:600;text-decoration:none;}
  .rail a.salir{font-family:var(--fuente-ui);font-size:11px;color:var(--gris-suave);text-decoration:none;text-align:center;}
  main.contenido{margin-left:232px;min-height:100vh;}
  .mhead{display:none;}
  .bottombar{display:none;}
  .wrap{max-width:900px;margin:0 auto;padding:44px 30px 80px;}
  .saludo{font-size:40px;font-weight:700;line-height:1.1;letter-spacing:-.01em;}
  .metafila{font-family:var(--fuente-ui);font-size:11px;font-weight:600;color:var(--gris);}
  /* Rediseño HOY: HOY ya no emite .fasebanner ni .estrategia. El .fasebanner se conserva porque renderGaleria
     (MIS VÍDEOS) sigue usándolas, normalizado a paleta (informe 4.2 «normalizar a paleta»): los tokens verdes/ámbar
     de fase (#12855A/#E1E9DB, #B8860B/#E4E0D8) están eliminados — grabación y edición heredan el estilo base
     tinta/#fff; la fase ya la dice el texto del banner. La variante oscura de calendarización ya era paleta. */
  .fasebanner{margin-top:20px;border:1.5px solid var(--tinta);border-radius:12px;padding:16px 20px;background:var(--papel);display:flex;gap:16px;align-items:center;}
  .fasebanner.fase-calendarizacion{border-color:var(--tinta);background:var(--elevado);color:var(--crema);}
  .fasebanner.fase-calendarizacion .fase-d{color:var(--gris-suave);}
  .fase-icon{font-size:28px;display:flex;align-items:center;flex:none;}
  .fase-t{font-size:16px;font-weight:600;}
  .fase-d{font-size:13.5px;color:var(--gris);margin-top:3px;}
  .card{border:1.5px solid var(--linea);border-radius:12px;background:var(--papel);padding:30px 34px;margin-top:28px;}
  .chips{display:flex;gap:10px;flex-wrap:wrap;align-items:center;}
  /* Etapa = recuadro de color sólido · Estado = píldora suave con punto (dos lenguajes, no se confunden) */
  .fchip{font-family:var(--fuente-ui);font-size:10.5px;font-weight:600;padding:5px 9px;border-radius:5px;color:var(--crema);letter-spacing:.02em;text-transform:none;display:inline-block;white-space:nowrap;}
  .echip{display:inline-flex;align-items:center;gap:6px;font-family:var(--fuente-ui);font-size:11px;font-weight:600;padding:5px 10px;border-radius:999px;white-space:nowrap;text-transform:none;}
  .echip i{width:6px;height:6px;border-radius:50%;background:currentColor;display:block;flex:0 0 auto;}
  .echip.plan{background:var(--est-plan);color:var(--est-plan-t);}
  .echip.grab{background:var(--est-grab);color:var(--est-grab-t);}
  .echip.edit{background:var(--est-edit);color:var(--est-edit-t);}
  .echip.prog{background:var(--est-prog);color:var(--est-prog-t);}
  .echip.pub{background:var(--est-pub);color:var(--est-pub-t);}
  .guionbox{max-height:50vh;overflow-y:auto;-webkit-overflow-scrolling:touch;border:1px solid var(--linea);border-radius:10px;background:var(--papel);padding:16px 18px;margin-top:10px;white-space:pre-wrap;font-size:16.5px;line-height:1.65;}
  .metafila .fchip{margin-right:2px;}
  .chip{font-family:var(--fuente-ui);font-size:11px;font-weight:600;padding:5px 10px;border-radius:4px;background:var(--tinta);color:var(--crema);}
  .chip.ghost{background:transparent;color:var(--gris);border:1px solid var(--linea);}
  .titulo{font-size:30px;font-weight:500;margin-top:16px;line-height:1.2;}
  .bloque{margin-top:22px;}
  .bloque .k{font-family:var(--fuente-ui);font-size:11px;font-weight:600;color:var(--gris);}
  .bloque .v{margin-top:8px;font-size:17px;line-height:1.55;}
  .bullets{margin:8px 0 0;padding-left:20px;}
  .bullets li{margin:7px 0;font-size:17px;line-height:1.5;}
  details.guion{margin-top:22px;border:1px solid var(--linea);border-radius:10px;background:var(--elevado);color:var(--crema);}
  .scriptopen{margin-top:10px;padding:18px 20px;border:1px solid var(--linea);border-radius:10px;background:var(--elevado);color:var(--crema);font-family:var(--fuente-ui);font-size:15px;line-height:1.75;white-space:pre-wrap;}
  details.guion summary{cursor:pointer;padding:14px 20px;font-family:var(--fuente-ui);font-size:11.5px;font-weight:600;color:var(--gris-suave);list-style:none;}
  details.guion summary::marker{display:none;}
  details.guion .script{padding:6px 22px 20px;font-family:var(--fuente-ui);font-size:13.5px;line-height:1.7;white-space:pre-wrap;}
  .copiar{min-height:44px;padding:13px 18px;font-family:var(--fuente-ui);font-size:11px;font-weight:600;background:transparent;color:var(--tinta);border:1px solid var(--linea);border-radius:8px;cursor:pointer;}
  .copiar.primario{background:var(--tinta);color:var(--crema);border-color:var(--tinta);}
  .modal .copiar{margin-top:12px;}
  .estadotit{display:block;margin-top:18px;font-family:var(--fuente-ui);font-size:13px;font-weight:600;}
  .acciones{display:flex;gap:12px;flex-wrap:wrap;}
  .drop{margin-top:28px;border:1.5px dashed var(--gris);border-radius:12px;padding:38px 26px;text-align:center;color:var(--gris-texto);transition:border-color .15s,color .15s,background-color .15s;cursor:pointer;}
  .drop.over{border-color:var(--tinta);color:var(--tinta);background:var(--papel);}
  .drop.protagonista{border:1.5px solid var(--tinta);background:var(--papel);}
  .drop.compacta{padding:14px 16px;}
  .drop.compacta .d1{font-size:12px;}
  .drop .d1{font-size:19px;font-weight:500;}
  .drop .d2{font-family:var(--fuente-ui);font-size:11px;margin-top:8px;color:var(--gris-texto);}
  .progreso{margin-top:16px;height:6px;background:var(--linea);border-radius:3px;overflow:hidden;display:none;}
  .progreso i{display:block;height:100%;width:100%;background:var(--tinta);transform:scaleX(var(--p,0));transform-origin:left;transition:transform .2s;}
  .cadena{margin-top:24px;display:flex;align-items:center;gap:10px;flex-wrap:wrap;}
  .cadena .estado{font-family:var(--fuente-ui);font-size:11px;font-weight:600;padding:6px 12px;border-radius:999px;border:1px solid var(--linea);color:var(--gris);}
  .cadena .estado.plan{background:var(--est-plan);color:var(--est-plan-t);border-color:transparent;}
  .cadena .estado.grab{background:var(--est-grab);color:var(--est-grab-t);border-color:transparent;}
  .cadena .estado.edit{background:var(--est-edit);color:var(--est-edit-t);border-color:transparent;}
  .cadena .estado.prog{background:var(--est-prog);color:var(--est-prog-t);border-color:transparent;}
  .cadena .estado.pub{background:var(--est-pub);color:var(--est-pub-t);border-color:transparent;}
  .cadena .estado.done{border-color:var(--linea);color:var(--gris-suave);background:transparent;}
  .cadena .estado.actual{border:2px solid currentColor;font-weight:700;}
  .cadena .flecha{color:var(--gris-suave);}
  .proxima{border:1px solid var(--linea);border-radius:10px;padding:18px 22px;margin-top:28px;background:var(--papel);transition:border-color .12s;width:100%;text-align:left;}
  .proxima:hover{border-color:var(--tinta);}
  .proxima .k{font-family:var(--fuente-ui);font-size:11px;font-weight:600;color:var(--gris);}
  .proxima .t{margin-top:6px;font-size:19px;}
  .proxima .ir{background:none;border:none;padding:0;font-family:var(--fuente-ui);font-size:11px;font-weight:600;color:var(--tinta);cursor:pointer;}
  .proxima .ir:hover{color:var(--rojo);}
  .verplan{font-family:var(--fuente-ui);font-size:11px;font-weight:600;color:var(--gris);text-decoration:none;border-bottom:1px solid var(--linea);}
  .verplan:hover{color:var(--tinta);border-color:var(--tinta);}
  .mesnav{display:flex;align-items:center;justify-content:space-between;margin-bottom:20px;}
  .mesnav .m{font-family:var(--fuente-ui);font-size:13px;font-weight:600;}
  .mesnav button{background:none;border:1px solid var(--linea);border-radius:8px;padding:10px 16px;font-family:var(--fuente-ui);font-size:13px;}
  .cal{display:grid;grid-template-columns:repeat(7,1fr);gap:7px;}
  .cal .dow{font-family:var(--fuente-ui);font-size:11px;color:var(--gris);text-align:center;padding-bottom:2px;}
  .cal .dia{min-height:92px;border:1px solid var(--linea);border-radius:8px;padding:8px;background:var(--papel);font-family:var(--fuente-ui);font-size:11px;color:var(--gris-texto);}
  .cal .dia.q2{background:transparent;border-style:dashed;opacity:.75;}
  .quincenas{display:flex;gap:10px;margin-bottom:14px;flex-wrap:wrap;}
  .qbadge{font-family:var(--fuente-ui);font-size:11px;font-weight:600;padding:6px 12px;border-radius:999px;border:1px solid var(--linea);background:var(--papel);color:var(--tinta);}
  .qbadge.q2{border-style:dashed;background:transparent;color:var(--gris);}
  .qnext{font-family:var(--fuente-ui);font-size:11px;font-weight:600;color:var(--gris);align-self:center;}
  .cal .dia.out{background:transparent;border-style:dashed;color:var(--gris-suave);}
  .cal .dia.hoy{border:1.5px solid var(--rojo);}
  .cal .pieza{margin-top:6px;font-size:12px;line-height:1.35;color:var(--tinta);border-top:2px solid var(--linea);padding-top:5px;cursor:pointer;border-radius:0 0 4px 4px;}
  .cal .pieza:hover{background:var(--crema);}
  .cal .pieza .st{display:block;font-family:var(--fuente-ui);font-size:11px;color:var(--gris);margin-top:3px;}
  /* T6.8 (fase F): marca «EN EDICIÓN» en el día del plan — mismo estilo de estados, realzada */
  .cal .pieza .st.editando{color:var(--tinta);font-weight:700;}
  /* T7.3 (fase G): el calendario distingue calendarizado (scheduled) de posteado (published)
     por estilo, no solo por texto: programada realzada (en camino), publicada atenuada (hecha) */
  .cal .pieza.programada .st{color:var(--tinta);font-weight:700;}
  .cal .pieza.publicada{opacity:.5;}
  .cal .pieza.publicada .st{font-weight:700;}
  /* T6.8 (fase F): desplegable por quincena en MIS VÍDEOS (aquí ambas Q son visibles) */
  .gq{margin-top:14px;border:1.5px solid var(--linea);border-radius:12px;background:var(--papel);overflow:hidden;}
  .gq summary{cursor:pointer;list-style:none;padding:14px 18px;display:flex;gap:10px;align-items:center;justify-content:space-between;font-family:var(--fuente-ui);font-size:11px;font-weight:600;color:var(--tinta);}
  .gq summary::-webkit-details-marker{display:none;}
  .gq summary:hover{background:var(--crema);}
  .gq[open] summary{border-bottom:1.5px solid var(--linea);}
  .gq .cnt{font-family:var(--fuente-ui);font-size:11px;font-weight:600;color:var(--gris);}
  .gq .cuerpo{padding:16px;}
  .qlock{display:inline-flex;align-items:center;gap:5px;background:var(--tinta);color:var(--crema);border-radius:4px;padding:5px 10px;font-family:var(--fuente-ui);font-size:11px;font-weight:600;white-space:nowrap;}
  .leyenda{display:flex;gap:18px;flex-wrap:wrap;margin-top:16px;font-family:var(--fuente-ui);font-size:11px;color:var(--gris);}
  .periodos{display:flex;gap:14px;flex-wrap:wrap;margin-bottom:26px;}
  .periodos button{background:none;border:1px solid var(--linea);border-radius:999px;padding:11px 18px;font-family:var(--fuente-ui);font-size:11px;font-weight:600;color:var(--gris);}
  .periodos button.on{background:var(--tinta);border-color:var(--tinta);color:var(--crema);}
  .podio{display:grid;grid-template-columns:1fr 1fr 1fr;gap:14px;}
  .podio .p{border:1.5px solid var(--linea);border-radius:10px;background:var(--papel);padding:18px 18px 16px;}
  .podio .p.p1{background:var(--tinta);border-color:var(--tinta);color:var(--crema);}
  .podio .pos{font-family:var(--fuente-ui);font-size:11px;font-weight:600;color:var(--gris);}
  .podio .p.p1 .pos{color:var(--crema-72);}
  .podio video{width:100%;max-height:240px;background:var(--tinta);border-radius:8px;aspect-ratio:16/10;object-fit:contain;margin-bottom:12px;}
  .podio .novid{width:100%;background:var(--tinta);border-radius:8px;aspect-ratio:16/10;display:flex;align-items:center;justify-content:center;color:var(--crema-72);font-family:var(--fuente-ui);font-size:11px;margin-bottom:12px;}
  .podio .stats{display:flex;gap:14px;flex-wrap:wrap;margin-top:12px;border-top:1px solid var(--linea);padding-top:12px;}
  .podio .p.p1 .stats{border-color:var(--crema-25);}
  .podio .stats .s .n{font-size:18px;font-weight:600;color:var(--esmeralda);}
  .podio .p.p1 .stats .s .n{color:var(--esmeralda-claro);}
  .podio .stats .s .k{font-family:var(--fuente-ui);font-size:11px;color:var(--gris);margin-top:2px;}
  .podio .p.p1 .stats .s .k{color:var(--crema-72);}
  .lblmid{font-family:var(--fuente-ui);font-size:11px;font-weight:600;color:var(--gris);margin:34px 0 14px;}
  .podio .tt{font-size:17px;font-weight:600;margin-top:8px;line-height:1.3;font-family:var(--fuente-ui);}
  .podio .mm{margin-top:10px;font-family:var(--fuente-ui);font-size:11px;color:var(--gris);}
  .podio .p.p1 .mm{color:var(--gris-suave);}
  .totales{margin-top:22px;display:flex;gap:26px;flex-wrap:wrap;border-top:1px solid var(--linea);padding-top:18px;}
  .totales .t .n{font-size:30px;font-weight:500;color:var(--esmeralda);}
  .totales .t .k{font-family:var(--fuente-ui);font-size:11px;color:var(--gris);margin-top:2px;}
  .nota{margin-top:26px;font-size:15px;color:var(--gris);font-style:italic;}
  .vacio{border:1px dashed var(--linea);border-radius:10px;padding:34px;text-align:center;color:var(--gris);font-size:16px;}
  .toast{position:fixed;left:50%;transform:translateX(-50%);bottom:90px;background:var(--tinta);color:var(--crema);border-radius:8px;padding:12px 22px;font-family:var(--fuente-ui);font-size:12px;display:none;z-index:30;}
  /* ---- funcionalidades ---- */
  .fgrid{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:28px;}
  .fcard{border:1.5px solid var(--linea);border-radius:12px;background:var(--papel);padding:22px 22px 18px;display:flex;flex-direction:column;gap:10px;}
  .fcard.disponible{border-color:var(--tinta);}
  .fcard .head{display:flex;justify-content:space-between;align-items:flex-start;gap:10px;}
  .fcard .nombre{font-size:20px;font-weight:500;line-height:1.25;}
  .fcard .badge{font-family:var(--fuente-ui);font-size:11px;font-weight:600;padding:4px 8px;border-radius:4px;background:var(--tinta);color:var(--crema);white-space:nowrap;}
  .fcard .badge.lock{background:transparent;color:var(--gris);border:1px solid var(--linea);}
  .fcard .badge.pronto{background:transparent;color:var(--gris);border:1px dashed var(--gris-suave);}
  .fcard .desc{font-size:14.5px;line-height:1.5;color:var(--gris);flex:1;}
  .fcard .acc{display:flex;justify-content:flex-end;}
  .fcard .badge.soon{background:transparent;color:var(--gris);border:1px dashed var(--gris-suave);}
  .fcard .badge.okchip{background:transparent;color:var(--esmeralda);border:1px solid var(--esmeralda);}
  .fcard .votos{color:var(--gris);font-size:13px;font-style:italic;}
  .fcard button.go.voted{background:var(--esmeralda-fondo);color:var(--esmeralda-texto);border:1.5px solid var(--esmeralda-borde);}
  #sosbtn{position:fixed;right:26px;bottom:26px;z-index:18;width:52px;height:52px;border-radius:50%;border:1.5px solid var(--tinta);background:var(--tinta);color:var(--crema);font-family:var(--fuente-ui);font-size:24px;font-weight:700;cursor:pointer;box-shadow:0 0 0 3px var(--crema),0 10px 26px var(--sombra-fuerte);}
  #sosbtn:hover{background:var(--rojo);border-color:var(--rojo);}
  .sosov{position:fixed;inset:0;background:var(--velo);display:none;align-items:center;justify-content:center;z-index:22;padding:20px;}
  .sosov.on{display:flex;}
  .sosbox{background:var(--crema);color:var(--tinta);max-width:480px;width:100%;border-radius:14px;padding:28px;border:1.5px solid var(--linea);box-shadow:0 20px 50px var(--sombra-media);}
  .sosbox .chip{display:inline-block;background:var(--tinta);color:var(--crema);font-family:var(--fuente-ui);font-size:11px;font-weight:600;padding:5px 10px;border-radius:4px;}
  .sostipos{display:flex;gap:8px;flex-wrap:wrap;margin-top:16px;}
  .sostipo{background:var(--papel);border:1.5px solid var(--linea);border-radius:999px;padding:10px 14px;font-family:var(--fuente-ui);font-size:11px;font-weight:600;color:var(--gris-texto);cursor:pointer;}
  .sostipo.on{background:var(--tinta);border-color:var(--tinta);color:var(--crema);}
  .sosbox textarea{width:100%;margin-top:14px;border:1px solid var(--linea);border-radius:10px;padding:12px;font-family:inherit;font-size:15px;background:var(--papel);resize:vertical;}
  .sosctx{font-family:var(--fuente-ui);font-size:11px;font-weight:600;color:var(--gris);margin-top:8px;}
  .sosbox .cta{margin-top:16px;display:flex;gap:8px;flex-wrap:wrap;}
  .sosbox .cta button{background:var(--tinta);border:none;color:var(--crema);border-radius:8px;padding:12px 16px;font-family:var(--fuente-ui);font-size:11px;font-weight:600;cursor:pointer;}
  .sosbox .cta a{background:transparent;border:1.5px solid var(--rojo);color:var(--rojo);border-radius:8px;padding:12px 16px;font-family:var(--fuente-ui);font-size:11px;font-weight:600;text-decoration:none;}
  .sosbox .cta button:last-child{background:transparent;border:1px solid var(--linea);color:var(--gris);}
  @media (max-width:899px){ #sosbtn{right:16px;bottom:calc(76px + env(safe-area-inset-bottom));width:46px;height:46px;font-size:20px;} }
  .connline{font-family:var(--fuente-ui);font-size:11.5px;margin-top:10px;padding:8px 11px;border-radius:8px;background:var(--crema);}
  .connline.ok{color:var(--esmeralda);border:1px solid var(--esmeralda-borde);}
  .connline.warn{color:var(--rojo);border:1px solid var(--rojo-borde);}
  .fcard button.go{padding:12px 18px;border:none;border-radius:8px;background:var(--tinta);color:var(--crema);font-family:var(--fuente-ui);font-size:11px;font-weight:600;}
  .fcard button.go.lock{background:transparent;color:var(--tinta);border:1.5px solid var(--tinta);}
  .introf{font-size:17px;color:var(--gris);max-width:640px;line-height:1.55;}
  /* ---- comparador de tiers ---- */
  .tiers3{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:26px 0 4px;}
  .t3{border:1.5px solid var(--linea);border-radius:10px;background:var(--papel);padding:14px 16px;}
  .t3.on{border-color:var(--tinta);border-width:2px;}
  .t3 .nm{font-family:var(--fuente-ui);font-size:11px;font-weight:600;color:var(--gris);}
  .t3 .pr{font-size:24px;font-weight:500;margin-top:4px;}
  .t3 .pr small{font-size:12px;color:var(--gris);font-weight:400;}
  .t3 .d{font-size:12.5px;color:var(--gris);margin-top:4px;line-height:1.4;}
  .hint{font-family:var(--fuente-ui);font-size:11px;font-weight:600;color:var(--gris);}
  /* ---- galería adjuntos ---- */
  .galeria{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:24px;}
  .vcard{border:1.5px solid var(--linea);border-radius:12px;background:var(--papel);padding:14px;display:flex;flex-direction:column;gap:10px;}
  .vcard video,.take video{width:100%;max-height:320px;background:var(--tinta);border-radius:8px;aspect-ratio:16/10;object-fit:contain;}
  .take{border-top:1px dashed var(--linea);padding-top:10px;display:flex;flex-direction:column;gap:8px;}
  .vcard .meta,.take .meta{font-family:var(--fuente-ui);font-size:11px;color:var(--gris);}
  .vcard .titlink{cursor:pointer;text-decoration:underline;text-underline-offset:3px;text-decoration-thickness:1px;text-decoration-color:var(--linea);}
  .vcard .titlink:hover{text-decoration-color:var(--tinta);}
  .vacc{display:flex;gap:8px;flex-wrap:wrap;}
  .vacc a.go,.vacc button.go{padding:10px 14px;border-radius:8px;font-family:var(--fuente-ui);font-size:11px;font-weight:600;text-decoration:none;}
  .vacc a.go{background:var(--tinta);color:var(--crema);}
  .vacc button.go{background:transparent;color:var(--tinta);border:1.5px solid var(--tinta);cursor:pointer;}
  .vacc button.go.danger{color:var(--rojo);border-color:var(--rojo-borde);}
  .vacc button.go.danger.armed{background:var(--rojo);color:var(--crema);border-color:var(--rojo);}
  .fbx{margin-top:2px;display:flex;gap:8px;flex-wrap:wrap;}
  .fbb{background:none;border:1px solid var(--linea);border-radius:999px;padding:9px 13px;font-family:var(--fuente-ui);font-size:11px;font-weight:600;color:var(--gris);cursor:pointer;}
  .fbb.on{background:var(--tinta);color:var(--crema);border-color:var(--tinta);}
  /* ---- feedback + deltas ---- */
  .pacc{margin-top:10px;display:flex;gap:8px;flex-wrap:wrap;}
  .pbtn{background:none;border:1px solid var(--linea);border-radius:999px;padding:8px 12px;font-family:var(--fuente-ui);font-size:11px;font-weight:600;color:var(--gris);cursor:pointer;}
  .podio .p.p1 .pbtn{color:var(--gris-suave);border-color:var(--crema-35);}
  .pbtn.on{background:var(--tinta);color:var(--crema);border-color:var(--tinta);}
  .podio .p.p1 .pbtn.on{background:var(--crema);color:var(--tinta);border-color:var(--crema);}
  .delta{font-family:var(--fuente-ui);font-size:11px;font-weight:600;padding:7px 13px;border-radius:999px;}
  .delta.up{background:var(--esmeralda-fondo);color:var(--esmeralda-texto);border:1px solid var(--esmeralda-borde);}
  .delta.down{background:var(--rojo-fondo);color:var(--rojo);border:1px solid var(--rojo-borde);}
  /* ---- modal tier ---- */
  .overlay{position:fixed;inset:0;background:var(--velo);display:none;align-items:center;justify-content:center;z-index:20;padding:20px;overflow-y:auto;-webkit-overflow-scrolling:touch;}
  .overlay.on{display:flex;}
  @media (max-width:899px){ .overlay{align-items:flex-start;} .modal{margin:10px 0 40px;} }
  .modal{background:var(--crema);color:var(--tinta);max-width:460px;width:100%;border-radius:14px;padding:30px;border:1.5px solid var(--linea);box-shadow:0 20px 50px var(--sombra-media);}
  .modal .chip{display:inline-block;}
  .modal h3{font-size:28px;font-weight:500;margin-top:14px;line-height:1.2;}
  .modal p{margin-top:12px;font-size:15.5px;line-height:1.55;color:var(--gris);}
  .modal ul{margin:14px 0 0;padding-left:20px;}
  .modal ul li{margin:6px 0;font-size:14.5px;line-height:1.5;}
  .modal .cta{margin-top:22px;display:flex;gap:10px;flex-wrap:wrap;}
  .modal .cta a{background:var(--tinta);color:var(--crema);border-radius:8px;padding:12px 16px;font-family:var(--fuente-ui);font-size:11px;font-weight:600;text-decoration:none;}
  .modal .cta button{background:transparent;border:1px solid var(--linea);border-radius:8px;padding:12px 16px;font-family:var(--fuente-ui);font-size:11px;font-weight:600;color:var(--gris);cursor:pointer;}
  .modal .lbl{font-family:var(--fuente-ui);font-size:11px;font-weight:600;color:var(--gris);margin-top:16px;}
  .modal details.guion{margin-top:12px;}
  .modal .cta a,.modal .cta button{flex:1;min-width:0;text-align:center;}
  .modal .cta .pri{background:var(--tinta);color:var(--crema);border-color:var(--tinta);flex:1 0 100%;}
  /* ---- overlay drag&drop global (estilo WeTransfer) ---- */
  #dragov{position:fixed;inset:0;background:var(--velo-fuerte);backdrop-filter:blur(3px);z-index:40;display:none;align-items:center;justify-content:center;padding:28px;}
  #dragov.on{display:flex;}
  #dragov .dz{border:2px dashed var(--crema);border-radius:18px;width:100%;max-width:560px;padding:44px 34px;text-align:center;color:var(--crema);}
  #dragov .dz .big{font-size:28px;font-weight:500;}
  #dragov .dz .sm{font-family:var(--fuente-ui);font-size:11px;color:var(--gris-suave);margin-top:10px;}
  #dragov select{width:100%;margin-top:18px;padding:12px;border:1px solid var(--crema-30);border-radius:8px;background:var(--elevado);color:var(--crema);font-size:14px;}
  #dragov .progreso{margin-top:18px;height:6px;background:var(--crema-20);border-radius:3px;overflow:hidden;display:none;}
  #dragov .progreso i{display:block;height:100%;width:100%;background:var(--crema);transform:scaleX(var(--p,0));transform-origin:left;transition:transform .2s;}
  /* ---- estudio ---- */
  .studio-grid{display:grid;grid-template-columns:1.2fr 1fr;gap:16px;margin-top:24px;}
  .scard{border:1.5px solid var(--linea);border-radius:12px;background:var(--papel);padding:20px 22px;}
  .scard .k{font-family:var(--fuente-ui);font-size:11px;font-weight:600;color:var(--gris);}
  .scard select{width:100%;padding:11px;border:1px solid var(--linea);border-radius:8px;background:var(--crema);font-size:14px;margin-top:8px;}
  .scard video{width:100%;border-radius:10px;background:var(--tinta);aspect-ratio:16/9;object-fit:cover;margin-top:12px;}
  .scard video.espejo{transform:scaleX(-1);}
  .filadev{display:flex;gap:10px;margin-top:10px;flex-wrap:wrap;}
  .filadev > div{flex:1;min-width:180px;}
  .tgl{display:inline-flex;align-items:center;gap:8px;font-family:var(--fuente-ui);font-size:12px;color:var(--gris);margin-top:10px;cursor:pointer;}
  .btnp{padding:13px 20px;border:none;border-radius:10px;background:var(--tinta);color:var(--crema);font-family:var(--fuente-ui);font-size:11px;font-weight:600;cursor:pointer;}
  .btnp.sec{background:transparent;color:var(--tinta);border:1.5px solid var(--tinta);}
  .btnp:disabled{opacity:.4;cursor:not-allowed;}
  .pmax{font-family:var(--fuente-ui);font-size:12px;color:var(--gris);line-height:1.5;}
  /* teleprompter */
  .tpbox{border:1.5px solid var(--tinta);border-radius:12px;background:var(--tpbg,var(--carbon));color:var(--tpfg,var(--crema));height:340px;position:relative;margin-top:14px;}
  .tpscroll{position:absolute;inset:0;overflow-y:auto;scrollbar-width:none;}
  .tpscroll::-webkit-scrollbar{display:none;}
  /* Teleprompter en Helvetica (09-11, orden de Pablo): sans de lectura, no la display del canon.
     En Mac resuelve Helvetica Neue nativa; en Windows/Android cae a Arial. */
  .tpinner{padding:40px 30px;}
  .tpline{font-size:var(--tpfs,28px);line-height:1.5;margin-bottom:22px;font-family:var(--fuente-tp);font-weight:400;letter-spacing:0;}
  .tpnote{font-size:14px;opacity:.75;border-left:2px solid var(--tpfg,var(--crema));padding-left:12px;margin:-10px 0 22px;line-height:1.5;}
  .tpnote textarea{width:100%;background:transparent;color:inherit;border:1px solid var(--tp-borde);border-radius:6px;padding:8px;font-family:var(--fuente-tp);font-size:13px;resize:vertical;}
  .tpctrl{display:flex;align-items:center;gap:14px;padding:12px 4px 0;flex-wrap:wrap;font-family:var(--fuente-ui);font-size:11px;color:var(--gris);}
  .tpctrl input[type=range]{flex:1;min-width:120px;}
  .srcswitch{display:flex;gap:0;border:1.5px solid var(--tinta);border-radius:8px;overflow:hidden;width:max-content;margin-top:14px;}
  .srcswitch button{border:none;background:transparent;color:var(--tinta);padding:10px 16px;font-family:var(--fuente-ui);font-size:11px;font-weight:600;cursor:pointer;}
  .srcswitch button.on{background:var(--tinta);color:var(--crema);}
  .guionedit textarea{width:100%;min-height:220px;border:1px solid var(--linea);border-radius:10px;background:var(--crema);padding:14px;font-size:15px;line-height:1.6;font-family:var(--fuente-ui);resize:vertical;}
  /* overlay de grabación */
  .recov{position:fixed;inset:0;background:var(--tinta);z-index:50;display:none;flex-direction:column;}
  .recov.on{display:flex;}
  .recov .cam{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;}
  .recov .cam.espejo{transform:scaleX(-1);}
  #recov #scrvideo{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;background:var(--carbon);}
  #recov .pip{position:absolute;right:24px;bottom:96px;width:22vw;max-width:340px;aspect-ratio:16/10;object-fit:cover;border-radius:14px;border:2px solid var(--crema-45);z-index:3;background:var(--carbon);}
  .recov .tplayer{position:absolute;left:50%;transform:translateX(-50%);top:52px;width:min(820px,92vw);height:76vh;background:var(--velo-tenue);color:var(--papel);border:1.5px solid var(--crema-20);border-radius:16px;backdrop-filter:none;}
  .recov .tplayer .tpscroll{position:absolute;inset:0;overflow-y:auto;scrollbar-width:none;}
  .recov .tplayer .tpscroll::-webkit-scrollbar{display:none;}
  .recov .tplayer .tpinner{padding:55% 40px 40px;font-family:var(--fuente-tp);font-weight:500;}
  .recov .tplayer .tpline{font-size:calc(var(--tpfs,28px) * 1.3);line-height:1.6;margin-bottom:1.2em;text-shadow:0 2px 6px var(--tp-sombra-fuerte),0 0 3px var(--tp-sombra);font-weight:500;font-family:var(--fuente-tp);}
  .recov .tpbar{position:absolute;left:50%;transform:translateX(-50%);top:8px;width:min(820px,92vw);height:36px;background:var(--velo-barra);border-radius:10px;display:flex;align-items:center;gap:8px;padding:0 12px;color:var(--crema);font-family:var(--fuente-ui);font-size:11px;z-index:6;}
  .recov .tpbar button{background:var(--crema-12);border:1px solid var(--crema-30);color:var(--crema);border-radius:6px;padding:6px 10px;font-family:inherit;font-size:11px;font-weight:600;cursor:pointer;}
  .recov .tpbar button:hover{background:var(--crema-25);}
  .recov .tpbar .sp{flex:1;}
  .recov .tpbar .rectime{font-weight:600;}
  .recov .recbar button.bigrec{background:var(--rojo);border-color:var(--rojo);font-size:12.5px;padding:14px 26px;}
  .recov .recbar{position:absolute;left:0;right:0;bottom:0;display:flex;align-items:center;gap:16px;padding:16px 22px;background:var(--velo-barra);color:var(--crema);font-family:var(--fuente-ui);}
  .recov .rectime{font-size:15px;font-weight:600;}
  .recov .recdot{width:12px;height:12px;border-radius:50%;background:var(--rojo);animation:blink 1s infinite;}
  @keyframes blink{50%{opacity:.25;}}
  @media (prefers-reduced-motion: reduce){.recov .recdot{animation:none}.drop,.progreso i,.pcmas i{transition:none}}
  .recov .recbar button{background:var(--crema-12);border:1px solid var(--crema-30);color:var(--crema);border-radius:8px;padding:11px 16px;font-family:var(--fuente-ui);font-size:11px;font-weight:600;cursor:pointer;}
  .recov .recbar button.stop{background:var(--rojo);border-color:var(--rojo);}
  .recov .recbar .sp{flex:1;}
  .recov .cuenta{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:120px;color:var(--crema);font-family:var(--display);z-index:5;}
  .resultov{position:fixed;inset:0;background:var(--velo-total);z-index:55;display:none;align-items:center;justify-content:center;padding:24px;}
  .resultov.on{display:flex;}
  .resultov .box{background:var(--crema);border-radius:14px;padding:24px;max-width:640px;width:100%;}
  .resultov video{width:100%;border-radius:10px;background:var(--tinta);}
  /* ---- próximos vídeos + dropbox con selector (MIS VÍDEOS) ---- */
  .pgrid{display:grid;grid-template-columns:1fr;gap:14px;margin-top:18px;}
  .pcard{border:1.5px solid var(--linea);border-radius:12px;background:var(--papel);display:flex;flex-direction:column;}
  .pchead{display:block;width:100%;background:none;border:none;text-align:left;padding:16px 16px 14px;cursor:pointer;color:inherit;font-family:inherit;}
  .pctit{font-size:19px;font-weight:500;line-height:1.3;margin-top:10px;}
  .pcchips{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:10px;}
  .pcwhy{margin-top:10px;font-size:14px;color:var(--gris);line-height:1.5;}
  .pcmas{display:inline-block;margin-top:12px;font-family:var(--fuente-ui);font-size:11px;font-weight:600;color:var(--gris);}
  .pcmas i{display:inline-block;font-style:normal;}
  .pchead:hover .pcmas{color:var(--tinta);}
  /* Acción de subida por tarjeta: elegir el vídeo al que van las tomas sin salir de la lista */
  .pcacc{padding:0 16px 16px;}
  .pbtn2{width:100%;padding:11px 14px;border-radius:8px;border:1.5px solid var(--tinta);background:transparent;color:var(--tinta);font-family:var(--fuente-ui);font-size:11px;font-weight:600;cursor:pointer;}
  .pcard.sel{border-color:var(--tinta);border-width:2px;}
  .pcard.sel .pbtn2{background:var(--tinta);color:var(--crema);}
  .pcard.sel .pchead{background:var(--crema);border-radius:12px 12px 0 0;}
  .pcdet{border-top:1px solid var(--linea);padding:16px;}
  .pcdet .bloque{margin-top:14px;}
  .pcdet .bloque:first-child{margin-top:0;}
  .pcdet .bloque .v{font-size:15px;}
  .pcdet .scriptopen{font-size:14px;line-height:1.7;margin-top:8px;padding:14px 16px;}
  .pcdet .bullets li{font-size:15px;}
  .pcdet .copiar{width:100%;margin-top:16px;}
  .proxcard{margin-top:14px;}
  .proxdest{margin-top:14px;font-family:var(--fuente-ui);font-size:12px;color:var(--tinta);}
  .proxdest b{font-weight:600;}
  .proxdest:empty{display:none;}
  .proxcard select{width:100%;margin-top:14px;padding:13px 14px;border:1.5px solid var(--linea);border-radius:10px;background:var(--papel);font-family:var(--fuente-ui);font-size:16px;}
  .proxaviso{margin-top:12px;padding:10px 12px;border:1px solid var(--rojo-borde);border-radius:8px;color:var(--rojo);font-family:var(--fuente-ui);font-size:13px;line-height:1.5;}
  .proxdropbloq{opacity:.45;pointer-events:none;}
  #proxup{scroll-margin-top:18px;}
  @media (min-width:760px){ .pgrid{grid-template-columns:repeat(2,1fr);} }
  @media (min-width:1200px){ .pgrid{grid-template-columns:repeat(4,1fr);} }
  /* responsive */
  @media (max-width:899px){
    html,body{overflow-x:clip;}
    .rail{display:none;}
    main.contenido{margin-left:0;}
    .card,.titulo,.v{overflow-wrap:anywhere;max-width:100%;}
    .mhead{display:flex;align-items:center;justify-content:space-between;padding:18px 20px 0;}
    .mhead .brand{display:flex;align-items:center;gap:8px;color:var(--tinta);}
    .mhead .brand span{font-family:var(--fuente-ui);font-size:11px;font-weight:600;}
    .mhead a{font-family:var(--fuente-ui);font-size:11px;color:var(--gris);text-decoration:none;border-bottom:1px solid var(--linea);}
    .bottombar{display:flex;position:fixed;bottom:0;left:0;right:0;background:var(--tinta);z-index:15;padding-bottom:env(safe-area-inset-bottom);}
    .bottombar button{flex:1;min-width:0;background:none;border:none;color:var(--gris-suave);font-family:var(--fuente-ui);font-size:11px;font-weight:600;padding:19px 0 21px;}
    .bottombar button.on{color:var(--crema);border-top:2px solid var(--crema);}
    .fgrid{grid-template-columns:1fr;}
    .podio{grid-template-columns:1fr 1fr;gap:10px;}
    .podio .p{padding:12px 12px 10px;}
    .podio .p.p1{grid-column:1/-1;}
    .podio video{max-height:150px;}
    .galeria{grid-template-columns:1fr;}
    .studio-grid{grid-template-columns:1fr;}
    .saludo{font-size:30px;}
    .wrap{padding:26px 16px calc(108px + env(safe-area-inset-bottom));}
    .card{padding:20px 16px;}
    .titulo{font-size:28px;}
    .fasebanner{padding:13px 14px;gap:12px;}
    .cadena{gap:6px;}
    .cadena .estado{padding:5px 9px;font-size:11px;}
    .cadena .flecha{display:none;}
    .cadenacompleta{display:none;}
    .cal{gap:4px;grid-template-columns:repeat(7,minmax(0,1fr));}
    .cal .dow{font-size:8px;}
    .cal .dia{min-height:58px;padding:5px;font-size:11px;}
    .cal .pieza{font-size:11px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;}
    .cal .pieza .st{display:none;}
    .podio video{max-height:210px;}
    .proxima{padding:16px;}
    /* evita el auto-zoom de iOS al enfocar campos */
    input,select,textarea{font-size:16px !important;}
    .toast{bottom:calc(96px + env(safe-area-inset-bottom));max-width:92vw;text-align:center;}
    /* overlay de grabación: la barra de acciones envuelve en dos filas */
    .recov .recbar{flex-wrap:wrap;gap:8px;padding:12px 14px calc(12px + env(safe-area-inset-bottom));}
    .recov .recbar .sp{display:none;}
    .recov .recbar button{padding:11px 12px;font-size:11px;}
    .recov .recbar button.bigrec{padding:14px 18px;font-size:11.5px;}
    .recov .tpbar{width:min(820px,94vw);top:calc(8px + env(safe-area-inset-top));gap:6px;padding:0 8px;}
    .recov .tplayer .tpinner{padding:42% 20px 28px;}
  }
`);

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const fmtK = (n) => n >= 1000 ? (n / 1000).toFixed(1).replace(".", ",") + "k" : String(n ?? 0);

const TIER_ORDER = { plan: 0, produccion: 1, full: 2 };
const TIER_LABEL = { plan: "Plan", produccion: "Producción", full: "Full" };
const TIER_ANYADE = {
  produccion: ["Drop de vídeos + edición profesional", "Publicación automática en tus redes", "Sync con tu calendario (fase 2)"],
  full: ["Informe mensual narrado + sesión de feedback", "Optimization engine: multiplica lo que funciona", "Vigilancia de competidores de tu nicho", "Email flows y anuncios con tu material"],
};
const GARANTIA = "Garantía de 30 días: si el motor no está rodando (plan entregado y primeros vídeos publicados) te devuelvo la parte proporcional del primer mes.";
const FMT = { reel: "Reel", story: "Story", short: "Short", tiktok: "TikTok", linkedin: "LinkedIn", carrusel: "Carrusel", yt_long: "YT largo" };
const FEATURES = [
  { id: "hoy", nombre: "Tu pieza de hoy", desc: "Qué tocar grabar hoy: etapa del funnel, para quién es, bullets a tu manera o guión palabra por palabra.", tier: "plan", accion: "Abrir", vista: "hoy" },
  { id: "calendario", nombre: "Calendario del plan", desc: "El mes completo de un vistazo: qué toca cada día y en qué estado está.", tier: "plan", accion: "Abrir", vista: "calendario" },
  { id: "analisis", nombre: "Análisis y rendimiento", desc: "Top 3 por período y totales de vistas y alcance de tus publicaciones.", tier: "plan", accion: "Abrir", vista: "analisis" },
  { id: "audiencia", nombre: "Qué pide tu audiencia", desc: "Leemos los comentarios de tu comunidad: qué te preguntan, qué te piden y qué les frena, y el plan se escribe con eso.", tier: "plan", accion: "Abrir", vista: "audiencia" },
  { id: "drop", nombre: "Drop de vídeos", desc: "Suelta lo grabado y pasa a edición sin salir del portal. Tú solo grabas.", tier: "produccion", accion: "Abrir", vista: "hoy" },
  { id: "publicacion", nombre: "Calendarización y publicación", desc: "Programamos y publicamos cada pieza en tus redes (Reels, TikTok, Shorts y LinkedIn) según tu estrategia. Conecta tus cuentas en Conexiones.", tier: "produccion", accion: "Abrir", vista: "calendario" },
  { id: "gcal", nombre: "Sync con tu calendario", desc: "Tu pieza del día, también en tu Google Calendar. Despierta, mira y graba.", tier: "produccion", accion: "Abrir", vista: "videos" },
  { id: "informe", nombre: "Informe mensual + sesión", desc: "Top 3 del mes narrado por tu equipo y sesión de feedback en llamada.", tier: "full", accion: "Ver", vista: "analisis" },
  { id: "optimization", nombre: "Optimization engine", desc: "Detecta el patrón que mejor te funciona y multiplica el plan siguiente.", tier: "full", accion: "Ver", vista: "analisis" },
  { id: "competidores", nombre: "Vigilancia de competidores", desc: "Tendencias, formatos y anuncios de tu nicho, analizados cada mes.", tier: "full", accion: "Analizar", fase: "Fase 2" },
  { id: "email", nombre: "Email flows", desc: "Bienvenida, venta y winback con tu voz, listos para enviar.", tier: "full", accion: "Ejecutar", fase: "Fase 3", empaque: "extra" },
  { id: "paid", nombre: "Anuncios con tu material", desc: "Convertimos tu contenido ganador en campañas de pago.", tier: "full", accion: "Ejecutar", fase: "Fase 3", empaque: "extra" },
  { id: "app", nombre: "App móvil", desc: "Tu portal como app nativa, con avisos del día.", tier: null, accion: "Avisarme", fase: "Próximamente" },
];

export function loginPage() {
  return `${clientHead("Acceso · content.fuel", APP_CSS, seoMeta({ title: "Acceso · content.fuel", desc: "Acceso privado al portal de clientes de content.fuel.", path: "/login", robots: "noindex,nofollow" }))}<body>
  <main style="min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:26px;padding:24px;">
    <div style="color:var(--tinta)">${LOGO_SVG}</div>
    <h1 style="font-family:var(--display);font-weight:700;font-size:36px;letter-spacing:-.01em;">content.fuel</h1>
    <form id="f" style="display:flex;flex-direction:column;gap:14px;width:min(320px,100%);">
      <input name="email" type="email" placeholder="Email" required style="padding:13px 14px;border:1px solid var(--linea);border-radius:8px;background:var(--papel);font-size:16px;">
      <input name="code" placeholder="Código de acceso" required style="padding:13px 14px;border:1px solid var(--linea);border-radius:8px;background:var(--papel);font-size:16px;">
      <button style="padding:13px;border:none;border-radius:8px;background:var(--tinta);color:var(--crema);font-family:var(--fuente-ui);font-size:12px;font-weight:600;">Entrar</button>
      <p id="e" style="color:var(--rojo);font-size:14px;min-height:20px;text-align:center;"></p>
    </form>
    <p style="font-family:var(--fuente-ui);font-size:11px;color:var(--gris-suave);">Te llegó por email tras la llamada de onboarding</p>
  </main>
  <script>
    f.addEventListener('submit', async (ev) => { ev.preventDefault();
      e.textContent = '';
      const r = await fetch('/api/login', {method:'POST', headers:{'content-type':'application/json'},
        body: JSON.stringify({email: f.email.value.trim(), code: f.code.value})});
      if (r.ok) location.href = '/app'; else e.textContent = 'Credenciales incorrectas';
    });
  </script></body></html>`;
}

export function appPage() {
  return `${clientHead("Portal · content.fuel", APP_CSS, seoMeta({ title: "Portal · content.fuel", desc: "Portal privado de clientes de content.fuel.", path: "/app", robots: "noindex,nofollow" }))}<body>
  <aside class="rail">
    <div class="brand">${LOGO_SVG}<span>content.fuel</span></div>
    <nav>
      <button data-tab="hoy" class="on">Hoy</button>
      <button data-tab="estudio">Estudio</button>
      <button data-tab="videos">Mis vídeos</button>
      <button data-tab="calendario">Calendario</button>
      <button data-tab="analisis">Análisis</button>
      <button data-tab="audiencia">Audiencia</button>
      <button data-tab="funcionalidades">Producto</button>
    </nav>
    <div class="bottom">
      <button class="tierchip" id="tierchip"><span class="k">Tu producto</span><span class="m" style="margin-top:7px;">Ver todo lo que incluye y el roadmap</span></button>
      <a class="pablo" id="contacto" href="#" target="_blank" rel="noopener">Hablar con Pablo</a>
      <a class="salir" href="#" id="salir">Salir</a>
    </div>
  </aside>
  <main class="contenido">
    <div class="mhead">
      <div class="brand">${LOGO_SVG}<span>content.fuel</span></div>
      <a href="#" id="salirm">Salir</a>
    </div>
    <div class="wrap"><div id="view"></div></div>
  </main>
  <nav class="bottombar">
    <button data-tab="hoy" class="on">Hoy</button>
    <button data-tab="estudio">Estudio</button>
    <button data-tab="videos">Vídeos</button>
    <button data-tab="calendario">Plan</button>
    <button data-tab="analisis">Análisis</button>
    <button data-tab="audiencia">Audiencia</button>
    <button data-tab="funcionalidades">Producto</button>
  </nav>
  <div class="overlay" id="overlay"><div class="modal" id="modal"></div></div>
  <div id="dragov"><div class="dz">
    <div class="big">Suelta para subir el vídeo</div>
    <div class="sm">se asociará a la pieza seleccionada</div>
    <select id="ovsel"></select>
    <div class="progreso"><i></i></div>
    <div class="sm" style="margin-top:16px;">suelta fuera o pulsa Esc para cancelar</div>
  </div></div>
  <div class="recov" id="recov">
    <video id="scrvideo" autoplay playsinline muted style="display:none;"></video>
    <video class="cam" id="recvideo" autoplay playsinline muted></video>
    <video class="pip" id="recpip" autoplay playsinline muted style="display:none;"></video>
    <div class="tpbar">
      <button id="rcadown">A−</button>
      <span id="rcav">30</span>
      <button id="rcaup">A+</button>
      <button id="rcdark">Texto más legible</button>
      <span class="sp"></span>
      <span class="rectime" id="rectime2">00:00</span>
    </div>
    <div class="tplayer"><div class="tpscroll"><div class="tpinner" id="rectp"></div></div></div>
    <div class="cuenta" id="cuenta" style="display:none;"></div>
    <div class="recbar">
      <span class="recdot" id="recdot" style="display:none;"></span>
      <span class="rectime" id="rectime">00:00</span>
      <button id="rcplay">Scroll</button>
      <button id="rcslower">−</button>
      <button id="rcfaster">+</button>
      <span id="rcspeed">40 px/s</span>
      <span class="sp"></span>
      <button class="bigrec" id="rcrec">Grabar</button>
      <button class="stop" id="rcstop" style="display:none;">Parar</button>
      <span class="sp"></span>
      <button id="rcend">${ico('check')} Acabar sesión</button>
      <button id="rcexit">Salir</button>
    </div>
  </div>
  <div class="resultov" id="resultov"><div class="box">
    <div style="font-family:var(--fuente-ui);font-size:11px;font-weight:600;color:var(--gris);">Resultado de la grabación</div>
    <video id="resvideo" controls style="margin-top:14px;width:100%;border-radius:10px;background:var(--tinta);"></video>
    <div style="display:flex;gap:10px;margin-top:16px;flex-wrap:wrap;">
      <button class="btnp" id="resguardar" style="flex:1;min-width:130px;">Guardar como toma</button>
      <button class="btnp" id="resguardarfin" style="flex:1;min-width:130px;background:transparent;color:var(--tinta);border:1.5px solid var(--tinta);">Guardar y acabar</button>
      <button class="btnp sec" id="resdesc" style="flex:0 0 auto;">Descartar</button>
    </div>
  </div></div>
  <button id="sosbtn" title="¿Algo no va? Repórtalo aquí">?</button>
  <div class="sosov" id="sosov"><div class="sosbox" id="sosmodal"></div></div>
  <div class="toast" id="toast" role="status" aria-live="polite"></div>
  <script>
  (function(){
    const $ = (s) => document.querySelector(s);
    const esc = ${esc.toString()};
    ${ICO_RUNTIME}
    const fmtK = ${fmtK.toString()};
    const STAGE = ${JSON.stringify(STAGE_LABELS)};
    const STATUS = ${JSON.stringify(STATUS_LABELS)};
    const FEATURES = ${JSON.stringify(FEATURES)};
    const TIER_ORDER = ${JSON.stringify(TIER_ORDER)};
    const TIER_LABEL = ${JSON.stringify(TIER_LABEL)};
    const TIER_ANYADE = ${JSON.stringify(TIER_ANYADE)};
    const GARANTIA = ${JSON.stringify(GARANTIA)};
    const FMT = ${JSON.stringify(FMT)};
    const DOT = {educar:'var(--gris)', entretener:'var(--rojo)', conectar:'var(--tinta)', convertir:'var(--oro)'};
    // Color por etapa (recuadro sólido) y por estado (píldora suave): el cliente asocia color → significado.
    const ETAPA_C = { educar:'var(--st-educar)', entretener:'var(--st-entretener)', conectar:'var(--st-conectar)', convertir:'var(--st-convertir)' };
    const EST_CLS = { planned:'plan', grabado:'grab', editing:'edit', scheduled:'prog', published:'pub' };
    const EST_TXT = { planned:'planificado', grabado:'grabado', editing:'en edición', scheduled:'programado', published:'publicado' };
    const MESES_C = ['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
    const fmtFecha = (day) => {
      if (!day) return '';
      const [y, m, d] = day.split('-');
      const hoyAnio = new Date().toLocaleDateString('es-ES', { timeZone: 'Europe/Madrid' }).split('/')[2];
      return (y !== hoyAnio ? Number(d) + ' ' + MESES_C[Number(m) - 1] + ' ' + y : Number(d) + ' ' + MESES_C[Number(m) - 1]);
    };
    const S = { me:null, today:null, next:null, plan:[], analysis:[], assets:[], conn:null, tab:'hoy', mes:null, periodo:'MES', upPiece:null, proxSel:null };

    async function api(path, opts) {
      if (typeof path !== 'string' || path.charAt(0) !== '/' || path.indexOf('//') !== -1) throw new Error('Ruta no permitida');
      const r = await fetch(path, opts);
      if (r.status === 401) { location.href = '/login'; throw new Error('auth'); }
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || 'Error');
      return d;
    }
    function toast(msg){ const t = $('#toast'); t.textContent = msg; t.style.display = 'block'; setTimeout(() => t.style.display = 'none', 3200); }

    // ---------- HOY ----------
    function chipEtapa(stage) {
      if (!stage || !STAGE[stage]) return '';
      return '<span class="fchip" style="background:' + (ETAPA_C[stage] || 'var(--tinta)') + ';">' + STAGE[stage].toLowerCase() + '</span>';
    }
    function chipEstadoChip(p) {
      const cls = EST_CLS[p.status] || 'plan';
      return '<span class="echip ' + cls + '"><i></i>' + (EST_TXT[p.status] || STATUS[p.status] || esc(p.status)) + '</span>';
    }
    function chipEstado(p) {
      // Rediseño HOY: una lectura única (estadotit) + la cadena completa en tenue debajo (oculta en móvil).
      // Numeración: regla única índice+1 (planned=PASO 1, grabado=2, editing=3, scheduled=4); published lleva fecha, no número.
      const pasos = ['planned','grabado','editing','scheduled','published'];
      const idx = pasos.indexOf(p.status);
      const lectura = { planned:'Toca grabar', grabado:'Grabado', editing:'En edición', scheduled:'Programado', published:'Publicado' };
      const cabeza = p.status === 'published'
        ? 'Publicado: ' + esc(fmtFecha(p.day))
        : (lectura[p.status] || esc(p.status)) + ' · Paso ' + (idx + 1) + ' de 5';
      const nombres = ['Planificado','Grabado','En edición','Programado','Publicado'];
      const clases = ['plan','grab','edit','prog','pub'];
      const cadena = nombres.map((n,i) =>
        '<span class="estado ' + clases[i] + (i === idx ? ' actual' : (idx > i ? ' done' : '')) + '">' + n + '</span>' +
        (i < 4 ? '<span class="flecha">→</span>' : '')
      ).join('');
      return '<span class="estadotit">' + chipEstadoChip(p) + ' ' + cabeza + '</span><div class="cadena cadenacompleta">' + cadena + '</div>';
    }
    function tarjetaPieza(p) {
      // Rediseño HOY: la tarjeta es una hoja de ruta dirigida por p.status/p.asset (mismos datos, sin endpoints nuevos).
      // Orden: meta de una línea → titular de estado → título → para quién → guion con acciones ENCIMA del texto →
      // bullets → entrega condicional → resto del plan.
      const publicado = p.status === 'published';
      const esperandoVideo = (p.status === 'planned' && !p.asset);
      const puedeGrabar = !!(p.script || (p.bullets && p.bullets.length));
      // Fila de acciones: FUERA del guard de p.script: también hay salida a ESTUDIO en piezas con bullets y sin guion.
      // Va ENCIMA del texto del guion (cabecera de la caja): copiable/alcanzable sin recorrer el guion en móvil.
      const acciones = (p.script || puedeGrabar || publicado)
        ? '<div class="acciones" style="margin-top:12px;">' +
          (p.script ? '<button class="copiar primario" type="button" id="verguion">Ver guión</button>' : '') +
          (puedeGrabar ? '<button class="copiar' + (p.script ? '' : ' primario') + '" type="button" id="irestudio">Abrir el estudio</button>' : '') +
          (publicado ? '<a href="#" data-ir="analisis" class="copiar" style="text-decoration:none;">Ver resultados</a>' : '') +
          '</div>'
        : '';
      const entrega = esperandoVideo
        ? '<div class="drop protagonista" id="dropzone" role="button" tabindex="0"><div class="d1">Toca aquí para elegir el vídeo</div>' +
          '<div class="d2">o arrástralo desde el ordenador</div>' +
          '<div class="progreso"><i id="pbar"></i></div></div>' +
          '<input type="file" id="fileinp" accept="video/*,.mp4,.mov" multiple style="display:none">'
        : '<div class="drop compacta" id="dropzone" role="button" tabindex="0"><div class="d1">+ Añadir otra toma</div>' +
          '<div class="progreso"><i id="pbar"></i></div></div>' +
          '<input type="file" id="fileinp" accept="video/*,.mp4,.mov" multiple style="display:none">';
      return '<div class="card">' +
        '<div class="metafila" style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' + chipEtapa(p.stage) +
          '<span>' + esc(fmtFecha(p.day)) + ' · ' + (FMT[p.format] || esc(p.format || '')) + '</span></div>' +
        chipEstado(p) +
        '<div class="titulo">' + esc(p.title) + '</div>' +
        (p.why ? '<div class="bloque"><div class="k">Para quién lo grabas</div><div class="v" style="font-size:19px;">' + esc(p.why) + '</div></div>' : '') +
        (p.staging ? '<div class="bloque"><div class="k">Puesta en escena</div><div class="v">' + esc(p.staging) + '</div></div>' : '') +
        (acciones ? '<div class="bloque">' + acciones + '</div>' : '') +
        (p.bullets && p.bullets.length ? '<details style="margin-top:18px;"><summary style="cursor:pointer;font-family:var(--fuente-ui);font-size:11px;font-weight:600;color:var(--gris);">Si prefieres tus palabras (bullets)</summary>' +
          '<ul class="bullets" style="margin-top:12px;">' +
          p.bullets.map((b) => '<li>' + esc(b) + '</li>').join('') + '</ul></details>' : '') +
        entrega +
        (p.asset ? '<div class="bloque"><div class="k">Tus tomas</div><div class="v" style="font-size:13px;">' + esc(p.asset.filename) + ': ' + esc(fmtFecha(String(p.asset.uploaded_at).slice(0, 10))) + ' · si sueltas otro vídeo, se añade como toma nueva</div></div>' : '') +
        '<div style="margin-top:18px;"><a href="#" data-ir="calendario" class="verplan">Ver el resto del plan</a></div></div>';
    }
    // Pop-up de guion: leerlo cómodo sin alargar la página y saltar al estudio de un toque.
    function abrirGuionModal(p) {
      if (!p) return;
      $('#modal').innerHTML =
        '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">' + chipEtapa(p.stage) +
          '<span class="echip ' + (EST_CLS[p.status] || 'plan') + '"><i></i>' + (EST_TXT[p.status] || '') + '</span>' +
          '<span class="chip ghost">' + esc(fmtFecha(p.day)) + '</span></div>' +
        '<h3>' + esc(p.title) + '</h3>' +
        (p.why ? '<p style="font-size:16px;">' + esc(p.why) + '</p>' : '') +
        (p.script
          ? '<div class="lbl" style="margin-top:16px;">Guión palabra por palabra</div><div class="guionbox" id="gscript">' + esc(p.script) + '</div>'
          : '<p>Esta pieza va con bullets: ábrela en el estudio para desarrollarla con tus palabras.</p>') +
        '<div class="cta">' +
        '<button id="gest" class="pri">Abrir en estudio</button>' +
        (p.script ? '<button id="gcopy">Copiar</button>' : '') +
        '<button id="gclose">Cerrar</button></div>';
      $('#overlay').classList.add('on');
      $('#overlay').scrollTop = 0;
      $('#gclose').onclick = () => $('#overlay').classList.remove('on');
      const gc = $('#gcopy');
      if (gc) gc.onclick = () => navigator.clipboard.writeText($('#gscript').textContent).then(() => toast('Guión copiado'));
      $('#gest').onclick = () => { ST.pieceId = p.id; $('#overlay').classList.remove('on'); abrirTab('estudio'); };
    }
    function renderHoy() {
      const p = S.today, nx = S.next;
      const nombre = S.me.name.split(' ')[0];
      const q = S.plan.quincena;
      let html = '<h1 class="saludo">Hola, <b>' + esc(nombre) + '</b></h1>';
      // Cabecera de una línea: fase de la quincena en la metafila. diaQuincena es escala 1-15 (worker quincenaInfo):
      // grabación = días 1-7, edición = días 8-14 (restamos 7), calendarización es 1 día y no lleva contador.
      if (q) {
        const faseTxt = q.fase === 'grabacion' ? 'Ventana de grabación, día ' + q.diaQuincena + '/7'
          : q.fase === 'edicion' ? 'Semana de edición, día ' + (q.diaQuincena - 7) + '/7'
          : 'Calendarización';
        html += '<div class="metafila" style="margin-top:10px;">' + esc(faseTxt) + '</div>';
      }
      if (p) html += tarjetaPieza(p);
      else if (S.plan.pieces && S.plan.pieces.length === 0 && S.me.style_status === 'pending') {
        html += '<div class="card" style="margin-top:28px;border-width:2px;">' +
          '<div class="chips"><span class="chip">Antes de la llamada</span></div>' +
          '<div class="titulo" style="font-size:28px;">Sube un vídeo tuyo (en raw)</div>' +
          '<div class="bloque"><div class="v" style="font-size:16px;color:var(--gris);">Para prepararte una propuesta de estilo a tu medida: suelta un vídeo grabado por ti: cualquiera que te represente. No tiene que ser perfecto, es nuestra referencia.</div></div>' +
          '<div class="drop" id="styledrop" role="button" tabindex="0"><div class="d1">Arrastra tu vídeo aquí</div><div class="d2">o haz clic para elegirlo</div><div class="progreso"><i id="stylebar"></i></div></div>' +
          '<input type="file" id="styleinp" accept="video/*,.mp4,.mov" style="display:none">' +
          '</div>';
      }
      else if (S.plan.pieces && S.plan.pieces.length === 0 && S.me.style_status === 'received') {
        html += '<div class="card" style="margin-top:28px;background:var(--esmeralda-fondo);border-color:var(--esmeralda);">' +
          '<div class="bloque" style="margin-top:0;"><div class="k" style="color:var(--esmeralda);">' + ico('check') + ' Vídeo recibido</div>' +
          '<div class="v" style="font-size:16px;color:var(--gris);">Ya estamos preparando tu propuesta de estilo. La veremos juntos en la llamada de onboarding.</div></div></div>';
      }
      else if (S.plan.pieces && S.plan.pieces.length === 0) html += '<div class="vacio" style="margin-top:28px;">Tu plan llega tras la llamada de onboarding: lo cargamos nosotros y aquí te aparece día a día.<br><span style="font-size:14px;">¿Ya la tuviste? <a href="' + esc(S.me.contact) + '" target="_blank" rel="noopener" style="color:var(--tinta);">Escríbeme</a> y te lo monto hoy.</span></div>';
      else {
        // H12: el día vacío no deja al cliente a ciegas: le muestra en qué va su pieza (estado en curso).
        const enCurso = (S.plan.pieces || []).find((x) => x.status === 'editing');
        html += '<div class="vacio" style="margin-top:28px;">Hoy no toca grabar. Disfruta el día: el plan sigue solo.' +
          (enCurso ? '<div class="metafila" style="margin-top:14px;">Tu pieza: en edición · paso 3 de 5</div>' : '') +
          '<br><span style="font-size:14px;">¿Quieres adelantar contenido? <a href="#" id="irvideos" style="color:var(--tinta);">Súbelo en Mis vídeos</a></span></div>';
      }
      if (nx && !p) html += '<div class="proxima"><div class="k">Tu próxima pieza</div><div class="t">' + esc(fmtFecha(nx.day)) + ' · ' + esc(nx.title) + '</div>' +
        '<div style="display:flex;gap:20px;margin-top:12px;flex-wrap:wrap;">' +
        '<button class="ir" id="proxdet">Ver detalle y subir</button>' +
        '<button class="ir" id="proxcal">Ver calendario</button></div></div>';
      $('#view').innerHTML = html;
      // pre-onboarding: drop de vídeo de referencia
      const sdrop = $('#styledrop'), sinp = $('#styleinp');
      if (sdrop && sinp) {
        const subirEstilo = (file) => {
          const bar = $('#stylebar'), wrap = sdrop.querySelector('.progreso');
          wrap.style.display = 'block';
          const fd = new FormData(); fd.append('file', file);
          const x = new XMLHttpRequest();
          x.open('POST', '/api/style-upload');
          x.upload.onprogress = (e) => { if (e.lengthComputable) bar.style.setProperty('--p', e.loaded / e.total); };
          x.onload = () => {
            if (x.status === 200) { toast('¡Recibido! Preparamos tu propuesta de estilo'); recargar(); }
            else { let m = 'No se pudo subir'; try { m = JSON.parse(x.responseText).error || m; } catch(_){} toast(m); wrap.style.display = 'none'; }
          };
          x.send(fd);
        };
        activarDrop(sdrop, () => sinp.click());
        sdrop.ondragover = (e) => { e.preventDefault(); sdrop.classList.add('over'); };
        sdrop.ondragleave = () => sdrop.classList.remove('over');
        sdrop.ondrop = (e) => { e.preventDefault(); e.stopPropagation(); dragDepth = 0; $('#dragov').classList.remove('on'); sdrop.classList.remove('over'); if (e.dataTransfer.files[0]) subirEstilo(e.dataTransfer.files[0]); }; // stopPropagation: mismo doble-fallo que bindDrop (comentario en bindDrop)
        sinp.onchange = () => { if (sinp.files[0]) subirEstilo(sinp.files[0]); };
      }
      cablearDrop(p || nx);
      const irv = $('#irvideos'); if (irv) irv.onclick = (e) => { e.preventDefault(); abrirTab('videos'); };
      document.querySelectorAll('[data-ir]').forEach((a) => a.onclick = (e) => { e.preventDefault(); abrirTab(a.dataset.ir); });
      const proxD = $('#proxdet'); if (proxD) proxD.onclick = () => abrirDetallePieza(nx.id);
      const proxC = $('#proxcal'); if (proxC) proxC.onclick = () => abrirTab('calendario');
      const ire = $('#irestudio');
      if (ire) ire.onclick = () => { ST.pieceId = p.id; abrirTab('estudio'); }; // ST.pieceId ANTES de abrirTab: renderStudio solo aplica default si !ST.pieceId (sticky); stLoadPiece resetea notas/scriptOverride
      const vg = $('#verguion');
      if (vg) vg.onclick = () => abrirGuionModal(p);
    }

    // ---------- drop y subida (multi-toma) ----------
    function uploadOne(file, pieceId) {
      return new Promise((resolve, reject) => {
        const fd = new FormData(); fd.append('pieceId', pieceId); fd.append('file', file);
        const x = new XMLHttpRequest();
        x.open('POST', '/api/upload');
        x.onload = () => {
          if (x.status === 200) resolve();
          else { let m = 'No se pudo subir'; try { m = JSON.parse(x.responseText).error || m; } catch(_){} reject(m); }
        };
        x.onerror = () => reject('Error de red al subir');
        x.send(fd);
      });
    }
    async function subirLote(fileList, pieceId, bar, okMsg) {
      const files = Array.from(fileList);
      if (!files.length || !pieceId) { if (!pieceId) toast('Elige primero a qué pieza pertenece'); return false; }
      let ok = 0;
      for (let i = 0; i < files.length; i++) {
        if (bar) { bar.parentElement.style.display = 'block'; bar.style.setProperty('--p', files.length ? i / files.length : 0); }
        try { await uploadOne(files[i], pieceId); ok++; }
        catch (e) { toast(typeof e === 'string' ? e : e.message || 'Error al subir'); }
      }
      if (bar) { bar.style.setProperty('--p', 1); setTimeout(() => { bar.parentElement.style.display = 'none'; bar.style.setProperty('--p', 0); }, 700); }
      toast(typeof okMsg === 'function' ? okMsg(ok) : (ok === 1 ? 'Vídeo recibido: pasa a edición' : ok + ' tomas recibidas: pasan a edición'));
      await recargar();
      return ok > 0;
    }
    // zona de drop operable por teclado: clic, Enter y Espacio abren el selector de fichero
    function activarDrop(zone, abrir) {
      zone.onclick = abrir;
      zone.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abrir(); } };
    }
    function bindDrop(zone, inp, getPiece, okMsg) {
      if (!zone || !inp) return;
      activarDrop(zone, () => inp.click());
      zone.ondragover = (e) => { e.preventDefault(); zone.classList.add('over'); };
      zone.ondragleave = () => zone.classList.remove('over');
      // stopPropagation: sin esto el drop burbujea al listener global de window, que re-subía
      // los mismos ficheros vía getUploadPiece() → 1 drop = 2 tomas (dos _T1 por la carrera
      // de nextTakeN). dragDepth/overlay se resetean aquí porque el global ya no llega.
      zone.ondrop = (e) => { e.preventDefault(); e.stopPropagation(); dragDepth = 0; $('#dragov').classList.remove('on'); zone.classList.remove('over'); if (e.dataTransfer.files.length) subirLote(e.dataTransfer.files, getPiece(), zone.querySelector('.progreso i'), okMsg); };
      inp.onchange = () => { if (inp.files.length) { subirLote(inp.files, getPiece(), zone.querySelector('.progreso i'), okMsg); inp.value = ''; } };
    }
    function cablearDrop(p) {
      bindDrop($('#dropzone'), $('#fileinp'), () => (p || {}).id);
    }

    // ---------- CALENDARIO ----------
    const MESES = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
    function renderCal() {
      if (!S.plan.today) { $('#view').innerHTML = '<div class="vacio">Cargando tu plan…</div>'; return; }
      // validador de sincronización del calendario
      let sincBanner = '';
      const cal = S.calconn || {};
      const proveedores = Object.entries(cal).filter(([k, v]) => v.conectada);
      if (proveedores.length) {
        sincBanner = '<div class="connline ok" style="margin-bottom:18px;">' + ico('check') + ' Sincronizado con ' + proveedores.map(([p, c2]) => (p === 'google' ? 'Google' : 'Outlook') + (c2.email ? ' (' + c2.email + ')' : '')).join(' y ') + ': tus piezas aparecen solas en tu calendario.</div>';
      } else if ((S.plan.pieces || []).length) {
        sincBanner = '<div class="card" style="margin:0 0 20px;display:flex;gap:14px;align-items:center;justify-content:space-between;flex-wrap:wrap;">' +
          '<div><div class="k">Conecta tu calendario</div><div style="font-size:14.5px;color:var(--gris);margin-top:4px;">Cada pieza te aparece sola en tu calendario, el día que toca grabar.</div></div>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
          '<button class="btnp" data-conex="gcal">Conectar Google</button>' +
          '<button class="btnp sec" data-conex="mscal">Conectar Outlook</button>' +
          '<button class="btnp sec" data-conex="apple">Apple</button></div></div>';
      }
      const [y, m] = S.mes;
      const first = new Date(Date.UTC(y, m - 1, 1));
      let offset = (first.getUTCDay() + 6) % 7;
      const dias = new Date(Date.UTC(y, m, 0)).getUTCDate();
      const piezas = S.plan.pieces || [];
      // Gating de quincena (decisión 30-09, vía render): el cliente solo VE la quincena en curso
      // (Q1 = días 1-15, Q2 = 16-fin de mes; motor quincenaInfo del worker). La otra quincena sigue
      // viajando en el JSON de /api/plan: riesgo aceptado, documentado en worker.js: porque ESTUDIO
      // (select + teleprompter), el uploader y el detalle de MIS VÍDEOS resuelven contra el plan
      // completo y la ventana de grabación apunta a la quincena SIGUIENTE (no debe romperse).
      const [ty, tm, td] = S.plan.today.split('-').map(Number);
      const qActiva = S.plan.quincena ? S.plan.quincena.quincenaActual : (td <= 15 ? 1 : 2);
      const esMesQ = (ty === y && tm === m);
      const enQActiva = (dd) => (qActiva === 1 ? dd <= 15 : dd > 15);
      const mesQ = ty + '-' + String(tm).padStart(2, '0');
      const porDia = {};
      piezas.filter((p) => p.day.slice(0, 7) === mesQ && enQActiva(Number(p.day.slice(8, 10))))
        .forEach((p) => { porDia[p.day] = porDia[p.day] || []; porDia[p.day].push(p); });
      const hoy = S.plan.today;
      // badge único de quincena en curso + línea de la siguiente (preparada, se desbloquea el 16 o el día 1)
      let badges;
      if (esMesQ) {
        const desbloqueo = qActiva === 1 ? 'el 16 de ' + MESES[tm - 1] : 'el 1 de ' + MESES[tm % 12];
        badges = '<div class="quincenas"><span class="qbadge">Quincena ' + qActiva + ' · en curso</span><span class="qnext">La siguiente quincena ya está preparada: se desbloquea ' + desbloqueo + '.</span></div>';
      } else {
        badges = '<div class="quincenas"><span class="qnext">Solo se muestra la quincena en curso: tu plan activo está en ' + MESES[tm - 1] + ' ' + ty + '.</span></div>';
      }
      let cells = ['L','M','X','J','V','S','D'].map((d) => '<div class="dow">' + d + '</div>').join('');
      for (let i = 0; i < offset; i++) cells += '<div class="dia out"></div>';
      for (let d = 1; d <= dias; d++) {
        const ds = y + '-' + String(m).padStart(2,'0') + '-' + String(d).padStart(2,'0');
        const ps = porDia[ds] || [];
        const corto = (t) => t.length > 44 ? t.slice(0, 44).replace(/\\s+\\S*$/, '') + '…' : t;
        // la mitad de quincena no activa (o cualquier mes ajeno a la Q en curso) se pinta vacía con el estilo «locked» de .dia.q2
        const quincena = (!esMesQ || !enQActiva(d)) ? ' q2' : '';
        cells += '<div class="dia' + quincena + (ds === hoy ? ' hoy' : '') + '"><span>' + d + '</span>' +
          ps.map((p) => {
            const est = EST_CLS[p.status] || 'plan';
            return '<div class="pieza' + (p.status === 'scheduled' ? ' programada' : p.status === 'published' ? ' publicada' : '') + '" style="border-top-color:var(--est-' + est + '-t)" data-det="' + p.id + '" title="Ver detalle">' +
              (STAGE[p.stage] ? '<b style="color:' + (ETAPA_C[p.stage] || 'var(--tinta)') + ';">' + STAGE[p.stage].toLowerCase() + ':</b> ' : '') + esc(corto(p.title)) +
              // T6.8: pieza forzada a «en edición» (hook /api/hooks/editing o lazy) marcada en el día
              '<span class="st' + (p.status === 'editing' ? ' editando' : '') + '" style="color:var(--est-' + est + '-t)">' + (EST_TXT[p.status] || (STATUS[p.status] || p.status).toLowerCase()) + '</span></div>';
          }).join('') + '</div>';
      }
      $('#view').innerHTML = sincBanner + badges + '<div class="mesnav"><button id="pmes">←</button><div class="m">' + MESES[m-1] + ' ' + y + '</div><button id="nmes">→</button></div>' +
        '<div class="cal">' + cells + '</div>' +
        '<div class="leyenda">' + Object.keys(STAGE).filter((k) => piezas.some((p) => p.stage === k && p.day.slice(0, 7) === mesQ && enQActiva(Number(p.day.slice(8, 10))))).map((k) => '<span style="display:inline-flex;align-items:center;gap:6px;"><i style="width:9px;height:9px;border-radius:2px;background:' + (ETAPA_C[k] || 'var(--tinta)') + ';display:inline-block;"></i>' + STAGE[k].toLowerCase() + '</span>').join('') + '</div>';
      $('#pmes').onclick = () => { const d = new Date(Date.UTC(y, m - 2, 1)); S.mes = [d.getUTCFullYear(), d.getUTCMonth() + 1]; renderCal(); };
      $('#nmes').onclick = () => { const d = new Date(Date.UTC(y, m, 1)); S.mes = [d.getUTCFullYear(), d.getUTCMonth() + 1]; renderCal(); };
      document.querySelectorAll('[data-det]').forEach((el) => el.onclick = () => abrirDetallePieza(Number(el.dataset.det)));
      document.querySelectorAll('[data-conex]').forEach((b) => b.onclick = async () => {
        const k = b.dataset.conex;
        if (k === 'gcal') { location.href = '/api/gcal/connect'; return; }
        if (k === 'mscal') { location.href = '/api/mscal/connect'; return; }
        if (k === 'apple') {
          try {
            const r = await api('/api/mycalendar');
            window.open(r.url.replace('https://', 'webcal://'), '_blank');
            toast('Se abrirá tu app de Calendario para suscribirte');
          } catch (e) { toast(e.message); }
        }
      });
    }

    // ---------- ANÁLISIS ----------
    function inicioPeriodo() {
      const t = new Date(S.plan.today + 'T00:00:00Z');
      const dias = { SEMANA: 7, MES: 30, TRIMESTRE: 92, SEMESTRE: 183, 'AÑO': 365 }[S.periodo];
      t.setUTCDate(t.getUTCDate() - dias);
      return t.toISOString().slice(0, 10);
    }
    // «Qué pide tu audiencia» (2026-10-08): la demanda destilada de los comentarios reales
    // (etapa «audiencia» del pipeline). Se pinta desde /api/audiencia.
    const TIPOCHIP = { contenido: 'Contenido', serie: 'Serie', producto: 'Producto', respuesta: 'Respuesta' };
    async function renderAudiencia() {
      const v = $('#view');
      v.innerHTML = '<h1 class="saludo">Lo que <b>pide tu audiencia</b></h1><div style="height:6px;"></div><div class="vacio">Leyendo a tu comunidad…</div>';
      let d = null;
      try { d = await api('/api/audiencia'); } catch (e) {}
      if (!d) { v.innerHTML = '<h1 class="saludo">Lo que <b>pide tu audiencia</b></h1><div style="height:6px;"></div><div class="vacio">No se pudo cargar ahora mismo. Prueba en un momento.</div>'; return; }
      const dem = d.demanda || null;
      const senales = (dem && Array.isArray(dem.senales)) ? dem.senales : [];
      const findSenal = (ref) => senales.find((x) => x.ref === ref) || null;
      let html = '<h1 class="saludo">Lo que <b>pide tu audiencia</b></h1><div style="height:6px;"></div>' +
        '<p class="estrategia">Leemos los comentarios de tu comunidad y el plan se escribe con lo que ellos piden.</p>';
      const demanda = (dem && Array.isArray(dem.demanda)) ? dem.demanda : [];
      const objeciones = (dem && Array.isArray(dem.objeciones)) ? dem.objeciones : [];
      const emergentes = (dem && Array.isArray(dem.temas_emergentes)) ? dem.temas_emergentes : [];
      if (!demanda.length && !objeciones.length) {
        html += '<div class="vacio">Aún no tenemos señales de tu comunidad.<br><span style="font-size:14px;">Con tu cuenta de Instagram conectada y comentarios nuevos, aquí verás qué te están pidiendo: y eso entra directo al plan.</span></div>';
      } else {
        html += '<div class="totales">' +
          '<div class="t"><div class="n">' + (d.total || 0) + '</div><div class="k">comentarios leídos</div></div>' +
          '<div class="t"><div class="n">' + demanda.length + '</div><div class="k">temas pedidos</div></div>' +
          '<div class="t"><div class="n">' + objeciones.length + '</div><div class="k">dudas / frenos</div></div>' +
          '</div>';
        if (demanda.length) {
          html += '<div class="lblmid">Lo que más te piden</div>' + demanda.map((x) =>
            '<div class="card">' +
            '<div class="chips"><span class="chip">' + (TIPOCHIP[x.tipo] || esc(x.tipo || '')) + '</span>' +
            '<span class="chip ghost">' + (x.menciones || 0) + (x.menciones === 1 ? ' vez' : ' veces') + '</span>' +
            (x.uso_sugerido ? '<span class="chip ghost">→ ' + esc(x.uso_sugerido) + '</span>' : '') + '</div>' +
            '<div class="titulo" style="font-size:19px;">' + esc(x.tema || '') + '</div>' +
            (x.por_que ? '<div class="bloque"><div class="v" style="font-size:14px;">' + esc(x.por_que) + '</div></div>' : '') +
            ((Array.isArray(x.citas) && x.citas.length) ? '<div class="bloque"><div class="k">Lo dicen ellos</div>' + x.citas.map((ref) => {
              const sn = findSenal(ref);
              return sn ? '<div class="v" style="font-size:14px;">«' + esc(sn.cita || '') + '» <span style="color:var(--gris);">' + esc(sn.autor || '') + '</span></div>' : '';
            }).join('') + '</div>' : '') +
            '</div>').join('');
        }
        if (objeciones.length) {
          html += '<div class="lblmid">Dudas y frenos que aparecen</div>' + objeciones.map((o) =>
            '<div class="card">' +
            '<div class="chips"><span class="chip ghost">' + (o.menciones || 0) + (o.menciones === 1 ? ' vez' : ' veces') + '</span></div>' +
            '<div class="titulo" style="font-size:17px;">' + esc(o.objecion || '') + '</div>' +
            (o.respuesta_sugerida ? '<div class="bloque"><div class="k">Cómo lo vamos a responder en contenido</div><div class="v" style="font-size:14px;">' + esc(o.respuesta_sugerida) + '</div></div>' : '') +
            '</div>').join('');
        }
        if (emergentes.length) {
          html += '<div class="lblmid">Empezando a sonar</div><div class="card">' + emergentes.map((t) =>
            '<div class="bloque"><div class="v" style="font-size:14px;">' + esc(t.tema || '') + ' <span style="color:var(--gris);">(' + (t.menciones || 0) + ')</span>' +
            (t.senal ? '<div class="hint">' + esc(t.senal) + '</div>' : '') + '</div></div>').join('') + '</div>';
        }
        if (dem && dem.ponderacion && dem.ponderacion !== 'SIN DATOS') {
          html += '<div class="card"><div class="bloque"><div class="k">Qué significa para tu plan</div><div class="v" style="font-size:14px;">' + esc(dem.ponderacion) + '</div></div></div>';
        }
      }
      v.innerHTML = html;
    }
    function renderAnalisis() {
      if (!S.plan.today) { $('#view').innerHTML = '<div class="vacio">Cargando tu rendimiento…</div>'; return; }
      const desde = inicioPeriodo();
      const con = S.analysis.filter((p) => p.metrics && p.day >= desde && p.day <= S.plan.today);
      con.sort((a, b) => (b.metrics.views || 0) - (a.metrics.views || 0));
      const top = con.slice(0, 3);
      const sum = (k) => con.reduce((a, p) => a + (p.metrics[k] || 0), 0);
      let html = '<h1 class="saludo">Tu <b>rendimiento</b></h1><div style="height:18px;"></div><div class="periodos">' + ['SEMANA','MES','TRIMESTRE','SEMESTRE','AÑO'].map((p) =>
        '<button data-p="' + p + '" class="' + (S.periodo === p ? 'on' : '') + '">' + p + '</button>').join('') + '</div>';
      if (!top.length) {
        html += '<div class="vacio">Aún no hay publicaciones con datos en este período.<br><span style="font-size:14px;">Se irá rellenando con el paso del tiempo.</span></div>';
      } else {
        const tarjetaVid = (p, pos) =>
          '<div class="p' + (pos ? ' p' + pos : '') + '">' +
          (p.takeId ? '<video controls preload="metadata" src="/api/take/' + p.takeId + '"></video>' : '<div class="novid">Sin vídeo adjunto</div>') +
          '<div class="pos">' + (pos ? pos + 'º, ' : '') + esc(fmtFecha(p.day)) + ', ' + (FMT[p.format] || esc(p.format || '')) + '</div>' +
          '<div class="tt">' + esc(p.title) + '</div>' +
          '<div class="stats">' +
          '<div class="s"><div class="n">' + fmtK(p.metrics.views) + '</div><div class="k">vistas</div></div>' +
          '<div class="s"><div class="n">' + fmtK(p.metrics.likes) + '</div><div class="k">likes</div></div>' +
          '<div class="s"><div class="n">' + fmtK(p.metrics.comments) + '</div><div class="k">coment.</div></div>' +
          '<div class="s"><div class="n">' + fmtK(p.metrics.shares) + '</div><div class="k">compart.</div></div>' +
          '<div class="s"><div class="n">' + fmtK(p.metrics.reach) + '</div><div class="k">alcance</div></div></div>' +
          '<div class="pacc"><button class="pbtn' + (p.vote === 'mas' ? ' on' : '') + '" data-fbp="' + p.id + '" data-v="mas">▲ Más así</button>' +
          '<button class="pbtn' + (p.vote === 'menos' ? ' on' : '') + '" data-fbp="' + p.id + '" data-v="menos">▼ Menos</button>' +
          '<button class="pbtn" data-gancho="' + p.id + '" data-t="' + esc(p.title) + '">Reutilizar gancho</button></div></div>';
        html += '<div class="podio">' + top.map((p, i) => tarjetaVid(p, i + 1)).join('') + '</div>' +
          (con.length > 3 ? '<div class="lblmid">Otras publicaciones del período</div><div class="podio">' +
            con.slice(3).map((p) => tarjetaVid(p, 0)).join('') + '</div>' : '') +
          '<div class="totales">' +
          '<div class="t"><div class="n">' + fmtK(sum('views')) + '</div><div class="k">vistas</div></div>' +
          '<div class="t"><div class="n">' + fmtK(sum('reach')) + '</div><div class="k">alcance</div></div>' +
          '<div class="t"><div class="n">' + fmtK(sum('likes')) + '</div><div class="k">likes</div></div>' +
          '<div class="t"><div class="n">' + fmtK(sum('shares')) + '</div><div class="k">compartidos</div></div></div>' +
          deltasMes(con) +
          '<div class="nota">Cada mes hacemos más de lo que funciona y menos de lo que no: esta es la brújula.</div>';
      }
      html += '<div style="margin-top:34px;"><button class="btnp" id="infobtn">Ver mi informe del mes</button></div>';
      $('#view').innerHTML = html;
      document.querySelectorAll('.periodos button').forEach((b) => b.onclick = () => { S.periodo = b.dataset.p; renderAnalisis(); });
      const ib = $('#infobtn');
      if (ib) ib.onclick = renderInforme;
      wireAcciones();
    }
    function renderInforme() {
      const MESES_L = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
      const hoy = S.plan.today || new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Madrid' });
      const mesNum = Number(hoy.slice(5, 7));
      const mesNombre = MESES_L[mesNum - 1];
      const pref = hoy.slice(0, 7);
      const pub = S.analysis.filter((p) => p.metrics && p.day.startsWith(pref));
      const prevPref = mesNum === 1 ? (Number(hoy.slice(0, 4)) - 1) + '-12' : hoy.slice(0, 4) + '-' + String(mesNum - 1).padStart(2, '0');
      const prev = S.analysis.filter((p) => p.metrics && p.day.startsWith(prevPref));
      const sum = (arr, k) => arr.reduce((a, p) => a + (p.metrics[k] || 0), 0);
      const vistas = sum(pub, 'views'), alcance = sum(pub, 'reach');
      const vistasPrev = sum(prev, 'views');
      const delta = vistasPrev > 0 ? Math.round((vistas - vistasPrev) / vistasPrev * 100) : null;
      const top = pub.slice().sort((a, b) => (b.metrics.views || 0) - (a.metrics.views || 0)).slice(0, 3);
      const mas = pub.filter((p) => p.vote === 'mas');
      const etapaMas = {};
      pub.forEach((p) => { if (p.vote === 'mas') etapaMas[p.stage] = (etapaMas[p.stage] || 0) + 1; });
      const etapaWin = Object.entries(etapaMas).sort((a, b) => b[1] - a[1])[0];
      let narr = 'En ' + mesNombre + ' publicaste ' + pub.length + ' vídeos con ' + fmtK(vistas) + ' vistas y ' + fmtK(alcance) + ' de alcance';
      narr += delta !== null ? (delta >= 0 ? ': un ' + delta + '% más que el mes anterior. La rueda gira.' : ': un ' + Math.abs(delta) + '% menos que el mes anterior: ajustamos el plan.') : '.';
      if (top[0]) narr += ' Tu ganador: «' + top[0].title + '» con ' + fmtK(top[0].metrics.views) + ' vistas.';
      if (etapaWin) narr += ' Lo que mejor te funciona: las piezas de ' + (STAGE[etapaWin[0]] || etapaWin[0]).toLowerCase() + ': el mes que viene multiplicamos ese patrón.';
      let html = '<h1 class="saludo">Tu informe de <b>' + mesNombre + '</b></h1>' +
        '<div class="card" style="margin-top:24px;"><p style="font-size:19px;line-height:1.6;">' + esc(narr) + '</p></div>';
      if (top.length) {
        html += '<div class="lblmid" style="margin-top:26px;">Tus 3 mejores</div><div class="podio">' + top.map((p, i) =>
          '<div class="p' + (i === 0 ? ' p1' : '') + '">' +
          (p.takeId ? '<video controls preload="metadata" src="/api/take/' + p.takeId + '"></video>' : '') +
          '<div class="pos">' + (i + 1) + 'º, ' + esc(fmtFecha(p.day)) + '</div>' +
          '<div class="tt">' + esc(p.title) + '</div>' +
          '<div class="mm">' + fmtK(p.metrics.views) + ' vistas, ' + fmtK(p.metrics.likes) + ' likes y ' + fmtK(p.metrics.reach) + ' de alcance</div></div>').join('') + '</div>';
      }
      if (mas.length) html += '<div class="card" style="margin-top:20px;"><div class="k">Lo que marcaste como "más así"</div><ul class="bullets">' + mas.map((p) => '<li>' + esc(p.title) + '</li>').join('') + '</ul></div>';
      html += '<div class="card" style="margin-top:20px;display:flex;gap:16px;align-items:center;justify-content:space-between;flex-wrap:wrap;">' +
        '<div><div class="k">Tu sesión mensual</div><div style="font-size:15px;color:var(--gris);margin-top:4px;">30 minutos con Pablo: revisamos este informe y ajustamos el plan del mes que viene.</div></div>' +
        '<div style="display:flex;gap:10px;flex-wrap:wrap;">' +
        '<button class="btnp" id="reservses">Reservar mi sesión</button>' +
        '<a class="btnp sec" href="' + esc(S.me.contact) + '" target="_blank" rel="noopener" style="text-decoration:none;">WhatsApp</a></div></div>' +
        '<p style="margin-top:20px;"><button class="btnp sec" id="volverana">← Volver a análisis</button></p>';
      $('#view').innerHTML = html;
      wireAcciones();
      const rs = $('#reservses');
      if (rs) rs.onclick = async () => {
        try {
          await api('/api/requests', {method:'POST', headers:{'content-type':'application/json'},
            body: JSON.stringify({tipo: 'sesion', nota: 'Sesión mensual: revisar informe de ' + mesNombre})});
          toast('Pedido: Pablo te propone hora hoy mismo');
          rs.disabled = true; rs.textContent = 'Sesión pedida';
        } catch (e) { toast(e.message); }
      };
      const va = $('#volverana');
      if (va) va.onclick = () => renderAnalisis();
    }
    function deltasMes(con) {
      if (S.periodo !== 'MES') return '';
      // Comparación como-para-como: los 30 días anteriores, no el mes natural anterior. Antes se
      // comparaba una ventana móvil de 30 días contra el mes completo y salían caídas falsas.
      const hoy = S.plan.today;
      const shift = (dias) => { const t = new Date(hoy + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + dias); return t.toISOString().slice(0, 10); };
      const prev = S.analysis.filter((p) => p.metrics && p.day >= shift(-60) && p.day <= shift(-31));
      if (!prev.length) return '';
      const s1 = { views: 0, reach: 0 }, s0 = { views: 0, reach: 0 };
      con.forEach((p) => { s1.views += p.metrics.views || 0; s1.reach += p.metrics.reach || 0; });
      prev.forEach((p) => { s0.views += p.metrics.views || 0; s0.reach += p.metrics.reach || 0; });
      const dlt = (a, b) => b > 0 ? Math.round((a - b) / b * 100) : null;
      const chip = (l, v) => v === null ? '' : '<span class="delta' + (v >= 0 ? ' up' : ' down') + '">' + (v >= 0 ? '▲ +' : '▼ ') + v + '% ' + l + ' vs los 30 días anteriores</span>';
      return '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:14px;">' + chip('vistas', dlt(s1.views, s0.views)) + chip('alcance', dlt(s1.reach, s0.reach)) + '</div>';
    }
    function wireAcciones() {
      document.querySelectorAll('[data-fbp]').forEach((b) => b.onclick = async () => {
        try {
          const r = await api('/api/feedback', {method:'POST', headers:{'content-type':'application/json'},
            body: JSON.stringify({piece_id: Number(b.dataset.fbp), vote: b.dataset.v})});
          toast(r.vote === 'mas' ? 'Anotado: más como esta' : 'Anotado: menos así');
          [S.analysis, S.assets].forEach((col) => col.forEach((p) => { if (p.id === Number(b.dataset.fbp)) p.vote = r.vote; }));
          if (S.tab === 'analisis') renderAnalisis(); else if (S.tab === 'videos') renderGaleria();
        } catch (e) { toast(e.message); }
      });
      document.querySelectorAll('[data-gancho]').forEach((b) => b.onclick = async () => {
        try {
          await api('/api/requests', {method:'POST', headers:{'content-type':'application/json'},
            body: JSON.stringify({tipo: 'gancho', nota: 'Reutilizar el gancho de la pieza: ' + b.dataset.t})});
          toast('Anotado: Pablo lo verá esta semana');
        } catch (e) { toast(e.message); }
      });
    }

    // ---------- FUNCIONALIDADES (tiers) ----------
    function estadoFeature(f) {
      const mio = TIER_ORDER[S.me.tier] ?? 0;
      if (f.tier === null) return 'pronto';
      if (mio >= TIER_ORDER[f.tier]) return f.fase ? 'incluido' : 'abierto';
      return 'subir';
    }
    function renderFuncionalidades() {
      const votos = S.votos || {};
      const votadas = JSON.parse(localStorage.getItem('cf-votos') || '[]');
      const construidas = FEATURES.filter((f) => !f.fase);
      const roadmap = FEATURES.filter((f) => f.fase);
      // conexiones
      const con = S.conn || {};
      const cal = S.calconn || {};
      const connEstado = (ok, detalle) => ok
        ? '<span class="connline ok">' + ico('check') + ' ' + esc(detalle) + '</span>'
        : '<span class="connline">No conectada aún: se activa contigo en un WhatsApp.</span>';
      const tarjetaConexion = (nombre, estadoHtml, botones) =>
        '<div class="fcard"><div class="head"><div class="nombre">' + nombre + '</div>' +
        (estadoHtml ? '' : '<span class="badge pronto">No conectada</span>') + '</div>' +
        (estadoHtml || '<span class="connline">No conectada aún.</span>') +
        '<div class="acc">' + botones + '</div></div>';
      const card = (f, esRoadmap) => {
        const n = votos[f.id] || 0;
        const yaVoto = votadas.includes(f.id);
        const empaqueChip = f.empaque === 'extra'
          ? '<span class="badge lock">Extra — se cotiza aparte</span>'
          : (esRoadmap ? '' : '<span class="badge okchip">Incluido</span>');
        return '<div class="fcard' + (esRoadmap ? '' : ' disponible') + '"><div class="head"><div class="nombre">' + esc(f.nombre) + '</div>' +
          (esRoadmap ? '<span class="badge soon">' + esc(f.fase) + '</span>' : '') + empaqueChip + '</div>' +
          '<div class="desc">' + esc(f.desc) + (esRoadmap && n > 1 ? ' <span class="votos">· a ' + n + ' clientes les interesa</span>' : '') + '</div>' +
          '<div class="acc">' +
          (esRoadmap
            ? '<button class="go' + (yaVoto ? ' voted' : '') + '" data-vote="' + f.id + '"' + (yaVoto ? ' disabled' : '') + '>' + (yaVoto ? ico('check') + ' Te interesa' : 'Me interesa') + '</button>' +
              '<button class="go lock" data-fcom="' + f.id + '">Comentar</button>'
            : '<button class="go" data-open="' + (f.vista || 'hoy') + '">Abrir</button>') +
          '</div></div>';
      };
      $('#view').innerHTML =
        '<h1 class="saludo">Tu <b>producto</b></h1>' +
        '<p class="introf">Todo lo que incluye tu servicio, y por dónde crece. Esto es un producto vivo: lo que ves en el roadmap llegará, y tú decides qué pesa más con tus votos.</p>' +
        '<div class="lblmid">Conexiones</div><div class="fgrid">' +
        tarjetaConexion('Instagram', con.conectada ? '<span class="connline ok">' + ico('check') + ' Conectada como @' + esc(con.username || '') + ' · caduca el ' + esc(con.caduca || '?') + '</span>' : '', '<button class="go" data-conex="instagram">' + (con.conectada ? 'Renovar conexión' : 'Conectar Instagram') + '</button>' + (con.conectada ? '<button class="go sec" data-conex="igdis">Desconectar</button>' : '')) +
        tarjetaConexion('TikTok',
          (S.ttconn || {}).conectada ? '<span class="connline ok">' + ico('check') + ' Conectada como ' + esc(S.ttconn.username || 'tu cuenta') + ' · caduca el ' + esc(S.ttconn.caduca || '?') + '</span>'
            : ((S.ttconn || {}).disponible ? '' : '<span class="connline">En preparación: llegamos antes de que arranquen tus shorts</span>'),
          (S.ttconn || {}).disponible
            ? ((S.ttconn || {}).conectada ? '<button class="go" data-conex="tt">Renovar conexión</button><button class="go sec" data-conex="ttdis">Desconectar</button>' : '<button class="go" data-conex="tt">Conectar TikTok</button>')
            : '<span class="connline" style="color:var(--gris);">Conexión disponible en pocos días</span>') +
        tarjetaConexion('YouTube', (S.ytconn || {}).conectada ? '<span class="connline ok">' + ico('check') + ' Conectado como ' + esc((S.ytconn.username) || 'tu canal') + ' · caduca el ' + esc(S.ytconn.caduca || '?') + '</span>' : '', (S.ytconn || {}).conectada ? '<button class="go" data-conex="yt">Renovar conexión</button><button class="go sec" data-conex="ytdis">Desconectar</button>' : '<button class="go" data-conex="yt">Conectar YouTube</button>') +
        tarjetaConexion('LinkedIn', '<span class="connline">Próximamente</span>', '<span class="connline" style="color:var(--gris);">En el roadmap</span>') +
        tarjetaConexion('Calendario', Object.keys(cal).length ? Object.entries(cal).map(([p, c2]) => '<span class="connline ok">' + ico('check') + ' Sincronizado con ' + (p === 'google' ? 'Google' : 'Outlook') + ' (' + esc(c2.email || '') + ')</span>').join('') : '', Object.keys(cal).length ? '<button class="go sec" data-conex="gcal2">Gestionar</button>' : '<button class="go" data-conex="gcal">Conectar Google</button><button class="go" data-conex="mscal">Conectar Outlook</button><button class="go" data-conex="apple">Apple (webcal)</button>') +
        '</div>' +
        '<div class="lblmid">Ahora mismo</div><div class="fgrid">' + construidas.map((f) => card(f, false)).join('') + '</div>' +
        '<div class="lblmid">En el roadmap</div><div class="fgrid">' + roadmap.map((f) => card(f, true)).join('') + '</div>' +
        '<div class="card" style="margin-top:34px;">' +
        '<div class="bloque" style="margin-top:0;"><div class="k">Pide una funcionalidad</div><div class="v" style="font-size:15px;color:var(--gris);">¿Qué te haría la vida más fácil? Si encaja con el servicio, al roadmap.</div></div>' +
        '<textarea id="feareq" rows="2" placeholder="Cuéntame qué necesitas…" style="width:100%;border:1px solid var(--linea);border-radius:8px;padding:11px;font-family:inherit;font-size:15px;background:var(--crema);"></textarea>' +
        '<div style="display:flex;gap:12px;margin-top:12px;align-items:center;">' +
        '<button id="feareqsend" style="border:none;border-radius:8px;background:var(--tinta);color:var(--crema);padding:12px 18px;font-family:var(--fuente-ui);font-size:11px;font-weight:600;">Enviar propuesta</button>' +
        '<span id="feareqfb" style="font-family:var(--fuente-ui);font-size:11.5px;color:var(--esmeralda);"></span></div></div>';
      document.querySelectorAll('[data-open]').forEach((b) => b.onclick = () => abrirTab(b.dataset.open));
      document.querySelectorAll('[data-vote]').forEach((b) => b.onclick = async () => {
        try {
          const r = await api('/api/feature-vote', {method:'POST', headers:{'content-type':'application/json'},
            body: JSON.stringify({featureId: b.dataset.vote})});
          localStorage.setItem('cf-votos', JSON.stringify([...votadas, b.dataset.vote]));
          toast(r.yaVotada ? 'Ya habías votado esto' : '¡Voto registrado!');
          S.votos = { ...votos, [b.dataset.vote]: r.votos || (votos[b.dataset.vote] || 0) + 1 };
          renderFuncionalidades();
        } catch (e) { toast(e.message); }
      });
      document.querySelectorAll('[data-fcom]').forEach((b) => b.onclick = () => {
        const f = FEATURES.find((x) => x.id === b.dataset.fcom);
        abrirSOS('feature', 'Sobre «' + f.nombre + '» del roadmap: ');
      });
      document.querySelectorAll('[data-conex]').forEach((b) => b.onclick = async () => {
        const k = b.dataset.conex;
        if (k === 'instagram') { location.href = '/api/myig/connect'; return; }
        if (k === 'yt') { location.href = '/api/yt/connect'; return; }
        if (k === 'ytdis') {
          if (!confirm('¿Desconectamos tu canal de YouTube? Los vídeos largos dejan de subirse hasta que lo vuelvas a conectar.')) return;
          try {
            await api('/api/yt/disconnect', {method:'POST'});
            S.ytconn = { conectada: false };
            toast('YouTube desconectado');
            renderFuncionalidades();
          } catch (e) { toast(e.message); }
          return;
        }
        if (k === 'igdis') {
          if (!confirm('¿Desconectamos tu Instagram? La publicación automática se pausa hasta que la vuelvas a conectar.')) return;
          try {
            await api('/api/myig/disconnect', {method:'POST'});
            S.conn = { conectada: false };
            toast('Instagram desconectada');
            renderFuncionalidades();
          } catch (e) { toast(e.message); }
          return;
        }
        if (k === 'tt') { location.href = '/api/tiktok/connect'; return; }
        if (k === 'ttdis') {
          if (!confirm('¿Desconectamos tu TikTok? Los borradores dejan de enviarse hasta que lo vuelvas a conectar.')) return;
          try {
            await api('/api/tiktok/disconnect', {method:'POST'});
            S.ttconn = { disponible: true, conectada: false };
            toast('TikTok desconectado');
            renderFuncionalidades();
          } catch (e) { toast(e.message); }
          return;
        }
        if (k === 'gcal') { location.href = '/api/gcal/connect'; return; }
        if (k === 'gcal2') { location.href = '/api/gcal/connect'; return; }
        if (k === 'mscal') { location.href = '/api/mscal/connect'; return; }
        if (k === 'apple') {
          try {
            const r = await api('/api/mycalendar');
            window.open(r.url.replace('https://', 'webcal://'), '_blank');
            toast('Se abrirá tu app de Calendario para suscribirte');
          } catch (e) { toast(e.message); }
          return;
        }
        try {
          await api('/api/report', {method:'POST', headers:{'content-type':'application/json'},
            body: JSON.stringify({tipo: 'conexion', nota: 'El cliente pide conectar su cuenta de ' + k.charAt(0).toUpperCase() + k.slice(1)})});
          toast('Petición enviada: Pablo te guía para conectarla');
        } catch (e) { toast(e.message); }
      });
      const fs = $('#feareqsend');
      if (fs) fs.onclick = async () => {
        if (!$('#feareq').value.trim()) { $('#feareqfb').style.color = 'var(--rojo)'; $('#feareqfb').textContent = 'Cuéntame qué necesitas'; return; }
        try {
          await api('/api/report', {method:'POST', headers:{'content-type':'application/json'},
            body: JSON.stringify({tipo: 'feature', nota: $('#feareq').value, donde: 'roadmap'})});
          $('#feareqfb').style.color = 'var(--esmeralda)';
          $('#feareqfb').textContent = 'Propuesta enviada: Pablo la revisa esta semana.';
          $('#feareq').value = '';
        } catch (e) { $('#feareqfb').style.color = 'var(--rojo)'; $('#feareqfb').textContent = e.message; }
      };
    }
    function abrirSOS(tipoPre, prefijo) {
      const pieza = S.today || S.next || (S.plan.pieces || [])[0] || null;
      const ctx = 'Pestaña: ' + S.tab + (pieza ? ' · Pieza: ' + pieza.title : '') + ' · ' + navigator.userAgent.slice(0, 120);
      const nombresTab = { hoy: 'HOY', estudio: 'ESTUDIO', videos: 'MIS VÍDEOS', calendario: 'CALENDARIO', analisis: 'ANÁLISIS', audiencia: 'AUDIENCIA', funcionalidades: 'PRODUCTO' };
      $('#sosmodal').innerHTML =
        '<span class="chip">¿Qué pasa?</span>' +
        '<div class="sostipos">' +
        '<button class="sostipo' + (tipoPre === 'bug' ? ' on' : '') + '" data-st="bug">Esto no funciona</button>' +
        '<button class="sostipo' + (tipoPre === 'feature' ? ' on' : '') + '" data-st="feature">Quiero proponer algo</button>' +
        '<button class="sostipo' + (tipoPre === 'otro' ? ' on' : '') + '" data-st="otro">Otra cosa</button></div>' +
        '<textarea id="sosnota" rows="3" placeholder="Cuéntamelo: dónde estabas y qué pasó">' + (prefijo ? esc(prefijo) : '') + '</textarea>' +
        '<p class="sosctx">Se adjunta automáticamente: ' + nombresTab[S.tab] + (pieza ? ' · ' + esc(pieza.title) : '') + '</p>' +
        '<div class="cta"><button id="sossend">Enviar a Pablo</button>' +
        '<a href="' + esc(S.me.contact) + '" target="_blank" rel="noopener">WhatsApp si es urgente</a>' +
        '<button id="sosclose">Cerrar</button></div>' +
        '<p id="sosfb" style="font-family:var(--fuente-ui);font-size:12px;color:var(--esmeralda);min-height:16px;margin-top:10px;"></p>';
      $('#sosov').classList.add('on');
      let tipo = tipoPre || 'bug';
      document.querySelectorAll('.sostipo').forEach((b) => b.onclick = () => {
        tipo = b.dataset.st;
        document.querySelectorAll('.sostipo').forEach((x) => x.classList.toggle('on', x === b));
      });
      $('#sosclose').onclick = () => $('#sosov').classList.remove('on');
      $('#sosov').onclick = (e) => { if (e.target === $('#sosov')) $('#sosov').classList.remove('on'); };
      $('#sossend').onclick = async () => {
        if (!$('#sosnota').value.trim()) { $('#sosfb').style.color = 'var(--rojo)'; $('#sosfb').textContent = 'Escríbeme aunque sea una línea'; return; }
        try {
          await api('/api/report', {method:'POST', headers:{'content-type':'application/json'},
            body: JSON.stringify({tipo, nota: $('#sosnota').value, donde: nombresTab[S.tab] || S.tab, contexto: ctx})});
          $('#sosfb').style.color = 'var(--esmeralda)';
          $('#sosfb').textContent = 'Anotado: Pablo lo ve ahora mismo. Gracias.';
          $('#sosnota').value = '';
          setTimeout(() => $('#sosov').classList.remove('on'), 1600);
        } catch (e) { $('#sosfb').style.color = 'var(--rojo)'; $('#sosfb').textContent = e.message; }
      };
    }


    // ---------- MIS VÍDEOS: próximos vídeos + dropbox con selector ----------
    // Fase E (gating de quincena): «próximos» = piezas de la Q ACTIVA con day >= hoy,
    // status planned/grabado, por day, máx. 4. La pieza de HOY entra si cumple (es la primera
    // que toca grabar). Datos: /api/plan (guion, bullets, caption, why) + /api/assets (nº tomas).
    // Sin backend nuevo: /api/upload ya numera las tomas Tn en el servidor de forma consecutiva.
    function proxPiezas() {
      const hoy = S.plan.today || new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Madrid' });
      const qAct = S.plan.quincena ? S.plan.quincena.quincenaActual : (Number(hoy.slice(8, 10)) <= 15 ? 1 : 2);
      const enQActiva = (day) => day.slice(0, 7) === hoy.slice(0, 7) && (Number(day.slice(8, 10)) <= 15 ? 1 : 2) === qAct;
      return (S.plan.pieces || [])
        .filter((p) => p.day >= hoy && enQActiva(p.day) && (p.status === 'planned' || p.status === 'grabado'))
        .sort((a, b) => a.day.localeCompare(b.day))
        .slice(0, 4);
    }
    function tomaCount(id) {
      const a = (S.assets || []).find((x) => String(x.id) === String(id));
      return a && a.takes ? a.takes.length : 0;
    }
    function tarjetaProx(p, esHoy) {
      const n = tomaCount(p.id);
      const destino = String(S.proxSel || S.upPiece) === String(p.id);
      let why = p.why || '';
      if (why.length > 96) why = why.slice(0, 94).replace(/\s+\S*$/, '') + '…';
      const hayGuion = !!(p.script || (p.bullets && p.bullets.length));
      // Sin acordeón: la tarjeta NO crece. El guion y el detalle se leen en pop-up (abrirDetallePieza)
      // y la acción de subir se resuelve aquí mismo eligiendo esta pieza como destino de las tomas.
      return '<div class="pcard' + (destino ? ' sel' : '') + '" data-pcard="' + p.id + '">' +
        '<button type="button" class="pchead" data-pchead="' + p.id + '" aria-haspopup="dialog">' +
          '<div class="metafila">' + esc(fmtFecha(p.day)) + ' · ' + (FMT[p.format] || esc(p.format || '')) + '</div>' +
          '<div class="pctit">' + esc(p.title) + '</div>' +
          '<div class="pcchips">' +
            chipEtapa(p.stage) + chipEstadoChip(p) +
            (n > 0 ? '<span class="chip ghost">' + n + (n > 1 ? ' tomas' : ' toma') + '</span>' : '') +
            (esHoy ? '<span class="chip">Hoy</span>' : '') +
          '</div>' +
          (why ? '<p class="pcwhy">' + esc(why) + '</p>' : '') +
          '<span class="pcmas">' + (hayGuion ? 'Ver guion y detalle' : 'Ver detalle') + ' ↗</span>' +
        '</button>' +
        '<div class="pcacc"><button type="button" class="pbtn2" data-subirt="' + p.id + '">' +
          (destino ? 'Destino de subida ✓' : 'Subir tomas aquí') + '</button></div>' +
      '</div>';
    }
    function htmlProxDropbox(prox) {
      const hoy = S.today;
      const opciones = [];
      if (hoy) opciones.push({ id: hoy.id, title: hoy.title, day: hoy.day, hoy: true });
      for (const p of prox) if (!hoy || String(p.id) !== String(hoy.id)) opciones.push({ id: p.id, title: p.title, day: p.day, hoy: false });
      if (!opciones.length) return '';
      const elegido = opciones.some((o) => String(o.id) === String(S.proxSel || S.upPiece)) ? String(S.proxSel || S.upPiece) : String(hoy ? hoy.id : opciones[0].id);
      const opt = (o) => '<option value="' + o.id + '"' + (String(o.id) === elegido ? ' selected' : '') + '>' + (o.hoy ? 'Hoy: ' + esc(o.title) : esc(fmtFecha(o.day)) + ': ' + esc(o.title)) + '</option>';
      const hoyOpts = opciones.filter((o) => o.hoy);
      const proxOpts = opciones.filter((o) => !o.hoy);
      let opts = '';
      if (hoyOpts.length) opts += '<optgroup label="Hoy">' + hoyOpts.map(opt).join('') + '</optgroup>';
      if (proxOpts.length) opts += '<optgroup label="Próximos">' + proxOpts.map(opt).join('') + '</optgroup>';
      return '<div class="card proxcard" id="proxup">' +
        '<div class="bloque" style="margin-top:0;"><div class="k">Sube las tomas de tu vídeo</div>' +
        '<div class="v" style="font-size:15px;color:var(--gris);">Elige a qué vídeo pertenecen, suéltalas aquí y quedan con el equipo de edición.</div></div>' +
        '<div class="proxdest" id="proxdest"></div>' +
        '<select id="proxdia" aria-label="Elige el vídeo">' + opts + '</select>' +
        '<div id="proxaviso" class="proxaviso" hidden></div>' +
        '<div class="drop" id="proxdrop" role="button" tabindex="0"><div class="d1">Arrastra las tomas aquí</div><div class="d2">o toca para elegirlas</div><div class="progreso"><i id="proxbar"></i></div></div>' +
        '<input type="file" id="proxinp" accept="video/*,.mp4,.mov" multiple style="display:none">' +
        '</div>';
    }
    // Marca en qué pieza caen las tomas: se refleja en el selector del uploader y en las tarjetas.
    function marcarDestinoTomas(id, silencioso) {
      S.proxSel = String(id);
      setUploadPiece(Number(id));
      const sel = $('#proxdia');
      if (sel && sel.querySelector('option[value="' + id + '"]')) { sel.value = String(id); sel.dispatchEvent(new Event('change')); }
      document.querySelectorAll('[data-pcard]').forEach((c) => c.classList.toggle('sel', c.dataset.pcard === String(id)));
      document.querySelectorAll('[data-subirt]').forEach((x) => { x.textContent = x.dataset.subirt === String(id) ? 'Destino de subida ✓' : 'Subir tomas aquí'; });
      const p = (S.plan.pieces || []).find((x) => String(x.id) === String(id));
      const dest = $('#proxdest');
      if (dest) dest.innerHTML = p ? 'Vas a subir tomas de: <b>' + esc(p.title) + '</b>' : '';
      if (!silencioso) {
        const up = $('#proxup');
        if (up) up.scrollIntoView({ behavior: 'smooth', block: 'start' });
        if (p) toast('Sube aquí las tomas de «' + p.title + '»');
      }
    }
    function wireProxDrop() {
      const sel = $('#proxdia'), drop = $('#proxdrop'), inp = $('#proxinp'), av = $('#proxaviso');
      if (!sel || !drop) return;
      const aplicar = () => {
        const p = (S.plan.pieces || []).find((x) => String(x.id) === String(sel.value));
        const bloq = !!(p && (p.status === 'editing' || p.status === 'scheduled'));
        if (av) { av.hidden = !bloq; if (bloq) av.textContent = '«' + p.title + '» ya está en edición: el equipo la está preparando. Si crees que falta algo, escríbenos.'; }
        drop.classList.toggle('proxdropbloq', bloq);
        const dest = $('#proxdest');
        if (dest) dest.innerHTML = p ? 'Vas a subir tomas de: <b>' + esc(p.title) + '</b>' : '';
        document.querySelectorAll('[data-pcard]').forEach((c) => c.classList.toggle('sel', c.dataset.pcard === String(sel.value)));
        // el botón de la tarjeta refleja el destino también en el primer render (no solo al pulsarlo)
        document.querySelectorAll('[data-subirt]').forEach((x) => { x.textContent = x.dataset.subirt === String(sel.value) ? 'Destino de subida ✓' : 'Subir tomas aquí'; });
      };
      // setUploadPiece SOLO en acción del usuario (change/botón de tarjeta): el primer render
      // no debe machacar una preselección externa (p. ej. «Subir este vídeo» del detalle modal,
      // que puede apuntar a una pieza fuera del selector y el overlay global sí la respeta).
      sel.onchange = () => { S.proxSel = sel.value; setUploadPiece(Number(sel.value)); aplicar(); };
      aplicar();
      bindDrop(drop, inp, () => Number(sel.value), (n) => {
        const p = (S.plan.pieces || []).find((x) => String(x.id) === String(sel.value));
        const t = p ? p.title : 'tu vídeo';
        return n === 1 ? 'Toma subida a «' + t + '»: el equipo la editará' : n + ' tomas subidas a «' + t + '»: el equipo las editará';
      });
    }

    // ---------- GALERÍA MIS VÍDEOS ----------
    function renderGaleria() {
      const piezas = (S.assets || []).filter((p) => p.takes && p.takes.length);
      const q = S.plan.quincena;
      let html = '<h1 class="saludo">Mis <b>vídeos</b></h1>';
      // fasebanner con countdown de la ventana activa
      if (q) {
        const hoyStr = S.plan.today || new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Madrid' });
        const dd = Number(hoyStr.slice(8, 10));
        const restan = q.quincenaActual === 1 ? Math.max(0, 15 - dd) : Math.max(0, (new Date(Date.UTC(Number(hoyStr.slice(0, 4)), Number(hoyStr.slice(5, 7)), 0)).getUTCDate()) - dd);
        const icono = faseSVG(q.fase === 'calendarizacion' ? 'full' : 'medio', q.fase === 'calendarizacion' ? '#B8860B' : '#413326', 34);
        const nombreQ = 'quincena ' + q.quincenaActual + ' de ' + MESES_C[Number(hoyStr.slice(5, 7)) - 1];
        const detalle = q.fase === 'grabacion'
          ? 'Ventana de grabación abierta: suelta tus tomas en HOY (' + q.piezasGrabadas + '/' + q.piezasVentana + ')'
          : q.fase === 'edicion'
            ? 'Semana de edición: tu contenido pasa a calendarizarse'
            : 'Calendarización en curso';
        html += '<div class="fasebanner fase-' + q.fase + '"><span class="fase-icon">' + icono + '</span><div><div class="fase-t">' + esc(detalle) + '</div>' +
          '<div class="fase-d">' + esc(nombreQ) + ' · quedan ' + restan + ' días de esta fase</div></div></div>';
      }
      // --- próximos vídeos (tarjetas con detalle acordeón) ---
      const prox = proxPiezas();
      const hoyId = S.today ? String(S.today.id) : null;
      if (prox.length) {
        html += '<div class="bloque" style="margin-top:28px;"><div class="k">Mis próximos vídeos</div>' +
          '<div class="v" style="font-size:15px;color:var(--gris);max-width:640px;">Lo que toca grabar de aquí en adelante: toca una tarjeta para ver el guion y subir las tomas.</div></div>' +
          '<div class="pgrid">' + prox.map((p) => tarjetaProx(p, String(p.id) === hoyId)).join('') + '</div>';
      }
      // --- dropbox con selector de pieza (reutiliza el flujo de subida de HOY: /api/upload) ---
      html += htmlProxDropbox(prox);
      if (!piezas.length) {
        html += '<div class="vacio" style="margin-top:28px;">Todavía no has soltado ningún vídeo.<br><span style="font-size:14px;">Cuando grabes la pieza del día, suéltala aquí (o graba directo en ESTUDIO) y aparecerá con su estado.</span></div>';
      } else {
        // T6.8 (fase F): MIS VÍDEOS agrupado por quincena (Q1 = días 1-15, Q2 = 16-fin de mes). Aquí
        // AMBAS quincenas son visibles: el gating de la Fase E es del PLAN (calendario), no de las
        // tomas ya subidas. Abierta por defecto: la quincena en curso; si no tiene tomas, la última.
        // Pieza en edición (hook /api/hooks/editing o lazy) → candado «Bloqueado en edición» y las
        // acciones de tomas (Reemplazar/Eliminar/Añadir) cerradas mientras el editor la tiene:
        // reproducir y descargar siguen. Igual que el gating de quincena, el bloqueo es de UI.
        const hoyG = S.plan.today || new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Madrid' });
        const qh = hoyG.split('-').map(Number);
        const qHoy = qh[2] <= 15 ? 1 : 2;
        const claveHoy = qh[0] + '-' + String(qh[1]).padStart(2, '0') + '-Q' + qHoy;
        const grupos = {};
        const orden = [];
        for (const p of piezas) {
          const clave = p.day.slice(0, 7) + '-Q' + (Number(p.day.slice(8, 10)) <= 15 ? 1 : 2);
          if (!grupos[clave]) { grupos[clave] = []; orden.push(clave); }
          grupos[clave].push(p);
        }
        orden.sort();
        const idxHoy = orden.indexOf(claveHoy);
        const abierta = (clave) => (idxHoy >= 0 ? clave === claveHoy : orden.indexOf(clave) === orden.length - 1);
        html += '<p class="introf" style="margin-top:10px;">Todo lo que has soltado, con sus tomas, por quincena. Reprodúcelas aquí, descárgalas, reemplázalas o elimínalas.</p>';
        for (const clave of orden) {
          const mm = clave.split('-Q');
          html += '<details class="gq"' + (abierta(clave) ? ' open' : '') + '>' +
            '<summary><span>Quincena ' + mm[1] + ' · ' + MESES_C[Number(mm[0].slice(5, 7)) - 1] + ' ' + mm[0].slice(0, 4) + '</span>' +
            '<span class="cnt">' + grupos[clave].length + ' vídeo' + (grupos[clave].length > 1 ? 's' : '') + '</span></summary>' +
            '<div class="cuerpo"><div class="galeria">';
          for (const p of grupos[clave]) {
            const enEdicion = p.status === 'editing';
            const fbBtns = p.status === 'published'
              ? '<div class="fbx"><button class="fbb' + (p.vote === 'mas' ? ' on' : '') + '" data-fbp="' + p.id + '" data-v="mas">▲ Más como esta</button>' +
                '<button class="fbb' + (p.vote === 'menos' ? ' on' : '') + '" data-fbp="' + p.id + '" data-v="menos">▼ Menos así</button></div>' : '';
            html += '<div class="vcard">' +
              '<div style="display:flex;justify-content:space-between;gap:10px;align-items:center;flex-wrap:wrap;">' +
              '<div class="mono" style="font-size:11px;color:var(--gris);display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' + chipEtapa(p.stage) + esc(fmtFecha(p.day)) + ' · ' + (FMT[p.format] || esc(p.format || '')) + '</div>' +
              '<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">' + chipEstadoChip(p) +
              (enEdicion ? '<span class="qlock">' + ico('candado') + ' Bloqueado</span>' : '') + '</div></div>' +
              '<div style="font-size:18px;font-weight:500;line-height:1.3;" data-det="' + p.id + '" title="Ver detalle" class="titlink">' + esc(p.title) + '</div>' +
              p.takes.map((t, i) => {
                const nombre = p.takes.length > 1 ? 'Toma ' + (i + 1) + ' · ' : '';
                return '<div class="take">' +
                  '<video controls preload="metadata" src="/api/take/' + t.id + '"></video>' +
                  '<div class="meta">' + nombre + esc(t.filename) + ' · ' + (Math.round((t.size || 0) / 104857.6) / 10) + ' MB · ' + esc(String(t.uploaded_at || '').slice(0, 10)) + '</div>' +
                  '<div class="vacc"><a class="go" href="/api/take/' + t.id + '?dl=1">Descargar</a>' +
                  (enEdicion ? '' :
                    '<button class="go ghost" data-rept="' + t.id + '" data-piece="' + p.id + '">Reemplazar</button>' +
                    '<button class="go danger" data-delt="' + t.id + '">Eliminar</button>') + '</div></div>';
              }).join('') +
              (enEdicion ? '' : '<div class="vacc"><button class="go ghost" data-add="' + p.id + '">+ Añadir toma</button></div>') + fbBtns + '</div>';
          }
          html += '</div></div></details>';
        }
      }
      html += '<div class="card" style="margin-top:34px;">' +
        '<div class="bloque" style="margin-top:0;"><div class="k">Necesito una pieza</div><div class="v" style="font-size:15px;color:var(--gris);">¿Tienes un evento, un lanzamiento, una noticia? Pídemela y la encajo en tu plan.</div></div>' +
        '<textarea id="reqnota" rows="2" placeholder="Cuéntame qué necesitas: p. ej. una pieza anunciando mi webinar del jueves" style="width:100%;border:1px solid var(--linea);border-radius:8px;padding:11px;font-family:inherit;font-size:15px;background:var(--crema);"></textarea>' +
        '<div style="display:flex;gap:12px;margin-top:12px;align-items:center;flex-wrap:wrap;">' +
        '<input type="date" id="reqpara" style="padding:10px;border:1px solid var(--linea);border-radius:8px;background:var(--crema);font-family:var(--fuente-ui);font-size:12px;">' +
        '<button id="reqsend" style="border:none;border-radius:8px;background:var(--tinta);color:var(--crema);padding:12px 18px;font-family:var(--fuente-ui);font-size:11px;font-weight:600;">Pedir pieza</button>' +
        '<span id="reqfb" style="font-family:var(--fuente-ui);font-size:11.5px;color:var(--esmeralda);"></span></div></div>';
      $('#view').innerHTML = html;
      if (S.preselect) {
        const pre = (S.plan.pieces || []).find((x) => String(x.id) === String(S.preselect));
        if (pre) toast('Subiendo para: ' + pre.title);
        S.preselect = null;
      }
      document.querySelectorAll('[data-det]').forEach((el) => el.onclick = () => abrirDetallePieza(Number(el.dataset.det)));
      wireAcciones();
      // próximos vídeos: la tarjeta abre el detalle en pop-up (no alarga la página) y el botón
      // de la tarjeta elige esa pieza como destino de las tomas sin salir de la lista.
      document.querySelectorAll('[data-pchead]').forEach((h) => h.onclick = () => abrirDetallePieza(Number(h.dataset.pchead)));
      document.querySelectorAll('[data-subirt]').forEach((b) => b.onclick = () => marcarDestinoTomas(b.dataset.subirt));
      wireProxDrop();
      document.querySelectorAll('#view video').forEach((v) => {
        if (!v.dataset.errbound) {
          v.dataset.errbound = '1';
          v.addEventListener('error', () => {
            v.replaceWith(Object.assign(document.createElement('div'), { className: 'meta', textContent: 'Este formato no se reproduce en el navegador: usa Descargar' }));
          });
        }
      });
      document.querySelectorAll('[data-delt]').forEach((b) => b.onclick = async () => {
        if (b.dataset.armed !== '1') {
          b.dataset.armed = '1'; b.classList.add('armed'); b.textContent = '¿Seguro?';
          setTimeout(() => { b.dataset.armed = ''; b.classList.remove('armed'); b.textContent = 'Eliminar'; }, 3000);
          return;
        }
        try { await api('/api/take/' + b.dataset.delt, { method: 'DELETE' }); toast('Toma eliminada'); recargar(); }
        catch (e) { toast(e.message); }
      });
      document.querySelectorAll('[data-rept]').forEach((b) => b.onclick = () => elegirArchivo(false, (files) => subirLote(files, Number(b.dataset.piece), null).then((ok) => { if (ok) return api('/api/take/' + b.dataset.rept, { method: 'DELETE' }); })));
      document.querySelectorAll('[data-add]').forEach((b) => b.onclick = () => elegirArchivo(true, (files) => subirLote(files, Number(b.dataset.add), null)));
      const send = $('#reqsend');
      if (send) send.onclick = async () => {
        if (!$('#reqnota').value.trim()) { $('#reqfb').style.color = 'var(--rojo)'; $('#reqfb').textContent = 'Cuéntame qué necesitas'; return; }
        try {
          await api('/api/requests', {method:'POST', headers:{'content-type':'application/json'},
            body: JSON.stringify({tipo: 'pieza', nota: $('#reqnota').value, para: $('#reqpara').value})});
          $('#reqfb').style.color = 'var(--esmeralda)';
          $('#reqfb').textContent = 'Petición enviada: Pablo la revisa hoy.';
          $('#reqnota').value = ''; $('#reqpara').value = '';
        } catch (e) { $('#reqfb').style.color = 'var(--rojo)'; $('#reqfb').textContent = e.message; }
      };
    }
    function elegirArchivo(multiple, done) {
      const inp = document.createElement('input');
      inp.type = 'file'; inp.accept = 'video/*,.mp4,.mov'; if (multiple) inp.multiple = true;
      inp.onchange = () => { if (inp.files.length) done(inp.files); };
      inp.click();
    }

    function abrirDetallePieza(id) {
      const p = (S.plan.pieces || []).find((x) => x.id === Number(id));
      if (!p) return;
      const conMet = S.analysis.find((x) => x.id === p.id) || {};
      const met = conMet.metrics || null;
      const vote = conMet.vote || null;
      const esWa = (S.me.contact || '').indexOf('https://wa.me') === 0;
      const msg = 'Oye Pablo, sobre mi pieza del ' + fmtFecha(p.day) + ' («' + p.title + '»)';
      const linkPablo = esWa ? S.me.contact + '?text=' + encodeURIComponent(msg) : (S.me.contact || '#');
      let html = '<div class="metafila" style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' + chipEtapa(p.stage) +
        '<span>' + esc(fmtFecha(p.day)) + ' · ' + (FMT[p.format] || esc(p.format || '')) + '</span></div>' +
        chipEstado(p) +
        '<h3 style="margin-top:12px;">' + esc(p.title) + '</h3>' +
        (p.why ? '<div class="lbl" style="margin-top:14px;">Para quién lo grabas</div><p style="margin-top:6px;font-size:17px;line-height:1.5;">' + esc(p.why) + '</p>' : '') +
        (p.script ? '<div class="lbl" style="margin-top:14px;">Guión palabra por palabra</div><div style="margin-top:10px;"><button class="copiar" id="dcopiar" type="button">Copiar guión</button></div><div class="scriptopen" id="dscript" style="margin-top:10px;">' + esc(p.script) + '</div>' : '') +
        (p.staging ? '<div class="lbl" style="margin-top:14px;">Puesta en escena</div><p style="margin-top:6px;">' + esc(p.staging) + '</p>' : '') +
        (p.bullets && p.bullets.length ? '<div class="lbl" style="margin-top:14px;">Si prefieres tus palabras</div><ul>' + p.bullets.map((b) => '<li>' + esc(b) + '</li>').join('') + '</ul>' : '') +
        (met ? '<p style="margin-top:14px;font-family:var(--fuente-ui);font-size:12px;color:var(--gris);">' + fmtK(met.views) + ' vistas · ' + fmtK(met.likes) + ' likes · ' + fmtK(met.reach) + ' alcance</p>' +
          '<div class="pacc"><button class="pbtn' + (vote === 'mas' ? ' on' : '') + '" data-fbp="' + p.id + '" data-v="mas">▲ Más así</button>' +
          '<button class="pbtn' + (vote === 'menos' ? ' on' : '') + '" data-fbp="' + p.id + '" data-v="menos">▼ Menos así</button></div>' : '');
      $('#modal').innerHTML = html +
        '<div class="cta">' +
        (p.script || (p.bullets && p.bullets.length) ? '<button id="mtelep" class="pri">Ir al teleprompter</button>' : '') +
        (p.status === 'planned' || p.status === 'grabado' ? '<button id="msubir">Subir tomas</button>' : '') +
        '<a href="' + esc(linkPablo) + '" target="_blank" rel="noopener">Hablar con Pablo</a>' +
        '<button id="mclose">Cerrar</button></div>';
      $('#overlay').classList.add('on');
      $('#overlay').scrollTop = 0;
      $('#mclose').onclick = () => $('#overlay').classList.remove('on');
      const dcp = $('#dcopiar');
      if (dcp) dcp.onclick = () => { navigator.clipboard.writeText($('#dscript').textContent).then(() => toast('Guión copiado')); };
      const mt = $('#mtelep');
      if (mt) mt.onclick = () => {
        ST.pieceId = p.id;
        $('#overlay').classList.remove('on');
        abrirTab('estudio');
      };
      const sub = $('#msubir');
      if (sub) sub.onclick = () => {
        S.preselect = p.id;
        setUploadPiece(p.id);
        $('#overlay').classList.remove('on');
        abrirTab('videos');
        marcarDestinoTomas(p.id, true);
        const up = $('#proxup');
        if (up) up.scrollIntoView({ behavior: 'smooth', block: 'start' });
      };
      wireAcciones();
    }

    // ---------- ESTUDIO ----------
    const ST = { pieceId:null, source:'bullets', notes:[], scriptOverride:'',
                 camStream:null, camId:'', micId:'', mirror:true, speed:40, fontSize:26, dark:true,
                 sessionOpen:false, recording:false, mode:'camara',
                 screenStream:null, raf:null, recorder:null, chunks:[], blob:null, t0:0, timer:null, saveT:null,
                 tpTimer:null, recTimer:null };

    function stPiece() { return (S.plan.pieces || []).find((p) => p.id === Number(ST.pieceId)) || null; }
    function stScript() { return ST.scriptOverride || (stPiece() ? stPiece().script : '') || ''; }
    function stNoteFor(i) { const n = ST.notes.find((x) => x.i === i); return n ? n.t : ''; }

    function stQueueSave() {
      clearTimeout(ST.saveT);
      ST.saveT = setTimeout(() => {
        api('/api/mynote/' + ST.pieceId, {method:'PUT', headers:{'content-type':'application/json'},
          body: JSON.stringify({notes: ST.notes, script_override: ST.scriptOverride})}).catch(() => {});
      }, 700);
    }
    function stTpInner(readOnly) {
      const p = stPiece();
      if (!p) return '';
      if (ST.source === 'bullets') {
        return (p.bullets || []).map((b, i) => {
          const note = stNoteFor(i);
          return '<div class="tpline">' + esc(b) + '</div>' +
            (readOnly
              ? (note ? '<div class="tpnote">' + esc(note) + '</div>' : '')
              : '<div class="tpnote"><textarea data-note="' + i + '" rows="2" placeholder="Tu nota para desarrollar este punto…">' + esc(note) + '</textarea></div>');
        }).join('');
      }
      return stScript().split(/\\n+/).filter(Boolean).map((l) => '<div class="tpline">' + esc(l) + '</div>').join('');
    }
    function stApplyTpVars(el) {
      el.style.setProperty('--tpfs', ST.fontSize + 'px');
      el.style.setProperty('--tpbg', ST.dark ? 'var(--elevado)' : 'var(--crema)');
      el.style.setProperty('--tpfg', ST.dark ? 'var(--crema)' : 'var(--tinta)');
    }
    function stRenderTp() {
      const box = $('#tpbox');
      if (!box) return;
      stApplyTpVars(box);
      const sc = $('#tpscroll');
      const inner = $('#tpinner');
      if (inner) inner.innerHTML = stTpInner(false);
      if (sc) sc.scrollTop = 0;
    }
    function stRenderPiece() {
      const p = stPiece();
      // Si la pieza no trae bullets pero sí guion, el teleprompter abre en modo guion: si no, la caja
      // salía vacía y «Previsualizar» no tenía nada que mover.
      if (p && ST.source === 'bullets' && !(p.bullets || []).length && p.script) ST.source = 'guion';
      document.querySelectorAll('#stsrc button').forEach((b) => b.classList.toggle('on', b.dataset.src === ST.source));
      $('#tpcontent').innerHTML = p
        ? '<div class="lblmid" style="margin:14px 0 0;">Teleprompter</div>' +
          '<div class="tpbox" id="tpbox"><div class="tpscroll" id="tpscroll"><div class="tpinner" id="tpinner">' + stTpInner(false) + '</div></div></div>' +
          '<div class="tpctrl">' +
          '<button class="btnp sec" id="tpplay" style="padding:9px 14px;">Previsualizar</button>' +
          '<span>Velocidad</span><input type="range" id="stspeed" min="10" max="160" step="5" value="' + ST.speed + '"><span id="stspeedv">' + ST.speed + ' px/s</span></div>' +
          '<div class="tpctrl"><span>Tamaño</span><input type="range" id="stfont" min="18" max="44" step="2" value="' + ST.fontSize + '"><span id="stfontv">' + ST.fontSize + ' px</span>' +
          '<button class="btnp sec" id="stcolors" style="padding:8px 12px;font-size:11px;">Fondo ' + (ST.dark ? 'claro' : 'oscuro') + '</button>' +
          '<span class="pmax">Rueda del ratón para desplazar</span></div>'
        : '<p class="pmax" style="margin-top:14px;">Elige una pieza arriba: aquí verás sus bullets y tu guión para leer mientras grabas.</p>';
      if (p) {
        stRenderTp();
        document.querySelectorAll('[data-note]').forEach((t) => t.addEventListener('input', () => {
          const i = Number(t.dataset.note);
          const n = ST.notes.find((x) => x.i === i);
          if (n) n.t = t.value; else ST.notes.push({ i, t: t.value });
          stQueueSave();
        }));
        clearInterval(ST.tpTimer);
        // Timer propio (no requestAnimationFrame): con rAF, si la pestaña no está componiendo
        // (navegador in-app, ventana tapada) no llega ni un frame y el botón parece muerto.
        // Y pos es un acumulador float: scrollTop se redondea a píxel entero en iOS/Safari, así que
        // «scrollTop += 40px/s * 1/60s» (=0,66px) se quedaba clavado en 0.
        let playing = false, last = 0, pos = 0;
        ST.tpTimer = setInterval(() => {
          const sc = $('#tpscroll');
          if (!sc || !document.contains(sc)) { clearInterval(ST.tpTimer); return; } // vista re-renderizada: parar
          const now = performance.now();
          if (playing) {
            const dt = Math.min(0.15, (now - last) / 1000); last = now;
            const max = Math.max(0, sc.scrollHeight - sc.clientHeight);
            pos = Math.min(max, pos + ST.speed * dt);
            sc.scrollTop = pos;
            if (pos >= max - 1) { playing = false; $('#tpplay').textContent = 'Previsualizar'; }
          } else { last = now; pos = sc.scrollTop; }
        }, 33);
        $('#tpplay').onclick = () => {
          const sc = $('#tpscroll');
          if (!sc) return;
          if (sc.scrollHeight - sc.clientHeight < 4) { toast('El texto cabe entero: no hay nada que desplazar'); return; }
          playing = !playing;
          if (playing) { pos = 0; sc.scrollTop = 0; last = performance.now(); $('#tpplay').textContent = 'Pausa'; }
          else $('#tpplay').textContent = 'Previsualizar';
        };
        $('#stspeed').oninput = (e) => { ST.speed = Number(e.target.value); $('#stspeedv').textContent = ST.speed + ' px/s'; };
        $('#stfont').oninput = (e) => { ST.fontSize = Number(e.target.value); $('#stfontv').textContent = ST.fontSize + ' px'; stRenderTp(); };
        $('#stcolors').onclick = () => { ST.dark = !ST.dark; stRenderPiece(); };
      }
    }
    function stRenderScript() {
      const p = stPiece();
      $('#sguion').innerHTML = p ? (
        '<div class="srcswitch"><button id="srcbul" class="' + (ST.source === 'bullets' ? 'on' : '') + '">Bullets</button>' +
        '<button id="srcscr" class="' + (ST.source === 'guion' ? 'on' : '') + '">Guión palabra por palabra</button></div>' +
        (ST.source === 'guion'
          ? '<div class="guionedit" style="margin-top:14px;">' +
            '<textarea id="scedit" placeholder="Escribe o pega aquí tu guión: se ve al instante en el teleprompter">' + esc(ST.scriptOverride || (p.script || '')) + '</textarea>' +
            '<div style="display:flex;gap:10px;margin-top:10px;align-items:center;flex-wrap:wrap;">' +
            '<span class="pmax">Editable: lo que escribas aparece al instante en el teleprompter. El original del plan no se toca.</span>' +
            (ST.scriptOverride ? '<button class="btnp sec" id="screstore" style="padding:8px 12px;font-size:11px;">Restaurar original</button>' : '') +
            '</div></div>'
          : '<p class="pmax" style="margin-top:12px;">En el teleprompter, cada bullet lleva tu nota debajo para desarrollarlo a tu manera.</p>')
      ) : '';
      const sb = $('#srcbul'); if (sb) sb.onclick = () => { ST.source = 'bullets'; stRenderPiece(); stRenderScript(); };
      const ss = $('#srcscr'); if (ss) ss.onclick = () => { ST.source = 'guion'; stRenderPiece(); stRenderScript(); };
      const rs = $('#screstore'); if (rs) rs.onclick = () => { ST.scriptOverride = ''; stQueueSave(); stRenderScript(); stSyncTp(); };
      const ed = $('#scedit');
      if (ed) ed.addEventListener('input', () => {
        ST.scriptOverride = ed.value;
        stQueueSave();
        stSyncTp();
      });
    }
    function stSyncTp() {
      // re-render del teleprompter conservando la posición de lectura
      const inner = $('#tpinner');
      if (!inner) return;
      const sc = $('#tpscroll');
      const top = sc ? sc.scrollTop : 0;
      inner.innerHTML = stTpInner(false);
      if (sc) sc.scrollTop = top;
    }
    function stRenderTomas() {
      const box = $('#sttomas');
      if (!box) return;
      const p = stPiece();
      const ap = p ? (S.assets || []).find((x) => x.id === p.id) : null;
      const tomas = (ap && ap.takes) || [];
      box.innerHTML = tomas.length
        ? tomas.map((t, i) => '<div class="take" style="border-top:1px dashed var(--linea);padding-top:8px;margin-top:8px;">' +
            '<video controls preload="metadata" src="/api/take/' + t.id + '"></video>' +
            '<div class="meta">Toma ' + (i + 1) + ' · ' + esc(t.filename) + ' · ' + (Math.round((t.size || 0) / 104857.6) / 10) + ' MB</div>' +
            '<div class="vacc"><button class="go danger" data-delt="' + t.id + '">Eliminar</button></div></div>').join('')
        : '<p class="pmax" style="margin-top:8px;">Sin tomas todavía. Graba o suelta una y aparecerá aquí.</p>';
      document.querySelectorAll('#sttomas video').forEach((v) => {
        if (!v.dataset.errbound) {
          v.dataset.errbound = '1';
          v.addEventListener('error', () => {
            v.replaceWith(Object.assign(document.createElement('div'), { className: 'meta', textContent: 'Esta toma no se reproduce en el navegador: usa Descargar en MIS VÍDEOS' }));
          });
        }
      });
      document.querySelectorAll('[data-delt]').forEach((b) => b.onclick = async () => {
        if (b.dataset.armed !== '1') {
          b.dataset.armed = '1'; b.textContent = '¿Seguro?';
          setTimeout(() => { b.dataset.armed = ''; b.textContent = 'Eliminar'; }, 3000);
          return;
        }
        try { await api('/api/take/' + b.dataset.delt, { method: 'DELETE' }); toast('Toma eliminada'); recargar(); }
        catch (e) { toast(e.message); }
      });
    }
    async function stLoadPiece() {
      ST.notes = []; ST.scriptOverride = '';
      try {
        const n = await api('/api/mynote/' + ST.pieceId);
        ST.notes = n.notes || []; ST.scriptOverride = n.script_override || '';
      } catch (_) {}
      stRenderPiece(); stRenderScript(); stRenderTomas();
    }
    let stCamToken = 0;
    async function stCam(on, deviceId) {
      const myToken = ++stCamToken;
      try {
        if (ST.camStream) { ST.camStream.getTracks().forEach((t) => t.stop()); ST.camStream = null; }
        if (!on) { const v = $('#stcam'); if (v) v.srcObject = null; return true; }
        const stream = await navigator.mediaDevices.getUserMedia({
          video: deviceId ? { deviceId: { exact: deviceId } } : true,
          audio: ST.micId ? { deviceId: { exact: ST.micId } } : true,
        });
        if (myToken !== stCamToken) { stream.getTracks().forEach((t) => t.stop()); return false; } // saliste mientras abría
        ST.camStream = stream;
        const v = $('#stcam'); if (v) v.srcObject = stream;
        return true;
      } catch (e) {
        const el = $('#stcamerr');
        if (el && myToken === stCamToken) el.textContent = 'No se pudo abrir la cámara/micrófono: revisa los permisos del navegador para este sitio.';
        return false;
      }
    }
    async function stEnumerate() {
      try {
        const devs = await navigator.mediaDevices.enumerateDevices();
        const cams = devs.filter((d) => d.kind === 'videoinput');
        const mics = devs.filter((d) => d.kind === 'audioinput');
        const cs = $('#stcamid'), ms = $('#stmicid');
        if (cs) cs.innerHTML = cams.map((d) => '<option value="' + d.deviceId + '"' + (d.deviceId === ST.camId ? ' selected' : '') + '>' + esc(d.label || 'Cámara') + '</option>').join('');
        if (ms) ms.innerHTML = mics.map((d) => '<option value="' + d.deviceId + '"' + (d.deviceId === ST.micId ? ' selected' : '') + '>' + esc(d.label || 'Micrófono') + '</option>').join('');
      } catch (_) {}
    }
    function stStopCam() {
      if (ST.camStream) { ST.camStream.getTracks().forEach((t) => t.stop()); ST.camStream = null; }
      const v = $('#stcam'); if (v) v.srcObject = null;
    }
    // ---- sesión de grabación (abrir ≠ grabar) ----
    function stRecTpFill() {
      $('#rectp').innerHTML = stTpInner(true);
      const sc = $('#recov .tpscroll');
      if (sc) sc.scrollTop = 0;
    }
    function stRecScrollStart() {
      ST.playing = true;
      const sc = $('#recov .tpscroll'); if (sc) sc.scrollTop = 0;
      let last = performance.now(), pos = 0; // float + timer: mismo motivo que en stRenderPiece
      clearInterval(ST.recTimer);
      ST.recTimer = setInterval(() => {
        if (!ST.sessionOpen) { clearInterval(ST.recTimer); return; }
        if (ST.playing) {
          const now = performance.now();
          const dt = Math.min(0.15, (now - last) / 1000); last = now;
          const sc2 = $('#recov .tpscroll');
          if (sc2) {
            const max = Math.max(0, sc2.scrollHeight - sc2.clientHeight);
            pos = Math.min(max, pos + ST.speed * dt);
            sc2.scrollTop = pos;
            if (pos >= max - 2) { ST.playing = false; $('#rcplay').textContent = 'Scroll'; }
          }
        } else last = performance.now();
      }, 33);
    }
    function stRecScrollStop() { ST.playing = false; clearInterval(ST.recTimer); }
    function stFmtT(s) { return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); }
    function stOpenSession(stream, mode) {
      ST.mode = mode; ST.sessionOpen = true; ST.recording = false;
      $('#recov').classList.add('on');
      // fondo semi-transparente: se ve la cara detrás del texto
      $('#recov').style.setProperty('--tpbg', 'var(--velo-piel)');
      $('#recov').style.setProperty('--tpfg', 'var(--crema)');
      const fs = Math.max(30, Math.round(ST.fontSize * 1.15));
      $('#recov').style.setProperty('--tpfs', fs + 'px');
      ST.fontSizeOverlay = fs;
      if (mode === 'camara') {
        $('#recvideo').srcObject = stream;
        $('#recvideo').className = 'cam' + (ST.mirror ? ' espejo' : '');
        $('#recvideo').style.display = '';
        $('#scrvideo').style.display = 'none';
        $('#recpip').style.display = 'none';
      } else {
        $('#scrvideo').srcObject = stream;
        $('#scrvideo').style.display = '';
        $('#recpip').srcObject = ST.camStream;
        $('#recpip').style.display = ST.camStream ? '' : 'none';
        $('#recvideo').style.display = 'none';
      }
      stRecTpFill();
      $('#rcadown').onclick = () => {
        ST.fontSizeOverlay = Math.max(22, ST.fontSizeOverlay - 4);
        $('#recov').style.setProperty('--tpfs', ST.fontSizeOverlay + 'px');
        $('#rcav').textContent = ST.fontSizeOverlay;
      };
      $('#rcaup').onclick = () => {
        ST.fontSizeOverlay = Math.min(64, ST.fontSizeOverlay + 4);
        $('#recov').style.setProperty('--tpfs', ST.fontSizeOverlay + 'px');
        $('#rcav').textContent = ST.fontSizeOverlay;
      };
      // overlay transparente (se ve la cara) ↔ caja oscura (solo texto)
      ST.overlayDark = false;
      $('#rcdark').onclick = () => {
        ST.overlayDark = !ST.overlayDark;
        const tp = $('#recov .tplayer');
        tp.style.background = ST.overlayDark ? 'var(--velo-solido)' : 'var(--velo-tenue)';
        tp.style.backdropFilter = 'none';
      };
      $('#rcrec').style.display = '';
      $('#rcstop').style.display = 'none';
      $('#recdot').style.display = 'none';
      $('#rectime').textContent = '00:00';
      $('#rcplay').textContent = 'Scroll';
    }
    function stPickMime() {
      return ['video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find((m) => window.MediaRecorder && MediaRecorder.isTypeSupported(m)) || '';
    }
    async function stStartRec() {
      if (ST.recording) return;
      const cu = $('#cuenta');
      cu.style.display = 'flex';
      for (const n of ['3', '2', '1']) { cu.textContent = n; await new Promise((r) => setTimeout(r, 800)); }
      cu.style.display = 'none';
      if (!ST.sessionOpen) return;
      let input;
      if (ST.mode === 'pantalla') {
        // composite: pantalla + cámara PiP en canvas: el mini controlador (DOM) no entra en la grabación
        const scr = $('#scrvideo');
        const W = scr.videoWidth || 1280, H = scr.videoHeight || 720;
        const cv = document.createElement('canvas');
        cv.width = W; cv.height = H;
        const ctx = cv.getContext('2d');
        const pw = Math.round(W * 0.24), ph = Math.round(pw * (($('#recpip').videoHeight || 9) / ($('#recpip').videoWidth || 16)));
        const draw = () => {
          ctx.drawImage(scr, 0, 0, W, H);
          if ($('#recpip').style.display !== 'none' && $('#recpip').videoWidth) {
            const x = W - pw - Math.round(W * 0.02), y = H - ph - Math.round(H * 0.03), r = 18;
            ctx.save();
            ctx.beginPath();
            ctx.moveTo(x + r, y);
            ctx.arcTo(x + pw, y, x + pw, y + ph, r); ctx.arcTo(x + pw, y + ph, x, y + ph, r);
            ctx.arcTo(x, y + ph, x, y, r); ctx.arcTo(x, y, x + pw, y, r);
            ctx.closePath(); ctx.clip();
            ctx.drawImage($('#recpip'), x, y, pw, ph);
            ctx.restore();
            ctx.strokeStyle = 'rgba(250,248,243,.5)'; ctx.lineWidth = 3;
            ctx.strokeRect(x, y, pw, ph);
          }
        };
        draw();
        ST.rafDraw = setInterval(draw, 1000 / 30);
        const vtrack = cv.captureStream(30).getVideoTracks()[0];
        const atracks = ST.camStream ? ST.camStream.getAudioTracks() : [];
        input = new MediaStream([...(vtrack ? [vtrack] : []), ...atracks]);
      } else {
        input = ST.camStream;
      }
      ST.chunks = [];
      const mime = stPickMime();
      ST.recorder = new MediaRecorder(input, mime ? { mimeType: mime } : undefined);
      ST.recorder.ondataavailable = (e) => { if (e.data.size) ST.chunks.push(e.data); };
      ST.recorder.onstop = () => {
        ST.blob = new Blob(ST.chunks, { type: ST.recorder.mimeType || 'video/webm' });
        clearInterval(ST.timer);
        if (ST.rafDraw) { clearInterval(ST.rafDraw); ST.rafDraw = null; }
        $('#recov').classList.remove('on');
        ST.sessionOpen = false; ST.recording = false;
        stRecScrollStop();
        $('#resvideo').src = URL.createObjectURL(ST.blob);
        $('#resultov').classList.add('on');
      };
      ST.recorder.start(1000);
      ST.recording = true;
      ST.t0 = Math.floor(Date.now() / 1000);
      $('#rcrec').style.display = 'none';
      $('#rcstop').style.display = '';
      $('#recdot').style.display = '';
      ST.timer = setInterval(() => { $('#rectime').textContent = stFmtT(Math.floor(Date.now() / 1000) - ST.t0); }, 500);
      stRecScrollStart();
    }
    function stStopRec() { if (ST.recorder && ST.recorder.state !== 'inactive') ST.recorder.stop(); }
    function stCloseResult() {
      const v = $('#resvideo');
      if (v) { v.pause(); if (v.src) { URL.revokeObjectURL(v.src); v.removeAttribute('src'); v.load(); } }
      $('#resultov').classList.remove('on');
      ST.blob = null;
    }
    function stRecCleanup() {
      stRecScrollStop();
      clearInterval(ST.timer);
      if (ST.rafDraw) { clearInterval(ST.rafDraw); ST.rafDraw = null; }
      if (ST.recorder && ST.recorder.state !== 'inactive') { ST.recorder.onstop = null; ST.recorder.stop(); }
      if (ST.screenStream) { ST.screenStream.getTracks().forEach((t) => t.stop()); ST.screenStream = null; }
      const rv = $('#resvideo'); if (rv) { rv.pause(); if (rv.src) { URL.revokeObjectURL(rv.src); rv.removeAttribute('src'); rv.load(); } }
      $('#resultov').classList.remove('on');
      ST.sessionOpen = false; ST.recording = false; ST.blob = null;
      $('#recov').classList.remove('on');
      $('#resultov').classList.remove('on');
      $('#recdot').style.display = 'none';
      $('#rectime').textContent = '00:00';
      $('#cuenta').style.display = 'none';
      $('#rcrec').style.display = '';
      $('#rcstop').style.display = 'none';
    }
    function renderStudio() {
      if (!S.plan.today) { $('#view').innerHTML = '<div class="vacio">Cargando…</div>'; return; }
      const planList = (S.plan.pieces || []).slice().sort((a, b) => a.day.localeCompare(b.day));
      if (!ST.pieceId) {
        const def = S.today ? S.today.id : (S.next ? S.next.id : (planList[0] ? planList[0].id : ''));
        ST.pieceId = def ? Number(def) : null;
      }
      let html = '<h1 class="saludo">Tu <b>estudio</b></h1>' +
        '<p class="introf" style="margin-top:10px;">Elige la pieza, prepara tus notas, y graba con el teleprompter. La grabación se guarda como toma de esa pieza.</p>' +
        '<div class="studio-grid">' +
        '<div class="scard"><div class="k">Pieza a grabar</div>' +
        (planList.length
          ? '<select id="stpiece">' + planList.map((p) => '<option value="' + p.id + '"' + (p.id === ST.pieceId ? ' selected' : '') + '>' + esc(fmtFecha(p.day)) + ': ' + esc(p.title) + ' · ' + ((STATUS[p.status] || esc(p.status)).toLowerCase()) + '</option>').join('') + '</select>' +
            '<div class="srcswitch" id="stsrc">' +
            '<button data-src="bullets" class="' + (ST.source === 'bullets' ? 'on' : '') + '">Bullets</button>' +
            '<button data-src="guion" class="' + (ST.source === 'guion' ? 'on' : '') + '">Guión</button></div>' +
            '<div id="tpcontent"></div>'
          : '<p class="pmax" style="margin-top:8px;">Cuando tengas un plan cargado, aquí aparece tu teleprompter.</p>') +
        '</div>' +
        '<div>' +
        '<div class="scard"><div class="k">Cámara y sonido</div>' +
        '<video id="stcam" autoplay playsinline muted class="' + (ST.mirror ? 'espejo' : '') + '"></video>' +
        '<p id="stcamerr" style="color:var(--rojo);font-size:13px;margin-top:8px;"></p>' +
        '<div class="filadev"><div><div class="k">Cámara</div><select id="stcamid"></select></div>' +
        '<div><div class="k">Micrófono</div><select id="stmicid"></select></div></div>' +
        '<label class="tgl"><input type="checkbox" id="stmirror" ' + (ST.mirror ? 'checked' : '') + '> Espejo (como te ves en el móvil)</label>' +
        '<div style="display:flex;gap:10px;margin-top:16px;flex-wrap:wrap;">' +
        '<button class="btnp" id="stopen">Abrir estudio de grabación</button>' +
        '<button class="btnp sec" id="stscreen">Grabar pantalla</button></div>' +
        '<p class="pmax" style="margin-top:10px;">Al abrir el estudio no se graba nada: posiciona el texto y pulsa GRABAR cuando estés listo.</p></div>' +
        '<div class="scard" style="margin-top:16px;"><div class="k">Guión palabra por palabra</div><div id="sguion"></div></div>' +
        '<div class="scard" style="margin-top:16px;"><div class="k">Tomas de esta pieza</div><div id="sttomas" style="margin-top:10px;"></div></div>' +
        '</div></div>';
      $('#view').innerHTML = html;
      const sp = $('#stpiece');
      if (sp) sp.onchange = () => { ST.pieceId = Number(sp.value); stLoadPiece(); };
      document.querySelectorAll('#stsrc button').forEach((b) => b.onclick = () => {
        ST.source = b.dataset.src;
        document.querySelectorAll('#stsrc button').forEach((x) => x.classList.toggle('on', x.dataset.src === ST.source));
        stRenderPiece(); stRenderScript();
      });
      // El guion y el teleprompter se pintan YA: no dependen de la cámara. Antes se cargaban en el
      // .then() de stCam y, si el permiso de cámara se quedaba esperando (móvil o navegador in-app),
      // la columna del texto quedaba vacía y el botón «Previsualizar» no llegaba a existir.
      stLoadPiece();
      stCam(true).then(() => stEnumerate()).catch(() => {});
      $('#stcamid').onchange = async (e) => { ST.camId = e.target.value; await stCam(true, ST.camId); await stEnumerate(); };
      $('#stmicid').onchange = (e) => { ST.micId = e.target.value; stCam(true, ST.camId); };
      $('#stmirror').onchange = (e) => { ST.mirror = e.target.checked; $('#stcam').classList.toggle('espejo', ST.mirror); };
      $('#stopen').onclick = async () => {
        if (!ST.camStream) { toast('Abre la cámara primero'); return; }
        stOpenSession(ST.camStream, 'camara');
      };
      $('#stscreen').onclick = async () => {
        try {
          const scr = await navigator.mediaDevices.getDisplayMedia({ video: true });
          ST.screenStream = scr;
          stOpenSession(scr, 'pantalla');
          scr.getVideoTracks()[0].addEventListener('ended', () => { if (ST.sessionOpen && !ST.recording) stRecCleanup(); });
        } catch (e) { toast('No se compartió la pantalla'); }
      };
      // controles del overlay
      $('#rcrec').onclick = () => stStartRec();
      $('#rcplay').onclick = () => {
        if (ST.playing) { stRecScrollStop(); $('#rcplay').textContent = 'Scroll'; }
        else { stRecScrollStart(); $('#rcplay').textContent = 'Pausa'; }
      };
      $('#rcslower').onclick = () => { ST.speed = Math.max(10, ST.speed - 10); $('#rcspeed').textContent = ST.speed + ' px/s'; };
      $('#rcfaster').onclick = () => { ST.speed = Math.min(200, ST.speed + 10); $('#rcspeed').textContent = ST.speed + ' px/s'; };
      $('#rcstop').onclick = () => stStopRec();
      $('#rcend').onclick = () => {
        if (ST.recording) { stStopRec(); return; } // el resultado decide
        stRecCleanup(); abrirTab('videos');
      };
      $('#rcexit').onclick = () => stRecCleanup();
      $('#resdesc').onclick = () => { stCloseResult(); };
      const guardarToma = async (acabar) => {
        if (!ST.blob) return;
        const ext = (ST.blob.type || '').indexOf('mp4') >= 0 ? 'mp4' : 'webm';
        const file = new File([ST.blob], 'estudio-' + new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '') + '.' + ext, { type: ST.blob.type });
        try {
          await uploadOne(file, ST.pieceId);
          toast('Toma guardada en la pieza');
          stCloseResult();
          if (acabar) { await recargar(); stRecCleanup(); abrirTab('videos'); return; }
          await recargar(); // te quedas en ESTUDIO: la toma aparece debajo
        } catch (e) { toast(typeof e === 'string' ? e : 'No se pudo guardar'); }
      };
      $('#resguardar').onclick = () => guardarToma(false);
      $('#resguardarfin').onclick = () => guardarToma(true);
    }
    function stCleanup() {
      if (ST.sessionOpen || ST.recording) return; // grabando: la cámara es necesaria
      stStopCam();
      clearInterval(ST.tpTimer); clearInterval(ST.recTimer);
      clearTimeout(ST.saveT);
    }


    // ---------- shell ----------
    function render() {
      stCleanup(); // la cámara SOLO vive mientras estás en ESTUDIO
      if (S.tab === 'hoy') renderHoy();
      else if (S.tab === 'estudio') renderStudio();
      else if (S.tab === 'videos') renderGaleria();
      else if (S.tab === 'calendario') renderCal();
      else if (S.tab === 'audiencia') renderAudiencia();
      else if (S.tab === 'funcionalidades') renderFuncionalidades();
      else renderAnalisis();
    }
    function setTab(t) {
      document.querySelectorAll('[data-tab]').forEach((x) => x.classList.toggle('on', x.dataset.tab === t));
      S.tab = t; render();
    }
    function abrirTab(t) { location.hash = t === 'hoy' ? '' : t; setTab(t); }
    document.querySelectorAll('[data-tab]').forEach((b) => b.onclick = () => abrirTab(b.dataset.tab));
    $('#tierchip').onclick = () => abrirTab('funcionalidades');
    $('#salir').onclick = $('#salirm').onclick = async (e) => { e.preventDefault(); await api('/api/logout', {method:'POST'}); location.href = '/login'; };
    $('#overlay').onclick = (e) => { if (e.target === $('#overlay')) $('#overlay').classList.remove('on'); };
    $('#sosbtn').onclick = () => abrirSOS();
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { $('#sosov').classList.remove('on'); $('#overlay').classList.remove('on'); $('#dragov').classList.remove('on'); const rv = $('#resvideo'); if (rv && rv.src) { rv.pause(); URL.revokeObjectURL(rv.src); rv.removeAttribute('src'); rv.load(); } $('#resultov').classList.remove('on'); ST.blob = null; } });

    // ---------- drag&drop global estilo WeTransfer ----------
    let dragDepth = 0;
    const defaultPieceId = () => S.today ? S.today.id : (S.next ? S.next.id : ((S.plan.pieces || [])[0] || {}).id);
    function getUploadPiece() {
      if (S.upPiece && (S.plan.pieces || []).some((p) => String(p.id) === String(S.upPiece))) return S.upPiece;
      return defaultPieceId();
    }
    function setUploadPiece(id) { S.upPiece = id ? Number(id) : null; }
    function fillOvsel() {
      const sel = $('#ovsel');
      const list = (S.plan.pieces || []).slice().sort((a, b) => a.day.localeCompare(b.day));
      const def = getUploadPiece();
      sel.innerHTML = list.map((p) => '<option value="' + p.id + '"' + (String(p.id) === String(def) ? ' selected' : '') + '>' + esc(fmtFecha(p.day)) + ': ' + esc(p.title) + '</option>').join('');
    }
    $('#ovsel').onchange = () => setUploadPiece($('#ovsel').value);
    window.addEventListener('dragenter', (e) => {
      if (![...e.dataTransfer.types].includes('Files')) return;
      e.preventDefault(); dragDepth++;
      if (!$('#dragov .progreso').style.display || $('#dragov .progreso').style.display === 'none') { fillOvsel(); $('#dragov').classList.add('on'); }
    });
    window.addEventListener('dragleave', (e) => {
      e.preventDefault(); dragDepth = Math.max(0, dragDepth - 1);
      if (dragDepth === 0) $('#dragov').classList.remove('on');
    });
    window.addEventListener('dragover', (e) => e.preventDefault());
    window.addEventListener('drop', (e) => {
      e.preventDefault(); dragDepth = 0;
      const files = e.dataTransfer ? e.dataTransfer.files : null;
      if (files && files.length) subirLote(files, getUploadPiece(), $('#dragov .progreso i')).then(() => { $('#dragov').classList.remove('on'); S.upPiece = null; });
      else $('#dragov').classList.remove('on');
    });
    window.addEventListener('hashchange', () => {
      const h = (location.hash || '').replace('#', '');
      // deep link del calendario (tour 06-11, Miguel): #estudio/<id> abre la pieza en el teleprompter
      const mEst = h.match(/^estudio\\/(\\d+)$/);
      if (mEst) {
        const pid = Number(mEst[1]);
        if ((S.plan.pieces || []).some((p) => p.id === pid)) ST.pieceId = pid;
        if (S.tab !== 'estudio') setTab('estudio'); else render();
        return;
      }
      if (['hoy','estudio','videos','calendario','analisis','audiencia','funcionalidades'].includes(h) && h !== S.tab) setTab(h);
    });
    document.addEventListener('visibilitychange', () => {
      if (S.tab !== 'estudio' || ST.sessionOpen || ST.recording) return;
      if (document.hidden) stStopCam();
      else stCam(true, ST.camId).then(() => stEnumerate());
    });

    async function cargar() {
      try {
        S.me = await api('/api/me');
        $('#contacto').href = S.me.contact;
        const t = new Date().toLocaleDateString('es-ES', { timeZone: 'Europe/Madrid' });
        S.mes = [Number(t.split('/')[2]), Number(t.split('/')[1])];
        await recargar();
        const inicial = (location.hash || '').replace('#', '');
        const mEst0 = inicial.match(/^estudio\\/(\\d+)$/);
        if (mEst0) {
          const pid = Number(mEst0[1]);
          if ((S.plan.pieces || []).some((p) => p.id === pid)) ST.pieceId = pid;
          if (S.tab !== 'estudio') setTab('estudio');
        } else if (['hoy','estudio','videos','calendario','analisis','audiencia','funcionalidades'].includes(inicial) && inicial !== S.tab) setTab(inicial);
      } catch (e) {
        if (e.message === 'auth') return;
        console.error('cargar error:', e.message, e.stack ? e.stack.slice(0, 300) : '');
        $('#view').innerHTML = '<div class="vacio">No se pudo cargar (' + esc(e.message) + ').<br><br><button class="go" style="border:1.5px solid var(--tinta);background:transparent;color:var(--tinta);" onclick="location.reload()">Reintentar</button></div>';
      }
    }
    cargar();
    async function recargar() {
      const [t, p, a, g, c, v, cc, y, tt] = await Promise.all([api('/api/today'), api('/api/plan'), api('/api/analysis'), api('/api/assets'), api('/api/myconnection').catch(() => ({ conectada: false })), api('/api/feature-votes').catch(() => ({})), api('/api/cal-connections').catch(() => ({ conexiones: {} })), api('/api/myyt').catch(() => ({ conectada: false })), api('/api/mytiktok').catch(() => ({ disponible: false, conectada: false }))]);
      S.today = t.piece; S.next = t.next; S.plan = p; S.analysis = a.pieces; S.assets = g.pieces; S.conn = c; S.votos = v.votos || {}; S.calconn = cc.conexiones || {}; S.ytconn = y || { conectada: false }; S.ttconn = tt || { disponible: false, conectada: false };
      render();
    }
  })();
  </script></body></html>`;
}

// ---------- LANDING PÚBLICA (GET /) ----------
const LP_CSS = sellar(`
  .lp{max-width:1060px;margin:0 auto;padding:0 28px;}
  /* ---- nav: una línea, 80px de alto máximo ---- */
  header.lpnav{padding:16px 0;}
  header.lpnav .lp{display:flex;align-items:center;gap:14px;}
  header.lpnav .brand{display:flex;align-items:center;gap:10px;color:var(--tinta);}
  header.lpnav .brand span{font-family:var(--fuente-ui);font-size:11.5px;font-weight:600;}
  header.lpnav .sp{flex:1;}
  header.lpnav a{font-family:var(--fuente-ui);font-size:11px;font-weight:600;text-decoration:none;color:var(--gris-texto);}
  header.lpnav a:hover{color:var(--tinta);}
  header.lpnav a.cta{color:var(--crema);background:var(--tinta);padding:11px 16px;border-radius:10px;}
  header.lpnav a.cta:hover{background:var(--carbon);color:var(--crema);}

  /* ---- hero: split asimétrico con captura real del portal (no hay columna muerta) ---- */
  .hero{padding:40px 0 62px;}
  .herogrid{display:grid;grid-template-columns:minmax(0,1.12fr) minmax(0,.88fr);gap:54px;align-items:center;}
  .hero h1{font-size:clamp(33px,3.55vw,46px);font-weight:400;line-height:1.03;font-family:var(--fuente-cond);text-transform:uppercase;max-width:620px;}
  .hero .sub{margin-top:20px;font-size:19px;line-height:1.55;color:var(--gris-texto);max-width:500px;}
  .hero .ctas{margin-top:28px;display:flex;gap:12px;flex-wrap:wrap;}
  .hero .ctas a{text-decoration:none;border-radius:10px;padding:14px 20px;font-family:var(--fuente-ui);font-size:12px;font-weight:600;transition:background .12s ease,transform .12s ease;}
  .hero .ctas a:active{transform:translateY(1px);}
  .hero .ctas a.p{background:var(--tinta);color:var(--crema);}
  .hero .ctas a.p:hover{background:var(--carbon);}
  .hero .ctas a.s{background:transparent;color:var(--tinta);border:1.5px solid var(--tinta);}
  .hero .ctas a.s:hover{background:var(--papel);}
  .shotfig{margin:0;}
  .shotfig img{display:block;width:100%;max-width:322px;height:auto;margin-left:auto;border:1px solid var(--linea);border-radius:14px;background:var(--papel);box-shadow:0 20px 48px var(--sombra-calida);}
  .shotfig figcaption{margin:12px 0 0 auto;max-width:322px;font-family:var(--fuente-ui);font-size:11.5px;line-height:1.5;color:var(--gris-texto);}

  /* ---- tarjeta del hero: el producto en DOM (nítida a cualquier escala), no una captura ---- */
  .herocard{max-width:384px;margin-left:auto;background:var(--papel);border:1px solid var(--linea);border-radius:14px;padding:26px 26px 24px;box-shadow:0 20px 48px var(--sombra-calida);}
  .hmeta{display:flex;align-items:center;gap:10px;font-family:var(--fuente-ui);font-size:11.5px;color:var(--gris-texto);}
  .hchip{background:var(--st-convertir);color:var(--crema);border-radius:5px;padding:4px 8px;font-family:var(--fuente-ui);font-size:10.5px;font-weight:600;}
  .hk{margin-top:18px;font-family:var(--fuente-ui);font-size:11px;font-weight:600;color:var(--gris-texto);}
  .htit{margin-top:6px;font-size:25px;font-weight:400;line-height:1.25;font-family:var(--display);}
  .hscript{margin-top:16px;background:var(--carbon);color:var(--crema);border-radius:10px;padding:18px 18px 6px;}
  .hpart{padding-bottom:14px;}
  .hkbd{display:block;font-family:var(--fuente-ui);font-size:11px;font-weight:600;color:var(--oro);margin-bottom:5px;}
  .hpart p{font-family:var(--fuente-tp);font-size:15.5px;line-height:1.55;}
  .hcta{display:flex;gap:10px;margin-top:18px;}
  .hbtn{flex:1;text-align:center;background:var(--tinta);color:var(--crema);border-radius:8px;padding:12px 10px;font-family:var(--fuente-ui);font-size:11px;font-weight:600;}
  .hbtn.sec{background:transparent;color:var(--tinta);border:1.5px solid var(--tinta);}

  /* ---- secciones claras ---- */
  .lpsec{padding:56px 0;border-top:1px solid var(--linea);}
  .lpsec h2{font-size:clamp(29px,3.3vw,40px);font-weight:400;line-height:1.05;font-family:var(--fuente-cond);text-transform:uppercase;max-width:1000px;text-wrap:balance;}

  /* dolores: lista editorial apilada, sin tarjetas ni numeritos */
  .dolores{margin-top:34px;display:grid;gap:24px;}
  .dolor{display:grid;grid-template-columns:minmax(0,.82fr) minmax(0,1.18fr);gap:36px;align-items:baseline;}
  .dolor .t{font-size:25px;font-weight:500;line-height:1.15;}
  .dolor .d{font-size:16.5px;line-height:1.6;color:var(--gris-texto);}

  /* ---- banda oscura: el proceso (rompe el ritmo crema de la página) ---- */
  .banda{background:var(--tinta);color:var(--crema);padding:62px 0;}
  .banda h2{color:var(--crema);font-size:clamp(29px,3.3vw,40px);font-weight:400;line-height:1.05;font-family:var(--fuente-cond);text-transform:uppercase;max-width:700px;}
  .banda .lead{margin-top:14px;font-size:18px;line-height:1.55;color:var(--crema-78);max-width:660px;}
  .fases{margin-top:40px;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:36px 44px;}
  .fase{border-top:1px solid var(--crema-30);padding-top:16px;display:flex;flex-direction:column;}
  .fase .t{font-family:var(--fuente-cond);text-transform:uppercase;font-size:21px;line-height:1.12;}
  .fase .d{margin:8px 0 16px;font-size:14.5px;line-height:1.55;color:var(--crema-72);}
  /* captura real de esa etapa: mismo tratamiento que la del hero */
  .fase .shot{margin-top:auto;}
  .fase .shot picture{position:relative;display:block;aspect-ratio:3/4;overflow:hidden;border-radius:10px;border:1px solid var(--crema-20);background:var(--crema);}
  /* absolute: con height:100% dentro de una caja con aspect-ratio el navegador rompía el ratio */
  .fase .shot img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:top center;}

  /* paneles sin captura (foto o diagrama): misma caja que las capturas */
  .mediabox{margin-top:auto;display:flex;flex-direction:column;gap:10px;}
  .panelbox{position:relative;display:flex;align-items:center;justify-content:center;aspect-ratio:16/9;padding:16px;border-radius:10px;border:1px solid var(--crema-20);background:var(--papel);overflow:hidden;}
  .cred{font-family:var(--fuente-ui);font-size:9.5px;color:var(--crema-45);text-align:right;}
  /* logos de las redes donde publicamos */
  .redes{display:flex;align-items:center;gap:12px;}
  .red{display:inline-flex;width:20px;height:20px;flex:0 0 auto;color:var(--tinta);}
  .red svg{display:block;width:20px;height:20px;}
  /* atribucion: cadena con la query real que genera el portal */
  .utm{display:flex;flex-direction:column;gap:12px;width:100%;align-items:center;}
  .utm-flow{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;}
  .utm-node{border:1px solid var(--linea);border-radius:8px;padding:7px 9px;text-align:center;min-width:0;background:var(--crema);}
  .utm-node b{display:block;font-family:var(--fuente-ui);font-size:10px;font-weight:600;color:var(--gris-texto);}
  .utm-node span{display:block;margin-top:2px;font-family:var(--fuente-ui);font-size:12.5px;font-weight:600;color:var(--tinta);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
  .utm-ar{color:var(--oro);font-size:15px;line-height:1;flex:0 0 auto;}
  .utm-code{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:10px;line-height:1.55;color:var(--gris-texto);word-break:break-word;text-align:center;max-width:100%;}
  /* optimizacion: el loop de la quincena */
  .loopwrap{margin-top:auto;display:flex;align-items:center;justify-content:center;padding:8px 0;}
  .loop{position:relative;width:min(300px,100%);aspect-ratio:1;flex:0 0 auto;}
  .loop .ring{position:absolute;inset:0;border:1px dashed var(--crema-30);border-radius:50%;}
  .loop-arrow{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);font-size:34px;line-height:1;color:var(--oro);}
  .loop .lbl{position:absolute;font-family:var(--fuente-ui);font-size:11px;font-weight:600;color:var(--crema-78);white-space:nowrap;}
  .loop .lbl.n{left:50%;top:-6px;transform:translateX(-50%);}
  .loop .lbl.s{left:50%;bottom:-6px;transform:translateX(-50%);}
  .loop .lbl.e{right:-14px;top:50%;transform:translateY(-50%);}
  .loop .lbl.w{left:-14px;top:50%;transform:translateY(-50%);}
  .loop .center{position:absolute;left:50%;top:50%;transform:translate(-50%,calc(-50% + 26px));font-family:var(--fuente-ui);font-size:10.5px;color:var(--crema-45);text-align:center;line-height:1.35;}
  /* el diferenciador (atribucion) y el cierre del loop */
  .fase.clave{border-top-color:var(--oro);}
  .fase .tag{display:inline-block;margin-bottom:8px;font-family:var(--fuente-ui);font-size:11px;font-weight:600;color:var(--oro);}
  .fase.ancho{grid-column:1/-1;display:grid;grid-template-columns:minmax(0,1fr) minmax(260px,.85fr);gap:56px;align-items:center;border-top-color:var(--oro);padding-top:26px;padding-bottom:8px;}
  .fase.ancho .mediabox{margin:0;}

  /* ---- oferta: seis bloques en dos columnas, sin rayas por fila ---- */
  .oferta-sub{margin-top:16px;font-size:18px;line-height:1.6;color:var(--gris-texto);max-width:720px;}
  .oferta-sub b{color:var(--tinta);font-weight:600;}
  .incluye{margin-top:32px;display:grid;grid-template-columns:1fr 1fr;gap:26px 52px;}
  .inc{font-size:15.5px;line-height:1.6;color:var(--gris-texto);}
  .inc b{display:block;margin-bottom:3px;font-size:15px;font-weight:600;color:var(--tinta);}
  .inc b::before{content:"";display:inline-block;width:6px;height:6px;margin-right:9px;vertical-align:2px;background:var(--oro);}
  .garantia{margin-top:34px;padding:20px 24px;border-left:3px solid var(--oro);border-radius:0 14px 14px 0;background:var(--papel);font-size:16.5px;line-height:1.6;color:var(--tinta);}
  .garantia b{font-weight:600;}

  /* ---- faq ---- */
  .faq{margin-top:26px;}
  .faq p{max-width:78ch;}
  .faq details{border-top:1px solid var(--linea);padding:17px 0;}
  .faq details:last-of-type{border-bottom:1px solid var(--linea);}
  .faq summary{cursor:pointer;list-style:none;display:flex;gap:16px;justify-content:space-between;align-items:baseline;font-size:18px;font-weight:500;}
  .faq summary::-webkit-details-marker{display:none;}
  .faq summary::after{content:"+";font-family:var(--fuente-ui);font-size:17px;line-height:1;color:var(--gris-texto);}
  .faq details[open] summary::after{content:"-";}
  .faq p{margin-top:11px;font-size:15.5px;line-height:1.6;color:var(--gris-texto);}

  /* ---- solicitud: copy a la izquierda, formulario a la derecha ---- */
  .peticion{display:grid;grid-template-columns:minmax(0,.86fr) minmax(0,1.14fr);gap:56px;align-items:start;}
  .peticion .formgrid{margin-top:0;max-width:none;}
  .peticion-nota{margin-top:18px;font-family:var(--fuente-ui);font-size:12px;line-height:1.65;color:var(--gris-texto);}

  /* ---- footer ---- */
  footer.lpfoot{padding:34px 0 54px;border-top:1px solid var(--linea);}
  footer.lpfoot .lp{display:flex;gap:18px;flex-wrap:wrap;align-items:center;font-family:var(--fuente-ui);font-size:11px;color:var(--gris-texto);}
  footer.lpfoot .fsp{flex:1;}
  footer.lpfoot a{color:var(--gris-texto);}
  footer.lpfoot a:hover{color:var(--tinta);}

  @media (min-width:900px){
    .fase .shot picture{aspect-ratio:16/9;}
  }
  @media (max-width:900px){
    .herogrid{grid-template-columns:minmax(0,1fr);gap:32px;}
    .herocard{margin-left:0;max-width:420px;}
    .fases{grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:26px 20px;}
    .panelbox{aspect-ratio:3/4;}
    .fase.ancho{grid-template-columns:minmax(0,1fr);gap:20px;}
    .utm-flow{flex-direction:column;}
    .utm-ar{transform:rotate(90deg);}
    .panelbox .utm{padding:0;}
    .dolor{grid-template-columns:1fr;gap:6px;}
    .dolor .t{font-size:22px;}
    .incluye{grid-template-columns:1fr;gap:20px;}
    .peticion{grid-template-columns:1fr;gap:26px;}
  }
  @media (max-width:600px){
    .lp{padding:0 18px;}
    header.lpnav{padding:14px 0;}
    header.lpnav a.cta{padding:10px 13px;}
    .hero{padding:26px 0 44px;}
    .hero h1{font-size:34px;}
    .hero .sub{font-size:17px;margin-top:16px;}
    .lpsec{padding:42px 0;}
    .banda{padding:44px 0;}
    .fases{display:flex;gap:14px;overflow-x:auto;scroll-snap-type:x mandatory;-webkit-overflow-scrolling:touch;scrollbar-width:none;margin:32px 0 4px;padding:0 2px 6px;}
    .fases::-webkit-scrollbar{display:none;}
    .fase{flex:0 0 min(340px,86vw);scroll-snap-align:start;}
    .fase.ancho{flex:0 0 min(340px,86vw);}
    footer.lpfoot .fsp{display:none;}
  }
  /* 390px reales: el nav cabe en una línea (marca + acceso + CTA) */
  @media (max-width:430px){
    header.lpnav .lp{gap:9px;}
    header.lpnav .brand span{font-size:11px;}
    header.lpnav a{font-size:10px;}
    header.lpnav a.cta{padding:9px 11px;font-size:10px;}
  }
  @media (prefers-reduced-motion: reduce){ .hero .ctas a{transition:none;} }
`);

const LEGAL_CSS = sellar(`
  .legal-hero{padding:56px 0 30px;}
  .legal-hero h1{font-size:44px;font-weight:400;line-height:1.08;letter-spacing:-.015em;overflow-wrap:break-word;min-width:0;}
  .legal-hero .lead{margin-top:16px;font-size:19px;color:var(--gris);max-width:680px;line-height:1.5;}
  .legal-hero .fecha{margin-top:16px;font-family:var(--fuente-ui);font-size:11px;color:var(--gris-suave);}
  .legal-body{padding:10px 0 50px;max-width:780px;}
  .prose{font-size:16.5px;line-height:1.65;}
  .prose h2{font-size:25px;font-weight:500;margin:38px 0 12px;line-height:1.2;overflow-wrap:break-word;min-width:0;}
  .prose p{margin:12px 0;}
  .prose ul{margin:12px 0 14px 20px;}
  .prose li{margin:8px 0;}
  .prose a{color:var(--tinta);text-underline-offset:3px;}
  table.legal{width:100%;border-collapse:collapse;margin:16px 0 20px;font-size:15px;}
  table.legal th,table.legal td{border:1px solid var(--linea);padding:10px 13px;text-align:left;vertical-align:top;line-height:1.45;}
  table.legal th{font-family:var(--fuente-ui);font-size:11px;font-weight:600;background:var(--papel);color:var(--gris);}
  footer.legalfoot{padding:28px 0 54px;border-top:1px solid var(--linea);font-family:var(--fuente-ui);font-size:11px;color:var(--gris);display:flex;gap:20px;flex-wrap:wrap;}
  footer.legalfoot a{color:var(--gris);}
  footer.legalfoot a:hover{color:var(--tinta);}
  @media (max-width:800px){
    .legal-hero h1{font-size:31px;}
    .legal-hero .lead{font-size:16.5px;}
    .lp{padding:0 18px;}
    .prose{font-size:15.5px;}
    .prose h2{font-size:21px;}
    table.legal{display:block;overflow-x:auto;}
    table.legal th,table.legal td{padding:8px 10px;font-size:13.5px;}
    footer.legalfoot{gap:12px;row-gap:8px;}
  }
`);

const SOLICITUD_CSS = sellar(`
  .formgrid{display:grid;grid-template-columns:1fr 1fr;gap:18px 16px;margin-top:28px;max-width:780px;}
  .campo{display:flex;flex-direction:column;gap:7px;min-width:0;}
  .campo label{font-family:var(--fuente-ui);font-size:11px;font-weight:600;color:var(--tinta);}
  .campo label .opt{font-weight:500;color:var(--gris-texto);}
  .formgrid input,.formgrid textarea{padding:13px 14px;border:1px solid var(--linea);border-radius:10px;background:var(--papel);font-size:15px;font-family:inherit;color:inherit;width:100%;}
  .formgrid input::placeholder,.formgrid textarea::placeholder{color:var(--gris-placeholder);}
  .formgrid input:focus,.formgrid textarea:focus{border-color:var(--tinta);outline:2px solid var(--oro);outline-offset:2px;}
  .formgrid .full{grid-column:1/-1;}
  .campo.full{grid-column:1/-1;}
  .formgrid .hp{position:absolute;left:-9999px;height:0;width:0;opacity:0;}
  .pcta{padding:15px 22px;border:none;border-radius:10px;background:var(--tinta);color:var(--crema);font-family:var(--fuente-ui);font-size:12px;font-weight:600;cursor:pointer;}
  .pcta:hover{background:var(--carbon);}
  .fnotar{margin-top:12px;font-family:var(--fuente-ui);font-size:11.5px;line-height:1.55;color:var(--gris-texto);}
  .fmsg{font-size:15.5px;margin-top:14px;min-height:24px;}
  .fmsg.ok{color:var(--esmeralda-texto);font-weight:500;}
  .fmsg.bad{color:var(--rojo);}
  @media (max-width:640px){
    .formgrid{grid-template-columns:1fr;}
    .formgrid input,.formgrid textarea{font-size:16px;}
    .pcta{width:100%;}
  }
`);

function legalPage(opts) {
  const { title, meta, h1, lead, fecha, body } = opts;
  return `${clientHead(title, LP_CSS + LEGAL_CSS, meta)}<body>
  <div class="lp">
    <header class="lpnav">
      <div class="brand">${LOGO_SVG}<span>content.fuel</span></div>
      <div class="sp"></div>
      <a href="/">Inicio</a>
      <a href="/login">Acceso clientes</a>
    </header>
    <section class="legal-hero">
      <h1>${h1}</h1>
      <p class="lead">${lead}</p>
      <span class="fecha">Última actualización: ${fecha}</span>
    </section>
    <section class="legal-body"><div class="prose">
${body}
    </div></section>
    <footer class="legalfoot">
      <span>content.fuel</span>
      <a href="/privacidad">Privacidad</a>
      <a href="/terminos">Términos</a>
      <a href="/">← content.fuel</a>
    </footer>
  </div>
</body></html>`;
}

export function privacyPage() {
  const meta = seoMeta({
    title: "Política de privacidad · content.fuel",
    desc: "Qué datos personales trata content.fuel, con qué base legal, con quién los comparte, cuánto tiempo los guarda y cómo ejercer tus derechos (RGPD y LOPDGDD).",
    path: "/privacidad"
  });
  const body = `
      <h2>Quién trata tus datos</h2>
      <p>El responsable es Pablo Santirso, que ejerce por cuenta propia bajo la marca content.fuel. Este portal, el equipo detrás y la persona responsable de tus datos son los mismos.</p>
      <ul>
        <li>NIF: 53990683T</li>
        <li>Domicilio: Calle Santillana del Mar, 9 · 28660 Boadilla del Monte (Madrid)</li>
        <li>Email de contacto y de derechos: contact@content-fuel.com</li>
      </ul>
      <p>No estoy obligado a designar un delegado de protección de datos: la actividad es unipersonal y no hago tratamientos a gran escala de categorías especiales. Si eso cambia, se actualiza aquí.</p>

      <h2>Qué datos trato y de dónde salen</h2>
      <p>Este portal es una herramienta de trabajo del servicio content.fuel. Solo trato datos que me das tú, que generamos al prestarte el servicio o que son técnicos de la conexión. Nada de listas compradas ni enriquecimiento a escondidas.</p>
      <ul>
        <li><b>Acceso al portal:</b> tu email y el código de acceso que te entrego en el onboarding.</li>
        <li><b>Tu material:</b> los vídeos que grabas y sueltas en el portal (tomas en bruto) y las piezas editadas que te devolvemos, junto con guiones, bullets y calendario del plan.</li>
        <li><b>Conexiones de cuentas:</b> si conectas Instagram o tu calendario (Google u Outlook) desde Conexiones, guardo el identificador de la cuenta y el token necesario para publicar y calendarizar. Los tokens se cifran y no se usan para ningún otro fin.</li>
        <li><b>Peticiones y feedback:</b> lo que escribas en el portal (peticiones, avisos, votos de funcionalidades) y lo que me escribas por email o WhatsApp.</li>
        <li><b>Si contratamos:</b> los datos necesarios para prestar el servicio y facturar (datos de contacto, fiscales y de pago).</li>
        <li><b>Datos técnicos de la visita:</b> Cloudflare, que sirve este portal, registra datos de conexión (dirección IP, fecha y hora, navegador) para filtrar bots y ataques.</li>
      </ul>

      <h2>Para qué y con qué base legal</h2>
      <p>Cada finalidad tiene su base en el artículo 6 del RGPD:</p>
      <table class="legal">
        <thead><tr><th>Finalidad</th><th>Base legal</th></tr></thead>
        <tbody>
          <tr><td>Darte acceso al portal y prestarte el servicio de contenido</td><td>Ejecución del contrato (art. 6.1.b)</td></tr>
          <tr><td>Guardar, editar y publicar tu contenido en tus redes</td><td>Ejecución del contrato (art. 6.1.b)</td></tr>
          <tr><td>Conectar tus cuentas de Instagram o de calendario</td><td>Tu consentimiento, revocable desconectando la cuenta (art. 6.1.a)</td></tr>
          <tr><td>Facturar y cumplir las obligaciones fiscales</td><td>Obligación legal (art. 6.1.c)</td></tr>
          <tr><td>Analizar las métricas de tus publicaciones para mejorar el servicio</td><td>Interés legítimo (art. 6.1.f)</td></tr>
          <tr><td>Proteger el portal frente a abusos y accesos indebidos</td><td>Interés legítimo (art. 6.1.f)</td></tr>
        </tbody>
      </table>
      <p>No perfilo para publicidad propia, no tomo decisiones automatizadas sobre ti y no trato categorías especiales de datos. Las métricas de tus publicaciones se usan solo para informarte y mejorar tu plan de contenido.</p>

      <h2>Con quién los comparto</h2>
      <p>Nadie compra, alquila o recibe tus datos para sus propios fines. Los únicos que los tocan son proveedores técnicos imprescindibles para que el portal funcione:</p>
      <table class="legal">
        <thead><tr><th>Proveedor</th><th>Para qué</th><th>Dónde trata</th></tr></thead>
        <tbody>
          <tr><td>Cloudflare</td><td>Hosting del portal, base de datos y almacenamiento de tus vídeos</td><td>EEE y EEUU (ver transferencias)</td></tr>
          <tr><td>Meta / Instagram</td><td>Publicar tu contenido y leer sus métricas, solo con la cuenta que tú conectas</td><td>EEE y EEUU (ver transferencias)</td></tr>
          <tr><td>Google / Microsoft</td><td>Sincronizar tu calendario de grabaciones, solo si conectas la cuenta</td><td>EEE y EEUU (ver transferencias)</td></tr>
          <tr><td>Servidor propio</td><td>Automatizaciones propias (n8n) de publicación y avisos, alojado en España</td><td>España</td></tr>
        </tbody>
      </table>
      <p>Algunos de estos servicios actúan como encargados de tratamiento con contrato conforme al art. 28 del RGPD; otros son simples conductos técnicos. Si al contratar hace falta compartir datos con un tercero concreto (contable, gestor, plataforma del cliente), se te informa en su momento.</p>

      <h2>Transferencias internacionales</h2>
      <p>Cloudflare, Meta, Google y Microsoft son empresas de Estados Unidos acogidas al Marco de Privacidad de Datos UE-EE.UU. (EU-US Data Privacy Framework), la decisión de adecuación de la Comisión Europea que ampara esas transferencias. Puedes comprobar la certificación vigente de cada una en el registro público de la Comisión. Si alguna deja de estar certificada, se sustituye el proveedor o se cubre la transferencia con cláusulas contractuales tipo, y esta página lo refleja.</p>

      <h2>Cuánto tiempo los guardo</h2>
      <table class="legal">
        <thead><tr><th>Dato</th><th>Plazo</th></tr></thead>
        <tbody>
          <tr><td>Sesiones de acceso al portal</td><td>30 días desde el último acceso</td></tr>
          <tr><td>Tus vídeos (tomas y piezas editadas)</td><td>Mientras seas cliente; al terminar la relación te entrego el material y lo borro del portal en 90 días</td></tr>
          <tr><td>Tokens de cuentas conectadas (Instagram, calendario)</td><td>Hasta que desconectes la cuenta o el token caduque</td></tr>
          <tr><td>Guiones, captions y calendario del plan</td><td>Mientras seas cliente</td></tr>
          <tr><td>Datos de clientes y facturación</td><td>La duración de la relación más los plazos legales de conservación fiscal y mercantil (hasta 6 años)</td></tr>
          <tr><td>Conversaciones por email o WhatsApp</td><td>12 meses tras cerrarse el tema</td></tr>
        </tbody>
      </table>
      <p>Caducado el plazo, los datos se borran o se anonimizan.</p>

      <h2>Tus derechos y cómo usarlos</h2>
      <p>Puedes ejercer acceso, rectificación, supresión, oposición, limitación del tratamiento y portabilidad, y retirar el consentimiento que me hayas dado (por ejemplo, desconectando tus cuentas desde Conexiones), sin que eso afecte a los tratamientos anteriores a la retirada.</p>
      <p>El camino corto: escribe a contact@content-fuel.com con lo que pides y suficiente para identificarte. Contesto en un mes como máximo. Es gratis, salvo solicitudes manifiestamente infundadas o excesivas (y eso lo tiene que justificar la ley, no yo).</p>
      <p>Si no estás conforme con cómo trato tus datos, puedes reclamar ante la Agencia Española de Protección de Datos (www.aepd.es, C/ Jorge Juan 6, 28001 Madrid).</p>

      <h2>Cómo protejo los datos</h2>
      <ul>
        <li>Todo el portal viaja cifrado (HTTPS).</li>
        <li>Los tokens de tus cuentas conectadas (Instagram, calendario) se guardan cifrados y solo se descifran para publicar o calendarizar.</li>
        <li>Las cookies de sesión son HttpOnly y Secure: no las lee el navegador más allá del portal.</li>
        <li>Tus vídeos se almacenan en un bucket privado; cada petición saliente del portal pasa por una lista cerrada de proveedores autorizados.</li>
        <li>Acceso a los datos por mi única persona física y el equipo de producción bajo confidencialidad; no hay equipos con acceso compartido.</li>
      </ul>

      <h2>Si tienes una duda</h2>
      <p>Escríbeme a contact@content-fuel.com. Prefiero resolverlo por email en un mensaje que por un formulario de reclamación.</p>

      <h2>Cambios en esta política</h2>
      <p>Si cambia algo (un proveedor nuevo, una finalidad distinta, la normativa), actualizo esta página y la fecha de arriba. Los cambios no aplican con efecto retroactivo a los datos ya tratados bajo la política anterior salvo obligación legal.</p>`;
  return legalPage({
    title: "Política de privacidad · content.fuel",
    meta,
    h1: "Política de privacidad",
    lead: "Sin letra pequeña: qué datos me das al usar el portal de content.fuel, para qué los uso, quién más los ve y cómo los borras si quieres.",
    fecha: "28/09/2026",
    body,
  });
}

export function termsPage() {
  const meta = seoMeta({
    title: "Términos y condiciones · content.fuel",
    desc: "Condiciones de uso del portal de content.fuel y marco del servicio: alcance, precios y pagos, propiedad intelectual, confidencialidad y jurisdicción.",
    path: "/terminos"
  });
  const body = `
      <h2>Qué regulan estos términos</h2>
      <p>Estos términos y condiciones regulan el uso de este portal y el marco general del servicio de content.fuel. Al usar el portal los aceptas; si contratamos, además firmamos (o aceptamos por email) una propuesta concreta, que prevalece sobre esta página en todo lo que las contradiga.</p>
      <p>Estos términos complementan la <a href="/privacidad">política de privacidad</a>, que forma parte de ellos.</p>

      <h2>El servicio</h2>
      <p>content.fuel es un servicio de contenido para marcas personales: análisis de tu nicho y competencia, guionización de tus piezas, edición de tus vídeos, y calendarización y publicación en tus redes (Instagram, TikTok, YouTube Shorts y LinkedIn). El método es el mismo en todos los casos: tú grabas (entre 10 y 20 minutos al día, en las ventanas de grabación) y del resto nos encargamos nosotros, con un motor que arranca el primer mes y se optimiza con datos reales mes a mes.</p>
      <p>Lo concreto de cada encargo (alcance, redes, volumen de piezas, precio y condiciones de pago) queda definido en la propuesta que aceptes. Esa propuesta es el contrato.</p>

      <h2>Precios y pagos</h2>
      <p>El servicio se contrata por suscripción de <b>3.330 €/trimestre</b> (IVA aparte) con un compromiso mínimo de <b>tres meses</b>. El mínimo existe por estrategia, no por capricho: el mes 1 arrancamos el motor (análisis, plan y primeros vídeos), el mes 2 optimizamos con datos reales y el mes 3 escalamos lo que funciona. Antes de eso no hay resultados que juzgar.</p>
      <p>Si te comprometes a más plazo, el precio baja con pronto pago: <b>seis meses: 5.661 € (−15 %)</b> y <b>doce meses: 10.656 € (−20 %)</b>. Pueden existir condiciones especiales de precio pactadas en cada caso según la vía de captación (se reflejan en el momento del pago). Los extras (atribución con set-up de 790 € y mantenimiento de 270 €/trimestre; YouTube con pack 8 de 2.670 €/trimestre, pack 4 de 1.470 €/trimestre y vídeo suelto de 150 €) se facturan según lo pactado en cada caso.</p>
      <p>El retraso sostenido en un pago permite suspender los servicios en curso hasta regularizarlo, sin perjuicio de los importes devengados hasta esa fecha.</p>

      <h2>Lo que aporta cada parte</h2>
      <p>Para que el motor funcione, el cliente graba su material en las ventanas pactadas y lo suelta en el portal a tiempo. El cliente garantiza que tiene los derechos necesarios sobre lo que graba y sube (personas que aparecen, música, marcas y contenidos de terceros) y es responsable de sus propias cuentas de redes y calendario, que se conectan a su nombre y con su consentimiento.</p>
      <p>content.fuel aporta el análisis, los guiones, la edición, la calendarización, la publicación y la información de resultados con la periodicidad acordada, y responde de su diligencia profesional. Los datos que el cliente facilita deben ser ciertos y lícitos: sobre eso no se puede construir nada serio.</p>

      <h2>Resultados y responsabilidad</h2>
      <p>En contenido y marketing no existe el resultado garantizado, y quien promete lo contrario miente. Lo que se puede garantizar queda por escrito en la propuesta (métricas objetivo, criterios de éxito, garantías concretas si las hay); manda lo que diga esa propuesta antes que cualquier expectativa creada en conversaciones o en este sitio.</p>
      <p>La responsabilidad de content.fuel sobre el servicio queda limitada al importe efectivamente facturado en los últimos tres meses del mismo. Nadie responde aquí de daños indirectos o lucro cesante de la otra parte.</p>

      <h2>Propiedad intelectual</h2>
      <p>El material en bruto que el cliente graba y sube es del cliente siempre. Los entregables creados para él (guiones, vídeos editados, captions, calendario) son del cliente una vez pagados, para el uso de su negocio. Los métodos, el motor, las plantillas, el portal y los sistemas internos que content.fuel aplique para producirlos siguen siendo de content.fuel, que podrá reutilizarlos en otros proyectos sin datos ni confidencias del cliente.</p>
      <p>Los textos, el diseño y los elementos gráficos de este portal son titularidad de content.fuel. Puedes citar fragmentos con atribución y enlace; para usos mayores, escríbeme primero.</p>

      <h2>Confidencialidad</h2>
      <p>Cada parte guardará confidencialidad sobre la información no pública de la otra: material sin publicar, datos de negocio, cifras de resultados y lo que se trate en las reuniones. La obligación se mantiene un año tras el final de la relación y no cubre lo que sea público, exigido por ley o conocido lícitamente de otra fuente.</p>

      <h2>Uso del portal</h2>
      <p>El acceso al portal es personal e intransferible: cada cliente usa su email y su código, y no debe compartirlos. Se espera un uso lícito del servicio, sin intentar acceder a datos de otros clientes ni alterar el funcionamiento del portal. El incumplimiento permite suspender el acceso hasta regularizarlo.</p>
      <p>El portal es una herramienta de trabajo del servicio: no hay compra directa desde esta web. El contenido de las páginas públicas es orientación profesional general, no asesoramiento jurídico, fiscal o de inversión para un caso concreto.</p>

      <h2>Finalización</h2>
      <p>El servicio dura lo pactado en la propuesta: suscripción de 3.330 €/trimestre con mínimo de tres meses, o permanencia de seis meses (5.661 €) o doce meses (10.656 €) con descuento según su plazo. En defecto de plazo pactado, cualquiera de las partes puede terminar con un aviso de 30 días, cerrando lo devengado hasta la fecha. Al terminar, se entrega al cliente su material y se cierran sus accesos y cuentas conectadas.</p>
      <p>Si eres consumidor y no profesional, tus derechos legales de desistimiento no quedan afectados por estos términos.</p>

      <h2>Cambios en estos términos</h2>
      <p>Si algo cambia, se actualiza esta página con nueva fecha. Los servicios en curso siguen rigiéndose por la propuesta y los términos vigentes cuando se firmaron.</p>

      <h2>Legislación y jurisdicción</h2>
      <p>Estos términos se rigen por la legislación española. Si eres consumidor, las controversias se someten a los juzgados de tu domicilio; en otro caso, a los de Madrid, sin perjuicio del intento honesto de resolverlo primero hablando.</p>`;
  return legalPage({
    title: "Términos y condiciones · content.fuel",
    meta,
    h1: "Términos y condiciones",
    lead: "El marco general de usar este portal y de trabajar juntos. Cada cliente tiene su propuesta concreta, y esa propuesta manda.",
    fecha: "28/09/2026",
    body,
  });
}

// Captura de un paso: <picture> con la versión de escritorio y la de móvil (misma composición,
// distinto layout del portal). El CSS decide el recorte del marco por breakpoint.
function pasoImg(d, m, alt) {
  return '<div class="shot"><picture>' +
    '<source media="(min-width:900px)" srcset="' + d + '">' +
    // sin lazy: son el contenido principal de la banda (~380 KB en total) y el lazy se queda
    // cojo en navegadores in-app con scroll programático
    '<img src="' + m + '" alt="' + alt + '" width="390" height="520" decoding="async">' +
    '</picture></div>';
}

// Marcas de las redes donde publicamos (Simple Icons, CC0). Se inlinean para no pedir nada fuera.
const REDES = [
  { n: "Instagram", d: "M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077", fill: "url(#iggrad)" },
  { n: "TikTok", d: "M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z", fill: "#F8F4E9" },
  { n: "YouTube", d: "M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z", fill: "#FF0000" },
  { n: "LinkedIn", d: "M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z", fill: "#0A66C2" },
];
const IG_GRAD = '<defs><linearGradient id="iggrad" x1="0" y1="1" x2="1" y2="0">' +
  '<stop offset="0" stop-color="#FEDA75"/><stop offset=".35" stop-color="#FA7E1E"/>' +
  '<stop offset=".68" stop-color="#D62976"/><stop offset="1" stop-color="#962FBF"/></linearGradient></defs>';
function panelRedes() {
  return '<div class="redes">' + REDES.map((r) =>
    '<span class="red" title="' + r.n + '"><svg viewBox="0 0 24 24" role="img" aria-label="' + r.n + '" fill="' + r.fill + '">' +
    (r.fill.indexOf('url(') === 0 ? IG_GRAD : '') + '<path d="' + r.d + '"/></svg></span>'
  ).join('') + '</div>';
}
// Atribución: la cadena pieza → link marcado → contacto, con la query real que genera el portal.
function panelUtm() {
  return '<div class="panelbox diag"><div class="utm">' +
    '<div class="utm-flow">' +
      '<span class="utm-node"><b>Pieza</b><span>CF-0021</span></span>' +
      '<span class="utm-ar">&#8594;</span>' +
      '<span class="utm-node"><b>Link</b><span>/l/7k2m9x</span></span>' +
      '<span class="utm-ar">&#8594;</span>' +
      '<span class="utm-node"><b>Contacto</b><span>nombre + email</span></span>' +
    '</div>' +
    '<code class="utm-code">utm_source=instagram &amp; utm_medium=organic &amp; utm_campaign=rutina-12-min &amp; utm_content=CF-0021</code>' +
    '</div></div>';
}
// Optimización: el loop de la quincena, que vuelve a empezar con lo que funcionó.
function panelLoop() {
  return '<div class="loopwrap"><div class="loop">' +
    '<span class="ring"></span>' +
    '<span class="loop-arrow">&#8635;</span>' +
    '<span class="lbl n">Medimos</span><span class="lbl e">Aprendemos</span>' +
    '<span class="lbl s">Reescribimos</span><span class="lbl w">Publicamos</span>' +
    '<span class="center">cada<br>quincena</span>' +
    '</div></div>';
}

// ---------- FORMULARIO + FOOTER COMPARTIDOS (landing y páginas SEO) ----------
const LP_FORM_SCRIPT = `<script>
    document.getElementById('sform').addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const f = ev.target, msg = document.getElementById('fmsg');
      msg.className = 'fmsg'; msg.textContent = 'Enviando…';
      try {
        const r = await fetch('/api/lead', { method: 'POST', headers: { 'content-type': 'application/json' },
          body: JSON.stringify(Object.fromEntries(new FormData(f).entries())) });
        if (r.ok) {
          f.style.display = 'none';
          msg.className = 'fmsg ok';
          msg.textContent = 'Recibido. Te escribo hoy mismo para cerrar día y hora de la llamada. Pablo';
        } else {
          const d = await r.json().catch(() => ({}));
          msg.className = 'fmsg bad';
          msg.textContent = d.error || 'No se pudo enviar. Escríbeme a contact@content-fuel.com';
        }
      } catch (_) {
        msg.className = 'fmsg bad';
        msg.textContent = 'No se pudo enviar. Escríbeme a contact@content-fuel.com';
      }
    });
  </script>`;

const solicitudSeccion = () => `
  <section class="lpsec" id="solicitud">
    <div class="lp peticion">
      <div>
        <h2>Solicita tu llamada de cualificación.</h2>
        <p class="oferta-sub">Cuéntame qué marca estás construyendo y te llamo para ver si encaja.</p>
        <p class="peticion-nota">20 minutos por teléfono. Sin compromiso y sin discurso: te digo si content.fuel encaja contigo o no.</p>
      </div>
      <form id="sform" class="formgrid" autocomplete="on">
        <div class="campo"><label for="f-nombre">Tu nombre</label><input id="f-nombre" name="nombre" required maxlength="80" autocomplete="name"></div>
        <div class="campo"><label for="f-email">Tu email</label><input id="f-email" name="email" type="email" required maxlength="120" autocomplete="email" placeholder="nombre@tumarca.com"></div>
        <div class="campo"><label for="f-tel">WhatsApp o teléfono <span class="opt">(opcional)</span></label><input id="f-tel" name="telefono" maxlength="40" inputmode="tel" autocomplete="tel" placeholder="+34 600 000 000"></div>
        <div class="campo"><label for="f-ig">Instagram <span class="opt">(opcional)</span></label><input id="f-ig" name="instagram" maxlength="60" placeholder="@tumarca"></div>
        <div class="campo full"><label for="f-marca">Tu marca personal y tu nicho</label><input id="f-marca" name="marca" required maxlength="120" placeholder="Coaching de fuerza para mujeres de 40 a 60"></div>
        <div class="campo full"><label for="f-msg">Algo que deba saber antes de la llamada <span class="opt">(opcional)</span></label><textarea id="f-msg" name="mensaje" rows="3" maxlength="1000" placeholder="Publico a rachas y quiero tres vídeos por semana."></textarea></div>
        <input name="web" class="hp" tabindex="-1" autocomplete="off" aria-hidden="true">
        <div class="full"><button class="pcta" type="submit">Solicitar llamada</button>
          <p class="fnotar">Garantía de arranque: si entregas tus tomas en 7 días y no tienes el plan de contenido hecho, te devolvemos el trimestre íntegro.</p></div>
      </form>
      <p class="fmsg" id="fmsg" aria-live="polite"></p>
    </div>
  </section>`;

const lpFooter = () => `
  <footer class="lpfoot">
    <div class="lp">
      <span>content.fuel</span>
      <div class="fsp"></div>
      <a href="/delegar-redes-sociales">Delegar redes sociales</a>
      <a href="/servicio-de-contenido-para-redes-sociales">Servicio de contenido</a>
      <a href="/login">Acceso clientes</a>
      <a href="https://wa.me/34644387715" target="_blank" rel="noopener">WhatsApp</a>
      <a href="/privacidad">Privacidad</a>
      <a href="/terminos">Términos</a>
    </div>
  </footer>`;

const lpNav = () => `
  <header class="lpnav">
    <div class="lp">
      <a class="brand" href="/" style="text-decoration:none">${LOGO_SVG}<span>content.fuel</span></a>
      <div class="sp"></div>
      <a href="/login">Acceso clientes</a>
      <a class="cta" href="#solicitud">Solicitar llamada</a>
    </div>
  </header>`;

// FAQPage en JSON-LD a partir de pares [pregunta, respuesta] que están visibles en la página.
function ldFaq(path, pairs) {
  return {
    "@type": "FAQPage",
    "@id": CANON + path + "#faq",
    mainEntity: pairs.map(([q, a]) => ({
      "@type": "Question",
      name: q,
      acceptedAnswer: { "@type": "Answer", text: a }
    }))
  };
}
const ldOrgRef = () => ({ "@id": CANON + "/#organizacion" });

// ---------- PÁGINA SEO: /delegar-redes-sociales ----------
const DELEGAR_FAQ = [
  ["¿Voy a sonar robótico?", "No. Cada pieza viene con la información justa para mentalizarte y unos bullets para hacerlo con tus palabras. El guion palabra por palabra es opcional, para los días que no quieres pensar."],
  ["¿Puedo revisar el guion antes de grabar?", "Sí. Cada día tienes tu pieza en el portal con el guion delante: cambias lo que quieras y grabas. Nada sale sin pasar por ti."],
  ["¿Qué necesito para empezar?", "Un móvil para grabar, 20 minutos al día y un compromiso mínimo de 3 meses: el primer mes montamos el motor, el segundo optimizamos con datos reales y el tercero escalamos lo que funciona."],
  ["¿Qué pasa si un día no puedo grabar?", "Avisas y movemos la pieza. El plan de la quincena se reordena, no se rompe."],
  ["¿Cuánto cuesta?", "Un solo precio mensual con mínimo de 3 meses, sin letra pequeña. En la llamada de 20 minutos te enseño el desglose completo."]
];

export function delegarPage() {
  const path = "/delegar-redes-sociales";
  const ld = JSON.stringify({
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebPage", "@id": CANON + path + "#pagina", url: CANON + path, name: "Delegar las redes sociales de tu marca personal", isPartOf: { "@id": CANON + "/#organizacion" }, about: ldOrgRef(), description: "Cómo delegar las redes sociales de una marca personal sin perder la voz: tú grabas, nosotros investigamos, escribimos, editamos y publicamos." },
      ldOrgRef(),
      ldFaq(path, DELEGAR_FAQ)
    ]
  }).replace(/</g, "\\u003c");
  return `${clientHead("Delegar redes sociales de tu marca personal — content.fuel", LP_CSS + SOLICITUD_CSS, seoMeta({
    title: "Delegar redes sociales de tu marca personal — content.fuel",
    desc: "Cómo delegar tus redes sociales sin perder tu voz: tú grabas 20 minutos al día; investigación, guion, edición y publicación corren de nuestra cuenta.",
    path
  }) + `<script type="application/ld+json">${ld}</script>`)}<body>
  ${lpNav()}
  <section class="hero" style="padding-bottom:44px">
    <div class="lp" style="max-width:860px">
      <h1>Delegar las redes sociales, sin sonar a plantilla.</h1>
      <p class="sub">Publicar cada día no es tu trabajo: es el nuestro. Tú pones la cara 20 minutos; nosotros investigamos, escribimos, editamos y publicamos.</p>
      <div class="ctas"><a class="p" href="#solicitud">Solicitar llamada</a><a class="s" href="#reparto">Cómo es el reparto</a></div>
    </div>
  </section>

  <section class="lpsec">
    <div class="lp">
      <h2>Qué delegas y qué no.</h2>
      <div class="dolores">
        <div class="dolor"><div class="t">Delegas el qué se publica.</div><div class="d">Investigamos tu nicho y tu comunidad cada mes: los vídeos top de tus referentes, sus anuncios activos y lo que tu audiencia está pidiendo. Con eso se decide el plan, no con la corazonada.</div></div>
        <div class="dolor"><div class="t">Delegas escribir, editar y publicar.</div><div class="d">La quincena llega guionizada día a día con tu tono. Tú grabas, nosotros cortamos, subtitulamos, calendarizamos y publicamos en Instagram, TikTok, Shorts y LinkedIn.</div></div>
        <div class="dolor"><div class="t">Delegas la medición.</div><div class="d">Cada pieza sale con su link de atribución. Sabes qué vídeo trajo cada contacto, no solo cuántos likes hizo.</div></div>
        <div class="dolor"><div class="t">No delegas tu cara ni el último sí.</div><div class="d">Grabas tú, y cada guion pasa por ti antes. La voz no se delega: se estudia. Antes de escribir tu primera pieza leemos tus vídeos, tu comunidad y tus referentes para que suene a ti, no a nosotros.</div></div>
      </div>
    </div>
  </section>

  <section class="banda" id="reparto">
    <div class="lp">
      <h2>Cómo es el reparto.</h2>
      <p class="lead">Una línea horizontal: tú arriba, nosotros debajo de todo.</p>
      <div class="fases">
        <div class="fase"><div class="t">Tú: 20 minutos al día</div><div class="d">Abres el portal, lees la pieza del día y la grabas con el teleprompter delante. Sueltas la toma y te olvidas.</div></div>
        <div class="fase"><div class="t">Nosotros: la quincena entera</div><div class="d">5 referentes vigilados, 20 guiones al mes, edición, calendario, publicación e informe mensual con atribución por vídeo.</div></div>
        <div class="fase"><div class="t">Los dos: la sesión mensual</div><div class="d">Cruzamos rendimiento y contactos. El patrón que te funciona vuelve al plan siguiente, amplificado.</div></div>
        <div class="fase"><div class="t">La garantía</div><div class="d">Si entregas tus tomas en los primeros 7 días y no tienes el plan hecho y la segunda quincena editada, te devolvemos el trimestre íntegro.</div></div>
      </div>
    </div>
  </section>

  <section class="lpsec">
    <div class="lp">
      <h2>Cuándo tiene sentido delegar.</h2>
      <p class="lead">Tres señales, y con dos ya va la cosa en serio.</p>
      <div class="dolores">
        <div class="dolor"><div class="t">Publicas a rachas.</div><div class="d">Dos semanas de fuego y un mes de silencio. La constancia no puede depender de tu ánimo ni de tu agenda.</div></div>
        <div class="dolor"><div class="t">Investigar te come la mañana.</div><div class="d">Decidir qué grabar te cuesta más tiempo que grabarlo. Y aun así sales tarde a lo que sí factura.</div></div>
        <div class="dolor"><div class="t">Hay vistas, pero no sabes de dónde vienen los clientes.</div><div class="d">Nadie te está diciendo qué vídeo trajo el último contacto. Sin eso, publicas a ciegas.</div></div>
      </div>
      <div class="ctas" style="margin-top:30px"><a class="p" href="#solicitud">Solicitar llamada</a></div>
    </div>
  </section>

  <section class="banda">
    <div class="lp">
      <h2>Lo que todo el mundo pregunta.</h2>
      <div class="faq">
        ${DELEGAR_FAQ.map(([q, a]) => `<details name="faq"><summary>${q}</summary><p>${a}</p></details>`).join("\n        ")}
      </div>
    </div>
  </section>
  ${solicitudSeccion()}
  ${lpFooter()}
  ${LP_FORM_SCRIPT}
</body></html>`;
}

// ---------- PÁGINA SEO: /servicio-de-contenido-para-redes-sociales ----------
const SERVICIO_FAQ = [
  ["¿Qué incluye exactamente el servicio?", "Investigación de tu nicho cada mes, 20 guiones al día con tu voz, edición profesional, calendarización y publicación en tus redes, y un informe con la atribución de cada vídeo. Una sola factura, sin extras."],
  ["¿Cuántos vídeos al mes son?", "20 piezas al mes, repartidas en la frecuencia que acordemos en el onboarding. El plan se construye quincena a quincena: 7 días de grabación, 7 de edición y 1 de calendarización."],
  ["¿Por qué mínimo 3 meses?", "Porque el mes 1 arrancamos el motor (investigación, plan, primeros vídeos), el mes 2 optimizamos con datos reales y el mes 3 escalamos lo que funciona. No es un experimento de dos semanas."],
  ["¿Cómo sé qué vídeo trae clientes?", "Cada pieza sale con su link de atribución: cuando alguien llega por ella, sabemos qué vídeo lo trajo. En la sesión mensual cruzamos esa medición con tus contactos y decidimos qué repetir."],
  ["¿Quién escribe los guiones?", "Nosotros, después de estudiar tus vídeos, tu comunidad y tus referentes. Puedes pedirlos en bullets para improvisar con soltura o palabra por palabra para los días que no quieres pensar; lo eliges pieza a pieza."]
];

export function servicioPage() {
  const path = "/servicio-de-contenido-para-redes-sociales";
  const ld = JSON.stringify({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Service",
        "@id": CANON + path + "#servicio",
        name: "Servicio de creación de contenido para redes sociales",
        serviceType: "Agencia de contenido para redes sociales",
        provider: ldOrgRef(),
        areaServed: { "@type": "Country", name: "España" },
        description: "Investigación del nicho, guion con la voz del cliente, edición, calendarización y publicación de 20 vídeos al mes en Instagram, TikTok, YouTube Shorts y LinkedIn. El cliente graba 20 minutos al día."
      },
      ldOrgRef(),
      ldFaq(path, SERVICIO_FAQ)
    ]
  }).replace(/</g, "\\u003c");
  return `${clientHead("Agencia de contenido para redes sociales — content.fuel", LP_CSS + SOLICITUD_CSS, seoMeta({
    title: "Agencia de contenido para redes sociales — content.fuel",
    desc: "Servicio de creación de contenido para redes sociales: investigación, guion, edición y publicación de 20 vídeos al mes en Instagram, TikTok, Shorts y LinkedIn.",
    path
  }) + `<script type="application/ld+json">${ld}</script>`)}<body>
  ${lpNav()}
  <section class="hero" style="padding-bottom:44px">
    <div class="lp" style="max-width:860px">
      <h1>Agencia de contenido para redes sociales.</h1>
      <p class="sub">Un solo servicio, una sola factura: investigamos, guionizamos, editamos, publicamos y medimos 20 vídeos al mes. Tú grabas 20 minutos al día.</p>
      <div class="ctas"><a class="p" href="#solicitud">Solicitar llamada</a><a class="s" href="#incluye">Qué incluye</a></div>
    </div>
  </section>

  <section class="lpsec" id="incluye">
    <div class="lp">
      <h2>Qué hace una agencia de contenido (la nuestra, al detalle).</h2>
      <div class="incluye">
        <div class="inc"><b>Investigamos tu nicho</b>Tus 5 referentes, sus vídeos top y sus anuncios activos, cada mes. Más lo que tu comunidad pide en comentarios.</div>
        <div class="inc"><b>Guionizamos 20 piezas</b>Día a día, con tu voz: bullets a tu manera o palabra por palabra. Lo eliges pieza a pieza.</div>
        <div class="inc"><b>Editamos y publicamos</b>Cortes, subtítulos y ritmo. Sueltas las tomas en tu portal y salen en Instagram, TikTok, Shorts y LinkedIn.</div>
        <div class="inc"><b>Medimos y atribuimos</b>Cada vídeo con su rendimiento y su link. Sabes qué pieza trajo cada contacto, no solo cuántos likes.</div>
        <div class="inc"><b>Optimizamos</b>Sesión mensual: el patrón que te funciona vuelve al plan siguiente, amplificado.</div>
        <div class="inc"><b>Vigilamos el mercado</b>Tendencias y anuncios activos de tu sector. Tú no miras hacia fuera.</div>
      </div>
      <div class="garantia"><b>Garantía de arranque, 7 días.</b> Si entregas tus tomas en los primeros 7 días y nosotros no te tenemos el plan de contenido hecho y la segunda quincena editada, te devolvemos el trimestre íntegro. El primer paso lo pones tú; el resto corre de nuestra cuenta.</div>
    </div>
  </section>

  <section class="banda">
    <div class="lp">
      <h2>Para quién es. Y para quién no.</h2>
      <div class="dolores">
        <div class="dolor"><div class="t">Es para ti si vendes con tu nombre.</div><div class="d">Fundadores, consultores, asesores y expertos cuya marca personal es el canal de captación. Vendes confianza, y la confianza se construye publicando.</div></div>
        <div class="dolor"><div class="t">Es para ti si el contenido se te acumula.</div><div class="d">Sabes que toca publicar, pero entre la operación y los clientes no hay hueco para investigar, escribir y editar.</div></div>
        <div class="dolor"><div class="t">No es para ti si buscas un community manager.</div><div class="d">Responder mensajes y comentarios de vez en cuando es otra cosa, y más barata. Nosotros fabricamos el contenido completo, con vídeo diario.</div></div>
        <div class="dolor"><div class="t">Tampoco si no puedes grabar.</div><div class="d">El sistema necesita tu cara 20 minutos al día. Sin eso no hay pieza que valga. Es la única parte que no compramos.</div></div>
      </div>
    </div>
  </section>

  <section class="lpsec">
    <div class="lp">
      <h2>En qué redes publicamos.</h2>
      <p class="lead">Instagram (Reels), TikTok, YouTube Shorts y LinkedIn. En el onboarding acordamos dónde vive tu audiencia y qué frecuencia quiere cada red.</p>
      <div class="ctas" style="margin-top:26px"><a class="p" href="#solicitud">Solicitar llamada</a><a class="s" href="/delegar-redes-sociales">O leer cuándo delegar</a></div>
    </div>
  </section>

  <section class="banda">
    <div class="lp">
      <h2>Lo que todo el mundo pregunta.</h2>
      <div class="faq">
        ${SERVICIO_FAQ.map(([q, a]) => `<details name="faq"><summary>${q}</summary><p>${a}</p></details>`).join("\n        ")}
      </div>
    </div>
  </section>
  ${solicitudSeccion()}
  ${lpFooter()}
  ${LP_FORM_SCRIPT}
</body></html>`;
}

export function landingPage() {
  return `${clientHead("content.fuel: contenido para marcas personales y redes sociales", LP_CSS + SOLICITUD_CSS, seoMeta({
    title: "content.fuel: contenido para marcas personales y redes sociales",
    desc: "Investigamos tu nicho, escribimos con tu voz, editamos y publicamos. 20 vídeos al mes en Instagram, TikTok, Shorts y LinkedIn. Tú grabas 20 minutos al día.",
    path: "/"
  }) + landingJsonLd() + '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Anton&display=swap">')}<body>
  <header class="lpnav">
    <div class="lp">
      <div class="brand">${LOGO_SVG}<span>content.fuel</span></div>
      <div class="sp"></div>
      <a href="/login">Acceso clientes</a>
      <a class="cta" href="#solicitud">Solicitar llamada</a>
    </div>
  </header>

  <section class="hero">
    <div class="lp herogrid">
      <div>
        <h1>Tu equipo de contenido para tu marca personal.</h1>
        <p class="sub">Investigamos tu nicho, escribimos con tu voz, editamos y publicamos. Tú grabas 20 minutos al día.</p>
        <div class="ctas">
          <a class="p" href="#solicitud">Solicitar llamada</a>
          <a class="s" href="#como">Cómo funciona</a>
        </div>
      </div>
      <!-- ejemplo real de pieza: el cliente entra y ve cómo se escribe aquí dentro -->
      <div class="herocard">
        <div class="hmeta"><span class="hchip">convertir</span> 9 nov · Reel</div>
        <div class="hk">Lo que te toca grabar hoy</div>
        <div class="htit">Tus primeras 2 semanas conmigo, día a día</div>
        <div class="hscript">
          <div class="hpart"><span class="hkbd">Hook</span><p>Me he pasado cien días construyendo esto delante de todos vosotros. Hoy abro las cuentas: qué ha funcionado, qué no, y lo que viene.</p></div>
          <div class="hpart"><span class="hkbd">Arranque</span><p>Las dos primeras semanas deciden si un perfil despega o se queda en ruido. Te enseño las mías día a día: qué grabé, qué publicó y qué números sacó.</p></div>
        </div>
        <div class="hcta"><span class="hbtn">Abrir en estudio</span><span class="hbtn sec">Ver guion</span></div>
      </div>
    </div>
  </section>

  <section class="lpsec">
    <div class="lp">
      <h2>Hacer contenido en vídeo, cada día, no escala.</h2>
      <div class="dolores">
        <div class="dolor"><div class="t">No sabes qué grabar.</div><div class="d">Cada día tienes tu pieza lista: el tema, el ángulo y el guion con tu voz.</div></div>
        <div class="dolor"><div class="t">No tienes tiempo.</div><div class="d">Tú grabas 20 minutos. Investigar, escribir, editar y publicar es nuestro trabajo.</div></div>
        <div class="dolor"><div class="t">Sales flojo en cámara.</div><div class="d">Guiones pensados para que decirlo te salga fácil, y edición profesional detrás.</div></div>
        <div class="dolor"><div class="t">Publicas a rachas.</div><div class="d">Calendarizamos y publicamos por ti, quincena a quincena. La constancia deja de depender de tu ánimo.</div></div>
      </div>
    </div>
  </section>

  <section class="banda" id="como">
    <div class="lp">
      <h2>Un motor de contenido en siete pasos.</h2>
      <p class="lead">Los cuatro primeros llenan tu calendario. Los tres últimos son los que hacen crecer el perfil.</p>
      <div class="fases">
        <div class="fase"><div class="t">Investigamos</div><div class="d">Tu nicho y tu comunidad: qué funciona ahora mismo en tu mercado y qué te están pidiendo.</div>
          <div class="mediabox">${pasoImg(LP_IMG.p1d, LP_IMG.p1m, "Pestaña Audiencia del portal: comentarios leídos, lo que más pide la comunidad y la demanda agrupada.")}</div></div>

        <div class="fase"><div class="t">Guionizamos</div><div class="d">La quincena, día a día, con tu tono y tu historia. Bullets a tu manera o guion palabra por palabra.</div>
          <div class="mediabox">${pasoImg(LP_IMG.p2d, LP_IMG.p2m, "Estudio con el teleprompter: los bullets de la pieza, tus notas y el control de velocidad.")}</div></div>

        <div class="fase"><div class="t">Editamos</div><div class="d">Cortes, subtítulos y ritmo. Tu toma se convierte en una pieza que se ve profesional.</div>
          <div class="mediabox">${pasoImg(LP_IMG.p3d, LP_IMG.p3m, "Mesa de montaje: cámara, micro de cañón y línea de tiempo abierta en el portátil.")}</div></div>

        <div class="fase"><div class="t">Publicamos</div><div class="d">Calendarizado y publicado en tus redes. Tú no abres la app ni te acuerdas del día.</div>
          <div class="mediabox">${pasoImg(LP_IMG.p4d, LP_IMG.p4m, "Calendario del mes: cada pieza con su día y su estado, sincronizado con el calendario del cliente.")}
            ${panelRedes()}</div></div>

        <div class="fase"><div class="t">Medimos</div><div class="d">Vistas, alcance, guardados y compartidos de cada vídeo, contra los 30 días anteriores.</div>
          <div class="mediabox">${pasoImg(LP_IMG.p5d, LP_IMG.p5m, "Análisis del mes: vistas, alcance, likes y compartidos con la variación frente a los 30 días anteriores.")}</div></div>

        <div class="fase clave"><div class="tag">El diferenciador</div><div class="t">Atribuimos</div><div class="d">Cada pieza sale con su link marcado: sabemos qué vídeo trajo cada contacto, no cuántos likes.</div>
          <div class="mediabox">${panelUtm()}</div></div>

        <div class="fase ancho"><div><div class="t">Optimizamos</div><div class="d">La quincena siguiente se escribe con lo que funcionó: más de eso, menos de lo que solo gusta. El loop vuelve a empezar.</div></div>
          <div class="mediabox">${panelLoop()}</div></div>
      </div>
    </div>
  </section>

  <section class="lpsec">
    <div class="lp">
      <h2>Un solo servicio. Lo tomas o lo dejas.</h2>
      <p class="oferta-sub"><b>Investigación, redacción, edición, calendarización, medición y atribución.</b> Tú grabas 20 minutos al día y de los 20 vídeos al mes nos encargamos nosotros, de principio a fin. Cada pieza sale con su link: sabemos qué vídeo trajo cada contacto.</p>
      <div class="incluye">
        <div class="inc"><b>Investigamos tu nicho</b>Tus 5 referentes, sus vídeos top y sus anuncios activos, cada mes.</div>
        <div class="inc"><b>Guionizamos 20 piezas</b>Día a día, con tu voz: bullets a tu manera o palabra por palabra.</div>
        <div class="inc"><b>Editamos y publicamos</b>Sueltas las tomas en tu portal. Salen en Instagram, TikTok, Shorts y LinkedIn.</div>
        <div class="inc"><b>Medimos y atribuimos</b>Cada vídeo con su rendimiento y su link. Sabes qué pieza trajo cada contacto, no solo cuántos likes.</div>
        <div class="inc"><b>Optimizamos</b>Sesión mensual: el patrón que te funciona vuelve al plan siguiente, amplificado.</div>
        <div class="inc"><b>Vigilamos el mercado</b>Tendencias y anuncios activos de tu sector. Tú no miras hacia fuera.</div>
      </div>
      <div class="garantia"><b>Garantía de arranque, 7 días.</b> Si entregas tus tomas en los primeros 7 días y nosotros no te tenemos el plan de contenido hecho y la segunda quincena editada, te devolvemos el trimestre íntegro. El primer paso lo pones tú; el resto corre de nuestra cuenta.</div>
    </div>
  </section>

  <section class="lpsec">
    <div class="lp">
      <h2>Lo que todo el mundo pregunta.</h2>
      <div class="faq">
        <details name="faq"><summary>¿Cómo sé que esto está funcionando?</summary><p>Cada pieza sale con su link de atribución, así que cuando alguien llega por ella sabemos qué vídeo lo trajo. En tu portal ves vistas, guardados y alcance de cada vídeo; en la sesión mensual cruzamos esa medición con los contactos que entraron y decidimos qué repetir.</p></details>
        <details name="faq"><summary>¿Me obligáis a leer un guión robótico?</summary><p>No. Cada pieza viene con la información justa para mentalizarte y unos bullets para hacerlo con tus palabras. El guión palabra por palabra es opcional, para los días que no quieres pensar.</p></details>
        <details name="faq"><summary>¿En qué redes publicáis?</summary><p>Instagram (Reels), TikTok, YouTube Shorts y LinkedIn. En el onboarding acordamos dónde vive tu audiencia y qué frecuencia quieres.</p></details>
        <details name="faq"><summary>¿Por qué mínimo 3 meses?</summary><p>Porque el mes 1 arrancamos el motor (investigación, plan, primeros vídeos), el mes 2 optimizamos con datos reales y el mes 3 escalamos lo que funciona. No es un experimento de dos semanas.</p></details>
        <details name="faq"><summary>¿Cuánto tiempo necesito yo al día?</summary><p>Entre 10 y 20 minutos de grabación. Del resto nos encargamos nosotros.</p></details>
      </div>
    </div>
  </section>

  ${solicitudSeccion()}
  ${lpFooter()}
  ${LP_FORM_SCRIPT}
</body></html>`;
}

// magnetPage: landing pública del lead magnet (/m/{slug}, PLAN-CAMPANAS-DM 2026-11-05).
// Aterrizaje del DM: pide email obligatorio (la lista de mailing) y entrega el recurso. El Meta
// Pixel y GA4 (si están configurados en app_config) cuentan la página y la descarga como Lead —
// las UTMs del /l/ de la campaña viajan en la query y GA4 las lee solo; el form las reenvía al
// POST para asignar la descarga a su campaña.
const MAGNET_CSS = sellar(`
  body{display:flex;min-height:100vh;align-items:center;justify-content:center;padding:28px 18px;}
  .mp{width:100%;max-width:560px;background:var(--papel);border:1.5px solid var(--linea);border-radius:16px;padding:40px 36px 34px;}
  .mp .brand{display:flex;align-items:center;gap:10px;margin-bottom:26px;}
  .mp .brand span{font-family:var(--fuente-ui);font-size:11px;font-weight:600;color:var(--gris);}
  .mp h1{font-size:31px;line-height:1.15;margin-top:10px;}
  .mp .desc{margin-top:14px;font-size:15px;line-height:1.6;color:var(--gris);}
  .mp .file{display:inline-flex;align-items:center;gap:8px;margin-top:16px;font-family:var(--fuente-ui);font-size:12px;font-weight:600;color:var(--tinta);border:1px solid var(--linea);border-radius:8px;padding:8px 12px;}
  .mp form{margin-top:26px;display:flex;flex-direction:column;gap:12px;}
  .mp input{font-size:16px;border:1.5px solid var(--linea);border-radius:10px;padding:14px 16px;background:var(--crema);}
  .mp input:focus{border-color:var(--tinta);outline:2px solid var(--oro);outline-offset:2px;}
  .mp button{border:none;border-radius:10px;padding:16px;background:var(--tinta);color:var(--crema);font-family:var(--fuente-ui);font-size:12px;font-weight:600;cursor:pointer;}
  .mp button:disabled{opacity:.55;cursor:not-allowed;}
  .mp .msg{margin-top:14px;font-size:14px;line-height:1.5;min-height:20px;}
  .mp .msg.ok{color:var(--esmeralda);font-weight:600;}
  .mp .msg.bad{color:var(--rojo);}
  .mp .legal{margin-top:22px;font-size:11.5px;line-height:1.5;color:var(--gris);border-top:1px solid var(--linea);padding-top:16px;}
  .mp .legal a{color:inherit;}
  @media (max-width:520px){.mp{padding:32px 22px 26px;}.mp h1{font-size:26px;}}
`);
const MAG_TIPO_LBL = { pdf: "PDF", doc: "Documento", xls: "Hoja de cálculo", img: "Imagen", link: "Enlace", video: "Vídeo", audio: "Audio", file: "Fichero" };
export function magnetPage({ slug, nombre, descripcion, tipo, filename, client_name, pixel_id, ga4_id }) {
  const pixel = pixel_id ? `<script>!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${pixel_id}');fbq('track','PageView');</script>` : "";
  const ga4 = ga4_id ? `<script async src="https://www.googletagmanager.com/gtag/js?id=${ga4_id}"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${ga4_id}');</script>` : "";
  return `${clientHead("content.fuel: " + String(nombre || "Recurso").slice(0, 60), MAGNET_CSS, seoMeta({
    title: "content.fuel: " + String(nombre || "Recurso").slice(0, 60),
    desc: String(descripcion || "Recurso gratuito de content.fuel para marcas personales.").slice(0, 200),
    path: "/m/" + String(slug || ""),
    robots: "noindex,follow"
  }))}${pixel}${ga4}<body>
  <div class="mp">
    <div class="brand">${LOGO_SVG}<span>content.fuel</span></div>
    <h1>${esc(String(nombre || "Tu recurso está listo"))}</h1>
    ${descripcion ? `<p class="desc">${esc(descripcion)}</p>` : ""}
    <span class="file">${esc(MAG_TIPO_LBL[tipo] || "Fichero")}${filename ? " · " + esc(filename) : ""}</span>
    <form id="mform" data-slug="${esc(String(slug || ""))}">
      <input name="web" tabindex="-1" autocomplete="off" style="position:absolute;left:-9999px;width:1px;height:1px;opacity:0" aria-hidden="true">
      <input name="nombre" placeholder="Tu nombre" maxlength="80" autocomplete="name">
      <input name="email" type="email" placeholder="Tu email (aquí te llega el recurso)" required maxlength="160" autocomplete="email" autocapitalize="none">
      <button type="submit" id="mbtn">Enviármelo ahora</button>
    </form>
    <p class="msg" id="mmsg" aria-live="polite"></p>
    <p class="legal">Te enviaremos este recurso y, si encaja, cómo ${esc(client_name || "content.fuel")} puede ayudarte con tu contenido. Nada de spam. <a href="/privacidad">cómo tratamos tus datos</a>.</p>
  </div>
  <script>
    (function () {
      var qs = new URLSearchParams(location.search);
      var form = document.getElementById('mform');
      var msg = document.getElementById('mmsg');
      var btn = document.getElementById('mbtn');
      form.addEventListener('submit', async function (ev) {
        ev.preventDefault();
        var email = form.email.value.trim();
        if (!email) return;
        btn.disabled = true; msg.className = 'msg'; msg.textContent = 'Preparando tu recurso…';
        try {
          var r = await fetch('/api/m/descarga', { method: 'POST', headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
              slug: form.dataset.slug, email: email, nombre: form.nombre.value.trim(), web: form.web ? form.web.value : '',
              utm_campaign: qs.get('utm_campaign') || '', utm_content: qs.get('utm_content') || '',
              del: qs.get('del') || ''
            }) });
          var d = await r.json().catch(function () { return {}; });
          if (!r.ok || !d.url) throw new Error(d.error || 'No se pudo enviar');
          if (window.fbq) fbq('track', 'Lead');
          if (window.gtag) gtag('event', 'magnet_download', { campaign: qs.get('utm_campaign') || '', content: qs.get('utm_content') || '' });
          msg.className = 'msg ok';
          msg.textContent = '¡Listo! Tu descarga empieza ahora.';
          form.style.display = 'none';
          setTimeout(function () { location.href = d.url; }, 900);
        } catch (e) {
          btn.disabled = false;
          msg.className = 'msg bad';
          msg.textContent = e.message || 'No se pudo enviar: inténtalo de nuevo.';
        }
      });
    })();
  </script>
</body></html>`;
}