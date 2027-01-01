import { test, expect } from '@playwright/test';
import { importBooks } from './import-books.js';
async function read(p) {
  await p.goto('/');
  await p.click('[data-create-book]');
  await p.click('[data-save-meta]');
  await p.click('[data-add-ch]');
  await p.fill('[data-ch-title]', 'El puerto');
  await p.click('[data-ch-text]');
  await p.click('[data-ed-chapter] p');
  for (let i = 0; i < 14; i++) {
    await p.keyboard.type(
      'El faro de la costa refleja las luces del puerto y las barcas que vuelven.'
    );
    await p.keyboard.press('Enter');
  }
  await p.click('[data-nav=reader]');
  await p.locator('dialog nav button').first().click();
}
test('reanuda el libro desde biblioteca', async ({ page: p }) => {
  await read(p);
  await p.click('dialog [aria-label=Cerrar]');
  await p.click('[data-back]');
  await p.getByText(/Continuar leyendo/).click();
  await expect(p.locator('dialog article')).toContainText('El faro');
});
test('indicadores configurables', async ({ page: p }) => {
  await read(p);
  await expect(p.locator('dialog footer')).toContainText('Libro');
  await p.click('dialog summary');
  await p.selectOption('[name=indicators]', 'off');
  await expect(p.locator('dialog progress')).toBeHidden();
});
test('papel y sangría independientes', async ({ page: p }) => {
  await read(p);
  await p.click('dialog summary');
  await p.selectOption('[name=paper]', 'sepia');
  await p.selectOption('[name=indent]', 'yes');
  await expect(p.locator('dialog .nl-prose p').first()).toHaveCSS('text-indent', '30px');
});
test('exportar con opciones', async ({ page: p }) => {
  await read(p);
  await p.getByRole('dialog').getByText('Exportar', { exact: true }).click();
  await p.check('dialog [data-scene-titles]');
  const file = p.waitForEvent('download');
  await p.click('dialog [data-exp=txt]');
  expect((await file).suggestedFilename()).toMatch(/txt$/);
});
test('marcadores independientes', async ({ page: p }) => {
  await read(p);
  await p.locator('dialog').getByText('Marcadores', { exact: true }).click();
  await p.click('text=Marcar aquí');
  await p.fill('[data-mark-name]', 'Pista');
  await p.click('text=Guardar marcador');
  await p.locator('dialog aside').getByText('Pista').click();
  expect(await p.evaluate(() => getSelection().isCollapsed)).toBe(true);
  await expect(p.locator('dialog [data-nl-highlight-id]')).toHaveCount(0);
});
async function choose(p, label) {
  await p.locator('dialog .nl-prose p').first().dblclick();
  await p.locator('.nl-read-selection').getByText(label, { exact: true }).click();
}
test('destacado compartido', async ({ page: p }) => {
  await read(p);
  await choose(p, 'Destacar');
  await expect(p.locator('dialog [data-nl-highlight-id]')).toBeVisible();
  await p.click('dialog [aria-label=Cerrar]');
  await p.click('[data-nav=highlights]');
  await expect(p.locator('[data-open-hl]')).toHaveCount(1);
});
test('corregir y volver', async ({ page: p }) => {
  await read(p);
  await choose(p, 'Editar');
  await p.keyboard.type('Nueva ');
  await p.getByText('← Volver a la lectura').click();
  await expect(p.locator('dialog article')).toContainText('Nueva');
});
test('resolver comentarios de lectura', async ({ page: p }) => {
  await read(p);
  await choose(p, 'Comentar');
  await p.fill('dialog aside textarea', 'Verificar');
  await p.click('text=Guardar comentario');
  await p.getByText('Revisión · 1').click();
  await expect(p.locator('dialog aside h3')).toHaveText('Comentarios sin resolver · 1');
  await expect(p.locator('dialog aside small')).toHaveText('El puerto');
  await p.getByRole('button', { name: 'Resolver', exact: true }).click();
  await expect(p.locator('dialog aside h3')).toHaveText('Comentarios resueltos · 1');
  await expect(p.locator('dialog aside')).toContainText('Reabrir');
});
test('búsqueda literal y mayúsculas', async ({ page: p }) => {
  await read(p);
  await p.locator('dialog').getByText('Buscar', { exact: true }).click();
  await p.fill('.nl-find input[type=search]', 'FARO');
  await expect(p.locator('.nl-find')).toContainText('1 de 14');
  await p.click('.nl-find button');
  await expect(p.locator('.nl-find')).toContainText('14 de 14');
  await p.check('.nl-find input[type=checkbox]');
  await expect(p.locator('.nl-find')).toContainText('0 resultados');
});
test('paginación y doble página', async ({ page: p }) => {
  await read(p);
  await p.click('dialog summary');
  await p.selectOption('dialog [name=layout]', 'page');
  await p.click('dialog summary');
  const article = p.locator('dialog article');
  await expect(article).toHaveCSS('column-count', '1');
  expect(await article.evaluate((el) => (el.clientHeight * 1) / el.clientWidth)).toBeCloseTo(
    1.414,
    1
  );
  await p.getByRole('button', { name: 'Página siguiente' }).click();
  await expect.poll(() => article.evaluate((a) => a.scrollLeft)).toBeGreaterThan(0);
  await p.keyboard.press('ArrowLeft');
  await expect.poll(() => article.evaluate((a) => a.scrollLeft)).toBe(0);
  await p.click('dialog summary');
  await p.selectOption('dialog [name=layout]', 'double');
  await expect(article).toHaveCSS('column-count', '2');
  expect(await article.evaluate((el) => (el.clientHeight * 2) / el.clientWidth)).toBeCloseTo(
    1.414,
    1
  );
  await p.click('dialog summary');
  const next = p.getByRole('button', { name: 'Página siguiente' });
  await expect(next).toBeEnabled();
  await next.click();
  await expect
    .poll(() => article.evaluate((el) => el.scrollLeft / el.clientWidth))
    .toBeCloseTo(1, 2);
  await p.keyboard.press('ArrowLeft');
  await expect.poll(() => article.evaluate((el) => el.scrollLeft)).toBe(0);
  await p.setViewportSize({ width: 390, height: 540 });
  await expect(article).toHaveCSS('column-count', '1');
  expect(await article.evaluate((el) => (el.clientHeight * 1) / el.clientWidth)).toBeCloseTo(
    1.414,
    1
  );
  await article.evaluate((el) => {
    const touch = (clientX) => new Touch({ identifier: 1, target: el, clientX, clientY: 270 });
    el.dispatchEvent(new TouchEvent('touchstart', { touches: [touch(320)] }));
    el.dispatchEvent(new TouchEvent('touchend', { changedTouches: [touch(60)] }));
  });
  await expect.poll(() => article.evaluate((a) => a.scrollLeft)).toBeGreaterThan(0);
});

test('el comentario viaja al editor y se resuelve allí', async ({ page: p }) => {
  await read(p);
  await choose(p, 'Comentar');
  await p.fill('dialog aside textarea', 'Ajustar');
  await p.click('text=Guardar comentario');
  await choose(p, 'Editar');
  await expect(p.locator('[data-ed-chapter] .nl-comment-mark').first()).toBeVisible();
  if (!(await p.locator('[data-comment-resolve]').isVisible()))
    await p.click('[data-comments-panel-toggle]');
  await p.click('[data-comment-resolve]');
  await p.getByText('← Volver a la lectura').click();
  await p.getByText('Revisión · 0').click();
  await expect(p.locator('dialog aside')).toContainText('Reabrir');
});
test('copiar desde el lector y pegar en la búsqueda', async ({ page: p }) => {
  await p.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await read(p);
  await choose(p, 'Copiar');
  await p.locator('dialog').getByText('Buscar', { exact: true }).click();
  const field = p.locator('.nl-find input[type=search]');
  await field.press('ControlOrMeta+v');
  await expect(field).not.toHaveValue('');
  await expect(p.locator('.nl-find')).toContainText('1 de');
});
test('cambiar tipografía conserva el lugar y se puede volver al inicio', async ({ page: p }) => {
  await read(p);
  const section = p.locator('dialog section');
  await section.evaluate((el) => (el.scrollTop = el.scrollHeight));
  await expect(p.locator('dialog footer')).toContainText('100%');
  await p.click('dialog summary');
  await p.selectOption('dialog [name=font-size]', '2rem');
  await p.click('dialog summary');
  await expect.poll(() => section.evaluate((el) => el.scrollTop)).toBeGreaterThan(200);
  await p.getByText('Desde el inicio').click();
  await expect(p.locator('dialog footer')).toContainText('Libro 0%');
});

test('el marcador recupera la selección desde la lista y desde revisión', async ({ page: p }) => {
  await read(p);
  await p.locator('dialog .nl-prose p').first().dblclick();
  const selection = () => p.evaluate(() => getSelection().toString());
  const quote = await selection();
  expect(quote.trim()).toBeTruthy();
  await expect(p.locator('.nl-read-selection')).toHaveCSS('gap', '8px');
  await p.locator('.nl-read-selection').getByText('Marcar', { exact: true }).click();
  await p.fill('[data-mark-name]', 'Detalle');
  await p.click('text=Guardar marcador');
  await p.click('text=Cerrar panel');
  await p.click('dialog [aria-label=Cerrar]');
  await p.click('[data-nav=reader]');
  await p.locator('dialog form').getByText('Marcadores', { exact: true }).click();
  await p.locator('dialog aside').getByText('Detalle').click();
  await expect.poll(selection).toBe(quote);
  await p.locator('dialog form').getByText('Revisión').click();
  await p.locator('dialog aside').getByText('Detalle').click();
  await expect.poll(selection).toBe(quote);
});

test('quitar el destacado elimina también la frase y evita capas', async ({ page: p }) => {
  await read(p);
  await choose(p, 'Destacar');
  await p.locator('dialog [data-nl-highlight-id]').dblclick();
  await p.getByRole('button', { name: 'Quitar destacado' }).click();
  await expect(p.locator('dialog [data-nl-highlight-id]')).toHaveCount(0);
  await p.click('dialog [aria-label=Cerrar]');
  await p.click('[data-nav=highlights]');
  await expect(p.locator('[data-open-hl]')).toHaveCount(0);
});

test('ritmo personalizado, contorno y justificación predeterminada', async ({ page: p }) => {
  await read(p);
  await expect(p.locator('dialog article')).toHaveCSS('text-align', 'justify');
  await expect(p.locator('dialog summary')).toHaveCSS('border-top-width', '1px');
  await p.click('dialog summary');
  await p.selectOption('[name=speed]', 'custom');
  await p.fill('[name=customSpeed]', '40');
  await p.locator('[name=customSpeed]').blur();
  await expect(p.locator('dialog footer')).toContainText('6 min');
  await p.click('dialog [aria-label=Cerrar]');
  await p.click('[data-nav=reader]');
  await p.click('dialog summary');
  await expect(p.locator('[name=customSpeed]')).toHaveValue('40');
  await p.click('text=Restablecer');
  await expect(p.locator('[name=customSpeed]')).toBeHidden();
});

test('los paneles dejan accesible la barra en pantalla completa', async ({ page: p }) => {
  await read(p);
  const reader = p.locator('dialog.nl-reader');
  const toolbar = reader.locator('form');
  const drawer = reader.locator('aside');
  const press = (name) => toolbar.getByRole('button', { name, exact: true }).click();
  await press('Pantalla completa');
  await expect.poll(() => p.evaluate(() => !!document.fullscreenElement)).toBe(true);
  await press('Marcadores');
  await expect(drawer).toBeVisible();
  await press('Buscar');
  await expect(reader.getByRole('searchbox')).toBeFocused();
  await reader.getByRole('button', { name: 'Cerrar búsqueda' }).click();
  await press('Revisión · 0');
  await expect(drawer.locator('h2')).toHaveText('Revisión');
  await toolbar.locator('summary').click();
  await toolbar.locator('[name=layout]').selectOption('double');
  await toolbar.locator('summary').click();
  await press('Exportar');
  await expect(drawer.locator('h2')).toHaveText('Exportar libro');
  await press('Salir de pantalla completa');
  await expect.poll(() => p.evaluate(() => !document.fullscreenElement)).toBe(true);
  await press('Cerrar');
  await expect(reader).toHaveCount(0);
});

test('los controles de pantalla completa quedan fuera del borde de la ventana', async ({
  page: p,
}) => {
  await read(p);
  const form = p.locator('dialog.nl-reader form');
  await form.getByText('Pantalla completa', { exact: true }).click();
  await expect.poll(() => p.evaluate(() => !!document.fullscreenElement)).toBe(true);
  async function clickAtCenter(name) {
    const box = await form.getByText(name, { exact: true }).boundingBox();
    expect(box.y).toBeGreaterThanOrEqual(48);
    await p.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  }
  await clickAtCenter('Revisión · 0');
  await expect(p.locator('dialog aside')).toBeVisible();
  await p.getByText('Cerrar panel', { exact: true }).click();
  await clickAtCenter('Buscar');
  await expect(p.getByRole('searchbox')).toBeFocused();
  await clickAtCenter('Aa');
  await expect(form.locator('[name=font-family]')).toBeVisible();
  await clickAtCenter('Salir de pantalla completa');
  await expect.poll(() => p.evaluate(() => !document.fullscreenElement)).toBe(true);
});

test('el lector se cierra pulsando fuera y permite seleccionar dentro', async ({ page: p }) => {
  await read(p);
  const reader = p.locator('dialog.nl-reader');
  await reader.locator('article p').first().click();
  await expect(reader).toBeVisible();
  await p.mouse.click(2, 2);
  await expect(reader).toHaveCount(0);
});

test('el lector reabre el párrafo visible y conserva el porcentaje del libro', async ({ page }) => {
  const content = Array.from(
    { length: 100 },
    (_, i) =>
      '<p>Entrada ' +
      String(i).padStart(2, '0') +
      ' del diario de viaje. Las olas alcanzaron el faro antes del alba.</p>'
  ).join('');
  await importBooks(page, [
    { id: 'b', name: 'El faro', chapters: [{ id: 'c', title: 'Viaje', content }] },
  ]);
  await page.click('[data-lib-open]');
  await page.click('[data-nav=reader]');
  const target = page.locator('.nl-reader .nl-prose p').nth(17);
  const footer = page.locator('.nl-reader footer');
  await target.evaluate((el) => el.scrollIntoView({ block: 'start' }));
  await expect(footer).toContainText('Libro 17%');
  await page.mouse.click(2, 2);
  await expect(footer).toHaveCount(0);
  await page.click('[data-nav=reader]');
  await expect(target).toBeInViewport();
  await expect(footer).toContainText('Libro 17%');
  await page.click('dialog [aria-label=Cerrar]');
  await page.reload();
  await page.getByText(/Continuar leyendo/).click();
  await expect(target).toBeInViewport();
  await expect(footer).toContainText('Libro 17%');
});
