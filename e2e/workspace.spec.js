import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';

async function create(page) {
  await page.goto('/');
  await page.click('[data-create-book]');
  await page.click('[data-f=name]');
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.type('El atlas de la lluvia');
  await page.click('[data-save-meta]');
  await page.click('[data-add-ch]');
  await page.click('[data-add-sc]');
  await page.click('[data-ed-scene]');
  await page.keyboard.type('En la isla');
}

test('papel, escritura centrada y concentración no cambian el texto', async ({
  page,
}, testInfo) => {
  await create(page);
  await page.click('[data-writing-mode=paper]');
  await page.click('[data-writing-mode=typewriter]');
  await page.click('[data-writing-mode=focus]');
  await expect(page.locator('[data-nl-toolbar]')).toBeHidden();
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press('Enter');
    await page.keyboard.type('El invierno llegaba tarde a la costa del norte.');
  }
  await expect
    .poll(() =>
      page.evaluate(() => {
        const desk = document.querySelector('[data-nl-editor-desk]').getBoundingClientRect();
        const rect = window.getSelection().getRangeAt(0).getBoundingClientRect();
        return Math.abs(rect.top + rect.height / 2 - desk.top - desk.height / 2);
      })
    )
    .toBeLessThan(35);
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-nl-toolbar]')).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('editor.png') });
  await page.click('[data-back]');
  await page.screenshot({ path: testInfo.outputPath('biblioteca.png') });
  await page.click('[data-lib-open]');
  await page.click('[data-nav=chapters]');
  await page.click('[data-open-ch]');
  await page.click('[data-open-sc]');
  await expect(page.locator('.nl-paper.nl-typewriter p')).toHaveCount(13);
});

test('guarda, recupera la versión previa y protege otra pestaña', async ({ page, context }) => {
  await create(page);
  await page.keyboard.press('ControlOrMeta+s');
  await expect(page.locator('[data-save-status]')).toHaveAttribute('data-state', 'saved');
  const other = await context.newPage();
  await other.goto('/');
  await other.click('[data-lib-open]');
  await page.keyboard.type(' llovia');
  await page.keyboard.press('ControlOrMeta+s');
  await expect(page.locator('[data-save-status]')).toHaveAttribute('data-state', 'saved');
  await page.keyboard.press('ControlOrMeta+k');
  await page.keyboard.type('anterior');
  const pending = page.waitForEvent('download');
  await page.keyboard.press('Enter');
  const backup = JSON.parse(await readFile(await (await pending).path(), 'utf8'));
  expect(backup.schemaVersion).toBe(7);
  expect(backup.books[0].chapters[0].scenes[0].content).toBe('<p>En la isla</p>');
  await other.click('[data-nav=chapters]');
  await other.click('[data-add-ch]');
  await other.click('[data-save-status]');
  await expect(other.locator('[data-save-error]')).toContainText('Otra pestaña');
  await page.reload();
  await page.click('[data-lib-open]');
  await page.click('[data-nav=chapters]');
  await page.click('[data-open-ch]');
  await page.click('[data-open-sc]');
  await expect(page.locator('[data-ed-scene]')).toHaveText('En la isla llovia');
});

test('continuar devuelve al último manuscrito desde la biblioteca', async ({ page }) => {
  await create(page);
  await page.click('[data-save-status]');
  await expect(page.locator('[data-save-status]')).toHaveAttribute('data-state', 'saved');
  await page.reload();
  await page.click('[data-resume]');
  await expect(page.locator('[data-ed-scene]')).toHaveText('En la isla');
});

test('los paneles recuerdan el ancho sin modificar el manuscrito', async ({ page }) => {
  await page.goto('/');
  const separator = page.getByRole('separator', { name: 'Ancho de navegación' });
  await separator.press('ArrowRight');
  await expect(page.locator('[data-sidebar]')).toHaveCSS('width', '264px');
  await page.reload();
  await expect(page.locator('[data-sidebar]')).toHaveCSS('width', '264px');
  await separator.dblclick();
  await expect(page.locator('[data-sidebar]')).toHaveCSS('width', '256px');
});
