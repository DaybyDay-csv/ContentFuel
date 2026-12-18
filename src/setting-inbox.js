// La entrada de Meta se guarda antes de ejecutar el modelo. Los borradores se ven en el panel.
export async function encolarSetting(db, inter, mid, texto) {
  const { results } = await db.prepare(
    `SELECT id, estado, setting_on FROM setting_flujos WHERE campana_id = ? AND client_id = ?
       ORDER BY CASE WHEN estado = 'activo' AND setting_on = 1 THEN 0 ELSE 1 END, id LIMIT 2`
  ).bind(inter.campana_id, inter.client_id).all();
  // Solo las campañas SIN un flujo asociado conservan la entrega antigua.
  // Un flujo configurado pero pausado o apagado debe bloquear ese fallback.
  if (!results?.length) return false;
  const activos = results.filter(f => f.estado === 'activo' && f.setting_on === 1);
  const cfg = await db.prepare("SELECT value FROM app_config WHERE key = 'setting_on'").first();
  const flujo = activos[0] || results[0];
  const error = activos.length > 1 ? 'Varios flujos activos para la campaña'
    : !activos.length ? 'Flujo en borrador, pausado o apagado'
    : cfg?.value !== '1' ? 'Setting global apagado' : '';
  await db.prepare(
    `INSERT OR IGNORE INTO setting_inbox (mid, interaccion_id, flujo_id, texto, estado, error)
     VALUES (?,?,?,?,?,?)`
  ).bind(mid, inter.id, flujo.id, texto, error ? 'revision' : 'pendiente', error).run();
  return true;
}

export async function procesarSettingInbox(db, env, deps) {
  const { results } = await db.prepare(
    `SELECT q.mid FROM setting_inbox q WHERE q.estado = 'pendiente'
       AND NOT EXISTS (SELECT 1 FROM setting_inbox p WHERE p.interaccion_id = q.interaccion_id
         AND (p.estado = 'procesando' OR (p.estado = 'pendiente' AND p.rowid < q.rowid)))
       ORDER BY q.rowid LIMIT 20`
  ).all();
  let procesados = 0;
  for (const q of results || []) {
    const claim = await db.prepare(
      "UPDATE setting_inbox SET estado='procesando', updated_at=datetime('now') WHERE mid=? AND estado='pendiente'"
    ).bind(q.mid).run();
    if (!claim.meta?.changes) continue;
    const finish = async (estado, error = '', mensajeId = null) => db.prepare(
      "UPDATE setting_inbox SET estado=?, error=?, mensaje_id=?, updated_at=datetime('now') WHERE mid=?"
    ).bind(estado, error, mensajeId, q.mid).run();
    try {
      const row = await db.prepare(
        `SELECT q.texto, q.interaccion_id, f.*, i.igsid, i.ig_username, i.client_id AS inter_client,
          i.campana_id AS inter_campana, i.apertura_enviada, i.entregado_at, c.estado AS camp_estado, c.autoenvio
         FROM setting_inbox q JOIN setting_flujos f ON f.id=q.flujo_id
         JOIN campana_interacciones i ON i.id=q.interaccion_id
         JOIN campanas c ON c.id=i.campana_id WHERE q.mid=?`
      ).bind(q.mid).first();
      const on = await db.prepare("SELECT value FROM app_config WHERE key='setting_on'").first();
      if (!row || on?.value !== '1' || row.estado !== 'activo' || !row.setting_on ||
          row.camp_estado !== 'activa' || row.client_id !== row.inter_client ||
          row.campana_id !== row.inter_campana) {
        await finish('revision', 'Flujo o campaña no disponibles'); continue;
      }
      let conv = await db.prepare(
        "SELECT * FROM setting_conversaciones WHERE flujo_id=? AND interaccion_id=? ORDER BY id DESC LIMIT 1"
      ).bind(row.id, row.interaccion_id).first();
      if (!conv) {
        const c = await db.prepare(
          "INSERT INTO setting_conversaciones (flujo_id,campana_id,interaccion_id,ig_username,igsid,nodo_id,datos,estado) VALUES (?,?,?,?,?,?,'{}','abierta')"
        ).bind(row.id, row.campana_id, row.interaccion_id, row.ig_username || '', row.igsid || '', 'saludo').run();
        conv = await db.prepare("SELECT * FROM setting_conversaciones WHERE id=?").bind(c.meta.last_row_id).first();
      }
      if (conv.estado !== 'abierta') { await finish('revision', 'Conversación cerrada o derivada'); continue; }
      const hist = (await db.prepare(
        "SELECT direccion,texto FROM setting_mensajes WHERE conversacion_id=? ORDER BY id"
      ).bind(conv.id).all()).results || [];
      await db.prepare(
        "INSERT INTO setting_mensajes (conversacion_id,direccion,texto,nodo_id,origen) VALUES (?,'in',?,?,'meta')"
      ).bind(conv.id, row.texto, conv.nodo_id).run();
      const vars = await deps.vars(db, env, row, row.interaccion_id);
      const cfg = await db.prepare("SELECT value FROM app_config WHERE key='setting_precios'").first();
      let datos = {};
      try { datos = JSON.parse(conv.datos || '{}'); } catch (_) {}
      const primeraEntrega = !hist.length && row.apertura_enviada && !row.entregado_at;
      const contexto = primeraEntrega
        ? { ...row, contexto: (row.contexto || '') + ' El lead responde a la apertura. Si acepta el recurso, entrégalo ahora con [ENLACE] y haz una sola pregunta del flujo. Si rechaza, cierra sin enviar el enlace.' }
        : row;
      const r = await deps.reply(env, contexto, conv.nodo_id || 'saludo', hist, row.texto, datos, vars, cfg?.value);
      if (r.error || !r.reply) { await finish('revision', String(r.error || 'Respuesta vacía').slice(0,200)); continue; }
      let raiz = '';
      try { raiz = JSON.parse(row.arbol).nodos.find(n => n.id === 'saludo')?.guia || ''; } catch (_) {}
      if (primeraEntrega && /\[ENLACE\]/i.test(raiz) && vars.enlace && !['cierre_suave','nutrir','derivar','sin_respuesta'].includes(r.nodo) &&
          !r.reply.includes(vars.enlace)) {
        // El enlace se incorpora antes de guardar el borrador o enviarlo.
        r.reply = r.reply.slice(0, 800) + '\n' + vars.enlace;
      }
      const msg = await db.prepare(
        "INSERT INTO setting_mensajes (conversacion_id,direccion,texto,nodo_id,origen,confianza,fallback) VALUES (?,'out',?,?,'llm',?,?)"
      ).bind(conv.id, r.reply, r.nodo, r.confianza || 0, r.fallback ? 1 : 0).run();
      await db.prepare(
        "UPDATE setting_conversaciones SET nodo_id=?,datos=?,estado=?,ultima_actividad=datetime('now') WHERE id=?"
      ).bind(r.nodo, JSON.stringify(r.datos || {}), r.nodo === 'derivar' ? 'derivada' : 'abierta', conv.id).run();
      const dm = await db.prepare("SELECT value FROM app_config WHERE key='dm_enabled'").first();
      const reciente = await db.prepare(
        "SELECT 1 FROM dm_mensajes WHERE mid=? AND direccion='in' AND created_at > datetime('now','-24 hours')"
      ).bind(q.mid).first();
      const permiso = await db.prepare(
        `SELECT 1 FROM setting_flujos f JOIN campanas c ON c.id=f.campana_id
         JOIN app_config a ON a.key='setting_on'
         WHERE f.id=? AND f.estado='activo' AND f.setting_on=1 AND f.modo='auto'
           AND c.estado='activa' AND c.autoenvio=1 AND a.value='1'`
      ).bind(row.id).first();
      if (permiso && row.modo === 'auto' && row.autoenvio && dm?.value === '1' && reciente &&
          row.igsid && !r.fallback && r.nodo !== 'derivar') {
        // Si el envío falla o el proceso se interrumpe, se revisa antes de repetirlo.
        const sent = await deps.send(db, env, row.client_id, row.igsid, r.reply);
        if (!sent.ok) { await finish('revision', String(sent.error || 'Envío no confirmado').slice(0,200), msg.meta.last_row_id); continue; }
        await db.prepare("UPDATE setting_mensajes SET enviado=1 WHERE id=?").bind(msg.meta.last_row_id).run();
        await finish('enviado', '', msg.meta.last_row_id);
      } else {
        await finish('borrador', '', msg.meta.last_row_id);
      }
      procesados++;
    } catch (e) {
      await finish('revision', String(e?.message || e).slice(0,200));
    }
  }
  return { procesados };
}
