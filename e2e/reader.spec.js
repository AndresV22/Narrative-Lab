import { test, expect } from '@playwright/test';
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
  await expect(p.locator('dialog aside')).toContainText('Pista');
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
  await p.click('text=Resolver');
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
  await p.getByRole('button', { name: 'Página siguiente' }).click();
  await expect.poll(() => article.evaluate((a) => a.scrollLeft)).toBeGreaterThan(0);
  await p.keyboard.press('ArrowLeft');
  await expect.poll(() => article.evaluate((a) => a.scrollLeft)).toBe(0);
  await p.click('dialog summary');
  await p.selectOption('dialog [name=layout]', 'double');
  await expect(article).toHaveCSS('column-count', '2');
  await p.click('dialog summary');
  await p.setViewportSize({ width: 390, height: 540 });
  await expect(article).toHaveCSS('column-count', '1');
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
