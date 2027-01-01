import { test, expect } from '@playwright/test';
import { importBooks } from './import-books.js';
import { readFile } from 'node:fs/promises';

test('biblioteca v6 de 50 libros y 150.000 palabras conserva los textos y el orden al exportar', async ({
  page,
  browser,
}, info) => {
  await page.setViewportSize({ width: 1536, height: 960 });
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
      title: 'Escena ' + (i * 5 + j + 1),
      order: j,
      content: content.replace('Clara', 'Clara' + (i * 5 + j + 1)),
    })),
  }));
  await importBooks(page, books);
  await page.selectOption('[name=shelf-order]', 'progress');
  await expect(page.locator('[data-lib-open]').first()).toHaveAttribute('data-lib-open', 'b0');
  await page.click('[data-lib-open=b0]');
  await page.click('[data-nav=bookHome]');
  await expect(page.locator('.nl-home-grid')).toContainText('150.000');
  for (const number of [1, 40, 80, 120, 160, 200, 240, 280, 300]) {
    await page.click('[data-open-document]');
    await page.fill('[name=find-document]', 'Escena ' + number);
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-ed-scene]')).toContainText('Clara' + number + ' cruzó');
  }
  const tabs = page.locator('[data-document]');
  await expect(tabs).toHaveCount(9);
  await expect(tabs.last()).toBeInViewport({ ratio: 1 });
  await tabs.last().focus();
  await page.keyboard.press('Home');
  await page.keyboard.press('Enter');
  await expect(tabs.first()).toBeInViewport({ ratio: 1 });
  await expect(page.locator('[data-ed-scene]')).toContainText('Clara1 cruzó');
  await page.click('[data-split]');
  await page.fill('[name=find-document]', 'Capítulo 60');
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-reference]')).toContainText('Clara300 cruzó');
  await page.click('[data-back]');
  await page.selectOption('[name=shelf-order]', 'title');
  await page.screenshot({ path: info.outputPath('shelf.png') });
  const download = page.waitForEvent('download');
  await page.click('[data-act=export-ws]');
  const saved = JSON.parse(await readFile(await (await download).path(), 'utf8'));
  function manuscript(ws) {
    return ws.books.map(({ id, name, chapters }) => [
      id,
      name,
      chapters.map((ch) => [ch.id, ch.title, ch.scenes.map((sc) => [sc.id, sc.title, sc.content])]),
    ]);
  }
  expect(manuscript(saved)).toEqual(manuscript({ books }));
  const fresh = await browser.newPage();
  try {
    await fresh.goto(page.url());
    const chooser = fresh.waitForEvent('filechooser');
    await fresh.click('[data-act=import-ws]');
    await (await chooser).setFiles(await (await download).path());
    await fresh.click('[data-imp=replace]');
    await fresh.click('[data-cf-ok]');
    await expect(fresh.locator('[data-volume]')).toHaveCount(50);
    await fresh.click('[data-lib-open=b0]');
    await expect(fresh.locator('[data-document]')).toHaveCount(0);
    await fresh.click('[data-back]');
    const second = fresh.waitForEvent('download');
    await fresh.click('[data-act=export-ws]');
    const roundTrip = JSON.parse(await readFile(await (await second).path(), 'utf8'));
    expect(manuscript(roundTrip)).toEqual(manuscript({ books }));
  } finally {
    await fresh.close();
  }
});
