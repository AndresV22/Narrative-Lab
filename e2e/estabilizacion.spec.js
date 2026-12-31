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
}
