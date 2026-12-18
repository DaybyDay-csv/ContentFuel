import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {SETTING_PRESETS, settingArbolPorEtapa} from '../src/setting-presets.js';

test('Las cinco etapas generan árboles editables con destinos existentes', () => {
  const src=readFileSync(new URL('../src/worker.js',import.meta.url),'utf8');
  const start=src.indexOf('function settingSeedArbol()');
  const end=src.indexOf('// T3.1/T3.2',start);
  const base=vm.runInNewContext(src.slice(start,end)+'; settingSeedArbol()', {SETTING_INTENCIONES:{}});
  for (const etapa of Object.keys(SETTING_PRESETS)) {
    const tree=settingArbolPorEtapa(base,etapa);
    const ids=new Set(tree.nodos.map(n=>n.id));
    assert.ok(ids.has('saludo'));
    for (const n of tree.nodos) for (const r of n.ramas) assert.ok(ids.has(r.siguiente),etapa+': '+r.siguiente);
    assert.equal(tree.nodos[0].guia,SETTING_PRESETS[etapa].guia);
  }
  assert.notEqual(settingArbolPorEtapa(base,'UA').nodos[0].guia,settingArbolPorEtapa(base,'MA').nodos[0].guia);
});
