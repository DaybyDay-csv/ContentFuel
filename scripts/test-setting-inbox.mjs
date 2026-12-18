import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { encolarSetting, procesarSettingInbox } from '../src/setting-inbox.js';

function fixture() {
  const sql = new DatabaseSync(':memory:');
  sql.exec(`
    CREATE TABLE _migraciones(fichero TEXT PRIMARY KEY);
    CREATE TABLE app_config(key TEXT PRIMARY KEY,value TEXT);
    CREATE TABLE setting_flujos(id INTEGER PRIMARY KEY,client_id INTEGER,campana_id INTEGER,estado TEXT,setting_on INTEGER,modo TEXT,arbol TEXT DEFAULT '{}');
    CREATE TABLE campanas(id INTEGER PRIMARY KEY,estado TEXT,autoenvio INTEGER);
    CREATE TABLE campana_interacciones(id INTEGER PRIMARY KEY,client_id INTEGER,campana_id INTEGER,igsid TEXT,ig_username TEXT,apertura_enviada INTEGER DEFAULT 1,entregado_at TEXT);
    CREATE TABLE dm_mensajes(mid TEXT PRIMARY KEY,direccion TEXT,created_at TEXT DEFAULT (datetime('now')));
    CREATE TABLE setting_conversaciones(id INTEGER PRIMARY KEY,flujo_id INTEGER,campana_id INTEGER,interaccion_id INTEGER,ig_username TEXT,igsid TEXT,nodo_id TEXT,datos TEXT,estado TEXT,ultima_actividad TEXT);
    CREATE TABLE setting_mensajes(id INTEGER PRIMARY KEY,conversacion_id INTEGER,direccion TEXT,texto TEXT,nodo_id TEXT,origen TEXT,confianza REAL,fallback INTEGER,enviado INTEGER DEFAULT 0);
    INSERT INTO app_config VALUES ('setting_on','1'),('dm_enabled','0');
    INSERT INTO setting_flujos(id,client_id,campana_id,estado,setting_on,modo) VALUES (1,10,20,'activo',1,'copiloto');
    INSERT INTO campanas VALUES (20,'activa',1);
    INSERT INTO campana_interacciones(id,client_id,campana_id,igsid,ig_username) VALUES (30,10,20,'40','test');
    INSERT INTO dm_mensajes(mid,direccion) VALUES ('m1','in'),('m2','in'),('m3','in');
  `);
  sql.exec(readFileSync(new URL('../migrations/0008_setting_inbox.sql', import.meta.url),'utf8'));
  const db = { prepare(query) {
    let args = [];
    return {
      bind(...a) { args = a; return this; },
      async first() { return sql.prepare(query).get(...args) || null; },
      async all() { return { results: sql.prepare(query).all(...args) }; },
      async run() { const r = sql.prepare(query).run(...args); return {meta:{changes:Number(r.changes),last_row_id:Number(r.lastInsertRowid)}}; }
    };
  }};
  const inter = {id:30,client_id:10,campana_id:20};
  const sent = [];
  const deps = {
    vars: async (_db,_env,_f,id) => ({enlace:'https://example.test/l/x?d='+id}),
    reply: async (_env,_f,_n,_h,_text,_d,v) => ({reply:v.enlace,nodo:'objetivo',datos:{},confianza:0.9}),
    send: async (...args) => { sent.push(args); return {ok:true}; }
  };
  return {sql,db,inter,deps,sent};
}

test('Meta duplicado genera un solo borrador con el enlace de su interacción', async () => {
  const {sql,db,inter,deps,sent}=fixture();
  await encolarSetting(db,inter,'m1','Sí');
  await encolarSetting(db,inter,'m1','Sí');
  await procesarSettingInbox(db,{},deps);
  await procesarSettingInbox(db,{},deps);
  assert.equal(sql.prepare('SELECT count(*) n FROM setting_inbox').get().n,1);
  assert.equal(sql.prepare("SELECT estado FROM setting_inbox").get().estado,'borrador');
  assert.equal(sql.prepare("SELECT texto FROM setting_mensajes WHERE direccion='out'").get().texto,'https://example.test/l/x?d=30');
  assert.equal(sent.length,0);
});
test('auto exige permiso global y campaña; respeta el flujo pausado', async () => {
  const {sql,db,inter,deps,sent}=fixture();
  sql.exec("UPDATE setting_flujos SET modo='auto'");
  await encolarSetting(db,inter,'m1','Sí');
  await procesarSettingInbox(db,{},deps);
  assert.equal(sent.length,0);
  sql.exec("UPDATE app_config SET value='1' WHERE key='dm_enabled'");
  await encolarSetting(db,inter,'m2','Gracias');
  await procesarSettingInbox(db,{},deps);
  assert.equal(sent.length,1);
  await encolarSetting(db,inter,'m3','Hola');
  sql.exec("UPDATE setting_flujos SET estado='pausado'");
  await procesarSettingInbox(db,{},deps);
  assert.equal(sent.length,1);
  assert.equal(sql.prepare("SELECT estado FROM setting_inbox WHERE mid='m3'").get().estado,'revision');
});
test('dos flujos activos requieren revisión', async () => {
  const {sql,db,inter,deps,sent}=fixture();
  sql.exec("INSERT INTO setting_flujos(id,client_id,campana_id,estado,setting_on,modo) VALUES (2,10,20,'activo',1,'auto')");
  await encolarSetting(db,inter,'m1','Sí');
  await procesarSettingInbox(db,{},deps);
  assert.equal(sql.prepare('SELECT estado FROM setting_inbox').get().estado,'revision');
  assert.equal(sent.length,0);
});


test('una campaña con setting pausado, borrador o apagado no cae al envío antiguo', async () => {
  for (const [estado, on] of [['pausado', 1], ['borrador', 1], ['activo', 0]]) {
    const {sql,db,inter,deps,sent}=fixture();
    sql.prepare('UPDATE setting_flujos SET estado=?,setting_on=?').run(estado,on);
    assert.equal(await encolarSetting(db,inter,'m1','Sí'),true);
    await procesarSettingInbox(db,{},deps);
    assert.equal(sql.prepare('SELECT estado FROM setting_inbox').get().estado,'revision');
    assert.equal(sent.length,0);
    sql.close();
  }
});
test('sin flujo asociado se conserva el comportamiento de campaña antigua', async () => {
  const {sql,db,inter}=fixture();
  sql.exec('DELETE FROM setting_flujos');
  assert.equal(await encolarSetting(db,inter,'m1','Sí'),false);
  assert.equal(sql.prepare('SELECT count(*) n FROM setting_inbox').get().n,0);
  sql.close();
});
