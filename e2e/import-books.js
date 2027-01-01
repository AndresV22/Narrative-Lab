import { expect } from '@playwright/test';

export async function importBooks(page, books) {
  await page.goto('/');
  const chooser = page.waitForEvent('filechooser');
  await page.click('[data-act=import-ws]');
  await (
    await chooser
  ).setFiles({
    name: 'ejemplo.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ schemaVersion: 6, books })),
  });
  await page.click('[data-imp=replace]');
  await page.click('[data-cf-ok]');
  await expect(page.locator('[data-volume]')).toHaveCount(books.length);
}
