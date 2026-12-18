import assert from 'node:assert/strict';
import vm from 'node:vm';
import { planBuild, planCsv, planIcs, plannerRuntime } from '../src/planner-tools.js';

const profile = {
  nicho: 'Consultoría de operaciones',
  audiencia: 'dueños de agencias pequeñas',
  oferta: 'un diagnóstico de operaciones',
  objetivo: 'contacto',
  pilares: 'Errores, proceso, casos, opinión',
  cta: 'Comenta PLAN',
  inicio: '2026-12-21',
};
const pieces = planBuild(profile);
assert.equal(pieces.length, 20);
assert.equal(pieces[0].dia, '2026-12-21');
assert.equal(pieces[4].dia, '2026-12-25');
assert.equal(pieces[5].dia, '2026-12-28', 'salta el fin de semana');
assert.equal(pieces[19].dia, '2027-01-15');
for (let week = 1; week <= 4; week++) assert.equal(pieces.filter(p => p.semana === week).length, 5);
assert.equal(pieces.filter(p => p.etapa === 'educar').length, 12);
assert.equal(pieces.filter(p => p.etapa === 'conectar').length, 4);
assert.equal(pieces.filter(p => p.etapa === 'convertir').length, 4);
for (const piece of pieces) {
  assert.ok(piece.tema && piece.hook && piece.cta && piece.formato);
  assert.ok(piece.hook.length < 300);
}
assert.ok(pieces.some(p => p.cta === 'Comenta PLAN'));
assert.ok(pieces.some(p => p.tema.includes('Errores')));
assert.ok(pieces.some(p => p.tema.includes('proceso')));
assert.ok(pieces.some(p => p.tema.includes('casos')));
assert.ok(pieces.some(p => p.tema.includes('opinión')));
assert.deepEqual(planBuild({ ...profile, audiencia: '' }), []);

const edited = pieces.map((p, i) => i === 0 ? { ...p, tema: '=1+1' } : p);
const csv = planCsv(edited);
assert.ok(csv.startsWith('\ufeff'));
assert.equal(csv.trimEnd().split('\r\n').length, 21);
assert.ok(csv.includes('"\'=1+1"'), 'neutraliza fórmulas de hojas de cálculo');
assert.ok(csv.includes('""') === false, 'no introduce comillas dobles innecesarias en un tema sin ellas');

const ics = planIcs(profile, pieces);
assert.equal((ics.match(/BEGIN:VEVENT/g) || []).length, 20);
assert.ok(ics.includes('DTSTART;VALUE=DATE:20261221'));
assert.ok(ics.includes('DTEND;VALUE=DATE:20261222'));
assert.ok(ics.includes('SUMMARY:Grabar: Errores: qué necesitas saber'));
assert.ok(ics.includes('Hook: Si trabajas en Consultoría de operaciones'));
assert.ok(!ics.includes('Semana 1 · educar · explicación\nHook:'), 'los saltos dentro de DESCRIPTION quedan escapados');

const context = vm.createContext({});
vm.runInContext(plannerRuntime(), context);
assert.equal(context.planBuild(profile).length, 20, 'el runtime inyectado funciona sin importaciones');
assert.equal(context.planCsv(pieces), csv.replace('"\'=1+1"', '"Errores: qué necesitas saber"'));
console.log('OK: planificador de 20 vídeos, fechas laborables, CSV, ICS y runtime de navegador.');
