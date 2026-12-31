import { test, expect } from '@playwright/test';

async function escena(page, hojas) {
  await page.goto('/');
  for (const action of ['create-book', 'save-meta', 'add-ch', 'add-sc'])
    await page.click('[data-' + action + ']');
  if (hojas) await page.click('[data-page-mode-toggle]');
  const editor = page.locator('[data-ed-scene]');
  await editor.locator('p').first().click();
  return editor;
}

for (const hojas of [false, true]) {
  const vista = hojas ? 'página' : 'continua';
  for (const tipo of ['insertOrderedList', 'insertUnorderedList']) {
    test(vista + ' · convertir sin mover el cursor · ' + tipo, async ({ page }) => {
      const host = await escena(page, hojas);
      const teclado = page.keyboard;
      await teclado.type('Mar');
      await page.click('[data-cmd=' + tipo + ']');
      await teclado.press('Enter');
      await teclado.type('Luz');
      await expect(host.locator('li')).toHaveText(['Mar', 'Luz']);
      await teclado.press('Enter');
      await teclado.press('Enter');
      await teclado.type('Sol');
      await teclado.press('ArrowLeft');
      await page.click('[data-cmd=' + tipo + ']');
      await teclado.type('X');
      await expect(host.locator('li')).toHaveText(['Mar', 'Luz', 'SoXl']);
    });
  }

  for (const tipo of ['insertOrderedList', 'insertUnorderedList']) {
    test(vista + ' · niveles con Tab · ' + tipo, async ({ page }) => {
      const host = await escena(page, hojas);
      await page.click('[data-cmd=' + tipo + ']');
      await page.keyboard.type('Mar');
      await page.keyboard.press('Enter');
      await page.keyboard.type('Luz');
      await page.keyboard.press('Tab');
      await expect(host).toBeFocused();
      await expect(host.locator(':is(ul,ol) :is(ul,ol) li')).toHaveText('Luz');
      await page.keyboard.press('Shift+Tab');
      await expect(host.locator(':is(ul,ol) :is(ul,ol)')).toHaveCount(0);
      await page.keyboard.type(' azul');
      await expect(host.locator('li')).toHaveText(['Mar', 'Luz azul']);
      await page.keyboard.press('Enter');
      await page.keyboard.press('Enter');
      await page.keyboard.press('Tab');
      await expect(host).not.toBeFocused();
    });
  }

  test(vista + ' · limpiar negrita y conservar comentario', async ({ page }) => {
    const host = await escena(page, hojas);
    const select = async () => {
      await host.focus();
      await page.keyboard.press('ControlOrMeta+a');
    };
    await page.keyboard.type('Mar de invierno');
    await select();
    await page.click('[data-new-comment-btn]');
    await page.locator('[data-ec-ta]').pressSequentially('Revisar');
    await page.click('[data-ec-ok]');
    await select();
    await page.click('[data-cmd=bold]');
    await select();
    await page.click('[data-clear-format]');
    const mark = host.locator('.nl-comment-mark');
    await expect(mark).toHaveText('Mar de invierno');
    await expect(mark).toHaveCSS('font-weight', '400');
    await page.click('[data-undo]');
    await expect(mark).toHaveCSS('font-weight', '700');
  });
}

test('escribir al final conserva las hojas iniciales y permite buscar el cierre', async ({ page }) => {
  const host = await escena(page, true);
  await page.selectOption('[data-page-size]', 'a5');
  const lines = [];
  for (let i = 0; i < 24; i++) {
    if (i) await page.keyboard.press('Enter');
    const line = 'Al otro lado de la ventana brillaban las luces de los barcos. ' +
      'Una mujer en el muelle doblaba una carta antes de partir. ' + i;
    await page.keyboard.type(line);
    lines.push(line);
  }
  await page.waitForTimeout(800);
  const pages = host.locator('.nl-page');
  expect(await pages.count()).toBeGreaterThan(2);
  const first = await pages.first().elementHandle();
  await page.keyboard.press('Enter');
  await page.keyboard.type('El puerto de Cristal.');
  await page.waitForTimeout(800);
  expect(await first.evaluate((el) => el.isConnected)).toBe(true);
  await page.click('[data-page-mode-toggle]');
  await expect(host.locator('p')).toHaveText([...lines, 'El puerto de Cristal.']);
  await page.click('[data-action=search]');
  await page.keyboard.type('cristal');
  await expect(page.locator('[data-hit]').first()).toContainText('El puerto de Cristal.');
});
