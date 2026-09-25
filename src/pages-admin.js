// pages-admin.js — Panel interno: clientes · plan mensual · estados · métricas · drops
import { head, LOGO_SVG, STAGE_LABELS, STATUS_LABELS } from "./brand.js";

const ADMIN_CSS = `
  body{min-height:100vh;}
  .wrap{max-width:1000px;margin:0 auto;padding:36px 24px 90px;}
  header.top{max-width:1000px;margin:0 auto;padding:22px 24px 0;display:flex;align-items:center;gap:12px;}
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
  textarea{font-family:'IBM Plex Mono',monospace;font-size:12.5px;line-height:1.55;min-height:190px;}
  .row{display:grid;gap:12px;}
  .row.c4{grid-template-columns:1fr 1fr 1fr 1.4fr;}
  .row.c3{grid-template-columns:1fr 1fr 1fr;}
  .row.c6{grid-template-columns:1.4fr repeat(5,1fr);}
  .btn{padding:11px 18px;border:none;border-radius:8px;background:var(--tinta);color:var(--crema);font-family:'IBM Plex Mono',monospace;font-size:11.5px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;}
  .btn.sec{background:transparent;color:var(--tinta);border:1px solid var(--tinta);}
  .fb{font-family:'IBM Plex Mono',monospace;font-size:12px;margin-top:10px;min-height:16px;}
  .fb.ok{color:#2E6B4F;} .fb.bad{color:var(--rojo);}
  .hint{font-family:'IBM Plex Mono',monospace;font-size:10.5px;color:var(--gris-suave);margin-top:8px;letter-spacing:.04em;}
  .mb{margin-bottom:14px;}
`;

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
    <h1>Operación diaria</h1>
    <div class="sub">clientes · planes · estados · métricas · drops</div>

    <section>
      <h2>1 · Clientes</h2>
      <div id="tclientes" class="mb"></div>
      <div class="row c4">
        <div><label>Nombre</label><input id="c_name" placeholder="Laura Martín"></div>
        <div><label>Email</label><input id="c_email" type="email" placeholder="laura@..."></div>
        <div><label>Código de acceso</label><input id="c_code" placeholder="p. ej. LAURA-DEMO-2026"></div>
        <div><label>Estrategia del mes</label><input id="c_strat" placeholder="Quincena 1 TOF · Quincena 2 BOF"></div>
      </div>
      <p style="margin-top:12px;"><button class="btn" id="c_add">Dar de alta</button></p>
      <div class="fb" id="c_fb"></div>
    </section>

    <section>
      <h2>2 · Plan mensual (guiones)</h2>
      <div class="row c3 mb">
        <div><label>Cliente</label><select id="p_client"></select></div>
        <div style="grid-column:span 2;"><label>&nbsp;</label>
          <button class="btn sec" id="p_example" type="button">Insertar ejemplo de estructura</button></div>
      </div>
      <textarea id="p_json" placeholder='[{"day":"2026-10-01","title":"...","stage":"educar","why":"...","bullets":["..."],"script":"...","format":"reel"}]'></textarea>
      <p style="margin-top:12px;"><button class="btn" id="p_load">Cargar plan</button></p>
      <div class="fb" id="p_fb"></div>
      <p class="hint">UPSERT por (cliente, día): recargar un día lo sustituye. Stage ∈ educar · entretener · conectar · convertir.</p>
    </section>

    <section>
      <h2>3 · Estados</h2>
      <div class="row c3">
        <div><label>ID de pieza</label><input id="s_id" placeholder="12"></div>
        <div><label>Estado</label><select id="s_status">
          ${Object.entries(STATUS_LABELS).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}
        </select></div>
        <div><label>&nbsp;</label><button class="btn" id="s_set">Actualizar</button></div>
      </div>
      <div class="fb" id="s_fb"></div>
      <p class="hint">Flujo: GRABADO (al soltar el cliente) → EN EDICIÓN → PROGRAMADO → PUBLICADO.</p>
    </section>

    <section>
      <h2>4 · Métricas</h2>
      <div class="row c6">
        <div><label>ID de pieza</label><input id="m_id" placeholder="1"></div>
        <div><label>Vistas</label><input id="m_views" type="number" value="0"></div>
        <div><label>Likes</label><input id="m_likes" type="number" value="0"></div>
        <div><label>Comentarios</label><input id="m_comments" type="number" value="0"></div>
        <div><label>Compartidos</label><input id="m_shares" type="number" value="0"></div>
        <div><label>Alcance</label><input id="m_reach" type="number" value="0"></div>
      </div>
      <p style="margin-top:12px;"><button class="btn" id="m_save">Guardar métricas</button></p>
      <div class="fb" id="m_fb"></div>
      <p class="hint">Guardar métricas marca la pieza como PUBLICADO y alimenta la pestaña ANÁLISIS del cliente.</p>
    </section>

    <section>
      <h2>5 · Drops recientes (a producción)</h2>
      <div id="tdrops"></div>
    </section>
  </div>
  <script>
  (function(){
    const $ = (s) => document.querySelector(s);
    const esc = (s) => String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
    const STATUS = ${JSON.stringify(STATUS_LABELS)};
    const S = { clients: [], drops: [] };

    async function api(path, opts) {
      const r = await fetch(path, opts);
      if (r.status === 401) { location.href = '/admin'; throw new Error('auth'); }
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || 'Error');
      return d;
    }
    function fb(id, msg, ok) { const el = $(id); el.textContent = msg; el.className = 'fb ' + (ok ? 'ok' : 'bad'); }
    const mb = (b) => b ? (b / 1048576).toFixed(1) + ' MB' : '—';

    async function cargar() {
      const d = await api('/api/admin/overview');
      S.clients = d.clients || []; S.drops = d.drops || [];
      $('#tclientes').innerHTML = S.clients.length ? '<table><tr><th>Cliente</th><th>Email</th><th>Slug</th><th>Estrategia</th><th>Piezas</th><th>A editar</th></tr>' +
        S.clients.map((c) => '<tr><td><b>' + esc(c.name) + '</b></td><td>' + esc(c.email) + '</td><td>' + esc(c.slug) + '</td><td>' + esc(c.strategy) + '</td><td>' + c.pieces_total + '</td><td>' + (c.waiting_edit ? '<b style="color:var(--rojo)">' + c.waiting_edit + '</b>' : '0') + '</td></tr>').join('') + '</table>'
        : '<p style="color:var(--gris);">Sin clientes aún.</p>';
      $('#p_client').innerHTML = S.clients.map((c) => '<option value="' + c.id + '">' + esc(c.name) + '</option>').join('');
      $('#tdrops').innerHTML = S.drops.length ? '<table><tr><th>Fecha</th><th>Cliente</th><th>Pieza</th><th>Fichero</th><th>Tamaño</th></tr>' +
        S.drops.map((a) => '<tr><td>' + esc(a.uploaded_at) + '</td><td>' + esc(a.client_name) + '</td><td>' + esc(a.day) + ' — ' + esc(a.title) + '</td><td class="mono">' + esc(a.filename) + '</td><td>' + mb(a.size) + '</td></tr>').join('') + '</table>'
        : '<p style="color:var(--gris);">Sin vídeos recibidos aún.</p>';
    }

    $('#c_add').onclick = async () => {
      try {
        const r = await api('/api/admin/clients', {method:'POST', headers:{'content-type':'application/json'},
          body: JSON.stringify({name: $('#c_name').value, email: $('#c_email').value, code: $('#c_code').value, strategy: $('#c_strat').value})});
        fb('#c_fb', 'Cliente creado: id ' + r.id + ' (slug ' + r.slug + ')', true);
        cargar();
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

    $('#s_set').onclick = async () => {
      try {
        await api('/api/admin/pieces/' + Number($('#s_id').value), {method:'PATCH', headers:{'content-type':'application/json'},
          body: JSON.stringify({status: $('#s_status').value})});
        fb('#s_fb', 'Estado actualizado a ' + STATUS[$('#s_status').value], true);
      } catch (e) { fb('#s_fb', e.message, false); }
    };

    $('#m_save').onclick = async () => {
      try {
        await api('/api/admin/metrics', {method:'POST', headers:{'content-type':'application/json'},
          body: JSON.stringify({piece_id: Number($('#m_id').value), views: +$('#m_views').value, likes: +$('#m_likes').value,
            comments: +$('#m_comments').value, shares: +$('#m_shares').value, reach: +$('#m_reach').value})});
        fb('#m_fb', 'Métricas guardadas — pieza marcada como PUBLICADO', true);
      } catch (e) { fb('#m_fb', e.message, false); }
    };

    $('#salir').onclick = async (e) => { e.preventDefault(); await fetch('/api/logout', {method:'POST'}); location.href = '/admin'; };
    cargar().catch(() => {});
  })();
  </script></body></html>`;
}
