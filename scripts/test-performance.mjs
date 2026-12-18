import assert from 'node:assert/strict';
import vm from 'node:vm';
import { perfScore, perfAnalyze, perfParseCsv, perfExport, perfTemplate, performanceRuntime } from '../src/performance-tools.js';

const strong = { title:'Pieza fuerte', topic:'sistemas', format:'reel', hook:'Hook', views:10000, shares:400, saves:600, comments:100, likes:500, retention_s:12.4, leads:12 };
const score = perfScore(strong);
assert.equal(score.score, 93);
assert.equal(score.label, 'Viral');
assert.equal(score.leader, 'shares');
const withoutLikes = perfScore({ ...strong, likes:null });
assert.equal(withoutLikes.score, 96, 'las métricas ausentes renormalizan el peso');
assert.equal(perfScore({ title:'Sin señal', views:1000, shares:0, saves:0, comments:0, likes:0 }).score, 0);

const weak = { title:'Pieza débil', views:12000, shares:12, saves:24, comments:6, likes:600, retention_s:8.2, leads:0 };
const incomplete = { title:'Sin guardados', views:1000, shares:10, saves:null, comments:5, likes:50, retention_s:null, leads:null };
const analysis = perfAnalyze([weak, strong, incomplete]);
assert.equal(analysis.summary.total, 3);
assert.equal(analysis.summary.views, 23000);
assert.equal(analysis.summary.leads, 12);
assert.equal(analysis.videos[0].title, 'Pieza fuerte');
assert.equal(analysis.summary.top, 'Pieza fuerte');
assert.ok(analysis.recommendations.length >= 3);
assert.equal(analysis.incomplete, 1);
assert.ok(analysis.recommendations.some(r => r.kind === 'datos'));
assert.equal(analysis.watchMedian, 10.3);

const csv = '\ufefftitulo,tema,formato,hook,views,shares,saves,comments,likes,retention_s,leads\r\n"Vídeo, con coma",sistemas,reel,"Hook con ""comillas""","10.000",400,600,100,500,"12,4",12\r\nOtro vídeo,edición,reel,Otro hook,8000,40,80,20,400,15.1,2\r\n';
const parsed = perfParseCsv(csv);
assert.equal(parsed.length, 2);
assert.equal(parsed[0].title, 'Vídeo, con coma');
assert.equal(parsed[0].views, 10000);
assert.equal(parsed[0].retention_s, 12.4);
assert.equal(parsed[0].hook, 'Hook con "comillas"');
const spanish = perfParseCsv('titulo;vistas;compartidos;guardados;comentarios;likes;contactos\nUno;1.000;10;20;5;50;2');
assert.equal(spanish[0].views, 1000);
assert.equal(spanish[0].leads, 2);
const missing = perfParseCsv('titulo,views\nIncompleto,1000');
assert.equal(missing[0].shares, null);
assert.throws(() => perfParseCsv('titulo\nSolo cabecera'), /cabecera/);
assert.throws(() => perfParseCsv('tema,views\nX,100'), /titulo y views/);

const exported = perfExport([{ ...strong, title:'=1+1' }, weak]);
assert.ok(exported.startsWith('\ufeff'));
assert.ok(exported.includes('"\'=1+1"'));
assert.equal(exported.trimEnd().split('\r\n').length, 3);
assert.ok(perfTemplate().includes('retention_s'));

const context = vm.createContext({});
vm.runInContext(performanceRuntime(), context);
assert.equal(context.perfScore(strong).score, 93);
assert.equal(context.perfParseCsv(csv).length, 2);
assert.equal(context.perfAnalyze([strong, weak]).summary.total, 2);
console.log('OK: score, renormalización, recomendaciones, CSV y runtime del analizador.');
