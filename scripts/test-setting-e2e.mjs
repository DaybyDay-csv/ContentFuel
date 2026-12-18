import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readdirSync, readFileSync } from 'node:fs';
import worker from '../src/worker.js';

test('Webhook firmado, campaña, setting, enlace y registro del recurso', async () => {
  const sql = new DatabaseSync(':memory:');
  for (const f of readdirSync(new URL('../migrations/', import.meta.url)).filter(x=>x.endsWith('.sql')).sort())
    sql.exec(readFileSync(new URL('../migrations/'+f, import.meta.url),'utf8'));
  sql.exec(`
    INSERT INTO clients(id,name,slug,email,code_hash) VALUES(1,'ContentFuel','cf','test@example.test','test');
    INSERT INTO social_accounts(client_id,ig_user_id,token_enc) VALUES(1,'100','test');
    INSERT INTO magnets(id,client_id,slug,nombre,tipo,url_externa) VALUES(1,1,'testmag','Guía','link','https://content-fuel.com/guia-mes');
    INSERT INTO links(id,slug,client_id,video_ref,kw,destino,final_url) VALUES(1,'testlink',1,'video','GUIA','https://content-fuel.com/m/testmag','https://content-fuel.com/m/testmag?utm_campaign=guia&utm_content=video');
    INSERT INTO campanas(id,client_id,keyword,magnet_id,link_id) VALUES(1,1,'GUIA',1,1);
    INSERT INTO setting_flujos(id,client_id,campana_id,nombre,arbol,estado,modo) VALUES(1,1,1,'Guía','{"nodos":[{"id":"saludo","guia":"Aquí tienes [ENLACE]","ramas":[]}]}','activo','copiloto');
    INSERT OR REPLACE INTO app_config(key,value) VALUES('setting_on','1'),('dm_enabled','0');
  `);
  const DB = {prepare(query) { let args=[]; return {
    bind(...a) {args=a;return this;},
    async first(){return sql.prepare(query).get(...args)||null;},
    async all(){return {results:sql.prepare(query).all(...args)};},
    async run(){const r=sql.prepare(query).run(...args);return {meta:{changes:Number(r.changes),last_row_id:Number(r.lastInsertRowid)}};}
  };}};
  const env={DB,PUBLIC_BASE:'https://content-fuel.com',META_APP_SECRET:'test-secret',N8N_KEY:'test-key',LLM_API_KEY:'test-model'};
  const pending=[];
  const ctx={waitUntil(p){pending.push(p.catch(()=>{}));}};
  const orig=globalThis.fetch;
  globalThis.fetch=async (url) => {
    assert.match(String(url),/^https:\/\/api\.deepseek\.com\//);
    return Response.json({choices:[{message:{content:JSON.stringify({reply:'Aquí tienes la guía',nodo:'saludo',rama:'',datos:{},confianza:0.9})}}]});
  };
  const call=(path,init)=>worker.fetch(new Request('https://content-fuel.com'+path,init),env,ctx);
  const signed=async payload=>{
    const body=JSON.stringify(payload);
    const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(env.META_APP_SECRET),{name:'HMAC',hash:'SHA-256'},false,['sign']);
    const sig=[...new Uint8Array(await crypto.subtle.sign('HMAC',key,new TextEncoder().encode(body)))].map(b=>b.toString(16).padStart(2,'0')).join('');
    return call('/api/meta',{method:'POST',headers:{'X-Hub-Signature-256':'sha256='+sig},body});
  };
  try {
    const comment={object:'instagram',entry:[{id:'100',changes:[{field:'comments',value:{id:'comment1',from:{id:'200',username:'lead'},media:{id:'video1'},text:'Quiero GUIA'}}]}]};
    assert.equal((await call('/api/meta',{method:'POST',body:JSON.stringify(comment)})).status,401);
    assert.equal((await signed(comment)).status,200);
    await signed(comment);
    assert.equal(sql.prepare('SELECT count(*) n FROM campana_interacciones').get().n,1);
    sql.exec("UPDATE campana_interacciones SET igsid='200',apertura_enviada=1,estado='pendiente'");
    const dm={object:'instagram',entry:[{id:'100',messaging:[{sender:{id:'200'},message:{mid:'mid1',text:'Sí, gracias'}}]}]};
    await signed(dm); await signed(dm);
    const cron=await call('/api/hooks/dm-run',{method:'POST',headers:{'x-api-key':'test-key'}});
    assert.equal(cron.status,200,await cron.clone().text());
    assert.equal(sql.prepare('SELECT estado FROM setting_inbox').get().estado,'borrador');
    const draft=sql.prepare("SELECT texto FROM setting_mensajes WHERE direccion='out'").get().texto;
    assert.match(draft,/\/l\/testlink\?d=1/);
    const redirect=await call('/l/testlink?d=1');
    const target=new URL(redirect.headers.get('location'));
    assert.equal(target.searchParams.get('del'),'1');
    assert.equal((await call(target.pathname+target.search)).status,200);
    const download=await call('/api/m/descarga',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({slug:'testmag',email:'lead@example.test',del:1,utm_campaign:'guia',utm_content:'video'})});
    assert.equal(download.status,200,await download.clone().text());
    assert.equal(sql.prepare('SELECT interaccion_id FROM magnet_leads').get().interaccion_id,1);
    assert.equal(sql.prepare('SELECT count(*) n FROM leads').get().n,1);
    // Pausar el flujo NO debe reencolar la entrega de la campaña antigua.
    sql.exec("UPDATE setting_flujos SET estado='pausado'; UPDATE campanas SET autoenvio=1");
    const dmPausado={object:'instagram',entry:[{id:'100',messaging:[{sender:{id:'200'},message:{mid:'mid2',text:'¿Otra pregunta?'}}]}]};
    assert.equal((await signed(dmPausado)).status,200);
    assert.equal(sql.prepare("SELECT estado FROM setting_inbox WHERE mid='mid2'").get().estado,'revision');
    assert.equal(sql.prepare('SELECT estado FROM campana_interacciones WHERE id=1').get().estado,'pendiente');
    await Promise.all(pending);
  } finally {globalThis.fetch=orig;sql.close();}
});
