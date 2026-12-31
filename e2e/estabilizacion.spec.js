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

test('libro largo · lectura del último capítulo y vista previa con el último perfil', async ({ page }) => {
  await page.goto('/');
  const chapters = Array.from({ length: 32 }, (_, i) => ({
    id: 'c' + i, title: 'Viaje ' + i, order: i,
    content: '<p>Una tarde en el muelle con el capitán.</p>'.repeat(180) + '<p>Cierre ' + i + '</p>',
  }));
  const chooser = page.waitForEvent('filechooser');
  await page.click('[data-act=import-ws]');
  await (await chooser).setFiles({
    name: 'viaje.json', mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ schemaVersion: 6, books: [{ id: 'v', name: 'Viaje', chapters }] })),
  });
  await page.click('[data-imp=replace]');
  await page.click('[data-cf-ok]');
  await page.click('[data-lib-open]');
  await page.click('[data-nav=reader]');
  await page.locator('dialog nav button').last().click();
  await expect(page.locator('dialog article h2').last()).toBeInViewport();
  await expect(page.locator('dialog article p').last()).toHaveText('Cierre 31');
  await page.click('dialog [aria-label=Cerrar]');
  await page.click('[data-nav=publication]');
  await page.click('[data-group=paper] summary');
  const margin = page.locator('[data-field=outer]');
  await margin.fill('3');
  await margin.fill('15');
  await expect(page.locator('[data-publish]')).toBeEnabled();
  expect(Number(await page.locator('[data-page]').getAttribute('max'))).toBeGreaterThan(32);
  await expect(margin).toHaveValue('15');
});

test('a 480 px el texto tiene espacio y se conserva la preferencia de escritorio', async ({ page }) => {
  const host = await escena(page, true);
  await page.keyboard.type('El bosque');
  await page.setViewportSize({ width: 480, height: 760 });
  await expect(page.locator('[data-sidebar-expand]')).toBeVisible();
  await expect.poll(() => host.locator('p').first().evaluate((el) => el.clientWidth)).toBeGreaterThan(200);
  await page.click('[data-sidebar-expand]');
  await expect(page.locator('[data-sidebar-collapse]')).toBeVisible();
  await page.click('[data-sidebar-collapse]');
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(page.locator('[data-sidebar-collapse]')).toBeVisible();
  await expect(host).toHaveText('El bosque');
});

for (const hojas of [false, true]) {
  test('Deshacer agrupa palabras, respeta pausas y recupera selecciones · ' + (hojas ? 'hojas' : 'continua'), async ({ page }) => {
    const host = await escena(page, hojas);
    const k = page.keyboard;
    const undo = () => k.press('ControlOrMeta+z');
    await k.type('El faro entre olas');
    for (let i = 0; i < 5; i++) await k.press('ArrowLeft');
    for (let i = 0; i < 5; i++) await k.press('Shift+ArrowLeft');
    await k.type('sobre');
    await expect(host).toHaveText('El faro sobre olas');
    await undo();
    await expect(host).toHaveText('El faro entre olas');
    await expect.poll(() => page.evaluate(() => getSelection().toString())).toBe('entre');
    await k.press('ControlOrMeta+Shift+z');
    await expect(host).toHaveText('El faro sobre olas');
    await k.type('vino');
    await expect(host).toHaveText('El faro sobrevino olas');
    await undo();
    await k.press('ControlOrMeta+a');
    await k.press('ArrowRight');
    await k.press('Enter');
    await k.type('Mar');
    await page.waitForTimeout(1100);
    await k.type('es');
    await page.click('[data-undo]');
    await expect(host.locator('p')).toHaveText(['El faro sobre olas', 'Mar']);
    await undo();
    await expect(host.locator('p')).toHaveText(['El faro sobre olas', '']);
    await k.press('ControlOrMeta+y');
    await expect(host.locator('p')).toHaveText(['El faro sobre olas', 'Mar']);
    await k.type(' azul');
    await undo();
    await expect(host.locator('p').last()).toHaveText('Mar');
    await k.type(' gris');
    await page.click('[data-redo]');
    await expect(host.locator('p').last()).toHaveText('Mar gris');
  });
}
