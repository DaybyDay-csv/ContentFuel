import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { guiaPage } from '../src/pages-funnel.js';

const server = createServer((_req, res) => {
  res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
  res.end(guiaPage());
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  await page.goto(base, { waitUntil: 'domcontentloaded' });
  await page.locator('#planNicho').fill('Consultoría de operaciones');
  await page.locator('#planAudiencia').fill('dueños de agencias pequeñas');
  await page.locator('#planOferta').fill('diagnóstico de operaciones');
  await page.locator('#planPilares').fill('Errores, proceso, casos, opinión');
  await page.locator('#planObjetivo').selectOption('contacto');
  await page.locator('#planCta').fill('Comenta PLAN');
  await page.locator('#plannerProfile button[type="submit"]').click();
  await page.locator('.plan-item').first().waitFor();
  assert.equal(await page.locator('.plan-item').count(), 20);
  assert.equal(await page.locator('.planner-week').count(), 4);

  const firstTopic = page.locator('input[data-index="0"][data-field="tema"]');
  await firstTopic.fill('Tema editado por la persona');
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('cf_planner_20_v1')).pieces[0].tema === 'Tema editado por la persona');
  await page.reload({ waitUntil: 'domcontentloaded' });
  assert.equal(await page.locator('.plan-item').count(), 20);
  assert.equal(await firstTopic.inputValue(), 'Tema editado por la persona');

  const [csvDownload] = await Promise.all([page.waitForEvent('download'), page.locator('#planCsvBtn').click()]);
  assert.equal(csvDownload.suggestedFilename(), 'plan-20-videos.csv');
  const csv = readFileSync(await csvDownload.path(), 'utf8');
  assert.ok(csv.includes('Tema editado por la persona'));
  assert.equal(csv.trimEnd().split('\r\n').length, 21);

  const [icsDownload] = await Promise.all([page.waitForEvent('download'), page.locator('#planIcsBtn').click()]);
  assert.equal(icsDownload.suggestedFilename(), 'plan-20-videos.ics');
  const ics = readFileSync(await icsDownload.path(), 'utf8');
  assert.equal((ics.match(/BEGIN:VEVENT/g) || []).length, 20);
  assert.ok(ics.includes('Tema editado por la persona'));

  await page.evaluate(() => { window.__printed = false; window.print = () => { window.__printed = true; }; });
  await page.locator('#planPrintBtn').click();
  assert.equal(await page.evaluate(() => window.__printed), true);

  await page.setViewportSize({ width: 390, height: 844 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true, 'sin overflow móvil');
  assert.equal(await page.locator('.plan-item').count(), 20);

  page.once('dialog', dialog => dialog.accept());
  await page.locator('#planResetBtn').click();
  await page.locator('.planner-empty').waitFor();
  assert.equal(await page.locator('#planCsvBtn').isDisabled(), true);
  assert.equal(await page.evaluate(() => localStorage.getItem('cf_planner_20_v1')), null);
  console.log('OK: planificador en navegador, edición, persistencia, CSV, ICS, PDF, móvil y reinicio.');
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
}
