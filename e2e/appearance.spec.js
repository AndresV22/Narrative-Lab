import { test, expect } from '@playwright/test';

test('los cinco fondos cargan como imágenes desde la raíz de la aplicación', async ({ page }) => {
  await page.goto('./');
  for (const name of ['library', 'desk', 'forest', 'patio', 'hearth']) {
    if (name !== 'library') {
      await page.click('[data-background]');
      await page.locator('.nl-ambience select[name=library]').selectOption(name);
      await page.locator('.nl-ambience [value=save]').click();
    }
    const url = new URL(`backgrounds/${name}.jpg`, page.url()).href;
    const main = page.locator('[data-main]');
    await expect(page.locator('html')).toHaveCSS('--scene-library', `url("${url}")`);
    await main.evaluate(async (element) => {
      const image = new Image();
      image.src = getComputedStyle(element, '::before').backgroundImage.slice(5, -2);
      await image.decode();
    });
  }
});

test('fondos independientes, previsualización, imagen propia y cancelación', async ({ page }) => {
  await page.goto('/');
  await page.click('[data-background]');
  const dialog = page.locator('dialog.nl-ambience');
  await dialog.locator('select[name=editor]').selectOption('desk');
  await dialog.locator('select[name=library]').selectOption('forest');
  await dialog.locator('input[type=file]').setInputFiles('public/backgrounds/library.jpg');
  await expect(dialog.locator('select[name=library]')).toHaveValue('custom');
  await dialog.locator('[value=save]').click();
  await page.reload();
  await page.click('[data-background]');
  await expect(dialog.locator('select[name=editor]')).toHaveValue('desk');
  await expect(dialog.locator('select[name=library]')).toHaveValue('custom');
  await dialog.locator('[data-reset]').click();
  await page.keyboard.press('Escape');
  await page.click('[data-background]');
  await expect(dialog.locator('select[name=library]')).toHaveValue('custom');
});

test('el fondo automático sigue la paleta y respeta una elección fija', async ({ page }) => {
  await page.goto('/');
  const html = page.locator('html');
  for (const [theme, file] of Object.entries({
    lino: 'patio',
    brasas: 'hearth',
    salvia: 'forest',
    grafito: 'library',
  })) {
    await page.click('[popovertarget=theme-picker]');
    await page.click('#theme-picker [data-theme-id=' + theme + ']');
    await expect(html).toHaveCSS(
      '--scene-library',
      'url("' + new URL('backgrounds/' + file + '.jpg', page.url()).href + '")'
    );
    await expect(html).toHaveCSS('--scene-editor', 'none');
  }
  await page.click('[data-background]');
  await page.selectOption('dialog [name=library]', 'desk');
  await page.selectOption('dialog [name=editor]', 'theme');
  await page.click('dialog [value=save]');
  await page.click('[popovertarget=theme-picker]');
  await page.click('#theme-picker [data-theme-id=lino]');
  await page.reload();
  await expect(html).toHaveCSS('--scene-library', /desk\.jpg/);
  await expect(html).toHaveCSS('--scene-editor', /patio\.jpg/);
});
