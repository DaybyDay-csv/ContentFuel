import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { vslRendimiento } from '../src/pages-funnel.js';

const server = createServer((_req, res) => { res.writeHead(200, { 'content-type':'text/html; charset=utf-8' }); res.end(vslRendimiento()); });
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const browser = await chromium.launch({ headless:true });
try {
  const page = await browser.newPage({ viewport:{ width:1440, height:1000 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(`http://127.0.0.1:${server.address().port}`, { waitUntil:'domcontentloaded' });
  await page.locator('#perfDemo').click();
  assert.equal(await page.locator('.perf-item').count(), 3);
  assert.equal(await page.locator('#perfReport').isVisible(), true);
  assert.equal(await page.locator('#perfDemoNote').isVisible(), true);
  assert.ok(await page.locator('.perf-recommendation').count() >= 3);
  assert.equal(await page.locator('.perf-table tbody tr').count(), 3);

  const firstTitle = page.locator('input[data-index="0"][data-field="title"]');
  await page.locator('.perf-item').first().locator('summary').click();
  await firstTitle.fill('Mi vídeo editado');
  assert.equal(await page.locator('#perfDemoNote').isVisible(), false);
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('cf_performance_v1')).raw[0].title === 'Mi vídeo editado');
  await page.reload({ waitUntil:'domcontentloaded' });
  assert.equal(await firstTitle.inputValue(), 'Mi vídeo editado');

  await page.locator('#perfAdd').click();
  assert.equal(await page.locator('.perf-item').count(), 4);
  const added = page.locator('.perf-item').last();
  await added.locator('input[data-field="title"]').fill('Nueva pieza');
  await added.locator('input[data-field="views"]').fill('1000');
  await added.locator('input[data-field="shares"]').fill('20');
  assert.equal(await page.locator('.perf-table tbody tr').count(), 4);

  const csv = 'titulo,views,shares,saves,comments,likes,retention_s,leads\nImportado uno,10000,400,600,100,500,12.4,12\nImportado dos,8000,40,80,20,400,15.1,2';
  await page.locator('#perfCsv').fill(csv);
  await page.locator('#perfImport').click();
  assert.equal(await page.locator('.perf-item').count(), 2);
  assert.equal(await page.locator('.perf-table tbody tr').count(), 2);
  assert.equal(await page.locator('#perfImportMsg').textContent(), '2 filas importadas.');

  const [template] = await Promise.all([page.waitForEvent('download'), page.locator('#perfTemplateBtn').click()]);
  assert.equal(template.suggestedFilename(), 'plantilla-rendimiento.csv');
  assert.ok(readFileSync(await template.path(), 'utf8').includes('retention_s'));
  const [exported] = await Promise.all([page.waitForEvent('download'), page.locator('#perfExportBtn').click()]);
  assert.equal(exported.suggestedFilename(), 'analisis-contenido.csv');
  const output = readFileSync(await exported.path(), 'utf8');
  assert.ok(output.includes('Importado uno'));
  assert.equal(output.trimEnd().split('\r\n').length, 3);

  await page.evaluate(() => { window.__printed = false; window.print = () => { window.__printed = true; }; });
  await page.locator('#perfPrintBtn').click();
  assert.equal(await page.evaluate(() => window.__printed), true);
  await page.setViewportSize({ width:390, height:844 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
  page.once('dialog', dialog => dialog.accept());
  await page.locator('#perfResetBtn').click();
  assert.equal(await page.locator('#perfReport').isVisible(), false);
  assert.equal(await page.evaluate(() => localStorage.getItem('cf_performance_v1')), null);
  assert.deepEqual(errors, []);
  console.log('OK: analizador en navegador, demo, edición, persistencia, CSV, PDF, móvil y borrado.');
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
}
