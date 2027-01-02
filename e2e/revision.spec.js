import { test, expect } from '@playwright/test';
function sample() {
  const characters = [
    'Clara',
    'Tomás',
    'Inés',
    'Daniel',
    'Elena',
    'Mateo',
    'Lucía',
    'Bruno',
    'Úrsula',
  ].map((name, i) => ({ id: 'p' + i, name }));
  const relationships = [];
  function link(type, a, b, role = '') {
    const [from, to] = type.split('_');
    relationships.push({
      id: 'r' + relationships.length,
      type,
      from: { kind: from, id: a },
      to: { kind: to, id: b },
      meta: { role },
    });
  }
  for (const [a, b, r] of [
    [1, 0, 'padre'],
    [2, 0, 'madre'],
    [1, 3, 'padre'],
    [2, 3, 'madre'],
    [3, 4, 'casados'],
    [5, 2, 'padre'],
    [6, 2, 'madre'],
    [4, 7, 'madre'],
  ])
    link('character_character', 'p' + a, 'p' + b, r);
  const chapters = Array.from({ length: 120 }, (_, i) => ({
    id: 'c' + i,
    title: 'Refugio ' + (i + 1),
    order: i,
    chapterGoal: 'Llegar',
    content: '<p>El viento gira.</p>',
  }));
  chapters.forEach((c, i) => link('character_chapter', 'p' + (i % 8), c.id));
  link('character_event', 'p8', 'e0');
  const events = ['22/05/1990', 'Invierno', '12/05/1990'].map((dateLabel, i) => ({
    dateLabel,
    id: 'e' + i,
    title: ['Tormenta', 'Niebla', 'Calma'][i],
    sortKey: i,
  }));
  const item = { id: 'test', title: 'Borrador', content: '<p>El faro</p>' };
  const highlights = ['note', 'extra', 'worldRule'].map((sourceKind) => ({
    id: 'h' + sourceKind,
    bookId: 'libro',
    sourceKind,
    sourceId: 'test',
    excerpt: 'Luz ' + sourceKind,
  }));
  return {
    schemaVersion: 7,
    exportFormatVersion: 1,
    books: [
      {
        id: 'libro',
        name: 'Prueba 121',
        characters,
        relationships,
        chapters,
        events,
        plots: [{ id: 'plot', title: 'Rescate' }],
        notes: [item],
        extraBlocks: [item],
        rules: [item],
        highlights,
      },
    ],
  };
}
async function open(page, view, data = sample()) {
  await page.goto('/');
  const chooser = page.waitForEvent('filechooser');
  await page.click('[data-act=import-ws]');
  await (
    await chooser
  ).setFiles({
    name: 'anterior.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(data)),
  });
  await page.click('[data-imp=replace]');
  await page.click('[data-cf-ok]');
  await page.click('[data-open-book=libro]');
  await page.click('[data-nav=' + view + ']');
}
test('Tramas conserva los cambios al añadir y quitar hitos', async ({ page }) => {
  await open(page, 'plots');
  await page.click('[data-open-plot]');
  await page.fill('[data-plot-goal]', 'Salvar el faro');
  await page.click('[data-plot-add-milestone]');
  await page.fill('[data-mile-title]', 'Subir');
  await page.check('[data-mile-done]');
  await page.click('[data-plot-add-milestone]');
  await page.locator('[data-mile-del]').last().click();
  await expect(page.locator('[data-plot-goal]')).toHaveValue('Salvar el faro');
  await expect(page.locator('[data-mile-title]')).toHaveValue('Subir');
  await expect(page.locator('[data-mile-done]')).toBeChecked();
});
test('Eventos conserva el borrador al vincular y quitar personajes', async ({ page }) => {
  await open(page, 'timeline');
  await page.click('[data-timeline-ev=e1]');
  await page.fill('[data-ev-title]', 'Niebla gris');
  await page.fill('[data-ev-body]', 'El puerto');
  await page.check('[data-person][value=p0]');
  await page.click('[data-ev-link-char]');
  await page.click('[data-ev-unlink-char]');
  await expect(page.locator('[data-ev-title]')).toHaveValue('Niebla gris');
  await expect(page.locator('[data-ev-body]')).toHaveValue('El puerto');
});
test('Fechas antiguas se conservan al guardar y admiten reemplazo', async ({ page }) => {
  await open(page, 'timeline');
  await page.click('[data-timeline-ev=e1]');
  await page.click('[data-save-ev]');
  await expect(page.locator('[data-timeline-ev=e1]')).toContainText('Invierno');
  await page.click('[data-timeline-ev=e1]');
  await page.fill('[data-ev-date]', '1990-05-24');
  await page.click('[data-save-ev]');
  await expect(page.locator('[data-timeline-ev=e1]')).toContainText('24/05/1990');
});
for (const [view, key] of [
  ['worldRules', 'world-rule'],
  ['extras', 'extra'],
  ['notes', 'note'],
]) {
  test('Título sin perder el foco en ' + view, async ({ page }) => {
    await open(page, view);
    await page.click('[data-open-' + key + ']');
    const title = page.locator('[data-' + key + '-title]');
    await title.fill('La señal');
    await expect(page.locator('[data-save-status]')).toContainText('Pendiente');
    await title.press('ControlOrMeta+s');
    await expect(page.locator('[data-save-status]')).toContainText('Guardado');
    await page.reload();
    await page.click('[data-lib-open]');
    await page.click('[data-nav=' + view + ']');
    await expect(page.locator('[data-open-' + key + ']')).toContainText('La señal');
  });
}
for (const [view, key, source] of [
  ['worldRules', 'world-rule', 'worldRule'],
  ['extras', 'extra', 'extra'],
  ['notes', 'note', 'note'],
]) {
  test('Frases sin origen en ' + view, async ({ page }) => {
    await open(page, view);
    await page.click('[data-del-' + key + ']');
    await page.click('[data-cf-ok]');
    await page.click('[data-nav=highlights]');
    await page.click('[data-open-hl=h' + source + ']');
    await expect(page.locator('[data-go-hl]')).toBeDisabled();
    await expect(page.locator('main')).toContainText('Origen: no disponible');
  });
}

test('Asistente avisa de datos incompletos y duplicados sin perder la descripción', async ({
  page,
}) => {
  await open(page, 'relations');
  await page.click('[data-rel-open-wizard]');
  await page.click('[data-rel-wiz-pick=pc]');
  await page.click('[data-wz-pc-add]');
  await expect(page.locator('#nl-toast-host')).toContainText('Completa');
  await page.selectOption('[data-wz-pc-char]', 'p0');
  await page.selectOption('[data-wz-pc-ch]', 'c0');
  await page.fill('[data-wz-pc-desc]', 'Descubre la carta');
  await page.click('[data-wz-pc-add]');
  await expect(page.locator('#nl-toast-host')).toContainText('ya existe');
  await expect(page.locator('[data-wz-pc-desc]')).toHaveValue('Descubre la carta');
  await page.selectOption('[data-wz-pc-ch]', 'c1');
  await page.click('[data-wz-pc-add]');
  await expect(page.locator('[data-rel-modal]')).toBeHidden();
  await expect(page.locator('#nl-toast-host')).toContainText('Relación creada');
});

test('Relaciones pagina, busca sin tildes, filtra y permite editar y eliminar', async ({
  page,
}) => {
  await open(page, 'relations');
  const root = page.locator('[data-relation-list]');
  const count = root.locator('[data-rel-count]');
  const query = root.locator('[data-rel-query]');
  const kind = root.locator('[data-rel-kind]');
  const filter = root.locator('[data-rel-filter]');
  await expect(count).toContainText('1–20 de 129');
  await expect(root.locator('li')).toHaveCount(20);
  await root.locator('[data-rel-next]').click();
  await expect(count).toContainText('21–40 de 129');
  await kind.selectOption('character_chapter');
  await expect(count).toContainText('1–20 de 120');
  await query.fill('ursula');
  await expect(count).toContainText('Sin coincidencias');
  await kind.selectOption('');
  await expect(root.locator('li')).toHaveCount(1);
  await expect(count).toHaveText('1 relación');
  await root.locator('summary').click();
  await root.locator('textarea').fill('Anuncio en el muelle');
  await root.locator('input[type=checkbox]').uncheck();
  await query.fill('muelle anuncio');
  await filter.selectOption('shown');
  await expect(count).toContainText('Sin coincidencias');
  await filter.selectOption('hidden');
  await expect(root.locator('li')).toContainText('Úrsula');
  await root.locator('summary').click();
  await expect(root.locator('textarea')).toHaveValue('Anuncio en el muelle');
  await root.locator('[data-rel-del]').click();
  await page.click('[data-cf-ok]');
  await expect(count).toContainText('Sin coincidencias');
  await root.locator('[data-rel-clear]').click();
  await expect(count).toContainText('1–20 de 128');
  await page.locator('.nl-quick-links summary').click();
  await expect(page.locator('[data-rel-pc-add]')).toBeVisible();
});

test('Análisis y mapa con personajes vinculados a eventos y varias generaciones', async ({
  page,
}) => {
  await open(page, 'analysis');
  await expect(page.locator('main')).not.toContainText('Úrsula» sin vínculos');
  await expect(page.locator('main')).toContainText('Orden vs fecha');
  await page.click('[data-nav=graph]');
  await page.selectOption('[data-graph-root]', 'p0');
  const nodes = page.locator('.nl-graph-nodes rect');
  await expect(nodes).toHaveCount(8);
  const boxes = await nodes.evaluateAll((items) =>
    items.map((item) => item.getBoundingClientRect().toJSON())
  );
  const svg = page.locator('.nl-graph-pan-zoom svg');
  const bounds = await svg.boundingBox();
  for (const box of boxes) {
    expect(box.left).toBeGreaterThanOrEqual(bounds.x);
    expect(box.right).toBeLessThanOrEqual(bounds.x + bounds.width);
    expect(box.top).toBeGreaterThanOrEqual(bounds.y);
    expect(box.bottom).toBeLessThanOrEqual(bounds.y + bounds.height);
  }
  const initial = await svg.getAttribute('viewBox');
  await page.getByRole('button', { name: 'Raíz', exact: true }).click();
  await expect(svg).not.toHaveAttribute('viewBox', initial);
  await page.getByTitle('Ajustar vista al grafo completo').click();
  await expect(svg).toHaveAttribute('viewBox', initial);
  for (const a of boxes)
    for (const b of boxes)
      if (a !== b && a.y === b.y) expect(a.right <= b.left || b.right <= a.left).toBeTruthy();
});

test('Eliminar una trama desde el editor devuelve al listado', async ({ page }) => {
  await open(page, 'plots');
  await page.click('[data-open-plot]');
  await page.click('[data-del-plot-editor]');
  await page.click('[data-cf-ok]');
  await expect(page.locator('[data-add-plot]')).toBeVisible();
  await expect(page.locator('[data-open-plot]')).toHaveCount(0);
});

test('Nuevo evento no repite el orden al borrar uno intermedio', async ({ page }) => {
  await open(page, 'timeline');
  await page.click('[data-timeline-ev=e1]');
  await page.click('[data-del-ev]');
  await page.click('[data-cf-ok]');
  await page.click('[data-add-ev]');
  await expect(page.locator('[data-ev-sort]')).toHaveValue('3');
});

test('Teclado del asistente mantiene el foco dentro y lo devuelve al cerrar', async ({ page }) => {
  await open(page, 'relations');
  const opener = page.locator('[data-rel-open-wizard]');
  await opener.click();
  const first = page.locator('[data-rel-wiz-pick=pc]');
  await expect(first).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(page.locator('[data-rel-modal-close]')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(first).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-wz-pc-char]')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-rel-modal]')).toBeHidden();
  await expect(opener).toBeFocused();
});

test('guardado de fichas al navegar', async ({page}) => {
  await open(page, 'characters');
  await page.click('[data-open-char=p0]');
  await page.fill('[data-f=name]', 'Vera');
  await page.fill('[data-f=description]', 'Piloto');
  await page.click('[data-nav=places]');
  await page.click('[data-add-place]');
  await page.fill('[data-place-name]', 'Nadir');
  await page.click('[data-nav=characters]');
  await page.keyboard.press('ControlOrMeta+s');
  await expect(page.locator('[data-save-status]')).toHaveAttribute('data-state','saved');
  await page.reload();
  await page.click('[data-open-book=libro]');
  await page.click('[data-nav=characters]');
  await page.click('[data-open-char=p0]');
  await expect(page.locator('[data-f=name]')).toHaveValue('Vera');
  await expect(page.locator('[data-f=description]')).toHaveValue('Piloto');
  await page.click('[data-nav=places]');
  await page.click('[data-open-place]');
  await expect(page.locator('[data-place-name]')).toHaveValue('Nadir');
});
test('intervalos y selección múltiple de personajes', async ({page}) => {
  await open(page,'timeline');
  await page.click('[data-add-ev]');
  await expect(page.locator('[data-ev-title]')).toBeFocused();
  await page.fill('[data-ev-title]', 'Faro');
  await page.fill('[data-ev-date]', '1990-05-24');
  await page.fill('[data-hour]', '03:16');
  await page.fill('[data-until]', '1990-05-26');
  await page.fill('[data-stop]', '14:30');
  await page.fill('[data-filter-person]', 'Clara');
  await page.check('[data-person][value=p0]');
  await page.fill('[data-filter-person]', 'Tomás');
  await page.check('[data-person][value=p1]');
  await page.click('[data-ev-link-char]');
  await expect(page.locator('[data-ev-unlink-char]')).toHaveCount(2);
  await expect(page.locator('[data-person][value=p0]')).toHaveCount(0);
  await page.click('[data-save-ev]');
  const card = page.locator('[data-timeline-ev]').filter({hasText:'Faro'});
  await expect(card).toBeFocused();
  await expect(card).toContainText('24/05/1990 03:16 → 26/05/1990 14:30');
  await card.click();
  await page.fill('[data-until]', '1990-05-23');
  await page.click('[data-save-ev]');
  await expect(page.locator('[data-invalid-period]')).toBeVisible();
  await page.click('[data-nav=characters]');
  await page.click('[data-nav=timeline]');
  await expect(card).toContainText('24/05/1990 03:16 → 26/05/1990 14:30');
});

test('análisis explica el material auxiliar y las relaciones permiten abrir fichas', async ({page})=>{
  await open(page,'analysis');
  await page.click('main details summary');
  await expect(page.locator('main details').first()).toContainText('Notas · 2');
  const link = page.locator('[data-person-card=p0]').first();
  if(await page.locator('[data-right]').evaluate(el => !el.clientWidth)) await page.click('[data-action=toggle-right]');
  await expect(page.locator('[data-right]')).not.toContainText('character_character');
  await link.click();
  await expect(page.locator('[data-f=name]')).toHaveValue('Clara');
});

test('fechas civil y narrativa independientes después de recargar', async ({ page }) => {
  await open(page, 'timeline');
  await page.click('[data-timeline-ev=e0]');
  await page.fill('[data-ev-date]', '2200-05-10');
  await page.fill('[data-story-label]', 'Primera marea');
  await page.click('[data-save-ev]');
  const card = page.locator('[data-timeline-ev=e0]');
  await expect(card).toContainText('Primera marea');
  await expect(card).toContainText('10/05/2200', {timeout:1200});
  await page.click('[data-nav=characters]');
  await page.keyboard.press('ControlOrMeta+s');
  await expect(page.locator('[data-save-status]')).toHaveAttribute('data-state', 'saved');
  await page.reload();
  await page.click('[data-open-book=libro]');
  await page.click('[data-nav=timeline]');
  await card.click();
  await expect(page.locator('[data-story-label]')).toHaveValue('Primera marea');
  await page.fill('[data-story-label]', '');
  await expect(page.locator('[data-ev-date]')).toHaveValue('2200-05-10');
  await page.click('[data-save-ev]');
  await expect(card).not.toContainText('Primera marea');
  await page.click('[data-timeline-ev=e1]');
  await page.fill('[data-ev-date]', '2200-05-11');
  await expect(page.locator('[data-story-label]')).toHaveValue('Invierno');
  await page.fill('[data-ev-date]', '');
  await page.click('[data-save-ev]');
  await expect(page.locator('[data-timeline-ev=e1]')).toContainText('Invierno');
});

test('filtro del evento oculta las casillas ajenas y explica la selección anterior', async ({ page }) => {
  await open(page, 'timeline');
  await page.click('[data-timeline-ev=e0]');
  await page.click('[data-ev-unlink-char]');
  const visible = page.locator('[data-person]:visible');
  await page.fill('[data-filter-person]', 'zzz');
  await expect(visible).toHaveCount(0, {timeout:1200});
  await expect(page.locator('[data-ev-link-char]')).toBeDisabled();
  await page.fill('[data-filter-person]', 'ursula');
  await expect(visible).toHaveCount(1);
  await visible.check();
  await page.fill('[data-filter-person]', 'Tomás');
  await expect(visible).toHaveCount(1);
  await expect(page.locator('[data-person-count]')).toContainText('Úrsula');
  await visible.check();
  await page.click('[data-ev-link-char]');
  await expect(page.locator('[data-ev-unlink-char]')).toHaveCount(2);
  await expect(page.locator('[data-event-form] :is(input,textarea,select):not([id],[name])')).toHaveCount(0);
});

test('mapa de Mara separa las tres rutas y mantiene los extremos en dos aumentos', async ({ page }) => {
  const data = sample();
  const book = data.books[0];
  book.characters = ['Mara','Ivo','Nara','Elian'].map((name,i) => ({id:'p'+i,name}));
  book.relationships = ['hermano','novios','mejores_amigos'].map((role,i) => ({
    id:'r'+i,type:'character_character',meta:{role},
    from:{kind:'character', id:'p0'},to:{kind:'character', id:'p'+(i+1)},
  }));
  await open(page,'graph',data);
  await page.selectOption('[data-graph-root]', 'p0');
  const svg = page.locator('.nl-graph-pan-zoom svg');
  await expect(svg.locator('.nl-graph-edges text')).toHaveCount(3);
  for (let n = 0; n <= 2; n++) {
    if (n) await page.click('[title="Acercar"]');
    const bounds = await svg.boundingBox();
    const boxes = await svg.locator('rect, .nl-graph-edges text').evaluateAll(els =>
      els.map(el => el.getBoundingClientRect().toJSON()));
    for (const a of boxes) {
      expect(a.left).toBeGreaterThanOrEqual(bounds.x);
      expect(a.right).toBeLessThanOrEqual(bounds.x + bounds.width);
      expect(a.top).toBeGreaterThanOrEqual(bounds.y);
      expect(a.bottom).toBeLessThanOrEqual(bounds.y + bounds.height);
      for (const b of boxes) if (a !== b)
        expect(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top).toBe(true);
    }
  }
  await page.click('[title="Ajustar vista al grafo completo"]');
  await expect(page.locator('[data-graph-root]')).toHaveAttribute('name', 'graphRoot');
});

test('los formularios de fichas, relaciones y ajustes identifican sus controles en Chrome', async ({ page }) => {
  await open(page, 'characters');
  const missing = page.locator('main :is(input,textarea,select):not([id],[name])');
  await page.click('[data-open-char=p0]');
  await expect(page.getByLabel('Nombre', {exact:true})).toHaveValue('Clara');
  expect(await page.locator('main label').evaluateAll(labels => labels.every(label => label.control))).toBe(true);
  await expect(missing).toHaveCount(0);
  await page.click('[data-nav=places]');
  await page.click('[data-add-place]');
  await expect(missing).toHaveCount(0);
  await page.click('[data-nav=relations]');
  await expect(missing).toHaveCount(0);
  await page.click('[data-action=app-settings]');
  await expect(page.getByText('Versión 1.10.1')).toBeVisible();
  await expect(missing).toHaveCount(0);
});

test('Metadatos persiste sin Guardar cambios, con guardado global y automático', async ({ page }) => {
  await page.goto('/');
  await page.click('[data-create-book]');
  await page.getByLabel('Nombre', { exact: true }).fill('Retest final ficticio');
  await page.getByLabel('Categoría', { exact: true }).selectOption('Otra');
  await page.getByLabel('Categoría personalizada').fill('Ficción marítima');
  await page.getByLabel('Tipo de narrador').fill('Primera persona');
  await page.getByLabel('Estado', {exact:true}).selectOption('En revisión');
  await page.getByLabel('Meta de palabras').fill('12345');
  await page.keyboard.press('ControlOrMeta+s');
  const saved = page.locator('[data-save-status]');
  await expect(saved).toHaveAttribute('data-state','saved');
  await page.reload();
  await page.click('[data-open-book]');
  await page.click('[data-nav=settings]');
  await expect(page.getByLabel('Nombre', {exact:true})).toHaveValue('Retest final ficticio');
  await expect(page.getByLabel('Categoría personalizada')).toHaveValue('Ficción marítima');
  await expect(page.getByLabel('Tipo de narrador')).toHaveValue('Primera persona');
  await expect(page.getByLabel('Estado', {exact:true})).toHaveValue('En revisión');
  await expect(page.getByLabel('Meta de palabras')).toHaveValue('12345');
  await page.fill('[data-f=name]', 'La isla');
  await page.click('[data-nav=chapters]');
  await expect(saved).toHaveAttribute('data-state','saved',{timeout:15000});
  await page.reload();
  await expect(page.getByText('La isla',{exact:true}).first()).toBeVisible();
});

test('formularios de la barra lateral con identificadores y etiquetas asociadas', async ({page}) => {
  await open(page, 'settings');
  const views = await page.locator('[data-nav]').evaluateAll(nodes => nodes.map(n => n.dataset.nav));
  expect(views).toContain('settings');
  for (const view of new Set(views)) {
    const button = page.locator('[data-nav="' + view + '"]').first();
    await button.click();
    if (view === 'reader') await page.locator('dialog.nl-reader').waitFor();
    if (view === 'publication') await page.locator('[data-copy]').waitFor();
    if (view === 'userManual') await page.getByLabel('Buscar en el manual').waitFor();
    const problems = await page.locator('body').evaluate(main => {
      const controls = [...main.querySelectorAll('input,select,textarea')].filter(el => !el.name && !el.id);
      const labels = [...main.querySelectorAll('label')].filter(el => !el.control);
      return [...controls,...labels].map(el => el.outerHTML.slice(0,100));
    });
    expect.soft(problems,view).toEqual([]);
    if (view === 'reader') await page.keyboard.press('Escape');
  }
});
