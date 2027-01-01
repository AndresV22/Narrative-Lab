import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';

test('biblioteca v6 de 50 libros y 150.000 palabras conserva los textos y el orden al exportar', async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 1536, height: 960 });
  await page.goto('/');
  const content = '<p>Clara cruzó la estación mientras Ivo miraba hacia el cielo.</p>'.repeat(50);
  const books = Array.from({ length: 50 }, (_, i) => ({
    id: 'b' + i,
    name: i ? 'Recuerdos del viaje ' + i : 'Ecos de Marte',
    chapters: [],
  }));
  books[0].chapters = Array.from({ length: 60 }, (_, i) => ({
    id: 'c' + i,
    order: i,
    title: 'Capítulo ' + (i + 1),
    scenes: Array.from({ length: 5 }, (_, j) => ({
      id: 's' + i + '_' + j,
      title: 'Escena ' + j,
      order: j,
      content,
    })),
  }));
  const chooser = page.waitForEvent('filechooser');
  await page.click('[data-act=import-ws]');
  await (
    await chooser
  ).setFiles({
    name: 'Biblioteca ficticia.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ schemaVersion: 6, books })),
  });
  await page.click('[data-imp=replace]');
  await page.click('[data-cf-ok]');
  await expect(page.locator('[data-volume]')).toHaveCount(50);
  await page.selectOption('[name=shelf-order]', 'progress');
  await expect(page.locator('[data-lib-open]').first()).toHaveAttribute('data-lib-open', 'b0');
  await page.click('[data-lib-open=b0]');
  await page.click('[data-nav=bookHome]');
  await expect(page.locator('.nl-home-grid')).toContainText('150.000');
  await page.click('[data-back]');
  await page.selectOption('[name=shelf-order]', 'title');
  await page.screenshot({ path: info.outputPath('shelf.png') });
  const download = page.waitForEvent('download');
  await page.click('[data-act=export-ws]');
  const saved = JSON.parse(await readFile(await (await download).path(), 'utf8'));
  expect(saved.books.map((b) => b.id)).toEqual(books.map((b) => b.id));
  expect(saved.books[0].chapters.flatMap((ch) => ch.scenes.map((sc) => sc.content))).toEqual(
    Array(300).fill(content)
  );
});
