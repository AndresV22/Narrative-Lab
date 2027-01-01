import { expect, test } from '@playwright/test';

test('manual desde biblioteca, búsqueda sin tildes, navegación y vuelta al índice', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Manual de usuario' }).click();
  const search = page.getByRole('searchbox', { name: 'Buscar en el manual' });
  await search.fill('llave perdida xyz');
  await expect(page.getByText(/Sin resultados. Prueba/)).toBeVisible();
  await search.fill('margenes hoja');
  const topic = page.getByRole('button', { name: 'Vista de página y concentración' });
  await topic.click();
  await expect(page.locator('.nl-manual h1:visible')).toBeFocused();
  await page.locator('[data-next]').click();
  await expect(page.locator('.nl-manual article h1')).toHaveText('Consultar fichas y diccionario');
  await page.locator('[data-prev]').click();
  await page.getByText('← Volver al índice').click();
  await expect(search).toHaveValue('margenes hoja');
  await expect(topic).toBeFocused();
  await search.clear();
  await expect(page.getByRole('button', { name: 'Tu primer libro' })).toBeVisible();
});

test('el manual y la guía siguen accesibles con un libro y la barra contraída', async ({
  page,
}) => {
  await page.goto('/');
  await page.click('[data-create-book]');
  await page.fill('[data-f=name]', 'El faro');
  await page.click('[data-save-meta]');
  await page.click('[data-add-ch]');
  await page.click('[data-sidebar-collapse]');
  await page.setViewportSize({ width: 480, height: 760 });
  await page.locator('[data-nav=userManual]').click();
  await page
    .locator('.nl-manual')
    .getByRole('button', { name: 'Importar y fusionar JSON' })
    .click();
  await expect(page.locator('.nl-manual article')).toContainText('Fusionar (por id)');
  expect(
    await page.locator('main').evaluate((el) => el.scrollWidth - el.clientWidth)
  ).toBeLessThanOrEqual(1);
  await page.click('[data-act=writing-guide]');
  await expect(page.locator('[data-guide-open]').first()).toBeVisible();
  await page.click('[data-nav=chapters]');
  await expect(page.locator('[data-add-ch]')).toBeVisible();
});

test('el índice y sus artículos admiten los cuatro temas y navegación con teclado', async ({
  page,
}) => {
  await page.goto('/');
  await page.click('[data-sidebar-collapse]');
  await page.click('[data-nav=userManual]');
  const manual = page.locator('.nl-manual');
  for (const theme of ['lino', 'grafito', 'brasas', 'salvia']) {
    await page.getByRole('button', { name: 'Cambiar tema' }).click();
    await page.click('#theme-picker [data-theme-id=' + theme + ']');
    const first = manual.getByRole('button', { name: 'Tu primer libro' });
    await first.press('Enter');
    await expect(manual.locator('article ol')).toBeVisible();
    await manual.getByText('← Volver al índice').press('Enter');
    await expect(first).toBeFocused();
  }
});

test('el índice y la búsqueda llevan al plan semanal', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Manual de usuario' }).click();
  const topic = page.getByRole('button', { name: 'Plan semanal de escritura' });
  await expect(topic).toBeAttached();
  await page.getByRole('searchbox', { name: 'Buscar en el manual' }).fill('capitulos prioritarios');
  await topic.click();
  await expect(page.locator('.nl-manual article')).toContainText('Guardar semana');
});

test('consulta el temporizador desde el índice del manual', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Manual de usuario' }).click();
  await page.getByRole('searchbox', { name: 'Buscar en el manual' }).fill('Pomodoro');
  await page.getByRole('button', { name: 'Temporizador de escritura' }).click();
  await expect(page.locator('.nl-manual article')).toContainText('Siguiente bloque');
});

test('el índice y la búsqueda del manual explican las salidas de Publicación', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Manual de usuario' }).click();
  await page.getByRole('searchbox').fill('historial de exportaciones');
  await page.getByRole('button', { name: 'Historial de exportaciones' }).click();
  await expect(page.locator('.nl-manual article')).toContainText('Impresión solicitada');
  await page.locator('[data-prev]').click();
  await expect(page.locator('.nl-manual article h1')).toHaveText('Preparar un documento de Word');
});

test('el manual permite encontrar fondos e inicio por libro', async ({page}) => {
  await page.goto('/');
  await page.getByRole('button', {name:'Manual de usuario'}).click();
  const search = page.getByRole('searchbox',{name:'Buscar en el manual'});
  for (const [topic,description] of [['Fondos personalizados','Imagen propia'],['Inicio del libro','Continuar escribiendo']]) {
    await search.fill(topic);
    await page.locator('.nl-manual nav').getByRole('button',{name:topic,exact:true}).click();
    await expect(page.locator('.nl-manual article')).toContainText(description);
    await page.locator('.nl-manual article [data-index]').first().click();
  }
});
