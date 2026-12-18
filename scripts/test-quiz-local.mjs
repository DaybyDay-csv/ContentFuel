import { strict as assert } from 'node:assert';
import vm from 'node:vm';
import { diagnosticoPage } from '../src/pages-funnel.js';

// Ejecuta el cuestionario en memoria, también cuando fallan la red o sessionStorage.
async function comprobar({ red, almacenamiento }) {
  const elements = new Map();
  function elemento() {
    return { style: {}, children: [], hidden: false, textContent: '', className: '',
      set innerHTML(value) { this._html = value; this.children = []; },
      get innerHTML() { return this._html || ''; },
      appendChild(child) { this.children.push(child); },
      addEventListener(_type, cb) { this.click = cb; } };
  }
  const document = { getElementById(id) { if (!elements.has(id)) elements.set(id, elemento()); return elements.get(id); }, createElement: elemento };
  const location = { href: '/diagnostico', search: '' };
  const sessionStorage = { setItem() { if (!almacenamiento) throw Error('bloqueado'); } };
  const fetch = async () => { if (red === 'error') throw Error('sin conexión'); return { ok: red === 'ok' }; };
  const scripts = [...diagnosticoPage().matchAll(/<script>([\s\S]*?)<\/script>/g)];
  const script = scripts.find(m => m[1].includes('const QUIZ ='));
  assert.ok(script, 'existe el script del diagnóstico');
  vm.runInNewContext(script[1], { document, location, sessionStorage, fetch, URLSearchParams });
  for (let i = 0; i < 14; i++) document.getElementById('quizAnswers').children[0].click();
  await new Promise(resolve => setImmediate(resolve));
  const resultado = document.getElementById('quizResult');
  assert.equal(resultado.hidden, false);
  assert.match(resultado.innerHTML, /Atribuir/);
  assert.equal(location.href, red === 'ok' && almacenamiento ? '/gracias/quiz' : '/diagnostico');
  if (red !== 'ok') assert.ok(resultado.children.some(e => e.textContent.includes('No hemos podido guardar')));
}
for (const red of ['ok', 'error', 'http']) {
  for (const almacenamiento of [true, false]) await comprobar({ red, almacenamiento });
}
console.log('Diagnóstico: resultado conservado con red y almacenamiento disponibles o bloqueados.');
