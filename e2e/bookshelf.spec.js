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
  const mini = p.locator('[data-open-book] .nl-cover-type');
  await expect(mini).toHaveCount(2);
  await expect(mini.last()).toBeVisible();
  await expect(mini.last()).toContainText('Ecos de Marte');
  await p.screenshot({ path: info.outputPath('library.png') });
  await p.getByRole('button', { name: 'Organizar Compatibilidad 1.7.1 — ficticio' }).click();
  await p.keyboard.press('Escape');
  await p.getByRole('button', { name: /Favorito · Compatibilidad/ }).click();
  await p.getByRole('button', { name: /Organizar Compatibilidad/ }).click();
  await p.fill('[name=collection]', 'Pruebas');
  await p.click('dialog section form [type=submit]');
  await p.click('[data-library-filter=fav]');
  await expect(p.locator('[name=shelf-filter]')).toHaveValue('fav');
  await expect(p.locator('[data-lib-open]:visible')).toHaveCount(1);
  await p.click('[data-list]');
  await p.reload();
  await p.selectOption('[name=shelf-filter]', 'c:Pruebas');
  await p.click('[data-lib-open]:visible');
  await expect(p.locator('.nl-home')).toContainText('Progreso del libro');
  await p.screenshot({ path: info.outputPath('home.png') });
  await p.click('[data-continue]');
  await expect(p.locator('[data-ed-scene]')).toContainText('Compatibilidad');
});

test('colecciones múltiples, selección en bloque y compatibilidad local', async ({ page: p }) => {
  await p.goto('/');
  for (const name of ['El río', 'El mar']) {
    await p.click('[data-create-book]');
    await p.fill('#nl-name', name);
    await p.click('[data-save-meta]');
    await p.click('[data-back]');
  }
  const card = p.locator('[data-volume]').first();
  await card.evaluate((el) =>
    localStorage.setItem(
      'nl_shelf',
      JSON.stringify({ ['id:' + el.dataset.volume]: { collection: 'Anterior', favorite: true } })
    )
  );
  await p.reload();
  await expect(card.locator('[data-star]')).toHaveAttribute('aria-pressed', 'true');
  await p.click('[data-collection=""]');
  await p.fill('[name=collection]', 'Saga');
  await p.click('[data-all]');
  await p.click('.nl-organizer [type=submit]');
  await card.locator('[data-manage]').click();
  await expect(p.locator('[name=member]:checked')).toHaveCount(2);
  await p.click('[data-cancel]');
  await p.click('[data-library-filter="c:Saga"]');
  await expect(p.locator('[data-volume]:visible')).toHaveCount(2);
  await p.click('[data-collection=Saga]');
  await p.click('[data-none]');
  await p.click('.nl-organizer [type=submit]');
  await expect(p.locator('[data-no-books]')).toBeVisible();
  await p.click('[data-library-filter="c:Anterior"]');
  await expect(p.locator('[data-volume]:visible')).toHaveCount(1);
  await p.click('[data-volume]:visible [data-star]');
  await p.click('[data-library-filter=fav]');
  await expect(p.locator('[data-volume]:visible')).toHaveCount(0);
  await p.reload();
  await expect(p.locator('[data-volume]:visible')).toHaveCount(2);
  const select = p.locator('[name=shelf-filter]');
  await expect(select).toHaveCSS('appearance', 'none');
  await expect(select).toHaveCSS('padding-right', '32px');
  await expect(select).toHaveCSS('background-position', /11\.2px/);
  await expect(p.getByText('Palabras por libro').locator('..')).toHaveClass(/nl-tile/);
  await p.locator('[data-open-book]').first().click();
  await expect(p.locator('.nl-home')).toBeVisible();
});

test('eliminar una colección conserva el libro, sus favoritos y otras colecciones', async ({
  page: p,
}, info) => {
  await p.goto('/');
  await p.click('[data-create-book]');
  await p.click('[data-save-meta]');
  await p.click('[data-back]');
  await p.click('[data-star]');
  for (const name of ['Mar', 'Faro', 'Vacía']) {
    await p.click('[data-collection=""]');
    await p.fill('[name=collection]', name);
    if (name !== 'Vacía') await p.click('[data-all]');
    await p.click('.nl-organizer [type=submit]');
  }
  await p.click('[data-library-filter="c:Mar"]');
  for (const name of ['Mar', 'Vacía']) {
    await p.click(`[data-collection="${name}"]`);
    await p.click('[data-delete-collection]');
    if (name === 'Mar') await p.screenshot({ path: info.outputPath('eliminar-coleccion.png') });
    await p.click('[data-keep]');
    await expect(p.locator(`[data-collection="${name}"]`)).toHaveCount(1);
    await p.click('[data-delete-collection]');
    await p.click('[data-remove]');
    await expect(p.locator('[data-volume]')).toBeVisible();
  }
  await p.reload();
  await expect(p.locator('[data-collection=Mar],[data-collection="Vacía"]')).toHaveCount(0);
  await p.click('[data-library-filter="c:Faro"]');
  await expect(p.locator('[data-star]')).toHaveAttribute('aria-pressed', 'true');
});

test('Crear desde plantilla prepara los actos y el tablero de escritura', async ({ page: p }) => {
  await p.goto('/');
  await p.click('[data-act=template]');
  await p.locator('[data-tpl]').first().click();
  await p.click('[data-save-meta]');
  await p.click('[data-nav=acts]');
  await expect(p.getByText(/Acto III · Resolución/).first()).toBeVisible();
  await p.click('[data-nav=kanban]');
  await expect(p.locator('body')).toContainText('Escritura');
});
