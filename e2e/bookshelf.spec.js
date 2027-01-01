import { test, expect } from '@playwright/test';
test('colecciones locales, favoritos, inicio y última escena por libro', async ({
  page: p,
}, info) => {
  await p.goto('/');
  for (const title of ['Compatibilidad 1.7.1 — ficticio', 'Ecos de Marte']) {
    await p.click('[data-create-book]');
    await p.fill('#nl-name', title);
    await p.click('[data-save-meta]');
    await p.click('[data-add-ch]');
    await p.click('[data-add-sc]');
    await p.click('[data-ed-scene]');
    await p.keyboard.type(title);
    await p.click('[data-back]');
  }
  await p.screenshot({ path: info.outputPath('library.png') });
  await p.getByRole('button', { name: 'Organizar Compatibilidad 1.7.1 — ficticio' }).click();
  await p.check('[name=favorite]');
  await p.fill('[name=collection]', 'Pruebas');
  await p.click('dialog section form button');
  await p.click('[data-library-filter=fav]');
  await expect(p.locator('[name=shelf-filter]')).toHaveValue('fav');
  await expect(p.locator('[data-lib-open]:visible')).toHaveCount(1);
  await p.click('[data-list]');
  await p.reload();
  await p.selectOption('[name=shelf-filter]', 'c:Pruebas');
  await p.click('[data-lib-open]:visible');
  await p.click('[data-nav=bookHome]');
  await expect(p.locator('.nl-home')).toContainText('Progreso del libro');
  await p.screenshot({ path: info.outputPath('home.png') });
  await p.click('[data-continue]');
  await expect(p.locator('[data-ed-scene]')).toContainText('Compatibilidad');
});
