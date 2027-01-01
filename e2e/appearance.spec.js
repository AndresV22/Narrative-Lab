import { test, expect } from '@playwright/test';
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
