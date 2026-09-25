// pages-admin.js — Panel interno: clientes · ficha de onboarding editable · contenido · métricas · drops
import { head, LOGO_SVG, STAGE_LABELS, STATUS_LABELS } from "./brand.js";

const ADMIN_CSS = `
  body{min-height:100vh;}
  .wrap{max-width:1080px;margin:0 auto;padding:36px 24px 90px;}
  header.top{max-width:1080px;margin:0 auto;padding:22px 24px 0;display:flex;align-items:center;gap:12px;}
  header.top .brand{display:flex;align-items:center;gap:10px;color:var(--tinta);}
  header.top .brand span{font-family:'IBM Plex Mono',monospace;font-size:12px;font-weight:600;letter-spacing:.18em;text-transform:uppercase;}
  header.top a{margin-left:auto;font-family:'IBM Plex Mono',monospace;font-size:12px;color:var(--gris);text-decoration:none;border-bottom:1px solid var(--linea);}
  h1{font-size:30px;font-weight:400;margin:18px 0 6px;}
  .sub{font-family:'IBM Plex Mono',monospace;font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:var(--gris);}
  section{border:1.5px solid var(--tinta);border-radius:12px;background:#fff;padding:24px 26px;margin-top:24px;}
  section h2{font-family:'IBM Plex Mono',monospace;font-size:12px;font-weight:600;letter-spacing:.18em;text-transform:uppercase;margin-bottom:16px;}
  table{width:100%;border-collapse:collapse;font-size:14.5px;}
  th{font-family:'IBM Plex Mono',monospace;font-size:9.5px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:var(--gris);text-align:left;padding:0 10px 8px 0;border-bottom:1px solid var(--linea);white-space:nowrap;}
  td{padding:9px 10px 9px 0;border-bottom:1px solid var(--linea);vertical-align:top;}
  tr:last-child td{border-bottom:none;}
  label{display:block;font-family:'IBM Plex Mono',monospace;font-size:9.5px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:var(--gris);margin:0 0 5px;}
  input,select,textarea{width:100%;padding:10px 12px;border:1px solid var(--linea);border-radius:8px;background:var(--crema);font-size:14.5px;}
  textarea{font-family:'IBM Plex Mono',monospace;font-size:12.5px;line-height:1.55;min-height:190px;resize:vertical;}
  textarea.f{min-height:52px;font-family:'Source Serif 4',serif;font-size:14.5px;line-height:1.5;}
  .row{display:grid;gap:12px;}
  .row.c4{grid-template-columns:1fr 1fr 1fr 1.4fr;}
  .row.c3{grid-template-columns:1fr 1fr 1fr;}
  .row.c6{grid-template-columns:1.4fr repeat(5,1fr);}
  .fichagrid{display:grid;grid-template-columns:1fr 1fr;gap:14px;}
  .fichagrid .full{grid-column:1/-1;}
  .btn{padding:11px 18px;border:none;border-radius:8px;background:var(--tinta);color:var(--crema);font-family:'IBM Plex Mono',monospace;font-size:11.5px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;}
  .btn.sec{background:transparent;color:var(--tinta);border:1px solid var(--tinta);}
  .btn.mini{padding:6px 10px;font-size:9.5px;border-radius:6px;}
  .linkbtn{background:none;border:none;padding:0;font-family:inherit;font-size:inherit;color:var(--tinta);text-decoration:underline;text-underline-offset:3px;cursor:pointer;text-align:left;}
  .fb{font-family:'IBM Plex Mono',monospace;font-size:12px;margin-top:10px;min-height:16px;}
  .fb.ok{color:#2E6B4F;} .fb.bad{color:var(--rojo);}
  .hint{font-family:'IBM Plex Mono',monospace;font-size:10.5px;color:var(--gris-suave);margin-top:8px;letter-spacing:.04em;}
  .mb{margin-bottom:14px;}
  .volver{display:inline-flex;align-items:center;gap:8px;background:none;border:none;font-family:'IBM Plex Mono',monospace;font-size:11px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:var(--gris);cursor:pointer;padding:0;}
  .volver:hover{color:var(--tinta);}
  .cabeceracliente{display:flex;align-items:baseline;gap:16px;flex-wrap:wrap;margin-top:14px;}
  .cabeceracliente .n{font-size:34px;font-weight:500;}
  .cabeceracliente .m{font-family:'IBM Plex Mono',monospace;font-size:11px;color:var(--gris);letter-spacing:.08em;}
  .totales{display:flex;gap:30px;flex-wrap:wrap;}
  .totales .t .n{font-size:28px;font-weight:500;}
  .totales .t .k{font-family:'IBM Plex Mono',monospace;font-size:9.5px;letter-spacing:.14em;text-transform:uppercase;color:var(--gris);margin-top:2px;}
  .top3{margin-top:16px;border-top:1px solid var(--linea);padding-top:12px;font-size:14px;}
  .top3 .i{font-family:'IBM Plex Mono',monospace;font-size:10px;color:var(--gris);letter-spacing:.1em;margin-right:8px;}
  .rend{font-family:'IBM Plex Mono',monospace;font-size:11px;color:var(--gris);white-space:nowrap;}
  select.mini{width:auto;padding:6px 8px;font-size:12px;font-family:'IBM Plex Mono',monospace;}
  .editorpieza{border:1.5px dashed var(--tinta);border-radius:10px;padding:20px;margin-top:16px;background:var(--crema);}
  .editorpieza .acciones{display:flex;gap:10px;margin-top:14px;}
  @media (max-width:720px){ .fichagrid{grid-template-columns:1fr;} .row.c4,.row.c6{grid-template-columns:1fr;} }
`;

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const FICHA = [
  ["nicho", "Nicho", true],
  ["voz", "Tono / voz del contenido", true],
  ["diferenciador", "Principal diferenciador", true],
  ["historia", "Historia única", true],
  ["preferencias", "Preferencias de contenido y formatos", true],
  ["experiencia", "Experiencia personal: qué le ha funcionado", true],
  ["strategy", "Estrategia del mes", true],
  ["contacto", "Contacto (wa.me / mailto)", false],
  ["notas", "Notas internas", true],
];

export function adminLoginPage() {
  return `${head("Admin · Portal de contenido")}<body>
  <main style="min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:22px;padding:24px;">
    <div style="color:var(--tinta)">${LOGO_SVG}</div>
    <h1 style="font-weight:400;font-size:30px;">Panel interno</h1>
    <form id="f" style="display:flex;gap:10px;width:320px;">
      <input name="code" placeholder="Código de acceso" required autocomplete="off" style="flex:1;padding:12px;border:1px solid var(--linea);border-radius:8px;">
      <button style="padding:12px 16px;border:none;border-radius:8px;background:var(--tinta);color:var(--crema);font-family:'IBM Plex Mono',monospace;font-size:11px;font-weight:600;letter-spacing:.14em;">ENTRAR</button>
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
  return `${head("Admin · Portal de contenido", ADMIN_CSS)}<body>
  <header class="top">
    <div class="brand">${LOGO_SVG}<span>Portal de contenido — panel</span></div>
    <a href="#" id="salir">Salir</a>
  </header>
  <div class="wrap">
    <div id="view"></div>
  </div>
  <script>
  (function(){
    const $ = (s) => document.querySelector(s);
    const esc = ${esc.toString()};
    const STAGE = ${JSON.stringify(STAGE_LABELS)};
    const STATUS = ${JSON.stringify(STATUS_LABELS)};
    const FICHA = ${JSON.stringify(FICHA)};
    const fmtK = (n) => n >= 1000 ? (n/1000).toFixed(1).replace('.', ',') + 'k' : String(n ?? 0);
    const mb = (b) => b ? (b / 1048576).toFixed(1) + ' MB' : '—';
    const S = { view: 'panel', cid: null, D: null, clients: [], drops: [], edit: null };

    async function api(path, opts) {
      const r = await fetch(path, opts);
      if (r.status === 401) { location.href = '/admin'; throw new Error('auth'); }
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || 'Error');
      return d;
    }
    function fb(id, msg, ok) { const el = $(id); if (el) { el.textContent = msg; el.className = 'fb ' + (ok ? 'ok' : 'bad'); } }

    // ================= VISTA PANEL =================
    async function cargarPanel() {
      const d = await api('/api/admin/overview');
      S.clients = d.clients || []; S.drops = d.drops || [];
      renderPanel();
    }
    function renderPanel() {
      $('#view').innerHTML =
        '<h1>Operación diaria</h1><div class="sub">clientes · fichas · planes · estados · métricas · drops</div>' +
        '<section><h2>1 · Clientes y fichas</h2><div id="tclientes" class="mb"></div>' +
          '<div class="row c4">' +
            '<div><label>Nombre</label><input id="c_name" placeholder="Laura Martín"></div>' +
            '<div><label>Email</label><input id="c_email" type="email" placeholder="laura@..."></div>' +
            '<div><label>Código de acceso</label><input id="c_code" placeholder="p. ej. LAURA-DEMO-2026"></div>' +
            '<div><label>Estrategia del mes</label><input id="c_strat" placeholder="Quincena 1 TOF · Quincena 2 BOF"></div></div>' +
          '<p style="margin-top:12px;"><button class="btn" id="c_add">Dar de alta</button></p><div class="fb" id="c_fb"></div></section>' +
        '<section><h2>2 · Plan mensual (guiones)</h2>' +
          '<div class="row c3 mb"><div><label>Cliente</label><select id="p_client"></select></div>' +
          '<div style="grid-column:span 2;"><label>&nbsp;</label><button class="btn sec" id="p_example" type="button">Insertar ejemplo de estructura</button></div></div>' +
          '<textarea id="p_json"></textarea>' +
          '<p style="margin-top:12px;"><button class="btn" id="p_load">Cargar plan</button></p><div class="fb" id="p_fb"></div>' +
          '<p class="hint">UPSERT por (cliente, día). También puedes redactar pieza a pieza dentro de la ficha de cada cliente.</p></section>' +
        '<section><h2>3 · Drops recientes (a producción)</h2><div id="tdrops"></div></section>';
      $('#tclientes').innerHTML = S.clients.length ? '<table><tr><th>Cliente</th><th>Email</th><th>Estrategia</th><th>Piezas</th><th>A editar</th><th></th></tr>' +
        S.clients.map((c) => '<tr><td><button class="linkbtn" data-cid="' + c.id + '">' + esc(c.name) + '</button></td><td>' + esc(c.email) + '</td><td>' + esc(c.strategy) + '</td><td>' + c.pieces_total + '</td><td>' + (c.waiting_edit ? '<b style="color:var(--rojo)">' + c.waiting_edit + '</b>' : '0') + '</td><td><button class="btn sec mini" data-cid="' + c.id + '">Abrir ficha</button></td></tr>').join('') + '</table>'
        : '<p style="color:var(--gris);">Sin clientes aún.</p>';
      document.querySelectorAll('[data-cid]').forEach((b) => b.onclick = () => abrirFicha(Number(b.dataset.cid)));
      $('#p_client').innerHTML = S.clients.map((c) => '<option value="' + c.id + '">' + esc(c.name) + '</option>').join('');
      $('#p_json').placeholder = '[{"day":"2026-10-01","title":"...","stage":"educar","why":"...","bullets":["..."],"script":"...","format":"reel"}]';
      $('#tdrops').innerHTML = S.drops.length ? '<table><tr><th>Fecha</th><th>Cliente</th><th>Pieza</th><th>Fichero</th><th>Tamaño</th></tr>' +
        S.drops.map((a) => '<tr><td>' + esc(a.uploaded_at) + '</td><td>' + esc(a.client_name) + '</td><td>' + esc(a.day) + ' — ' + esc(a.title) + '</td><td class="mono">' + esc(a.filename) + '</td><td>' + mb(a.size) + '</td></tr>').join('') + '</table>'
        : '<p style="color:var(--gris);">Sin vídeos recibidos aún.</p>';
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

    // ================= VISTA FICHA CLIENTE =================
    async function abrirFicha(id) {
      S.view = 'cliente'; S.cid = id; S.edit = null;
      location.hash = 'cliente/' + id;
      const d = await api('/api/admin/client/' + id);
      S.D = d;
      renderCliente();
    }
    function volverPanel() {
      S.view = 'panel'; S.cid = null; S.D = null;
      location.hash = '';
      renderPanel();
    }
    function formFicha() {
      return '<div class="fichagrid">' + FICHA.map(([k, label, ta]) =>
        '<div' + (ta ? '' : '') + '><label>' + label + '</label>' +
        (ta ? '<textarea class="f" id="f_' + k + '" rows="2">' + esc(S.D.client[k]) + '</textarea>'
            : '<input id="f_' + k + '" value="' + esc(S.D.client[k]) + '">') + '</div>').join('') +
        '</div><p style="margin-top:14px;"><button class="btn" id="f_save">Guardar ficha</button>' +
        '<span class="hint" style="margin-left:14px;">Esta ficha alimenta la redacción de los guiones (voz, diferenciador, historia) y la planificación (estrategia del mes).</span></p><div class="fb" id="f_fb"></div>';
    }
    function editorPieza() {
      const p = S.edit === 'new'
        ? { id: null, day: '', title: '', stage: 'educar', why: '', bullets: [], script: '', format: 'reel' }
        : S.D.pieces.find((x) => x.id === S.edit);
      if (!p) return '';
      return '<div class="editorpieza"><div class="row c4 mb">' +
        '<div><label>Día</label><input id="e_day" type="date" value="' + esc(p.day) + '"></div>' +
        '<div><label>Etapa</label><select id="e_stage">' + Object.entries(STAGE).map(([k, v]) => '<option value="' + k + '"' + (p.stage === k ? ' selected' : '') + '>' + v + '</option>').join('') + '</select></div>' +
        '<div><label>Formato</label><input id="e_format" value="' + esc(p.format) + '"></div>' +
        '<div><label>Estado</label><select id="e_status">' + Object.entries(STATUS).map(([k, v]) => '<option value="' + k + '"' + (p.status === k ? ' selected' : '') + '>' + v + '</option>').join('') + '</select></div></div>' +
        '<div class="mb"><label>Título / gancho</label><input id="e_title" value="' + esc(p.title) + '"></div>' +
        '<div class="mb"><label>Para quién lo graba (info justa para mentalizarse)</label><textarea class="f" id="e_why" rows="2">' + esc(p.why) + '</textarea></div>' +
        '<div class="row c3 mb"><div><label>Bullets (uno por línea)</label><textarea id="e_bullets" rows="4">' + esc((p.bullets || []).join('\\n')) + '</textarea></div>' +
        '<div style="grid-column:span 2;"><label>Guión palabra por palabra</label><textarea id="e_script" rows="4">' + esc(p.script) + '</textarea></div></div>' +
        '<div class="acciones"><button class="btn" id="e_save">Guardar pieza</button><button class="btn sec" id="e_cancel">Cancelar</button></div><div class="fb" id="e_fb"></div></div>';
    }
    function renderCliente() {
      const c = S.D.client;
      let contenido;
      if (S.edit !== null) contenido = editorPieza();
      else contenido = '<table><tr><th>Día</th><th>Título</th><th>Etapa</th><th>Estado</th><th>Rendimiento</th><th></th></tr>' +
        S.D.pieces.map((p) => '<tr><td class="mono" style="font-size:12px;white-space:nowrap;">' + esc(p.day) + '</td>' +
          '<td><b>' + esc(p.title) + '</b></td><td>' + (STAGE[p.stage] || esc(p.stage)) + '</td>' +
          '<td><select class="mini" data-st="' + p.id + '">' + Object.entries(STATUS).map(([k, v]) => '<option value="' + k + '"' + (p.status === k ? ' selected' : '') + '>' + v + '</option>').join('') + '</select></td>' +
          '<td class="rend">' + (p.metrics ? fmtK(p.metrics.views) + ' vistas · ' + fmtK(p.metrics.likes) + ' likes · ' + fmtK(p.metrics.reach) + ' alc.' : '—') + '</td>' +
          '<td><button class="btn sec mini" data-ed="' + p.id + '">Editar</button></td></tr>').join('') + '</table>' +
        '<p style="margin-top:14px;"><button class="btn" id="nueva">+ Nueva pieza</button></p>';
      $('#view').innerHTML =
        '<button class="volver" id="btnvolver">← Volver al panel</button>' +
        '<div class="cabeceracliente"><div class="n">' + esc(c.name) + '</div>' +
        '<div class="m">' + esc(c.email) + ' · ' + esc(c.slug) + '</div></div>' +
        '<section><h2>Ficha de onboarding</h2>' + formFicha() + '</section>' +
        '<section><h2>Rendimiento</h2><div class="totales">' +
          '<div class="t"><div class="n">' + fmtK(S.D.totales.vistas) + '</div><div class="k">vistas</div></div>' +
          '<div class="t"><div class="n">' + fmtK(S.D.totales.alcance) + '</div><div class="k">alcance</div></div>' +
          '<div class="t"><div class="n">' + fmtK(S.D.totales.likes) + '</div><div class="k">likes</div></div>' +
          '<div class="t"><div class="n">' + fmtK(S.D.totales.compartidos) + '</div><div class="k">compartidos</div></div></div>' +
          '<div class="top3"><b style="font-family:&quot;IBM Plex Mono&quot;,monospace;font-size:10px;letter-spacing:.14em;color:var(--gris);">TOP 3</b><br>' +
          (S.D.top.length ? S.D.top.map((p, i) => '<span class="i">' + (i + 1) + 'º</span>' + esc(p.day) + ' — ' + esc(p.title) + ' <span style="color:var(--gris);">(' + fmtK(p.views) + ' vistas)</span>').join('<br>') : '<span style="color:var(--gris);">Sin publicaciones con datos aún.</span>') + '</div></section>' +
        '<section><h2>Contenido (redacción y estados)</h2>' + contenido + '</section>';
      $('#btnvolver').onclick = volverPanel;
      document.querySelectorAll('textarea.f').forEach((t) => {
        const crecer = () => { t.style.height = 'auto'; t.style.height = (t.scrollHeight + 2) + 'px'; };
        crecer(); t.addEventListener('input', crecer);
      });
      $('#f_save').onclick = async () => {
        const body = {};
        FICHA.forEach(([k]) => { body[k] = $('#f_' + k).value; });
        try {
          await api('/api/admin/client/' + S.cid, {method:'PATCH', headers:{'content-type':'application/json'}, body: JSON.stringify(body)});
          fb('#f_fb', 'Ficha guardada', true);
        } catch (e) { fb('#f_fb', e.message, false); }
      };
      document.querySelectorAll('[data-st]').forEach((sel) => sel.onchange = async () => {
        try {
          await api('/api/admin/pieces/' + sel.dataset.st, {method:'PATCH', headers:{'content-type':'application/json'}, body: JSON.stringify({status: sel.value})});
          toastless(); fb('#f_fb', 'Estado actualizado (' + STATUS[sel.value] + ')', true);
        } catch (e) { fb('#f_fb', e.message, false); }
      });
      document.querySelectorAll('[data-ed]').forEach((b) => b.onclick = () => { S.edit = Number(b.dataset.ed); renderCliente(); });
      const nueva = $('#nueva'); if (nueva) nueva.onclick = () => { S.edit = 'new'; renderCliente(); };
      const cancel = $('#e_cancel'); if (cancel) cancel.onclick = () => { S.edit = null; renderCliente(); };
      const guardar = $('#e_save');
      if (guardar) guardar.onclick = async () => {
        const body = {
          day: $('#e_day').value, title: $('#e_title').value, stage: $('#e_stage').value,
          format: $('#e_format').value, why: $('#e_why').value, script: $('#e_script').value,
          status: $('#e_status').value,
          bullets: $('#e_bullets').value.split(/\\n+/).map((s) => s.trim()).filter(Boolean),
        };
        if (!body.day || !body.title) { fb('#e_fb', 'Día y título obligatorios', false); return; }
        try {
          if (S.edit === 'new') {
            await api('/api/admin/pieces', {method:'POST', headers:{'content-type':'application/json'},
              body: JSON.stringify({client_id: S.cid, pieces: [body]})});
          } else {
            await api('/api/admin/pieces/' + S.edit, {method:'PATCH', headers:{'content-type':'application/json'}, body: JSON.stringify(body)});
          }
          fb('#e_fb', 'Pieza guardada', true);
          S.edit = null;
          const d = await api('/api/admin/client/' + S.cid); S.D = d; renderCliente();
        } catch (e) { fb('#e_fb', e.message, false); }
      };
    }
    function toastless() {}

    // ================= ROUTER =================
    function route() {
      const m = (location.hash || '').match(/#cliente\\/(\\d+)/);
      if (m) { if (S.cid !== Number(m[1]) || !S.D) abrirFicha(Number(m[1])); }
      else if (S.view !== 'panel') { S.view = 'panel'; S.cid = null; S.D = null; renderPanel(); }
    }
    window.addEventListener('hashchange', route);
    $('#salir').onclick = async (e) => { e.preventDefault(); await fetch('/api/logout', {method:'POST'}); location.href = '/admin'; };

    cargarPanel().then(route).catch((e) => { $('#view').innerHTML = '<div class="fb bad" style="margin-top:20px;">Error cargando el panel: ' + esc(e.message) + '</div>'; });
  })();
  </script></body></html>`;
}
