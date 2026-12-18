import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { chromium } from 'playwright';
import { vslDemo } from '../src/pages-funnel.js';

const server = createServer((_req, res) => { res.writeHead(200, { 'content-type':'text/html; charset=utf-8' }); res.end(vslDemo()); });
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const browser = await chromium.launch({ headless:true });
try {
  const context = await browser.newContext({ viewport:{ width:1440, height:1000 }, permissions:['clipboard-read','clipboard-write'] });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(`http://127.0.0.1:${server.address().port}`, { waitUntil:'domcontentloaded' });
  const progress = () => page.locator('#demoProgressLine').textContent();

  assert.equal(await page.locator('#demoNav button').count(), 5);
  assert.equal(await page.locator('#demoTabs button').count(), 5);
  assert.equal(await page.locator('.demo-row').count(), 6);
  assert.equal(await progress(), 'Recorrido: 0 de 4 pasos completados.');
  assert.equal(await page.locator('.demo-task.done').count(), 0);
  assert.equal(await page.locator('#demoAdvance').textContent(), 'Simular drop y marcar grabado');
  await page.locator('#demoAdvance').click();
  assert.ok((await page.locator('#demoMsg').textContent()).includes('Drop simulado'));
  assert.equal(await page.locator('#demoAdvance').textContent(), 'Enviar a edición');
  assert.equal(await page.locator('.demo-task.done').count(), 1);
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('cf_demo_v1')).pieces[0].status === 'grabado');

  await page.locator('#demoNav button').nth(1).click();
  assert.equal(await page.locator('#demoNav button.active').textContent(), 'Estudio');
  assert.equal(await page.locator('#demoScript').getAttribute('contenteditable'), 'true');
  await page.locator('#demoScript').evaluate((el) => {
    el.focus();
    const range = document.createRange();
    range.selectNodeContents(el);
    range.collapse(false);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
  });
  await page.keyboard.type(' Cierra con una sola accion.');
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('cf_demo_v1')).pieces[0].script.includes('Cierra con una sola accion.'));
  assert.ok((await page.locator('#demoPrompt').textContent()).includes('Cierra con una sola accion.'));
  assert.equal(await page.locator('.demo-task.done').count(), 2);
  assert.equal(await progress(), 'Recorrido: 2 de 4 pasos completados.');
  assert.equal(await page.locator('#demoRestoreBtn').isDisabled(), false);

  const promptSize = () => page.locator('#demoPrompt').evaluate(el => el.style.fontSize);
  assert.equal(await promptSize(), '28px');
  await page.locator('#demoFontPlus').click();
  assert.equal(await promptSize(), Math.round(28 * 1.15) + 'px');
  await page.locator('#demoFontMinus').click();
  await page.locator('#demoFontMinus').click();
  assert.equal(await promptSize(), Math.round(28 * 0.9) + 'px');
  assert.ok((await page.locator('.demo-chip').first().textContent()).includes('90%'));
  await page.locator('#demoTheme').click();
  assert.ok((await page.locator('#demoPrompt').getAttribute('class')).includes('light'));
  assert.equal(await page.locator('#demoTheme').textContent(), 'Tema oscuro');
  await page.locator('#demoSpeedPlus').click();
  assert.ok((await page.locator('.demo-chip').nth(1).textContent()).includes('×1.3'));
  await page.locator('#demoPlay').click();
  assert.equal(await page.locator('#demoPlay').textContent(), 'Pausar');
  await page.waitForFunction(() => document.getElementById('demoPrompt').scrollTop > 20, null, { timeout: 10000 });
  await page.locator('#demoPlay').click();
  assert.equal(await page.locator('#demoPlay').textContent(), 'Reproducir');
  const pausedAt = await page.locator('#demoPrompt').evaluate(el => el.scrollTop);
  await page.waitForTimeout(400);
  assert.equal(await page.locator('#demoPrompt').evaluate(el => el.scrollTop), pausedAt);
  await page.locator('#demoTop').click();
  assert.equal(await page.locator('#demoPrompt').evaluate(el => el.scrollTop), 0);

  await page.locator('#demoModebullets').click();
  assert.equal(await page.locator('#demoBullets li').count(), 3);
  assert.equal(await page.locator('#demoScript').count(), 0);
  assert.equal(await page.locator('#demoPrompt').count(), 1);
  await page.locator('#demoModescript').click();
  assert.equal(await page.locator('#demoScript').count(), 1);

  await page.reload({ waitUntil:'domcontentloaded' });
  assert.equal(await page.locator('#demoNav button.active').textContent(), 'Estudio');
  assert.ok((await page.locator('#demoScript').textContent()).includes('Cierra con una sola accion.'));
  assert.equal(await progress(), 'Recorrido: 2 de 4 pasos completados.');
  assert.equal(await promptSize(), Math.round(28 * 0.9) + 'px');
  assert.ok((await page.locator('#demoPrompt').getAttribute('class')).includes('light'));

  await page.locator('#demoNav button').nth(2).click();
  assert.equal(await page.locator('.demo-calendar').count(), 2);
  assert.equal(await page.locator('.demo-day').count(), 6);
  await page.locator('.demo-day').nth(1).click();
  assert.equal(await page.locator('.demo-day.selected strong').textContent(), 'Tres errores al escribir un hook');
  await page.locator('#demoNav button').first().click();
  assert.equal(await page.locator('.demo-row.selected strong').textContent(), 'Tres errores al escribir un hook');
  assert.equal(await page.locator('#demoAdvance').textContent(), 'Programar publicación');
  await page.locator('.demo-row').first().click();
  await page.locator('#demoAdvance').click();
  assert.equal(await page.locator('#demoAdvance').textContent(), 'Programar publicación');
  await page.locator('#demoAdvance').click();
  assert.equal(await page.locator('#demoAdvance').textContent(), 'Publicar en la demo');
  await page.locator('#demoAdvance').click();
  assert.equal(await page.locator('#demoAdvance').isDisabled(), true);
  assert.equal(await progress(), 'Recorrido: 3 de 4 pasos completados.');
  assert.ok((await page.locator('#demoView').textContent()).includes('Copia su enlace con UTM'));

  await page.locator('#demoNav button').nth(3).click();
  assert.equal(await page.locator('.demo-metric-grid').count(), 2);
  assert.equal(await page.locator('.demo-card').count(), 3);
  assert.equal(await page.locator('.demo-notice').count(), 2);
  assert.ok((await page.locator('.planner-summary').textContent()).includes('Datos sintéticos'));
  assert.ok((await page.locator('.demo-notice').nth(1).textContent()).includes('se comparte más'));

  await page.locator('#demoNav button').nth(4).click();
  assert.ok((await page.locator('#demoLink').textContent()).startsWith('https://content-fuel.com/guia-mes?'));
  assert.ok((await page.locator('#demoLink').textContent()).includes('utm_content=CF_DEMO_001'));
  await page.locator('#demoUtmSource').fill('tiktok');
  assert.ok((await page.locator('#demoLink').textContent()).includes('utm_source=tiktok'));
  await page.locator('#demoUtmBase').fill('no es una url');
  assert.ok((await page.locator('#demoLink').textContent()).startsWith('https://content-fuel.com/guia-mes?'));
  assert.ok((await page.locator('#demoUtmMsg').textContent()).includes('no válida'));
  await page.locator('#demoUtmBase').fill('https://example.com/prueba');
  assert.ok((await page.locator('#demoLink').textContent()).startsWith('https://example.com/prueba?'));
  assert.equal(await page.locator('#demoUtmMsg').textContent(), '');
  await page.locator('#demoUtmPiece').selectOption('1');
  assert.ok((await page.locator('#demoLink').textContent()).includes('utm_content=CF_DEMO_002'));
  assert.equal(await page.locator('#demoKeyword').textContent(), 'HOOK');
  await page.locator('#demoCopyKeyword').click();
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), 'HOOK');
  await page.locator('#demoUtmPiece').selectOption('0');
  assert.equal(await page.locator('#demoKeyword').textContent(), 'CONTACTO');
  assert.equal(await page.locator('.perf-table tbody tr').count(), 2);
  await page.locator('#demoCopy').click();
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), await page.locator('#demoLink').textContent());
  assert.equal(await progress(), 'Recorrido: 4 de 4 pasos completados.');
  assert.ok((await page.locator('#demoView').textContent()).includes('Recorrido completo'));

  await page.locator('#demoNav button').nth(1).click();
  await page.locator('#demoRestoreBtn').click();
  assert.equal(await page.locator('#demoScript').textContent(), (await import('../src/demo-tools.js')).demoInitialState().pieces[0].script);
  assert.equal(await page.locator('#demoRestoreBtn').isDisabled(), true);
  assert.equal(await progress(), 'Recorrido: 3 de 4 pasos completados.');

  await page.setViewportSize({ width:390, height:844 });
  assert.equal(await page.locator('.demo-side').isVisible(), false);
  assert.equal(await page.locator('#demoTabs').isVisible(), true);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
  await page.locator('#demoTabs button').nth(0).click();
  assert.equal(await page.locator('#demoNav button.active').textContent(), 'Hoy');
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
  for (const index of [2, 3, 4]) {
    await page.locator('#demoTabs button').nth(index).click();
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
  }

  page.once('dialog', dialog => dialog.accept());
  await page.locator('#demoResetBtn').click();
  assert.equal(await page.evaluate(() => localStorage.getItem('cf_demo_v1')), null);
  assert.equal(await progress(), 'Recorrido: 0 de 4 pasos completados.');
  assert.equal(await page.locator('#demoNav button.active').textContent(), 'Hoy');
  assert.equal(await page.locator('#demoTabs button').nth(1).isVisible(), true);
  assert.deepEqual(errors, []);
  console.log('OK: demo en navegador con guion, teleprompter, producción, calendario, análisis, UTM, móvil y reinicio.');
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
}
