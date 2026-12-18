// Formularios y Worker reales con SQLite en memoria; sin red ni servicios externos.
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync } from 'node:fs';
import vm from 'node:vm';
import worker from '../src/worker.js';
import { guiaPage, vslLlamada } from '../src/pages-funnel.js';

const sql = new DatabaseSync(':memory:');
for (const file of readdirSync(new URL('../migrations/', import.meta.url)).filter(f => /^\d+.*\.sql$/.test(f)).sort()) {
  sql.exec(readFileSync(new URL('../migrations/' + file, import.meta.url), 'utf8'));
}
const DB = { prepare(query) { return { bind(...args) { return {
  async first() { return sql.prepare(query).get(...args); },
  async run() { const r = sql.prepare(query).run(...args); return { meta: { last_row_id: Number(r.lastInsertRowid) } }; },
}; } }; } };
const env = { DB, PUBLIC_BASE: 'https://content-fuel.com' };

for (const [origin, html] of [['guia', guiaPage()], ['llamada', vslLlamada('')]]) {
  let submit;
  const btn = {};
  const form = { querySelector: () => btn, addEventListener: (_, fn) => { submit = fn; } };
  const msg = {};
  const location = { search: '?utm_source=instagram&utm_medium=organic&utm_campaign=lanzamiento&utm_content=reel1', href: '' };
  const values = { nombre: 'Persona Prueba', marca: 'Marca Prueba', email: origin + '@example.com', instagram: '@prueba', web: '' };
  const context = {
    document: { getElementById: id => id.endsWith('Form') ? form : msg },
    FormData: class { get(key) { return values[key]; } }, URLSearchParams, location,
    fetch: async (path, options) => worker.fetch(new Request('https://content-fuel.com' + path, options), env),
  };
  const script = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].find(m => m[1].includes(origin === 'guia' ? 'guiaForm' : 'llamadaForm'))[1];
  vm.runInNewContext(script, context);
  await submit({ preventDefault() {} });
  assert.equal(location.href, '/gracias/' + origin, msg.textContent);
  const row = sql.prepare('SELECT * FROM leads WHERE email = ?').get(values.email);
  assert.ok(row, 'el formulario debe guardar el lead');
  assert.equal(row.status, 'recibida');
  assert.equal(row.origen, origin);
  assert.deepEqual([row.utm_source, row.utm_medium, row.utm_campaign, row.utm_content], ['instagram', 'organic', 'lanzamiento', 'reel1']);
}
const response = await worker.fetch(new Request('https://content-fuel.com/api/lead', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ web: 'bot' }) }), env);
assert.equal(response.status, 200);
assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM leads').get().n, 2);
const sample = {
  nombre: 'Prueba', marca: 'Estudio', email: 'muestra@example.invalid',
  inputs: { perfil: '@estudio', oferta: 'Vídeos', audiencia: 'Marcas', objetivo: 'contacto', cta: 'Escríbeme' },
  utm_source: 'instagram', utm_medium: 'organic', utm_campaign: 'muestra', utm_content: 'reel2'
};
const reply = await worker.fetch(new Request('https://content-fuel.com/api/public/muestra', {
  method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(sample)
}), env, { waitUntil() {} });
assert.equal(reply.status, 200);
for (const table of ['leads', 'muestras']) {
  const row = sql.prepare('SELECT * FROM ' + table + ' WHERE email = ?').get(sample.email);
  for (const key of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content']) assert.equal(row[key], sample[key], table + '.' + key);
}
console.log('OK: guía, llamada y muestra con atribución. Honeypot descartado.');
