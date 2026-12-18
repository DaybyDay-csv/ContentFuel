import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { muestraPage } from '../src/pages-funnel.js';

const server = createServer((_req, res) => { res.writeHead(200, { 'content-type':'text/html; charset=utf-8' }); res.end(muestraPage()); });
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const browser = await chromium.launch({ headless:true });
try {
  const context = await browser.newContext({ viewport:{ width:1440, height:1000 }, permissions:['clipboard-read','clipboard-write'] });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(`http://127.0.0.1:${server.address().port}`, { waitUntil:'domcontentloaded' });
  const submit = page.locator('#pbForm button[type="submit"]');

  assert.equal(await page.locator('#pbDraft').isVisible(), false);
  assert.equal(await page.locator('#pbEmpty').isVisible(), true);
  await submit.click();
  assert.ok((await page.locator('#pbMsg').textContent()).includes('qué vendes'));

  await page.locator('#pbOferta').fill('asesoría fiscal para autónomos');
  await page.locator('#pbAudiencia').fill('a los autónomos');
  await page.locator('#pbObjetivo').selectOption('contacto');
  await page.locator('#pbCta').fill('Comenta FISCAL y te escribo');
  await page.locator('#pbPreguntas').fill('¿Puedo deducirme el coche?\n¿Cuánto tardo?');
  await submit.click();
  assert.equal(await page.locator('#pbDraft').isVisible(), true);
  assert.equal(await page.locator('#pbEmpty').isVisible(), false);
  assert.equal(await page.locator('#pbDraft .pb-script').count(), 7);
  assert.equal(await page.locator('#pbDraft .pb-card').count(), 4);
  assert.equal(await page.locator('#pbDraft .pb-item .pb-edit').count(), 13);
  assert.equal(await page.locator('#pbDraft [contenteditable]').count(), 56);
  assert.equal(await page.locator('#pbScript1').evaluate(el => el.open), true);
  assert.equal(await page.locator('#pbScript2').evaluate(el => el.open), false);
  assert.equal(await page.locator('#pb_playbook_temas_0').innerText(), 'El error más caro de autónomos con «asesoría fiscal para autónomos»');
  assert.equal(await page.locator('.pb-summary .chip').nth(2).textContent(), 'keyword: FISCAL');

  await page.locator('#pb_playbook_temas_0').fill('Mi primer tema editado');
  assert.equal(await page.locator('#pb_playbook_temas_0').innerText(), 'Mi primer tema editado');
  await page.locator('#pb_guiones_0_titulo').fill('Título cambiado');
  assert.equal(await page.locator('#pbScript1 summary strong').textContent(), 'Título cambiado');
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('cf_playbook_v1')).draft.playbook.temas[0] === 'Mi primer tema editado');
  await page.locator('#pb_guiones_0_desarrollo').fill('Primera línea.');
  await page.locator('#pb_guiones_0_desarrollo').press('Enter');
  await page.keyboard.type('Segunda línea.');
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('cf_playbook_v1')).draft.guiones[0].desarrollo.startsWith('Primera línea.'));
  assert.ok((await page.evaluate(() => JSON.parse(localStorage.getItem('cf_playbook_v1')).draft.guiones[0].desarrollo)).includes('Segunda línea.'));

  await page.locator('#pbScript1 .pb-script-bar button').click();
  const script = await page.evaluate(() => navigator.clipboard.readText());
  assert.ok(script.startsWith('Para autónomos: lo que nadie te cuenta sobre «asesoría fiscal para autónomos»'));
  assert.ok(script.endsWith('Comenta FISCAL y te escribo'));
  await page.locator('#pbCopy').click();
  const all = await page.evaluate(() => navigator.clipboard.readText());
  assert.ok(all.includes('GUION 06 · CONECTAR'));
  assert.ok(all.includes('Mi primer tema editado'));

  const [file] = await Promise.all([page.waitForEvent('download'), page.locator('#pbDownload').click()]);
  assert.equal(file.suggestedFilename(), 'playbook-7-guiones.txt');
  const text = readFileSync(await file.path(), 'utf8');
  assert.ok(text.includes('Mi primer tema editado') && text.includes('Título cambiado'));
  assert.equal((text.match(/GUION \d\d · /g) || []).length, 7);

  await page.evaluate(() => { window.__printed = false; window.print = () => { window.__printed = true; }; });
  await page.locator('#pbPrint').click();
  assert.equal(await page.evaluate(() => window.__printed), true);
  assert.equal(await page.locator('#pbScript7').evaluate(el => el.open), true);
  await page.locator('#pbScript7 summary').click();
  assert.equal(await page.locator('#pbScript7').evaluate(el => el.open), false);
  await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
  assert.equal(await page.locator('#pbScript7').evaluate(el => el.open), true);
  await page.emulateMedia({ media: 'print' });
  assert.equal(await page.locator('#pbScript7 .pb-body').isVisible(), true);
  assert.equal(await page.locator('.pb-summary').isVisible(), true);
  assert.equal(await page.locator('#pbAsk').isVisible(), false);
  assert.equal(await page.locator('.pb-brief').isVisible(), false);
  assert.equal(await page.locator('#muestraForm').isVisible(), false);
  await page.emulateMedia({ media: 'screen' });
  assert.equal(await page.locator('#muestraForm').isVisible(), true);

  await page.reload({ waitUntil:'domcontentloaded' });
  assert.equal(await page.locator('#pbDraft').isVisible(), true);
  assert.equal(await page.locator('#pb_playbook_temas_0').innerText(), 'Mi primer tema editado');
  assert.equal(await page.locator('#pbScript1 summary strong').textContent(), 'Título cambiado');
  assert.equal(await page.locator('#pbOferta').inputValue(), 'asesoría fiscal para autónomos');
  assert.equal(await page.locator('#pbObjetivo').inputValue(), 'contacto');

  page.once('dialog', dialog => dialog.dismiss());
  await submit.click();
  assert.equal(await page.locator('#pb_playbook_temas_0').innerText(), 'Mi primer tema editado');
  page.once('dialog', dialog => dialog.accept());
  await page.locator('#pbAudiencia').fill('clínicas dentales');
  await submit.click();
  assert.ok((await page.locator('#pb_playbook_temas_0').innerText()).includes('clínicas dentales'));
  assert.equal(await page.locator('#pbScript1 summary strong').textContent(), await page.locator('#pb_playbook_temas_0').innerText());

  await page.locator('#pbAsk').click();
  assert.equal(await page.locator('#moferta').inputValue(), 'asesoría fiscal para autónomos');
  assert.equal(await page.locator('#maudiencia').inputValue(), 'clínicas dentales');
  assert.equal(await page.locator('#mobjetivo').inputValue(), 'contacto');
  assert.equal(await page.locator('#mcta').inputValue(), 'Comenta FISCAL y te escribo');
  assert.equal(await page.locator('#mpreguntas').inputValue(), '¿Puedo deducirme el coche?\n¿Cuánto tardo?');
  assert.ok((await page.locator('#muestraMsg').textContent()).includes('borrador'));

  await page.setViewportSize({ width:390, height:844 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
  assert.equal(await page.locator('#pbDraft .pb-grid').evaluate(el => getComputedStyle(el).gridTemplateColumns.split(' ').length), 1);
  page.once('dialog', dialog => dialog.accept());
  await page.locator('#pbResetBtn').click();
  assert.equal(await page.locator('#pbDraft').isVisible(), false);
  assert.equal(await page.evaluate(() => localStorage.getItem('cf_playbook_v1')), null);
  assert.equal(await page.locator('#pbOferta').inputValue(), '');
  assert.deepEqual(errors, []);
  console.log('OK: playbook en navegador con generación, edición, persistencia, copia, descarga, PDF, formulario y borrado.');
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
}
