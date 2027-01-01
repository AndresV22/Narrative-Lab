import { test, expect } from '@playwright/test';

async function start(page) {
  await page.goto('/');
  await page.click('[data-create-book]');
  await page.click('[data-save-meta]');
  await page.click('[data-add-ch]');
  await page.fill('[data-ch-title]', 'El puerto');
  await page.click('[data-add-sc]');
  await page.fill('[data-sc-title]', 'La señal');
  await page.click('[data-ed-scene] p');
}

async function pick(page, name) {
  const dialog = page.locator('.nl-paper-dialog');
  await dialog.locator('[name=find-document]').fill(name);
  await dialog.locator('[name=find-document]').press('Enter');
}

for (const mode of ['normal', 'página'])
  test('pestañas y cursor en vista ' + mode, async ({ page: p }) => {
    await start(p);
    if (mode === 'página') {
      await p.click('[data-page-mode-toggle]');
      await p.click('[data-ed-scene] p');
    }
    const text =
      'Clara esperó en la puerta del observatorio. El último barco había dejado el puerto cuando la luz del faro se apagó sobre las rocas. ';
    for (let i = 0; i < 3; i++) {
      await p.keyboard.type(text.repeat(2));
      await p.keyboard.press('Enter');
    }
    await p.keyboard.type('Fin.');
    await p.keyboard.press('ArrowLeft');
    await p.click('[data-open-document]');
    await pick(p, 'sinopsis');
    await p.click('[data-ed] p');
    await p.keyboard.type('Faro');
    await p.click('[data-nav=characters]');
    await p.click('[data-add-char]');
    await p.fill('#character-name', 'Clara');
    await p.keyboard.press('Tab');
    const tab = p.locator('[data-document]');
    await expect(tab).toHaveCount(3);
    await tab.first().click();
    await expect(p.locator('[data-ed-scene]')).toBeFocused();
    await p.keyboard.type('al');
    await expect(p.locator('[data-ed-scene]')).toContainText('Final.');
    await p.keyboard.press('Shift+ArrowLeft');
    await p.keyboard.press('ControlOrMeta+c');
    await tab.nth(1).click();
    await expect(p.locator('[data-ed]')).toBeFocused();
    await p.keyboard.press('ControlOrMeta+v');
    await expect(p.locator('[data-ed]')).toContainText('Farol');
    await p.click('[data-close-tab]');
    await expect(tab).toHaveCount(2);
    await tab.last().click();
    await expect(p.locator('#character-name')).toHaveValue('Clara');
    await p.click('[data-back]');
    await expect(tab).toHaveCount(0);
    await p.click('[data-lib-open]');
    await expect(tab).toHaveCount(2);
    await tab.first().click();
    await expect(p.locator('[data-ed]')).toContainText('Farol');
  });

test('consulta un capítulo completo, cambia de referencia y vuelve al manuscrito', async ({
  page: p,
}) => {
  await start(p);
  await p.click('[data-nav=notes]');
  await p.click('[data-add-note]');
  await p.fill('[data-note-title]', 'Correo');
  await p.click('[data-ed-note] p');
  await p.keyboard.type('La carta');
  await p.click('[data-split]');
  await pick(p, 'El puerto');
  const pane = p.locator('[data-reference]');
  await expect(pane).toContainText('La señal');
  await expect(pane.locator('[contenteditable]')).toHaveCount(0);
  await p.click('[data-edit-reference]');
  await expect(pane).toContainText('La carta');
  await expect(p.locator('[data-ed-chapter]')).toBeVisible();
  await p.click('[data-choose-reference]');
  await pick(p, 'señal');
  await expect(pane).toContainText('La señal');
  await p.click('[data-nav=characters]');
  await p.click('[data-add-char]');
  await p.fill('#character-name', 'Clara');
  await p.locator('[data-document]').filter({ hasText: 'Correo' }).click();
  await p.click('[data-choose-reference]');
  await pick(p, 'clara');
  await expect(pane).toContainText('Clara');
  await p.click('[data-edit-reference]');
  await expect(p.locator('#character-name')).toHaveValue('Clara');
  await expect(pane).toContainText('La carta');
  await p.click('[data-close-reference]');
  await expect(pane).toBeHidden();
  await expect(p.locator('[data-split]')).toBeFocused();
});

test('paneles reversibles y recuperables sin ocultar la biblioteca', async ({ page: p }) => {
  await start(p);
  const nav = p.locator('[data-sidebar]'),
    ref = p.locator('[data-reference]');
  await p.click('[data-split]');
  await pick(p, 'sinopsis');
  await p.click('[data-layout]');
  await p.getByLabel('Derecha', { exact: true }).check();
  await p.click('[data-apply-layout]');
  await expect.poll(async () => (await nav.boundingBox()).x).toBeGreaterThan(800);
  expect((await ref.boundingBox()).x).toBe(0);
  const handle = p.getByRole('separator', { name: 'Ancho de consulta' });
  await handle.focus();
  await p.keyboard.press('ArrowRight');
  await expect(handle).toHaveAttribute('aria-valuenow', '358');
  await p.click('[data-layout]');
  await p.uncheck('[name=navigation]');
  await p.click('[data-apply-layout]');
  await expect(nav).toBeHidden();
  await p.reload();
  await expect(nav).toBeVisible();
  await p.click('[data-lib-open]');
  await expect(nav).toBeHidden();
  await p.click('[data-layout]');
  await p.click('[data-reset-layout]');
  await p.keyboard.press('Escape');
  await expect(nav).toBeHidden();
  await p.click('[data-layout]');
  await p.click('[data-reset-layout]');
  await p.click('[data-apply-layout]');
  await expect(nav).toBeVisible();
  expect((await nav.boundingBox()).x).toBe(0);
  await p.click('[data-split]');
  await pick(p, 'sinopsis');
  await expect(handle).toHaveAttribute('aria-valuenow', '350');
  await p.click('[data-layout]');
  await p.uncheck('[name=navigation]');
  await p.click('[data-apply-layout]');
  await p.click('[data-show-nav]');
  await expect(nav).toBeVisible();
});

test('recorridos opcionales con teclado sin crear ni cambiar libros', async ({ page: p }) => {
  await p.goto('/');
  const tour = p.getByRole('dialog', { name: 'Primeros pasos' });
  const startTour = p.locator('main [data-tour]');
  await expect(tour).toHaveCount(0);
  await startTour.click();
  await expect(tour).toContainText('Empieza un libro');
  await p.keyboard.press('ArrowRight');
  await expect(tour).toContainText('respaldo');
  await p.keyboard.press('ArrowLeft');
  await p.keyboard.press('Escape');
  await expect(tour).toHaveCount(0);
  await expect(startTour).toBeFocused();
  await expect(p.locator('[data-volume]')).toHaveCount(0);
  await start(p);
  await p.click('[data-sidebar] [data-tour]');
  await p.click('[data-stop-tour]');
  await expect(tour).toHaveCount(0);
  await expect(p.locator('[data-ed-scene]')).toBeVisible();
  await p.click('[data-nav=bookHome]');
  await startTour.click();
  await expect(tour).toContainText('Retoma la escritura');
  for (let i = 0; i < 6 && (await tour.isVisible()); i++) {
    const a = await tour.locator('section').boundingBox(),
      b = await tour.locator('[data-spot]').boundingBox();
    expect(a.y + a.height <= b.y || a.y >= b.y + b.height).toBeTruthy();
    await p.click('[data-next-tour]');
  }
  await expect(tour).toHaveCount(0);
  await expect(p.locator('.nl-home')).toBeVisible();
});
