// Prueba aislada del motor de setting: sin red, credenciales ni envío de mensajes.
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import { vslSistema } from '../src/pages-funnel.js';

const source = await readFile(new URL('../src/worker.js', import.meta.url), 'utf8');
const start = source.indexOf('async function settingReply(');
const end = source.indexOf('// intención corta por nodo', start);
assert.ok(start >= 0 && end > start, 'motor de setting localizable');
let response;
const tree = { nodos: [{ id: 'calendario', guia: 'Reserva aquí: [ENLACE CALENDARIO]', ramas: [{ cuando: 'sí', siguiente: 'reservo' }] }] };
const context = vm.createContext({
  settingArbolDe: () => tree,
  settingNodoDe: (arbol, id) => arbol.nodos.find(n => n.id === id),
  settingRamasDe: n => n.ramas,
  settingLLM: async () => ({ data: response }),
  settingSystem: () => '', settingUserPrompt: () => '',
  settingPrecioOk: reply => !reply.includes('750 €'),
  SETTING_INICIO: 'calendario', SETTING_DERIVAR: 'derivar', SETTING_PRECIOS: '',
});
vm.runInContext(source.slice(start, end) + '\nglobalThis.run = settingReply;', context);
const call = () => context.run({}, {}, 'calendario', [], 'sí', {}, { enlace: 'https://example.com/guia', calendario: 'https://example.com/calendario' }, '');
response = { reply: 'Reserva: [ENLACE CALENDARIO]', rama: 'sí', confianza: 0.9 };
let result = await call();
assert.equal(result.nodo, 'reservo');
assert.match(result.reply, /example\.com\/calendario/);
response = { reply: 'Cuesta 750 €', nodo: 'calendario', confianza: 0.9 };
result = await call();
assert.equal(result.fallback, true);
assert.match(result.reply, /example\.com\/calendario/);
assert.doesNotMatch(result.reply, /example\.com\/guia|750 €/);
response = { reply: 'Cuéntame más', nodo: 'nodo-inventado', confianza: 0.4 };
result = await call();
assert.equal(result.nodo, 'calendario');
assert.equal(result.fallback, true);
const html = vslSistema();
const section = html.split('<h2 class="block-title">Los 7 eslabones</h2>')[1].split('</section>')[0];
const descriptions = [...section.matchAll(/<h3>[^<]+<\/h3><p>([^<]+)<\/p>/g)].map(m => m[1]);
assert.equal(descriptions.length, 7);
assert.equal(new Set(descriptions).size, 7, 'cada eslabón tiene una descripción distinta');
console.log('OK: avance y fallback de setting; siete descripciones distintas.');
