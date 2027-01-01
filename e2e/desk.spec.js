import { test, expect } from '@playwright/test';

async function start(page) {
  await page.goto('/');
  await page.click('[data-create-book]');
  await page.click('[data-save-meta]');
  await page.click('[data-add-ch]');
  await page.fill('[data-ch-title]', 'El puerto');
  await page.click('[data-add-sc]');
  await page.fill('[data-sc-title]', 'La señal');
  await page.click('[data-ed-scene] p');
}

async function pick(page, name) {
  const dialog = page.locator('.nl-paper-dialog');
  await dialog.locator('[name=find-document]').fill(name);
  await dialog.locator('[name=find-document]').press('Enter');
}

for (const mode of ['normal', 'página'])
  test('pestañas y cursor en vista ' + mode, async ({ page: p }) => {
    await start(p);
    if (mode === 'página') {
      await p.click('[data-page-mode-toggle]');
      await p.click('[data-ed-scene] p');
    }
    const text =
      'Clara esperó en la puerta del observatorio. El último barco había dejado el puerto cuando la luz del faro se apagó sobre las rocas. ';
    for (let i = 0; i < 3; i++) {
      await p.keyboard.type(text.repeat(2));
      await p.keyboard.press('Enter');
    }
    await p.keyboard.type('Fin.');
    await p.keyboard.press('ArrowLeft');
    await p.click('[data-open-document]');
    await pick(p, 'sinopsis');
    await p.click('[data-ed] p');
    await p.keyboard.type('Faro');
    await p.click('[data-nav=characters]');
    await p.click('[data-add-char]');
    await p.fill('#character-name', 'Clara');
    await p.keyboard.press('Tab');
    const tab = p.locator('[data-document]');
    await expect(tab).toHaveCount(3);
    await tab.first().click();
    await expect(p.locator('[data-ed-scene]')).toBeFocused();
    await p.keyboard.type('al');
    await expect(p.locator('[data-ed-scene]')).toContainText('Final.');
    await p.keyboard.press('Shift+ArrowLeft');
    await p.keyboard.press('ControlOrMeta+c');
    await tab.nth(1).click();
    await expect(p.locator('[data-ed]')).toBeFocused();
    await p.keyboard.press('ControlOrMeta+v');
    await expect(p.locator('[data-ed]')).toContainText('Farol');
    await p.click('[data-close-tab]');
    await expect(tab).toHaveCount(2);
    await tab.last().click();
    await expect(p.locator('#character-name')).toHaveValue('Clara');
    await p.click('[data-back]');
    await expect(tab).toHaveCount(0);
    await p.click('[data-lib-open]');
    await expect(tab).toHaveCount(2);
    await tab.first().click();
    await expect(p.locator('[data-ed]')).toContainText('Farol');
  });
