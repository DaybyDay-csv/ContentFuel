// pages-admin.js — Panel interno: clientes · ficha editable · plan mensual en tabla editable · métricas · drops
//                    · atribución (form crear link con UTM del vídeo + tablas LINKS/WINNERS)
import { BRAND_CSS, LOGO_SVG, STAGE_LABELS, STATUS_LABELS, ico, ICO_RUNTIME } from "./brand.js";

// Sello Hallmark local: la regla 20 exige que abra el <style>, antes de BRAND_CSS.
// Se copia el esqueleto de head() de brand.js (brand.js no se toca). La copia de BRAND_CSS pasa sus
// tres font-family literales a var(--fuente), declarada aquí (regla 48), y añade el overflow-x: clip de
// html y body (regla 34) en la regla que ya los toca, para que también cubra la página de login.
const ADMIN_BRAND_CSS = BRAND_CSS
  .replace(/:root\{/, ":root{--fuente:Inter,Arial,sans-serif;")
  .replace("html,body{background:", "html,body{overflow-x:clip;background:")
  .replaceAll("font-family:Inter,Arial,sans-serif;", "font-family:var(--fuente);");
const ADMIN_STAMP = `/* Hallmark · app screen admin · tokens de marca compartidos (brand.js) intactos · posture: restrained */
/* Crítica: el chrome hereda Inter y la paleta del canon; el papel de página, los estados y la columna sticky son lo propio de esta pantalla. */
`;
function adminHead(title, extraCss = "", meta = "") {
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

<style>${ADMIN_STAMP}${ADMIN_BRAND_CSS}${extraCss}</style>
</head>`;
}

const ADMIN_CSS = `
  :root{--papel:#FFFCF5;--fila-nueva:#E1E9DB;--fondo-error:#F4E9DD;--naranja:#C2622A;--pond-fuerte:#1D4ED8;--pond-medio-fuerte:#60A5FA;--pond-medio:#22C55E;--pond-flojo:#F97316;--pond-tinta:#0F172A;}
  body{min-height:100vh;}
  .wrap{max-width:1460px;margin:0 auto;padding:36px 24px 90px;}
  header.top{max-width:1460px;margin:0 auto;padding:22px 24px 0;display:flex;align-items:center;gap:12px;flex-wrap:wrap;}
  header.top .brand{display:flex;align-items:center;gap:10px;color:var(--tinta);}
  header.top .brand span{font-size:12px;font-weight:600;}
  header.top a{margin-left:auto;font-size:12px;color:var(--gris);text-decoration:none;border-bottom:1px solid var(--linea);}
  header.top a.brand{margin-left:0;color:var(--tinta);border-bottom:none;text-decoration:none;}
  header.top a.brand:hover span{text-decoration:underline;}
  .shell{display:grid;grid-template-columns:224px minmax(0,1fr);gap:28px;max-width:1460px;margin:0 auto;padding:8px 24px 0;}
  .shell .wrap{max-width:none;margin:0;padding:24px 0 90px;min-width:0;}
  .side{position:sticky;top:12px;align-self:start;display:flex;flex-direction:column;gap:2px;padding:16px 0 24px;border-right:1px solid var(--arb-linea);min-height:calc(100vh - 120px);}
  .side a{display:flex;align-items:center;gap:8px;padding:8px 12px 8px 10px;border-radius:8px;font-size:13px;color:var(--gris);text-decoration:none;}
  .side a:hover{background:var(--arb-carta);color:var(--tinta);}
  .side a[aria-current="page"]{background:var(--arb-carta);color:var(--tinta);font-weight:600;}
  .side a:focus-visible{outline:2px solid var(--tinta);outline-offset:-2px;}
  .side svg{flex:none;opacity:.75;}
  @media (max-width:900px){
    .shell{grid-template-columns:1fr;gap:0;padding:0 16px;}
    .shell .wrap{padding:16px 0 80px;}
    .side{position:static;flex-direction:row;align-items:center;min-height:auto;overflow-x:auto;border-right:0;border-bottom:1px solid var(--arb-linea);padding:8px 0;gap:4px;}
    .side a{white-space:nowrap;border-radius:8px 8px 0 0;}
    .side a[aria-current="page"]{}
  }
  h1{font-size:30px;font-weight:400;margin:18px 0 6px;}
  .sub{font-size:11px;color:var(--gris);}
  section{border:1.5px solid var(--tinta);border-radius:12px;background:var(--papel);padding:24px 26px;margin-top:24px;}
  section h2{font-size:13px;font-weight:600;margin-bottom:16px;}
  table{width:100%;border-collapse:collapse;font-size:14.5px;}
  th{font-size:9.5px;font-weight:600;color:var(--gris);text-align:left;padding:0 10px 8px 0;border-bottom:1px solid var(--linea);white-space:nowrap;}
  td{padding:9px 10px 9px 0;border-bottom:1px solid var(--linea);vertical-align:top;}
  tr:last-child td{border-bottom:none;}
  label{display:block;font-size:9.5px;font-weight:600;color:var(--gris);margin:0 0 5px;}
  input,select,textarea{width:100%;padding:10px 12px;border:1px solid var(--linea);border-radius:8px;background:var(--crema);font-size:14.5px;}
  textarea{font-size:12.5px;line-height:1.55;min-height:190px;resize:vertical;}
  textarea.f{min-height:40px;font-weight:400;font-size:14.5px;line-height:1.5;}
  .row{display:grid;gap:12px;}
  .row.c4{grid-template-columns:1fr 1fr 1fr 1.4fr;}
  .row.c3{grid-template-columns:1fr 1fr 1fr;}
  .fichagrid{display:grid;grid-template-columns:1fr 1fr;gap:14px;}
  .btn{padding:11px 18px;border:none;border-radius:8px;background:var(--tinta);color:var(--crema);font-size:13px;font-weight:600;}
  .btn:disabled{opacity:.55;cursor:not-allowed;background:var(--piedra);}
  .btn.sec{background:transparent;color:var(--tinta);border:1px solid var(--tinta);}
  .btn.mini{padding:6px 10px;font-size:9.5px;border-radius:6px;}
  .linkbtn{background:none;border:none;padding:0;font-family:inherit;font-size:inherit;color:var(--tinta);text-decoration:underline;text-underline-offset:3px;cursor:pointer;text-align:left;}
  .fb{font-size:12px;margin-top:10px;min-height:16px;}
  .fb.ok{color:var(--esmeralda);} .fb.bad{color:var(--rojo);}
  .hint{font-size:10.5px;color:var(--gris-suave);margin-top:8px;}
  .mb{margin-bottom:14px;}
  .tipochip{display:inline-block;font-size:9px;font-weight:700;border:1.5px solid;border-radius:4px;padding:3px 7px;}
  /* dropzone de ficheros (biblioteca de lead magnets + transcript del onboarding): contenedor VISIBLE
     con estado hover/over, sin esto el drag&drop se suelta «a la nada» (bug 05-11) */
  .drop{margin-top:6px;border:1.5px dashed var(--gris);border-radius:12px;padding:30px 20px;text-align:center;color:var(--gris);background:var(--crema);transition:border-color .15s,color .15s,background-color .15s;cursor:pointer;min-height:110px;display:flex;flex-direction:column;justify-content:center;gap:6px;}
  .drop:hover{border-color:var(--tinta);color:var(--tinta);}
  .drop.over{border-color:var(--tinta);color:var(--tinta);background:var(--papel);border-style:solid;}
  .drop.filled{border-style:solid;border-color:var(--esmeralda);color:var(--esmeralda);background:var(--papel);}
  .perfilchip{margin-left:auto;font-family:var(--fuente-ui);font-size:11px;font-weight:700;color:var(--tinta);border:1.5px solid var(--tinta);border-radius:999px;padding:6px 12px;background:var(--papel);}
  header.top a{margin-left:14px;}
  .navbig.primaria{border-color:var(--tinta);background:var(--papel);box-shadow:0 1px 0 var(--tinta);}
  .navbig{display:inline-flex;align-items:baseline;gap:10px;background:var(--papel);border:1.5px solid var(--linea);border-radius:10px;padding:14px 18px;font-family:inherit;font-size:13px;font-weight:700;color:var(--tinta);cursor:pointer;text-align:left;}
  .navbig:hover{border-color:var(--tinta);background:var(--papel);}
  .navbig svg{align-self:center;flex:none;}
  .navbig span{font-size:11px;font-weight:500;color:var(--gris);letter-spacing:.02em;}
  .drop .d1{font-size:15px;font-weight:500;display:flex;align-items:center;justify-content:center;gap:8px;}
  .drop .d2{font-size:10px;color:var(--gris);}
  .votoagg{display:inline-block;background:var(--papel);border:1px solid var(--linea);border-radius:999px;padding:5px 12px;margin:0 6px 6px 0;font-size:11.5px;}
  .volver{display:inline-flex;align-items:center;gap:8px;background:none;border:none;font-size:11px;font-weight:600;color:var(--gris);cursor:pointer;padding:0;}
  .volver:hover{color:var(--tinta);}
  .cabeceracliente{display:flex;align-items:baseline;gap:16px;flex-wrap:wrap;margin-top:14px;}
  .cabeceracliente .n{font-size:34px;font-weight:500;}
  .cabeceracliente .m{font-size:11px;color:var(--gris);}
  /* Ficha por áreas (2026-10-09): cabecera con estado real + tabs accionables */
  .fichahead{display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap;margin-top:14px;}
  .fichahead .n{font-size:30px;font-weight:500;}
  .fichahead .m{font-size:11px;color:var(--gris);}
  .fichahead .fh-right{display:flex;align-items:center;gap:10px;flex-wrap:wrap;}
  .tabsficha{display:flex;gap:4px;flex-wrap:wrap;border-bottom:1px solid var(--linea);margin:16px 0 20px;}
  .tabf{font-size:11px;font-weight:700;background:none;border:none;border-bottom:2px solid transparent;color:var(--gris);padding:10px 14px 12px;cursor:pointer;margin-bottom:-1px;}
  .tabf:hover{color:var(--tinta);}
  .tabf.active{color:var(--tinta);border-bottom-color:var(--tinta);}
  .tabf .badge{margin-left:7px;}
  .badge{display:inline-block;font-size:9px;font-weight:700;border:1.5px solid var(--gris);border-radius:9px;padding:2px 8px;color:var(--gris);vertical-align:1px;}
  .badge.ok{border-color:var(--esmeralda);color:var(--esmeralda);}
  .badge.warn{border-color:var(--oro);color:var(--oro);}
  .badge.err{border-color:var(--rojo);color:var(--rojo);}
  .tabpane{display:none;}
  .tabpane.active{display:block;}
  details{margin-top:5px;}
  details summary{cursor:pointer;font-size:10.5px;color:var(--gris);padding:3px 0;}
  details summary:hover{color:var(--tinta);}
  tr.fsub td{padding:0 0 10px;border-bottom:1px solid var(--linea);}
  tr.fsub .razgrid{margin-top:4px;}
  .totales{display:flex;gap:30px;flex-wrap:wrap;}
  .totales .t .n{font-size:28px;font-weight:500;}
  .totales .t .k{font-size:9.5px;color:var(--gris);margin-top:2px;}
  .top3{margin-top:16px;border-top:1px solid var(--linea);padding-top:12px;font-size:14px;}
  .top3 .i{font-size:10px;color:var(--gris);margin-right:8px;}
  .rend{font-size:11px;color:var(--gris);white-space:nowrap;}
  select.mini{width:auto;padding:6px 8px;font-size:12px;}
  .accionesplan{display:flex;gap:10px;align-items:center;margin-bottom:12px;}
  .accionesplan .spacer{margin-left:auto;font-size:10px;color:var(--gris-suave);}
  /* ---- referentes del nicho (T3.1/T3.2: propuesta del agente → validación humana) ---- */
  .refbadge{display:inline-block;background:var(--hueso);border:1px solid var(--tinta);border-radius:4px;padding:2px 6px;font-size:9px;font-weight:700;margin-left:8px;white-space:nowrap;}
  .refcard{display:grid;grid-template-columns:auto minmax(140px,1fr) minmax(140px,1fr) auto;gap:8px;align-items:center;margin-bottom:8px;}
  .refcard input{padding:8px 10px;}
  .refrazon{grid-column:1 / -1;}
  .refdel{background:none;border:none;color:var(--rojo);font-size:15px;cursor:pointer;padding:4px 8px;line-height:1;}
  .refitem{font-size:15px;margin-bottom:7px;}
  .refitem .tipochip{margin-right:8px;}
  .reflink{color:var(--tinta);text-decoration:none;border-bottom:1px solid var(--linea);}
  /* ---- tabla editable del plan ---- */
  .scrollx{overflow-x:auto;border:1px solid var(--linea);border-radius:10px;}
  .tabla-c{table-layout:fixed;width:100%;min-width:1180px;}
  .tabla-c th{background:var(--papel);padding:10px 6px 8px 0;}
  .tabla-c td{padding:3px 5px;border-bottom:1px solid var(--linea);vertical-align:top;}
  .tabla-c th:first-child,.tabla-c td:first-child{position:sticky;left:0;background:var(--papel);z-index:1;}
  .tabla-c tr.dirty td:first-child{background:var(--hueso);}
  .tabla-c tr.nueva td:first-child{background:var(--fila-nueva);}
  .tabla-c tr:last-child td{border-bottom:none;}
  .tabla-c input,.tabla-c textarea,.tabla-c select{width:100%;border:1px solid transparent;background:transparent;padding:7px 6px;border-radius:6px;font-size:13.5px;}
  .tabla-c input:focus,.tabla-c textarea:focus,.tabla-c select:focus{background:var(--papel);border-color:var(--tinta);outline:2px solid var(--oro);outline-offset:-1px;}
  .tabla-c textarea{font-size:12px;line-height:1.5;}
  .tabla-c .c-tit input{font-weight:400;font-size:14px;}
  .tabla-c .c-why textarea{font-weight:400;font-size:13.5px;line-height:1.45;}
  .tabla-c select{font-size:11px;}
  .tabla-c tr.dirty{background:var(--hueso);box-shadow:inset 3px 0 0 var(--oro);}
  .tabla-c tr.nueva{background:var(--fila-nueva);box-shadow:inset 3px 0 0 var(--esmeralda);}
  .tabla-c td.vacia{padding:16px;color:var(--gris);text-align:center;font-style:italic;}
  /* ---- forense: fichas por pieza publicada ---- */
  .fcard{border:1px solid var(--linea);border-radius:10px;padding:16px;margin-bottom:14px;background:var(--papel);}
  .fcard.aprobada{border-color:var(--esmeralda);background:var(--papel);}
  .scoresel{display:grid;grid-template-columns:auto 1fr;gap:14px;margin-top:12px;align-items:stretch;}
  .scorebig{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;border:2px solid;border-radius:12px;padding:14px 22px;min-width:120px;}
  .scorebig .n{font-family:var(--fuente);font-size:44px;font-weight:800;line-height:1;font-variant-numeric:tabular-nums;}
  .scorebig .l{font-size:12px;font-weight:700;}
  .scorebig .k{font-size:10px;color:var(--gris);}
  .scoretasas{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;}
  .scoretasa{border:1px solid var(--linea);border-radius:10px;padding:10px 12px;display:flex;flex-direction:column;gap:2px;background:var(--papel);}
  .scoretasa.lider{border-color:var(--esmeralda);}
  .scoretasa .o{font-size:10px;font-weight:700;color:var(--gris);}
  .scoretasa .n{font-size:12px;font-weight:700;}
  .scoretasa .v{font-size:17px;font-weight:600;font-variant-numeric:tabular-nums;}
  .scoretasa .r{font-size:10.5px;color:var(--gris);font-variant-numeric:tabular-nums;}
  .preanalisis{margin-top:12px;border:1px solid var(--linea);border-left:3px solid var(--oro);border-radius:10px;padding:12px 16px;background:var(--papel);}
  .preanalisis .k{font-size:11px;font-weight:700;color:var(--oro);display:flex;align-items:center;gap:6px;}
  .preanalisis .t{margin-top:6px;font-size:13.5px;line-height:1.55;}
  @media (max-width:800px){.scoresel{grid-template-columns:1fr;}.scoretasas{grid-template-columns:repeat(2,1fr);}}
  .razgrid{display:grid;grid-template-columns:138px minmax(0,1fr) auto;gap:12px;align-items:start;padding:6px 0;border-bottom:1px solid var(--linea);}
  .razgrid:last-of-type{border-bottom:none;}
  .razgrid .rlbl{font-size:9.5px;font-weight:600;color:var(--gris);}
  .vsel{width:auto;padding:5px 8px;font-size:12px;border:1px solid var(--linea);border-radius:6px;background:var(--crema);}
  .metaline{display:flex;gap:6px;align-items:center;flex-wrap:wrap;font-size:12.5px;color:var(--gris);}
  .metaline .sep{color:var(--linea);margin:0 4px;}
  /* ---- centro de mandos: journey de etapas ---- */
  .journey{display:grid;grid-template-columns:repeat(auto-fit,minmax(148px,1fr));gap:8px;margin-top:14px;}
  .etapa{border:1px solid var(--linea);border-radius:10px;padding:9px 11px;background:var(--papel);}
  .etapa.hecha{border-color:var(--esmeralda);}
  .etapa.en_curso{border-color:var(--oro);}
  .etapa.bloqueada{border-style:dashed;border-color:var(--gris);}
  .etapa.error{border-color:var(--rojo);background:var(--fondo-error);}
  .etapa .et-top{display:flex;align-items:center;gap:7px;}
  .etapa .et-dot{display:inline-flex;align-items:center;justify-content:center;width:15px;height:15px;border-radius:50%;color:var(--crema);flex:none;}
  .etapa .et-dot:empty{width:7px;height:7px;}
  .etapa .et-lbl{font-size:10.5px;font-weight:600;color:var(--tinta);}
  .etapa.pendiente .et-lbl{color:var(--gris);}
  .etapa .et-note{font-size:10.5px;color:var(--gris);margin-top:5px;line-height:1.35;}
  .mesaline{display:flex;gap:10px;flex-wrap:wrap;margin-top:14px;}
  .mesaline .resumen{display:inline-flex;align-items:center;gap:7px;background:var(--papel);border:1px solid var(--linea);border-radius:999px;padding:6px 13px;font-size:11.5px;color:var(--tinta);}
  .mesaline .resumen b{font-weight:700;}
  /* ---- mesa de guiones: calendario quincenal (espejo del del cliente) ---- */
  .mesnav{display:flex;align-items:center;justify-content:space-between;margin-bottom:16px;}
  .mesnav .m{font-size:13px;font-weight:600;}
  .mesnav button{background:none;border:1px solid var(--linea);border-radius:8px;padding:10px 16px;font-size:13px;cursor:pointer;}
  .cal{display:grid;grid-template-columns:repeat(7,1fr);gap:7px;}
  .cal .dow{font-size:9.5px;color:var(--gris);text-align:center;padding-bottom:2px;}
  .cal .dia{min-height:96px;border:1px solid var(--linea);border-radius:8px;padding:8px;background:var(--papel);font-size:11px;color:var(--gris);}
  .cal .dia.q2{background:transparent;border-style:dashed;opacity:.75;}
  .cal .dia.out{background:transparent;border-style:dashed;color:var(--gris-suave);}
  .cal .dia.hoy{border:1.5px solid var(--rojo);}
  .cal .pieza{margin-top:6px;font-size:12px;line-height:1.35;color:var(--tinta);border-top:2px solid var(--linea);padding-top:5px;cursor:pointer;}
  .cal .pieza:hover{background:var(--crema);}
  .cal .pieza.sel{background:var(--hueso);outline:1.5px solid var(--tinta);outline-offset:1px;}
  .cal .pieza .dot{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:5px;vertical-align:1px;}
  .cal .pieza .st{display:block;font-size:8.5px;margin-top:3px;}
  .leyenda{display:flex;gap:18px;flex-wrap:wrap;margin-top:16px;font-size:10px;color:var(--gris);}
  .leyenda .dot{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:6px;}
  /* ---- ponderaciones (SPEC-PONDERACIONES-ADMIN · F3): matriz de nicho, pesos y fórmula final ---- */
  /* Colores de la clasificación del contrato §1.1: azul oscuro=fuerte · azul claro=medio-fuerte
     · verde=medio · naranja=flojo (mismos tonos en la leyenda, las casillas y los chips de fila). */
  .pondwrap{overflow-x:auto;border:1px solid var(--linea);border-radius:10px;}
  .pondtable{min-width:880px;}
  .pondtable th{padding:10px 10px 8px 0;}
  .pondtable td{padding:8px 10px 8px 0;}
  .pondcel{display:block;font-size:12px;line-height:1.45;border-radius:8px;padding:7px 9px;max-width:360px;}
  .pondcel b{font-weight:600;}
  .ponddot{display:inline-block;width:10px;height:10px;border-radius:3px;flex:none;}
  .pondleyenda{display:flex;gap:16px;flex-wrap:wrap;margin:2px 0 10px;font-size:10px;color:var(--gris);}
  .pondpeso{width:86px;padding:7px 8px;font-size:13px;}
  .pondmz{width:110px;padding:8px 10px;font-size:14px;}
  @media (prefers-reduced-motion:reduce){.drop{transition:none;}}
  /* ---- móvil: una columna, secciones con scroll-x para tablas anchas, inputs 16px (sin zoom iOS) ---- */
  @media (max-width:720px){
    .fichagrid{grid-template-columns:1fr;}
    .row.c4{grid-template-columns:1fr;}
    .row.c3{grid-template-columns:1fr;}
    .wrap{padding:18px 14px 70px;}
    header.top{padding:16px 14px 0;}
    section{padding:16px 14px;overflow-x:auto;}
    h1{font-size:28px;margin-top:12px;}
    .cabeceracliente{gap:10px;}
    .cabeceracliente .n{font-size:26px;}
    input,select,textarea{font-size:16px !important;}
    textarea{min-height:120px;}
    .btn{padding:12px 16px;}
    .btn.mini{padding:9px 12px;font-size:10.5px;}
    .accionesplan{flex-wrap:wrap;gap:8px;}
    .accionesplan .spacer{display:none;}
    .refcard{grid-template-columns:1fr;}
    .refdel{justify-self:end;}
    .totales{gap:18px;}
    .totales .t .n{font-size:24px;}
    th{white-space:normal;}
    td{font-size:14px;}
    .rend{white-space:normal;}
    .journey{grid-template-columns:1fr 1fr;}
    .razgrid{grid-template-columns:1fr;gap:4px;}
    .vsel{width:100%;}
    .cal{gap:4px;grid-template-columns:repeat(7,minmax(0,1fr));}
    .cal .dia{min-height:58px;padding:5px;font-size:9.5px;}
    .cal .pieza{font-size:10.5px;overflow:hidden;}
    .cal .pieza .st{display:none;}
  }
  /* ── árbol de setting ───────────────────────────────────────────── */
  :root{--arb-fondo:#FBF8F1;--arb-linea:#E0D7C6;--arb-borde:#C9BEAC;--arb-fin:#F1ECE1;--arb-peligro:#F7E6E2;--arb-tenue:#6F6250;--arb-arista:#CBBFA9;--arb-carta:#FFFDF8;--arb-knob-sombra:rgba(65,51,38,.25);}
  .arb-lienzo{position:relative;overflow:hidden;border:1px solid var(--linea);border-radius:12px;background:var(--arb-fondo);height:620px;cursor:grab;user-select:none;touch-action:none;}
  .arb-capa{position:absolute;left:0;top:0;transform-origin:0 0;will-change:transform;}
  .arb-nodo{position:absolute;box-sizing:border-box;text-align:left;padding:8px 12px;border:1px solid var(--arb-linea);border-radius:10px;background:var(--arb-carta);color:var(--tinta);font:inherit;cursor:pointer;overflow:hidden;}
  .arb-nodo:hover{border-color:var(--arb-borde);}
  .arb-nodo:focus-visible{outline:2px solid var(--tinta);outline-offset:2px;}
  .arb-nodo.sel{border:2px solid var(--tinta);padding:8px 12px;}
  .arb-nodo:active{border-color:var(--tinta);}
  .arb-nodo.esfin{background:var(--arb-fin);}
  .arb-nodo.esderivar{background:var(--arb-peligro);}
  .arb-nodo.huerfano{border-style:dashed;}
  .arb-cab{display:flex;justify-content:space-between;align-items:baseline;gap:4px;}
  .arb-id{font-family:ui-monospace,Menlo,monospace;font-size:9px;color:var(--arb-tenue);}
  .arb-meta{font-size:9px;color:var(--arb-tenue);}
  .arb-int{font-size:11.5px;font-weight:600;line-height:1.2;margin-top:2px;}
  .arb-obj{font-size:9.5px;line-height:1.28;color:var(--arb-tenue);margin-top:2px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;}
  .arb-ramas{margin-top:8px;border-top:1px solid var(--arb-linea);padding-top:4px;display:flex;flex-direction:column;gap:2px;}
  .arb-rama{font-size:9px;line-height:1.25;color:var(--arb-tenue);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
  .arb-rama b{color:var(--tinta);font-weight:600;}
  .arb-rama i{font-style:normal;color:var(--arb-borde);padding:0 4px;}
  .arb-ctrl{position:absolute;right:12px;bottom:12px;display:flex;gap:4px;align-items:center;background:var(--arb-carta);border:1px solid var(--linea);border-radius:8px;padding:4px;}
  /* ── fin árbol ──────────────────────────────────────────────────── */
  /* ── página de setting ──────────────────────────────────────────── */
  .set-page{max-width:1180px;}
  .set-page .set-sub{font-size:12px;color:var(--gris);margin:8px 0 0;max-width:620px;line-height:1.55;}
  .set-head{display:flex;justify-content:space-between;align-items:flex-start;gap:24px;flex-wrap:wrap;padding-bottom:16px;border-bottom:1px solid var(--arb-linea);}
  .set-head h1{font-size:26px;font-weight:400;margin:0;letter-spacing:-.01em;text-wrap:balance;}
  .set-head-actions{display:flex;flex-direction:column;align-items:flex-end;gap:4px;}
  .set-page section{border:1px solid var(--arb-linea);background:var(--papel);padding:20px 24px;border-radius:12px;margin-top:16px;}
  .set-page section>h2{font-size:15px;font-weight:600;margin:0 0 4px;}
  .set-page section>.hint{margin:0 0 12px;}
  .set-page h3{font-size:12px;font-weight:600;margin:16px 0 8px;}
  .set-page .hint{font-size:11px;line-height:1.5;color:var(--gris);}
  .set-page label{font-size:10px;color:var(--arb-tenue);margin-bottom:4px;}
  .set-page input,.set-page select,.set-page textarea{border:1px solid var(--arb-linea);background:var(--arb-carta);border-radius:8px;padding:8px 12px;font-size:13px;}
  .set-page textarea{min-height:84px;line-height:1.5;}
  .set-page .btn{font-size:12px;font-weight:600;padding:8px 16px;border-radius:8px;}
  .set-page .btn:active{transform:translateY(1px);}
  .set-page .btn.sec{background:var(--arb-carta);border:1px solid var(--arb-borde);color:var(--tinta);}
  .set-page table{font-size:13px;}
  .set-page th{font-size:10px;font-weight:500;color:var(--arb-tenue);padding:0 12px 8px 0;border-bottom:1px solid var(--arb-linea);}
  .set-page td{padding:12px 12px 12px 0;border-bottom:1px solid var(--arb-linea);}
  .set-page tr:last-child td{border-bottom:0;}
  .set-tag{display:inline-block;font-size:10px;line-height:1;padding:4px 8px;border-radius:999px;border:1px solid var(--arb-linea);color:var(--arb-tenue);background:var(--arb-carta);}
  .set-tag.on{border-color:var(--tinta);color:var(--tinta);}
  .set-switch{display:inline-flex;align-items:center;gap:8px;border:1px solid var(--arb-borde);background:var(--arb-carta);border-radius:999px;padding:8px 16px 8px 8px;font:inherit;font-size:12px;font-weight:600;color:var(--tinta);cursor:pointer;}
  .set-switch:focus-visible{outline:2px solid var(--tinta);outline-offset:2px;}
  .set-switch .track{width:36px;height:20px;border-radius:999px;background:var(--arb-linea);position:relative;transition:background .15s ease;}
  .set-switch .knob{position:absolute;top:2px;left:2px;width:16px;height:16px;border-radius:50%;background:var(--arb-carta);box-shadow:0 1px 2px var(--arb-knob-sombra);transition:transform .15s ease;}
  .set-switch[aria-pressed="true"] .track{background:var(--tinta);}
  .set-switch[aria-pressed="true"] .knob{transform:translateX(16px);}
  @media (prefers-reduced-motion: reduce){.set-switch .track,.set-switch .knob{transition:none;}}
  .set-empty{border:1px dashed var(--arb-borde);border-radius:10px;padding:16px;text-align:center;color:var(--arb-tenue);font-size:12px;background:var(--arb-carta);}
  .set-new{margin-top:16px;padding:16px;border:1px dashed var(--arb-borde);border-radius:10px;background:var(--arb-carta);}
  .set-nodo-edit{margin-top:16px;padding:16px;border:1px solid var(--arb-linea);border-radius:12px;background:var(--arb-carta);}
  .set-page .row.c2{grid-template-columns:1fr 1fr;}
  .set-compact{padding:16px 24px;}
  .set-chat{display:flex;flex-direction:column;gap:8px;padding:12px;max-height:420px;overflow:auto;background:var(--arb-carta);border:1px solid var(--arb-linea);border-radius:10px;}
  .set-bubble{max-width:80%;padding:8px 12px;border-radius:12px;font-size:13px;line-height:1.4;}
  .set-bubble.in{align-self:flex-start;background:var(--papel);border:1px solid var(--arb-linea);}
  .set-bubble.out{align-self:flex-end;background:var(--tinta);color:var(--crema);}
  .set-bubble .set-bubble-tools{margin-top:4px;font-size:10px;opacity:.85;}
  .set-bubble .set-bubble-tools button{background:none;border:0;padding:0;color:inherit;text-decoration:underline;cursor:pointer;font:inherit;}
  .set-datos{padding:12px;border:1px solid var(--arb-linea);border-radius:10px;background:var(--arb-carta);font-size:11px;color:var(--arb-tenue);}
  .set-datos pre{white-space:pre-wrap;margin:8px 0 0;font-family:inherit;color:var(--tinta);}
  @media (max-width:900px){
    .shell{grid-template-columns:1fr;gap:0;padding:0 16px;}
    .shell .wrap{padding:16px 0 80px;}
    .side{position:static;flex-direction:row;align-items:center;min-height:auto;overflow-x:auto;border-right:0;border-bottom:1px solid var(--arb-linea);padding:8px 0;gap:4px;}
    .side a{white-space:nowrap;border-radius:8px 8px 0 0;}
    .set-page{max-width:none;}
    .set-page section{padding:16px;overflow-x:auto;}
    .set-page .row.c2,.set-page .row.c3,.set-page .row.c4{grid-template-columns:1fr;}
    .set-head h1{font-size:22px;}
  }
  /* ── fin página de setting ──────────────────────────────────────── */
`;

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const FICHA = [
  ["nicho", "Nicho", true],
  ["voz", "Tono / voz del contenido", true],
  ["diferenciador", "Principal diferenciador", true],
  ["historia", "Historia única", true],
  ["preferencias", "Preferencias de contenido y formatos", true],
  ["experiencia", "Experiencia personal: qué le ha funcionado", true],
  ["canales", "Sus redes (IG / YouTube), de aquí sale el análisis de SU contenido", false],
  ["strategy", "Estrategia del mes", true],
  ["contacto", "Contacto (wa.me / mailto)", false],
  ["notas", "Notas internas", true],
];

export function adminLoginPage() {
  return `${adminHead("Admin · content.fuel")}<body>
  <main style="min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:22px;padding:24px;">
    <div style="color:var(--tinta)">${LOGO_SVG}</div>
    <h1 style="font-weight:400;font-size:30px;">Panel interno</h1>
    <form id="f" style="display:flex;gap:10px;width:min(320px,100%);">
      <input name="code" placeholder="Código de acceso" required autocomplete="off" style="flex:1;min-width:0;padding:12px;border:1px solid var(--linea);border-radius:8px;font-size:16px;">
      <button style="padding:12px 16px;border:none;border-radius:8px;background:var(--tinta);color:var(--crema);font-size:13px;font-weight:600;">Entrar</button>
    </form>
    <p id="e" style="color:var(--rojo);font-size:14px;min-height:18px;"></p>
  </main>
  <script>
    f.addEventListener('submit', async (ev) => { ev.preventDefault();
      const r = await fetch('/api/admin/login', {method:'POST', headers:{'content-type':'application/json'}, body: JSON.stringify({code: f.code.value})});
      if (r.ok) location.reload(); else e.textContent = 'Código incorrecto';
    });
  </script></body></html>`;
}

export function adminPage() {
  return `${adminHead("Admin · content.fuel", ADMIN_CSS)}<body>
  <header class="top">
    <a class="brand" href="#" id="brandhome" title="Volver al panel">${LOGO_SVG}<span>content.fuel (panel)</span></a>
    <span id="perfilchip" class="perfilchip"></span>
    <a href="#" id="salir">Salir</a>
  </header>
  <div class="shell">
    <aside class="side" aria-label="Secciones del panel">
      <a href="#" data-side="panel">${ico("grafico", 16)} Panel</a>
      <a href="#setting" data-side="setting">${ico("magnet", 16)} Agente de setting</a>
      <a href="#mesa" data-side="mesa">${ico("check", 16)} Mesa de guiones</a>
      <a href="#campanas" data-side="campanas">${ico("rayo", 16)} Lead Magnets</a>
      <a href="#atribucion" data-side="atribucion">${ico("tarjeta", 16)} Atribución</a>
      <a href="#forense" data-side="forense">${ico("ojo", 16)} Forense</a>
      <a href="#stripe" data-side="stripe">${ico("tarjeta", 16)} Stripe</a>
    </aside>
    <div class="wrap">
      <div id="view"></div>
    </div>
  </div>
  <script>
  (function(){
    const $ = (s) => document.querySelector(s);
    const esc = ${esc.toString()};
    ${ICO_RUNTIME}
    const STAGE = ${JSON.stringify(STAGE_LABELS)};
    const STATUS = ${JSON.stringify(STATUS_LABELS)};
    const TIERS = { plan: 'PLAN', produccion: 'PRODUCCIÓN', full: 'FULL' };
    const LEAD_EST = { recibida: 'RECIBIDA', atendida: 'ATENDIDA', call_venta: 'CALL DE VENTA', confirmado: 'CONFIRMADO', cliente: 'CLIENTE' };
    const FORMATOS = { reel: 'REEL', story: 'STORY', short: 'SHORT', tiktok: 'TIKTOK', linkedin: 'LINKEDIN', carrusel: 'CARRUSEL', yt_long: 'YT LARGO' };
    // P2 pipeline de análisis: etiqueta legible por estado (máquina de estados en clients.pipeline_status)
    // Rama YouTube largo (F1/F2): yt_recoleccion → yt_redaccion → plan_propuesto (mismo runner).
    const PIPELINE = { '': 'sin iniciar', ficha: 'completando ficha (agente)', referentes: 'buscando referentes (agente)', recoleccion: 'recolectando material', informe: 'informando nicho', forense_cliente: 'desglosando sus vídeos (forense de cliente)', perfil: 'analizando perfil', playbook: 'playbook', estrategia: 'estrategia', ponderaciones: 'ponderando (propuesta por confirmar)', redaccion: 'redactando', yt_recoleccion: 'investigando YouTube (playbook YT)', yt_redaccion: 'redactando YouTube largo', plan_propuesto: 'plan propuesto, revisar en Plan mensual' };
    const PIPE_ACTIVO = ['ficha', 'referentes', 'recoleccion', 'informe', 'forense_cliente', 'perfil', 'playbook', 'estrategia', 'ponderaciones', 'redaccion', 'yt_recoleccion', 'yt_redaccion'];
    const MEDIOS_BASE = ['Instagram', 'TikTok', 'YouTube', 'LinkedIn'];
    const FICHA = ${JSON.stringify(FICHA)};
    // P2 Stripe: planes del catálogo (orden de presentación) y etiqueta legible
    const PLAN_ORDEN = ['3m', '6m', '12m', 'monthly'];
    const PLAN_LBL = { '3m': 'Trimestral, 2.997 €', '6m': 'Semestral, 5.390 €', '12m': 'Anual, 10.190 €', monthly: 'Mensual, 999 €/mes' };
    const fmtK = (n) => n >= 1000 ? (n/1000).toFixed(1).replace('.', ',') + 'k' : String(n ?? 0);
    const mb = (b) => b ? (b / 1048576).toFixed(1) + ' MB' : '—';
    const S = { view: 'panel', cid: null, D: null, clients: [], drops: [], dirty: {}, newRows: [], nid: 0, lid: null, lead: null, verConvertidas: false, attr: null, stripe: null, mesa: null, mandos: null, forense: null, set: null, bandeja: null };

    async function api(path, opts) {
      if (typeof path !== 'string' || path.charAt(0) !== '/' || path.indexOf('//') !== -1) throw new Error('Ruta no permitida');
      const r = await fetch(path, opts);
      if (r.status === 401) { location.href = '/admin'; throw new Error('auth'); }
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || 'Error');
      return d;
    }
    function fb(id, msg, ok) { const el = $(id); if (el) { el.textContent = msg; el.className = 'fb ' + (ok ? 'ok' : 'bad'); } }
    function muestraDetalleHtml(m) {
      const inputs = m.inputs || {};
      const etiquetas = { perfil: 'Perfil público', oferta: 'Oferta', audiencia: 'Audiencia', objetivo: 'Objetivo', cta: 'CTA actual', preguntas: 'Preguntas de la audiencia', referentes: 'Referentes', grabacion: 'Cómo graba', probado: 'Qué ha probado' };
      const datos = Object.keys(etiquetas).map((k) =>
        '<div style="margin-bottom:10px;"><b>' + etiquetas[k] + '</b><p style="white-space:pre-wrap;color:var(--gris);">' + esc(inputs[k] || '—') + '</p></div>'
      ).join('');
      const lista = ['lista_para_enviar', 'enviada'].includes(m.estado);
      const url = location.origin + '/muestra/' + m.token;
      return '<div style="margin-top:18px;padding:18px;border:1px solid var(--linea);border-radius:12px;">' +
        '<div class="row" style="align-items:flex-start;"><div><h3 style="margin:0 0 4px;">Muestra de ' + esc(m.nombre) + '</h3><p class="hint">' + esc(m.email) + ' · ' + esc(m.marca) + ' · ' + esc(m.estado) + '</p></div><span class="sp"></span><button class="btn sec mini" id="mr_cerrar" type="button">Cerrar</button></div>' +
        '<div class="row c4" style="margin-top:16px;align-items:flex-start;"><div><h4>Datos del formulario</h4>' + datos + '</div>' +
        '<div style="grid-column:span 3;"><label for="mr_resultado">Resultado JSON · playbook + 7 guiones</label><textarea id="mr_resultado" class="mono" style="min-height:360px;font-size:12px;white-space:pre;">' + esc(JSON.stringify(m.resultado || {}, null, 2)) + '</textarea>' +
        '<p class="hint">5 temas · 5 hooks · 3 CTAs · hueco · 7 guiones con fase/título/hook/promesa/desarrollo/payoff/CTA · diferente · faltan.</p></div></div>' +
        '<div style="margin-top:14px;"><label for="mr_notas">Notas internas</label><textarea id="mr_notas" style="min-height:70px;">' + esc(m.notas || '') + '</textarea></div>' +
        '<div class="row" style="margin-top:14px;"><button class="btn sec" id="mr_generar" type="button">Generar borrador con el motor</button><button class="btn sec" id="mr_guardar" type="button">Guardar borrador</button><button class="btn" id="mr_lista" type="button">Marcar lista para enviar</button></div>' +
        '<div class="row" style="margin-top:12px;"><button class="btn sec" id="mr_copiar" type="button"' + (lista ? '' : ' disabled') + '>Copiar enlace</button><button class="btn" id="mr_enviar" type="button"' + (lista && !m.email_enviado ? '' : ' disabled') + '>Enviar por email</button><button class="btn sec" id="mr_manual" type="button">Marcar entrega manual</button>' + (lista ? '<a class="btn sec" href="' + esc(url) + '" target="_blank" rel="noopener">Abrir entrega</a>' : '') + '</div>' +
        '<p class="hint">Enlace: <span class="mono">' + esc(url) + '</span><br>Email: ' + (m.email_enviado ? 'enviado' : 'no enviado') + ' · Manual: ' + (m.entregado_manual ? 'sí' : 'no') + ' · Revisor: ' + esc(m.revisor || '—') + '</p>' +
        '<div class="fb" id="mr_fb" aria-live="polite"></div></div>';
    }
    function actualizarMuestraLocal(m) {
      S.muestraDetalle = m;
      const lista = S.funnel && S.funnel.muestras || [];
      const pos = lista.findIndex((x) => x.id === m.id);
      if (pos !== -1) lista[pos] = { ...lista[pos], ...m, inputs: undefined, resultado: undefined };
      renderFunnel();
    }
    async function copiarTexto(texto) {
      if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(texto);
      const area = document.createElement('textarea');
      area.value = texto; area.style.position = 'fixed'; area.style.opacity = '0';
      document.body.appendChild(area); area.select(); document.execCommand('copy'); area.remove();
    }
    function cablearMuestraDetalle() {
      const m = S.muestraDetalle;
      if (!m || !$('#mr_resultado')) return;
      const aviso = (msg, ok) => fb('#mr_fb', msg, !!ok);
      const payload = () => {
        let resultado;
        try { resultado = JSON.parse($('#mr_resultado').value); } catch (_) { throw new Error('El resultado no es JSON válido'); }
        return { resultado, notas: $('#mr_notas').value };
      };
      const guardar = async (extra) => {
        const body = Object.assign(payload(), extra || {});
        const r = await api('/api/admin/muestra/' + m.id, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
        actualizarMuestraLocal(r.muestra);
        fb('#mr_fb', 'Guardado.', true);
      };
      $('#mr_cerrar').onclick = () => { S.muestraDetalle = null; renderFunnel(); };
      $('#mr_guardar').onclick = async () => { try { await guardar(m.estado === 'recibida' ? { estado: 'en_revision' } : {}); } catch (e) { aviso(e.message); } };
      $('#mr_lista').onclick = async () => { try { await guardar({ estado: 'lista_para_enviar' }); } catch (e) { aviso(e.message); } };
      $('#mr_generar').onclick = async () => {
        const b = $('#mr_generar'); b.disabled = true; b.textContent = 'Generando borrador…';
        try {
          const r = await api('/api/admin/muestra/' + m.id + '/generar', { method: 'POST' });
          actualizarMuestraLocal(r.muestra);
          fb('#mr_fb', r.incompleta ? 'Borrador guardado, pero está incompleto: revísalo antes de marcarlo listo.' : 'Borrador generado. Revísalo antes de marcarlo listo.', true);
        } catch (e) { b.disabled = false; b.textContent = 'Generar borrador con el motor'; aviso(e.message); }
      };
      $('#mr_copiar').onclick = async () => {
        try { await copiarTexto(location.origin + '/muestra/' + m.token); aviso('Enlace copiado.', true); } catch (e) { aviso('No se pudo copiar el enlace'); }
      };
      $('#mr_enviar').onclick = async () => {
        if (!window.confirm('¿Enviar la muestra revisada a ' + m.email + '?')) return;
        try {
          const r = await api('/api/admin/muestra/' + m.id + '/enviar', { method: 'POST' });
          actualizarMuestraLocal(r.muestra); fb('#mr_fb', 'Muestra enviada por email.', true);
        } catch (e) { aviso(e.message); }
      };
      $('#mr_manual').onclick = async () => { try { await guardar({ estado: 'enviada', entregado_manual: true }); } catch (e) { aviso(e.message); } };
    }
    function renderFunnel() {
      const box = $('#tfunnel');
      if (!box) return;
      const d = S.funnel || { quiz: [], muestras: [] };
      const quizRows = (d.quiz || []).map((q) =>
        '<tr><td>' + esc(q.created_at) + '</td><td>' + esc(q.debil || '—') + '</td><td>' + esc(q.email || '—') + '</td><td>' + esc(q.utm_campaign || '') + '</td></tr>'
      ).join('');
      const muestraRows = (d.muestras || []).map((m) =>
        '<tr><td>' + esc(m.created_at) + '</td><td>' + esc(m.nombre) + '</td><td>' + esc(m.email) + '</td><td>' + esc(m.estado) + '</td><td>' + (m.email_enviado ? 'sí' : 'no') + '</td><td><button class="btn sec mini" data-mid="' + m.id + '">Revisar</button></td></tr>'
      ).join('');
      box.innerHTML =
        '<div class="fb" id="funnel_fb"></div><h3 style="font-size:14px;margin-top:0;">Quiz de 7 eslabones</h3>' +
        (quizRows ? '<table><tr><th>Fecha</th><th>Eslabón débil</th><th>Email</th><th>Campaña</th></tr>' + quizRows + '</table>' : '<p style="color:var(--gris);">Sin respuestas aún.</p>') +
        '<h3 style="font-size:14px;margin-top:20px;">Muestras de 7 guiones</h3>' +
        (muestraRows ? '<table><tr><th>Fecha</th><th>Nombre</th><th>Email</th><th>Estado</th><th>Email enviado</th><th></th></tr>' + muestraRows + '</table>' : '<p style="color:var(--gris);">Sin muestras aún.</p>') +
        '<div id="muestraDetalle">' + (S.muestraDetalle ? muestraDetalleHtml(S.muestraDetalle) : '') + '</div>';
      box.querySelectorAll('[data-mid]').forEach((b) => {
        b.onclick = async () => {
          try {
            const r = await api('/api/admin/muestra/' + Number(b.dataset.mid));
            S.muestraDetalle = r.muestra; renderFunnel();
            const detalle = $('#muestraDetalle');
            if (detalle) detalle.scrollIntoView({ block: 'start' });
          } catch (e) { fb('#funnel_fb', e.message || 'No se pudo abrir la muestra'); }
        };
      });
      cablearMuestraDetalle();
    }

    // ================= VISTA PANEL =================
    // Perfiles del panel (tour 06-11): todos ven TODOS los apartados; cada uno tiene su zona
    // arriba, su título y sus secciones ordenadas. Pablo = panel completo tal cual.
    const PERFILES = {
      pablo: { nombre: 'Pablo', rol: 'gestión', titulo: 'Operación diaria', sub: 'clientes · fichas · planes · estados · métricas · drops', zona: 'Accesos rápidos', orden: ['setting', 'mesa', 'camp', 'attr', 'forense', 'stripe'], primarias: 0, secciones: ['funnel', 'buzon', 'leads', 'clientes', 'plan', 'drops'] },
      ana: { nombre: 'Ana', rol: 'venta', titulo: 'Tu zona, Ana', sub: 'agente de setting para cualificar por DM · campañas con sus aperturas y follow-ups · atribución de qué kw renta', zona: 'Tu zona de venta', orden: ['setting', 'camp', 'forense', 'attr', 'mesa', 'stripe'], primarias: 2, secciones: ['funnel', 'leads', 'buzon', 'clientes', 'plan', 'drops'] },
      miguel: { nombre: 'Miguel', rol: 'producción', titulo: 'Tu zona, Miguel', sub: 'mesa de guiones para el feedback de edición · fichas y drops para la producción · lead magnets y sus DMs del CTA', zona: 'Tu zona de producción', orden: ['mesa', 'camp', 'attr', 'forense', 'stripe'], primarias: 1, secciones: ['clientes', 'funnel', 'drops', 'buzon', 'leads', 'plan'] },
    };
    const NAV_DEFS = {
      setting: ['magnet', 'Agente de setting', 'cualifica por DM con el árbol de Ana'],
      mesa: ['check', 'Mesa de guiones', 'la quincena propuesta, pieza a pieza'],
      camp: ['grafico', 'Lead Magnets', 'keywords IG, recursos y DMs'],
      attr: ['rayo', 'Atribución', 'links con UTM y winners'],
      forense: ['ojo', 'Forense', 'top performers y loop de aprendizaje'],
      stripe: ['tarjeta', 'Stripe', 'setup y links'],
    };
    async function cargarPanel() {
      try { S.perfil = (await api('/api/admin/profile')).perfil; } catch (_) { S.perfil = 'pablo'; }
      const P = PERFILES[S.perfil] || PERFILES.pablo;
      const chip = $('#perfilchip');
      if (chip) chip.textContent = P.nombre + ' · ' + P.rol;
      const d = await api('/api/admin/overview');
      S.clients = d.clients || []; S.drops = d.drops || [];
      try { S.inbox = await api('/api/admin/inbox'); } catch (_) { S.inbox = { reports: [], votos: [] }; }
      try { S.funnel = await api('/api/admin/funnel'); } catch (_) { S.funnel = { quiz: [], muestras: [] }; }
      renderPanel();
    }
    function renderPanel() {
      const P = PERFILES[S.perfil] || PERFILES.pablo;
      const navBtn = (k) => {
        const d = NAV_DEFS[k];
        const prim = P.orden.indexOf(k) < P.primarias ? ' primaria' : '';
        return '<button class="navbig' + prim + '" id="nav' + k + '">' + ico(d[0], 18) + ' ' + d[1] + '<span>' + d[2] + '</span></button>';
      };
      // secciones (variables para poder ordenarlas por perfil; el cableado va por ID y no cambia)
      const SEC = {};
      SEC.funnel =
        '<section><h2>Lead magnets propios (VSL / quiz / muestra)</h2>' +
          '<div id="tfunnel"><p style="color:var(--gris);">Cargando…</p></div></section>';
      SEC.buzon =
        '<section><h2>Buzón de feedback</h2><div id="tbuzon"></div></section>';
      SEC.leads =
        '<section><h2>Solicitudes de llamada (formulario + manual)</h2>' +
          '<div style="margin-bottom:14px;"><button class="btn sec mini" id="l_new">+ Nueva solicitud (manual)</button>' +
          '<span class="hint" style="margin-left:12px;">Para cuando Ana te pase un contacto directamente.</span></div>' +
          '<div id="l_form" style="display:none;margin:6px 0 18px;padding:16px;border:1px dashed var(--linea);border-radius:10px;">' +
            '<div class="row c4 mb">' +
              '<div><label>Nombre</label><input id="ln_nombre" placeholder="Nombre y apellido"></div>' +
              '<div><label>Email</label><input id="ln_email" type="email" placeholder="email@..."></div>' +
              '<div><label>Teléfono / WhatsApp</label><input id="ln_tel" placeholder="+34 ..."></div>' +
              '<div><label>Instagram</label><input id="ln_ig" placeholder="@cuenta"></div></div>' +
            '<div class="mb"><label>Marca / nicho</label><input id="ln_marca" placeholder="Qué marca y en qué nicho"></div>' +
            '<div class="mb"><label>Mensaje / contexto (lo que contó Ana)</label><textarea id="ln_msg" style="min-height:70px;"></textarea></div>' +
            '<button class="btn" id="ln_create">Crear solicitud</button>' +
            '<div class="fb" id="ln_fb"></div></div>' +
          '<div id="tleads"></div></section>';
      SEC.clientes =
        '<section><h2>1 · Clientes y fichas</h2><div id="tclientes" class="mb"></div>' +
          '<div class="row c4">' +
            '<div><label>Nombre</label><input id="c_name" placeholder="Laura Martín"></div>' +
            '<div><label>Email</label><input id="c_email" type="email" placeholder="laura@..."></div>' +
            '<div><label>Código de acceso</label><input id="c_code" placeholder="p. ej. LAURA-DEMO-2026"></div>' +
            '<div><label>Estrategia del mes</label><input id="c_strat" placeholder="Quincena 1 TOF · Quincena 2 BOF"></div></div>' +
          '<p style="margin-top:12px;"><button class="btn" id="c_add">Dar de alta</button></p><div class="fb" id="c_fb"></div></section>';
      SEC.plan =
        '<section><h2>2 · Carga masiva de plan (JSON opcional)</h2>' +
          '<div class="row c3 mb"><div><label>Cliente</label><select id="p_client"></select></div>' +
          '<div style="grid-column:span 2;align-self:end;"><button class="btn sec" id="p_example" type="button">Insertar ejemplo de estructura</button></div></div>' +
          '<textarea id="p_json"></textarea>' +
          '<p style="margin-top:12px;"><button class="btn" id="p_load">Cargar plan</button></p><div class="fb" id="p_fb"></div>' +
          '<p class="hint">Para escribir y editar día a día usa la TABLA dentro de la ficha de cada cliente, es lo cómodo. Este JSON es solo para cargas masivas.</p></section>';
      SEC.drops =
        '<section><h2>3 · Drops recientes (a producción)</h2><div id="tdrops"></div></section>';
      $('#view').innerHTML =
        '<h1>' + esc(P.titulo) + '</h1><div class="sub">' + esc(P.sub) + '</div>' +
        '<div class="sub" style="margin-top:12px;display:flex;gap:10px;flex-wrap:wrap;"><span style="align-self:center;font-size:9.5px;letter-spacing:.16em;color:var(--gris);">' + esc(P.zona.toUpperCase()) + '</span>' +
        P.orden.map(navBtn).join('') + '</div>' +
        P.secciones.map((k) => SEC[k]).join('');
      $('#tclientes').innerHTML = S.clients.length ? '<table><tr><th>Cliente</th><th>Tier</th><th>Email</th><th>Estrategia</th><th>Piezas</th><th>A editar</th><th></th></tr>' +
        S.clients.map((c) => '<tr><td><button class="linkbtn" data-cid="' + c.id + '">' + esc(c.name) + '</button>' + (c.referentes_estado === 'propuesta' ? '<span class="refbadge">referentes por revisar</span>' : '') + (c.ficha_estado === 'propuesta' ? '<span class="refbadge">ficha propuesta</span>' : '') + (PIPE_ACTIVO.indexOf(c.pipeline_status) !== -1 ? '<span class="refbadge">● ' + esc(PIPELINE[c.pipeline_status] || c.pipeline_status) + '</span>' : '') + '</td><td class="rend">' + (TIERS[c.tier] || 'PLAN') + '</td><td>' + esc(c.email) + '</td><td>' + esc(c.strategy) + '</td><td>' + c.pieces_total + '</td><td>' + (c.waiting_edit ? '<b style="color:var(--rojo)">' + c.waiting_edit + '</b>' : '0') + '</td><td><button class="btn sec mini" data-cid="' + c.id + '">Abrir ficha</button></td></tr>').join('') + '</table>'
        : '<p style="color:var(--gris);">Sin clientes aún.</p>';
      document.querySelectorAll('[data-cid]').forEach((b) => b.onclick = () => abrirFicha(Number(b.dataset.cid)));
      $('#p_client').innerHTML = S.clients.map((c) => '<option value="' + c.id + '">' + esc(c.name) + '</option>').join('');
      $('#p_json').placeholder = '[{"day":"2026-10-01","title":"...","stage":"educar","why":"...","bullets":["..."],"script":"...","format":"reel"}]';
      $('#tdrops').innerHTML = S.drops.length ? '<table><tr><th>Fecha</th><th>Cliente</th><th>Pieza</th><th>Fichero</th><th>Tamaño</th></tr>' +
        S.drops.map((a) => '<tr><td>' + esc(a.uploaded_at) + '</td><td>' + esc(a.client_name) + '</td><td>' + esc(a.day) + ' — ' + esc(a.title) + '</td><td class="mono">' + esc(a.filename) + '</td><td>' + mb(a.size) + '</td></tr>').join('') + '</table>'
        : '<p style="color:var(--gris);">Sin vídeos recibidos aún.</p>';
      renderFunnel();
      $('#navmesa').onclick = () => abrirMesa();
      $('#navforense').onclick = () => abrirForense();
      $('#navcamp').onclick = () => abrirCampanas();
      $('#navattr').onclick = () => abrirAtribucion();
      $('#navstripe').onclick = () => abrirStripe();
      const navSet = $('#navsetting');
      if (navSet) navSet.onclick = () => abrirSetting();
      const TIPO_LBL = { bug: ['BUG', 'var(--rojo)'], feature: ['PROPUESTA', 'var(--tinta)'], otro: ['OTRO', 'var(--gris)'], gancho: ['GANCHO', 'var(--gris)'], pieza: ['PIEZA', 'var(--gris)'], voto: ['VOTO', 'var(--gris)'] };
      const rep = (S.inbox && S.inbox.reports) || [];
      const votosAgg = ((S.inbox && S.inbox.votos) || []).map((v) => {
        const f = v.feature === 'app' ? 'App móvil' : v.feature;
        return '<span class="votoagg">' + esc(f) + ' — <b>' + v.n + '</b></span>';
      }).join(' ');
      $('#tbuzon').innerHTML =
        (votosAgg ? '<p style="font-size:12px;color:var(--gris);margin-bottom:12px;">Votos al roadmap: ' + votosAgg + '</p>' : '') +
        (rep.length
          ? '<table><tr><th></th><th>Cliente</th><th>Dónde</th><th>Qué</th><th>Fecha</th><th></th></tr>' + rep.map((r) => {
              const [lbl, col] = TIPO_LBL[r.tipo] || ['?', 'var(--gris)'];
              const bIdx = r.nota.indexOf(']');
              const donde = r.nota.startsWith('[') && bIdx > 0 ? r.nota.slice(1, bIdx) : '';
              let nota = r.nota.startsWith('[') && bIdx > 0 ? r.nota.slice(bIdx + 1).trim() : r.nota;
              nota = nota.split(String.fromCharCode(10))[0];
              return '<tr><td><span class="tipochip" style="border-color:' + col + ';color:' + col + ';">' + lbl + '</span></td>' +
                '<td><b>' + esc(r.client_name) + '</b></td><td class="rend">' + esc(donde || '—') + '</td>' +
                '<td>' + esc(nota.slice(0, 90)) + (r.status === 'hecho' ? ' <span style="color:var(--esmeralda);">' + ico('check') + '</span>' : '') + '</td>' +
                '<td class="rend">' + esc(String(r.created_at).slice(5, 10)) + '</td>' +
                '<td>' + (r.status === 'nuevo' ? '<button class="btn sec mini" data-visto="' + r.id + '">Visto ' + ico('check') + '</button>' : '') + '</td></tr>';
            }).join('') + '</table>'
          : '<p style="color:var(--gris);">Sin feedback pendiente. Buen síntoma.</p>');
      document.querySelectorAll('[data-visto]').forEach((b) => b.onclick = async () => {
        try { await api('/api/admin/requests/' + b.dataset.visto, {method:'PATCH', headers:{'content-type':'application/json'}, body: JSON.stringify({status: 'hecho'})}); cargarPanel(); } catch (e) {}
      });
      const todas = (S.inbox && S.inbox.leads) || [];
      const abiertas = todas.filter((l) => l.status !== 'cliente'); // las convertidas viven en «1 · Clientes y fichas»
      const nConv = todas.length - abiertas.length;
      const leads = S.verConvertidas ? todas : abiertas;
      const chipLead = { recibida: 'var(--gris)', atendida: 'var(--tinta)', call_venta: 'var(--oro)', confirmado: 'var(--esmeralda)', cliente: 'var(--esmeralda)' };
      $('#tleads').innerHTML =
        (nConv ? '<p style="font-size:12px;color:var(--gris);margin-bottom:12px;"><button class="linkbtn" id="verconv">' + (S.verConvertidas ? 'Ocultar convertidas' : 'Ver también convertidas (' + nConv + ')') + '</button>. Los confirmados se gestionan en «1 · Clientes y fichas».</p>' : '') +
        (leads.length
        ? '<table><tr><th>Fecha</th><th>Nombre</th><th>Estado</th><th>Contacto</th><th>Marca / nicho</th><th>Mensaje</th><th></th></tr>' + leads.map((l) =>
            '<tr><td class="rend">' + esc(String(l.created_at).slice(5, 10)) + '</td>' +
            '<td><button class="linkbtn" data-lid="' + l.id + '"><b>' + esc(l.nombre) + '</b></button></td>' +
            '<td><span class="tipochip" style="border-color:' + (chipLead[l.status] || 'var(--gris)') + ';color:' + (chipLead[l.status] || 'var(--gris)') + ';">' + esc((LEAD_EST[l.status] || l.status).toUpperCase()) + (l.status === 'cliente' ? ' ' + ico('check') : '') + '</span></td>' +
            '<td>' + esc(l.email) + (l.telefono ? '<br><span class="rend">' + esc(l.telefono) + '</span>' : '') + '</td>' +
            '<td>' + esc(l.marca) + (l.instagram ? '<br><span class="rend">' + esc(l.instagram) + '</span>' : '') + '</td>' +
            '<td>' + esc((l.mensaje || '—').slice(0, 80)) + '</td>' +
            '<td>' + (l.status === 'confirmado' ? '<button class="btn mini" data-conv="' + l.id + '">Crear cliente</button>' : (l.status === 'cliente' ? '<button class="btn sec mini" data-conv="' + l.id + '">Abrir ficha</button>' : '')) + '</td></tr>').join('') + '</table>'
        : '<p style="color:var(--gris);">Sin solicitudes de llamada aún. Cada una llega también a contact@content-fuel.com (si el envío por email está activado).</p>');
      document.querySelectorAll('[data-lid]').forEach((b) => b.onclick = () => abrirLead(Number(b.dataset.lid)));
      document.querySelectorAll('[data-conv]').forEach((b) => b.onclick = () => convertirLead(Number(b.dataset.conv)));
      const vc = $('#verconv');
      if (vc) vc.onclick = () => { S.verConvertidas = !S.verConvertidas; renderPanel(); };
      $('#l_new').onclick = () => { const f = $('#l_form'); f.style.display = f.style.display === 'none' ? 'block' : 'none'; };
      $('#ln_create').onclick = async () => {
        try {
          const r = await api('/api/admin/leads', { method: 'POST', headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
              nombre: $('#ln_nombre').value, email: $('#ln_email').value, telefono: $('#ln_tel').value,
              instagram: $('#ln_ig').value, marca: $('#ln_marca').value, mensaje: $('#ln_msg').value }) });
          ['ln_nombre', 'ln_email', 'ln_tel', 'ln_ig', 'ln_marca', 'ln_msg'].forEach((id) => { $('#' + id).value = ''; });
          await cargarPanel();
        } catch (e) { fb('#ln_fb', e.message, false); }
      };
      $('#c_add').onclick = async () => {
        try {
          const r = await api('/api/admin/clients', {method:'POST', headers:{'content-type':'application/json'},
            body: JSON.stringify({name: $('#c_name').value, email: $('#c_email').value, code: $('#c_code').value, strategy: $('#c_strat').value})});
          fb('#c_fb', 'Cliente creado: id ' + r.id + ' (slug ' + r.slug + ')', true);
          cargarPanel();
        } catch (e) { fb('#c_fb', e.message, false); }
      };
      $('#p_example').onclick = () => {
        $('#p_json').value = JSON.stringify([
          {day:'2026-10-01', title:'3 errores que te cuestan clientes', stage:'educar', why:'Para tu audiencia fría que aún no te conoce.', bullets:['error 1','error 2','error 3','cierre con CTA suave'], script:'Aquí el guión completo palabra por palabra…', format:'reel'}
        ], null, 2);
      };
      $('#p_load').onclick = async () => {
        let list;
        try { list = JSON.parse($('#p_json').value); } catch (_) { fb('#p_fb', 'JSON no válido', false); return; }
        if (!Array.isArray(list) || !list.length) { fb('#p_fb', 'El JSON debe ser un array de piezas', false); return; }
        for (const p of list) if (!p.day || !p.title) { fb('#p_fb', 'Cada pieza necesita day y title', false); return; }
        try {
          const r = await api('/api/admin/pieces', {method:'POST', headers:{'content-type':'application/json'},
            body: JSON.stringify({client_id: Number($('#p_client').value), pieces: list})});
          fb('#p_fb', r.inserted + ' piezas cargadas', true);
        } catch (e) { fb('#p_fb', e.message, false); }
      };
    }

    // ================= VISTA FICHA SOLICITUD (LEAD) =================
    async function abrirLead(id) {
      S.view = 'lead'; S.lid = id; S.lead = null;
      location.hash = 'lead/' + id;
      const d = await api('/api/admin/lead/' + id);
      S.lead = d.lead;
      renderLead();
    }
    async function convertirLead(id) {
      try {
        const r = await api('/api/admin/lead/' + id + '/convert', { method: 'POST' });
        if (S.inbox && S.inbox.leads) {
          const row = S.inbox.leads.find((x) => x.id === id);
          if (row) row.status = 'cliente';
        }
        if (r.existed) { fb('#l_fb', 'Ya existía un cliente con ese email, lead marcado como cliente.', true); await abrirLead(id); }
        else { await abrirFicha(r.client_id, 'Cliente creado desde la solicitud. Código de acceso para el cliente: ' + r.code); }
      } catch (e) { fb('#l_fb', e.message, false); }
    }
    function renderLead() {
      const l = S.lead;
      const chipCol = { recibida: 'var(--gris)', atendida: 'var(--tinta)', call_venta: 'var(--oro)', confirmado: 'var(--esmeralda)', cliente: 'var(--esmeralda)' };
      const estados = [['recibida', 'Recibida'], ['atendida', 'Atendida'], ['call_venta', 'Call de venta'], ['confirmado', 'Confirmado']];
      const dato = (k, v) => '<div><label>' + k + '</label><div style="padding:10px 0;font-size:15px;">' + esc(v || '—') + '</div></div>';
      $('#view').innerHTML =
        '<button class="volver" id="btnvolver">← Volver al panel</button>' +
        '<div class="cabeceracliente"><div class="n">' + esc(l.nombre) + '</div>' +
        '<div class="m">solicitud de llamada #' + l.id + ' · recibida el ' + esc(String(l.created_at).slice(0, 10)) + '</div></div>' +
        '<section><h2>Estado del proceso comercial</h2>' +
          '<p style="font-size:14.5px;">Flujo: <b>Recibida</b> (entra del formulario) → la atiendes → <b>Atendida</b> → se hace la llamada → <b>Call de venta</b> → cierra → <b>Confirmado</b> → creas el cliente y arranca el onboarding. Puedes moverlo hacia delante y hacia atrás cuando quieras.</p>' +
          '<div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap;margin-top:16px;">' +
            '<select class="mini" id="lestado" style="width:auto;min-width:170px;">' +
              estados.map(([k, v]) => '<option value="' + k + '"' + (l.status === k ? ' selected' : '') + '>' + v + '</option>').join('') + '</select>' +
            '<span class="tipochip" style="border-color:' + (chipCol[l.status] || 'var(--gris)') + ';color:' + (chipCol[l.status] || 'var(--gris)') + ';">' + esc(LEAD_EST[l.status] || l.status) + (l.status === 'cliente' ? ' ' + ico('check') : '') + '</span>' +
            (l.status === 'confirmado' ? '<button class="btn" id="convertir">Crear cliente e iniciar onboarding</button>' : '') +
            (l.status === 'cliente' ? '<button class="btn sec" id="irficha">Abrir ficha del cliente</button>' : '') +
          '</div><div class="fb" id="l_fb"></div>' +
          (l.status === 'cliente' && l.client_id ? '<p class="hint">Esta solicitud ya es cliente. El onboarding vive en su ficha: llamada, dossier de Ana, investigación y plan.</p>' : '') +
        '</section>' +
        '<section><h2>Lo que pidió en el formulario</h2><div class="fichagrid">' +
          dato('Email', l.email) + dato('Teléfono', l.telefono) +
          dato('Marca / nicho', l.marca) + dato('Instagram', l.instagram) +
          '<div style="grid-column:1/-1;"><label>Mensaje</label><div style="padding:10px 0;font-size:15px;white-space:pre-wrap;">' + esc(l.mensaje || '—') + '</div></div>' +
        '</div></section>' +
        (['call_venta', 'confirmado', 'cliente'].indexOf(l.status) !== -1
          ? '<section><h2>Call de venta · captura</h2>' +
            '<div class="mb"><label>Transcript de la call de venta (Meet)</label>' +
            '<textarea id="lventrans" rows="10" placeholder="Pega aquí el transcript de Google Meet cuando la llamada esté hecha.">' + esc(l.venta_transcript || '') + '</textarea>' +
            '<p style="margin-top:10px;"><button class="btn" id="lvt_save">Guardar transcript</button>' +
            '<span class="hint" style="margin-left:14px;">Al crear el cliente, este transcript viaja a su onboarding (call transcript) automáticamente.</span></p><div class="fb" id="lvt_fb"></div></div>' +
            '<div><label>Form de Ana (lo que rellena al captar)</label>' +
            '<textarea id="lanaform" rows="7" placeholder="Objetivo, referentes, disponibilidad, objeciones…">' + esc(l.ana_form || '') + '</textarea>' +
            '<p style="margin-top:10px;"><button class="btn" id="laf_save">Guardar form de Ana</button>' +
            '<span class="hint" style="margin-left:14px;">También viaja al onboarding al convertir la solicitud en cliente.</span></p><div class="fb" id="laf_fb"></div>' +
            '</section>' +
          // P2 Stripe — pago: visible desde call_venta en adelante (mismo corte que la call)
          '<section><h2>Pago</h2><div id="pagobox"><p style="color:var(--gris);">Cargando…</p></div></section>'
          : '') +
        '<section><h2>Notas del proceso comercial</h2>' +
          '<textarea id="lnotas" rows="6">' + esc(l.notas || '') + '</textarea>' +
          '<p style="margin-top:12px;"><button class="btn" id="lnsave">Guardar notas</button>' +
          '<span class="hint" style="margin-left:14px;">Todo lo que quieras recordar antes de la llamada: reintentos, objeciones, lo que pidió.</span></p>' +
          '<div class="fb" id="ln_fb"></div>' +
          '<p style="margin-top:20px;border-top:1px solid var(--linea);padding-top:14px;"><button class="btn sec mini" id="l_del" style="color:var(--rojo);border-color:var(--rojo);">Borrar solicitud</button>' +
          '<span class="hint" style="margin-left:12px;">Borra solo la solicitud y sus notas. Si ya se convirtió en cliente, el cliente no se toca.</span></p></section>';
      $('#btnvolver').onclick = volverPanel;
      $('#lestado').onchange = async () => {
        try {
          const d = await api('/api/admin/lead/' + l.id, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ status: $('#lestado').value }) });
          S.lead = d.lead;
          if (S.inbox && S.inbox.leads) {
            const row = S.inbox.leads.find((x) => x.id === l.id);
            if (row) row.status = d.lead.status;
          }
          renderLead();
        } catch (e) { fb('#l_fb', e.message, false); }
      };
      if ($('#convertir')) $('#convertir').onclick = () => convertirLead(l.id);
      if ($('#irficha')) $('#irficha').onclick = () => abrirFicha(l.client_id);
      $('#lnsave').onclick = async () => {
        try {
          await api('/api/admin/lead/' + l.id, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ notas: $('#lnotas').value }) });
          fb('#ln_fb', 'Notas guardadas', true);
        } catch (e) { fb('#ln_fb', e.message, false); }
      };
      if ($('#lvt_save')) $('#lvt_save').onclick = async () => {
        try {
          await api('/api/admin/lead/' + l.id, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ venta_transcript: $('#lventrans').value }) });
          fb('#lvt_fb', 'Transcript guardado', true);
        } catch (e) { fb('#lvt_fb', e.message, false); }
      };
      if ($('#laf_save')) $('#laf_save').onclick = async () => {
        try {
          await api('/api/admin/lead/' + l.id, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ana_form: $('#lanaform').value }) });
          fb('#laf_fb', 'Form de Ana guardado', true);
        } catch (e) { fb('#laf_fb', e.message, false); }
      };
      $('#l_del').onclick = async () => {
        if (!confirm('¿Borrar la solicitud de ' + l.nombre + '? Se borran también sus notas. No se puede deshacer.')) return;
        try {
          await api('/api/admin/lead/' + l.id, { method: 'DELETE' });
          volverPanel();
        } catch (e) { fb('#ln_fb', e.message, false); }
      };
      renderPago(); // P2 Stripe: sección Pago (async; solo si la ficha la enseña)
    }

    // ================= VISTA FICHA CLIENTE =================
    async function abrirFicha(id, msgAlEntrar) {
      S.view = 'cliente'; S.cid = id; S.dirty = {}; S.newRows = [];
      S.tabf = 'resumen'; // la ficha abre SIEMPRE en Resumen (pipeline + acción del momento)
      S.ref = { estado: '', data: null, edit: false };
      S.estr = null; // P2: los chips de medios se re-precargan de la ficha al (re)abrirla
      location.hash = 'cliente/' + id;
      const d = await api('/api/admin/client/' + id);
      S.D = d;
      renderCliente();
      if (msgAlEntrar) fb('#f_fb', msgAlEntrar, true);
    }
    async function volverPanel() {
      S.view = 'panel'; S.cid = null; S.D = null; S.lid = null; S.lead = null;
      location.hash = '';
      // recargar el buzón: los estados de los leads cambian en la ficha y la lista debe reflejarlo
      try { await cargarPanel(); } catch (e) { renderPanel(); }
    }
    function formFicha() {
      const tierSel = '<div><label>Tier del cliente</label><select id="f_tier">' +
        Object.entries(TIERS).map(([k, v]) => '<option value="' + k + '"' + (S.D.client.tier === k ? ' selected' : '') + '>' + v + '</option>').join('') + '</select>' +
        '<p class="hint" style="margin-top:6px;">Controla qué funcionalidades ve abiertas en su portal (Funcionalidades → subir de tier).</p></div>';
      return '<div class="fichagrid">' + FICHA.map(([k, label, ta]) =>
        '<div><label>' + label + '</label>' +
        (ta ? '<textarea class="f" id="f_' + k + '" rows="2">' + esc(S.D.client[k]) + '</textarea>'
            : '<input id="f_' + k + '" value="' + esc(S.D.client[k]) + '">') + '</div>').join('') + tierSel +
        '</div>' +
        '<div class="fichagrid" style="margin-top:16px;padding-top:14px;border-top:1px solid var(--linea);">' +
          '<div><label>Nombre del cliente</label><input id="f_name" value="' + esc(S.D.client.name || '') + '"></div>' +
          '<div><label>Email de acceso</label><input id="f_email" value="' + esc(S.D.client.email || '') + '">' +
            '<p class="hint" style="margin-top:6px;">Con este email y su código entra el cliente en /login.</p></div>' +
          '<div><label>Código de acceso</label><input id="f_codigo" placeholder="nuevo código a mano (o usa Generar)" autocomplete="off">' +
            '<p class="hint" style="margin-top:6px;">Se guarda como hash, el actual no se puede volver a mostrar; el nuevo se muestra solo al guardar.</p></div>' +
          '<div style="display:flex;gap:10px;align-items:end;flex-wrap:wrap;">' +
            '<button class="btn" id="f_accsave">Guardar contacto y acceso</button>' +
            '<button class="btn sec" id="f_accgen">Generar código</button></div>' +
        '</div><div class="fb" id="f_accfb"></div>' +
        '<p style="margin-top:14px;"><button class="btn" id="f_save">Guardar ficha</button>' +
        '<span class="hint" style="margin-left:14px;">Esta ficha alimenta la redacción de los guiones (voz, diferenciador, historia) y la planificación (estrategia del mes).</span></p><div class="fb" id="f_fb"></div>';
    }
    function filaTabla(p) {
      const id = esc(String(p.id));
      const sel = (map, actual) => Object.entries(map).map(([k, v]) => '<option value="' + k + '"' + (actual === k ? ' selected' : '') + '>' + v + '</option>').join('');
      const v = S.fbMap[p.id];
      return '<tr data-row="' + id + '">' +
        '<td class="c-dia"><input data-id="' + id + '" data-f="day" type="date" value="' + esc(p.day) + '"></td>' +
        '<td class="c-tit"><input data-id="' + id + '" data-f="title" value="' + esc(p.title) + '">' +
        '<input data-id="' + id + '" data-f="caption" placeholder="caption IG (opcional)" style="font-size:11px;color:var(--gris);margin-top:2px;" value="' + esc(p.caption || '') + '"></td>' +
        '<td><select class="mini" data-id="' + id + '" data-f="stage">' + sel(STAGE, p.stage) + '</select></td>' +
        '<td class="c-why"><textarea data-id="' + id + '" data-f="why" rows="2">' + esc(p.why) + '</textarea></td>' +
        '<td class="c-bul"><textarea data-id="' + id + '" data-f="bullets" rows="2">' + esc((p.bullets || []).join('\\n')) + '</textarea></td>' +
        '<td class="c-guion"><textarea data-id="' + id + '" data-f="script" rows="3">' + esc(p.script) + '</textarea></td>' +
        '<td class="c-fmt"><select data-id="' + id + '" data-f="format">' + Object.entries(FORMATOS).map(([k, v]) => '<option value="' + k + '"' + (p.format === k ? ' selected' : '') + '>' + v + '</option>').join('') + '</select></td>' +
        '<td><select class="mini" data-st="' + id + '">' + sel(STATUS, p.status) + '</select></td>' +
        '<td class="rend">' + (p.metrics ? fmtK(p.metrics.views) + ' vistas<br>' + fmtK(p.metrics.likes) + ' likes · ' + fmtK(p.metrics.reach) + ' alc.' : '—') +
        (v ? '<br><span style="color:var(--gris-suave);">▲' + v.mas + ' ▼' + v.menos + '</span>' : '') + '</td></tr>' + filaYt(p);
    }
    // F2/F4 — sub-fila de la capa long de una pieza yt_long (o con datos YT ya puestos): título B
    // (A/B — se publica el de la fila de arriba), tags, capítulos, brief de thumbnail + subida del
    // DISEÑO de thumbnail (ytUpload lo fija con thumbnails.set al publicar) y el plan de recycling
    // de shorts (lectura). Los inputs llevan data-id/data-f: entran en el guardado de la tabla.
    function filaYt(p) {
      const conDatos = p.format === 'yt_long' || p.titulo_b || p.capitulos || (Array.isArray(p.tags) && p.tags.length) || p.thumbnail || p.thumb_key;
      if (!conDatos || String(p.id).startsWith('new-')) return '';
      const id = esc(String(p.id));
      let shorts = [];
      try { shorts = JSON.parse(p.shorts || '[]'); } catch (_) {}
      return '<tr data-row="' + id + '" class="ytsub"><td colspan="9" style="background:var(--crema);">' +
        '<div class="fichagrid" style="grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;">' +
        '<div><label>Título B · A/B (se publica el de arriba)</label><input data-id="' + id + '" data-f="titulo_b" value="' + esc(p.titulo_b || '') + '"></div>' +
        '<div><label>Tags (una por línea · van al snippet)</label><textarea data-id="' + id + '" data-f="tags" rows="2">' + esc((p.tags || []).join('\\n')) + '</textarea></div>' +
        '<div><label>Capítulos (MM:SS Título · van a la descripción)</label><textarea data-id="' + id + '" data-f="capitulos" rows="2">' + esc(p.capitulos || '') + '</textarea></div>' +
        '<div><label>Brief de thumbnail (para diseño)</label><textarea data-id="' + id + '" data-f="thumbnail" rows="2">' + esc(p.thumbnail || '') + '</textarea>' +
          '<div style="margin-top:6px;display:flex;gap:8px;align-items:center;flex-wrap:wrap;">' +
            '<input type="file" id="th_' + id + '" accept=".jpg,.jpeg,.png,.webp" style="font-size:12px;max-width:180px;">' +
            '<button class="btn sec mini" data-thumb="' + id + '">Subir diseño</button>' +
            '<span class="rend" id="thfb_' + id + '">' + (p.thumb_key ? ico('check') + ' diseño subido' : 'sin diseño, se sube sin thumbnail propia') + '</span>' +
          '</div></div>' +
        (shorts.length
          ? '<div><label>Plan de recycling (shorts)</label><div class="rend">' + shorts.map((s) => esc('[' + ((s && s.n) || '?') + '] ' + ((s && s.rango) || '') + ' — ' + ((s && s.titulo) || ''))).join('<br>') + '</div></div>'
          : '<div><label>Plan de recycling (shorts)</label><div class="rend">—</div></div>') +
        '</div></td></tr>';
    }
    function siguienteDia() {
      let max = '';
      for (const p of S.D.pieces) if (p.day > max) max = p.day;
      if (!max) return new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Madrid' });
      const d = new Date(max + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + 1);
      return d.toISOString().slice(0, 10);
    }
    function renderCliente() {
      const c = S.D.client;
      S.fbMap = {};
      (S.D.feedback || []).forEach((f) => { S.fbMap[f.piece_id] = S.fbMap[f.piece_id] || { mas: 0, menos: 0 }; S.fbMap[f.piece_id][f.vote]++; });
      const filas = S.newRows.map((r) => filaTabla(r)).join('') + S.D.pieces.map((p) => filaTabla(p)).join('');
      const contenido = S.D.pieces.length || S.newRows.length
        ? '<div class="accionesplan">' +
          '<button class="btn" id="guardar" disabled>Guardar cambios</button>' +
          '<button class="btn sec" id="descartar" disabled>Descartar</button>' +
          '<button class="btn sec" id="nueva">+ Nueva pieza</button>' +
          '<button class="btn" id="propose" style="background:var(--rojo);border-color:var(--rojo);">' + ico('rayo') + ' Proponer mes siguiente</button>' +
          '<span class="spacer">edita en la tabla · lo tocado queda en ámbar</span></div>' +
          '<div class="fb" id="t_fb"></div>' +
          '<div class="scrollx"><table class="tabla-c">' +
          '<colgroup><col style="width:8%"><col style="width:13%"><col style="width:7.5%"><col style="width:12%"><col style="width:12%"><col style="width:22.5%"><col style="width:5.5%"><col style="width:9%"><col style="width:10.5%"></colgroup>' +
          '<thead><tr>' +
          '<th>Día</th><th>Gancho</th><th>Etapa</th><th>Para quién (why)</th><th>Bullets (1 por línea)</th><th>Guión palabra por palabra</th><th>Formato</th><th>Estado</th><th>Rendimiento</th>' +
          '</tr></thead><tbody>' + filas + '</tbody></table></div>'
        : '<p style="color:var(--gris);">Sin piezas todavía. <button class="btn sec mini" id="nueva">+ Nueva pieza</button></p><div class="fb" id="t_fb"></div>';
      const bdAnalisis = [
        c.referentes_estado === 'aprobada',
        !!(c.nicho_informe || '').trim(),
        !!(c.forense_cliente || '').trim(),
        !!(c.audiencia_demanda || '').trim(),
      ].filter(Boolean).length;
      const bdPond =
        (c.ponderaciones_estado === 'propuesta' || c.ponderaciones_estado === 'cambios_pendientes')
          ? ' <span class="badge warn">gate pendiente</span>'
          : (c.ponderaciones_estado === 'confirmada' ? ' <span class="badge ok">confirmada</span>' : '');
      const bdContenido = c.estrategia_estado === 'propuesta' ? ' <span class="badge warn">estrategia por confirmar</span>' : '';
      const bdIdentidad = c.ficha_estado === 'propuesta' ? ' <span class="badge warn">propuesta</span>' : (c.ficha_estado === 'confirmada' ? ' <span class="badge ok">ok</span>' : '');
      const nPend = (S.D.requests || []).filter((r) => r.status !== 'hecho').length;
      const nAv = (S.D.avisos || []).length;
      const bdComercial = (nPend || nAv) ? ' <span class="badge warn">' + (nPend ? nPend + ' pedidos' : '') + (nPend && nAv ? ' · ' : '') + (nAv ? nAv + ' avisos' : '') + '</span>' : '';
      $('#view').innerHTML =
        '<button class="volver" id="btnvolver">← Volver al panel</button>' +
        '<div class="fichahead"><div>' +
        '<div class="n">' + esc(c.name) + '</div>' +
        '<div class="m">' + esc(c.email) + ' · ' + esc(c.slug) + '</div></div>' +
        '<div class="fh-right"><span id="pipechip"></span></div></div>' +
        '<nav class="tabsficha">' +
        '<button class="tabf" data-tab="resumen">Resumen</button>' +
        '<button class="tabf" data-tab="analisis">Análisis' + (bdAnalisis ? ' <span class="badge' + (bdAnalisis === 4 ? ' ok' : '') + '">' + bdAnalisis + '/4</span>' : '') + '</button>' +
        '<button class="tabf" data-tab="ponderaciones">Ponderaciones' + bdPond + '</button>' +
        '<button class="tabf" data-tab="contenido">Contenido' + bdContenido + '</button>' +
        '<button class="tabf" data-tab="identidad">Identidad' + bdIdentidad + '</button>' +
        '<button class="tabf" data-tab="comercial">Comercial' + bdComercial + '</button>' +
        '</nav>' +
        '<div class="tabpane" id="tab-resumen">' +
        (c.ficha_estado === 'propuesta' && c.ficha_propuesta
          ? '<section style="border-color:var(--oro);"><h2>Propuesta del agente (revisar)</h2><div id="fpropbox"><p style="color:var(--gris);">Cargando…</p></div></section>'
          : '') +
        '<section><h2>Centro de mandos · pipeline y acción del momento</h2><div id="mandosbox"><p style="color:var(--gris);">Cargando…</p></div></section>' +
        '</div>' +
        '<div class="tabpane" id="tab-analisis">' +
        '<section><h2>Referentes del nicho</h2><div id="refbox"><p style="color:var(--gris);">Cargando…</p></div></section>' +
        '<section><h2>Informe de nicho</h2><div id="infbox"><p style="color:var(--gris);">Cargando…</p></div></section>' +
        '<section><h2>Desglose de sus vídeos (experiencia propia)</h2><div id="fclbox"><p style="color:var(--gris);">Cargando…</p></div></section>' +
        '<section><h2>Audiencia (qué pide su comunidad)</h2><div id="audbox"><p style="color:var(--gris);">Cargando…</p></div></section>' +
        '</div>' +
        '<div class="tabpane" id="tab-ponderaciones">' +
        '<section><h2>Ponderaciones de la quincena · matriz, pesos y fórmula</h2><div id="pondbox"><p style="color:var(--gris);">Cargando…</p></div></section>' +
        '</div>' +
        '<div class="tabpane" id="tab-contenido">' +
        '<section><h2>Estrategia de cliente</h2><div id="estrbox"><p style="color:var(--gris);">Cargando…</p></div></section>' +
        '<section><h2>Rendimiento</h2><div class="totales">' +
          '<div class="t"><div class="n">' + fmtK(S.D.totales.vistas) + '</div><div class="k">vistas</div></div>' +
          '<div class="t"><div class="n">' + fmtK(S.D.totales.alcance) + '</div><div class="k">alcance</div></div>' +
          '<div class="t"><div class="n">' + fmtK(S.D.totales.likes) + '</div><div class="k">likes</div></div>' +
          '<div class="t"><div class="n">' + fmtK(S.D.totales.compartidos) + '</div><div class="k">compartidos</div></div></div>' +
          '<div class="top3"><b style="font-size:10px;color:var(--gris);">Top 3</b><br>' +
          (S.D.top.length ? S.D.top.map((p, i) => '<span class="i">' + (i + 1) + 'º</span>' + esc(p.day) + ' — ' + esc(p.title) + ' <span style="color:var(--gris);">(' + fmtK(p.views) + ' vistas)</span>').join('<br>') : '<span style="color:var(--gris);">Sin publicaciones con datos aún.</span>') + '</div></section>' +
        '<section><h2>Plan mensual · redacción en tabla</h2>' + contenido + '</section>' +
        '</div>' +
        '<div class="tabpane" id="tab-identidad">' +
        '<section><h2>Ficha de onboarding</h2>' + formFicha() + '</section>' +
        '<section><h2>Onboarding · llamada, dossier de Ana e investigación</h2>' +
          '<div class="fichagrid" style="grid-template-columns:1fr;">' +
          '<div><label>Web de la marca (URL), el agente la lee para el análisis de presencia</label><input id="onb_web" value="' + esc((S.D.onboarding || {}).web || '') + '" placeholder="https://..."></div>' +
          '<div><label>Call transcript, call de venta (Meet)</label>' +
          '<div id="onb_drop" style="border:1.5px dashed var(--linea);border-radius:10px;padding:14px;text-align:center;color:var(--gris);font-size:13.5px;cursor:pointer;margin-bottom:8px;">' + ico('flecha') + ' Arrastra aquí el fichero de la transcripción (.txt · .md · .vtt · .srt) o pícalo para elegirlo, o pega el texto directamente abajo.</div>' +
          '<input type="file" id="onb_file" accept=".txt,.md,.vtt,.srt,.csv" style="display:none;">' +
          '<textarea id="onb_call" rows="10">' + esc((S.D.onboarding || {}).call_transcript || '') + '</textarea>' +
          '<div class="fb" id="onb_dropfb"></div></div>' +
          '<div><label>Info que pasa Ana de antemano (dossier)</label><textarea id="onb_ana" rows="8">' + esc((S.D.onboarding || {}).ana_brief || '') + '</textarea></div>' +
          '<div><label>Form de Ana (captación)</label><textarea id="onb_anaform" rows="6">' + esc((S.D.onboarding || {}).ana_form || '') + '</textarea></div>' +
          '<div><label>Investigación (nicho, referentes, ganchos que funcionan)</label><textarea id="onb_inv" rows="8">' + esc((S.D.onboarding || {}).investigacion || '') + '</textarea></div>' +
          '<div><label>Notas de redacción y plan de contenido</label><textarea id="onb_notas" rows="6">' + esc((S.D.onboarding || {}).notas || '') + '</textarea></div>' +
          '</div>' +
          '<p style="margin-top:12px;"><button class="btn" id="onb_save">Guardar onboarding</button>' +
          '<button class="btn sec" id="ficha_run" style="margin-left:10px;">' + ico('rayo') + ' Completar ficha</button>' +
          '<span class="hint" style="margin-left:12px;">Guarda el material y lanza al agente: completa y ordena la ficha (redes, presencia, web) y te llega como propuesta para aprobar. El runner lo ejecuta en ≤5 min.</span>' +
          '</p><div class="fb" id="onb_fb"></div></section>' +
        '<section><h2>Estilo predefinido (pre-onboarding)</h2>' +
          '<div id="stylebox"><p style="color:var(--gris);">Cargando…</p></div></section>' +
        '</div>' +
        '<div class="tabpane" id="tab-comercial">' +
        '<section><h2>Pago</h2><div id="pagobox"><p style="color:var(--gris);">Cargando…</p></div></section>' +
        '<section><h2>Peticiones del cliente</h2>' +
          (S.D.requests && S.D.requests.length
            ? '<table><tr><th>Fecha</th><th>Tipo</th><th>Petición</th><th>Para</th><th>Estado</th></tr>' +
              S.D.requests.map((r) => '<tr><td>' + esc(r.created_at.slice(0, 10)) + '</td><td class="rend">' + (r.tipo === 'gancho' ? 'GANCHO' : 'PIEZA') + '</td><td>' + esc(r.nota) + '</td><td>' + esc(r.para || '—') + '</td>' +
              '<td><select class="mini" data-req="' + r.id + '">' + (r.status === 'hecho' ? '<option value="nuevo">nuevo</option><option value="hecho" selected>hecho</option>' : '<option value="nuevo" selected>nuevo</option><option value="hecho">hecho</option>') + '</select></td></tr>').join('') + '</table>'
            : '<p style="color:var(--gris);">Sin peticiones. Las pide desde su portal (MIS VÍDEOS → "Necesito una pieza" o "Reutilizar gancho" en Análisis).</p>') + '</section>' +
        '<section><h2>Avisos pendientes (email/WhatsApp)</h2>' +
          (S.D.avisos && S.D.avisos.length
            ? '<table><tr><th>Fecha</th><th>Aviso</th><th></th></tr>' +
              S.D.avisos.map((a) => {
                const esWa = (c.contacto || '').indexOf('https://wa.me') === 0;
                const link = esWa ? c.contacto + '?text=' + encodeURIComponent(a.texto) : '#';
                return '<tr><td>' + esc(a.created_at.slice(0, 10)) + '</td><td>' + esc(a.texto) + '</td>' +
                '<td style="white-space:nowrap;">' + (esWa ? '<a class="btn sec mini" style="text-decoration:none;" target="_blank" rel="noopener" href="' + esc(link) + '">WhatsApp</a> ' : '') +
                '<button class="btn mini" data-av="' + a.id + '">Enviado ' + ico('check') + '</button></td></tr>';
              }).join('') + '</table>'
            : '<p style="color:var(--gris);">Sin avisos pendientes.</p>') + '</section>' +
        '<section><h2>Conexión Instagram (publicar como cliente)</h2><div id="socialbox"><p style="color:var(--gris);">Cargando…</p></div></section>' +
        '<p style="margin-top:16px;"><button class="btn sec mini" id="c_del" style="color:var(--rojo);border-color:var(--rojo);">Borrar cliente</button>' +
        '<span class="hint" style="margin-left:12px;">Borra TODO: ficha, plan, vídeos subidos, conexiones y accesos. Con confirmación.</span></p>' +
        '</div>';
      document.querySelectorAll('.tabf').forEach((t) => { t.onclick = () => actTab(t.dataset.tab); });
      actTab(S.tabf || 'resumen');
      $('#btnvolver').onclick = volverPanel;
      $('#c_del').onclick = async () => {
        if (!confirm('¿Borrar a ' + c.name + ' COMPLETO? Se borran su ficha, plan, vídeos subidos, conexiones y accesos. No se puede deshacer.')) return;
        try {
          await api('/api/admin/client/' + S.cid, { method: 'DELETE' });
          volverPanel();
        } catch (e) { alert('No se pudo borrar: ' + e.message); }
      };
      const crecerTodo = () => document.querySelectorAll('textarea.f, .tabla-c textarea').forEach((t) => {
        t.style.height = 'auto'; t.style.height = (t.scrollHeight + 2) + 'px';
      });
      crecerTodo(); // medición inicial
      document.querySelectorAll('textarea.f, .tabla-c textarea').forEach((t) => t.addEventListener('input', crecerTodo));
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(crecerTodo); // las webfonts re-wrapean el texto: re-medir
      window.addEventListener('load', crecerTodo);
      $('#f_save').onclick = async () => {
        const body = {};
        FICHA.forEach(([k]) => { body[k] = $('#f_' + k).value; });
        body.tier = $('#f_tier').value;
        try {
          await api('/api/admin/client/' + S.cid, {method:'PATCH', headers:{'content-type':'application/json'}, body: JSON.stringify(body)});
          fb('#f_fb', 'Ficha guardada', true);
        } catch (e) { fb('#f_fb', e.message, false); }
      };
      const accSave = async (generar) => {
        const body = {};
        const nm = $('#f_name').value.trim();
        const em = $('#f_email').value.trim();
        const cd = $('#f_codigo').value.trim();
        if (nm && nm !== (S.D.client.name || '')) body.name = nm;
        if (em && em !== (S.D.client.email || '')) body.email = em;
        if (generar) body.generar = true; else if (cd) body.codigo = cd;
        if (!Object.keys(body).length) { fb('#f_accfb', 'Nada que cambiar: email y nombre ya están así (y el código va vacío)', true); return; }
        try {
          const r = await api('/api/admin/client/' + S.cid + '/acceso', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
          if (r.name) S.D.client.name = r.name;
          if (r.email) S.D.client.email = r.email;
          $('#f_codigo').value = '';
          fb('#f_accfb', r.codigo ? 'Guardado, nuevo código de acceso: ' + r.codigo + '  (cópialo ahora: no se volverá a mostrar)' : 'Contacto guardado', true);
        } catch (e) { fb('#f_accfb', e.message, false); }
      };
      $('#f_accsave').onclick = () => accSave(false);
      $('#f_accgen').onclick = () => accSave(true);
      const guardarOnboarding = async () => {
        return await api('/api/admin/onboarding/' + S.cid, {method:'PATCH', headers:{'content-type':'application/json'},
          body: JSON.stringify({call_transcript: $('#onb_call').value, ana_brief: $('#onb_ana').value, ana_form: $('#onb_anaform').value, investigacion: $('#onb_inv').value, notas: $('#onb_notas').value, web: $('#onb_web') ? $('#onb_web').value : ''})});
      };
      $('#onb_save').onclick = async () => {
        try {
          const r = await guardarOnboarding();
          fb('#onb_fb', 'Onboarding guardado (' + r.updated_at + ' UTC)', true);
        } catch (e) { fb('#onb_fb', e.message, false); }
      };
      // Dropbox del transcript (circuito de arranque 2026-10-02): lee texto plano en el navegador
      // y lo vuelca al textarea — no sube nada al servidor, el material se guarda con el PATCH.
      const onbDrop = $('#onb_drop'), onbFile = $('#onb_file');
      const cargaTranscript = (f) => {
        if (!f) return;
        if (!/\\.(txt|md|vtt|srt|csv)$/i.test(f.name)) { fb('#onb_dropfb', 'Solo texto plano (.txt · .md · .vtt · .srt), para PDF o Word, abre el fichero y pega el texto abajo.', false); return; }
        const rd = new FileReader();
        rd.onload = () => {
          const ta = $('#onb_call');
          const txt = String(rd.result || '');
          ta.value = ta.value.trim() ? ta.value.replace(/\\s+$/, '') + '\\n\\n' + txt : txt;
          fb('#onb_dropfb', f.name + ' cargado (' + txt.length + ' caracteres), revisa y guarda', true);
        };
        rd.readAsText(f);
      };
      if (onbDrop && onbFile) {
        onbDrop.onclick = () => onbFile.click();
        onbFile.onchange = () => { cargaTranscript(onbFile.files && onbFile.files[0]); onbFile.value = ''; };
        onbDrop.ondragover = (e) => { e.preventDefault(); onbDrop.style.borderColor = 'var(--tinta)'; };
        onbDrop.ondragleave = () => { onbDrop.style.borderColor = ''; };
        onbDrop.ondrop = (e) => { e.preventDefault(); onbDrop.style.borderColor = ''; cargaTranscript(e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]); };
      }
      // «Completar ficha»: guarda el onboarding (incluida la web) y arranca al agente; la propuesta
      // llega a clients.ficha_propuesta y el runner la produce en el siguiente ciclo (cron */5).
      const completarFicha = async (btn) => {
        if (btn) btn.disabled = true;
        try {
          await guardarOnboarding();
          await api('/api/admin/client/' + S.cid + '/completar-ficha', { method: 'POST' });
          abrirFicha(S.cid, 'Agente en marcha: propuesta de ficha en ≤5 min (runner cada 5 min), aparecerá arriba para aplicar');
        } catch (e) { fb('#onb_fb', e.message, false); if (btn) btn.disabled = false; }
      };
      if ($('#ficha_run')) $('#ficha_run').onclick = (e) => completarFicha(e.currentTarget);
      renderReferentes();
      renderForenseCliente();
      renderInforme();
      renderAudienciaAdmin();
      renderPropuestaFicha();
      renderMandos();
      renderEstrategia();
      renderPonderaciones(); // SPEC-PONDERACIONES-ADMIN: la quincena en una pantalla (gate antes de redactar)
      renderPago(); // P2 Stripe: sección Pago (async, no bloquea el resto de la ficha)
      cargarSocial();
      document.querySelectorAll('[data-st]').forEach((sel) => sel.onchange = async () => {
        try {
          await api('/api/admin/pieces/' + sel.dataset.st, {method:'PATCH', headers:{'content-type':'application/json'}, body: JSON.stringify({status: sel.value})});
          fb('#t_fb', 'Estado actualizado (' + STATUS[sel.value] + ')', true);
        } catch (e) { fb('#t_fb', e.message, false); }
      });
      // F4 — subida del DISEÑO de thumbnail de una pieza yt_long (va a R2; ytUpload lo fija con thumbnails.set)
      document.querySelectorAll('[data-thumb]').forEach((b) => b.onclick = async () => {
        const id = b.dataset.thumb;
        const inp = document.getElementById('th_' + id);
        if (!inp || !inp.files || !inp.files[0]) { fb('#t_fb', 'Elige antes la imagen del diseño (jpg/png/webp, ≤2 MB)', false); return; }
        const fd = new FormData(); fd.append('file', inp.files[0]);
        b.disabled = true; b.textContent = 'Subiendo…';
        try {
          const r = await fetch('/api/admin/pieces/' + id + '/thumb', { method: 'POST', body: fd });
          const d = await r.json().catch(() => ({}));
          if (!r.ok) throw new Error(d.error || 'Error');
          const s = document.getElementById('thfb_' + id);
          if (s) s.innerHTML = ico('check') + ' diseño subido (' + Math.round((d.size || 0) / 1024) + ' KB)';
          fb('#t_fb', 'Diseño de thumbnail guardado, el upload lo fija al publicar', true);
        } catch (e) { fb('#t_fb', e.message, false); }
        b.disabled = false; b.textContent = 'Subir diseño';
      });
      document.querySelectorAll('[data-f]').forEach((el) => el.addEventListener('input', () => {
        const tr = el.closest('tr'); if (tr) tr.classList.add('dirty');
        S.dirty[el.dataset.id] = true; refrescarBtns();
      }));
      const prop = $('#propose');
      if (prop) prop.onclick = async () => {
        prop.disabled = true; prop.textContent = 'Generando…';
        try {
          const r = await api('/api/admin/propose/' + S.cid, {method:'POST'});
          fb('#t_fb', r.propuestas + ' propuestas para ' + r.mes + ' (basadas en: ' + r.ganadoras.join(' / ') + '), revísalas en la tabla', true);
          const d = await api('/api/admin/client/' + S.cid); S.D = d; renderCliente();
        } catch (e) { fb('#t_fb', e.message, false); prop.disabled = false; prop.innerHTML = ico('rayo') + ' Proponer mes siguiente'; }
      };
      const nueva = $('#nueva'); if (nueva) nueva.onclick = () => {
        S.newRows.push({ id: 'new-' + (++S.nid), day: siguienteDia(), title: '', stage: 'educar', why: '', bullets: [], script: '', format: 'reel', metrics: null });
        renderCliente();
      };
      const desc = $('#descartar'); if (desc) desc.onclick = () => abrirFicha(S.cid);
      const guardar = $('#guardar'); if (guardar) guardar.onclick = guardarPlan;
      cargarSocial();
      cargarEstilo();
      document.querySelectorAll('[data-req]').forEach((sel) => sel.onchange = async () => {
        try {
          await api('/api/admin/requests/' + sel.dataset.req, {method:'PATCH', headers:{'content-type':'application/json'}, body: JSON.stringify({status: sel.value})});
          fb('#f_fb', 'Petición marcada como ' + sel.value, true);
        } catch (e) { fb('#f_fb', e.message, false); }
      });
      document.querySelectorAll('[data-av]').forEach((b) => b.onclick = async () => {
        try {
          await api('/api/admin/avisos/' + b.dataset.av, {method:'PATCH', headers:{'content-type':'application/json'}, body: JSON.stringify({status: 'enviado'})});
          b.closest('tr').style.opacity = '.35'; b.disabled = true;
        } catch (e) { fb('#f_fb', e.message, false); }
      });
    }
    // ================= PROPUESTA DE FICHA DEL AGENTE (T2.1/T2.2) =================
    // El agente propone {columna: valor} en clients.ficha_propuesta (hook /api/hooks/ficha-propuesta);
    // aquí Pablo la revisa: Aplicar (solo rellena campos vacíos, no machaca valores) o Descartar.
    // Estados en clients.ficha_estado: '' | 'propuesta' | 'confirmada'.
    function renderPropuestaFicha() {
      const box = $('#fpropbox');
      if (!box) return;
      const c = S.D.client;
      let prop = null;
      try { prop = JSON.parse(c.ficha_propuesta || ''); } catch (e) {}
      if (!prop || typeof prop !== 'object' || Array.isArray(prop)) {
        box.innerHTML = '<p style="color:var(--rojo);">Propuesta ilegible, descártala y pide una nueva al agente.</p>' +
          '<p style="margin-top:10px;"><button class="btn sec mini" id="fp_descartar" style="color:var(--rojo);border-color:var(--rojo);">' + ico('x') + ' Descartar propuesta</button></p>';
        $('#fp_descartar').onclick = () => decidirPropuestaFicha('descartar');
        return;
      }
      const lbl = {};
      FICHA.forEach(([k, l]) => { lbl[k] = l; });
      const filas = Object.keys(prop).filter((k) => k !== 'updated_at').map((k) =>
        '<div style="margin-bottom:12px;"><label>' + esc(lbl[k] || k) + '</label>' +
        '<div style="padding:8px 0;font-size:15px;white-space:pre-wrap;">' + esc(String(prop[k] || '').trim() || '—') + '</div></div>').join('');
      box.innerHTML =
        '<p style="font-size:15px;">El agente propuso contenido para la ficha a partir del transcript de venta, el form de Ana y el onboarding. <b>Al aplicar solo se rellenan los campos vacíos</b>, lo que ya tenga valor se conserva.</p>' +
        (prop.updated_at ? '<p class="hint" style="margin-top:0;">Recibida el ' + esc(String(prop.updated_at)) + ' (UTC)</p>' : '') +
        filas +
        '<div style="display:flex;gap:10px;margin-top:14px;flex-wrap:wrap;">' +
        '<button class="btn" id="fp_aplicar">' + ico('check') + ' Aplicar propuesta</button>' +
        '<button class="btn sec" id="fp_descartar" style="color:var(--rojo);border-color:var(--rojo);">' + ico('x') + ' Descartar propuesta</button></div>' +
        '<div class="fb" id="fp_fb"></div>';
      $('#fp_aplicar').onclick = () => decidirPropuestaFicha('aplicar');
      $('#fp_descartar').onclick = () => decidirPropuestaFicha('descartar');
    }
    async function decidirPropuestaFicha(accion) {
      if (accion === 'descartar' && !confirm('¿Descartar la propuesta del agente? La ficha no cambia y el agente tendría que proponerla de nuevo.')) return;
      try {
        const r = await api('/api/admin/client/' + S.cid + '/ficha/' + accion, { method: 'POST' });
        if (accion === 'aplicar') {
          abrirFicha(S.cid, 'Propuesta aplicada: ' + (r.aplicadas || []).length + ' campo(s) rellenado(s)' + ((r.conservadas || []).length ? ', ' + r.conservadas.length + ' conservado(s) porque ya tenían valor' : ''));
        } else {
          abrirFicha(S.cid, 'Propuesta descartada');
        }
      } catch (e) { fb('#fp_fb', e.message, false); }
    }
    // ================= REFERENTES DEL NICHO (T3.1/T3.2) =================
    // El agente investigador propone 3 fiables + mapa de 5 (hook /api/hooks/referentes-propuesta);
    // aquí Pablo los edita y aprueba o descarta. Estados en clients.referentes_estado: '' | 'propuesta' | 'aprobada'.
    // enlace del referente: URL completa si el handle es una URL (YouTube) o perfil IG si es @handle
    const refUrl = (h) => {
      const s = String(h || '').trim();
      if (/^https?:\\/\\//.test(s)) return s;
      return 'https://instagram.com/' + s.replace(/^@/, '');
    };
    function parseReferentes(raw) {
      try {
        const d = JSON.parse(raw || '');
        if (d && Array.isArray(d.fiables)) return { fiables: d.fiables, mapa: Array.isArray(d.mapa) ? d.mapa : [], webs: Array.isArray(d.webs) ? d.webs : [] };
      } catch (e) {}
      return null;
    }
    function sincronizarReferentes() {
      const d = S.ref.data;
      if (!d) return;
      d.fiables.forEach((f, i) => {
        const h = $('#ref_f_h_' + i), n = $('#ref_f_n_' + i), r = $('#ref_f_r_' + i);
        if (h) f.handle = h.value.trim();
        if (n) f.nombre = n.value.trim();
        if (r) f.razon = r.value.trim();
      });
      d.mapa.forEach((m, i) => {
        const h = $('#ref_m_h_' + i), n = $('#ref_m_n_' + i);
        if (h) m.handle = h.value.trim();
        if (n) m.nombre = n.value.trim();
      });
      d.webs.forEach((w, i) => {
        const u = $('#ref_w_u_' + i), n = $('#ref_w_n_' + i);
        if (u) w.url = u.value.trim();
        if (n) w.nombre = n.value.trim();
      });
    }
    function renderReferentes() {
      const box = $('#refbox');
      if (!box) return;
      const estado = S.D.client.referentes_estado || '';
      if (estado === '' || !S.D.client.referentes_propuestos) {
        box.innerHTML = '<p style="color:var(--gris);">Sin propuesta aún. Circuito de arranque: «Completar ficha» (en Onboarding o en el centro de mandos) → aplica la ficha → «Buscar referentes», el agente investigador propone 3 fiables que van a análisis profundo + mapa de hasta 5 del nicho, y se valida aquí.</p>';
        return;
      }
      if (!S.ref.data) S.ref.data = parseReferentes(S.D.client.referentes_propuestos);
      const d = S.ref.data;
      if (!d) {
        box.innerHTML = '<p style="color:var(--rojo);">Propuesta ilegible, descártala y pide una nueva al agente.</p>' +
          '<p style="margin-top:10px;"><button class="btn sec mini" id="ref_descartar" style="color:var(--rojo);border-color:var(--rojo);">' + ico('x') + ' Descartar propuesta</button></p>';
        const rd = $('#ref_descartar'); if (rd) rd.onclick = descartarReferentes;
        return;
      }
      const editable = estado === 'propuesta' || S.ref.edit;
      if (!editable) {
        const filaRef = (x) => '<tr><td><b>' + esc(x.handle || '') + '</b></td>' +
          '<td class="rend">' + esc(x.plataforma || '—') + '</td>' +
          '<td><a class="reflink" target="_blank" rel="noopener" href="' + esc(refUrl(x.handle)) + '">' + esc(refUrl(x.handle)) + '</a></td>' +
          '<td><span class="hint" style="display:inline;">' + esc(x.razon || '—') + '</span></td></tr>' +
          (x.nombre ? '<tr class="fsub"><td colspan="4" style="padding-top:0;border-top:none;border-bottom:1px solid var(--linea);"><span class="hint">' + esc(x.nombre) + '</span></td></tr>' : '');
        const filaMapa = (x) => '<tr><td><b>' + esc(x.handle || '') + '</b></td>' +
          '<td>' + esc(x.nombre || '') + '</td>' +
          '<td><a class="reflink" target="_blank" rel="noopener" href="' + esc(refUrl(x.handle)) + '">perfil</a></td></tr>';
        box.innerHTML =
          '<p style="font-size:15px;color:var(--esmeralda);">' + ico('check') + ' Referentes aprobados, fijados para el análisis de guiones y la skill del nicho.</p>' +
          '<label style="margin-top:12px;">Fiables (análisis profundo)</label>' +
          '<div class="scrollx"><table><thead><tr><th style="width:18%;">Handle</th><th style="width:12%;">Plataforma</th><th style="width:30%;">Perfil</th><th style="width:40%;">Por qué es fiable</th></tr></thead><tbody>' +
          d.fiables.map(filaRef).join('') + '</tbody></table></div>' +
          (d.mapa.length
            ? '<label style="margin-top:16px;">Mapa del nicho</label>' +
              '<div class="scrollx"><table><thead><tr><th style="width:22%;">Handle</th><th style="width:52%;">Nombre</th><th></th></tr></thead><tbody>' +
              d.mapa.map(filaMapa).join('') + '</tbody></table></div>'
            : '') +
          ((d.webs || []).length
            ? '<label style="margin-top:16px;">Webs del nicho (investigación)</label>' +
              '<div class="scrollx"><table><thead><tr><th style="width:62%;">Web</th><th>Nombre</th></tr></thead><tbody>' +
              d.webs.map((w) => '<tr><td><a class="reflink" target="_blank" rel="noopener" href="' + esc(w.url) + '">' + esc(w.url) + '</a></td><td>' + esc(w.nombre || '') + '</td></tr>').join('') + '</tbody></table></div>'
            : '') +
          '<p style="margin-top:14px;"><button class="btn sec mini" id="ref_editar">Editar</button></p>' +
          '<div class="fb" id="ref_fb"></div>';
        $('#ref_editar').onclick = () => { S.ref.edit = true; renderReferentes(); };
        return;
      }
      const cardF = (f, i) =>
        '<div class="refcard">' +
        '<span class="tipochip">FIABLE</span>' +
        '<input id="ref_f_h_' + i + '" value="' + esc(f.handle || '') + '" placeholder="@handle">' +
        '<input id="ref_f_n_' + i + '" value="' + esc(f.nombre || '') + '" placeholder="Nombre">' +
        '<button class="refdel" data-refdel="f' + i + '" title="Quitar fiable">' + ico('x') + '</button>' +
        '<input id="ref_f_r_' + i + '" class="refrazon" value="' + esc(f.razon || '') + '" placeholder="Por qué es fiable (opcional)">' +
        '</div>';
      const cardM = (m, i) =>
        '<div class="refcard">' +
        '<span class="tipochip" style="border-color:var(--linea);color:var(--gris);">MAPA</span>' +
        '<input id="ref_m_h_' + i + '" value="' + esc(m.handle || '') + '" placeholder="@handle">' +
        '<input id="ref_m_n_' + i + '" value="' + esc(m.nombre || '') + '" placeholder="Nombre">' +
        '<button class="refdel" data-refdel="m' + i + '" title="Quitar del mapa">' + ico('x') + '</button>' +
        '</div>';
      const cardW = (w, i) =>
        '<div class="refcard">' +
        '<span class="tipochip" style="border-color:var(--linea);color:var(--gris);">WEB</span>' +
        '<input id="ref_w_u_' + i + '" value="' + esc(w.url || '') + '" placeholder="https://…">' +
        '<input id="ref_w_n_' + i + '" value="' + esc(w.nombre || '') + '" placeholder="Nombre">' +
        '<button class="refdel" data-refdel="w' + i + '" title="Quitar web">' + ico('x') + '</button>' +
        '</div>';
      box.innerHTML =
        (estado === 'propuesta'
          ? '<p style="font-size:15px;">Propuesta del agente investigador, los <b>fiables</b> van a análisis profundo; el <b>mapa</b> da el panorama del nicho. Edita, añade o quita antes de aprobar.</p>'
          : '<p style="font-size:15px;">Editando los referentes aprobados.</p>') +
        '<label style="margin-top:14px;">Fiables (análisis profundo, máx. 3)</label>' +
        d.fiables.map(cardF).join('') +
        (d.fiables.length < 3 ? '<p style="margin-top:6px;"><button class="btn sec mini" id="ref_addf">+ Añadir fiable</button></p>' : '') +
        '<label style="margin-top:16px;">Mapa del nicho (hasta 5)</label>' +
        (d.mapa.length ? d.mapa.map(cardM).join('') : '<p style="color:var(--gris);font-size:14px;">Vacío.</p>') +
        (d.mapa.length < 5 ? '<p style="margin-top:6px;"><button class="btn sec mini" id="ref_addm">+ Añadir al mapa</button></p>' : '') +
        '<label style="margin-top:16px;">Webs del nicho (0-6, alimentan la investigación)</label>' +
        ((d.webs || []).length ? d.webs.map(cardW).join('') : '<p style="color:var(--gris);font-size:14px;">Vacío.</p>') +
        ((d.webs || []).length < 6 ? '<p style="margin-top:6px;"><button class="btn sec mini" id="ref_addw">+ Añadir web</button></p>' : '') +
        '<div style="display:flex;gap:10px;margin-top:16px;flex-wrap:wrap;">' +
        '<button class="btn" id="ref_aprobar">' + (estado === 'propuesta' ? ico('check') + ' Aprobar referentes' : 'Guardar referentes') + '</button>' +
        (estado === 'propuesta'
          ? '<button class="btn sec" id="ref_descartar" style="color:var(--rojo);border-color:var(--rojo);">' + ico('x') + ' Descartar propuesta</button>'
          : '<button class="btn sec" id="ref_cancelar">Cancelar edición</button>') +
        '</div><p class="hint">Al aprobar quedan fijados para el análisis (top 10 % orgánico de cada cuenta en IG/YouTube, ads de Meta Ad Library) y la skill del nicho; las webs pasan a la investigación.</p>' +
        '<div class="fb" id="ref_fb"></div>';
      document.querySelectorAll('[data-refdel]').forEach((b) => b.onclick = () => {
        const tipo = b.dataset.refdel[0], i = Number(b.dataset.refdel.slice(1));
        if (tipo === 'f' && d.fiables.length <= 1) { fb('#ref_fb', 'Tiene que quedar al menos un fiable', false); return; }
        sincronizarReferentes();
        if (tipo === 'f') d.fiables.splice(i, 1); else if (tipo === 'm') d.mapa.splice(i, 1); else d.webs.splice(i, 1);
        renderReferentes();
      });
      const af = $('#ref_addf');
      if (af) af.onclick = () => { sincronizarReferentes(); d.fiables.push({ handle: '', nombre: '', razon: '' }); renderReferentes(); };
      const am = $('#ref_addm');
      if (am) am.onclick = () => { sincronizarReferentes(); d.mapa.push({ handle: '', nombre: '' }); renderReferentes(); };
      const aw = $('#ref_addw');
      if (aw) aw.onclick = () => { sincronizarReferentes(); d.webs.push({ url: '', nombre: '' }); renderReferentes(); };
      $('#ref_aprobar').onclick = async () => {
        sincronizarReferentes();
        const fiables = d.fiables.filter((f) => f.handle && f.nombre);
        const mapa = d.mapa.filter((m) => m.handle && m.nombre);
        const webs = (d.webs || []).filter((w) => /^https?:\\/\\//.test(w.url || ''));
        if (!fiables.length) { fb('#ref_fb', 'Tiene que haber al menos un fiable con handle y nombre', false); return; }
        try {
          const r = await api('/api/admin/client/' + S.cid + '/referentes/aprobar', {method:'POST', headers:{'content-type':'application/json'}, body: JSON.stringify({fiables, mapa, webs})});
          S.D.client.referentes_estado = 'aprobada';
          S.D.client.referentes_propuestos = JSON.stringify({ fiables: r.referentes.fiables, mapa: r.referentes.mapa, webs: r.referentes.webs || [] });
          S.ref.edit = false;
          renderReferentes();
          fb('#ref_fb', 'Referentes aprobados', true);
        } catch (e) { fb('#ref_fb', e.message, false); }
      };
      const rd = $('#ref_descartar');
      if (rd) rd.onclick = descartarReferentes;
      const cc = $('#ref_cancelar');
      if (cc) cc.onclick = () => { S.ref.edit = false; renderReferentes(); };
    }
    async function descartarReferentes() {
      if (!confirm('¿Descartar la propuesta de referentes? Se borra y el cliente vuelve a «sin propuesta».')) return;
      try {
        await api('/api/admin/client/' + S.cid + '/referentes/descartar', {method:'POST'});
        S.D.client.referentes_estado = '';
        S.D.client.referentes_propuestos = '';
        S.ref.edit = false;
        S.ref.data = null;
        renderReferentes();
        fb('#f_fb', 'Propuesta de referentes descartada', true);
      } catch (e) { fb('#ref_fb', e.message, false); }
    }
    // ================= FORENSE DE SUS VÍDEOS (2026-10-07) =================
    // Desglose vídeo a vídeo de los top del cliente + tips de experiencia propia (etapa
    // forense_cliente, entre informe y perfil). Propuesta → Pablo edita los tips y aprueba;
    // al aprobar viajan al redactor y al perfil (clients.experiencia_tips).
    // Estados en clients.forense_cliente_estado: '' | 'propuesta' | 'aprobada' | 'descartada' | 'omitida'.
    const TIPS_ORDEN = [
      ["hooks", "Hooks que le funcionan"],
      ["cuerpos", "Cuerpos / estructuras"],
      ["temas", "Temas"],
      ["ctas", "CTAs"],
      ["autoridad", "Fórmulas de autoridad"],
      ["explainers", "Explainers"],
    ];
    function parseForense(raw) {
      try {
        const d = JSON.parse(raw || '');
        if (d && typeof d === 'object') return d;
      } catch (e) {}
      return null;
    }
    const campo = (lbl, val) => val ? '<div class="razgrid"><span class="rlbl">' + lbl + '</span><span style="font-size:14px;">' + esc(val) + '</span><span></span></div>' : '';
    const rec = (s, n) => { s = String(s || ''); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
    const chipTx = (t) => t ? '<span class="tipochip">' + esc(String(t)) + '</span>' : '<span class="hint">—</span>';
    // campos de una pieza desglosada — formato v3 (11 apartados); tolera el formato anterior
    function piezaCampos(v) {
      const h = v.hook || {}, es = v.estructura_guion || v.estructura || {}, ct = v.cta || {}, ed = v.edicion || {};
      const arr = [];
      if (v.intro) arr.push(['Intro', v.intro]);
      arr.push(['Hook', [h.tipo, h.veredicto, h.verbatim ? '— ' + h.verbatim : '', h.mecanica, h.como_se_ve].filter(Boolean).join(' · ')]);
      if (v.time_to_value) arr.push(['Time to value', v.time_to_value]);
      const beats = Array.isArray(es.beats) ? es.beats.join(' · ') : (es.esqueleto || '');
      arr.push(['Estructura', [es.tipo, beats, es.re_hooks, es.cobertura].filter(Boolean).join(' — ')]);
      if (v.distribucion_valor) arr.push(['Distribución', v.distribucion_valor]);
      if (v.valor) arr.push(['Valor', v.valor]);
      if (v.output_value) arr.push(['Output value', v.output_value]);
      if (v.autoridad) arr.push(['Autoridad', v.autoridad]);
      if (v.why_should_see || v.why) arr.push(['Why (viewer)', v.why_should_see || v.why]);
      const edTxt = [ed.ritmo_cortes, ed.texto_pantalla, ed.broll, ed.subtitulos].filter(Boolean).join(' · ');
      if (edTxt) arr.push(['Edición', edTxt]);
      arr.push(['CTA', [ct.tipo, ct.verbatim ? '— ' + ct.verbatim : '', ct.momento].filter(Boolean).join(' · ')]);
      if (v.destino_cta) arr.push(['Destino CTA', v.destino_cta]);
      if (v.elementos_estrategia) arr.push(['Estrategia', v.elementos_estrategia]);
      if (Array.isArray(v.tiene) && v.tiene.length) arr.push(['Tiene', v.tiene.join(' · ')]);
      if (Array.isArray(v.falta) && v.falta.length) arr.push(['Falta', v.falta.join(' · ')]);
      return arr;
    }
    // sección «Audiencia»: señales leídas (comentarios) + demanda destilada por la etapa
    // «audiencia» del pipeline. La lectura la corre el workflow n8n Audiencia (cada 12 h).
    function renderAudienciaAdmin() {
      const box = $('#audbox');
      if (!box) return;
      const a = S.D.audiencia || { total: 0, ultima: "", senales: [] };
      let dem = null;
      try { dem = JSON.parse(S.D.client.audiencia_demanda || 'null'); } catch (e) {}
      let html = '<p style="font-size:15px;">' + (a.total
        ? '<b>' + a.total + '</b> comentario(s) leído(s)' + (a.ultima ? ' · última lectura ' + esc(a.ultima) : '')
        : 'Sin señales todavía: la lectura corre con el workflow n8n «content.fuel — Audiencia» (cada 12 h) una vez la cuenta IG esté conectada y con permiso de comentarios.') + '</p>';
      if (dem) {
        const demanda = Array.isArray(dem.demanda) ? dem.demanda : [];
        const objeciones = Array.isArray(dem.objeciones) ? dem.objeciones : [];
        const emergentes = Array.isArray(dem.temas_emergentes) ? dem.temas_emergentes : [];
        const nMen = (x) => esc(String((x === 0 || x) ? x : '—'));
        if (demanda.length) {
          html += '<label style="margin-top:12px;">Demanda destilada, de más a menos repetida</label>' +
            '<div class="scrollx"><table><thead><tr><th style="width:38%;">Tema</th><th style="width:12%;">Tipo</th><th style="width:10%;">Menciones</th><th style="width:20%;">Citas</th><th style="width:20%;">Uso sugerido</th></tr></thead><tbody>' +
            demanda.map((x) => '<tr><td><b>' + esc(x.tema || '') + '</b>' + (x.por_que ? '<div class="hint">' + esc(x.por_que) + '</div>' : '') + '</td>' +
              '<td class="rend">' + esc(x.tipo || '—') + '</td><td class="rend">' + nMen(x.menciones) + '</td>' +
              '<td class="rend">' + esc(Array.isArray(x.citas) ? x.citas.join(' · ') : (x.citas || '—')) + '</td>' +
              '<td class="rend">' + esc(x.uso_sugerido || '—') + '</td></tr>').join('') + '</tbody></table></div>';
        }
        if (objeciones.length) {
          html += '<label style="margin-top:14px;">Objeciones / frenos de compra</label>' +
            '<div class="scrollx"><table><thead><tr><th style="width:40%;">Objeción</th><th style="width:12%;">Menciones</th><th style="width:48%;">Respuesta sugerida (en contenido)</th></tr></thead><tbody>' +
            objeciones.map((o) => '<tr><td>' + esc(o.objecion || '') + '</td><td class="rend">' + nMen(o.menciones) + '</td><td>' + esc(o.respuesta_sugerida || '—') + '</td></tr>').join('') + '</tbody></table></div>';
        }
        if (emergentes.length) {
          html += '<label style="margin-top:14px;">Temas emergentes</label>' +
            '<div class="scrollx"><table><thead><tr><th style="width:34%;">Tema</th><th style="width:12%;">Menciones</th><th style="width:54%;">Señal</th></tr></thead><tbody>' +
            emergentes.map((t) => '<tr><td><b>' + esc(t.tema || '') + '</b></td><td class="rend">' + nMen(t.menciones) + '</td><td class="hint">' + esc(t.senal || '') + '</td></tr>').join('') + '</tbody></table></div>';
        }
        if (dem.ponderacion) html += campo('Ponderación para el plan', dem.ponderacion);
      }
      html += '<p style="margin-top:12px;"><button class="btn sec mini" id="aud_read">' + ico('refresco') + ' Leer comentarios ahora</button><span class="hint" style="margin-left:10px;">Lectura puntual (mismo proceso que el cron de 12 h).</span></p><div class="fb" id="aud_fb"></div>';
      if ((a.senales || []).length) {
        html += '<label style="margin-top:14px;">Últimos comentarios leídos</label>' + a.senales.map((x) =>
          '<div class="refitem" style="font-size:14px;">' + esc(x.autor || '?') + (x.likes ? ' <span class="hint" style="display:inline;">(' + x.likes + ' ♥)</span>' : '') + ': «' + esc((x.texto || '').slice(0, 220)) + '»' + (x.publicado_ts ? ' <span class="hint" style="display:inline;">' + esc(String(x.publicado_ts).slice(0, 10)) + '</span>' : '') + '</div>').join('');
      }
      box.innerHTML = html;
      const ar = $('#aud_read');
      if (ar) ar.onclick = async () => {
        ar.disabled = true; ar.textContent = 'Leyendo…';
        try {
          const r = await api('/api/admin/client/' + S.cid + '/audiencia-read', { method: 'POST' });
          if (!r.ok) throw new Error(r.error || 'La lectura no respondió');
          fb('#aud_fb', 'Leídos ' + r.leidos + ' comentario(s) (' + (r.señales || 0) + ' nuevos).', true);
          await abrirFicha(S.cid);
        } catch (e) { fb('#aud_fb', e.message, false); ar.disabled = false; ar.innerHTML = ico('refresco') + ' Leer comentarios ahora'; }
      };
    }
    // sección «Informe de nicho»: renderiza el JSON de la etapa informe (piezas[] del top +
    // diagnóstico + estructuras + destilado + perfiles + huecos) — transparencia del criterio.
    function renderInforme() {
      const box = $('#infbox');
      if (!box) return;
      const raw = S.D.client.nicho_informe || '';
      if (!raw) {
        box.innerHTML = '<p style="color:var(--gris);">Sin informe aún: se genera en la etapa «informe» tras la recolección (necesita material de los referentes del nicho).</p>';
        return;
      }
      if (!S.inf || S.inf.raw !== raw) {
        let dd = null;
        try { dd = JSON.parse(raw); } catch (e) {}
        S.inf = { raw: raw, data: dd };
      }
      const d = S.inf.data;
      if (!d) { box.innerHTML = '<p style="color:var(--rojo);">Informe ilegible.</p>'; return; }
      const diag = d.diagnostico || {}, mat = d.material || {};
      const piezas = Array.isArray(d.piezas) ? d.piezas : [];
      const est = Array.isArray(d.estructuras) ? d.estructuras : [];
      const dest = d.destilado || {};
      const perf = Array.isArray(d.perfiles) ? d.perfiles : [];
      const huecos = Array.isArray(d.huecos) ? d.huecos : [];
      // TABLA: una fila por pieza del top (anatomía en columnas) + desglose completo plegable
      const filaPieza = (v) => {
        const h = v.hook || {}, es = v.estructura_guion || v.estructura || {}, ct = v.cta || {};
        return '<tr>' +
          '<td><b>' + esc(v.ref || '') + '</b>' +
            (v.url ? '<br><a class="reflink" target="_blank" rel="noopener" href="' + esc(v.url) + '">abrir pieza</a>' : '') + '</td>' +
          '<td>' + chipTx(rec(h.tipo, 60)) + (h.verbatim ? '<div class="hint">' + esc(rec(h.verbatim, 130)) + '</div>' : '') + '</td>' +
          '<td class="rend">' + esc(rec(es.tipo, 60) || '—') + '</td>' +
          '<td>' + chipTx(rec(ct.tipo, 60)) + (ct.verbatim ? '<div class="hint">' + esc(rec(ct.verbatim, 110)) + '</div>' : '') + '</td>' +
          '<td><span style="font-size:13.5px;">' + esc(rec(v.why_should_see || v.why || '—', 150)) + '</span></td>' +
          '<td class="rend" style="white-space:normal;">' + esc(v.metricas || '—') + '</td>' +
          '</tr>' +
          '<tr class="fsub"><td colspan="6"><details><summary>Desglose completo · 11 apartados (transparencia del criterio)</summary>' +
            piezaCampos(v).map(([l, x]) => campo(l, x)).join('') + '</details></td></tr>';
      };
      box.innerHTML =
        '<p class="hint" style="margin-top:0;">' + (mat.captura ? esc(mat.captura) : '') + (mat.avisos ? ' · Avisos: ' + esc(mat.avisos) : '') + '</p>' +
        '<label style="margin-top:12px;">Diagnóstico del nicho</label>' +
        campo('Deseo', diag.deseo_dominante) + campo('Awareness', diag.awareness) + campo('Sofisticación', diag.sofisticacion) + campo('Evidencia', diag.evidencia) +
        (piezas.length
          ? '<label style="margin-top:16px;">Piezas del top (' + piezas.length + '), anatomía</label>' +
            '<div class="scrollx"><table><thead><tr><th style="width:13%;">Pieza</th><th style="width:21%;">Tipo de hook</th><th style="width:11%;">Estructura</th><th style="width:15%;">CTA</th><th style="width:26%;">Tema / para quién (why)</th><th style="width:14%;">Métricas</th></tr></thead><tbody>' +
            piezas.map(filaPieza).join('') + '</tbody></table></div>'
          : '<p class="hint" style="margin-top:10px;">Sin piezas desglosadas en este informe (el material no traía guiones/visuales suficientes, mira los huecos).</p>') +
        (est.length
          ? '<label style="margin-top:16px;">Estructuras que se repiten</label>' +
            '<div class="scrollx"><table><thead><tr><th style="width:16%;">Nombre</th><th style="width:44%;">Esqueleto</th><th style="width:26%;">Ejemplo</th><th style="width:14%;">Fuentes</th></tr></thead><tbody>' +
            est.map((e) => '<tr><td><b>' + esc(e.nombre || '') + '</b></td><td>' + esc(e.esqueleto || '') + '</td><td class="rend" style="white-space:normal;">' + esc(rec(e.ejemplo_verbatim, 140) || '—') + '</td><td class="rend">' + esc(e.fuentes || '') + '</td></tr>').join('') + '</tbody></table></div>'
          : '') +
        '<label style="margin-top:16px;">Destilado (reglas para redactar)</label>' +
        campo('Reglas', dest.reglas) + campo('Ángulos', dest.angulos) + campo('Hooks', dest.hooks) + campo('Temas', dest.temas) + campo('Tabúes', dest.tabues) +
        (perf.length
          ? '<label style="margin-top:16px;">Perfiles de referentes</label>' +
            '<div class="scrollx"><table><thead><tr><th style="width:14%;">Handle</th><th style="width:24%;">Voz</th><th style="width:22%;">Formato</th><th style="width:24%;">Ángulos</th><th style="width:16%;">Frecuencia</th></tr></thead><tbody>' +
            perf.map((pf) => '<tr><td><b>' + esc(pf.handle || '') + '</b></td><td>' + esc(rec(pf.voz, 160) || '—') + '</td><td>' + esc(rec(pf.formato, 150) || '—') + '</td><td>' + esc(rec(pf.angulos, 160) || '—') + '</td><td class="rend" style="white-space:normal;">' + esc(rec(pf.frecuencia, 120) || '—') + '</td></tr>').join('') + '</tbody></table></div>'
          : '') +
        (huecos.length ? '<label style="margin-top:16px;">Huecos</label>' + huecos.map((x) => '<div class="refitem" style="font-size:14px;">' + esc(x) + '</div>').join('') : '');
    }
    function renderForenseCliente() {
      const box = $('#fclbox');
      if (!box) return;
      const estado = S.D.client.forense_cliente_estado || '';
      const raw = S.D.client.forense_cliente || '';
      if (!raw) {
        box.innerHTML = '<p style="color:var(--gris);">' + (estado === 'omitida'
          ? 'Omitida: el cliente no tenía contenido propio declarado. Rellena «Sus redes (IG / YouTube)» en la ficha y vuelve a lanzar «Analizar».'
          : 'Sin desglose aún. Se genera en el pipeline (tras el informe) con el material de SUS redes: métricas de su universo + transcripciones de sus top performers (JEV o material manual). Requiere «Sus redes» en la ficha antes de Analizar.') + '</p>';
        return;
      }
      if (!S.fcl || S.fcl.raw !== raw) S.fcl = { raw: raw, data: parseForense(raw), edit: false };
      const d = S.fcl.data;
      if (!d) {
        box.innerHTML = '<p style="color:var(--rojo);">Desglose ilegible, descártalo para que el ciclo lo regenere.</p>' +
          (estado === 'propuesta' ? '<p style="margin-top:10px;"><button class="btn sec mini" id="fcl_desc" style="color:var(--rojo);border-color:var(--rojo);">' + ico('x') + ' Descartar</button></p>' : '') +
          '<div class="fb" id="fcl_fb"></div>';
        const rd0 = $('#fcl_desc'); if (rd0) rd0.onclick = descartarForense;
        return;
      }
      const tips = d.tips || {};
      const vids = Array.isArray(d.videos) ? d.videos : [];
      const huecos = Array.isArray(d.huecos) ? d.huecos : [];
      const met = d.metricas || {};
      const mat = d.material || {};
      const tipsVal = (k) => (Array.isArray(tips[k]) ? tips[k] : []);
      const editando = estado === 'propuesta' || (S.fcl && S.fcl.edit);
      const chip = (t, col) => '<span class="tipochip" style="border-color:' + col + ';color:' + col + ';">' + t + '</span>';
      const estLinea = estado === 'propuesta' ? chip('Propuesta, pendiente de tu aprobación', 'var(--oro)')
        : estado === 'aprobada' ? chip('Aprobada, alimenta al redactor', 'var(--esmeralda)')
        : estado === 'descartada' ? chip('DESCARTADA', 'var(--gris)')
        : chip('SIN RESOLVER', 'var(--gris)');
      const COL_V = { fuerte: 'var(--esmeralda)', medio: 'var(--oro)', debil: 'var(--bronce)', 'débil': 'var(--bronce)', flojo: 'var(--naranja)' };
      const chipVerdicto = (x) => { if (!x) return ''; const col = COL_V[String(x).toLowerCase()] || 'var(--gris)'; return '<span class="tipochip" style="border-color:' + col + ';color:' + col + ';">' + esc(String(x).toUpperCase()) + '</span>'; };
      const filaVid = (v) => {
        const h = v.hook || {}, es = v.estructura_guion || v.estructura || {}, ct = v.cta || {};
        return '<tr>' +
          '<td><b>' + esc(v.ref || '') + '</b>' + (v.titulo ? '<div class="hint">' + esc(rec(v.titulo, 90)) + '</div>' : '') +
            (v.url ? '<a class="reflink" target="_blank" rel="noopener" href="' + esc(v.url) + '">abrir</a>' : '') + '</td>' +
          '<td>' + chipTx(rec(h.tipo, 60)) + ' ' + chipVerdicto(h.veredicto) + (h.verbatim ? '<div class="hint">' + esc(rec(h.verbatim, 120)) + '</div>' : '') + '</td>' +
          '<td class="rend">' + esc(rec(es.tipo, 60) || '—') + '</td>' +
          '<td>' + chipTx(rec(ct.tipo, 60)) + (ct.verbatim ? '<div class="hint">' + esc(rec(ct.verbatim, 100)) + '</div>' : '') + '</td>' +
          '<td class="rend" style="white-space:normal;">' + esc(v.metricas || '—') + '</td>' +
          '</tr>' +
          '<tr class="fsub"><td colspan="5"><details><summary>Desglose completo (anatomía vídeo a vídeo)</summary>' +
            piezaCampos(v).map(([l, x]) => campo(l, x)).join('') + '</details></td></tr>';
      };
      const tipsHtml = editando
        ? '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">' + TIPS_ORDEN.map(([k, lbl]) => '<div><label>' + lbl + '</label><textarea id="fcl_t_' + k + '" rows="3" style="min-height:64px;" placeholder="Una instrucción por línea (con su, fuente: [C#])">' + esc(tipsVal(k).join('\\n')) + '</textarea></div>').join('') + '</div>'
        : TIPS_ORDEN.map(([k, lbl]) => tipsVal(k).length
            ? '<label style="margin-top:12px;">' + lbl + '</label>' + tipsVal(k).map((t) => '<div class="refitem">' + esc(t) + '</div>').join('')
            : '').join('');
      const acciones = editando
        ? '<p style="margin-top:16px;display:flex;gap:10px;flex-wrap:wrap;">' +
            '<button class="btn" id="fcl_save">' + ico('check') + ' ' + (estado === 'aprobada' ? 'Guardar tips' : 'Aprobar tips') + '</button>' +
            (estado === 'propuesta'
              ? '<button class="btn sec" id="fcl_desc" style="color:var(--rojo);border-color:var(--rojo);">' + ico('x') + ' Descartar propuesta</button>'
              : '<button class="btn sec" id="fcl_cancel">Cancelar</button>') +
          '</p>'
        : (estado === 'propuesta' || estado === 'aprobada' ? '<p style="margin-top:16px;"><button class="btn sec mini" id="fcl_edit">Editar tips</button></p>' : '');
      box.innerHTML =
        '<p style="font-size:15px;">' + estLinea + ' <span class="hint" style="display:inline;">' + (mat.captura ? esc(mat.captura) : '') + '</span></p>' +
        (mat.avisos ? '<p class="hint">Avisos: ' + esc(mat.avisos) + '</p>' : '') +
        (met.universo ? '<p class="hint" style="margin-top:6px;">Universo: ' + esc(met.universo) + (met.top ? ' · Top: ' + esc(met.top) : '') + (met.criterio ? ' · Criterio: ' + esc(met.criterio) : '') + '</p>' : '') +
        (vids.length
          ? '<label style="margin-top:14px;">Vídeos analizados (' + vids.length + '), anatomía</label>' +
            '<div class="scrollx"><table><thead><tr><th style="width:15%;">Pieza</th><th style="width:27%;">Tipo de hook</th><th style="width:13%;">Estructura</th><th style="width:18%;">CTA</th><th style="width:15%;">Métricas</th></tr></thead><tbody>' +
            vids.map(filaVid).join('') + '</tbody></table></div>'
          : '<p style="color:var(--gris);margin-top:10px;">Sin vídeos con transcripción en esta propuesta (mira los huecos).</p>') +
        (huecos.length ? '<label style="margin-top:16px;">Huecos</label>' + huecos.map((x) => '<div class="refitem" style="font-size:14px;">' + esc(x) + '</div>').join('') : '') +
        '<label style="margin-top:16px;">Tips de experiencia propia (lo que YA le funciona)</label>' +
        (tipsHtml || '<p style="color:var(--gris);font-size:14px;">Sin tips en esta propuesta.</p>') +
        acciones + '<div class="fb" id="fcl_fb"></div>';

      const sv = $('#fcl_save');
      if (sv) sv.onclick = async () => {
        const tipsOut = {};
        TIPS_ORDEN.forEach(([k]) => {
          const ta = $('#fcl_t_' + k);
          tipsOut[k] = ta ? ta.value.split('\\n').map((x) => x.trim()).filter(Boolean) : tipsVal(k);
        });
        try {
          await api('/api/admin/client/' + S.cid + '/forense-cliente/aprobar', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ tips: tipsOut }) });
          S.D.client.forense_cliente_estado = 'aprobada';
          S.D.client.experiencia_tips = JSON.stringify(tipsOut);
          S.fcl = null;
          renderForenseCliente();
          fb('#fcl_fb', 'Tips aprobados, ya alimentan al redactor y al perfil', true);
        } catch (e) { fb('#fcl_fb', e.message, false); }
      };
      const ed = $('#fcl_edit');
      if (ed) ed.onclick = () => { S.fcl.edit = true; renderForenseCliente(); };
      const cc2 = $('#fcl_cancel');
      if (cc2) cc2.onclick = () => { S.fcl.edit = false; renderForenseCliente(); };
      const rd = $('#fcl_desc');
      if (rd) rd.onclick = descartarForense;
    }
    async function descartarForense() {
      if (!confirm('¿Descartar la propuesta de desglose? Los tips no alimentarán al redactor y el pipeline sigue.')) return;
      try {
        await api('/api/admin/client/' + S.cid + '/forense-cliente/descartar', { method: 'POST' });
        S.D.client.forense_cliente_estado = 'descartada';
        S.D.client.experiencia_tips = '';
        S.fcl = null;
        renderForenseCliente();
        fb('#fcl_fb', 'Propuesta descartada, el pipeline sigue con el perfil', true);
      } catch (e) { fb('#fcl_fb', e.message, false); }
    }
    // ================= CENTRO DE MANDOS (2026-10-02) =================
    // Absorbe el antiguo renderPipeline: barra del journey con las etapas REALES del cliente
    // (GET /api/admin/client/:id/mandos → estado + note por etapa), contadores de la mesa de
    // guiones y de la forense, acción contextual de la etapa activa y el material manual + kw
    // del auto-link UTM que ya existían.
    // Máquina de estados: '' → recoleccion → informe → perfil → playbook → estrategia →
    // redaccion → plan_propuesto → plan_enviado → forense (vuelve a '' al cerrar el ciclo).
    const ETAPA_EST = {
      hecha: { col: 'var(--esmeralda)', icono: 'check', lbl: 'Hecha' },
      en_curso: { col: 'var(--oro)', icono: 'refresco', lbl: 'En curso' },
      pendiente: { col: 'var(--gris-suave)', icono: '', lbl: 'Pendiente' },
      bloqueada: { col: 'var(--gris)', icono: 'candado', lbl: 'Bloqueada' },
      error: { col: 'var(--rojo)', icono: 'alerta', lbl: 'Error' },
    };
    const ACCION_ICO = { analizar: 'rayo', reintentar: 'refresco', autorizar: 'check', enviar: 'flecha', mesa: 'ojo', referentes: 'usuario', forense: 'ojo', 'completar-ficha': 'rayo', 'buscar-referentes': 'usuario', ficha: 'ojo', ponderaciones: 'grafico' };
    // Tabs de la ficha por áreas (2026-10-09): activa un pane, guarda la elección y re-mide
    // los textareas que quedan visibles (los ocultos miden 0 con display:none).
    const actTab = (name) => {
      S.tabf = name;
      document.querySelectorAll('.tabf').forEach((t) => t.classList.toggle('active', t.dataset.tab === name));
      document.querySelectorAll('.tabpane').forEach((p) => p.classList.toggle('active', p.id === 'tab-' + name));
      document.querySelectorAll('#tab-' + name + ' textarea.f, #tab-' + name + ' .tabla-c textarea').forEach((t) => {
        t.style.height = 'auto'; t.style.height = (t.scrollHeight + 2) + 'px';
      });
    };
    const irA = (sel) => {
      const el = $(sel);
      if (!el) return;
      const pane = el.closest('.tabpane');
      if (pane && !pane.classList.contains('active')) actTab(pane.id.replace('tab-', ''));
      setTimeout(() => el.scrollIntoView({ behavior: 'smooth', block: 'start' }), 40);
    };
    async function renderMandos() {
      const box = $('#mandosbox');
      if (!box) return;
      let M;
      try { M = await api('/api/admin/client/' + S.cid + '/mandos'); }
      catch (e) { box.innerHTML = '<div class="fb bad">No se pudo cargar el centro de mandos: ' + esc(e.message) + '</div>'; return; }
      if (!document.body.contains(box)) return; // la ficha se cerró mientras cargaba
      S.mandos = M;
      const c = S.D.client;
      const estado = M.client.pipeline_status || '';
      const esError = (M.client.pipeline_note || '').indexOf('ERROR:') === 0;
      const colChip = esError ? 'var(--rojo)' : (['plan_enviado', 'forense'].indexOf(estado) !== -1 ? 'var(--esmeralda)' : (estado ? 'var(--oro)' : 'var(--gris)'));
      const etapas = (M.etapas || []).map((e) => {
        const d = ETAPA_EST[e.estado] || ETAPA_EST.pendiente;
        return '<div class="etapa ' + esc(e.estado) + '"' + (e.note ? ' title="' + esc(e.note) + '"' : '') + '>' +
          '<div class="et-top"><span class="et-dot" style="background:' + d.col + '">' + (d.icono ? ico(d.icono, 10) : '') + '</span>' +
          '<span class="et-lbl">' + esc(e.label) + '</span></div>' +
          (e.note ? '<div class="et-note">' + esc(e.note) + '</div>' : '') + '</div>';
      }).join('');
      const acc = M.accion || null;
      const botonAcc = acc && acc.tipo !== 'forense'
        ? '<button class="btn" id="mnd_accion" data-tipo="' + esc(acc.tipo) + '">' + ico(ACCION_ICO[acc.tipo] || 'flecha') + ' ' + esc(acc.label) + '</button>' +
          (acc.note ? '<span class="hint" style="margin:0;">' + esc(acc.note) + '</span>' : '')
        : (acc && acc.tipo === 'forense' ? '<span class="hint" style="margin:0;">Ciclo en revisión forense, se cierra al aprobar todos los análisis.</span>' : '');
      const puedeArrancar = !!(acc && acc.tipo === 'analizar');
      const mesa = M.mesa || {}, fore = M.forense || {}, q = mesa.quincena;
      box.innerHTML =
        '<div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap;">' +
          '<span class="tipochip" style="border-color:' + colChip + ';color:' + colChip + ';">' + esc(PIPELINE[estado] || 'sin iniciar') + '</span>' +
          (M.client.pipeline_note ? '<span class="rend">' + esc(M.client.pipeline_note) + '</span>' : '') +
        '</div>' +
        '<div class="journey">' + etapas + '</div>' +
        '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:16px;">' + botonAcc +
          '<button class="btn sec mini" id="pipe_analizar_yt"' + (puedeArrancar ? '' : ' disabled') + '>' + ico('rayo') + ' Analizar (YouTube largo)</button>' +
          (acc && acc.tipo === 'mesa' ? '' : '<button class="btn sec mini" id="mnd_irmesa">' + ico('ojo') + ' Mesa de guiones</button>') +
        '</div>' +
        '<div class="mesaline">' +
          '<span class="resumen">' + ico('calendario') + ' ' + (q ? esc(q.label) + ' · <b>' + mesa.aprobadas + '/' + mesa.total + '</b> aprobadas' + (mesa.pendientes ? ' · ' + mesa.pendientes + ' pendientes' : '') + (mesa.rechazadas ? ' · ' + mesa.rechazadas + ' rechazadas' : '') : 'sin quincena propuesta') + '</span>' +
          '<span class="resumen">' + ico('ojo') + ' forense: <b>' + fore.aprobadas + '/' + fore.total + '</b> aprobadas' + (fore.pendientes ? ' · ' + fore.pendientes + ' pendientes' : '') + '</span>' +
          '<span class="resumen">' + ico('usuario') + ' referentes: ' + (M.referentes.estado === 'aprobada' ? 'aprobados' : (M.referentes.estado === 'propuesta' ? 'propuesta por revisar' : 'sin propuesta')) + '</span>' +
          '<span class="resumen">' + ico('grafico') + ' material: ' + (M.material.ready ? 'listo (' + M.material.size + ' car.)' : 'sin material manual') + '</span>' +
        '</div>' +
        ((estado === 'recoleccion' || estado === 'yt_recoleccion')
          ? '<div style="margin-top:16px;border:1px dashed var(--linea);border-radius:10px;padding:16px;">' +
            '<label>Material manual (fallback mientras JEV no corre)</label>' +
            '<textarea id="pipe_material" rows="8" placeholder="Pega capturas en texto, comentarios, avisos, datos del nicho… lo que alimente al agente de análisis.">' + esc(c.material_bruto || '') + '</textarea>' +
            '<p style="margin-top:10px;"><button class="btn" id="pipe_matready">Material listo ' + ico('check') + '</button>' +
            '<span class="hint" style="margin-left:12px;">Se guarda y queda servible en la cola del pipeline.</span></p>' +
            ((S.D.recoleccion || []).length
              ? '<label style="margin-top:16px;">Tareas de recolección</label>' +
                (S.D.recoleccion || []).map((r) => {
                  const col = r.estado === 'hecha' ? 'var(--esmeralda)' : 'var(--oro)';
                  return '<div class="refitem"><span class="tipochip" style="border-color:' + col + ';color:' + col + ';">' + (r.estado === 'hecha' ? 'Hecha' : 'Pendiente') + '</span>' +
                    (r.tipo === 'cliente' ? ' <span class="tipochip" style="border-color:var(--tinta);">Cliente</span>' : '') + esc(r.handle) +
                    (r.plataforma ? ' <span class="hint" style="display:inline;">' + esc(r.plataforma) + '</span>' : '') +
                    (r.url ? ' <a class="reflink" target="_blank" rel="noopener" href="' + esc(r.url) + '">' + esc(r.url) + '</a>' : '') + '</div>';
                }).join('')
              : '<p class="hint" style="margin-top:12px;">Sin tareas de recolección.</p>') +
            '<div class="fb" id="pipe_fb"></div></div>'
          : '') +
        '<div class="row c3" style="margin-top:16px;align-items:end;">' +
          '<div><label>Palabra clave para auto-link UTM</label><input id="pipe_kw" value="' + esc(c.kw_default || '') + '" placeholder="p. ej. mentoría madrid"></div>' +
          '<div><button class="btn sec" id="pipe_kwsave">Guardar kw</button></div><div></div></div>' +
        '<p class="hint">Si hay kw definida, cada toma aprobada genera/reutiliza automáticamente su link /l/{slug} con UTM (campaign=kw · content=video_ref), ver panel Atribución.</p>' +
        '<div class="fb" id="mnd_fb"></div><div class="fb" id="pipe_fb2"></div>';
      // cabecera de la ficha (2026-10-09): el estado del pipeline, visible de un vistazo
      const hc = $('#pipechip');
      if (hc) hc.innerHTML = '<span class="tipochip" style="border-color:' + colChip + ';color:' + colChip + ';">' + esc(PIPELINE[estado] || 'sin iniciar') + '</span>' +
        (esError ? ' <span class="badge err">error</span>' : '');
      const ba = $('#mnd_accion');
      if (ba) ba.onclick = async () => {
        const tipo = ba.dataset.tipo;
        if (tipo === 'analizar') {
          ba.disabled = true; ba.textContent = 'Arrancando…';
          try {
            const r = await api('/api/admin/client/' + S.cid + '/analizar', { method: 'POST' });
            abrirFicha(S.cid, 'Pipeline arrancado: ' + r.tareas + ' tarea(s) de recolección');
          } catch (e) { fb('#mnd_fb', e.message, false); ba.disabled = false; ba.innerHTML = ico('rayo') + ' Analizar'; }
          return;
        }
        if (tipo === 'reintentar') {
          await renderMandos();
          fb('#mnd_fb', 'Estado actualizado, el runner reintenta la etapa solo (cron */5).', true);
          return;
        }
        if (tipo === 'autorizar') { irA('#estrbox'); fb('#mnd_fb', 'Revisa y confirma la estrategia en «Estrategia de cliente» para autorizar la redacción.', true); return; }
        if (tipo === 'referentes') { irA('#refbox'); fb('#mnd_fb', 'Revisa y aprueba los referentes en «Referentes del nicho».', true); return; }
        if (tipo === 'forense_cliente') { irA('#fclbox'); fb('#mnd_fb', 'Revisa el desglose vídeo a vídeo y aprueba los tips en «Desglose de sus vídeos».', true); return; }
        // circuito de arranque (2026-10-02): completar ficha → aplicar → buscar referentes → aprobar → Analizar
        if (tipo === 'completar-ficha') {
          ba.disabled = true;
          try {
            await api('/api/admin/client/' + S.cid + '/completar-ficha', { method: 'POST' });
            abrirFicha(S.cid, 'Agente en marcha: propuesta de ficha en ≤5 min, llegará arriba para aplicar (si quieres adjuntar el transcript antes, usa el dropbox de «Onboarding»)');
          } catch (e) { fb('#mnd_fb', e.message, false); ba.disabled = false; }
          return;
        }
        if (tipo === 'buscar-referentes') {
          ba.disabled = true;
          try {
            await api('/api/admin/client/' + S.cid + '/buscar-referentes', { method: 'POST' });
            abrirFicha(S.cid, 'Agente investigador en marcha: propuesta de referentes en ≤5 min, se aprueba en «Referentes del nicho»');
          } catch (e) { fb('#mnd_fb', e.message, false); ba.disabled = false; }
          return;
        }
        if (tipo === 'ficha') { irA('#fpropbox'); fb('#mnd_fb', 'Revisa la propuesta de ficha de arriba: Aplicar o Descartar.', true); return; }
        if (tipo === 'ponderaciones') { irA('#pondbox'); fb('#mnd_fb', 'Revisa la propuesta y confirma en «Ponderaciones de la quincena», la redacción no corre hasta confirmar.', true); return; }
        if (tipo === 'mesa') { location.hash = 'mesa/' + S.cid; return; }
        if (tipo === 'enviar') {
          const q2 = (S.mandos && S.mandos.mesa && S.mandos.mesa.quincena) || null;
          if (!confirm('¿Enviar ' + (q2 ? q2.label : 'la quincena') + ' al cliente? Aparecerá completa en su calendario.')) return;
          ba.disabled = true;
          try {
            const r = await api('/api/admin/client/' + S.cid + '/plan-enviar', { method: 'POST' });
            abrirFicha(S.cid, 'Quincena enviada al cliente: ' + r.piezas + ' piezas (' + r.quincena.label + ')');
          } catch (e) { fb('#mnd_fb', e.message, false); ba.disabled = false; }
          return;
        }
      };
      const irm = $('#mnd_irmesa');
      if (irm) irm.onclick = () => { location.hash = 'mesa/' + S.cid; };
      // rama YouTube largo (F1): mismo gate y tareas; estado inicial yt_recoleccion → yt_redaccion
      const pay = $('#pipe_analizar_yt');
      if (pay) pay.onclick = async () => {
        pay.disabled = true; pay.textContent = 'Arrancando…';
        try {
          const r = await api('/api/admin/client/' + S.cid + '/analizar', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ rama: 'yt' }) });
          abrirFicha(S.cid, 'Rama YouTube arrancada: ' + r.tareas + ' tarea(s) de recolección (playbook YT)');
        } catch (e) { fb('#pipe_fb2', e.message, false); pay.disabled = false; pay.innerHTML = ico('rayo') + ' Analizar (YouTube largo)'; }
      };
      const pm = $('#pipe_matready');
      if (pm) pm.onclick = async () => {
        try {
          await api('/api/admin/client/' + S.cid + '/material', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ material: $('#pipe_material').value }) });
          fb('#pipe_fb', 'Material guardado, servible para el agente', true);
        } catch (e) { fb('#pipe_fb', e.message, false); }
      };
      const pk = $('#pipe_kwsave');
      if (pk) pk.onclick = async () => {
        try {
          await api('/api/admin/client/' + S.cid + '/estrategia', { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ kw_default: $('#pipe_kw').value }) });
          fb('#pipe_fb2', 'Kw guardada', true);
        } catch (e) { fb('#pipe_fb2', e.message, false); }
      };
    }
    // ================= ESTRATEGIA DE CLIENTE (P2) =================
    // Medios (chips multi-add de la casa + campo libre) + funnel. El agente redactor propone
    // (estrategia_estado='propuesta' → los valores propuestos llegan precargados en
    // estrategia_medios/estrategia_funnel); Pablo ajusta y Guardar confirma (PATCH con confirmar=true).
    function renderEstrategia() {
      const box = $('#estrbox');
      if (!box) return;
      const c = S.D.client;
      let medios = [];
      try { medios = JSON.parse(c.estrategia_medios || '[]'); } catch (e) {}
      if (!Array.isArray(medios)) medios = [];
      if (!S.estr) S.estr = { medios: medios.slice() };
      const est = c.estrategia_estado || '';
      const estChip = est === 'confirmada'
        ? '<span class="tipochip" id="estr_estchip" style="border-color:var(--esmeralda);color:var(--esmeralda);">Confirmada</span>'
        : est === 'propuesta'
          ? '<span class="tipochip" id="estr_estchip" style="border-color:var(--oro);color:var(--oro);">Propuesta del agente</span>'
          : '<span class="tipochip" id="estr_estchip" style="border-color:var(--gris);color:var(--gris);">Sin estrategia</span>';
      box.innerHTML =
        '<div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap;">' + estChip +
        (est === 'propuesta' ? '<span class="hint" style="margin:0;">Propuesta del agente precargada, revísala; al guardar queda confirmada.</span>' : '') + '</div>' +
        '<label style="margin-top:16px;">Medios</label>' +
        '<div id="estrchips" style="margin:4px 0 10px;"></div>' +
        '<div class="row c3" style="align-items:end;">' +
          '<div><label>Añadir otro medio</label><input id="estr_otro" placeholder="p. ej. Podcast, X, Newsletter…"></div>' +
          '<div><button class="btn sec" id="estr_add">+ Añadir</button></div><div></div></div>' +
        '<label style="margin-top:16px;">Funnel (cómo convierte)</label>' +
        '<textarea id="estr_funnel" rows="7" placeholder="Tipo de funnel, CRM, inversión en publicidad, main offer, etapas de conversión, cómo educan / entretienen / convierten…">' + esc(c.estrategia_funnel || '') + '</textarea>' +
        '<p style="margin-top:12px;"><button class="btn" id="estr_save">Guardar estrategia (confirma)</button></p>' +
        '<div class="fb" id="estr_fb"></div>';
      repintaChipsEstr();
      $('#estr_add').onclick = () => {
        const v = $('#estr_otro').value.trim();
        if (!v) return fb('#estr_fb', 'Escribe el medio a añadir', false);
        if (S.estr.medios.indexOf(v) !== -1) return fb('#estr_fb', 'Ese medio ya está', false);
        if (S.estr.medios.length >= 12) return fb('#estr_fb', 'Máximo 12 medios', false);
        S.estr.medios.push(v);
        $('#estr_otro').value = '';
        repintaChipsEstr();
      };
      $('#estr_save').onclick = async () => {
        try {
          await api('/api/admin/client/' + S.cid + '/estrategia', { method: 'PATCH', headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ medios: S.estr.medios, funnel: $('#estr_funnel').value, confirmar: true }) });
          S.D.client.estrategia_estado = 'confirmada';
          const chip = $('#estr_estchip');
          if (chip) { chip.textContent = 'Confirmada'; chip.style.borderColor = 'var(--esmeralda)'; chip.style.color = 'var(--esmeralda)'; }
          fb('#estr_fb', 'Estrategia guardada y confirmada', true);
        } catch (e) { fb('#estr_fb', e.message, false); }
      };
    }
    function repintaChipsEstr() {
      const box = $('#estrchips');
      if (!box) return;
      box.innerHTML = MEDIOS_BASE.concat(S.estr.medios.filter((m) => MEDIOS_BASE.indexOf(m) === -1)).map((m) => {
        const on = S.estr.medios.indexOf(m) !== -1;
        return '<button type="button" data-estrchip="' + esc(m) + '" style="border:1.5px solid ' + (on ? 'var(--tinta)' : 'var(--linea)') + ';background:' + (on ? 'var(--hueso)' : 'var(--papel)') + ';color:' + (on ? 'var(--tinta)' : 'var(--gris)') + ';border-radius:999px;padding:6px 14px;margin:0 8px 8px 0;font-size:12px;cursor:pointer;">' + (on ? ico('check') + ' ' : '+ ') + esc(m) + '</button>';
      }).join('');
      box.querySelectorAll('[data-estrchip]').forEach((b) => b.onclick = () => {
        const m = b.dataset.estrchip;
        const i = S.estr.medios.indexOf(m);
        if (i !== -1) S.estr.medios.splice(i, 1);
        else { if (S.estr.medios.length >= 12) return fb('#estr_fb', 'Máximo 12 medios', false); S.estr.medios.push(m); }
        repintaChipsEstr();
      });
    }
    // ================= PONDERACIONES (SPEC-PONDERACIONES-ADMIN · F3) =================
    // La quincena en una pantalla: matriz de nicho (referentes × hook / tema / CTA con la
    // clasificación por colores del contrato §1.1), ofertas de la estrategia, performance del
    // cliente y comunidad; mezcla cliente↔nicho y fórmula final; peso propuesto (lo calcula el
    // runner: mapa fijo fuerte=3 · medio-fuerte=2 · medio=1 · flojo=0,5, normalizado) + peso
    // manual (manda siempre). Pablo confirma → gate: la redacción queda desbloqueada.
    //
    // Endpoints del contrato (worker, F1):
    //   GET    /api/admin/client/:id/ponderaciones            → propuesta + manuales + estado
    //   PATCH  /api/admin/client/:id/ponderaciones            → guarda manuales y mezcla
    //   POST   /api/admin/client/:id/ponderaciones/confirmar  → confirma el gate
    // Cuerpo de PATCH/POST (mismo, full-sync): { manuales:[{bloque, fila, variable,
    //   peso_manual:number|null}], mezcla_cliente:number|null, mezcla_manual:0|1 }.
    // El peso es de FILA (no de casilla): variable='hook,tema,cta' en nicho/performance (el
    // worker agrupa por (bloque, fila) y lo aplica a la fila entera), 'oferta' en estrategia
    // (resuelta por nombre en la tabla ofertas) y 'demanda' en comunidad — la UNIQUE de la
    // tabla ponderaciones es (client_id, bloque, fila, variable).
    //
    // Interfaz de datos worker↔UI — la fija el productor (worker.js pondPayload, 2026-10-09):
    //   { estado:''|'propuesta'|'confirmada'|'cambios_pendientes',
    //     mezcla_cliente: número (default 0,6), mezcla_manual: 0|1 (1 = fijada a mano),
    //     formula_final: texto compuesto por el worker, formula_ts: ts de la última confirmación,
    //     nicho:       [{ id, bloque:'nicho', fila, estado (derivado en el worker), peso_propuesto,
    //                     peso_manual, hook:{id,estado,tipo,verbatim}, tema:{id,estado,grupo_tema,
    //                     angulo,verbatim}, cta:{id,estado,tipo,verbatim} }],
    //     performance: [misma forma, bloque:'performance'],
    //     comunidad:   [{ id, fila, fuente:'comentario'|'dm', menciones, verbatim, estado,
    //                     peso_propuesto, peso_manual, refs }],
    //     ofertas:     [{ id, orden, nombre, descripcion, fuente, peso_propuesto, peso_manual }] }
    // Se tolera el envoltorio {ok, ponderaciones:{…}} y los alias del contrato (matriz_nicho,
    // celdas planas hook_tipo/hook_estado, formula:{final}). Si una fila no trae el estado de
    // fila ya derivado por el worker, la UI lo deriva de las 3 casillas con la regla del
    // contrato §1.1 (≥2 fuertes = fuerte · 1 fuerte + medio* = medio-fuerte · ≥2 medios = medio ·
    // resto flojo) — una sola regla, declarada; si el worker lo manda calculado, manda el suyo.
    // Las familias temáticas (grupos_tema del contrato) se derivan en lectura de las casillas
    // tema.grupo_tema / angulo persistidas — sin recuentos nuevos.
    // Colores de casilla del contrato [UI] (chips con texto, accesible): fondo por estado y
    // texto blanco salvo medio-fuerte (azul claro → texto oscuro #0f172a, regla del contrato).
    // La leyenda, los puntos de casilla y los chips de estado usan estos mismos colores.
    const POND_EST = {
      fuerte: { col: 'var(--pond-fuerte)', fg: 'var(--papel)', lbl: 'Fuerte' },
      medio_fuerte: { col: 'var(--pond-medio-fuerte)', fg: 'var(--pond-tinta)', lbl: 'Medio-fuerte' },
      medio: { col: 'var(--pond-medio)', fg: 'var(--papel)', lbl: 'Medio' },
      flojo: { col: 'var(--pond-flojo)', fg: 'var(--papel)', lbl: 'Flojo' },
    };
    const pondNum = (n) => ((n === 0 || n) && !isNaN(Number(n))) ? Number(n).toFixed(2).replace('.', ',') : '—';
    const pondCelda = (r, k) => {
      const n = r && r[k] && typeof r[k] === 'object' ? r[k] : null;
      const tipo = n ? (n.tipo || '') : ((r && r[k + '_tipo']) || '');
      const est = n ? (n.estado || '') : ((r && r[k + '_estado']) || '');
      const extra = n ? (n.verbatim || '') : ((r && (r[k + '_verbatim'] || (k === 'tema' ? (r.tema || '') : ''))) || '');
      const grupo = n ? (n.grupo_tema || '') : ((r && r.grupo_tema) || '');
      const angulo = n ? (n.angulo || '') : ((r && r.angulo) || '');
      return { tipo: String(tipo || ''), est: String(est || ''), extra: String(extra || ''), grupo: String(grupo || ''), angulo: String(angulo || '') };
    };
    const pondEstadoFila = (r) => {
      if (r && (r.estado_fila || r.estado)) return String(r.estado_fila || r.estado);
      const c = ['hook', 'tema', 'cta'].map((k) => pondCelda(r, k).est).filter(Boolean);
      if (!c.length) return '';
      const nF = c.filter((e) => e === 'fuerte').length;
      const nM = c.filter((e) => e === 'medio_fuerte' || e === 'medio').length;
      if (nF >= 2) return 'fuerte';
      if (nF === 1 && nM >= 1) return 'medio_fuerte';
      if (nM >= 2) return 'medio';
      return 'flojo';
    };
    const pondChipEst = (est) => {
      const d = POND_EST[est];
      return d
        ? '<span class="tipochip" style="background:' + d.col + ';border-color:' + d.col + ';color:' + d.fg + ';">' + d.lbl + '</span>'
        : '<span class="tipochip" style="border-color:var(--linea);color:var(--gris-suave);">Sin clasificar</span>';
    };
    const pondCeldaHtml = (r, k) => {
      const c = pondCelda(r, k);
      if (!c.tipo && !c.extra && !c.grupo) return '<span style="color:var(--gris-suave);">—</span>';
      const d = POND_EST[c.est];
      const col = d ? d.col : 'var(--hueso)';
      const fg = d ? d.fg : 'var(--gris)';
      return '<span class="pondcel" style="background:' + col + ';color:' + fg + ';">' +
        (c.tipo ? '<b>' + esc(c.tipo) + '</b>' : '') +
        (c.extra ? '<span style="display:block;font-size:11.5px;opacity:.92;">' + esc(c.extra) + '</span>' : '') +
        (c.grupo ? '<span style="display:block;font-size:11.5px;opacity:.92;">' + esc(c.grupo) + (c.angulo ? ' · ' + esc(c.angulo) : '') + '</span>' : '') + '</span>';
    };
    // El peso es de FILA: al guardar se escribe en las casillas que la fila tenga (nicho y
    // performance: hook/tema/cta — el worker las agrupa por (bloque, fila) al servir; comunidad:
    // 'demanda', la variable del escritor del hook; ofertas: 'oferta', resuelta por nombre).
    const pondPeso = (bloque, fila, variables, prop, manual) => {
      const filaK = String(fila || '').split('|').join('·');
      const tiene = (manual === 0 || manual) ? String(manual) : '';
      const place = (prop === 0 || prop) ? esc(String(prop).replace('.', ',')) : '—';
      return '<td class="rend">' + pondNum(prop) + '</td>' +
        '<td><input class="pondpeso" type="number" min="0" max="1" step="0.05" data-pd="' + esc(bloque + '|' + filaK + '|' + variables.join(',')) + '" value="' + esc(tiene) + '" placeholder="' + place + '"></td>';
    };
    // refs de una fila de matriz: viven en la casilla que los traiga (el hook los pone por celda)
    const pondRefs = (r) => {
      const c = r && r.hook && r.hook.refs ? r.hook.refs : (r && r.tema && r.tema.refs ? r.tema.refs : (r && r.cta && r.cta.refs ? r.cta.refs : ''));
      return String((r && r.refs) || c || '');
    };
    // fila de la matriz de nicho y de performance (misma forma del productor: fila × 3 casillas)
    const pondFilaRef = (r, bloque) => {
      const fila = String(r.fila || r.ref || r.handle || r.titulo || '');
      const refs = pondRefs(r);
      return '<tr>' +
        '<td><b>' + esc(fila || '—') + '</b>' +
          (r.titulo && r.titulo !== fila ? '<br><span class="hint">' + esc(r.titulo) + '</span>' : '') +
          (r.pieza ? '<br><span class="hint">' + esc(r.pieza) + '</span>' : '') +
          (r.metricas ? '<br><span class="hint">' + esc(r.metricas) + '</span>' : '') +
          (refs ? '<br><span class="hint">' + esc(refs) + '</span>' : '') + '</td>' +
        '<td>' + pondCeldaHtml(r, 'hook') + '</td>' +
        '<td>' + pondCeldaHtml(r, 'tema') + '</td>' +
        '<td>' + pondCeldaHtml(r, 'cta') + '</td>' +
        '<td>' + pondChipEst(pondEstadoFila(r)) + '</td>' +
        pondPeso(bloque, fila, ['hook', 'tema', 'cta'], r.peso_propuesto, r.peso_manual) + '</tr>';
    };
    const pondFilaComu = (r) => {
      const fila = String(r.fila || r.tema || '');
      const esDm = String(r.fuente || '') === 'dm';
      const men = (r.menciones === 0 || r.menciones) ? String(r.menciones) : '—';
      return '<tr><td><b>' + esc(fila || '—') + '</b>' +
          (r.verbatim && r.verbatim !== fila ? '<br><span class="hint">' + esc(String(r.verbatim).slice(0, 120)) + '</span>' : '') +
          (r.refs ? '<br><span class="hint">' + esc(String(r.refs)) + '</span>' : '') + '</td>' +
        '<td class="rend">' + (esDm ? '—' : men) + '</td>' +
        '<td class="rend">' + (esDm ? men : '<span class="tipochip" style="border-color:var(--linea);color:var(--gris-suave);">' + ico('candado', 11) + ' Fase 2</span>') + '</td>' +
        '<td>' + pondChipEst(String(r.estado || pondEstadoFila(r))) + '</td>' +
        pondPeso('comunidad', fila, ['demanda'], r.peso_propuesto, r.peso_manual) + '</tr>';
    };
    async function renderPonderaciones() {
      const box = $('#pondbox');
      if (!box) return;
      let P = null;
      try { P = await api('/api/admin/client/' + S.cid + '/ponderaciones'); }
      catch (e) { box.innerHTML = '<div class="fb bad">No se pudo cargar la propuesta de ponderaciones: ' + esc(e.message) + '</div>'; return; }
      if (!document.body.contains(box)) return; // la ficha se cerró mientras cargaba
      const R = (P && P.ponderaciones && typeof P.ponderaciones === 'object') ? P.ponderaciones : (P || {});
      const arr = (k, alias) => Array.isArray(R[k]) ? R[k] : (alias && Array.isArray(R[alias]) ? R[alias] : []);
      const matriz = arr('nicho', 'matriz_nicho'), ofertas = arr('ofertas'), perf = arr('performance'), comu = arr('comunidad'), grupos = arr('grupos_tema'), huecos = arr('huecos');
      const est = String(R.estado || '');
      const conf = est === 'confirmada';
      const porFirmar = conf || est === 'cambios_pendientes';
      const chip = conf
        ? '<span class="tipochip" style="border-color:var(--esmeralda);color:var(--esmeralda);">Confirmada</span>'
        : (est === 'cambios_pendientes'
          ? '<span class="tipochip" style="border-color:var(--oro);color:var(--oro);">Cambios por firmar</span>'
          : (est === 'propuesta'
            ? '<span class="tipochip" style="border-color:var(--oro);color:var(--oro);">Propuesta por confirmar</span>'
            : '<span class="tipochip" style="border-color:var(--gris);color:var(--gris);">Sin propuesta</span>'));
      const huecosHtml = huecos.length
        ? '<label style="margin-top:16px;">Huecos declarados (lo que no consta, no se rellena)</label>' +
          huecos.map((h) => '<div class="refitem" style="font-size:14px;">' + esc(typeof h === 'string' ? h : JSON.stringify(h)) + '</div>').join('')
        : '';
      let html = '<div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap;">' + chip +
        (R.quincena ? '<span class="rend">quincena ' + esc(String(R.quincena)) + '</span>' : '') +
        '<span class="hint" style="margin:0;">' + (conf
          ? 'Confirmada, la redacción corre con esta fórmula. Si tocas pesos, «Aprobar cambios» la vuelve a firmar.'
          : 'Revisa la propuesta, corrige a mano los pesos que quieras y confirma: hasta entonces el runner no redacta (gate).') + '</span></div>';
      // sin filas que ponderar no hay nada que confirmar: guía + huecos, sin mezcla ni botones
      if (!matriz.length && !ofertas.length && !perf.length && !comu.length) {
        const pe = String(S.D.client.pipeline_status || '');
        const destino = { ficha: '#fpropbox', referentes: '#refbox', recoleccion: '#mandosbox', informe: '#infbox', forense_cliente: '#fclbox', perfil: '#mandosbox', playbook: '#mandosbox', estrategia: '#estrbox', redaccion: '#mandosbox' }[pe] || '';
        const que = { ficha: 'aplicar la propuesta de ficha', referentes: 'aprobar los referentes', recoleccion: 'entregar material (los posts de los referentes)', informe: 'revisar el informe de nicho', forense_cliente: 'aprobar los tips del desglose de sus vídeos', perfil: 'revisar el perfil de voz', playbook: 'revisar el playbook', estrategia: 'confirmar la estrategia', redaccion: 'la redacción en curso' }[pe] || '';
        box.innerHTML = html +
          '<div style="margin-top:14px;border:1px dashed var(--linea);border-radius:10px;padding:16px;">' +
            '<p style="font-size:15px;margin:0;"><b>La matriz aún no existe para este cliente</b>, y es lo correcto: la etapa <b>ponderaciones</b> corre en el runner entre la estrategia confirmada y la redacción, y necesita antes el informe de nicho, la forense del cliente, la audiencia y la estrategia. En cuanto corra, aparecerá aquí con sus colores y podrás cambiar cada peso a mano.</p>' +
            (pe ? '<p style="margin:10px 0 0;font-size:14px;">Ahora el pipeline está en: <b>' + esc(PIPELINE[pe] || pe) + '</b>' + (que ? ' → le toca ' + esc(que) + '.' : '') + '</p>' : '') +
            '<p style="margin:12px 0 0;">' + (destino ? '<button class="btn sec mini" id="pond_goto">Ir a lo que toca ahora</button>' : '') +
              '<span class="hint" style="margin-left:10px;">Mientras tanto, la anatomía de los referentes (hooks/temas/CTAs en tabla) está en <b>Análisis</b>.</span></p>' +
          '</div>' + huecosHtml;
        const pg = $('#pond_goto');
        if (pg && destino) pg.onclick = () => irA(destino);
        return;
      }
      const leyenda = '<div class="pondleyenda">' + ['fuerte', 'medio_fuerte', 'medio', 'flojo'].map((k) =>
        '<span><span class="ponddot" style="background:' + POND_EST[k].col + ';"></span>' + POND_EST[k].lbl + '</span>').join('') + '</div>';
      const thRef = '<thead><tr><th>Referente / pieza</th><th>Hook</th><th>Tema</th><th>CTA</th><th>Estado</th><th>Propuesta</th><th>Manual</th></tr></thead>';
      html += matriz.length
        ? '<label style="margin-top:16px;">Matriz de nicho, referentes × hook / tema / CTA</label>' + leyenda +
          '<div class="pondwrap"><table class="pondtable">' + thRef + '<tbody>' + matriz.map((r) => pondFilaRef(r, 'nicho')).join('') + '</tbody></table></div>'
        : '';
      // familias temáticas: grupos_tema del contrato; si el worker no las sirve, se derivan de
      // las casillas tema (grupo_tema / angulo) que sí persiste — lectura, sin recuentos nuevos
      const gruposL = grupos.length ? grupos : (() => {
        const map = new Map();
        matriz.forEach((r) => {
          const t = pondCelda(r, 'tema');
          if (!t.grupo) return;
          if (!map.has(t.grupo)) map.set(t.grupo, { grupo: t.grupo, angulo: t.angulo, refs: [] });
          map.get(t.grupo).refs.push(String(r.fila || ''));
        });
        return [...map.values()];
      })();
      html += gruposL.length
        ? '<label style="margin-top:16px;">Familias temáticas (el agrupado que decide los colores)</label>' +
          gruposL.map((g) => '<div class="refitem"><b>' + esc(g.grupo || g.familia || '') + '</b>' +
            (g.angulo ? ' <span class="hint" style="display:inline;">ángulo: ' + esc(g.angulo) + '</span>' : '') +
            (g.refs ? '<div class="hint">' + esc(Array.isArray(g.refs) ? g.refs.join(' · ') : String(g.refs)) + '</div>' : '') + '</div>').join('')
        : '';
      html += ofertas.length
        ? '<label style="margin-top:16px;">Estrategia, ofertas vivas de la quincena</label>' +
          '<div class="pondwrap"><table class="pondtable"><thead><tr><th>Oferta</th><th>Origen</th><th>Propuesta</th><th>Manual</th></tr></thead><tbody>' +
          ofertas.map((r) => {
            const fila = String(r.nombre || r.oferta || r.fila || r.titulo || '');
            const detalle = r.descripcion || r.detalle || '';
            return '<tr><td><b>' + esc(fila || '—') + '</b>' + (detalle ? '<br><span class="hint">' + esc(detalle) + '</span>' : '') + '</td>' +
              '<td class="rend">' + esc(r.tipo || r.fuente || '—') + '</td>' +
              pondPeso('estrategia', fila, ['oferta'], r.peso_propuesto, r.peso_manual) + '</tr>';
          }).join('') + '</tbody></table></div>'
        : '';
      html += perf.length
        ? '<label style="margin-top:16px;">Performance del cliente, sus vídeos que ya validan hook / tema / CTA</label>' + leyenda +
          '<div class="pondwrap"><table class="pondtable">' + thRef + '<tbody>' + perf.map((r) => pondFilaRef(r, 'performance')).join('') + '</tbody></table></div>'
        : '';
      html += comu.length
        ? '<label style="margin-top:16px;">Comunidad, lo que pide, de más a menos repetido</label>' +
          '<div class="pondwrap"><table class="pondtable"><thead><tr><th>Tema demandado</th><th>Comentarios</th><th>DMs</th><th>Estado</th><th>Propuesta</th><th>Manual</th></tr></thead><tbody>' +
          comu.map((r) => pondFilaComu(r)).join('') + '</tbody></table></div>' +
          '<p class="hint">Los DMs llegan en fase 2 (permisos Meta: Business Verification), la columna queda visible y deshabilitada.</p>'
        : '';
      // mezcla: columnas del worker (clients.mezcla_cliente valor 0-1 + mezcla_manual flag 0|1);
      // se tolera también {mezcla:{propuesta,manual}} por si la ruta la normaliza así
      const MZ = (R.mezcla && typeof R.mezcla === 'object') ? R.mezcla : null;
      const mzVal = (R.mezcla_cliente === 0 || R.mezcla_cliente) ? Number(R.mezcla_cliente)
        : (MZ && (MZ.propuesta === 0 || MZ.propuesta) ? Number(MZ.propuesta) : null);
      const mzEsManual = (Number(R.mezcla_manual) === 1 || R.mezcla_manual === true || !!(MZ && (MZ.manual === 0 || MZ.manual)));
      const mzMan = mzEsManual ? mzVal : null;
      const mzProp = mzEsManual ? null : mzVal;
      html += '<label style="margin-top:18px;">Mezcla de la quincena, peso de cliente ↔ nicho</label>' +
        '<div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap;">' +
        '<input class="pondmz" id="pond_mezcla" type="number" min="0" max="1" step="0.05" value="' + (mzMan === null ? '' : esc(String(mzMan))) + '" placeholder="' + (mzProp === null ? '0,60' : esc(String(mzProp).replace('.', ','))) + '">' +
        '<span class="hint" style="margin:0;">0 = todo nicho, 1 = todo cliente' +
        (mzProp !== null ? ' · propuesta: <b>' + pondNum(mzProp) + '</b> cliente / ' + pondNum(1 - mzProp) + ' nicho' : '') +
        (mzMan !== null ? ' · manual: <b>' + pondNum(mzMan) + '</b> cliente / ' + pondNum(1 - mzMan) + ' nicho (la propuesta de la etapa no la pisa)' : '') + '</span></div>';
      const F = (R.formula && typeof R.formula === 'object') ? R.formula : null;
      const fTxt = String(R.formula_final || (F ? (F.final || [F.cliente ? 'CLIENTE: ' + F.cliente : '', F.nicho ? 'NICHO: ' + F.nicho : ''].filter(Boolean).join(' + ')) : (typeof R.formula === 'string' ? R.formula : '')) || '');
      html += fTxt
        ? '<label style="margin-top:18px;">Fórmula final de la quincena (la que recibe el redactor)</label>' +
          '<div style="font-size:14.5px;line-height:1.6;white-space:pre-wrap;border:1px solid var(--linea);border-radius:10px;padding:14px;background:var(--crema);">' + esc(fTxt) + '</div>' +
          (R.formula_ts ? '<p class="hint">firmada: ' + esc(String(R.formula_ts)) + '</p>' : '') +
          (F && (F.peso_propuesto === 0 || F.peso_propuesto || F.peso_manual === 0 || F.peso_manual) ? '<p class="hint">ponderación de la fórmula, propuesta: ' + pondNum(F.peso_propuesto) + ' · manual: ' + pondNum(F.peso_manual) + '</p>' : '')
        : '';
      html += huecosHtml;
      html += '<p style="margin-top:18px;"><button class="btn sec" id="pond_guardar">Guardar manuales</button>' +
        '<button class="btn" id="pond_confirmar" style="margin-left:10px;">' + (porFirmar ? 'Aprobar cambios' : 'Confirmar ponderaciones') + '</button>' +
        '<span class="hint" style="margin-left:12px;">' + (conf
          ? 'La fórmula ya está firmada; guarda o vuelve a firmarla si cambias algo.'
          : 'Confirmar = gate de Pablo: la fórmula pasa al runner y la redacción queda desbloqueada.') + '</span></p>' +
        '<div class="fb" id="pond_fb"></div>';
      box.innerHTML = html;
      const recoge = () => {
        const manuales = [];
        box.querySelectorAll('[data-pd]').forEach((inp) => {
          const p = String(inp.dataset.pd || '').split('|');
          if (p.length !== 3) return;
          const v = String(inp.value || '').trim();
          const peso = v === '' ? null : Number(v.replace(',', '.'));
          p[2].split(',').forEach((va) => { if (va) manuales.push({ bloque: p[0], fila: p[1], variable: va, peso_manual: peso }); });
        });
        const mz = box.querySelector('#pond_mezcla');
        const mv = mz ? String(mz.value || '').trim() : '';
        const mzNum = mv === '' ? null : Number(mv.replace(',', '.'));
        return { manuales: manuales, mezcla_cliente: mzNum, mezcla_manual: mzNum === null ? 0 : 1 };
      };
      const g = box.querySelector('#pond_guardar');
      if (g) g.onclick = async () => {
        g.disabled = true;
        try {
          await api('/api/admin/client/' + S.cid + '/ponderaciones', { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify(recoge()) });
          fb('#pond_fb', 'Manuales guardados, el manual manda sobre la propuesta', true);
          renderPonderaciones();
        } catch (e) { fb('#pond_fb', e.message, false); g.disabled = false; }
      };
      const cf = box.querySelector('#pond_confirmar');
      if (cf) cf.onclick = async () => {
        if (!confirm('¿Confirmar las ponderaciones de la quincena? La redacción queda desbloqueada con esta fórmula.')) return;
        cf.disabled = true;
        try {
          await api('/api/admin/client/' + S.cid + '/ponderaciones/confirmar', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(recoge()) });
          fb('#pond_fb', 'Ponderaciones confirmadas, redacción desbloqueada (el runner redacta en ≤5 min)', true);
          renderPonderaciones();
          renderMandos();
        } catch (e) { fb('#pond_fb', e.message, false); cf.disabled = false; }
      };
    }
    async function cargarSocial() {
      if (!$('#socialbox')) return;
      try { S.social = await api('/api/admin/social/' + S.cid); } catch (e) { S.social = null; }
      const soc = $('#socialbox');
      if (!soc) return;
      soc.innerHTML = S.social && S.social.connection
        ? '<p style="font-size:15px;">Cuenta <b>' + esc(S.social.connection.username || S.social.connection.ig_user_id) + '</b> conectada, caduca el ' + esc(S.social.connection.token_exp) + '.</p>' +
          '<p style="margin-top:10px;"><button class="btn mini" id="socdel" style="background:var(--rojo);border-color:var(--rojo);">Desconectar</button> ' +
          '<a class="btn sec mini" style="text-decoration:none;" href="/api/ig/connect?client=' + S.cid + '">Renovar vía OAuth</a></p>'
        : '<div class="row c3">' +
          '<div><label>Token de larga duración</label><input id="soc_token" placeholder="EAAG… (60 días)"></div>' +
          '<div><label>IG user ID <span style="color:var(--gris);">(opcional)</span></label><input id="soc_igid" placeholder="auto con token de IG Login"></div>' +
          '<div style="align-self:end;"><button class="btn" id="soc_save">Conectar</button></div></div>' +
          '<p class="hint">Token rápido de tu propia cuenta: developers.facebook.com → app → Instagram → API setup with Instagram login → Generate token, y pégalo aquí (el portal resuelve ID y usuario). Guía completa: negocio/sistema-contenido-marcas/CONECTAR-IG-CLIENTE.md, el token se valida contra Meta antes de guardarse (cifrado en reposo).</p>' +
          '<p style="margin-top:10px;"><a class="btn sec mini" style="text-decoration:none;" href="/api/ig/connect?client=' + S.cid + '">Conectar vía Instagram (OAuth)</a>' +
          '<span class="hint" style="margin-left:10px;">Requiere IG_APP_ID/IG_APP_SECRET configurados (post-App Review).</span></p>';
      const sd = $('#socdel');
      if (sd) sd.onclick = async () => {
        try { await api('/api/admin/social/' + S.cid, { method: 'DELETE' }); fb('#f_fb', 'Instagram desconectada', true); cargarSocial(); } catch (e) { fb('#f_fb', e.message, false); }
      };
      const ss = $('#soc_save');
      if (ss) ss.onclick = async () => {
        try {
          const r = await api('/api/admin/social/' + S.cid, {method:'POST', headers:{'content-type':'application/json'},
            body: JSON.stringify({token: $('#soc_token').value.trim(), ig_user_id: $('#soc_igid').value.trim()})});
          fb('#f_fb', 'Instagram conectada (' + r.username + '), caduca ' + r.caduca, true);
          cargarSocial();
        } catch (e) { fb('#f_fb', e.message, false); }
      };
    }
    async function cargarEstilo() {
      const box = $('#stylebox');
      if (!box) return;
      const st = S.D.client.style_status || 'pending';
      if (!S.D.client.style_ref_key) {
        box.innerHTML = '<p style="color:var(--gris);">El cliente todavía no ha subido su vídeo de referencia. Se le pide desde su portal antes de la onboarding.</p>';
        return;
      }
      box.innerHTML =
        (st === 'confirmed'
          ? '<p style="color:var(--esmeralda);font-size:14px;margin-bottom:10px;">' + ico('check') + ' Estilo confirmado, se aplica a todos los guiones.</p>'
          : '<p style="color:var(--rojo);font-size:14px;margin-bottom:10px;">' + ico('alerta') + ' Propuesta pendiente de confirmar en la llamada.</p>') +
        '<video controls preload="metadata" src="/api/admin/style-ref/' + S.cid + '" style="width:100%;max-width:480px;border-radius:10px;background:var(--tinta);aspect-ratio:16/9;"></video>' +
        '<label style="display:block;margin-top:16px;">Propuesta de estilo para este cliente</label>' +
        '<textarea id="styleproposal" rows="3" style="width:100%;border:1px solid var(--linea);border-radius:8px;background:var(--crema);font-size:14px;">' + esc(S.D.client.style_proposal || '') + '</textarea>' +
        '<div style="display:flex;gap:10px;margin-top:10px;flex-wrap:wrap;">' +
        '<button class="btn" id="stylesave">Guardar propuesta</button>' +
        '<button class="btn sec" id="styleconfirm">' + ico('check') + ' Confirmar estilo</button></div>' +
        '<p class="hint">Se confirma en la llamada de onboarding, a partir de ahí el guión sigue este estilo por defecto.</p>' +
        '<div class="fb" id="style_fb"></div>';
      $('#stylesave').onclick = async () => {
        try {
          await api('/api/admin/client/' + S.cid, {method:'PATCH', headers:{'content-type':'application/json'},
            body: JSON.stringify({style_proposal: $('#styleproposal').value, style_status: 'proposed'})});
          fb('#style_fb', 'Propuesta guardada', true);
        } catch (e) { fb('#style_fb', e.message, false); }
      };
      $('#styleconfirm').onclick = async () => {
        try {
          await api('/api/admin/client/' + S.cid, {method:'PATCH', headers:{'content-type':'application/json'},
            body: JSON.stringify({style_status: 'confirmed', style_proposal: $('#styleproposal').value})});
          fb('#style_fb', 'Estilo confirmado', true);
        } catch (e) { fb('#style_fb', e.message, false); }
      };
    }
    function refrescarBtns() {
      const hay = Object.keys(S.dirty).length + S.newRows.length;
      const g = $('#guardar'), d = $('#descartar');
      if (g) { g.disabled = !hay; g.textContent = hay ? 'Guardar cambios (' + hay + ')' : 'Guardar cambios'; }
      if (d) d.disabled = !hay;
    }
    function val(id, f) {
      const el = document.querySelector('[data-id="' + id + '"][data-f="' + f + '"]');
      return el ? el.value : '';
    }
    async function guardarPlan() {
      const ids = [...Object.keys(S.dirty), ...S.newRows.map((r) => r.id)];
      let n = 0, fallos = 0;
      for (const id of ids) {
        const row = {
          day: val(id, 'day'), title: val(id, 'title'), stage: val(id, 'stage'),
          why: val(id, 'why'), format: val(id, 'format'), script: val(id, 'script'),
          bullets: val(id, 'bullets').split(/\\n+/).map((s) => s.trim()).filter(Boolean),
          caption: val(id, 'caption'),
        };
        // capa long (sub-fila YT): viaja si la pieza es yt_long o ya tiene datos YT
        if (row.format === 'yt_long' || val(id, 'titulo_b') || val(id, 'capitulos') || val(id, 'thumbnail') || val(id, 'tags')) {
          row.titulo_b = val(id, 'titulo_b');
          row.capitulos = val(id, 'capitulos');
          row.thumbnail = val(id, 'thumbnail');
          row.tags = val(id, 'tags').split(/\\n+/).map((s) => s.trim()).filter(Boolean);
        }
        if (!row.day || !row.title) { fallos++; continue; }
        try {
          if (String(id).startsWith('new-')) {
            await api('/api/admin/pieces', {method:'POST', headers:{'content-type':'application/json'},
              body: JSON.stringify({client_id: S.cid, pieces: [row]})});
          } else {
            await api('/api/admin/pieces/' + id, {method:'PATCH', headers:{'content-type':'application/json'}, body: JSON.stringify(row)});
          }
          n++;
        } catch (e) { fallos++; }
      }
      const d = await api('/api/admin/client/' + S.cid); S.D = d; S.dirty = {}; S.newRows = [];
      renderCliente();
      fb('#t_fb', n + ' pieza(s) guardadas' + (fallos ? ', ' + fallos + ' sin guardar (falta día o título)' : ''), !fallos);
    }

    // ================= VISTA ATRIBUCIÓN (kw → vídeo → link con UTM · winners) =================
    async function abrirAtribucion() {
      S.view = 'atribucion'; S.cid = null; S.D = null; S.lid = null; S.lead = null;
      location.hash = 'atribucion';
      S.attr = await api('/api/admin/attribucion');
      renderAtribucion();
    }
    function eur(n) { return '€ ' + (Number(n) || 0).toFixed(2).replace('.', ','); }
    function copiarPortapapeles(txt, fbId) {
      const ok = () => fb(fbId, 'Copiado al portapapeles', true);
      const legacy = () => {
        const i = document.createElement('textarea'); i.value = txt; document.body.appendChild(i); i.select();
        try { document.execCommand('copy'); ok(); } catch (_) {}
        document.body.removeChild(i);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(ok, legacy); else legacy();
    }
    function renderAtribucion() {
      const A = S.attr || { links: [], winners: [], piezas: [] };
      $('#view').innerHTML =
        '<button class="volver" id="btnvolver">← Volver al panel</button>' +
        '<h1>Atribución</h1><div class="sub">links con UTM del vídeo · winners (conversiones y revenue)</div>' +
        '<section><h2>Crear link</h2>' +
          '<div class="row c4">' +
            '<div><label>Cliente</label><select id="at_client"></select></div>' +
            '<div><label>Pieza (video_ref)</label><select id="at_piece"></select></div>' +
            '<div><label>Kw (palabra clave objetivo)</label><input id="at_kw" placeholder="p. ej. cómo vender más"></div>' +
            '<div><label>Destino (URL sin UTM)</label><input id="at_destino" placeholder="https://..."></div></div>' +
          '<p style="margin-top:14px;"><button class="btn" id="at_new">Crear link</button></p>' +
          '<div id="at_result"></div><div class="fb" id="at_fb"></div>' +
          '<p class="hint">El link corto (/l/{slug}) añade UTM del vídeo: utm_source=instagram · utm_medium=organic · utm_campaign={kw} · utm_content={video_ref}. Cada visita suma 1 click.</p></section>' +
        '<section><h2>Links</h2><div id="tlinks"></div></section>' +
        '<section><h2>Winners</h2><div id="twinners"></div></section>';
      $('#btnvolver').onclick = volverPanel;
      const piezasDe = (cid) => A.piezas.filter((p) => p.client_id === Number(cid));
      const rellenarPiezas = (cid) => {
        const lista = piezasDe(cid);
        $('#at_piece').innerHTML = lista.length
          ? lista.map((p) => '<option value="' + esc(p.video_ref) + '">' + esc(p.video_ref) + ' — ' + esc(String(p.title).slice(0, 44)) + '</option>').join('')
          : '<option value="">(sin piezas con vídeo)</option>';
      };
      const clientes = [];
      for (const p of A.piezas) if (!clientes.some((x) => x[0] === p.client_id)) clientes.push([p.client_id, p.client_name]);
      $('#at_client').innerHTML = clientes.length
        ? clientes.map((c) => '<option value="' + c[0] + '">' + esc(c[1]) + '</option>').join('')
        : '<option value="">(sin clientes con piezas)</option>';
      if (clientes.length) rellenarPiezas(clientes[0][0]);
      $('#at_client').onchange = (e) => rellenarPiezas(e.target.value);
      $('#at_new').onclick = async () => {
        const video_ref = $('#at_piece').value, kw = $('#at_kw').value.trim(), destino = $('#at_destino').value.trim();
        if (!video_ref) return fb('#at_fb', 'El cliente no tiene piezas con vídeo, crea una primero', false);
        if (!kw) return fb('#at_fb', 'La kw es obligatoria (alimenta utm_campaign)', false);
        if (!(destino.startsWith('http://') || destino.startsWith('https://'))) return fb('#at_fb', 'Destino debe ser una URL http(s)', false);
        try {
          const r = await api('/api/admin/links/new', { method: 'POST', headers: {'content-type':'application/json'},
            body: JSON.stringify({video_ref, kw, destino}) });
          $('#at_result').innerHTML =
            '<p style="margin-top:12px;"><span class="hint">Link corto:</span> <span class="mono" id="at_url">' + esc(r.url) + '</span> ' +
            '<button class="btn sec mini" id="at_copy">Copiar</button></p>';
          $('#at_copy').onclick = () => copiarPortapapeles(r.url, '#at_fb');
          fb('#at_fb', 'Link creado, pégalo en el caption/bio del vídeo ' + esc(r.final_url), true);
          S.attr = await api('/api/admin/attribucion');
          pintaTablas(S.attr);
        } catch (e) { fb('#at_fb', e.message, false); }
      };
      pintaTablas(A);
    }
    function pintaTablas(A) {
      const corto = (l) => location.origin + '/l/' + l.slug;
      $('#tlinks').innerHTML = A.links.length
        ? '<table><tr><th>Cliente</th><th>Vídeo</th><th>Kw</th><th>Link corto</th><th>Clicks</th><th>Creado</th></tr>' +
          A.links.map((l) => '<tr><td><b>' + esc(l.client_name) + '</b></td><td class="mono">' + esc(l.video_ref) + '</td>' +
            '<td>' + esc(l.kw || '—') + '</td>' +
            // href → final_url (destino real): pinchar aquí no infla el contador de clicks del link corto
            '<td><a class="reflink" href="' + esc(l.final_url) + '" target="_blank" rel="noopener">' + esc(corto(l)) + '</a></td>' +
            '<td class="rend">' + (l.clicks || 0) + '</td><td class="rend">' + esc(String(l.created_at).slice(0, 16)) + '</td></tr>').join('') + '</table>'
        : '<p style="color:var(--gris);">Sin links aún, crea el primero arriba.</p>';
      $('#twinners').innerHTML = A.winners.length
        ? '<table><tr><th>Cliente</th><th>Vídeo</th><th>Kw</th><th>Conversiones</th><th>Revenue</th><th>€/1k vistas</th><th>Nota del gestor</th></tr>' +
          A.winners.map((w) => '<tr><td><b>' + esc(w.client_name) + '</b></td><td class="mono">' + esc(w.video_ref) + '</td>' +
            '<td>' + esc(w.kw || '—') + '</td><td>' + (w.conversions || 0) + '</td><td>' + eur(w.revenue) + '</td>' +
            '<td class="rend">' + (w.views ? eur((w.revenue / w.views) * 1000) + '<br>' + fmtK(w.views) + ' vistas' : '—') + '</td>' +
            '<td>' + (w.piece_id
              ? '<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;"><input data-nota="' + w.piece_id + '" value="' + esc(w.gestor_nota || '') + '" placeholder="¿por qué funcionó?" style="min-width:200px;max-width:340px;">' +
                '<button class="btn sec mini" data-notasave="' + w.piece_id + '" title="Guardar nota">' + ico('check') + '</button></div>'
              : '<span class="rend">Sin pieza vinculada</span>') + '</td></tr>').join('') + '</table>' +
          '<p class="hint">€/1k vistas = revenue ÷ vistas × 1000, con las views de la pieza en Análisis. Sin métricas de la pieza, sin dato. La nota del gestor alimenta al agente redactor (contexto de qué funciona).</p>'
        : '<p style="color:var(--gris);">Sin winners aún, los trae el sync de n8n (winners-sync).</p>';
      // P2: guardado de la nota del gestor (PATCH /api/admin/pieces/:id/gestor-nota)
      document.querySelectorAll('[data-notasave]').forEach((b) => b.onclick = async () => {
        const pid = b.dataset.notasave;
        const inp = document.querySelector('[data-nota="' + pid + '"]');
        try {
          await api('/api/admin/pieces/' + pid + '/gestor-nota', { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ nota: inp ? inp.value : '' }) });
          fb('#at_fb', 'Nota del gestor guardada', true);
        } catch (e) { fb('#at_fb', e.message, false); }
      });
      document.querySelectorAll('[data-nota]').forEach((inp) => inp.onkeydown = (ev) => {
        if (ev.key === 'Enter') { ev.preventDefault(); const b = inp.parentElement.querySelector('[data-notasave]'); if (b) b.click(); }
      });
    }

    // ================= P2 STRIPE: sección Pago (ficha de solicitud y de cliente) + vista Stripe =================
    // GET /api/admin/stripe/links → {setup, links, ...} · POST /api/admin/stripe/setup (idempotente)
    // · PATCH /api/admin/{lead,client}/:id/pago {plan, status, promo}. Sin setup → aviso con botón.
    async function cargarStripe() {
      if (S.stripe) return S.stripe;
      S.stripe = await api('/api/admin/stripe/links');
      return S.stripe;
    }
    function filasLinks() {
      const T = S.stripe || {};
      return '<div class="mb">' + PLAN_ORDEN.map((k) =>
        '<div style="display:flex;gap:8px;align-items:center;margin:4px 0;flex-wrap:wrap;">' +
        '<span class="rend" style="min-width:180px;">' + esc(PLAN_LBL[k]) + '</span>' +
        '<span class="mono" style="font-size:12px;">' + esc((T.links || {})[k] || '') + '</span>' +
        '<button class="btn sec mini" data-plink="' + k + '">Copiar</button></div>').join('') +
        '<p class="hint" style="margin-top:4px;">Los links abren el checkout con cupones activados (ahí va el código de promo, p. ej. ANA −10%).</p></div>';
    }
    async function renderPago() {
      const box = document.getElementById('pagobox');
      if (!box) return; // la ficha no enseña la sección (p. ej. lead en recibida/atendida)
      const esLead = S.view === 'lead';
      const fila = esLead ? S.lead : (S.D && S.D.client);
      if (!fila) return;
      try { await cargarStripe(); } catch (e) { box.innerHTML = '<div class="fb bad">No se pudo cargar Stripe: ' + esc(e.message) + '</div>'; return; }
      const T = S.stripe || {};
      if (!T.setup) {
        box.innerHTML =
          '<p style="color:var(--rojo);font-size:14.5px;">El setup de Stripe no está hecho todavía, no hay payment links que enseñar.</p>' +
          '<p style="margin-top:10px;"><button class="btn" id="pago_setup">Ejecutar setup de Stripe</button>' +
          '<span class="hint" style="margin-left:12px;">Crea el producto, los 4 prices y los 4 payment links (idempotente). Tarda unos segundos.</span></p>' +
          '<div class="fb" id="pago_fb"></div>';
        const b = document.getElementById('pago_setup');
        if (b) b.onclick = async () => {
          b.disabled = true;
          try {
            await api('/api/admin/stripe/setup', { method: 'POST' });
            S.stripe = null;
            await cargarStripe();
            renderPago();
          } catch (e) { b.disabled = false; fb('#pago_fb', e.message, false); }
        };
        return;
      }
      const CHIP = { pagado: ['var(--esmeralda)', 'Pagado'], pendiente: ['var(--oro)', 'Pendiente'], '': ['var(--gris)', 'Sin estado'] };
      const [col, lbl] = CHIP[fila.pago_status] || CHIP[''];
      const planSel = fila.pago_plan || '';
      box.innerHTML =
        '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:10px;">' +
          '<span class="tipochip" style="border-color:' + col + ';color:' + col + ';">' + lbl + '</span>' +
          (fila.pago_plan ? '<span class="rend">plan: ' + esc(PLAN_LBL[fila.pago_plan] || fila.pago_plan) + '</span>' : '') +
          (fila.pago_promo ? '<span class="rend">promo: ' + esc(fila.pago_promo) + '</span>' : '') + '</div>' +
        filasLinks() +
        '<div class="row c3 mb">' +
          '<div><label>Plan elegido</label><select id="pago_plan"><option value="">Sin plan</option>' +
            PLAN_ORDEN.map((k) => '<option value="' + k + '"' + (planSel === k ? ' selected' : '') + '>' + PLAN_LBL[k] + '</option>').join('') + '</select></div>' +
          '<div><label>Promo usada (opcional)</label><input id="pago_promo" value="' + esc(fila.pago_promo || '') + '" placeholder="p. ej. ANA"></div>' +
          '<div><label>Estado del pago</label><select id="pago_status">' +
            '<option value=""' + ((fila.pago_status || '') === '' ? ' selected' : '') + '>Sin estado</option>' +
            '<option value="pendiente"' + (fila.pago_status === 'pendiente' ? ' selected' : '') + '>Pendiente</option>' +
            '<option value="pagado"' + (fila.pago_status === 'pagado' ? ' selected' : '') + '>Pagado</option></select></div></div>' +
        '<p><button class="btn" id="pago_save">Guardar estado del pago</button></p>' +
        '<div class="fb" id="pago_fb"></div>';
      document.querySelectorAll('[data-plink]').forEach((b) => b.onclick = () => copiarPortapapeles(S.stripe.links[b.dataset.plink], '#pago_fb'));
      document.getElementById('pago_save').onclick = async () => {
        try {
          const r = await api((esLead ? '/api/admin/lead/' + S.lid : '/api/admin/client/' + S.cid) + '/pago',
            { method: 'PATCH', headers: { 'content-type': 'application/json' },
              body: JSON.stringify({ plan: $('#pago_plan').value || 'none', status: $('#pago_status').value, promo: $('#pago_promo').value }) });
          if (esLead) S.lead = Object.assign({}, S.lead, r.lead); else S.D.client = Object.assign({}, S.D.client, r.client);
          fb('#pago_fb', 'Estado del pago guardado', true);
          renderPago(); // repinta chip y valores con lo guardado
        } catch (e) { fb('#pago_fb', e.message, false); }
      };
    }
    // Vista Stripe desde el panel: ejecuta el setup (idempotente) y muestra los 4 links
    async function abrirStripe() {
      S.view = 'stripe'; S.cid = null; S.D = null; S.lid = null; S.lead = null;
      location.hash = 'stripe';
      $('#view').innerHTML =
        '<button class="volver" id="btnvolver">← Volver al panel</button>' +
        '<h1>Stripe</h1><div class="sub">setup del producto y payment links de los 4 planes</div>' +
        '<section><h2>Setup y payment links</h2><div id="stripebox"><p style="color:var(--gris);">Ejecutando setup (idempotente)…</p></div><div class="fb" id="st_fb"></div></section>';
      $('#btnvolver').onclick = volverPanel;
      try {
        await api('/api/admin/stripe/setup', { method: 'POST' });
        S.stripe = null;
        await cargarStripe();
        pintaStripe();
      } catch (e) {
        document.getElementById('stripebox').innerHTML = '<div class="fb bad">' + esc(e.message) + '</div>';
      }
    }
    function pintaStripe() {
      const box = document.getElementById('stripebox');
      const T = S.stripe || {};
      if (!box) return;
      box.innerHTML =
        (T.setup
          ? '<p style="font-size:14.5px;">Setup hecho' + (T.setup_at ? ' · ' + esc(String(T.setup_at).slice(0, 16)) + ' UTC' : '') +
            ' · producto <span class="mono">' + esc(T.product || '') + '</span></p>' +
            '<p style="margin-top:8px;"><button class="btn sec mini" id="st_setup">Volver a ejecutar setup (idempotente)</button></p>'
          : '') +
        filasLinks();
      document.querySelectorAll('[data-plink]').forEach((b) => b.onclick = () => copiarPortapapeles(S.stripe.links[b.dataset.plink], '#st_fb'));
      const rs = document.getElementById('st_setup');
      if (rs) rs.onclick = async () => {
        rs.disabled = true;
        try {
          await api('/api/admin/stripe/setup', { method: 'POST' });
          S.stripe = null;
          await cargarStripe();
          pintaStripe();
          fb('#st_fb', 'Setup re-ejecutado (nada duplicado)', true);
        } catch (e) { rs.disabled = false; fb('#st_fb', e.message, false); }
      };
    }

    // ================= MESA DE GUIONES (2026-10-02) =================
    // El gate de guiones quincenal: la quincena propuesta del cliente, guion a guion. Calendario
    // quincenal copiado del renderCal del cliente (.cal + mesnav) con SOLO la quincena propuesta;
    // click en una pieza → detalle (script/bullets/caption/why/razones) + Aprobar / Rechazar con
    // nota; contador «14/20 aprobadas»; «Enviar quincena al cliente» habilitado con 0 sin aprobar.
    // Pieza rechazada → Regenerar (re-upsert con review:'pendiente': vuelve a la mesa con la nota
    // del gestor como contexto del redactor) o edición manual en la tabla de la ficha.
    const MESES_ADM = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
    const REV_CHIP = {
      pendiente: ['var(--oro)', 'Pendiente'],
      aprobado: ['var(--esmeralda)', 'Aprobada'],
      rechazado: ['var(--rojo)', 'Rechazada'],
    };
    const DOT_STAGE = { educar: 'var(--piedra)', entretener: 'var(--rojo)', conectar: 'var(--tinta)', convertir: 'var(--oro)' };
    const hoyMadrid = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Madrid' });
    async function abrirMesa(cid) {
      S.view = 'mesa'; S.cid = null; S.D = null; S.lid = null; S.lead = null;
      location.hash = cid ? 'mesa/' + cid : 'mesa';
      if (!S.clients || !S.clients.length) { try { S.clients = (await api('/api/admin/overview')).clients || []; } catch (_) { S.clients = []; } }
      S.mesa = { cid: cid || (S.mesa && S.mesa.cid) || (S.clients[0] ? S.clients[0].id : null), D: null, M: null, mes: null, sel: null };
      await cargarMesa();
      renderMesa();
    }
    async function cargarMesa() {
      const m = S.mesa;
      if (!m || !m.cid) { if (m) { m.D = null; m.M = null; } return; }
      m.D = await api('/api/admin/client/' + m.cid);
      m.M = await api('/api/admin/client/' + m.cid + '/mandos');
      // lead magnets anclables (PLAN-CAMPANAS-DM): campañas vigentes + biblioteca de magnets
      try { m.camps = (await api('/api/admin/campanas')).campanas || []; } catch (_) { m.camps = []; }
      try { m.mags = (await api('/api/admin/magnets')).magnets || []; } catch (_) { m.mags = []; }
      if (!m.mes) {
        const q = (m.M.mesa || {}).quincena;
        const base = q ? q.key.slice(0, 7) : String((m.D.pieces[0] || {}).day || '').slice(0, 7);
        const b = base || hoyMadrid().slice(0, 7);
        m.mes = [Number(b.slice(0, 4)), Number(b.slice(5, 7))];
      }
    }
    function renderMesa() {
      const m = S.mesa;
      if (!m) return;
      const selector = '<div style="display:flex;gap:12px;align-items:flex-end;flex-wrap:wrap;margin-bottom:6px;">' +
        '<div><label>Cliente</label><select class="mini" id="mesa_client" style="width:auto;min-width:230px;">' +
        (S.clients || []).map((c) => '<option value="' + c.id + '"' + (Number(c.id) === Number(m.cid) ? ' selected' : '') + '>' + esc(c.name) + '</option>').join('') +
        '</select></div><button class="btn sec mini" id="mesa_refresh">' + ico('refresco') + ' Actualizar</button></div>';
      if (!m.cid || !m.M) {
        $('#view').innerHTML = '<button class="volver" id="btnvolver">← Volver al panel</button>' +
          '<h1>Mesa de guiones</h1><div class="sub">la quincena propuesta, guion a guion</div>' + selector +
          '<p style="color:var(--gris);">Sin clientes todavía.</p><div class="fb" id="mesa_fb"></div>';
        cablearMesa();
        return;
      }
      const mesa = m.M.mesa || {}, q = mesa.quincena;
      const chips = q
        ? '<span class="tipochip" style="border-color:var(--tinta);">' + esc(q.label) + '</span>' +
          '<span class="rend"><b>' + mesa.aprobadas + '/' + mesa.total + '</b> aprobadas' + (mesa.pendientes ? ' · ' + mesa.pendientes + ' pendientes' : '') + (mesa.rechazadas ? ' · ' + mesa.rechazadas + ' rechazadas' : '') + '</span>' +
          (mesa.otras_q ? '<span class="rend">(' + mesa.otras_q + ' sin aprobar en otra quincena)</span>' : '') +
          ((m.M.reescrituras_pendientes || 0) ? '<span class="rend">' + ico('refresco') + ' <b>' + m.M.reescrituras_pendientes + '</b> reescritura(s) en cola del escritor</span>' : '')
        : '<span class="rend">Sin quincena propuesta, el cliente no tiene piezas.</span>';
      const puedeEnviar = !!(q && mesa.total && !mesa.sin_aprobar);
      // calendario quincenal (mismo dibujo que renderCal del cliente, filtrado a la Q propuesta)
      const [y, mm] = m.mes;
      const first = new Date(Date.UTC(y, mm - 1, 1));
      const offset = (first.getUTCDay() + 6) % 7;
      const dias = new Date(Date.UTC(y, mm, 0)).getUTCDate();
      const enQ = (p) => !!q && p.day.slice(0, 7) === q.key.slice(0, 7) && (q.key.slice(8) === 'A' ? Number(p.day.slice(8, 10)) <= 15 : Number(p.day.slice(8, 10)) > 15);
      const porDia = {};
      (m.D.pieces || []).forEach((p) => { if (enQ(p)) (porDia[p.day] = porDia[p.day] || []).push(p); });
      const enMesQ = String(y) + '-' + String(mm).padStart(2, '0') === (q ? q.key.slice(0, 7) : '');
      const corto = (t) => String(t || '').length > 38 ? String(t).slice(0, 38).replace(/\s+\S*$/, '') + '…' : String(t || '');
      let cells = ['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((d) => '<div class="dow">' + d + '</div>').join('');
      for (let i = 0; i < offset; i++) cells += '<div class="dia out"></div>';
      for (let d = 1; d <= dias; d++) {
        const ds = y + '-' + String(mm).padStart(2, '0') + '-' + String(d).padStart(2, '0');
        const ps = porDia[ds] || [];
        const quincena = (!enMesQ || !(q.key.slice(8) === 'A' ? d <= 15 : d > 15)) ? ' q2' : '';
        cells += '<div class="dia' + quincena + (ds === hoyMadrid() ? ' hoy' : '') + '"><span>' + d + '</span>' +
          ps.map((p) => {
            const rc = REV_CHIP[p.review_status] || REV_CHIP.pendiente;
            return '<div class="pieza' + (p.id === m.sel ? ' sel' : '') + '" data-mesa="' + p.id + '" title="' + esc(p.title) + '">' +
              '<span class="dot" style="background:' + (DOT_STAGE[p.stage] || 'var(--gris)') + '"></span>' + esc(corto(p.title)) +
              '<span class="st" style="color:' + rc[0] + ';">' + rc[1] + '</span></div>';
          }).join('') + '</div>';
      }
      const sel = (m.D.pieces || []).find((p) => p.id === m.sel) || null;
      let detalle = '<p style="color:var(--gris);">Selecciona una pieza del calendario para ver el guion y aprobarla.</p>';
      if (sel) {
        const rc = REV_CHIP[sel.review_status] || REV_CHIP.pendiente;
        const raz = sel.razones || {};
        // F5 — campos estructurados por pieza que escribe la redacción conectada a la fórmula de
        // ponderaciones (interfaz worker↔UI: hook_tipo / cta_tipo / tema / accion_estrategia,
        // persistidos en pieces y servidos por pieceShape). Si no vienen, no se pinta nada.
        const temaP = String(sel.tema || '').slice(0, 70);
        const chipsPieza = (sel.hook_tipo || temaP || sel.cta_tipo || sel.accion_estrategia)
          ? '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:8px;">' +
            (sel.hook_tipo ? '<span class="tipochip" style="border-color:var(--azul);color:var(--azul);">HOOK ' + esc(sel.hook_tipo) + '</span>' : '') +
            (temaP ? '<span class="tipochip" style="border-color:var(--linea);color:var(--gris);">TEMA ' + esc(temaP) + '</span>' : '') +
            (sel.cta_tipo ? '<span class="tipochip" style="border-color:var(--oro);color:var(--oro);">CTA ' + esc(sel.cta_tipo) + '</span>' : '') +
            (sel.accion_estrategia ? '<span class="rend">acción de estrategia: <b>' + esc(sel.accion_estrategia) + '</b></span>' : '') +
            '</div>'
          : '';
        const razonesHtml = Object.keys(raz).length
          ? '<div class="fichagrid" style="grid-template-columns:1fr 1fr;gap:10px;margin-top:14px;">' +
            ['hook', 'tema', 'tono', 'cta'].map((k) => '<div><label>' + k + ', hipótesis de la IA</label><div style="font-size:14px;padding:6px 0;">' + esc(raz[k] || '—') + '</div></div>').join('') + '</div>'
          : '';
        // Lead magnet anclado (PLAN-CAMPANAS-DM): si esta pieza ya tiene campaña (por video_ref,
        // sin distinguir CF-0042 de CF_0042), chip con su embudo; si no, form para anclar una.
        const vrefN = (x) => String(x || '').replace(/-/g, '_');
        const campPieza = (m.camps || []).find((cp) => cp.client_id === Number(m.cid) && cp.video_ref && vrefN(cp.video_ref) === vrefN(sel.video_ref));
        const magsAgrupados = {};
        (m.mags || []).forEach((mg) => { (magsAgrupados[mg.client_name] = magsAgrupados[mg.client_name] || []).push(mg); });
        const optsMagnets = Object.keys(magsAgrupados).map((cn) =>
          '<optgroup label="' + esc(cn) + '">' + magsAgrupados[cn].map((mg) =>
            '<option value="' + mg.id + '">' + esc(mg.nombre) + ' (' + (MAG_LBL[mg.tipo] || mg.tipo) + ')</option>').join('') + '</optgroup>').join('');
        const magnetBloque = campPieza
          ? '<div style="margin-top:16px;display:flex;gap:10px;align-items:center;flex-wrap:wrap;border:1px solid var(--linea);border-radius:10px;padding:12px 14px;">' +
              '<span class="tipochip" style="border-color:var(--esmeralda);color:var(--esmeralda);">' + ico('magnet') + ' ' + esc(campPieza.keyword) + '</span>' +
              '<span class="rend">magnet: ' + esc(campPieza.magnet_nombre || '') + '</span>' +
              '<span class="rend">campaña anclada · ' + (campPieza.interacciones || 0) + ' interacciones · ' + (campPieza.descargas || 0) + ' descargas</span>' +
              '<button class="btn sec mini" id="mesa_vercamp" style="margin-left:auto;">Ver en Lead Magnets</button>' +
            '</div>'
          : '<div style="margin-top:16px;">' +
              '<button class="btn sec mini" id="mesa_magnet">' + ico('magnet') + ' Adjuntar Lead Magnet (crea la campaña del CTA)</button>' +
              '<div id="mesa_magnetform" style="display:none;margin-top:12px;border:1px dashed var(--linea);border-radius:10px;padding:16px;">' +
                '<div class="row c3 mb">' +
                  '<div><label>Lead magnet (los del cliente y los nuestros)</label><select id="mm_mag">' + (optsMagnets || '<option value="">(sin magnets, créalos en Lead Magnets)</option>') + '</select></div>' +
                  '<div><label>Keyword (lo que comenta el CTA del guion)</label><input id="mm_kw" placeholder="SISTEMA" style="text-transform:uppercase;"></div>' +
                  '<div><label>Autoenvío DM</label><select id="mm_auto"><option value="0">Apagado (manual, sin App Review)</option><option value="1">Encendido</option></select></div></div>' +
                '<div class="mb"><label>Apertura (pregunta antes del recurso, opcional)</label><textarea id="mm_apertura" style="min-height:44px;" placeholder="Genial, te lo preparo. Antes, ¿qué es lo que más te está costando?"></textarea></div>' +
                '<div class="mb"><label>Mensaje del DM (usa {LINK} donde va el enlace)</label><textarea id="mm_txt" style="min-height:52px;">¡Anotado! Te mando el recurso ahora mismo, escribe {LINK}</textarea></div>' +
                '<div class="row c3 mb">' +
                  '<div style="grid-column:span 2;"><label>Follow-up (opcional)</label><input id="mm_futxt" placeholder="¿Pudiste ver el recurso? Cualquier duda me dices"></div>' +
                  '<div><label>Enviar a las… (horas)</label><input id="mm_fuh" type="number" min="1" max="168" value="24"></div></div>' +
                '<button class="btn mini" id="mm_crear">Crear campaña y anclar a ' + esc(sel.video_ref || 'esta pieza') + '</button>' +
                '<div class="fb" id="mm_fb"></div></div>' +
            '</div>';
        detalle =
          '<section style="border-color:' + rc[0] + ';">' +
          '<div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;">' +
            '<span class="tipochip" style="border-color:' + rc[0] + ';color:' + rc[0] + ';">' + rc[1] + '</span>' +
            '<span class="rend">' + esc(sel.day) + '</span>' +
            '<span class="tipochip">' + esc(STAGE[sel.stage] || sel.stage) + '</span>' +
            '<span class="tipochip" style="border-color:var(--linea);color:var(--gris);">' + esc(STATUS[sel.status] || sel.status) + '</span>' +
            '<span class="rend mono">' + esc(sel.video_ref || '') + '</span>' +
            '<button class="btn sec mini" id="mesa_cerrar" style="margin-left:auto;">' + ico('x') + ' Cerrar detalle</button>' +
          '</div>' +
          '<div style="font-size:22px;margin-top:14px;font-weight:500;">' + esc(sel.title) + '</div>' +
          (sel.caption ? '<p class="hint" style="margin-top:4px;">caption: ' + esc(sel.caption) + '</p>' : '') +
          chipsPieza +
          '<div style="margin-top:14px;"><label>Para quién / por qué</label><div style="font-size:15px;white-space:pre-wrap;">' + esc(sel.why || '—') + '</div></div>' +
          '<div style="margin-top:14px;"><label>Bullets</label><div style="font-size:14.5px;line-height:1.6;">' + (sel.bullets && sel.bullets.length ? sel.bullets.map((b, i) => (i + 1) + '. ' + esc(b)).join('<br>') : '—') + '</div></div>' +
          '<div style="margin-top:14px;"><label>Guión palabra por palabra</label><div style="font-size:15px;line-height:1.6;white-space:pre-wrap;border:1px solid var(--linea);border-radius:10px;padding:14px;background:var(--crema);max-height:420px;overflow:auto;">' + esc(sel.script || '—') + '</div></div>' +
          razonesHtml +
          magnetBloque +
          '<div style="margin-top:16px;"><label>Nota para el escritor (viaja con la pieza, feedback para reescribir o contexto para la próxima redacción)</label><textarea id="mesa_nota" rows="2" placeholder="qué cambiar y por qué, el escritor la lee al reescribir o al redactar">' + esc(sel.gestor_nota || '') + '</textarea></div>' +
          '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:14px;">' +
            '<button class="btn" id="mesa_ok">' + ico('check') + ' Aprobar</button>' +
            '<button class="btn sec" id="mesa_no" style="color:var(--rojo);border-color:var(--rojo);">' + ico('x') + ' Rechazar</button>' +
            '<button class="btn sec" id="mesa_fbesc">' + ico('refresco') + ' Feedback y reescribir</button>' +
            (sel.review_status === 'rechazado' ? '<button class="btn sec" id="mesa_reg">' + ico('refresco') + ' Regenerar (vuelve a la mesa)</button>' : '') +
            '<button class="btn sec mini" id="mesa_tabla">Editar en la tabla</button>' +
          '</div></section>';
      }
      $('#view').innerHTML =
        '<button class="volver" id="btnvolver">← Volver al panel</button>' +
        '<h1>Mesa de guiones</h1><div class="sub">aprueba la quincena propuesta antes de que el cliente la vea</div>' + selector +
        '<div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap;margin:14px 0;">' + chips +
          '<span style="margin-left:auto;display:inline-flex;align-items:center;gap:12px;">' +
            (!puedeEnviar && q ? '<span class="hint" style="margin:0;">Aprueba las ' + (mesa.pendientes + mesa.rechazadas) + ' pieza(s) sin aprobar para poder enviar.</span>' : '') +
            '<button class="btn" id="mesa_enviar"' + (puedeEnviar ? '' : ' disabled') + ' title="' + (puedeEnviar ? '' : 'La quincena tiene piezas pendientes o rechazadas') + '">' + ico('flecha') + ' Enviar quincena al cliente</button></span>' +
        '</div>' +
        '<div class="mesnav"><button id="pmesa">←</button><div class="m">' + MESES_ADM[mm - 1] + ' ' + y + '</div><button id="nmesa">→</button></div>' +
        '<div class="cal">' + cells + '</div>' +
        '<div class="leyenda">' + Object.keys(STAGE).map((k) => '<span><span class="dot" style="background:' + DOT_STAGE[k] + '"></span>' + STAGE[k] + '</span>').join('') +
          '<span><span class="dot" style="background:var(--oro)"></span>pendiente</span><span><span class="dot" style="background:var(--esmeralda)"></span>aprobada</span><span><span class="dot" style="background:var(--rojo)"></span>rechazada</span></div>' +
        (q ? '' : '<p class="hint" style="margin-top:12px;">Cuando la redacción proponga piezas, aparecerán aquí como pendientes para que las apruebes.</p>') +
        '<div style="margin-top:22px;" id="mesa_detalle">' + detalle + '</div>' +
        '<div class="fb" id="mesa_fb"></div>';
      cablearMesa();
    }
    function cablearMesa() {
      const m = S.mesa;
      if (!m) return;
      const vv = $('#btnvolver'); if (vv) vv.onclick = volverPanel;
      const sc = $('#mesa_client');
      if (sc) sc.onchange = async () => {
        m.cid = Number(sc.value); m.mes = null; m.sel = null;
        location.hash = 'mesa/' + m.cid;
        try { await cargarMesa(); renderMesa(); } catch (e) { fb('#mesa_fb', e.message, false); }
      };
      const rf = $('#mesa_refresh');
      if (rf) rf.onclick = async () => { try { await cargarMesa(); renderMesa(); } catch (e) { fb('#mesa_fb', e.message, false); } };
      const pm = $('#pmesa'), nm = $('#nmesa');
      if (pm) pm.onclick = () => { const d = new Date(Date.UTC(m.mes[0], m.mes[1] - 2, 1)); m.mes = [d.getUTCFullYear(), d.getUTCMonth() + 1]; renderMesa(); };
      if (nm) nm.onclick = () => { const d = new Date(Date.UTC(m.mes[0], m.mes[1], 1)); m.mes = [d.getUTCFullYear(), d.getUTCMonth() + 1]; renderMesa(); };
      document.querySelectorAll('[data-mesa]').forEach((el) => el.onclick = () => {
        m.sel = Number(el.dataset.mesa);
        renderMesa();
        const d = $('#mesa_detalle'); if (d) d.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
      const ce = $('#mesa_cerrar'); if (ce) ce.onclick = () => { m.sel = null; renderMesa(); };
      const sel = (m.D && m.D.pieces || []).find((p) => p.id === m.sel) || null;
      const refescar = async (msg, ok) => { await cargarMesa(); renderMesa(); if (msg) fb('#mesa_fb', msg, ok !== false); };
      const gk = $('#mesa_ok');
      if (gk) gk.onclick = async () => {
        gk.disabled = true;
        try {
          await api('/api/admin/pieces/' + sel.id + '/guion-ok', { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ok: true, nota: $('#mesa_nota').value }) });
          await refescar('Pieza aprobada');
        } catch (e) { gk.disabled = false; fb('#mesa_fb', e.message, false); }
      };
      const gn = $('#mesa_no');
      if (gn) gn.onclick = async () => {
        gn.disabled = true;
        try {
          await api('/api/admin/pieces/' + sel.id + '/guion-ok', { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ok: false, nota: $('#mesa_nota').value }) });
          await refescar('Pieza rechazada, usa Feedback y reescribir o edítala en la tabla');
        } catch (e) { gn.disabled = false; fb('#mesa_fb', e.message, false); }
      };
      // feedback-escritor (2026-10-03): guarda el aprendizaje y deja la reescritura en cola del
      // runner (la pieza vuelve a 'pendiente' — el contador de la mesa ya la refleja).
      const gf = $('#mesa_fbesc');
      if (gf) gf.onclick = async () => {
        const feedback = ($('#mesa_nota') ? $('#mesa_nota').value : '').trim();
        if (feedback.length < 10) return fb('#mesa_fb', 'Escribe el feedback en la nota (mínimo 10 caracteres): qué cambiar y por qué, es lo que leerá el escritor.', false);
        gf.disabled = true;
        try {
          await api('/api/admin/pieces/' + sel.id + '/feedback-escritor', { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ feedback }) });
          await refescar('Aprendizaje guardado, el escritor reescribe en ≤5 min (runner */5); la pieza vuelve a la mesa');
        } catch (e) { gf.disabled = false; fb('#mesa_fb', e.message, false); }
      };
      const gr = $('#mesa_reg');
      if (gr) gr.onclick = async () => {
        gr.disabled = true;
        const p = { day: sel.day, title: sel.title, stage: sel.stage, why: sel.why, bullets: sel.bullets, script: sel.script, format: sel.format, caption: sel.caption };
        if (sel.razones && Object.keys(sel.razones).length) p.razones = sel.razones;
        try {
          await api('/api/admin/pieces', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ client_id: m.cid, pieces: [p], review: 'pendiente' }) });
          await refescar('Pieza regenerada, vuelve a la mesa como pendiente (la nota del gestor viaja al redactor)');
        } catch (e) { gr.disabled = false; fb('#mesa_fb', e.message, false); }
      };
      const gt = $('#mesa_tabla');
      if (gt) gt.onclick = () => { location.hash = 'cliente/' + m.cid; };
      const ge = $('#mesa_enviar');
      if (ge) ge.onclick = async () => {
        const q = (m.M.mesa || {}).quincena;
        if (!confirm('¿Enviar ' + (q ? q.label : 'la quincena') + ' al cliente? Verá la quincena completa en su calendario.')) return;
        ge.disabled = true;
        try {
          const r = await api('/api/admin/client/' + m.cid + '/plan-enviar', { method: 'POST' });
          await refescar('Quincena enviada: ' + r.piezas + ' piezas (' + r.quincena.label + ')');
        } catch (e) { ge.disabled = false; fb('#mesa_fb', e.message, false); }
      };
      // Lead magnet anclado (PLAN-CAMPANAS-DM): desplegar form y crear la campaña con la pieza anclada
      const mv = $('#mesa_vercamp');
      if (mv) mv.onclick = () => { location.hash = 'campanas'; };
      const mmb = $('#mesa_magnet');
      if (mmb) mmb.onclick = () => {
        const f = $('#mesa_magnetform');
        if (f) f.style.display = f.style.display === 'none' ? 'block' : 'none';
      };
      const mmc = $('#mm_crear');
      if (mmc) mmc.onclick = async () => {
        const kw = $('#mm_kw').value.trim(), magnetId = Number($('#mm_mag').value);
        if (!kw) return fb('#mm_fb', 'La keyword es obligatoria (es lo que comenta quien vea el vídeo)', false);
        if (!magnetId) return fb('#mm_fb', 'Crea antes el lead magnet en Lead Magnets → Biblioteca', false);
        const mensajes = [];
        const apertM = $('#mm_apertura').value.trim();
        if (apertM) mensajes.push({ paso: 'apertura', texto: apertM });
        mensajes.push({ paso: 'entrega', texto: $('#mm_txt').value.trim() || '¡Anotado! Te mando el recurso ahora mismo, escribe {link}' });
        const futxt = $('#mm_futxt').value.trim();
        if (futxt) mensajes.push({ paso: 'followup', retraso_h: Number($('#mm_fuh').value) || 24, texto: futxt });
        mmc.disabled = true;
        try {
          const r = await api('/api/admin/campanas', { method: 'POST', headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ client_id: m.cid, keyword: kw, magnet_id: magnetId, video_ref: sel.video_ref || '', mensajes, autoenvio: Number($('#mm_auto').value) }) });
          await cargarMesa();
          renderMesa();
          fb('#mesa_fb', 'Campaña ' + kw + ' creada y anclada a ' + (sel.video_ref || 'la pieza') + ', link: ' + r.link, true);
        } catch (e) { mmc.disabled = false; fb('#mm_fb', e.message, false); }
      };
    }
    // ================= FORENSE (2026-10-02) — vista GLOBAL de Ana =================
    // Top performers del ciclo de TODOS los clientes (GET /api/admin/forense: publicadas con
    // métricas de la ventana, winners €/conversiones y las razones AI o, si la pieza es anterior,
    // su why). Ana revisa los 4 veredictos (ok|regular|mal) y escribe el aprendizaje; SOLO al
    // aprobar (POST .../aprobar) ese aprendizaje se vuelca a clients.playbook
    // (aprendizajes_validados) — el pipeline-queue ya sirve ese playbook a la siguiente redacción:
    // el loop queda cerrado sin tocar al runner.
    const VER_OPTS = [['', '—'], ['ok', 'ok'], ['regular', 'regular'], ['mal', 'mal']];
    async function abrirForense() {
      S.view = 'forense'; S.cid = null; S.D = null; S.lid = null; S.lead = null;
      location.hash = 'forense';
      let rev = '';
      try { rev = localStorage.getItem('cf_revisor') || ''; } catch (_) {}
      S.forense = { data: null, revisor: rev };
      S.forense.data = await api('/api/admin/forense');
      renderForense();
    }
    async function recargarForense() {
      S.forense.data = await api('/api/admin/forense');
      renderForense();
    }
    function tarjetaForense(p) {
      const f = p.forense || {};
      const rz = p.razones || {};
      const m = p.metrics || {};
      const din = p.dinero || {};
      const apr = !!f.aprobada;
      const colEstado = apr ? 'var(--esmeralda)' : (f.revisada ? 'var(--oro)' : 'var(--gris)');
      const fila = (k, l) => '<div class="razgrid"><div class="rlbl">' + l + '</div>' +
        '<div style="font-size:14px;line-height:1.45;">' + esc(rz[k] || '—') + '</div>' +
        '<select class="vsel" data-fver="' + k + '" data-fpiece="' + p.piece_id + '">' +
        VER_OPTS.map(([v, t]) => '<option value="' + v + '"' + ((f[k + '_ok'] || '') === v ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></div>';
      const sinWinners = din.revenue === null || din.revenue === undefined;
      const sc = p.score_data || { score: 0, label: '—', color: 'var(--gris)', rates: {}, disponible: [] };
      const pct = (x) => x === undefined || x === null ? '—' : (x * 100).toFixed(x < 0.001 ? 2 : 1).replace('.', ',') + '%';
      const tasaChip = (k, nombre, orden) => '<div class="scoretasa' + (sc.lider === k ? ' lider' : '') + '"><span class="o">' + orden + 'º</span><span class="n">' + nombre + '</span><span class="v">' + (k === 'saves' ? fmtK(m.saved || 0) : fmtK(m[k] || 0)) + '</span><span class="r">' + (sc.disponible.indexOf(k) === -1 ? 'sin dato' : pct(sc.rates[k]) + ' de vistas') + '</span></div>';
      const videoHtml = p.video_url
        ? '<video controls preload="metadata" src="' + esc(p.video_url) + '" style="width:100%;max-height:300px;border-radius:10px;background:var(--carbon);"></video>'
        : (p.permalink ? '<a class="btn sec mini" href="' + esc(p.permalink) + '" target="_blank" rel="noopener">Ver el vídeo en IG →</a>' : '');
      return '<div class="fcard' + (apr ? ' aprobada' : '') + '">' +
        '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;">' +
          '<span class="tipochip" style="border-color:' + colEstado + ';color:' + colEstado + ';">' + (apr ? 'Aprobada' : (f.revisada ? 'Revisada' : 'Pendiente')) + '</span>' +
          '<span class="rend">' + esc(p.day) + ' · ' + esc(p.ciclo_label || p.ciclo || '') + '</span>' +
          '<span class="rend mono">' + esc(p.video_ref || '') + '</span>' +
          '<span class="rend">' + esc(STAGE[p.stage] || p.stage || '') + (p.format ? ' · ' + esc(p.format) : '') + '</span>' +
          (p.razones_fuente === 'why' ? '<span class="rend">razones: sin IA, se usa el why</span>' : '') +
        '</div>' +
        '<div style="font-size:17px;margin:10px 0 6px;font-weight:500;">' + esc(p.title) + '</div>' +
        '<div class="scoresel">' +
          '<div class="scorebig" style="border-color:' + esc(sc.color) + ';color:' + esc(sc.color) + ';"><span class="n">' + sc.score + '</span><span class="l">' + esc(sc.label) + '</span><span class="k">score de viralidad</span></div>' +
          '<div class="scoretasas">' +
            tasaChip('shares', 'Compartidos', 1) + tasaChip('saves', 'Guardados', 2) + tasaChip('comments', 'Comentarios', 3) + tasaChip('likes', 'Likes', 4) +
          '</div>' +
        '</div>' +
        (sc.disponible.length < 4 ? '<p class="hint">Sin datos de guardados/retención todavía: el score renormaliza con lo capturado. La próxima pasada de insights de n8n los trae.</p>' : '') +
        (videoHtml ? '<div style="margin-top:12px;">' + videoHtml + '</div>' : '<p class="hint" style="margin-top:8px;">Sin vídeo en R2 para esta pieza.</p>') +
        (p.pre_analisis ? '<div class="preanalisis"><div class="k">' + ico('rayo', 13) + ' Pre-análisis automático (por qué funcionó)</div><div class="t">' + esc(p.pre_analisis) + '</div></div>' : '') +
        '<div class="metaline">' + ico('grafico') + ' ' + fmtK(m.views) + ' vistas · ' + fmtK(m.reach) + ' alcance' +
          '<span class="sep">·</span>' + ico('dinero') + ' ' + (sinWinners ? 'sin winners' : eur(din.revenue) + ' · ' + (din.conversions || 0) + ' conversiones' + (din.kw ? ' · kw ' + esc(din.kw) : '')) + '</div>' +
        '<div style="margin-top:14px;">' + fila('hook', 'hook') + fila('tema', 'tema') + fila('tono', 'tono') + fila('cta', 'cta') + '</div>' +
        '<div style="margin-top:14px;display:grid;grid-template-columns:1fr 1fr;gap:12px;">' +
          '<div><label>Aprendizaje, se vuelca al playbook al aprobar</label><textarea id="for_ap_' + p.piece_id + '" rows="3" placeholder="qué funcionó y por qué, en una frase que la próxima redacción pueda usar">' + esc(f.aprendizaje || '') + '</textarea></div>' +
          '<div><label>Nota interna (no va al playbook)</label><textarea id="for_nota_' + p.piece_id + '" rows="3" placeholder="contexto para Pablo/Ana">' + esc(f.nota || '') + '</textarea></div>' +
        '</div>' +
        '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:12px;">' +
          '<button class="btn sec mini" data-fsave="' + p.piece_id + '">' + ico('check') + ' Guardar veredictos</button>' +
          '<button class="btn mini" data-faprobar="' + p.piece_id + '"' + (apr ? ' disabled' : '') + '>' + ico('rayo') + ' Aprobar análisis y volcar al loop</button>' +
          ((f.revisor || f.updated_at) ? '<span class="rend">' + (f.revisor ? 'revisor: ' + esc(f.revisor) : '') + (f.revisor && f.updated_at ? ' · ' : '') + (f.updated_at ? esc(String(f.updated_at).slice(0, 16)) : '') + '</span>' : '') +
          '<span class="fb" id="for_fb_' + p.piece_id + '" style="margin:0;min-height:0;"></span>' +
        '</div></div>';
    }
    function renderForense() {
      const F = (S.forense && S.forense.data) || { clientes: [], totales: {} };
      const t = F.totales || {};
      const bloques = (F.clientes || []).map((c) => {
        const piezas = (c.piezas || []).map(tarjetaForense).join('');
        const col = c.abierto ? 'var(--oro)' : 'var(--esmeralda)';
        return '<section><h2>' + esc(c.name) + '</h2>' +
          '<div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin-bottom:16px;">' +
            '<span class="tipochip" style="border-color:' + col + ';color:' + col + ';">' + (c.abierto ? 'Ciclo abierto' : 'Ciclo cerrado') + '</span>' +
            '<span class="rend"><b>' + c.pendientes + '</b> pendientes · ' + c.aprobadas + ' aprobadas de ' + c.total + '</span>' +
            (c.pipeline_status ? '<span class="rend mono">pipeline: ' + esc(c.pipeline_status) + '</span>' : '') +
            '<button class="btn sec mini" data-fmesa="' + c.client_id + '">' + ico('calendario') + ' Ver su mesa</button>' +
          '</div>' + piezas + '</section>';
      }).join('');
      $('#view').innerHTML =
        '<button class="volver" id="btnvolver">← Volver al panel</button>' +
        '<h1>Forense</h1><div class="sub">top performers de todos los clientes · el aprendizaje se vuelca al playbook solo al aprobar</div>' +
        '<div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin:16px 0;">' +
          '<span class="tipochip" style="border-color:var(--tinta);">' + (t.clientes || 0) + ' clientes</span>' +
          '<span class="rend"><b>' + (t.pendientes || 0) + '</b> análisis pendientes · ' + (t.aprobadas || 0) + ' aprobados de ' + (t.piezas || 0) + ' piezas publicadas con datos</span>' +
          '<span style="margin-left:auto;display:flex;gap:8px;align-items:center;"><label style="margin:0;">Revisor</label>' +
          '<input id="for_revisor" value="' + esc((S.forense && S.forense.revisor) || '') + '" placeholder="Ana" style="width:150px;"></span>' +
        '</div>' +
        '<p class="hint">Ventana: publicadas con métricas de los últimos ' + (F.ventana_dias || 60) + ' días. El revisor queda registrado en cada fila al guardar; al aprobar, el aprendizaje entra en el playbook del cliente (sección aprendizajes_validados) y la próxima redacción lo recibe.</p>' +
        (bloques || '<p style="color:var(--gris);">Sin publicaciones con métricas en la ventana, nada que analizar todavía.</p>');
      cablearForense();
    }
    function cablearForense() {
      const vv = $('#btnvolver'); if (vv) vv.onclick = volverPanel;
      const rv = $('#for_revisor');
      if (rv) rv.onchange = () => {
        S.forense.revisor = rv.value.trim();
        try { localStorage.setItem('cf_revisor', S.forense.revisor); } catch (_) {}
      };
      document.querySelectorAll('[data-fmesa]').forEach((b) => b.onclick = () => { location.hash = 'mesa/' + b.dataset.fmesa; });
      document.querySelectorAll('[data-fsave]').forEach((b) => b.onclick = async () => {
        const id = Number(b.dataset.fsave);
        const body = { revisor: (S.forense && S.forense.revisor) || '' };
        document.querySelectorAll('[data-fpiece="' + id + '"][data-fver]').forEach((s2) => { body[s2.dataset.fver + '_ok'] = s2.value; });
        const ap = $('#for_ap_' + id), nt = $('#for_nota_' + id);
        if (ap) body.aprendizaje = ap.value;
        if (nt) body.nota = nt.value;
        b.disabled = true;
        try {
          await api('/api/admin/forense/' + id, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
          await recargarForense();
          fb('#for_fb_' + id, 'Veredictos guardados', true);
        } catch (e) { b.disabled = false; fb('#for_fb_' + id, e.message, false); }
      });
      document.querySelectorAll('[data-faprobar]').forEach((b) => b.onclick = async () => {
        const id = Number(b.dataset.faprobar);
        const ap = $('#for_ap_' + id);
        const aprendizaje = ap ? ap.value.trim() : '';
        if (!aprendizaje) return fb('#for_fb_' + id, 'Escribe el aprendizaje antes de aprobar (es lo que se vuelca al playbook)', false);
        if (!confirm('¿Aprobar el análisis y volcar el aprendizaje al playbook de este cliente?')) return;
        b.disabled = true;
        try {
          const r = await api('/api/admin/forense/' + id + '/aprobar', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ aprendizaje, revisor: (S.forense && S.forense.revisor) || '' }) });
          await recargarForense();
          fb('#for_fb_' + id, 'Análisis aprobado y volcado al playbook' + (r.ciclo_cerrado ? ' · ciclo cerrado' : ' · quedan ' + r.pendientes_forense + ' análisis'), true);
        } catch (e) { b.disabled = false; fb('#for_fb_' + id, e.message, false); }
      });
    }
    // ================= VISTA CAMPAÑAS (mini-chat interno: kw IG → DM → lead magnet, PLAN-CAMPANAS-DM) =================
    // La cadena completa: comentario con la kw → interacción → private reply con el /l/ de la
    // campaña (UTM) → landing /m/ (email + pixel + GA4) → magnet_leads + lead en la bandeja.
    // Modo manual interino: sin App Review los DMs solo llegan a cuentas con rol — el botón
    // «Manual» registra la entrega hecha a mano desde Instagram.
    async function abrirCampanas() {
      S.view = 'campanas'; S.cid = null; S.D = null; S.lid = null; S.lead = null; S.campSel = null;
      location.hash = 'campanas';
      if (!S.clients) { try { S.clients = (await api('/api/admin/overview')).clients || []; } catch (_) { S.clients = []; } }
      await recargarCampanas();
    }
    async function recargarCampanas() {
      const c = await api('/api/admin/campanas'), m = await api('/api/admin/magnets'), t = await api('/api/admin/tracking');
      S.camp = { campanas: c.campanas || [], magnets: m.magnets || [], piezas: c.piezas || [], tracking: t || {} };
      renderCampanas();
    }
    const MAG_LBL = { pdf: 'PDF', doc: 'Doc', xls: 'Sheet', img: 'Img', link: 'Link', video: 'Vídeo', audio: 'Audio', file: 'Fichero' };
    const CINT_LBL = { pendiente: ['Pendiente', 'var(--rojo)'], enviada: ['DM enviado', 'var(--esmeralda)'], manual: ['Entregada a mano', 'var(--oro)'], error: ['Error', 'var(--rojo)'] };
    const BANDEJA_LBL = { pendiente: ['Pendiente', 'var(--rojo)'], encolada: ['Encolada', 'var(--oro)'], enviada: ['DM enviado', 'var(--esmeralda)'], manual: ['Entregada a mano', 'var(--oro)'], error: ['Error', 'var(--rojo)'], caducada: ['Caducada', 'var(--gris)'] };
    function renderCampanas() {
      const C = S.camp || { campanas: [], magnets: [], tracking: {} };
      const clientesOpt = S.clients.map((c) => '<option value="' + c.id + '">' + esc(c.name) + '</option>').join('');
      $('#view').innerHTML =
        '<button class="volver" id="btnvolver">← Volver al panel</button>' +
        '<h1>Lead Magnets</h1><div class="sub">keyword en comentarios IG → DM con el lead magnet → descarga con email (mini-chat interno)</div>' +
        '<section><h2>Biblioteca de lead magnets</h2>' +
          '<div class="row c3 mb">' +
            '<div><label>Cliente</label><select id="mg_client">' + clientesOpt + '</select></div>' +
            '<div><label>Nombre del recurso</label><input id="mg_nombre" placeholder="Cómo ejecutamos los 7 eslabones"></div>' +
            '<div><label>Descripción (la ve en la landing)</label><input id="mg_desc" placeholder="Qué se lleva quien lo pide"></div></div>' +
          '<div class="row c3 mb">' +
            '<div style="grid-column:span 2;"><label>Fichero (arrastra aquí, cualquier formato: pdf · doc · xls · imágenes · vídeos · zip…, ≤100 MB)</label>' +
              '<div class="drop" id="mg_drop"><div class="d1">' + ico('subida') + '<span id="mg_drop_txt">Arrastra el fichero aquí o pulsa para elegirlo</span></div><div class="d2">pdf · word · excel · ppt · imágenes · vídeo · audio · zip, todo vale</div></div>' +
              '<input type="file" id="mg_file" style="display:none;"></div>' +
            '<div><label>…o URL externa (si no hay fichero)</label><input id="mg_url" placeholder="https://..."></div></div>' +
          '<p><button class="btn" id="mg_new">Guardar magnet</button></p><div class="fb" id="mg_fb"></div>' +
          '<div id="tmg" class="mt"></div></section>' +
        '<section><h2>Crear campaña</h2>' +
          '<div class="row c4 mb">' +
            '<div><label>Cliente</label><select id="cp_client">' + clientesOpt + '</select></div>' +
            '<div><label>Keyword (lo que comentan)</label><input id="cp_kw" placeholder="SISTEMA" style="text-transform:uppercase;"></div>' +
            '<div><label>Lead magnet</label><select id="cp_magnet"></select></div>' +
            '<div><label>Vídeo de origen (alimentará utm_content)</label><select id="cp_vref"><option value="">(sin vídeo, DM genérico)</option></select></div></div>' +
          '<div class="mb"><label>Apertura (pregunta ANTES del recurso, opcional, Ana la usa para testear variantes)</label><textarea id="cp_apertura" style="min-height:44px;" placeholder="Genial, te lo preparo. Antes, ¿qué es lo que más te está costando ahora mismo?"></textarea><div class="hint">Una apertura distinta por campaña y compara tasa de respuesta abajo: la que responde más gente se reitera. La respuesta de la persona es lo que habilita el seguimiento.</div></div>' +
          '<div class="mb"><label>Mensaje del DM (usa {LINK} donde va el enlace)</label><textarea id="cp_txt" style="min-height:64px;" placeholder="¡Anotado! Te mando el recurso ahora mismo, escribe {LINK}&#10;(si no te llega, revisa solicitudes de mensaje)"></textarea></div>' +
          '<div class="row c4 mb">' +
            '<div style="grid-column:span 2;"><label>Follow-up (opcional, texto que Ana envía después)</label><input id="cp_futxt" placeholder="¿Pudiste ver el recurso? Cualquier duda me dices"></div>' +
            '<div><label>Enviar a las… (horas)</label><input id="cp_fuh" type="number" min="1" max="168" value="24"></div>' +
            '<div><label>Autoenvío DM</label><select id="cp_auto"><option value="0">Apagado (manual, recomendado sin App Review)</option><option value="1">Encendido (private reply automático)</option></select></div></div>' +
          '<p><button class="btn" id="cp_new">Crear campaña + link de atribución</button></p><div class="fb" id="cp_fb"></div></section>' +
        '<section><div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;"><h2 style="margin:0;">Lead Magnets</h2><button class="btn" id="btn_bandeja">Bandeja</button></div><div id="tcamp"></div><div id="camp_int"></div></section>' +
        '<section id="sec_bandeja"><h2>Bandeja de conversaciones</h2><div class="hint">Todas las interacciones en una vista: filtros, contadores reales por estado, hilo por conversación y acciones en bloque. La tabla por campaña sigue en «Interacciones».</div><div class="fb" id="bandeja_fb"></div><div id="bandeja_body"></div></section>' +
        '<section><h2>Tracking de la landing /m/</h2>' +
          '<div class="row c3">' +
            '<div><label>Meta Pixel ID</label><input id="tr_pixel" placeholder="1234567890" value="' + esc(C.tracking.pixel_id || '') + '"></div>' +
            '<div><label>GA4 Measurement ID</label><input id="tr_ga4" placeholder="G-XXXXXXX" value="' + esc(C.tracking.ga4_id || '') + '"></div>' +
            '<div><label>GA4 API secret (Measurement Protocol)</label><input id="tr_ga4s" placeholder="secreto del flujo en Analytics" value="' + esc(C.tracking.ga4_secret || '') + '"></div></div>' +
          '<p style="margin-top:10px;"><button class="btn sec" id="tr_save">Guardar tracking</button></p>' +
          '<div class="fb" id="tr_fb"></div>' +
          '<p class="hint"><b>Meta Pixel</b>: Business Portfolio → Events Manager → Conectar fuentes de datos → Web → el ID (15-16 dígitos). Cuenta PageView + Lead (descarga) en la landing.<br>' +
          '<b>GA4</b>: analytics.google.com → Admin → Crear propiedad «content.fuel» → Flujo de datos web (content-fuel.com) → el Measurement ID (G-XXX) cuenta visitas y magnet_download con las UTMs. El <b>API secret</b> (Admin → Flujo de datos → Measurement Protocol → Crear) activa los eventos que el navegador no ve: ig_interaction (comentario con la kw) y dm_sent (DM enviado, auto o manual), el funnel completo dentro de GA4.</p></section>';
      $('#btnvolver').onclick = volverPanel;
      // dropzone del magnet (contenedor visible + estados hover/over/filled; SUBE el fichero)
      let magFile = null;
      const dz = $('#mg_drop'), fi = $('#mg_file');
      const setFile = (f) => {
        if (!f) return;
        magFile = f;
        dz.classList.add('filled');
        $('#mg_drop_txt').textContent = f.name + ' (' + mb(f.size) + '), listo para guardar';
      };
      dz.onclick = () => fi.click();
      fi.onchange = () => { setFile(fi.files && fi.files[0]); fi.value = ''; };
      dz.ondragover = (e) => { e.preventDefault(); dz.classList.add('over'); };
      dz.ondragenter = (e) => { e.preventDefault(); dz.classList.add('over'); };
      dz.ondragleave = (e) => { if (e.target === dz) dz.classList.remove('over'); };
      dz.ondrop = (e) => { e.preventDefault(); dz.classList.remove('over'); setFile(e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]); };
      $('#mg_new').onclick = async () => {
        const clientId = $('#mg_client').value, nombre = $('#mg_nombre').value.trim();
        if (!nombre) return fb('#mg_fb', 'Ponle nombre al magnet', false);
        try {
          let r;
          if (magFile) {
            const fd = new FormData();
            fd.append('client_id', clientId); fd.append('nombre', nombre); fd.append('descripcion', $('#mg_desc').value.trim());
            fd.append('file', magFile);
            const resp = await fetch('/api/admin/magnets', { method: 'POST', body: fd });
            const d = await resp.json().catch(() => ({}));
            if (!resp.ok) throw new Error(d.error || 'Error');
            r = d;
          } else {
            r = await api('/api/admin/magnets', { method: 'POST', headers: { 'content-type': 'application/json' },
              body: JSON.stringify({ client_id: Number(clientId), nombre, descripcion: $('#mg_desc').value.trim(), url_externa: $('#mg_url').value.trim() }) });
          }
          fb('#mg_fb', 'Magnet guardado, landing: ' + r.url, true);
          magFile = null; dz.classList.remove('filled'); $('#mg_drop_txt').textContent = 'Arrastra el fichero aquí o pulsa para elegirlo';
          $('#mg_nombre').value = ''; $('#mg_desc').value = ''; $('#mg_url').value = '';
          await recargarCampanas();
        } catch (e) { fb('#mg_fb', e.message, false); }
      };
      const refrescaMagnets = () => {
        const cid = Number($('#cp_client').value);
        const propios = C.magnets.filter((m) => m.client_id === cid);
        $('#cp_magnet').innerHTML = propios.length
          ? propios.map((m) => '<option value="' + m.id + '">' + esc(m.nombre) + ' (' + (MAG_LBL[m.tipo] || m.tipo) + ')</option>').join('')
          : '<option value="">(este cliente no tiene magnets)</option>';
        // vídeo de origen: piezas del cliente con video_ref (subidas o planificadas)
        const propias = (C.piezas || []).filter((p) => p.client_id === cid);
        $('#cp_vref').innerHTML = '<option value="">(sin vídeo, DM genérico)</option>' + propias.map((p) =>
          '<option value="' + esc(p.video_ref) + '">' + esc(p.video_ref) + ' — ' + esc(String(p.title).slice(0, 42)) + '</option>').join('');
      };
      $('#cp_client').onchange = refrescaMagnets;
      refrescaMagnets();
      $('#cp_new').onclick = async () => {
        const clientId = Number($('#cp_client').value), kw = $('#cp_kw').value.trim(), magnetId = Number($('#cp_magnet').value);
        if (!kw) return fb('#cp_fb', 'La keyword es obligatoria', false);
        if (!magnetId) return fb('#cp_fb', 'Crea antes el lead magnet de ese cliente', false);
        const mensajes = [];
        const apert = $('#cp_apertura').value.trim();
        if (apert) mensajes.push({ paso: 'apertura', texto: apert });
        mensajes.push({ paso: 'entrega', texto: $('#cp_txt').value.trim() || '¡Anotado! Te mando el recurso ahora mismo, escribe {link}' });
        const futxt = $('#cp_futxt').value.trim();
        if (futxt) mensajes.push({ paso: 'followup', retraso_h: Number($('#cp_fuh').value) || 24, texto: futxt });
        try {
          const r = await api('/api/admin/campanas', { method: 'POST', headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ client_id: clientId, keyword: kw, magnet_id: magnetId, video_ref: $('#cp_vref').value.trim(), mensajes, autoenvio: Number($('#cp_auto').value) }) });
          fb('#cp_fb', 'Campaña creada, link del DM: ' + r.link, true);
          $('#cp_kw').value = ''; $('#cp_apertura').value = ''; $('#cp_txt').value = ''; $('#cp_futxt').value = '';
          await recargarCampanas();
        } catch (e) { fb('#cp_fb', e.message, false); }
      };
      $('#tr_save').onclick = async () => {
        try {
          await api('/api/admin/tracking', { method: 'PATCH', headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ pixel_id: $('#tr_pixel').value.trim(), ga4_id: $('#tr_ga4').value.trim(), ga4_secret: $('#tr_ga4s').value.trim() }) });
          fb('#tr_fb', 'Tracking guardado, la landing /m/ ya lo usa' + ($('#tr_ga4s').value.trim() ? ' (eventos server-side activos)' : ''), true);
        } catch (e) { fb('#tr_fb', e.message, false); }
      };
      pintaMagnets(C);
      pintaCampanas(C);
      const btnBandeja = $('#btn_bandeja');
      if (btnBandeja) btnBandeja.onclick = () => {
        const B = bandejaState();
        if (!B.cargada) cargarBandeja(true); else pintaBandeja();
        const sec = $('#sec_bandeja');
        if (sec && sec.scrollIntoView) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
      };
      pintaBandeja();
    }
    function pintaMagnets(C) {
      $('#tmg').innerHTML = C.magnets.length
        ? '<table><tr><th>Cliente</th><th>Magnet</th><th>Tipo</th><th>Landing</th><th>DMs enviados</th><th>Descargas</th><th>En campañas</th><th></th></tr>' +
          C.magnets.map((m) => '<tr><td><b>' + esc(m.client_name) + '</b></td><td>' + esc(m.nombre) + (m.descripcion ? '<br><span class="hint">' + esc(String(m.descripcion).slice(0, 80)) + '</span>' : '') + '</td>' +
            '<td class="rend">' + (MAG_LBL[m.tipo] || m.tipo) + '</td>' +
            '<td><a class="reflink" href="/m/' + esc(m.slug) + '" target="_blank" rel="noopener">/m/' + esc(m.slug) + '</a></td>' +
            '<td class="rend"><b>' + (m.enviados || 0) + '</b></td>' +
            '<td class="rend">' + (m.descargas || 0) + '</td><td class="rend">' + (m.en_campanas || 0) + '</td>' +
            '<td><button class="btn sec mini" data-mgdel="' + m.id + '">' + ico('x') + '</button> ' +
              '<a class="btn sec mini" href="/api/admin/magnets/' + m.id + '/emails?formato=csv" style="text-decoration:none;">Emails CSV</a></td></tr>').join('') + '</table>' +
          '<p class="hint">DMs enviados = interacciones entregadas (auto o manual) de las campañas que usan este magnet, el «a cuánta gente se lo mandamos» exacto, según lo registrado. Descargas = emails únicos que lo descargaron.</p>'
        : '<p style="color:var(--gris);">Sin magnets aún, sube el primero arriba (PDF, Word, Excel o un link).</p>';
      document.querySelectorAll('[data-mgdel]').forEach((b) => b.onclick = async () => {
        if (!confirm('¿Borrar este magnet? Se borra el fichero en R2 Y la lista de emails (magnet_leads). Exporta antes si la quieres: botón «Emails CSV».')) return;
        try { await api('/api/admin/magnets/' + b.dataset.mgdel, { method: 'DELETE' }); await recargarCampanas(); }
        catch (e) { alert(e.message); }
      });
    }
    function pintaCampanas(C) {
      $('#tcamp').innerHTML = C.campanas.length
        ? '<table><tr><th>Cliente</th><th>Kw</th><th>Magnet</th><th>Link del DM</th><th>Interac.</th><th>Entregas</th><th>Apertura</th><th>Clicks</th><th>Descargas</th><th>F-ups</th><th>Estado</th><th></th></tr>' +
          C.campanas.map((cp) => '<tr><td><b>' + esc(cp.client_name) + '</b></td>' +
            '<td><span class="mono">' + esc(cp.keyword) + '</span></td>' +
            '<td>' + esc(cp.magnet_nombre || '—') + '</td>' +
            '<td>' + (cp.link ? '<button class="btn sec mini" data-cplink="' + cp.id + '">Copiar</button>' : '—') + '</td>' +
            '<td class="rend">' + (cp.interacciones || 0) + '</td><td class="rend">' + (cp.entregas || 0) + '</td>' +
            '<td class="rend">' + (cp.aperturas
              ? (cp.respuestas || 0) + '/' + cp.aperturas + (cp.aperturas ? ' <span class="hint">' + Math.round((cp.respuestas || 0) / cp.aperturas * 100) + '%</span>' : '')
              : '—') + '</td>' +
            '<td class="rend">' + (cp.clicks || 0) + '</td><td class="rend">' + (cp.descargas || 0) + '</td>' +
            '<td class="rend">' + (cp.followups ? '<b style="color:var(--oro);">' + cp.followups + '</b>' : '0') + '</td>' +
            '<td><button class="btn ' + (cp.estado === 'activa' ? 'sec' : '') + ' mini" data-cpest="' + cp.id + '" data-estado="' + (cp.estado === 'activa' ? 'pausada' : 'activa') + '">' + (cp.estado === 'activa' ? 'Activa' : 'Pausada') + '</button>' +
              '<br><button class="btn ' + (cp.autoenvio ? '' : 'sec') + ' mini" data-cpauto="' + cp.id + '" data-auto="' + (cp.autoenvio ? 0 : 1) + '" style="margin-top:4px;">' + (cp.autoenvio ? 'Auto' : 'Manual') + '</button></td>' +
            '<td><button class="btn sec mini" data-cpint="' + cp.id + '">' + ico('ojo') + ' Interacciones</button></td></tr>').join('') + '</table>' +
          '<p class="hint">Embudo por campaña: interacciones (comentarios con la kw) → entregas (DM enviados) → clicks en el link → descargas con email. Apertura = respuestas/aperturas enviadas (el test de variantes de Ana: gana la apertura con más %). F-ups = follow-ups vencidos pendientes de Ana.</p>'
        : '<p style="color:var(--gris);">Sin campañas aún, crea la primera arriba con la keyword del CTA.</p>';
      document.querySelectorAll('[data-cplink]').forEach((b) => b.onclick = () => {
        const cp = C.campanas.find((x) => Number(x.id) === Number(b.dataset.cplink));
        if (cp) copiarPortapapeles(cp.link, '#cp_fb');
      });
      document.querySelectorAll('[data-cpest]').forEach((b) => b.onclick = async () => {
        try { await api('/api/admin/campanas/' + b.dataset.cpest, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ estado: b.dataset.estado }) }); await recargarCampanas(); }
        catch (e) { alert(e.message); }
      });
      document.querySelectorAll('[data-cpauto]').forEach((b) => b.onclick = async () => {
        try { await api('/api/admin/campanas/' + b.dataset.cpauto, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ autoenvio: Number(b.dataset.auto) }) }); await recargarCampanas(); }
        catch (e) { alert(e.message); }
      });
      document.querySelectorAll('[data-cpint]').forEach((b) => b.onclick = () => verInteracciones(Number(b.dataset.cpint)));
    }
    async function verInteracciones(campId) {
      S.campSel = campId;
      const cp = S.camp.campanas.find((x) => x.id === campId);
      if (!cp) return;
      const d = await api('/api/admin/campanas/' + campId + '/interacciones');
      const ints = d.interacciones || [];
      const fup = (cp.mensajes || []).find((m) => m.paso === 'followup');
      const aper = (cp.mensajes || []).find((m) => m.paso === 'apertura');
      $('#camp_int').innerHTML =
        '<div style="margin:18px 0 8px;padding:18px;border:1.5px solid var(--linea);border-radius:12px;background:var(--papel);">' +
          '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;">' +
            '<span class="mono" style="font-weight:700;">@' + esc(cp.keyword) + '</span>' +
            '<span class="hint">' + esc(cp.client_name) + ' · ' + ints.length + ' interacciones</span>' +
            (aper ? '<span class="hint">apertura respondida: ' + ints.filter((i) => i.apertura_respondida).length + '/' + ints.filter((i) => i.apertura_enviada).length + '</span>' : '') +
            '<button class="btn sec mini" id="cint_x" style="margin-left:auto;">Cerrar</button></div>' +
          (aper ? '<div style="margin-top:10px;"><span class="hint">Apertura (pregunta antes del recurso, copiar y enviar por IG):</span><br><textarea id="cint_aper" style="min-height:48px;margin-top:6px;">' + esc(aper.texto) + '</textarea><button class="btn sec mini" id="cint_aperCopy">Copiar apertura</button></div>' : '') +
          (fup ? '<div style="margin-top:10px;"><span class="hint">Follow-up a las ' + (fup.retraso_h || 24) + ' h (copiar y enviar por IG):</span><br><textarea id="cint_futxt" style="min-height:48px;margin-top:6px;">' + esc(fup.texto) + '</textarea><button class="btn sec mini" id="cint_fucopy">Copiar follow-up</button></div>' : '') +
          '<div style="margin-top:14px;">' + (ints.length
            ? '<table><tr><th>Usuario</th><th>Comentario</th><th>Estado</th><th>Descargas</th><th>Apertura</th><th>Follow-up</th><th></th></tr>' +
              ints.map((i) => '<tr><td><b>' + esc(i.ig_username || '?') + '</b><br><span class="hint">' + esc(String(i.created_at).slice(0, 16)) + '</span></td>' +
                '<td style="max-width:340px;">' + esc(String(i.texto).slice(0, 140)) + '</td>' +
                '<td class="rend">' + (CINT_LBL[i.estado] ? '<span style="color:' + CINT_LBL[i.estado][1] + ';font-weight:700;font-size:10.5px;">' + CINT_LBL[i.estado][0] + '</span>' : esc(i.estado)) + (i.dm_error ? '<br><span class="hint">' + esc(String(i.dm_error).slice(0, 80)) + '</span>' : '') + '</td>' +
                '<td class="rend">' + (i.descargas_dm ? '<b style="color:var(--esmeralda);">' + i.descargas_dm + '</b>' : '0') + '</td>' +
                '<td class="rend">' + (aper ? (i.apertura_respondida ? '<b style="color:var(--esmeralda);">respondió</b>' : (i.apertura_enviada ? 'enviada' : 'sin enviar')) : '—') + '</td>' +
                '<td class="rend">' + (i.followup_due ? (i.followup_estado === 'hecho' ? 'hecho' : (String(i.followup_due) <= new Date().toISOString().slice(0, 19).replace('T', ' ') ? '<b style="color:var(--oro);">Vencido</b>' : 'programado')) : '—') + '</td>' +
                '<td style="white-space:nowrap;">' +
                  (i.link_slug && i.estado !== 'enviada' ? '<button class="btn sec mini" data-cintlink="' + i.id + '" data-ls="' + esc(i.link_slug) + '" title="Link con el token de ESTA entrega, el que copias en tu DM manual">Copiar link</button> ' : '') +
                  (aper && !i.apertura_enviada ? '<button class="btn mini" data-cintaper="' + i.id + '" title="Private reply con la apertura (pregunta previa)">Enviar apertura</button> ' : '') +
                  (aper && i.apertura_enviada && !i.apertura_respondida ? '<button class="btn sec mini" data-cintresp="' + i.id + '" title="La persona RESPONDIÓ la apertura en IG, habilita la entrega">' + ico('check', 12) + ' Respondió</button> ' : '') +
                  (i.estado === 'enviada' ? '' : '<button class="btn mini" data-cintenv="' + i.id + '" title="Private reply ahora">' + (aper ? 'Enviar recurso' : 'Enviar DM') + '</button> ') +
                  (i.estado === 'pendiente' || i.estado === 'error' ? '<button class="btn sec mini" data-cintman="' + i.id + '" title="Lo entregaste a mano desde IG">Manual</button>' : '') +
                  (i.followup_estado === 'pendiente' ? ' <button class="btn sec mini" data-cintfup="' + i.id + '" title="Follow-up enviado">' + ico('check', 12) + ' F-up</button>' : '') +
                '</td></tr>').join('') + '</table>' +
              '<p class="hint">Descargas = emails que descargaron el magnet desde el link de ESE DM (token /l/{slug}?d={id}). Para el modo manual: copia el link de la entrega, pégalo en tu DM desde Instagram y marca «Manual», la descarga queda atribuida a ese mensaje.</p>'
            : '<p style="color:var(--gris);">Sin interacciones aún, llegan solas al leer los comentarios (cron n8n o «Leer comentarios ahora» en la ficha del cliente).</p>') + '</div>' +
          '<div class="fb" id="cint_fb"></div></div>';
      $('#cint_x').onclick = () => { S.campSel = null; $('#camp_int').innerHTML = ''; };
      const fuCopy = $('#cint_fucopy');
      if (fuCopy) fuCopy.onclick = () => copiarPortapapeles($('#cint_futxt').value, '#cint_fb');
      const apCopy = $('#cint_aperCopy');
      if (apCopy) apCopy.onclick = () => copiarPortapapeles($('#cint_aper').value, '#cint_fb');
      document.querySelectorAll('[data-cintlink]').forEach((b) => b.onclick = () =>
        copiarPortapapeles(location.origin + '/l/' + b.dataset.ls + '?d=' + b.dataset.cintlink, '#cint_fb'));
      const cintAccion = (attr, accion2, okMsg) => document.querySelectorAll('[' + attr + ']').forEach((b) => b.onclick = async () => {
        b.disabled = true;
        try {
          await api('/api/admin/campanas/interaccion/' + b.getAttribute(attr), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ accion: accion2 }) });
          fb('#cint_fb', okMsg, true);
          await verInteracciones(campId);
        } catch (e) { b.disabled = false; fb('#cint_fb', e.message, false); }
      });
      cintAccion('data-cintaper', 'apertura-enviar', 'Apertura enviada — cuando responda, marca «Respondió» y envía el recurso');
      cintAccion('data-cintresp', 'respondio', 'Apertura marcada como respondida — envía el recurso');
      cintAccion('data-cintenv', 'enviar', 'DM enviado');
      cintAccion('data-cintman', 'manual', 'Marcada como entregada a mano');
      cintAccion('data-cintfup', 'followup-hecho', 'Follow-up marcado como hecho');
    }

    // ================= BANDEJA DE CONVERSACIONES (F5) =================
    // Vista agregada de TODAS las interacciones (no sustituye la tabla por campaña de
    // verInteracciones): filtros estado/cliente, contadores reales por estado, cursor «Cargar más»,
    // hilo por interacción y acciones en bloque. El feedback (#bandeja_fb) vive FUERA de
    // #bandeja_body, que es lo único que se repinta al refrescar (admin-ui-08).
    function bandejaState() {
      if (!S.bandeja) S.bandeja = { estado: 'pendientes', client_id: '', items: [], contadores: [], siguiente: null, sel: {}, hilo: null, cargada: false, cargando: false };
      return S.bandeja;
    }
    function bandejaMensajes(camp) {
      try { const a = JSON.parse(camp || '[]'); return Array.isArray(a) ? a : []; } catch (_) { return []; }
    }
    async function cargarBandeja(reset, keepHilo) {
      const B = bandejaState();
      if (B.cargando) return;
      B.cargando = true;
      if (reset) { B.items = []; B.siguiente = null; B.sel = {}; if (!keepHilo) B.hilo = null; }
      const qs = new URLSearchParams({ estado: B.estado });
      if (B.client_id) qs.set('client_id', B.client_id);
      if (!reset && B.siguiente) qs.set('desde_id', B.siguiente);
      try {
        const d = await api('/api/admin/bandeja?' + qs.toString());
        B.items = reset ? (d.items || []) : B.items.concat(d.items || []);
        B.contadores = d.contadores || [];
        B.siguiente = d.siguiente || null;
        B.cargada = true;
        B.cargando = false;
        pintaBandeja();
      } catch (e) { B.cargando = false; fb('#bandeja_fb', e.message, false); }
    }
    function bandejaChips(B) {
      const LBL = { pendiente: 'Pendiente', encolada: 'Encolada', error: 'Error', enviada: 'Enviada', manual: 'Manual', caducada: 'Caducada' };
      if (!B.contadores.length) return '<span class="hint">Sin interacciones todavía.</span>';
      return B.contadores.map((c) => '<span class="resumen">' + esc(LBL[c.estado] || c.estado) + ' <b>' + (c.n || 0) + '</b></span>').join(' ');
    }
    function pintaBandeja() {
      const B = bandejaState();
      const el = $('#bandeja_body');
      if (!el) return;
      const estados = [['pendientes', 'Pendientes (pendiente + encolada + error)'], ['todas', 'Todas'], ['pendiente', 'Pendiente'], ['encolada', 'Encolada'], ['error', 'Error'], ['enviada', 'Enviada'], ['manual', 'Manual'], ['caducada', 'Caducada']];
      const clientes = (S.clients || []).map((c) => '<option value="' + c.id + '"' + (String(B.client_id) === String(c.id) ? ' selected' : '') + '>' + esc(c.name) + '</option>').join('');
      el.innerHTML =
        '<div class="row c4 mb">' +
          '<div><label>Estado</label><select id="bandeja_estado">' + estados.map((x) => '<option value="' + x[0] + '"' + (B.estado === x[0] ? ' selected' : '') + '>' + esc(x[1]) + '</option>').join('') + '</select></div>' +
          '<div><label>Cliente</label><select id="bandeja_client"><option value="">Todos</option>' + clientes + '</select></div>' +
          '<div style="align-self:end;"><button class="btn" id="bandeja_refrescar">Refrescar</button></div>' +
          '<div style="align-self:end;"><button class="btn sec" id="bandeja_mas" ' + (B.siguiente ? '' : 'disabled') + '>Cargar más</button></div>' +
        '</div>' +
        '<div class="mesaline" style="margin-bottom:12px;">' + bandejaChips(B) + '</div>' +
        (B.items.length
          ? '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:8px;">' +
              '<label class="hint" style="display:flex;align-items:center;gap:6px;"><input type="checkbox" id="bandeja_todos"> Seleccionar todo</label>' +
              '<button class="btn sec mini" id="bandeja_bulk_manual">Marcar manual (seleccionadas)</button>' +
              '<button class="btn sec mini" id="bandeja_bulk_fup">F-up hecho (seleccionadas)</button>' +
            '</div>' +
            '<table><tr><th></th><th>ID</th><th>Cliente · kw</th><th>Usuario</th><th>Comentario</th><th>Estado</th><th>Apertura</th><th>Entregada</th><th>Creada</th><th></th></tr>' +
            B.items.map((i) => '<tr><td><input type="checkbox" class="bandeja_chk" data-id="' + i.id + '"' + (B.sel[i.id] ? ' checked' : '') + '></td>' +
              '<td class="mono">' + i.id + '</td>' +
              '<td><b>' + esc(i.cliente || '') + '</b><br><span class="hint">' + esc(i.keyword || '') + '</span></td>' +
              '<td><b>' + esc(i.ig_username || '?') + '</b></td>' +
              '<td style="max-width:320px;">' + esc(String(i.texto || '').slice(0, 140)) + '</td>' +
              '<td class="rend">' + (BANDEJA_LBL[i.estado] ? '<span style="color:' + BANDEJA_LBL[i.estado][1] + ';font-weight:700;font-size:10.5px;">' + BANDEJA_LBL[i.estado][0] + '</span>' : esc(i.estado)) + (i.dm_error ? '<br><span class="hint">' + esc(String(i.dm_error).slice(0, 60)) + '</span>' : '') + '</td>' +
              '<td class="rend">' + (i.apertura_respondida ? '<b style="color:var(--esmeralda);">respondió</b>' : (i.apertura_enviada ? 'enviada' : '—')) + '</td>' +
              '<td class="rend">' + (i.entregado_at ? '✓' : '—') + '</td>' +
              '<td class="rend">' + esc(String(i.created_at || '').slice(0, 16)) + '</td>' +
              '<td><button class="btn sec mini" data-bandhilo="' + i.id + '">' + ico('ojo') + ' Hilo</button></td></tr>').join('') + '</table>'
          : '<p style="color:var(--gris);">' + (B.cargada ? 'Sin interacciones con esos filtros.' : 'Pulsa «Bandeja» para cargar las conversaciones.') + '</p>') +
        '<div id="bandeja_hilo" style="margin-top:14px;"></div>';
      const estSel = $('#bandeja_estado');
      if (estSel) estSel.onchange = () => { B.estado = estSel.value; cargarBandeja(true); };
      const cliSel = $('#bandeja_client');
      if (cliSel) cliSel.onchange = () => { B.client_id = cliSel.value; cargarBandeja(true); };
      const ref = $('#bandeja_refrescar');
      if (ref) ref.onclick = () => cargarBandeja(true, true);
      const mas = $('#bandeja_mas');
      if (mas) mas.onclick = () => cargarBandeja(false);
      const todos = $('#bandeja_todos');
      if (todos) todos.onchange = () => {
        document.querySelectorAll('.bandeja_chk').forEach((ch) => {
          ch.checked = todos.checked;
          if (todos.checked) B.sel[ch.dataset.id] = true; else delete B.sel[ch.dataset.id];
        });
      };
      document.querySelectorAll('.bandeja_chk').forEach((ch) => {
        ch.onchange = () => { if (ch.checked) B.sel[ch.dataset.id] = true; else delete B.sel[ch.dataset.id]; };
      });
      document.querySelectorAll('[data-bandhilo]').forEach((b) => { b.onclick = () => abrirHilo(Number(b.dataset.bandhilo)); });
      const bulkManual = $('#bandeja_bulk_manual');
      if (bulkManual) bulkManual.onclick = () => bandejaBulk('manual', 'marcadas como entregadas a mano');
      const bulkFup = $('#bandeja_bulk_fup');
      if (bulkFup) bulkFup.onclick = () => bandejaBulk('followup-hecho', 'follow-ups marcados como hechos');
      if (B.hilo) pintaHilo();
    }
    async function bandejaBulk(accion, etiqueta) {
      const B = bandejaState();
      const ids = Object.keys(B.sel).filter((k) => B.sel[k]).map(Number).filter(Boolean);
      if (!ids.length) return fb('#bandeja_fb', 'Selecciona alguna fila primero', false);
      try {
        for (const id of ids) {
          await api('/api/admin/campanas/interaccion/' + id, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ accion }) });
        }
        fb('#bandeja_fb', ids.length + ' interacción(es) ' + etiqueta, true);
        await cargarBandeja(true, true);
      } catch (e) { fb('#bandeja_fb', e.message, false); }
    }
    async function abrirHilo(id) {
      const B = bandejaState();
      B.hilo = { id, interaccion: null, mensajes: [], cargando: true };
      pintaHilo();
      try {
        const d = await api('/api/admin/bandeja/' + id + '/mensajes');
        B.hilo = { id, interaccion: d.interaccion, mensajes: d.mensajes || [], cargando: false };
        pintaHilo();
      } catch (e) { B.hilo = null; fb('#bandeja_fb', e.message, false); pintaBandeja(); }
    }
    function pintaHilo() {
      const B = bandejaState();
      const el = $('#bandeja_hilo');
      if (!el) return;
      const h = B.hilo;
      if (!h) { el.innerHTML = ''; return; }
      if (h.cargando) { el.innerHTML = '<p class="hint">Cargando hilo…</p>'; return; }
      const i = h.interaccion || {};
      const row = (B.items || []).find((x) => Number(x.id) === Number(i.id)) || {};
      const msgs = h.mensajes || [];
      const campMsgs = bandejaMensajes(i.mensajes_camp);
      const aper = campMsgs.find((m) => m.paso === 'apertura');
      const btns = [];
      if (aper && !i.apertura_enviada) btns.push('<button class="btn mini" data-bacc="apertura-enviar">Enviar apertura</button>');
      if (aper && i.apertura_enviada && !i.apertura_respondida) btns.push('<button class="btn sec mini" data-bacc="respondio">' + ico('check', 12) + ' Respondió</button>');
      if (i.estado !== 'enviada') btns.push('<button class="btn mini" data-bacc="enviar">' + (aper ? 'Enviar recurso' : 'Enviar DM') + '</button>');
      if (i.estado === 'pendiente' || i.estado === 'error') btns.push('<button class="btn sec mini" data-bacc="manual">Manual</button>');
      if (i.followup_estado === 'pendiente') btns.push('<button class="btn sec mini" data-bacc="followup-hecho">' + ico('check', 12) + ' F-up</button>');
      btns.push('<button class="btn sec mini" id="bandeja_conv">Conversación</button>');
      el.innerHTML =
        '<div style="padding:18px;border:1.5px solid var(--linea);border-radius:12px;background:var(--papel);">' +
          '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;">' +
            '<b>Hilo #' + i.id + ' · ' + esc(i.ig_username || 'sin usuario') + '</b>' +
            '<span class="hint">' + esc(i.cliente || row.cliente || '') + ' · kw ' + esc(i.keyword || '') + ' · ' + esc(i.estado || '') + '</span>' +
            '<button class="btn sec mini" id="bandeja_cerrarhilo" style="margin-left:auto;">Cerrar</button></div>' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px;">' + btns.join(' ') + '</div>' +
          '<div class="set-chat" style="margin-top:12px;">' +
            (msgs.length
              ? msgs.map((m) => '<div class="set-bubble ' + (m.direccion === 'in' ? 'in' : 'out') + '">' + esc(m.texto) + '<div class="set-bubble-tools">' + esc(String(m.created_at || '').slice(0, 16)) + ' · ' + esc(m.origen || m.direccion) + '</div></div>').join('')
              : '<p class="hint">Sin mensajes en el hilo todavía.</p>') +
          '</div>' +
          '<div style="display:flex;gap:8px;margin-top:10px;align-items:flex-start;flex-wrap:wrap;">' +
            '<select id="bandeja_dir" style="width:150px;"><option value="in">Respuesta del lead</option><option value="out">Lo que enviamos</option></select>' +
            '<textarea id="bandeja_texto" style="flex:1;min-width:220px;min-height:44px;" placeholder="Pega aquí la respuesta del lead (o lo que enviaste)"></textarea>' +
            '<button class="btn" id="bandeja_guardar">Guardar</button></div>' +
          '<div class="hint" style="margin-top:8px;">Guardar una respuesta «in» abre la ventana de 24 h y reencola la entrega si la apertura ya salió y la fila seguía en «pendiente».</div>' +
        '</div>';
      $('#bandeja_cerrarhilo').onclick = () => { B.hilo = null; pintaBandeja(); };
      document.querySelectorAll('[data-bacc]').forEach((b) => {
        b.onclick = async () => {
          b.disabled = true;
          try {
            await api('/api/admin/campanas/interaccion/' + i.id, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ accion: b.dataset.bacc }) });
            fb('#bandeja_fb', 'Acción «' + b.dataset.bacc + '» guardada', true);
            await cargarBandeja(true, true);
            await abrirHilo(i.id);
          } catch (e) { b.disabled = false; fb('#bandeja_fb', e.message, false); }
        };
      });
      $('#bandeja_guardar').onclick = async () => {
        const btn = $('#bandeja_guardar');
        const texto = ($('#bandeja_texto').value || '').trim();
        if (!texto) return fb('#bandeja_fb', 'Escribe o pega el mensaje', false);
        btn.disabled = true;
        try {
          await api('/api/admin/bandeja/' + i.id + '/mensajes', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ direccion: $('#bandeja_dir').value, texto }) });
          fb('#bandeja_fb', 'Mensaje guardado en el hilo', true);
          await cargarBandeja(true, true);
          await abrirHilo(i.id);
        } catch (e) { btn.disabled = false; fb('#bandeja_fb', e.message, false); }
      };
      $('#bandeja_conv').onclick = async () => {
        const btn = $('#bandeja_conv');
        btn.disabled = true;
        try {
          const d = await api('/api/admin/setting');
          const flujos = d.flujos || [];
          const f = flujos.find((x) => Number(x.campana_id) === Number(i.campana_id)) || flujos.find((x) => Number(x.client_id) === Number(i.client_id)) || flujos[0];
          if (!f) { btn.disabled = false; return fb('#bandeja_fb', 'Crea antes un flujo en «Agente de setting»', false); }
          const r = await api('/api/admin/setting/conversaciones', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ flujo_id: f.id, ig_username: i.ig_username, interaccion_id: i.id }) });
          const cv = r.conversacion || {};
          fb('#bandeja_fb', 'Conversación de setting #' + cv.id + ' lista (flujo ' + f.id + ')' + (Number(cv.interaccion_id) === Number(i.id) ? ' · interacción ' + i.id : ' · interacción ' + (cv.interaccion_id || '—')) + '. Ábrela en «Agente de setting».', true);
          btn.disabled = false;
        } catch (e) { btn.disabled = false; fb('#bandeja_fb', e.message, false); }
      };
    }

    // ================= AGENTE DE SETTING (2026-11-18, árbol de Ana) =================
    // Copiloto: el LLM elige rama y redacta; nada sale a Meta. Simulador (borrador) y
    // conversaciones reales comparten el mismo motor del worker (/api/admin/setting/*).
    function setChatHTML(hist, vacio, conCopiar, chatId) {
      if (!hist || !hist.length) return '<div class="set-empty">' + esc(vacio || 'Sin mensajes todavía.') + '</div>';
      return '<div class="set-chat"' + (chatId ? ' id="' + chatId + '"' : '') + '>' +
        hist.map((m) => {
          const ent = m.direccion === 'in';
          const txt = esc(m.texto);
          return '<div class="set-bubble ' + (ent ? 'in' : 'out') + '">' + txt +
            (!ent && conCopiar ? '<div class="set-bubble-tools"><button data-copy="' + (m.id || 0) + '">Copiar</button>' +
              (m.enviado ? ' · enviado' : ' · <button data-sent="' + (m.id || 0) + '">Marcar enviado</button>') +
              (m.fallback ? ' · fallback' : '') + '</div>' : '') +
            '</div>';
        }).join('') + '</div>';
    }
    async function abrirSetting() {
      S.view = 'setting'; S.cid = null; S.D = null; S.lid = null; S.lead = null;
      S.set = { on: false, calendario: '', precios: '', avisos: [], flujos: [], campanas: [], flujo: null, convs: [], conv: null, mensajes: [], sim: { nodo: 'saludo', hist: [], datos: {} }, arbolEdit: { nodos: [] }, selNodo: '', pan: { x: 20, y: 10, z: 0.85 }, panFlujo: null };
      const d = await api('/api/admin/setting');
      S.set.on = !!d.on; S.set.calendario = d.calendario || ''; S.set.precios = d.precios || ''; S.set.flujos = d.flujos || []; S.set.inbox = d.inbox || [];
      try { S.set.campanas = (await api('/api/admin/campanas')).campanas || []; } catch (e) { S.set.campanas = []; }
      renderSetting();
    }
    function renderSetting() {
      const st = S.set || { on: false, flujos: [], flujo: null, convs: [], mensajes: [], sim: { nodo: 'saludo', hist: [] }, arbolEdit: { nodos: [] }, selNodo: '' };
      const f = st.flujo;
      const clientes = (S.clients && S.clients.length) ? S.clients : [];
      let html = '<div class="set-page">' +
        '<div class="set-head"><div><h1>Agente de setting</h1>' +
        '<p class="set-sub">El agente sigue el árbol de Ana. En copiloto prepara borradores. En automático envía si la campaña y los interruptores de envío lo permiten.</p></div>' +
        '<div class="set-head-actions"><button class="set-switch" id="set_on" aria-pressed="' + (st.on ? 'true' : 'false') + '">' +
          '<span class="track"><span class="knob"></span></span><span>' + (st.on ? 'Encendido' : 'Apagado') + '</span></button>' +
        '<span class="hint">' + (st.on ? 'genera en conversaciones reales' : 'solo simulador') + '</span></div></div>' +
        '<section class="set-compact"><h2>Enlace del calendario</h2><p class="hint">Se inyecta en el nodo de reserva cuando el agente manda el hueco.</p>' +
        '<div class="row c4"><div style="grid-column:span 3;"><input id="set_cal" value="' + esc(st.calendario || '') + '" placeholder="https://cal.com/... o tu enlace de Google Appointment"></div>' +
          '<div><button class="btn sec" id="set_cal_save">Guardar enlace</button><div class="fb" id="set_cal_fb"></div></div></div></section>' +
        '<section class="set-compact"><h2>Tabla de precios (fuente única)</h2><p class="hint">La única tabla que el guardarraíl admite en las respuestas (D2, catálogo de Stripe). Una cifra con € o «euros» fuera de aquí bloquea la respuesta y cae a la guía del nodo.</p>' +
        '<div class="row c4"><div style="grid-column:span 3;"><textarea id="set_precios" style="min-height:70px;">' + esc(st.precios || '') + '</textarea></div>' +
          '<div><button class="btn sec" id="set_precios_save">Guardar tabla</button><div class="fb" id="set_precios_fb"></div></div></div></section>';

      if (st.inbox && st.inbox.length) {
        html += '<section><h2>Actividad recibida de Meta</h2><table><tr><th>Flujo</th><th>Interacción</th><th>Estado</th><th>Detalle</th></tr>' +
          st.inbox.map((q) => '<tr><td>' + esc(q.flujo || '—') + '</td><td>#' + esc(q.interaccion_id) + '</td><td>' + esc(q.estado) + '</td><td>' + esc(q.error || '') + '</td></tr>').join('') + '</table></section>';
      }
      // --- flujos ---
      html += '<section><h2>Flujos</h2><p class="hint">Un flujo por keyword y recurso. Al abrirlo se edita el árbol y se simula.</p>' +
        (st.flujos.length
          ? '<table><tr><th>Flujo</th><th>Cliente</th><th>Keyword y recurso</th><th>Estado</th><th>Modo</th><th>Conversaciones</th><th></th></tr>' +
            st.flujos.map((x) => '<tr><td><b>' + esc(x.nombre) + '</b></td><td>' + esc(x.client_name) + '</td><td>' + esc(x.keyword || '—') + (x.magnet_nombre ? '<span class="hint"> · ' + esc(x.magnet_nombre) + '</span>' : '') + '</td>' +
              '<td><span class="set-tag' + (x.estado === 'activo' ? ' on' : '') + '">' + esc(x.estado) + '</span></td><td><span class="set-tag">' + esc(x.modo) + '</span></td><td class="rend">' + (x.abiertas || 0) + ' abiertas · ' + (x.conversaciones || 0) + '</td>' +
              '<td><button class="btn sec mini" data-openflujo="' + x.id + '">Abrir</button> <button class="btn sec mini" data-delflujo="' + x.id + '">Borrar</button></td></tr>').join('') + '</table>'
          : '<div class="set-empty">Sin flujos todavía. Crea el primero abajo: nace con el árbol de Ana cargado.</div>') +
        '<div class="set-new"><div class="row c4 mb">' +
            '<div><label>Cliente</label><select id="set_nc_client">' + clientes.map((c) => '<option value="' + c.id + '">' + esc(c.name) + '</option>').join('') + '</select></div>' +
            '<div><label>Campaña (hereda keyword y recurso)</label><select id="set_nc_camp"><option value="">— sin campaña —</option></select></div>' +
            '<div><label>Nombre</label><input id="set_nc_nombre" placeholder="Setting · guía captación"></div>' +
            '<div><label>Etapa de consciencia</label><select id="set_nc_etapa"><option value="">Árbol general</option><option value="UA">UA · Descubrimiento</option><option value="PA">PA · Problema</option><option value="SA">SA · Solución</option><option value="PrA">PrA · Producto</option><option value="MA">MA · Decisión</option></select></div>' +
            '<div style="align-self:end;"><button class="btn" id="set_nc_crear">Crear flujo</button></div>' +
          '</div><div class="fb" id="set_nc_fb"></div>' +
        '</div></section>';

      // --- editor + simulador ---
      if (f) {
        const arbol = st.arbolEdit || { nodos: [] };
        html += '<section><h2>Editor · ' + esc(f.nombre) + '</h2>' +
          '<div class="row c4 mb">' +
            '<div><label>Nombre</label><input id="set_f_nombre" value="' + esc(f.nombre) + '"></div>' +
            '<div><label>Estado</label><select id="set_f_estado">' + ['borrador', 'activo', 'pausado'].map((e) => '<option value="' + e + '"' + (f.estado === e ? ' selected' : '') + '>' + e + '</option>').join('') + '</select></div>' +
            '<div><label>Modo</label><select id="set_f_modo"><option value="copiloto"' + (f.modo === 'copiloto' ? ' selected' : '') + '>copiloto (manual)</option><option value="auto"' + (f.modo === 'auto' ? ' selected' : '') + '>automático</option></select></div>' +
            '<div style="align-self:end;"><span class="hint">' + (st.convs || []).length + ' conversaciones</span></div>' +
          '</div>' +
          '<div class="mb"><label>Tono (manda sobre todo)</label><textarea id="set_f_tono" style="min-height:80px;">' + esc(f.tono || '') + '</textarea></div>' +
          '<div class="mb"><label>Contexto de negocio (oferta, precios permitidos, ICP)</label><textarea id="set_f_contexto" style="min-height:90px;">' + esc(f.contexto || '') + '</textarea></div>' +
          '<h3 style="margin-top:18px;">Árbol</h3>' +
          '<p class="hint" style="margin-top:-4px;">Cada caja lleva su intención, su objetivo y las ramas que salen de ella. Clic (o Intro) en una caja para editarla abajo.</p>' +
          '<div id="set_tree_wrap" class="arb-lienzo">' +
            '<div id="set_tree_canvas" class="arb-capa">' + setTreeHTML(st.arbolEdit, st.selNodo) + '</div>' +
            '<div class="arb-ctrl">' +
              '<button class="btn sec mini" id="set_zoom_out">−</button>' +
              '<button class="btn sec mini" id="set_zoom_fit">Ajustar</button>' +
              '<button class="btn sec mini" id="set_zoom_in">+</button>' +
              '<span class="hint" id="set_zoom_lbl" style="padding:0 6px;">85%</span></div>' +
          '</div>' +
          '<p class="hint" style="margin-top:6px;">Arrastra para mover · rueda para desplazar · ⌘/Ctrl + rueda (o los botones) para zoom</p>' +
          '<div class="row c4" style="margin-top:10px;"><div><label>Nodo nuevo (id)</label><input id="set_nn_id" placeholder="p. ej. objecion_precio"></div>' +
            '<div style="align-self:end;"><button class="btn sec" id="set_nn_add">+ Añadir nodo</button></div>' +
            '<div style="grid-column:span 2;align-self:end;text-align:right;"><button class="btn" id="set_save">Guardar flujo y árbol</button></div></div>' +
          '<div class="fb" id="set_fb" style="margin-top:8px;"></div>' +
          ((st.avisos && st.avisos.length) ? '<p class="hint" style="margin-top:6px;color:#8a5a00;">⚠ ' + esc(st.avisos.join(' ')) + '</p>' : '') +
          '<div id="set_node_editor" class="set-nodo-edit">' + setNodeEditorHTML(st.arbolEdit, st.selNodo) + '</div>' +
          '</section>' +

          '<section><h2>Simulador</h2><p class="hint">Escribe como el lead. El agente responde con el flujo guardado, sin tocar Meta ni conversaciones reales. Itera el tono aquí antes de encenderlo.</p>' +
          '<div class="row c2" style="align-items:start;gap:18px;">' +
            '<div>' + setChatHTML(st.sim.hist, 'Empieza tú como lead: «hola, quiero la guía».', false, 'set_sim_chat') +
              '<div style="display:flex;gap:8px;margin-top:10px;"><input id="set_sim_in" placeholder="Escribe como el lead…" style="flex:1;"><button class="btn" id="set_sim_send">Enviar</button></div>' +
              '<div style="margin-top:8px;"><button class="btn sec mini" id="set_sim_reset">Reiniciar</button> <span class="hint" id="set_sim_meta">nodo: ' + esc(st.sim.nodo) + '</span></div>' +
              '<div class="fb" id="set_sim_fb"></div></div>' +
            '<div class="set-datos"><b>Datos recogidos</b><pre id="set_sim_datos">' + esc(JSON.stringify(st.sim.datos || {}, null, 1)) + '</pre></div>' +
          '</div></section>';
      }

      // --- conversaciones reales ---
      if (f) {
        html += '<section><h2>Conversaciones (copiloto)</h2>' +
          '<div class="row c4 mb"><div><label>Usuario de IG</label><input id="set_cv_user" placeholder="@usuario"></div>' +
            '<div style="align-self:end;"><button class="btn sec" id="set_cv_new">Abrir conversación</button></div></div>' +
          '<div class="fb" id="set_cv_fb"></div>' +
          (st.convs.length
            ? '<table><tr><th>#</th><th>Usuario</th><th>Nodo</th><th>Estado</th><th>Último</th><th></th></tr>' +
              st.convs.map((c) => '<tr><td>' + c.id + '</td><td>' + esc(c.ig_username || '—') + '</td><td class="rend">' + esc(c.nodo_id || '') + '</td><td class="rend">' + esc(c.estado) + '</td><td>' + esc(String(c.ultimo || '').slice(0, 70)) + '</td>' +
                '<td><button class="btn sec mini" data-opencv="' + c.id + '">Abrir</button></td></tr>').join('') + '</table>'
            : '<p class="hint">Aún no hay conversaciones de este flujo.</p>') +
          (st.conv ? '<div style="margin-top:16px;"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;"><b>Conversación #' + st.conv.id + ' · ' + esc(st.conv.ig_username || 'sin usuario') + '</b>' +
            '<span class="hint">nodo: ' + esc(st.conv.nodo_id || '') + ' · ' + esc(st.conv.estado) + '</span>' +
            ((st.conv.estado === 'derivada' || st.conv.estado === 'cerrada') ? '<button class="btn sec mini" id="set_cv_reabrir">Reabrir</button>' : '') + '</div>' +
            '<div style="margin-top:10px;">' + setChatHTML(st.mensajes, 'Sin mensajes.', true, 'set_cv_chat') + '</div>' +
            '<div style="display:flex;gap:8px;margin-top:10px;"><input id="set_cv_in" placeholder="Pega la respuesta del lead…" style="flex:1;"><button class="btn" id="set_cv_send">Redactar respuesta</button></div>' +
            '<div style="margin-top:8px;"><button class="btn sec mini" id="set_cv_close">Cerrar conversación</button></div>' +
            '<div class="fb" id="set_cv_fb2"></div></div>' : '') +
          '</section>';
      }

      // el panel se re-renderiza en cada mensaje: conservar el scroll de la página y dejar
      // los chats pegados al último mensaje (antes saltaban al principio)
      html += '</div>';
      const scrollY = window.scrollY || 0;
      $('#view').innerHTML = html;
      ['set_sim_chat', 'set_cv_chat'].forEach((idChat) => {
        const el = document.getElementById(idChat);
        if (el) el.scrollTop = el.scrollHeight;
      });
      window.scrollTo(0, scrollY);
      setApplyPan();
      // --- wiring ---
      $('#set_on').onclick = async () => {
        try { const r = await api('/api/admin/setting/on', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ on: !S.set.on }) }); S.set.on = !!r.on; renderSetting(); }
        catch (e) { alert(e.message); }
      };
      const calSave = $('#set_cal_save');
      if (calSave) calSave.onclick = async () => {
        calSave.disabled = true;
        try { const r = await api('/api/admin/setting/on', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ calendario: $('#set_cal').value }) }); S.set.calendario = r.calendario || ''; fb('#set_cal_fb', 'Guardado', true); }
        catch (e) { fb('#set_cal_fb', e.message, false); }
        calSave.disabled = false;
      };
      const preciosSave = $('#set_precios_save');
      if (preciosSave) preciosSave.onclick = async () => {
        preciosSave.disabled = true;
        try { const r = await api('/api/admin/setting/on', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ precios: $('#set_precios').value }) }); S.set.precios = r.precios || ''; fb('#set_precios_fb', 'Guardado', true); }
        catch (e) { fb('#set_precios_fb', e.message, false); }
        preciosSave.disabled = false;
      };
      const campSel = $('#set_nc_camp');
      if (campSel) campSel.innerHTML = '<option value="">— sin campaña —</option>' + (st.campanas || []).map((cp) => '<option value="' + cp.id + '">' + esc(cp.client_name + ' · ' + cp.keyword) + '</option>').join('');
      const crear = $('#set_nc_crear');
      if (crear) crear.onclick = async () => {
        crear.disabled = true;
        try {
          const r = await api('/api/admin/setting/flujos', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ client_id: Number($('#set_nc_client').value), campana_id: Number($('#set_nc_camp').value) || null, nombre: $('#set_nc_nombre').value, etapa: $('#set_nc_etapa').value }) });
          await abrirSetting(); await abrirFlujo(r.id, r.avisos);
        } catch (e) { crear.disabled = false; fb('#set_nc_fb', e.message, false); }
      };
      document.querySelectorAll('[data-openflujo]').forEach((b) => b.onclick = () => abrirFlujo(Number(b.dataset.openflujo)));
      document.querySelectorAll('[data-delflujo]').forEach((b) => b.onclick = async () => {
        if (!confirm('¿Borrar este flujo y sus conversaciones?')) return;
        try {
          await api('/api/admin/setting/flujo/' + b.dataset.delflujo, { method: 'DELETE' });
          if (S.set.flujo && Number(S.set.flujo.id) === Number(b.dataset.delflujo)) S.set.flujo = null;
          await abrirSetting();
        } catch (e) { alert(e.message); }
      });
      // --- árbol visual: clic en una caja → editor del nodo ---
      const setIds = function () { return ((S.set.arbolEdit && S.set.arbolEdit.nodos) || []).map(function (x) { return x.id; }); };
      document.querySelectorAll('[data-node]').forEach((b) => {
        const abrirNodo = () => {
          setHarvest();
          S.set.selNodo = b.dataset.node;
          renderSetting();
          const ed = document.getElementById('set_node_editor');
          if (ed && ed.scrollIntoView) ed.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        };
        b.onclick = abrirNodo;
        b.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abrirNodo(); } };
      });
      document.querySelectorAll('[data-delrama]').forEach((b) => b.onclick = () => {
        const row = b.closest('[data-rama]');
        if (row) row.parentNode.removeChild(row);
      });
      // lienzo: arrastrar para mover, rueda para desplazar, ctrl/⌘+rueda para zoom
      const tw = document.getElementById('set_tree_wrap');
      if (tw) {
        let drag = false, sx = 0, sy = 0, ox = 0, oy = 0;
        tw.addEventListener('pointerdown', (e) => {
          if (e.target.closest('[data-node]') || e.target.closest('button')) return;
          drag = true; sx = e.clientX; sy = e.clientY; ox = S.set.pan.x; oy = S.set.pan.y;
          try { tw.setPointerCapture(e.pointerId); } catch (_) {}
          tw.style.cursor = 'grabbing';
        });
        tw.addEventListener('pointermove', (e) => {
          if (!drag) return;
          S.set.pan.x = ox + (e.clientX - sx);
          S.set.pan.y = oy + (e.clientY - sy);
          setApplyPan();
        });
        const fin = (e) => {
          if (!drag) return;
          drag = false;
          tw.style.cursor = 'grab';
          try { tw.releasePointerCapture(e.pointerId); } catch (_) {}
        };
        tw.addEventListener('pointerup', fin);
        tw.addEventListener('pointercancel', fin);
        tw.addEventListener('wheel', (e) => {
          e.preventDefault();
          if (e.ctrlKey || e.metaKey) { setZoomTo(S.set.pan.z * (e.deltaY < 0 ? 1.1 : 0.9), e.clientX, e.clientY); return; }
          S.set.pan.x -= e.deltaX;
          S.set.pan.y -= e.deltaY;
          setApplyPan();
        }, { passive: false });
      }
      const zin = $('#set_zoom_in');
      if (zin) zin.onclick = () => setZoomTo(S.set.pan.z * 1.15);
      const zout = $('#set_zoom_out');
      if (zout) zout.onclick = () => setZoomTo(S.set.pan.z / 1.15);
      const zfit = $('#set_zoom_fit');
      if (zfit) zfit.onclick = () => setFitTree();
      const addRama = $('#set_add_rama');      if (addRama) addRama.onclick = () => {
        const box = $('#set_ramas_box');
        if (box) box.insertAdjacentHTML('beforeend', setRamaHTML(S.set.selNodo, { cuando: '', siguiente: '' }, setIds()));
      };
      const delNodo = $('#set_del_node');
      if (delNodo) delNodo.onclick = () => {
        const id = S.set.selNodo;
        if (!confirm('¿Quitar el nodo ' + id + '? Las ramas que apuntaban a él se eliminan.')) return;
        S.set.arbolEdit.nodos = S.set.arbolEdit.nodos.filter(function (x) { return x.id !== id; });
        S.set.arbolEdit.nodos.forEach(function (x) {
          x.ramas = (x.ramas || []).filter(function (r) { return r.siguiente !== id; });
        });
        S.set.selNodo = S.set.arbolEdit.nodos[0] ? S.set.arbolEdit.nodos[0].id : '';
        renderSetting();
      };
      const addNodo = $('#set_nn_add');
      if (addNodo) addNodo.onclick = () => {
        setHarvest();
        const id = ($('#set_nn_id').value || '').trim().toLowerCase();
        if (!/^[a-z0-9_]{2,40}$/.test(id)) { fb('#set_fb', 'id no válido: minúsculas, números y _ (2-40)', false); return; }
        if (setIds().indexOf(id) !== -1) { fb('#set_fb', 'ya existe un nodo con ese id', false); return; }
        S.set.arbolEdit.nodos.push({ id: id, objetivo: '', guia: '', tipo: 'pregunta', ramas: [] });
        S.set.selNodo = id;
        renderSetting();
      };
      const guardar = $('#set_save');
      if (guardar) guardar.onclick = async () => {
        setHarvest();
        guardar.disabled = true;
        try {
          const r = await api('/api/admin/setting/flujo/' + S.set.flujo.id, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({
            nombre: $('#set_f_nombre').value, estado: $('#set_f_estado').value, modo: $('#set_f_modo').value,
            tono: $('#set_f_tono').value, contexto: $('#set_f_contexto').value, arbol: { nodos: S.set.arbolEdit.nodos },
          }) });
          fb('#set_fb', 'Guardado', true); await abrirFlujo(S.set.flujo.id, r.avisos);
        } catch (e) { guardar.disabled = false; fb('#set_fb', e.message, false); }
      };
      const simSend = $('#set_sim_send');
      if (simSend) simSend.onclick = async () => {
        const inp = $('#set_sim_in'); const texto = (inp.value || '').trim(); if (!texto) return;
        setHarvest(); setHarvestCampos(); // el repintado no descarta lo editado (admin-ui-09)
        inp.value = ''; simSend.disabled = true;
        const sim = S.set.sim;
        sim.hist.push({ direccion: 'in', texto });
        renderSetting();
        fb('#set_sim_fb', 'Pensando…', true);
        try {
          const r = await api('/api/admin/setting/flujo/' + S.set.flujo.id + '/simular', { method: 'POST', headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ nodo: sim.nodo, historial: sim.hist.slice(0, -1), entrada: texto, datos: sim.datos }) });
          sim.hist.push({ direccion: 'out', texto: r.reply });
          sim.nodo = r.nodo; sim.datos = r.datos || {};
          setHarvest(); setHarvestCampos();
          renderSetting();
          const meta = document.querySelector('#set_sim_meta');
          if (meta) meta.textContent = 'nodo: ' + sim.nodo + ' · confianza ' + Math.round((r.confianza || 0) * 100) + '%' + (r.fallback ? ' · fallback' : '');
          const nextIn = document.getElementById('set_sim_in');
          if (nextIn) nextIn.focus();
        } catch (e) { setHarvest(); setHarvestCampos(); renderSetting(); fb('#set_sim_fb', e.message, false); }
      };
      const simReset = $('#set_sim_reset');
      if (simReset) simReset.onclick = () => { S.set.sim = { nodo: 'saludo', hist: [], datos: {} }; renderSetting(); };
      const cvNew = $('#set_cv_new');
      if (cvNew) cvNew.onclick = async () => {
        const u = ($('#set_cv_user').value || '').trim(); if (!u) return;
        try {
          const r = await api('/api/admin/setting/conversaciones', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ flujo_id: S.set.flujo.id, ig_username: u }) });
          await abrirConversacion(r.conversacion.id);
        } catch (e) { fb('#set_cv_fb', e.message, false); }
      };
      document.querySelectorAll('[data-opencv]').forEach((b) => b.onclick = () => abrirConversacion(Number(b.dataset.opencv)));
      const cvSend = $('#set_cv_send');
      if (cvSend) cvSend.onclick = async () => {
        const inp = $('#set_cv_in'); const texto = (inp.value || '').trim(); if (!texto) return;
        cvSend.disabled = true;
        try {
          const r = await api('/api/admin/setting/conversacion/' + S.set.conv.id + '/entrada', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ texto }) });
          inp.value = ''; await abrirConversacion(S.set.conv.id);
          fb('#set_cv_fb2', r.fallback ? 'Respuesta de respaldo (baja confianza): revísala antes de enviar' : 'Respuesta lista — cópiala y mándala por IG', true);
          const nextCv = document.getElementById('set_cv_in');
          if (nextCv) nextCv.focus();
        } catch (e) { cvSend.disabled = false; fb('#set_cv_fb2', e.message, false); }
      };
      const cvClose = $('#set_cv_close');
      if (cvClose) cvClose.onclick = async () => {
        try { await api('/api/admin/setting/conversacion/' + S.set.conv.id + '/cerrar', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' }); await abrirConversacion(S.set.conv.id); }
        catch (e) { fb('#set_cv_fb2', e.message, false); }
      };
      const cvReabrir = $('#set_cv_reabrir');
      if (cvReabrir) cvReabrir.onclick = async () => {
        cvReabrir.disabled = true;
        try { await api('/api/admin/setting/conversacion/' + S.set.conv.id + '/reabrir', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' }); await abrirConversacion(S.set.conv.id); }
        catch (e) { cvReabrir.disabled = false; fb('#set_cv_fb2', e.message, false); }
      };
      document.querySelectorAll('[data-copy]').forEach((b) => b.onclick = () => {
        const id = Number(b.dataset.copy);
        const m = (S.set.mensajes || []).find((x) => Number(x.id) === id);
        if (m) copiarPortapapeles(m.texto, '#set_cv_fb2');
      });
      document.querySelectorAll('[data-sent]').forEach((b) => b.onclick = async () => {
        try { await api('/api/admin/setting/mensaje/' + b.dataset.sent + '/enviado', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' }); await abrirConversacion(S.set.conv.id); }
        catch (e) { fb('#set_cv_fb2', e.message, false); }
      });
    }
    function setRamaHTML(nid, r, ids) {
      const lista = (ids || []).slice();
      if (r && r.siguiente && lista.indexOf(r.siguiente) === -1) lista.push(r.siguiente);
      const opts = ['<option value="">— nodo destino —</option>'].concat(lista.map((i) => '<option value="' + esc(i) + '"' + ((r && r.siguiente) === i ? ' selected' : '') + '>' + esc(i) + '</option>')).join('');
      return '<div data-rama="1" style="display:flex;gap:6px;align-items:center;margin-bottom:6px;">' +
        '<input data-rcuando placeholder="cuando (p. ej. sí)" value="' + esc((r && r.cuando) || '') + '" style="flex:1;min-width:100px;">' +
        '<span class="hint">→</span>' +
        '<select data-rsiguiente style="flex:1;min-width:120px;">' + opts + '</select>' +
        '<button class="btn sec mini" data-delrama="1" title="Quitar rama">×</button>' +
        '</div>';
    }
    // --- árbol visual (nodos + flechas, layout automático por niveles) ---
    function setIntencionDe(n) {
      const propia = String((n && n.intencion) || '').trim();
      if (propia) return propia;
      const obj = String((n && n.objetivo) || '').trim();
      return obj ? obj.slice(0, 26) : ((n && n.id) || '');
    }
    // El grafo no es un árbol puro: varios nodos convergen (objetivo, calendario, cierre_suave).
    // Por eso el nivel de cada nodo es su camino más largo desde la raíz y cada nodo se dibuja UNA vez.
    function setTreeLayout(nodos) {
      const lista = nodos || [];
      const byId = {};
      lista.forEach((n) => { byId[n.id] = n; });
      // altura por nodo: cabecera + intención + objetivo (2 líneas) + una línea por rama
      const alto = {};
      lista.forEach((n) => {
        const k = (n.ramas || []).filter((r) => r && r.siguiente).length;
        alto[n.id] = k ? 80 + 13 * k : 64;
      });
      // nivel topológico (camino más largo: ninguna flecha sube); los finales salen antes
      const depth = {};
      lista.forEach((n) => { depth[n.id] = 0; });
      const padres = {};
      lista.forEach((n) => { (n.ramas || []).forEach((r) => { if (!padres[r.siguiente]) padres[r.siguiente] = []; padres[r.siguiente].push(n.id); }); });
      for (let it = 0; it < lista.length + 2; it++) {
        let cambio = false;
        lista.forEach((n) => {
          (n.ramas || []).forEach((r) => {
            if (!byId[r.siguiente]) return;
            const d = depth[n.id] + 1;
            if (d < lista.length && depth[r.siguiente] < d) { depth[r.siguiente] = d; cambio = true; }
          });
        });
        if (!cambio) break;
      }
      lista.forEach((n) => {
        if ((n.tipo || 'pregunta') !== 'fin') return;
        const ps = padres[n.id] || [];
        if (ps.length) depth[n.id] = Math.min.apply(null, ps.map((p) => depth[p] || 0)) + 1;
      });
      const niveles = {};
      lista.forEach((n) => { const d = depth[n.id] || 0; if (!niveles[d]) niveles[d] = []; niveles[d].push(n); });
      // hijos debajo de su padre: orden por centro de gravedad de los padres (barycenter)
      const filas = Object.keys(niveles).map(Number).sort((a, b) => a - b).map((d) => niveles[d].slice());
      const media = (ids, idx) => {
        const vals = (ids || []).map((id) => idx[id]).filter((v) => v !== undefined);
        return vals.length ? vals.reduce((s, v) => s + v, 0) / vals.length : 9999;
      };
      for (let it = 0; it < 6; it++) {
        for (let i = 1; i < filas.length; i++) {
          const prev = {}, orig = {};
          filas[i - 1].forEach((n, ix) => { prev[n.id] = ix; });
          filas[i].forEach((n, ix) => { orig[n.id] = ix; });
          filas[i].sort((a, b) => (media(padres[a.id], prev) - media(padres[b.id], prev)) || (orig[a.id] - orig[b.id]));
        }
      }
      const NW = 200, GX = 44, GY = 56;
      let maxCols = 1;
      filas.forEach((f) => { if (f.length > maxCols) maxCols = f.length; });
      const W = maxCols * (NW + GX) + GX;
      const pos = {};
      let y = 12;
      filas.forEach((fila) => {
        let nivelH = 64;
        fila.forEach((n) => { if (alto[n.id] > nivelH) nivelH = alto[n.id]; });
        const rowW = fila.length * (NW + GX) - GX;
        let x = Math.max(8, Math.round((W - rowW) / 2));
        fila.forEach((n) => { pos[n.id] = { x: x, y: y }; x += NW + GX; });
        y += nivelH + GY;
      });
      return { pos: pos, W: W, H: y, NW: NW, alto: alto, depth: depth };
    }
    function setTreeHTML(arbol, selId) {
      const nodos = (arbol && arbol.nodos) || [];
      if (!nodos.length) return '<p class="hint" style="padding:16px;">Sin nodos todavía.</p>';
      const L = setTreeLayout(nodos);
      const byId = {};
      nodos.forEach((n) => { byId[n.id] = n; });
      const raiz = byId.saludo ? 'saludo' : (nodos[0] ? nodos[0].id : '');
      const entrantes = {};
      nodos.forEach((n) => { (n.ramas || []).forEach((r) => { entrantes[r.siguiente] = 1; }); });
      let paths = '';
      nodos.forEach((n) => {
        const a = L.pos[n.id];
        if (!a) return;
        (n.ramas || []).forEach((r) => {
          const b = L.pos[r.siguiente];
          if (!b) return;
          const x1 = a.x + L.NW / 2, y1 = a.y + (L.alto[n.id] || 64);
          const x2 = b.x + L.NW / 2, y2 = b.y;
          const dy = Math.max(16, Math.round((y2 - y1) / 2));
          // atajos (más de un nivel): trazo más tenue; el detalle queda en el tooltip
          const salto = (L.depth[r.siguiente] || 0) - (L.depth[n.id] || 0) > 1;
          paths += '<path d="M' + x1 + ' ' + y1 + ' C' + x1 + ' ' + (y1 + dy) + ',' + x2 + ' ' + (y2 - dy) + ',' + x2 + ' ' + y2 + '" fill="none" style="stroke:var(--arb-arista)' + (salto ? ';stroke-opacity:.45' : '') + '" stroke-width="1.2" marker-end="url(#arbArrow)"><title>' + esc(r.cuando + ' → ' + (byId[r.siguiente] ? setIntencionDe(byId[r.siguiente]) : r.siguiente)) + '</title></path>';
        });
      });
      const cajas = nodos.map((n) => {
        const p = L.pos[n.id] || { x: 8, y: 8 };
        const tipo = n.tipo || 'pregunta';
        const huerfano = !entrantes[n.id] && n.id !== raiz;
        const ramas = (n.ramas || []).filter((r) => r && r.siguiente);
        const meta = tipo === 'fin' ? 'final' : '';
        return '<div role="button" tabindex="0" class="arb-nodo' + (n.id === selId ? ' sel' : '') + (tipo === 'fin' ? ' esfin' : '') + (n.id === 'derivar' ? ' esderivar' : '') + (huerfano ? ' huerfano' : '') + '" data-node="' + esc(n.id) + '" style="left:' + p.x + 'px;top:' + p.y + 'px;width:' + L.NW + 'px;height:' + (L.alto[n.id] || 64) + 'px;" title="' + esc(n.objetivo || '') + '">' +
          '<div class="arb-cab"><span class="arb-id">' + esc(n.id) + '</span><span class="arb-meta">' + esc(meta) + '</span></div>' +
          '<div class="arb-int">' + esc(setIntencionDe(n)) + '</div>' +
          '<div class="arb-obj">' + esc(n.objetivo || '') + '</div>' +
          (ramas.length ? '<div class="arb-ramas">' + ramas.map((r) => '<div class="arb-rama"><b>' + esc(r.cuando) + '</b><i>→</i>' + esc(byId[r.siguiente] ? setIntencionDe(byId[r.siguiente]) : r.siguiente) + '</div>').join('') + '</div>' : '') +
          '</div>';
      }).join('');
      return '<div style="position:relative;width:' + L.W + 'px;height:' + L.H + 'px;">' +
        '<svg width="' + L.W + '" height="' + L.H + '" style="position:absolute;left:0;top:0;pointer-events:none;"><defs><marker id="arbArrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" style="fill:var(--arb-arista)"/></marker></defs>' + paths + '</svg>' + cajas + '</div>';
    }
    function setNodeEditorHTML(arbol, selId) {
      const nodos = (arbol && arbol.nodos) || [];
      const n = nodos.find((x) => x.id === selId);
      if (!n) return '<p class="hint">Selecciona un nodo en el árbol para editarlo.</p>';
      const ids = nodos.map((x) => x.id);
      return '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;"><b class="mono">' + esc(n.id) + '</b><button class="btn sec mini" id="set_del_node">Quitar nodo</button></div>' +
        '<div class="row c2 mb"><div><label>Intención (2-4 palabras · es lo que sale en la flecha)</label><input data-campo="intencion" value="' + esc(setIntencionDe(n)) + '" placeholder="descubrir dolor"></div>' +
        '<div><label>Tipo</label><select data-campo="tipo">' + ['pregunta', 'fin', 'accion'].map((t) => '<option value="' + t + '"' + ((n.tipo || 'pregunta') === t ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></div></div>' +
        '<div class="mb"><label>Objetivo (qué buscas en este paso, en una frase)</label><input data-campo="objetivo" value="' + esc(n.objetivo || '') + '"></div>' +
        '<div class="mb"><label>Guía (el texto de Ana; el agente lo adapta al tono)</label><textarea data-campo="guia" style="min-height:70px;">' + esc(n.guia || '') + '</textarea></div>' +
        '<div class="mb"><label>Ramas (cuando → nodo destino)</label><div id="set_ramas_box">' + ((n.ramas || []).map((r) => setRamaHTML(n.id, r, ids)).join('')) + '</div>' +
        '<button class="btn sec mini" id="set_add_rama">+ rama</button></div>';
    }
    function setHarvest() {
      if (!S.set || !S.set.arbolEdit || !S.set.selNodo) return;
      const ed = document.getElementById('set_node_editor');
      if (!ed) return;
      const n = S.set.arbolEdit.nodos.find((x) => x.id === S.set.selNodo);
      if (!n) return;
      const ob = ed.querySelector('[data-campo="objetivo"]');
      const gu = ed.querySelector('[data-campo="guia"]');
      const ti = ed.querySelector('[data-campo="tipo"]');
      const it = ed.querySelector('[data-campo="intencion"]');
      if (it) n.intencion = it.value.trim().slice(0, 60);
      if (ob) n.objetivo = ob.value.trim().slice(0, 300);
      if (gu) n.guia = gu.value.trim().slice(0, 1200);
      if (ti) n.tipo = ti.value;
      n.ramas = Array.from(ed.querySelectorAll('[data-rama]')).map((row) => ({
        cuando: ((row.querySelector('[data-rcuando]') || {}).value || '').trim(),
        siguiente: ((row.querySelector('[data-rsiguiente]') || {}).value || '').trim(),
      })).filter((r) => r.cuando && r.siguiente);
    }
    // tono y contexto no viven en arbolEdit: se recogen a S.set.flujo antes de repintar para que
    // el simulador no descarte lo escrito (admin-ui-09; setHarvest solo cubre el editor de nodo).
    function setHarvestCampos() {
      if (!S.set || !S.set.flujo) return;
      const tn = document.getElementById('set_f_tono');
      const cx = document.getElementById('set_f_contexto');
      if (tn) S.set.flujo.tono = tn.value;
      if (cx) S.set.flujo.contexto = cx.value;
    }
    // --- lienzo tipo pizarra: pan con arrastre, rueda para desplazar, ctrl/⌘+rueda para zoom ---
    function setApplyPan() {
      const cv = document.getElementById('set_tree_canvas');
      if (!cv || !S.set || !S.set.pan) return;
      const p = S.set.pan;
      cv.style.transform = 'translate(' + p.x + 'px,' + p.y + 'px) scale(' + p.z + ')';
      const lbl = document.getElementById('set_zoom_lbl');
      if (lbl) lbl.textContent = Math.round(p.z * 100) + '%';
    }
    function setZoomTo(z, cx, cy) {
      if (!S.set || !S.set.pan) return;
      const p = S.set.pan;
      const wrap = document.getElementById('set_tree_wrap');
      const rect = wrap ? wrap.getBoundingClientRect() : { left: 0, top: 0, width: 0, height: 0 };
      const mx = (cx === undefined) ? rect.width / 2 : (cx - rect.left);
      const my = (cy === undefined) ? rect.height / 2 : (cy - rect.top);
      const z2 = Math.max(0.35, Math.min(2, z));
      p.x = mx - ((mx - p.x) / p.z) * z2;
      p.y = my - ((my - p.y) / p.z) * z2;
      p.z = z2;
      setApplyPan();
    }
    function setFitTree() {
      const cv = document.getElementById('set_tree_canvas');
      const wrap = document.getElementById('set_tree_wrap');
      if (!cv || !wrap || !S.set || !S.set.pan) return;
      const w = cv.offsetWidth || 1, h = cv.offsetHeight || 1;
      const z = Math.max(0.3, Math.min(1.2, Math.min((wrap.clientWidth - 24) / w, (wrap.clientHeight - 24) / h)));
      S.set.pan.z = z;
      S.set.pan.x = Math.round((wrap.clientWidth - w * z) / 2);
      S.set.pan.y = Math.round((wrap.clientHeight - h * z) / 2);
      setApplyPan();
    }
    async function abrirFlujo(id, avisos) {
      const [d, cv] = await Promise.all([
        api('/api/admin/setting/flujo/' + id),
        api('/api/admin/setting/flujo/' + id + '/conversaciones').catch(() => ({ conversaciones: [] })),
      ]);
      S.set.flujo = d.flujo; S.set.convs = cv.conversaciones || []; S.set.conv = null; S.set.mensajes = [];
      S.set.avisos = avisos || []; // avisos de alta/guardado de este flujo (C6.3.9); al abrir otro, se limpian
      try {
        const a = JSON.parse(d.flujo.arbol || "{}");
        S.set.arbolEdit = Array.isArray(a.nodos) ? a : { nodos: [] };
      } catch (e) { S.set.arbolEdit = { nodos: [] }; }
      const haySaludo = S.set.arbolEdit.nodos.some((n) => n.id === 'saludo');
      S.set.selNodo = haySaludo ? 'saludo' : (S.set.arbolEdit.nodos[0] ? S.set.arbolEdit.nodos[0].id : '');
      S.set.sim = { nodo: 'saludo', hist: [], datos: {} };
      if (!S.set.pan || S.set.panFlujo !== id) { S.set.pan = { x: 20, y: 10, z: 0.85 }; S.set.panFlujo = id; }
      S.view = 'setting';
      renderSetting();
    }
    async function abrirConversacion(id) {
      const d = await api('/api/admin/setting/conversacion/' + id);
      S.set.conv = d.conversacion; S.set.mensajes = d.mensajes || [];
      renderSetting();
    }

    // ================= ROUTER =================
    const NAV_ACCESOS = { mesa: 'navmesa', campanas: 'navcamp', atribucion: 'navattr', forense: 'navforense', stripe: 'navstripe', setting: 'navsetting' };
    function marcarNav() {
      document.querySelectorAll('[data-side]').forEach((a) => {
        const on = (a.dataset.side === 'panel' && !S.nav) || (a.dataset.side === S.nav);
        if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
      });
      Object.keys(NAV_ACCESOS).forEach((v) => {
        const b = document.getElementById(NAV_ACCESOS[v]);
        if (!b) return;
        const on = S.nav === v;
        b.style.color = on ? 'var(--tinta)' : '';
        b.style.borderBottom = on ? '1px solid var(--tinta)' : '';
        if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
      });
    }
    function route() {
      const m = (location.hash || '').match(/#cliente\\/(\\d+)/);
      const mL = (location.hash || '').match(/#lead\\/(\\d+)/);
      if (mL || m || location.hash === '#mesa') S.nav = 'mesa';
      else if (location.hash === '#campanas') S.nav = 'campanas';
      else if (location.hash === '#atribucion') S.nav = 'atribucion';
      else if (location.hash === '#stripe') S.nav = 'stripe';
      else if (location.hash === '#forense') S.nav = 'forense';
      else if (location.hash === '#setting') S.nav = 'setting';
      else S.nav = null;
      marcarNav();
      if (mL) { if (S.lid !== Number(mL[1]) || !S.lead) abrirLead(Number(mL[1])); }
      else if (m) { if (S.cid !== Number(m[1]) || !S.D) abrirFicha(Number(m[1])); }
      else if (location.hash === '#campanas') { if (S.view !== 'campanas') abrirCampanas(); }
      else if (location.hash === '#atribucion') { if (S.view !== 'atribucion') abrirAtribucion(); }
      else if (location.hash === '#stripe') { if (S.view !== 'stripe') abrirStripe(); }
      else if (location.hash === '#forense') { if (S.view !== 'forense') abrirForense(); }
      else if (location.hash === '#setting') { if (S.view !== 'setting') abrirSetting(); }
      else if ((location.hash || '').indexOf('#mesa') === 0) {
        const partes = (location.hash || '').split('/');
        const mid = partes[1] ? Number(partes[1]) : null;
        if (S.view !== 'mesa' || (mid && (!S.mesa || Number(S.mesa.cid) !== mid))) abrirMesa(mid);
      }
      else if (S.view !== 'panel') { S.nav = null; marcarNav(); S.view = 'panel'; S.cid = null; S.D = null; S.lid = null; S.lead = null; renderPanel(); }
    }
    window.addEventListener('hashchange', route);
    $('#salir').onclick = async (e) => { e.preventDefault(); await api('/api/logout', {method:'POST'}); location.href = '/admin'; };

    cargarPanel().then(route).catch((e) => { $('#view').innerHTML = '<div class="fb bad" style="margin-top:20px;">Error cargando el panel: ' + esc(e.message) + '</div>'; });
  })();
  </script></body></html>`;
}
