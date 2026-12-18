// Entorno de desarrollo independiente de .wrangler/state y de la D1 de producción.
import { execFileSync, spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(new URL('../node_modules/wrangler/bin/wrangler.js', import.meta.url));
const state = ['--local', '--persist-to', '.wrangler/funnel-dev'];
function d1(...args) {
  const out = execFileSync(process.execPath, [cli, 'd1', 'execute', 'portal-contenido', ...state, '--json', ...args], { encoding: 'utf8' });
  const entries = JSON.parse(out);
  if (!entries.length || entries.some(r => !r.success)) throw Error('Falló D1 local');
  return entries[0].results;
}
d1('--command', "CREATE TABLE IF NOT EXISTS _migraciones (fichero TEXT PRIMARY KEY, aplicado TEXT NOT NULL DEFAULT (datetime('now')))");
const applied = new Set(d1('--command', 'SELECT fichero FROM _migraciones').map(r => r.fichero));
for (const name of readdirSync('migrations').filter(n => /^\d+.*\.sql$/.test(n)).sort()) {
  if (!applied.has(name)) d1('--file', 'migrations/' + name);
}
const result = spawnSync(process.execPath, [cli, 'dev', ...state, '--ip', '127.0.0.1', '--port', '8793', '--inspector-port', '0'], { stdio: 'inherit' });
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
