import assert from 'node:assert/strict';
import vm from 'node:vm';
import { demoInitialState, demoNextStatus, demoActionLabel, demoNextHint, demoProgress, demoStep, demoValidUrl, demoUtm, demoInsights, demoHydrate, demoRuntime } from '../src/demo-tools.js';

const state = demoInitialState();
assert.equal(state.pieces.length, 6);
assert.equal(state.utm.base, 'https://content-fuel.com/guia-mes');
assert.equal(demoNextStatus('planned'), 'grabado');
assert.equal(demoNextStatus('editing'), 'scheduled');
assert.equal(demoNextStatus('published'), null);
assert.equal(demoActionLabel('planned'), 'Simular drop y marcar grabado');

const first = state.pieces[0];
assert.equal(demoProgress(state, first).count, 0);
assert.ok(demoNextHint(state, first).includes('Estudio'));
state.edited[first.id] = true;
assert.equal(demoProgress(state, first).count, 1);
assert.ok(demoNextHint(state, first).includes('Marca el drop'));
first.status = 'grabado';
const mid = demoProgress(state, first);
assert.equal(mid.count, 2);
assert.equal(mid.recorded, true);
assert.equal(mid.published, false);
assert.ok(demoNextHint(state, first).includes('edición'));
first.status = 'published';
assert.equal(demoProgress(state, first).count, 3);
assert.ok(demoNextHint(state, first).includes('Copia su enlace'));
state.copied[first.id] = true;
assert.equal(demoProgress(state, first).count, 4);
assert.ok(demoNextHint(state, first).includes('Circuito cerrado'));
assert.equal(demoProgress(state, null).count, 0);

const fonts = [0.8, 0.9, 1, 1.15, 1.3, 1.5];
const speeds = [0.6, 0.8, 1, 1.3, 1.6];
assert.equal(demoStep(fonts, 1, 1), 1.15);
assert.equal(demoStep(fonts, 1, -1), 0.9);
assert.equal(demoStep(fonts, 1.5, 1), 1.5);
assert.equal(demoStep(fonts, 0.8, -1), 0.8);
assert.equal(demoStep(speeds, 1, -1), 0.8);
assert.equal(demoStep(speeds, 0.6, -1), 0.6);
assert.equal(demoStep(speeds, 99, 1), 1.3);

const link = new URL(demoUtm('https://content-fuel.com/guia-mes', first));
assert.equal(link.searchParams.get('utm_source'), 'instagram');
assert.equal(link.searchParams.get('utm_medium'), 'organic');
assert.equal(link.searchParams.get('utm_campaign'), 'quincena_demo');
assert.equal(link.searchParams.get('utm_content'), 'CF_DEMO_001');
const custom = new URL(demoUtm('https://example.com/path', state.pieces[1], { source: 'tiktok', medium: 'social', campaign: 'prueba' }));
assert.equal(custom.pathname, '/path');
assert.equal(custom.searchParams.get('utm_source'), 'tiktok');
assert.equal(custom.searchParams.get('utm_medium'), 'social');
assert.equal(custom.searchParams.get('utm_content'), 'CF_DEMO_002');
const withParams = new URL(demoUtm('https://example.com/p?a=1', first));
assert.equal(withParams.searchParams.get('a'), '1');
const unsafe = new URL(demoUtm('javascript:alert(1)', first));
assert.equal(unsafe.origin, 'https://content-fuel.com');
assert.equal(unsafe.pathname, '/guia-mes');
assert.equal(demoValidUrl('javascript:alert(1)'), null);
assert.equal(demoValidUrl('data:text/html,hola'), null);
assert.equal(demoValidUrl('no es una url'), null);
assert.equal(demoValidUrl(''), null);
assert.equal(demoValidUrl(' https://a.es/x ').href, 'https://a.es/x');

const data = demoInsights(demoInitialState().pieces);
assert.equal(data.rows.length, 2);
assert.equal(data.rows[0].id, 'CF_DEMO_004');
assert.equal(data.rows[0].leadsPer1k, 1.2);
assert.equal(data.rows[0].sharesPer1k, 12);
assert.equal(data.rows[0].savesPer1k, 60);
assert.equal(data.rows[1].id, 'CF_DEMO_005');
assert.equal(data.rows[1].sharesPer1k, 30);
assert.equal(data.rows[1].leadsPer1k, 0.25);
assert.equal(data.notes.length, 2);
assert.ok(data.notes[0].includes('más vistas y más contactos'));
assert.ok(data.notes[1].includes('se comparte más'));
assert.deepEqual(demoInsights([]), { rows: [], notes: [] });
assert.deepEqual(demoInsights(demoInitialState().pieces.slice(0, 3)), { rows: [], notes: [] });
const onlyOne = demoInsights([{ id: 'x', title: 'Solo una', metrics: { views: 1000, shares: 30, saves: 1, comments: 0, likes: 1, retention_s: 3, leads: 4 } }]);
assert.equal(onlyOne.notes.length, 1);
const noLeads = demoInsights([{ id: 'x', title: 'X', metrics: { views: 1000, shares: 1, saves: 1, comments: 0, likes: 1, retention_s: 3, leads: 0 } }]);
assert.ok(noLeads.notes[0].includes('Ninguna pieza'));

const restored = demoHydrate({
  view: 'estudio', selectedId: 'CF_DEMO_002', mode: 'bullets', fontScale: 1.3, speed: 0.6, theme: 'light',
  edited: { CF_DEMO_002: true, DESCONOCIDA: true, CF_DEMO_003: 'x' },
  copied: { CF_DEMO_002: true, CF_DEMO_001: 'sí' },
  utm: { base: 'https://example.com', source: 'tiktok', medium: 5 },
  pieces: [
    { id: 'CF_DEMO_002', status: 'scheduled', script: 'Guion editado' },
    { id: 'CF_DEMO_004', status: 'inventado', script: '' },
    { id: 'CF_DEMO_006', status: 'grabado', script: 42 },
    { id: 'NUEVA', status: 'published' },
    'basura',
  ],
});
const initial = demoInitialState();
assert.equal(restored.view, 'estudio');
assert.equal(restored.selectedId, 'CF_DEMO_002');
assert.equal(restored.mode, 'bullets');
assert.equal(restored.fontScale, 1.3);
assert.equal(restored.speed, 0.6);
assert.equal(restored.theme, 'light');
assert.equal(restored.pieces.length, 6);
assert.equal(restored.pieces[1].status, 'scheduled');
assert.equal(restored.pieces[1].script, 'Guion editado');
assert.equal(restored.pieces[3].status, 'published');
assert.equal(restored.pieces[3].script, initial.pieces[3].script);
assert.equal(restored.pieces[5].status, 'grabado');
assert.equal(restored.pieces[5].script, initial.pieces[5].script);
assert.deepEqual(Object.keys(restored.edited), ['CF_DEMO_002']);
assert.deepEqual(Object.keys(restored.copied), ['CF_DEMO_002']);
assert.equal(restored.utm.base, 'https://example.com');
assert.equal(restored.utm.source, 'tiktok');
assert.equal(restored.utm.medium, 'organic');
const bad = demoHydrate({ view: 'x', selectedId: 'nope', fontScale: 7, speed: 'rapido', theme: 'neon', pieces: 'no', utm: null, mode: 'video' });
assert.equal(bad.view, 'hoy');
assert.equal(bad.selectedId, 'CF_DEMO_001');
assert.equal(bad.fontScale, 1);
assert.equal(bad.speed, 1);
assert.equal(bad.theme, 'dark');
assert.equal(bad.mode, 'script');
assert.deepEqual(demoHydrate(null), initial);
assert.deepEqual(demoHydrate('basura'), initial);

const context = vm.createContext({ URL });
vm.runInContext(demoRuntime(), context);
const runtimeState = context.demoInitialState();
assert.equal(context.demoProgress(runtimeState, runtimeState.pieces[0]).count, 0);
assert.equal(new URL(context.demoUtm('', runtimeState.pieces[0])).searchParams.get('utm_content'), 'CF_DEMO_001');
assert.equal(new URL(context.demoUtm('javascript:x', runtimeState.pieces[0])).origin, 'https://content-fuel.com');
assert.equal(context.demoInsights(runtimeState.pieces).rows.length, 2);
assert.equal(context.demoHydrate({ view: 'analisis' }).view, 'analisis');
// Las constantes del runtime son léxicas: otro <script> clásico de la misma página las ve.
assert.equal(vm.runInContext('demoStep(DEMO_SPEED_STEPS, 1, 1)', context), 1.3);
assert.equal(vm.runInContext('DEMO_STATUS_LABELS.scheduled', context), 'Programado');
console.log('OK: demo con flujo de estados, recorrido, escalas, UTM seguro, análisis e hidratación.');
