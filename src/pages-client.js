// pages-client.js — App del cliente: HOY (pieza del día + drop) · CALENDARIO · ANÁLISIS
import { head, LOGO_SVG, STAGE_LABELS, STATUS_LABELS } from "./brand.js";

const APP_CSS = `
  body{min-height:100vh;}
  .wrap{max-width:880px;margin:0 auto;padding:40px 24px 110px;}
  header.top{max-width:880px;margin:0 auto;padding:22px 24px 0;display:flex;align-items:center;gap:14px;}
  header.top .brand{display:flex;align-items:center;gap:10px;color:var(--tinta);}
  header.top .brand span{font-family:'IBM Plex Mono',monospace;font-size:12px;font-weight:600;letter-spacing:.18em;text-transform:uppercase;}
  header.top .who{margin-left:auto;display:flex;align-items:center;gap:16px;font-family:'IBM Plex Mono',monospace;font-size:12px;color:var(--gris);}
  header.top .who a{color:var(--gris);text-decoration:none;border-bottom:1px solid var(--linea);}
  header.top .who a:hover{color:var(--tinta);}
  nav.tabs{display:flex;gap:26px;border-bottom:1px solid var(--linea);margin:26px 0 34px;}
  nav.tabs button{background:none;border:none;padding:0 0 10px;font-family:'IBM Plex Mono',monospace;font-size:13px;font-weight:600;letter-spacing:.18em;color:var(--gris-suave);border-bottom:2px solid transparent;}
  nav.tabs button.on{color:var(--tinta);border-bottom-color:var(--tinta);}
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
  .drop .d2{font-family:'IBM Plex Mono',monospace;font-size:10.5px;letter-spacing:.14em;text-transform:uppercase;margin-top:8px;color:var(--gris-suave);}
  .progreso{margin-top:16px;height:6px;background:var(--linea);border-radius:3px;overflow:hidden;display:none;}
  .progreso i{display:block;height:100%;width:0;background:var(--tinta);transition:width .2s;}
  .cadena{margin-top:24px;display:flex;align-items:center;gap:10px;flex-wrap:wrap;}
  .cadena .estado{font-family:'IBM Plex Mono',monospace;font-size:10.5px;font-weight:600;letter-spacing:.12em;text-transform:uppercase;padding:6px 12px;border-radius:999px;border:1px solid var(--linea);color:var(--gris-suave);}
  .cadena .estado.on{background:var(--tinta);border-color:var(--tinta);color:var(--crema);}
  .cadena .flecha{color:var(--gris-suave);}
  .proxima{border:1px solid var(--linea);border-radius:10px;padding:18px 22px;margin-top:28px;background:#fff;}
  .proxima .k{font-family:'IBM Plex Mono',monospace;font-size:10.5px;font-weight:600;letter-spacing:.16em;text-transform:uppercase;color:var(--gris);}
  .proxima .t{margin-top:6px;font-size:19px;}
  .contacto{position:fixed;right:26px;bottom:26px;display:flex;align-items:center;gap:10px;background:var(--tinta);color:var(--crema);border-radius:999px;padding:13px 20px;text-decoration:none;font-family:'IBM Plex Mono',monospace;font-size:11.5px;font-weight:600;letter-spacing:.12em;text-transform:uppercase;box-shadow:0 12px 30px rgba(20,19,26,.25);}
  .mesnav{display:flex;align-items:center;justify-content:space-between;margin-bottom:20px;}
  .mesnav .m{font-family:'IBM Plex Mono',monospace;font-size:13px;font-weight:600;letter-spacing:.18em;text-transform:uppercase;}
  .mesnav button{background:none;border:1px solid var(--linea);border-radius:8px;padding:7px 13px;font-family:'IBM Plex Mono',monospace;font-size:13px;}
  .cal{display:grid;grid-template-columns:repeat(7,1fr);gap:7px;}
  .cal .dow{font-family:'IBM Plex Mono',monospace;font-size:9.5px;letter-spacing:.12em;color:var(--gris-suave);text-transform:uppercase;text-align:center;padding-bottom:2px;}
  .cal .dia{min-height:92px;border:1px solid var(--linea);border-radius:8px;padding:8px;background:#fff;font-family:'IBM Plex Mono',monospace;font-size:11px;color:var(--gris);}
  .cal .dia.out{background:transparent;border-style:dashed;color:var(--gris-suave);}
  .cal .dia.hoy{border:1.5px solid var(--rojo);}
  .cal .pieza{margin-top:6px;font-family:'Source Serif 4',serif;font-size:12.5px;line-height:1.3;color:var(--tinta);border-top:2px solid var(--linea);padding-top:5px;}
  .cal .pieza .dot{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:5px;vertical-align:1px;}
  .cal .pieza .st{display:block;font-family:'IBM Plex Mono',monospace;font-size:8.5px;letter-spacing:.1em;color:var(--gris-suave);margin-top:3px;text-transform:uppercase;}
  .leyenda{display:flex;gap:18px;flex-wrap:wrap;margin-top:16px;font-family:'IBM Plex Mono',monospace;font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:var(--gris);}
  .leyenda .dot{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:6px;vertical-align:0;}
  .periodos{display:flex;gap:14px;flex-wrap:wrap;margin-bottom:26px;}
  .periodos button{background:none;border:1px solid var(--linea);border-radius:999px;padding:8px 16px;font-family:'IBM Plex Mono',monospace;font-size:11px;font-weight:600;letter-spacing:.12em;color:var(--gris);text-transform:uppercase;}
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
  .toast{position:fixed;left:50%;transform:translateX(-50%);bottom:30px;background:var(--tinta);color:var(--crema);border-radius:8px;padding:12px 22px;font-family:'IBM Plex Mono',monospace;font-size:12px;letter-spacing:.08em;display:none;z-index:9;}
  @media (max-width:640px){
    .cal{grid-template-columns:repeat(2,1fr);}
    .podio{grid-template-columns:1fr;}
    .saludo{font-size:30px;}
  }
`;

const fmtK = (n) => n >= 1000 ? (n / 1000).toFixed(1).replace(".", ",") + "k" : String(n ?? 0);
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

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
  <header class="top">
    <div class="brand">${LOGO_SVG}<span>Tu contenido</span></div>
    <div class="who"><span id="who"></span><a href="#" id="salir">Salir</a></div>
  </header>
  <div class="wrap">
    <nav class="tabs">
      <button data-tab="hoy" class="on">HOY</button>
      <button data-tab="calendario">CALENDARIO</button>
      <button data-tab="analisis">ANÁLISIS</button>
    </nav>
    <div id="view"></div>
  </div>
  <a class="contacto" id="contacto" href="#" target="_blank" rel="noopener">Hablar con Pablo</a>
  <div class="toast" id="toast"></div>
  <script>
  (function(){
    const $ = (s) => document.querySelector(s);
    const esc = ${esc.toString()};
    const fmtK = ${fmtK.toString()};
    const STAGE = ${JSON.stringify(STAGE_LABELS)};
    const STATUS = ${JSON.stringify(STATUS_LABELS)};
    const DOT = {educar:'#A9A6B0', entretener:'#B3362B', conectar:'#14131A', convertir:'#1C1B24'};
    const S = { me:null, today:null, next:null, plan:[], analysis:[], tab:'hoy', mes:null, periodo:'SEMANA' };

    async function api(path, opts) {
      const r = await fetch(path, opts);
      if (r.status === 401) { location.href = '/login'; throw new Error('auth'); }
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || 'Error');
      return d;
    }
    function toast(msg){ const t = $('#toast'); t.textContent = msg; t.style.display = 'block'; setTimeout(() => t.style.display = 'none', 3200); }

    // ---------- render HOY ----------
    function chipEstado(p) {
      const pasos = ['grabado','editing','scheduled','published'];
      const idx = pasos.indexOf(p.status);
      const nombres = ['GRABADO','EN EDICIÓN','PROGRAMADO','PUBLICADO'];
      return '<div class="cadena">' + nombres.map((n,i) =>
        '<span class="estado' + (idx >= i ? ' on' : '') + '">' + n + '</span>' +
        (i < 3 ? '<span class="flecha">→</span>' : '')
      ).join('') + '</div>';
    }
    function tarjetaPieza(p, esHoy) {
      return '<div class="card">' +
        '<div class="chips"><span class="chip">' + (esHoy ? 'HOY TE TOCA GRABAR' : 'PRÓXIMA PIEZA') + '</span>' +
        '<span class="chip ghost">' + (STAGE[p.stage] || p.stage) + ' · ' + esc(p.day) + '</span></div>' +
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
        chipEstado(p) + '</div>';
    }
    function renderHoy() {
      const p = S.today, nx = S.next;
      const nombre = S.me.name.split(' ')[0];
      let html = '<div class="saludo">Hola, <em>' + esc(nombre) + '</em> —</div>';
      if (S.me.strategy) html += '<div class="estrategia">' + esc(S.me.strategy) + '</div>';
      if (p) html += tarjetaPieza(p, true);
      else html += '<div class="vacio" style="margin-top:28px;">Hoy no toca grabar. Disfruta el día — el plan sigue solo.</div>';
      if (nx && !p) html += '<div class="proxima"><div class="k">Tu próxima pieza</div><div class="t">' + esc(nx.day) + ' · ' + esc(nx.title) + '</div></div>';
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

    // ---------- render CALENDARIO ----------
    const MESES = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
    function renderCal() {
      const [y, m] = S.mes;
      const first = new Date(Date.UTC(y, m - 1, 1));
      let offset = (first.getUTCDay() + 6) % 7; // lunes=0
      const dias = new Date(Date.UTC(y, m, 0)).getUTCDate();
      const piezas = S.plan.pieces || [];
      const porDia = {}; piezas.forEach((p) => { porDia[p.day] = porDia[p.day] || []; porDia[p.day].push(p); });
      const hoy = S.plan.today;
      let cells = ['L','M','X','J','V','S','D'].map((d) => '<div class="dow">' + d + '</div>').join('');
      for (let i = 0; i < offset; i++) cells += '<div class="dia out"></div>';
      for (let d = 1; d <= dias; d++) {
        const ds = y + '-' + String(m).padStart(2,'0') + '-' + String(d).padStart(2,'0');
        const ps = porDia[ds] || [];
        const corto = (t) => t.length > 44 ? t.slice(0, 44).replace(/\s+\S*$/, '') + '…' : t;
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

    // ---------- render ANÁLISIS ----------
    function inicioPeriodo() {
      const t = new Date(S.plan.today + 'T00:00:00Z');
      const dias = { SEMANA: 7, MES: 30, TRIMESTRE: 92, SEMESTRE: 183, AÑO: 365 }[S.periodo];
      t.setUTCDate(t.getUTCDate() - dias);
      return t.toISOString().slice(0, 10);
    }
    function renderAnalisis() {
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
          '<div class="p p' + (i + 1) + '"><div class="pos">' + (i + 1) + 'º · ' + esc(p.day) + '</div>' +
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

    function render() {
      if (S.tab === 'hoy') renderHoy();
      else if (S.tab === 'calendario') renderCal();
      else renderAnalisis();
    }
    async function recargar() {
      const [t, p, a] = await Promise.all([api('/api/today'), api('/api/plan'), api('/api/analysis')]);
      S.today = t.piece; S.next = t.next; S.plan = p; S.analysis = a.pieces;
      render();
    }

    // ---------- boot ----------
    document.querySelectorAll('nav.tabs button').forEach((b) => b.onclick = () => {
      document.querySelectorAll('nav.tabs button').forEach((x) => x.classList.remove('on'));
      b.classList.add('on'); S.tab = b.dataset.tab; render();
    });
    function abrirTab(nombre) {
      const b = document.querySelector('nav.tabs button[data-tab="' + nombre + '"]');
      if (b) b.click();
    }
    $('#salir').onclick = async (e) => { e.preventDefault(); await fetch('/api/logout', {method:'POST'}); location.href = '/login'; };
    api('/api/me').then((me) => {
      S.me = me;
      $('#who').textContent = me.name;
      $('#contacto').href = me.contact;
      const t = new Date().toLocaleDateString('es-ES', { timeZone: 'Europe/Madrid' });
      S.mes = [Number(t.split('/')[2]), Number(t.split('/')[1])];
      const inicial = (location.hash || '').replace('#', '');
      if (['hoy', 'calendario', 'analisis'].includes(inicial)) abrirTab(inicial);
      return recargar();
    }).catch((e) => { if (e.message !== 'auth') $('#view').innerHTML = '<div class="vacio">No se pudo cargar. Recarga la página.</div>'; });
  })();
  </script></body></html>`;
}
