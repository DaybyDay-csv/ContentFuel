// pages-client.js — App del cliente: rail + HOY · CALENDARIO · ANÁLISIS · FUNCIONALIDADES (tiers)
import { head, LOGO_SVG, STAGE_LABELS, STATUS_LABELS } from "./brand.js";

const APP_CSS = `
  body{min-height:100vh;}
  .rail{position:fixed;left:0;top:0;bottom:0;width:232px;background:var(--tinta);color:var(--crema);display:flex;flex-direction:column;padding:26px 18px 22px;z-index:5;}
  .rail .brand{display:flex;align-items:center;gap:10px;color:var(--crema);padding:0 10px;}
  .rail .brand span{font-family:'IBM Plex Mono',monospace;font-size:11.5px;font-weight:600;letter-spacing:.16em;text-transform:uppercase;}
  .rail nav{margin-top:30px;display:flex;flex-direction:column;gap:4px;}
  .rail nav button{background:none;border:none;color:var(--gris-suave);text-align:left;padding:12px 12px;font-family:'IBM Plex Mono',monospace;font-size:12px;font-weight:600;letter-spacing:.16em;border-radius:8px;cursor:pointer;transition:background .12s;}
  .rail nav button:hover{color:var(--crema);}
  .rail nav button.on{background:rgba(250,248,243,.12);color:var(--crema);}
  .rail .bottom{margin-top:auto;display:flex;flex-direction:column;gap:10px;}
  .tierchip{display:block;width:100%;background:rgba(250,248,243,.08);border:1px solid rgba(250,248,243,.18);border-radius:10px;color:var(--crema);padding:11px 12px;cursor:pointer;text-align:left;}
  .tierchip .k,.tierchip .v,.tierchip .m{display:block;}
  .tierchip .k{font-family:'IBM Plex Mono',monospace;font-size:9px;letter-spacing:.18em;color:var(--gris-suave);text-transform:uppercase;}
  .tierchip .v{font-family:'IBM Plex Mono',monospace;font-size:13px;font-weight:600;letter-spacing:.12em;margin-top:3px;}
  .tierchip .m{font-size:11.5px;color:var(--gris-suave);margin-top:5px;font-style:italic;}
  .rail a.pablo{display:block;text-align:center;background:var(--crema);color:var(--tinta);border-radius:8px;padding:11px;font-family:'IBM Plex Mono',monospace;font-size:10.5px;font-weight:600;letter-spacing:.12em;text-transform:uppercase;text-decoration:none;}
  .rail a.salir{font-family:'IBM Plex Mono',monospace;font-size:10.5px;letter-spacing:.14em;color:var(--gris-suave);text-decoration:none;text-align:center;text-transform:uppercase;}
  main.contenido{margin-left:232px;min-height:100vh;}
  .mhead{display:none;}
  .bottombar{display:none;}
  .wrap{max-width:900px;margin:0 auto;padding:44px 30px 80px;}
  .saludo{font-size:40px;font-weight:400;line-height:1.1;letter-spacing:-.01em;}
  .saludo em{font-style:italic;}
  .estrategia{margin-top:12px;font-family:'IBM Plex Mono',monospace;font-size:12px;letter-spacing:.08em;color:var(--gris);text-transform:uppercase;}
  .card{border:1.5px solid var(--tinta);border-radius:12px;background:#fff;padding:30px 34px;margin-top:28px;box-shadow:0 18px 40px rgba(20,19,26,.07);}
  .chips{display:flex;gap:10px;flex-wrap:wrap;align-items:center;}
  .chip{font-family:'IBM Plex Mono',monospace;font-size:10.5px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;padding:5px 10px;border-radius:4px;background:var(--tinta);color:var(--crema);}
  .chip.ghost{background:transparent;color:var(--gris);border:1px solid var(--linea);}
  .titulo{font-size:30px;font-weight:500;margin-top:16px;line-height:1.2;}
  .bloque{margin-top:22px;}
  .bloque .k{font-family:'IBM Plex Mono',monospace;font-size:10.5px;font-weight:600;letter-spacing:.16em;text-transform:uppercase;color:var(--gris);}
  .bloque .v{margin-top:8px;font-size:17px;line-height:1.55;}
  .bullets{margin:8px 0 0;padding-left:20px;}
  .bullets li{margin:7px 0;font-size:17px;line-height:1.5;}
  details.guion{margin-top:22px;border:1px solid var(--linea);border-radius:10px;background:var(--elevado);color:var(--crema);}
  details.guion summary{cursor:pointer;padding:14px 20px;font-family:'IBM Plex Mono',monospace;font-size:11.5px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:var(--gris-suave);list-style:none;}
  details.guion summary::marker{display:none;}
  details.guion .script{padding:6px 22px 20px;font-family:'IBM Plex Mono',monospace;font-size:13.5px;line-height:1.7;white-space:pre-wrap;}
  details.guion .copiar{margin:0 22px 20px;padding:8px 14px;font-family:'IBM Plex Mono',monospace;font-size:10.5px;letter-spacing:.12em;text-transform:uppercase;background:transparent;color:var(--crema);border:1px solid #4A4854;border-radius:6px;}
  .drop{margin-top:28px;border:1.5px dashed var(--gris-suave);border-radius:12px;padding:38px 26px;text-align:center;color:var(--gris);transition:all .15s;cursor:pointer;}
  .drop.over{border-color:var(--tinta);color:var(--tinta);background:#fff;}
  .drop .d1{font-size:19px;font-weight:500;}
  .drop .d2{font-family:'IBM Plex Mono',monospace;font-size:10.5px;letter-spacing:.14em;text-transform:uppercase;margin-top:8px;color:var(--gris);}
  .progreso{margin-top:16px;height:6px;background:var(--linea);border-radius:3px;overflow:hidden;display:none;}
  .progreso i{display:block;height:100%;width:0;background:var(--tinta);transition:width .2s;}
  .cadena{margin-top:24px;display:flex;align-items:center;gap:10px;flex-wrap:wrap;}
  .cadena .estado{font-family:'IBM Plex Mono',monospace;font-size:10.5px;font-weight:600;letter-spacing:.12em;text-transform:uppercase;padding:6px 12px;border-radius:999px;border:1px solid var(--linea);color:var(--gris);}
  .cadena .estado.on{background:var(--tinta);border-color:var(--tinta);color:var(--crema);}
  .cadena .flecha{color:var(--gris-suave);}
  .proxima{border:1px solid var(--linea);border-radius:10px;padding:18px 22px;margin-top:28px;background:#fff;}
  .proxima .k{font-family:'IBM Plex Mono',monospace;font-size:10.5px;font-weight:600;letter-spacing:.16em;text-transform:uppercase;color:var(--gris);}
  .proxima .t{margin-top:6px;font-size:19px;}
  .mesnav{display:flex;align-items:center;justify-content:space-between;margin-bottom:20px;}
  .mesnav .m{font-family:'IBM Plex Mono',monospace;font-size:13px;font-weight:600;letter-spacing:.18em;text-transform:uppercase;}
  .mesnav button{background:none;border:1px solid var(--linea);border-radius:8px;padding:10px 16px;font-family:'IBM Plex Mono',monospace;font-size:13px;}
  .cal{display:grid;grid-template-columns:repeat(7,1fr);gap:7px;}
  .cal .dow{font-family:'IBM Plex Mono',monospace;font-size:9.5px;letter-spacing:.12em;color:var(--gris);text-transform:uppercase;text-align:center;padding-bottom:2px;}
  .cal .dia{min-height:92px;border:1px solid var(--linea);border-radius:8px;padding:8px;background:#fff;font-family:'IBM Plex Mono',monospace;font-size:11px;color:var(--gris);}
  .cal .dia.out{background:transparent;border-style:dashed;color:var(--gris-suave);}
  .cal .dia.hoy{border:1.5px solid var(--rojo);}
  .cal .pieza{margin-top:6px;font-family:'Source Serif 4',serif;font-size:12.5px;line-height:1.3;color:var(--tinta);border-top:2px solid var(--linea);padding-top:5px;}
  .cal .pieza .dot{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:5px;vertical-align:1px;}
  .cal .pieza .st{display:block;font-family:'IBM Plex Mono',monospace;font-size:8.5px;letter-spacing:.1em;color:var(--gris);margin-top:3px;text-transform:uppercase;}
  .leyenda{display:flex;gap:18px;flex-wrap:wrap;margin-top:16px;font-family:'IBM Plex Mono',monospace;font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:var(--gris);}
  .leyenda .dot{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:6px;vertical-align:0;}
  .periodos{display:flex;gap:14px;flex-wrap:wrap;margin-bottom:26px;}
  .periodos button{background:none;border:1px solid var(--linea);border-radius:999px;padding:11px 18px;font-family:'IBM Plex Mono',monospace;font-size:11px;font-weight:600;letter-spacing:.12em;color:var(--gris);text-transform:uppercase;}
  .periodos button.on{background:var(--tinta);border-color:var(--tinta);color:var(--crema);}
  .podio{display:grid;grid-template-columns:1fr 1fr 1fr;gap:14px;}
  .podio .p{border:1.5px solid var(--tinta);border-radius:10px;background:#fff;padding:18px 18px 16px;}
  .podio .p.p1{background:var(--tinta);color:var(--crema);}
  .podio .pos{font-family:'IBM Plex Mono',monospace;font-size:11px;font-weight:600;letter-spacing:.16em;color:var(--gris);}
  .podio .p.p1 .pos{color:var(--gris-suave);}
  .podio .tt{font-size:17px;font-weight:500;margin-top:8px;line-height:1.3;}
  .podio .mm{margin-top:10px;font-family:'IBM Plex Mono',monospace;font-size:11px;color:var(--gris);}
  .podio .p.p1 .mm{color:var(--gris-suave);}
  .totales{margin-top:22px;display:flex;gap:26px;flex-wrap:wrap;border-top:1px solid var(--linea);padding-top:18px;}
  .totales .t .n{font-size:30px;font-weight:500;}
  .totales .t .k{font-family:'IBM Plex Mono',monospace;font-size:10px;letter-spacing:.14em;text-transform:uppercase;color:var(--gris);margin-top:2px;}
  .nota{margin-top:26px;font-size:15px;color:var(--gris);font-style:italic;}
  .vacio{border:1px dashed var(--linea);border-radius:10px;padding:34px;text-align:center;color:var(--gris);font-size:16px;}
  .toast{position:fixed;left:50%;transform:translateX(-50%);bottom:90px;background:var(--tinta);color:var(--crema);border-radius:8px;padding:12px 22px;font-family:'IBM Plex Mono',monospace;font-size:12px;letter-spacing:.08em;display:none;z-index:30;}
  /* ---- funcionalidades ---- */
  .fgrid{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:28px;}
  .fcard{border:1.5px solid var(--linea);border-radius:12px;background:#fff;padding:22px 22px 18px;display:flex;flex-direction:column;gap:10px;}
  .fcard.disponible{border-color:var(--tinta);}
  .fcard .head{display:flex;justify-content:space-between;align-items:flex-start;gap:10px;}
  .fcard .nombre{font-size:20px;font-weight:500;line-height:1.25;}
  .fcard .badge{font-family:'IBM Plex Mono',monospace;font-size:8.5px;font-weight:600;letter-spacing:.12em;text-transform:uppercase;padding:4px 8px;border-radius:4px;background:var(--tinta);color:var(--crema);white-space:nowrap;}
  .fcard .badge.lock{background:transparent;color:var(--gris);border:1px solid var(--linea);}
  .fcard .badge.pronto{background:transparent;color:var(--gris);border:1px dashed var(--gris-suave);}
  .fcard .desc{font-size:14.5px;line-height:1.5;color:var(--gris);flex:1;}
  .fcard .acc{display:flex;justify-content:flex-end;}
  .fcard button.go{padding:12px 18px;border:none;border-radius:8px;background:var(--tinta);color:var(--crema);font-family:'IBM Plex Mono',monospace;font-size:10px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;}
  .fcard button.go.lock{background:transparent;color:var(--tinta);border:1.5px solid var(--tinta);}
  .introf{font-size:17px;color:var(--gris);max-width:640px;line-height:1.55;}
  /* ---- modal tier ---- */
  .overlay{position:fixed;inset:0;background:rgba(20,19,26,.55);display:none;align-items:center;justify-content:center;z-index:20;padding:20px;}
  .overlay.on{display:flex;}
  .modal{background:var(--crema);color:var(--tinta);max-width:460px;width:100%;border-radius:14px;padding:30px;border:1.5px solid var(--tinta);box-shadow:0 30px 80px rgba(20,19,26,.3);}
  .modal .chip{display:inline-block;}
  .modal h3{font-size:26px;font-weight:500;margin-top:14px;line-height:1.2;}
  .modal p{margin-top:12px;font-size:15.5px;line-height:1.55;color:var(--gris);}
  .modal ul{margin:14px 0 0;padding-left:20px;}
  .modal ul li{margin:6px 0;font-size:14.5px;line-height:1.5;}
  .modal .cta{margin-top:22px;display:flex;gap:10px;flex-wrap:wrap;}
  .modal .cta a{background:var(--tinta);color:var(--crema);border-radius:8px;padding:12px 16px;font-family:'IBM Plex Mono',monospace;font-size:10.5px;font-weight:600;letter-spacing:.12em;text-transform:uppercase;text-decoration:none;}
  .modal .cta button{background:transparent;border:1px solid var(--linea);border-radius:8px;padding:12px 16px;font-family:'IBM Plex Mono',monospace;font-size:10.5px;font-weight:600;letter-spacing:.12em;color:var(--gris);text-transform:uppercase;cursor:pointer;}
  /* ---- responsive ---- */
  @media (max-width:899px){
    html,body{overflow-x:hidden;}
    .rail{display:none;}
    main.contenido{margin-left:0;}
    .card,.titulo,.v{overflow-wrap:anywhere;max-width:100%;}
    .mhead{display:flex;align-items:center;justify-content:space-between;padding:18px 20px 0;}
    .mhead .brand{display:flex;align-items:center;gap:8px;color:var(--tinta);}
    .mhead .brand span{font-family:'IBM Plex Mono',monospace;font-size:10.5px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;}
    .mhead a{font-family:'IBM Plex Mono',monospace;font-size:11px;color:var(--gris);text-decoration:none;border-bottom:1px solid var(--linea);}
    .bottombar{display:flex;position:fixed;bottom:0;left:0;right:0;background:var(--tinta);z-index:15;}
    .bottombar button{flex:1;min-width:0;background:none;border:none;color:var(--gris-suave);font-family:'IBM Plex Mono',monospace;font-size:8.5px;font-weight:600;letter-spacing:.06em;padding:13px 0 15px;text-transform:uppercase;}
    .bottombar button.on{color:var(--crema);border-top:2px solid var(--crema);}
    .fgrid{grid-template-columns:1fr;}
    .podio{grid-template-columns:1fr;}
    .saludo{font-size:30px;}
    .wrap{padding:26px 20px 100px;}
  }
`;

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const fmtK = (n) => n >= 1000 ? (n / 1000).toFixed(1).replace(".", ",") + "k" : String(n ?? 0);

const TIER_ORDER = { plan: 0, produccion: 1, full: 2 };
const TIER_LABEL = { plan: "PLAN", produccion: "PRODUCCIÓN", full: "FULL" };
const TIER_ANYADE = {
  produccion: ["Drop de vídeos + edición profesional", "Publicación automática en tus redes", "Sync con tu calendario (fase 2)"],
  full: ["Informe mensual narrado + sesión de feedback", "Optimization engine: multiplica lo que funciona", "Vigilancia de competidores de tu nicho", "Email flows y anuncios con tu material"],
};
const FEATURES = [
  { id: "hoy", nombre: "Tu pieza de hoy", desc: "Qué tocar grabar hoy: etapa del funnel, para quién es, bullets a tu manera o guión palabra por palabra.", tier: "plan", accion: "Abrir", vista: "hoy" },
  { id: "calendario", nombre: "Calendario del plan", desc: "El mes completo de un vistazo: qué toca cada día y en qué estado está.", tier: "plan", accion: "Abrir", vista: "calendario" },
  { id: "analisis", nombre: "Análisis y rendimiento", desc: "Top 3 por período y totales de vistas y alcance de tus publicaciones.", tier: "plan", accion: "Abrir", vista: "analisis" },
  { id: "drop", nombre: "Drop de vídeos", desc: "Suelta lo grabado y pasa a edición sin salir del portal. Tú solo grabas.", tier: "produccion", accion: "Abrir", vista: "hoy" },
  { id: "publicacion", nombre: "Publicación automática", desc: "Programamos y publicamos cada pieza en tus redes según tu estrategia.", tier: "produccion", accion: "Abrir", vista: "calendario" },
  { id: "gcal", nombre: "Sync con tu calendario", desc: "Tu pieza del día, también en tu Google Calendar. Despierta, mira y graba.", tier: "produccion", accion: "Conectar", fase: "Fase 2" },
  { id: "informe", nombre: "Informe mensual + sesión", desc: "Top 3 del mes narrado por tu equipo y sesión de feedback en llamada.", tier: "full", accion: "Analizar", fase: "Fase 2" },
  { id: "optimization", nombre: "Optimization engine", desc: "Detecta el patrón que mejor te funciona y multiplica el plan siguiente.", tier: "full", accion: "Analizar", fase: "Fase 2" },
  { id: "competidores", nombre: "Vigilancia de competidores", desc: "Tendencias, formatos y anuncios de tu nicho, analizados cada mes.", tier: "full", accion: "Analizar", fase: "Fase 2" },
  { id: "email", nombre: "Email flows", desc: "Bienvenida, venta y winback con tu voz, listos para enviar.", tier: "full", accion: "Ejecutar", fase: "Fase 3" },
  { id: "paid", nombre: "Anuncios con tu material", desc: "Convertimos tu contenido ganador en campañas de pago.", tier: "full", accion: "Ejecutar", fase: "Fase 3" },
  { id: "app", nombre: "App móvil", desc: "Tu portal como app nativa, con avisos del día.", tier: null, accion: "Avisarme", fase: "Próximamente" },
];

export function loginPage() {
  return `${head("Acceso · Tu contenido", APP_CSS)}<body>
  <main style="min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:26px;padding:24px;">
    <div style="color:var(--tinta)">${LOGO_SVG}</div>
    <h1 style="font-weight:400;font-size:36px;letter-spacing:-.01em;">Tu contenido</h1>
    <form id="f" style="display:flex;flex-direction:column;gap:14px;width:320px;">
      <input name="email" type="email" placeholder="Email" required style="padding:13px 14px;border:1px solid var(--linea);border-radius:8px;background:#fff;font-size:15px;">
      <input name="code" placeholder="Código de acceso" required style="padding:13px 14px;border:1px solid var(--linea);border-radius:8px;background:#fff;font-size:15px;">
      <button style="padding:13px;border:none;border-radius:8px;background:var(--tinta);color:var(--crema);font-family:'IBM Plex Mono',monospace;font-size:12px;font-weight:600;letter-spacing:.16em;">ENTRAR</button>
      <p id="e" style="color:var(--rojo);font-size:14px;min-height:20px;text-align:center;"></p>
    </form>
    <p style="font-family:'IBM Plex Mono',monospace;font-size:10.5px;letter-spacing:.1em;color:var(--gris-suave);text-transform:uppercase;">Te llegó por email tras la llamada de onboarding</p>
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
  return `${head("Tu contenido", APP_CSS)}<body>
  <aside class="rail">
    <div class="brand">${LOGO_SVG}<span>Tu contenido</span></div>
    <nav>
      <button data-tab="hoy" class="on">HOY</button>
      <button data-tab="calendario">CALENDARIO</button>
      <button data-tab="analisis">ANÁLISIS</button>
      <button data-tab="funcionalidades">FUNCIONALIDADES</button>
    </nav>
    <div class="bottom">
      <button class="tierchip" id="tierchip"><span class="k">Tu tier</span><span class="v" id="tierv">—</span><span class="m">Ver qué más hay →</span></button>
      <a class="pablo" id="contacto" href="#" target="_blank" rel="noopener">Hablar con Pablo</a>
      <a class="salir" href="#" id="salir">Salir</a>
    </div>
  </aside>
  <main class="contenido">
    <div class="mhead">
      <div class="brand">${LOGO_SVG}<span>Tu contenido</span></div>
      <a href="#" id="salirm">Salir</a>
    </div>
    <div class="wrap"><div id="view"></div></div>
  </main>
  <nav class="bottombar">
    <button data-tab="hoy" class="on">HOY</button>
    <button data-tab="calendario">CALENDARIO</button>
    <button data-tab="analisis">ANÁLISIS</button>
    <button data-tab="funcionalidades">MÁS</button>
  </nav>
  <div class="overlay" id="overlay"><div class="modal" id="modal"></div></div>
  <div class="toast" id="toast" role="status" aria-live="polite"></div>
  <script>
  (function(){
    const $ = (s) => document.querySelector(s);
    const esc = ${esc.toString()};
    const fmtK = ${fmtK.toString()};
    const STAGE = ${JSON.stringify(STAGE_LABELS)};
    const STATUS = ${JSON.stringify(STATUS_LABELS)};
    const FEATURES = ${JSON.stringify(FEATURES)};
    const TIER_ORDER = ${JSON.stringify(TIER_ORDER)};
    const TIER_LABEL = ${JSON.stringify(TIER_LABEL)};
    const TIER_ANYADE = ${JSON.stringify(TIER_ANYADE)};
    const DOT = {educar:'#8B8894', entretener:'#B3362B', conectar:'#14131A', convertir:'#B07D2B'};
    const MESES_C = ['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
    const fmtFecha = (day) => {
      if (!day) return '';
      const [y, m, d] = day.split('-');
      const hoyAnio = new Date().toLocaleDateString('es-ES', { timeZone: 'Europe/Madrid' }).split('/')[2];
      return (y !== hoyAnio ? Number(d) + ' ' + MESES_C[Number(m) - 1] + ' ' + y : Number(d) + ' ' + MESES_C[Number(m) - 1]);
    };
    const S = { me:null, today:null, next:null, plan:[], analysis:[], tab:'hoy', mes:null, periodo:'MES' };

    async function api(path, opts) {
      const r = await fetch(path, opts);
      if (r.status === 401) { location.href = '/login'; throw new Error('auth'); }
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || 'Error');
      return d;
    }
    function toast(msg){ const t = $('#toast'); t.textContent = msg; t.style.display = 'block'; setTimeout(() => t.style.display = 'none', 3200); }

    // ---------- HOY ----------
    function chipEstado(p) {
      const pasos = ['planned','grabado','editing','scheduled','published'];
      const idx = pasos.indexOf(p.status);
      const nombres = ['PLANIFICADO','GRABADO','EN EDICIÓN','PROGRAMADO','PUBLICADO'];
      return '<div class="cadena">' + nombres.map((n,i) =>
        '<span class="estado' + (idx >= i ? ' on' : '') + '">' + n + '</span>' +
        (i < 4 ? '<span class="flecha">→</span>' : '')
      ).join('') + '</div>';
    }
    function tarjetaPieza(p, esHoy) {
      return '<div class="card">' +
        '<div class="chips"><span class="chip">' + (esHoy ? 'HOY TE TOCA GRABAR' : 'PRÓXIMA PIEZA') + '</span>' +
        '<span class="chip ghost">' + (STAGE[p.stage] || p.stage) + ' · ' + esc(fmtFecha(p.day)) + '</span></div>' +
        '<div class="titulo">' + esc(p.title) + '</div>' +
        (p.why ? '<div class="bloque"><div class="k">Para quién lo grabas</div><div class="v">' + esc(p.why) + '</div></div>' : '') +
        (p.bullets && p.bullets.length ? '<div class="bloque"><div class="k">Si quieres hacerlo con tus palabras</div><ul class="bullets">' +
          p.bullets.map((b) => '<li>' + esc(b) + '</li>').join('') + '</ul></div>' : '') +
        (p.script ? '<details class="guion"><summary>Guión palabra por palabra — abrir</summary>' +
          '<div class="script" id="scripttxt">' + esc(p.script) + '</div>' +
          '<button class="copiar" type="button">Copiar guión</button></details>' : '') +
        '<div class="drop" id="dropzone"><div class="d1">Arrastra aquí el vídeo cuando lo hayas grabado</div>' +
        '<div class="d2">o haz clic para elegir el archivo</div>' +
        '<div class="progreso"><i id="pbar"></i></div></div>' +
        '<input type="file" id="fileinp" accept="video/*,.mp4,.mov" style="display:none">' +
        (p.asset ? '<div class="bloque"><div class="k">Ya subiste este vídeo</div><div class="v" style="font-family:&quot;IBM Plex Mono&quot;,monospace;font-size:13px;">' + esc(p.asset.filename) + ' — ' + esc(fmtFecha(String(p.asset.uploaded_at).slice(0, 10))) + '</div><div style="font-size:13px;color:var(--gris);margin-top:4px;">Si vuelves a soltar uno, lo reemplaza.</div></div>' : '') +
        chipEstado(p) + '</div>';
    }
    function renderHoy() {
      const p = S.today, nx = S.next;
      const nombre = S.me.name.split(' ')[0];
      let html = '<h1 class="saludo">Hola, <em>' + esc(nombre) + '</em> —</h1>';
      if (S.me.strategy) html += '<div class="estrategia">' + esc(S.me.strategy) + '</div>';
      if (p) html += tarjetaPieza(p, true);
      else if (S.plan.pieces && S.plan.pieces.length === 0) html += '<div class="vacio" style="margin-top:28px;">Tu plan llega tras la llamada de onboarding — lo cargamos nosotros y aquí te aparece día a día.<br><span style="font-size:14px;">¿Ya la tuviste? <a href="' + esc(S.me.contact) + '" target="_blank" rel="noopener" style="color:var(--tinta);">Escríbeme</a> y te lo monto hoy.</span></div>';
      else html += '<div class="vacio" style="margin-top:28px;">Hoy no toca grabar. Disfruta el día — el plan sigue solo.</div>';
      if (nx && !p) html += '<div class="proxima"><div class="k">Tu próxima pieza</div><div class="t">' + esc(fmtFecha(nx.day)) + ' · ' + esc(nx.title) + '</div></div>';
      $('#view').innerHTML = html;
      cablearDrop(p || nx);
      const copia = document.querySelector('.copiar');
      if (copia) copia.onclick = () => { navigator.clipboard.writeText($('#scripttxt').textContent).then(() => toast('Guión copiado')); };
    }

    // ---------- drop ----------
    function cablearDrop(p) {
      if (!p) return;
      const zone = $('#dropzone'), inp = $('#fileinp');
      if (!zone) return;
      zone.onclick = () => inp.click();
      zone.ondragover = (e) => { e.preventDefault(); zone.classList.add('over'); };
      zone.ondragleave = () => zone.classList.remove('over');
      zone.ondrop = (e) => { e.preventDefault(); zone.classList.remove('over'); if (e.dataTransfer.files[0]) subir(e.dataTransfer.files[0]); };
      inp.onchange = () => { if (inp.files[0]) subir(inp.files[0]); };
      function subir(file) {
        const bar = $('#pbar'), wrap = zone.querySelector('.progreso');
        wrap.style.display = 'block';
        const fd = new FormData(); fd.append('pieceId', p.id); fd.append('file', file);
        const x = new XMLHttpRequest();
        x.open('POST', '/api/upload');
        x.upload.onprogress = (e) => { if (e.lengthComputable) bar.style.width = Math.round(e.loaded / e.total * 100) + '%'; };
        x.onload = () => {
          if (x.status === 200) { toast('Vídeo recibido — pasa a edición'); recargar(); }
          else { let m = 'No se pudo subir'; try { m = JSON.parse(x.responseText).error || m; } catch(_){} toast(m); wrap.style.display = 'none'; bar.style.width = '0'; }
        };
        x.onerror = () => { toast('Error de red al subir'); wrap.style.display = 'none'; };
        x.send(fd);
      }
    }

    // ---------- CALENDARIO ----------
    const MESES = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
    function renderCal() {
      if (!S.plan.today) { $('#view').innerHTML = '<div class="vacio">Cargando tu plan…</div>'; return; }
      const [y, m] = S.mes;
      const first = new Date(Date.UTC(y, m - 1, 1));
      let offset = (first.getUTCDay() + 6) % 7;
      const dias = new Date(Date.UTC(y, m, 0)).getUTCDate();
      const piezas = S.plan.pieces || [];
      const porDia = {}; piezas.forEach((p) => { porDia[p.day] = porDia[p.day] || []; porDia[p.day].push(p); });
      const hoy = S.plan.today;
      let cells = ['L','M','X','J','V','S','D'].map((d) => '<div class="dow">' + d + '</div>').join('');
      for (let i = 0; i < offset; i++) cells += '<div class="dia out"></div>';
      for (let d = 1; d <= dias; d++) {
        const ds = y + '-' + String(m).padStart(2,'0') + '-' + String(d).padStart(2,'0');
        const ps = porDia[ds] || [];
        const corto = (t) => t.length > 44 ? t.slice(0, 44).replace(/\\s+\\S*$/, '') + '…' : t;
        cells += '<div class="dia' + (ds === hoy ? ' hoy' : '') + '"><span>' + d + '</span>' +
          ps.map((p) => '<div class="pieza"><span class="dot" style="background:' + (DOT[p.stage] || '#999') + '"></span>' + esc(corto(p.title)) +
            '<span class="st">' + (STATUS[p.status] || p.status) + '</span></div>').join('') + '</div>';
      }
      $('#view').innerHTML = '<div class="mesnav"><button id="pmes">←</button><div class="m">' + MESES[m-1] + ' ' + y + '</div><button id="nmes">→</button></div>' +
        '<div class="cal">' + cells + '</div>' +
        '<div class="leyenda">' + Object.keys(STAGE).map((k) => '<span><span class="dot" style="background:' + DOT[k] + '"></span>' + STAGE[k] + '</span>').join('') + '</div>';
      $('#pmes').onclick = () => { const d = new Date(Date.UTC(y, m - 2, 1)); S.mes = [d.getUTCFullYear(), d.getUTCMonth() + 1]; renderCal(); };
      $('#nmes').onclick = () => { const d = new Date(Date.UTC(y, m, 1)); S.mes = [d.getUTCFullYear(), d.getUTCMonth() + 1]; renderCal(); };
    }

    // ---------- ANÁLISIS ----------
    function inicioPeriodo() {
      const t = new Date(S.plan.today + 'T00:00:00Z');
      const dias = { SEMANA: 7, MES: 30, TRIMESTRE: 92, SEMESTRE: 183, 'AÑO': 365 }[S.periodo];
      t.setUTCDate(t.getUTCDate() - dias);
      return t.toISOString().slice(0, 10);
    }
    function renderAnalisis() {
      if (!S.plan.today) { $('#view').innerHTML = '<div class="vacio">Cargando tu rendimiento…</div>'; return; }
      const desde = inicioPeriodo();
      const con = S.analysis.filter((p) => p.metrics && p.day >= desde && p.day <= S.plan.today);
      con.sort((a, b) => (b.metrics.views || 0) - (a.metrics.views || 0));
      const top = con.slice(0, 3);
      const sum = (k) => con.reduce((a, p) => a + (p.metrics[k] || 0), 0);
      let html = '<div class="periodos">' + ['SEMANA','MES','TRIMESTRE','SEMESTRE','AÑO'].map((p) =>
        '<button data-p="' + p + '" class="' + (S.periodo === p ? 'on' : '') + '">' + p + '</button>').join('') + '</div>';
      if (!top.length) {
        html += '<div class="vacio">Aún no hay publicaciones con datos en este período.<br><span style="font-size:14px;">Se irá rellenando con el paso del tiempo.</span></div>';
      } else {
        html += '<div class="podio">' + top.map((p, i) =>
          '<div class="p p' + (i + 1) + '"><div class="pos">' + (i + 1) + 'º · ' + esc(fmtFecha(p.day)) + '</div>' +
          '<div class="tt">' + esc(p.title) + '</div>' +
          '<div class="mm">' + fmtK(p.metrics.views) + ' vistas · ' + fmtK(p.metrics.likes) + ' likes · ' + fmtK(p.metrics.shares) + ' compartidos</div></div>').join('') + '</div>' +
          '<div class="totales">' +
          '<div class="t"><div class="n">' + fmtK(sum('views')) + '</div><div class="k">vistas</div></div>' +
          '<div class="t"><div class="n">' + fmtK(sum('reach')) + '</div><div class="k">alcance</div></div>' +
          '<div class="t"><div class="n">' + fmtK(sum('likes')) + '</div><div class="k">likes</div></div>' +
          '<div class="t"><div class="n">' + fmtK(sum('shares')) + '</div><div class="k">compartidos</div></div></div>' +
          '<div class="nota">Cada mes hacemos más de lo que funciona y menos de lo que no — esta es la brújula.</div>';
      }
      $('#view').innerHTML = html;
      document.querySelectorAll('.periodos button').forEach((b) => b.onclick = () => { S.periodo = b.dataset.p; renderAnalisis(); });
    }

    // ---------- FUNCIONALIDADES (tiers) ----------
    function estadoFeature(f) {
      const mio = TIER_ORDER[S.me.tier] ?? 0;
      if (f.tier === null) return 'pronto';
      if (mio >= TIER_ORDER[f.tier]) return f.fase ? 'incluido' : 'abierto';
      return 'subir';
    }
    function renderFuncionalidades() {
      let html = '<h1 class="saludo">Todo lo que <em>tu plan</em> puede hacer —</h1>' +
        '<p class="introf">Esto es todo lo que hay detrás de tu portal. Lo que ya usas, y lo que se enciende al crecer de tier. Si algo te tira, está a una conversación de distancia.</p><div class="fgrid">';
      for (const f of FEATURES) {
        const st = estadoFeature(f);
        const badge = st === 'abierto' ? '<span class="badge">En tu tier</span>'
          : st === 'incluido' ? '<span class="badge">Ya en tu tier</span>'
          : st === 'pronto' ? '<span class="badge pronto">Próximamente</span>'
          : '<span class="badge lock">Tier ' + TIER_LABEL[f.tier] + (f.fase ? ' · ' + f.fase.toUpperCase() : '') + '</span>';
        const btn = '<button class="go' + (st === 'abierto' ? '' : ' lock') + '" data-fid="' + f.id + '">' + f.accion + '</button>';
        html += '<div class="fcard' + (st === 'abierto' ? ' disponible' : '') + '"><div class="head"><div class="nombre">' + esc(f.nombre) + '</div>' + badge + '</div>' +
          '<div class="desc">' + esc(f.desc) + '</div><div class="acc">' + btn + '</div></div>';
      }
      html += '</div>';
      $('#view').innerHTML = html;
      document.querySelectorAll('[data-fid]').forEach((b) => b.onclick = () => abrirFeature(b.dataset.fid));
    }
    function abrirFeature(id) {
      const f = FEATURES.find((x) => x.id === id);
      const st = estadoFeature(f);
      if (st === 'abierto') { if (f.vista) abrirTab(f.vista); return; }
      let h3, p, ul = '';
      if (st === 'subir') {
        const pitch = { produccion: 'Dejas de editar: sueltas el vídeo aquí y lo recibes publicado en tus redes.', full: 'Multiplicamos lo que te funciona y miramos tu nicho por ti, cada mes.' }[f.tier] || '';
        h3 = 'Esto está en el tier ' + TIER_LABEL[f.tier];
        p = pitch + ' Tu plan actual es ' + TIER_LABEL[S.me.tier] + '. El tier ' + TIER_LABEL[f.tier] + ' añade:' +
          '<br><span style="font-size:13.5px;color:var(--tinta);">¿Cuánto cuesta? Te lo digo yo en 2 minutos, sin compromiso — un WhatsApp y hablamos.</span>';
        ul = TIER_ANYADE[f.tier].map((x) => '<li>' + esc(x) + '</li>').join('');
      } else if (st === 'incluido') {
        h3 = 'Ya lo tienes incluido';
        p = 'Esta funcionalidad forma parte de tu tier ' + TIER_LABEL[S.me.tier] + ' y llega con la ' + f.fase.toLowerCase() + '. Te avisamos en cuanto se encienda.';
      } else {
        h3 = 'Próximamente';
        p = 'Está en el horno. Si quieres que te avisemos personalmente cuando salga, dínoslo por WhatsApp y te apunto.';
      }
      $('#modal').innerHTML = '<span class="chip ghost">' + esc(f.nombre) + '</span><h3>' + esc(h3) + '</h3><p>' + p + '</p>' +
        (ul ? '<ul>' + ul + '</ul>' : '') +
        '<div class="cta"><a href="' + esc(S.me.contact) + '" target="_blank" rel="noopener">Hablar con Pablo</a><button id="mclose">Cerrar</button></div>';
      $('#overlay').classList.add('on');
      $('#mclose').onclick = () => $('#overlay').classList.remove('on');
    }

    // ---------- shell ----------
    function render() {
      if (S.tab === 'hoy') renderHoy();
      else if (S.tab === 'calendario') renderCal();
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
    $('#salir').onclick = $('#salirm').onclick = async (e) => { e.preventDefault(); await fetch('/api/logout', {method:'POST'}); location.href = '/login'; };
    $('#overlay').onclick = (e) => { if (e.target === $('#overlay')) $('#overlay').classList.remove('on'); };
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') $('#overlay').classList.remove('on'); });
    window.addEventListener('hashchange', () => {
      const t = (location.hash || '').replace('#', '');
      if (['hoy','calendario','analisis','funcionalidades'].includes(t) && t !== S.tab) setTab(t);
    });

    async function cargar() {
      try {
        S.me = await api('/api/me');
        $('#tierv').textContent = TIER_LABEL[S.me.tier] || 'PLAN';
        $('#contacto').href = S.me.contact;
        const t = new Date().toLocaleDateString('es-ES', { timeZone: 'Europe/Madrid' });
        S.mes = [Number(t.split('/')[2]), Number(t.split('/')[1])];
        await recargar();
        const inicial = (location.hash || '').replace('#', '');
        if (['hoy','calendario','analisis','funcionalidades'].includes(inicial) && inicial !== S.tab) setTab(inicial);
      } catch (e) {
        if (e.message === 'auth') return;
        $('#view').innerHTML = '<div class="vacio">No se pudo cargar (la API respondió mal o tu conexión falló).<br><br><button class="go" style="border:1.5px solid var(--tinta);background:transparent;color:var(--tinta);" onclick="location.reload()">Reintentar</button></div>';
      }
    }
    cargar();
    async function recargar() {
      const [t, p, a] = await Promise.all([api('/api/today'), api('/api/plan'), api('/api/analysis')]);
      S.today = t.piece; S.next = t.next; S.plan = p; S.analysis = a.pieces;
      render();
    }
  })();
  </script></body></html>`;
}
