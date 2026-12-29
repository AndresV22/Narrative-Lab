import { test, expect } from '@playwright/test';
import { themes } from '../src/ui/themes.js';

function rgb(hex) {
  return (
    'rgb(' +
    hex
      .slice(1)
      .match(/../g)
      .map((n) => parseInt(n, 16))
      .join(', ') +
    ')'
  );
}

test('los cuatro temas cambian la biblioteca y la hoja sin modificar la escritura', async ({
  page,
}, info) => {
  await page.goto('/');
  const picker = page.getByRole('button', { name: 'Cambiar tema' });
  await picker.click();
  await page.click('#theme-picker [data-theme-id=lino]');
  await page.click('[data-create-book]');
  await page.click('[data-save-meta]');
  await page.click('[data-add-ch]');
  await page.click('[data-ch-text]');
  const host = page.locator('[data-ed-chapter]');
  await host.click();
  await page.keyboard.type('El jardin de la casa');
  await page.keyboard.press('Enter');
  await page.keyboard.type('Las ventanas miraban al bosque.');
  const html = await host.innerHTML();
  for (const [key, t] of Object.entries(themes)) {
    await picker.click();
    await page.click('#theme-picker [data-theme-id=' + key + ']');
    await expect(page.locator('body')).toHaveCSS('background-color', rgb(t.bg));
    await expect(page.locator('.nl-editor-sheet')).toHaveCSS('background-color', rgb(t.page));
    await expect(host.locator('p').first()).toHaveCSS('color', rgb(t.ink));
    expect(await host.innerHTML()).toBe(html);
    await page.screenshot({ path: info.outputPath(key + '.png') });
  }
  await page.click('[data-writing-mode=paper]');
  await expect(host.locator('p').first()).toHaveCSS('color', rgb('#382f26'));
  await page.click('[data-save-status]');
  await expect(page.locator('[data-save-status]')).not.toHaveAttribute('data-state', 'saving');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'salvia');
  await picker.click();
  await page.screenshot({ path: info.outputPath('selector.png') });
  await page.keyboard.press('Escape');
  await page.click('[data-action=app-settings]');
  await page.click('main [data-theme-id=brasas]');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'brasas');
});
