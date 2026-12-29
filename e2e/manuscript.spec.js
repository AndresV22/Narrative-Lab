import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
test.beforeEach(async ({ page: p }) => {
  await p.goto('/');
  await p.click('[data-create-book]');
  await p.click('[data-save-meta]');
  await p.click('[data-add-ch]');
  await p.click('[data-add-sc]');
  await p.click('[data-ed-scene]');
  await p.keyboard.type('El bosque');
});
test('versiones, papelera, lectura y reemplazo', async ({ page: p }) => {
  await p.click('[data-versions]');
  await p.click('[data-checkpoint]');
  await p.keyboard.press('Escape');
  await p.keyboard.type(' verde');
  await expect(p.locator('[data-ed-scene]')).toHaveText('El bosque verde');
  await p.click('[data-versions]');
  await p.click('[data-revert]');
  await expect(p.locator('[data-ed-scene]')).toHaveText('El bosque');
  await p.click('[data-back-sc]');
  await p.click('[data-del-sc]');
  await p.click('[data-cf-ok]');
  await p.click('[data-back-ch]');
  await p.click('[data-trash]');
  await p.click('[data-restore]');
  await p.click('[data-replace]');
  await p.locator('dialog input').first().fill('bosque');
  await p.locator('dialog input').last().fill('puerto');
  await p.click('[data-preview]');
  await p.click('[data-apply]');
  await p.click('[data-read]');
  await expect(p.locator('dialog article')).toContainText('El puerto');
});
test('consulta y diccionario sin alterar el texto, descarga opcional', async ({ page: p }) => {
  await p.click('[data-consult]');
  for (const name of ['Lugares', 'Notas', 'Diccionario'])
    await p.click('[data-tab="' + name + '"]');
  await p.locator('dialog textarea').fill('bosque');
  await p.getByText('Guardar diccionario').click();
  await p.keyboard.type(' azul');
  await expect(p.locator('[data-ed-scene]')).toHaveText('El bosque azul');
  await expect(p.locator('[data-dictionary]')).toHaveText('bosque');
  await p.click('[data-action=app-settings]');
  const download = p.waitForEvent('download');
  await p.selectOption('[data-auto-backup]', '15');
  const raw = JSON.parse(await readFile(await (await download).path(), 'utf8'));
  expect(raw.books[0].chapters[0].scenes[0].content.replaceAll('&nbsp;', ' ')).toBe(
    '<p>El bosque azul</p>'
  );
});

test('consulta por @nombre compuesto y regreso al manuscrito paginado', async ({ page }) => {
  await page.click('[data-nav=characters]');
  await page.click('[data-add-char]');
  await page.click('[data-save-char]');
  await page.click('[data-nav=chapters]');
  await page.click('[data-open-ch]');
  await page.click('[data-open-sc]');
  await page.click('[data-page-mode-toggle]');
  await page.locator('[data-ed-scene] p').click();
  await page.keyboard.press('End');
  await page.keyboard.type(' @Nuevo personaje');
  await expect(page.locator('[data-consult]')).toHaveText('@Nuevo personaje');
  await page.click('[data-consult]');
  await expect(page.locator('dialog details[open] summary')).toHaveText('Nuevo personaje');
  await page.waitForTimeout(550);
  await page.click('[data-return]');
  await page.keyboard.type(' vuelve');
  await expect(page.locator('[data-ed-scene]')).toHaveText('El bosque @Nuevo personaje vuelve');
});
