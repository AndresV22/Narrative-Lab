import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import JSZip from 'jszip';

async function review(page) {
  await page.goto('/');
  const file = page.waitForEvent('filechooser');
  await page.click('[data-act=import-ws]');
  const book = {
    id: 'b',
    name: 'Bruma',
    chapters: [
      {
        id: 'c',
        title: 'Puerto',
        scenes: [
          { id: 's', title: 'Marea', content: '<p>—Hola —dijo Ana.</p><p>Eco  cercano.</p>' },
        ],
      },
    ],
    editorComments: [
      { id: 'm', sourceKind: 'scene', sourceId: 's', chapterId: 'c', body: 'Comprobar saludo' },
    ],
  };
  await (
    await file
  ).setFiles({
    name: 'test.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ schemaVersion: 7, books: [book] })),
  });
  await page.click('[data-imp=replace]');
  await page.click('[data-cf-ok]');
  await page.click('[data-open-book=b]');
  await page.click('[data-nav=styleReview]');
}
test('estadísticas y comentarios compartidos con el lector', async ({ page }) => {
  await review(page);
  await page.click('[data-tab=stats]');
  await expect(page.locator('[data-rhythm]')).toContainText('20% diálogo');
  await page.selectOption('[aria-label="Comparar por"]', 'alerts');
  await expect(page.locator('[data-rhythm] strong')).toHaveText('1');
  await page.click('[data-tab=comments]');
  await expect(page.locator('.nl-style article')).toContainText('Puerto');
  await page.getByText('Resolver', { exact: true }).click();
  await page.getByText('Ver resueltos').click();
  await expect(page.locator('.nl-style article')).toContainText('Comprobar saludo');
  await page.click('[data-nav=reader]');
  await page.getByRole('button', { name: /Revisión ·/ }).click();
  const reader = page.getByRole('dialog', { name: 'Modo lectura' });
  await reader.getByText('Reabrir', { exact: true }).click();
  await reader.getByRole('button', { name: 'Cerrar', exact: true }).click();
  await expect(
    page.locator('.nl-style article').getByText('Resolver', { exact: true })
  ).toBeVisible();
});
test('informe CSV, Word y vista de impresión', async ({ page }) => {
  await review(page);
  await page.click('[data-export-style] summary');
  for (const format of ['csv', 'docx']) {
    const wait = page.waitForEvent('download');
    await page.click('[data-format=' + format + ']');
    const data = await readFile(await (await wait).path());
    const text =
      format === 'csv'
        ? data.toString()
        : await (await JSZip.loadAsync(data)).file('word/document.xml').async('string');
    for (const word of ['Puerto', 'Comprobar saludo', 'Tipografía', 'Diversidad'])
      expect(text).toContain(word);
  }
  await page.evaluate(() => {
    window.print = () => {
      window.report = document.querySelector('#nl-print-root').textContent;
    };
  });
  await page.click('[data-format=pdf]');
  expect(await page.evaluate(() => window.report)).toContain('Comprobar saludo');
});
for (const paged of [false, true])
  test(
    'estilo en vivo sin modificar el documento · ' + (paged ? 'página' : 'continua'),
    async ({ page }) => {
      await page.goto('/');
      await page.click('[data-create-book]');
      await page.click('[data-save-meta]');
      await page.click('[data-add-ch]');
      await page.click('[data-add-sc]');
      if (paged) await page.click('[data-page-mode-toggle]');
      const host = page.locator('[data-ed-scene]');
      const button = page.locator('[data-style-live]');
      await expect(button).toHaveAttribute('aria-pressed', 'false');
      await button.click();
      await page.check('[data-live-toggle]');
      await page.keyboard.press('Escape');
      await host.locator('p').first().click();
      for (let i = 0; i < 14; i++) {
        await page.keyboard.type(
          'La luz del faro recorria la orilla mientras el barco se acercaba al puerto bajo la lluvia del invierno.'
        );
        await page.keyboard.press('Enter');
      }
      await page.keyboard.type('Cobre, cobre, cobre.');
      const marks = () =>
        page.evaluate(() => Array.from(CSS.highlights.get('nl-advice') || [], (r) => r.toString()));
      await expect.poll(marks).toContain('cobre');
      const html = await host.innerHTML();
      await button.click();
      await page.uncheck('[data-rule=repeat]');
      await expect.poll(marks).not.toContain('cobre');
      await page.uncheck('[data-live-toggle]');
      await page.keyboard.press('Escape');
      await expect(host).toHaveText(/Cobre, cobre, cobre/);
      expect(await host.innerHTML()).toBe(html);
      expect(await page.evaluate(() => CSS.highlights.has('nl-advice'))).toBe(false);
    }
  );

test('un capítulo vacío queda fuera de la comparación y permite ir al texto',async ({page})=>{
  await page.goto('/');
  await page.click('[data-create-book]');
  await page.click('[data-save-meta]');
  await page.click('[data-add-ch]');
  await page.click('[data-nav=styleReview]');
  await page.click('[data-tab=stats]');
  await expect(page.locator('[data-rhythm] progress')).toHaveCount(0);
  await page.locator('[data-rhythm] button').first().click();
  await expect(page.locator('[data-ed-chapter]')).toBeVisible();
});
