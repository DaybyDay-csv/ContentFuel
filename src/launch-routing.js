// Isolate ContentFuel launch routing from campaigns belonging to other clients.
export async function launchCampaign(db, campanaId) {
  return await db.prepare('SELECT 1 AS scoped FROM contentfuel_launch WHERE campana_id=? LIMIT 1')
    .bind(campanaId).first().catch(e => {
      if (/no such table.*contentfuel_launch/i.test(String(e))) return null;
      throw e;
    });
}
export async function launchResource(db, clientId, campanaId, mediaRef) {
  if (!mediaRef || !campanaId) return null;
  return await db.prepare(
    `SELECT q.video_ref,q.link_id,q.magnet_id,q.flujo_id,q.promesa,l.slug AS link_slug,m.nombre AS magnet_nombre
     FROM contentfuel_launch q JOIN links l ON l.id=q.link_id AND l.client_id=q.client_id
     JOIN magnets m ON m.id=q.magnet_id AND m.client_id=q.client_id
     WHERE q.client_id=? AND q.campana_id=? AND q.media_ref=? AND q.estado='publicado'`
  ).bind(clientId, campanaId, String(mediaRef)).first().catch(e => {
    if (/no such table.*contentfuel_launch/i.test(String(e))) return null;
    throw e;
  });
}
export async function launchInteraction(db, interaccionId) {
  if (!interaccionId) return null;
  const i = await db.prepare('SELECT client_id,campana_id,media_ref FROM campana_interacciones WHERE id=?')
    .bind(interaccionId).first();
  return i ? launchResource(db,i.client_id,i.campana_id,i.media_ref) : null;
}
