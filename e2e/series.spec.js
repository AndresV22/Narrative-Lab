import { test, expect } from '@playwright/test';
import { importBooks } from './import-books.js';
const books = ['La señal del faro', 'Cartas a la deriva', 'Antes de la niebla'].map((name, i) => ({
  id: 'b' + i,
  name,
  author: 'Eva Isla',
  status: ['Publicado', 'En revisión', 'Borrador'][i],
  characters: [
    {
      id: 'c',
      name: 'Clara',
      paternalSurname: 'Vidal',
      age: ['24', '27', '16'][i],
      birthDate: '1962-03-08',
      birthPlace: 'Puerto Gris',
    },
    { id: 'p', name: ['Tomás', 'Ivo', 'Mara'][i] },
  ],
  relationships: [
    {
      id: 'r',
      type: 'character_character',
      from: { kind: 'character', id: 'c' },
      to: { kind: 'character', id: 'p' },
      description: ['Padre', 'Capitán', 'Amiga'][i],
    },
  ],
  places: [{ id: 'l', name: ['Faro del Estrecho', 'Isla Sur', 'Puerto Gris'][i] }],
  events: [
    {
      id: 'e',
      title: ['La luz se apaga', 'Llega la primera carta', 'Tomás entrega la brújula'][i],
      dateLabel: ['12/10/1986', '03/05/1989', '12/10/1978'][i],
      startTime: '21:00',
    },
  ],
  chapters: [
    {
      id: 'a',
      title: 'El puerto',
      content: '<p>En el puerto.</p>',
      scenes: [{ id: 's', title: 'Inicio', content: '<p>El faro se encendió.</p>' }],
    },
  ],
}));
const click = (p, a) => p.locator(`[data-sg="${a}"]`).first().click();
const nav = (p, k) => p.click(`[data-nav="series-${k}"]`);
const submit = (p) => p.click('dialog[open] button[type=submit]');
async function setup(p) {
  await p.setViewportSize({ width: 1440, height: 960 });
  await p.addInitScript(() => localStorage.setItem('nl_theme', 'salvia'));
  await importBooks(p, books);
  await p.click('[data-main] [data-start-series]');
  await p.fill('dialog [name=name]', 'Las islas del eco');
  await p.fill('dialog [name=author]', 'Eva Isla');
  await p.fill('dialog [name=category]', 'Misterio marítimo');
  await p.fill(
    'dialog [name=description]',
    'Una señal que se repite cada noche. Tres islas y una cartógrafa que intenta encontrar a su padre antes de que la luz se apague.'
  );
  await p.selectOption('dialog [name=first]', 'b0');
  await submit(p);
  await nav(p, 'books');
  for (const id of ['b1', 'b2']) {
    await click(p, 'add');
    await p.selectOption('dialog[open] [name=source]', id);
    if (id === 'b2') await p.selectOption('dialog[open] [name=kind]', 'prequel');
    await submit(p);
  }
}
async function download(p) {
  const file = p.waitForEvent('download');
  await submit(p);
  const stream = await (await file).createReadStream();
  let data = '';
  for await (const part of stream) data += part;
  return JSON.parse(data);
}
test('la sección Series permite iniciar y abrir una serie sin ocultar sus libros', async ({
  page: p,
}) => {
  await importBooks(p, books);
  const sidebar = p.locator('[data-sidebar]');
  const section = sidebar.getByRole('region', { name: 'Series' });
  const create = section.getByRole('button', { name: 'Iniciar serie' });
  await expect(sidebar).toHaveAccessibleName('Navegación de la biblioteca');
  await expect(section).toContainText('Pulsa +');
  await create.press('Enter');
  await p.keyboard.press('Escape');
  await expect(create).toBeFocused();
  await expect(section.locator('[data-series-index]')).toHaveCount(0);
  await create.click();
  const name = 'Las islas del eco y las cartas de una viajera';
  await p.fill('dialog [name=name]', name);
  await p.selectOption('dialog [name=first]', 'b0');
  await submit(p);
  await p.click('[data-lib]');
  await p.reload();
  const item = section.getByRole('button', { name, exact: true });
  await expect(item).toHaveAttribute('title', name);
  await expect(section.locator('[data-open-book], [data-collection]')).toHaveCount(0);
  await expect(sidebar.locator('[data-open-book]')).toHaveCount(books.length);
  await expect(sidebar.getByRole('button', { name: 'Crear colección' })).toBeVisible();
  await item.press('Enter');
  await expect(sidebar).toHaveAccessibleName('Navegación de la serie');
  await expect(p.locator('[data-main] h1')).toHaveText(name);
  await p.click('[data-lib]');
  await sidebar.locator('[data-sidebar-collapse]').click();
  await expect(create).toBeVisible();
  await item.click();
  await expect(p.locator('[data-main] h1')).toHaveText(name);
});

test('órdenes, protección, lectura, respaldo y separación', async ({ page: p }, info) => {
  await setup(p);
  await click(p, 'order:chronological');
  await click(p, 'up:2');
  await click(p, 'up:1');
  await expect(p.locator('tbody h3').first()).toHaveText(books[2].name);
  await click(p, 'order:publication');
  await expect(p.locator('tbody h3').first()).toHaveText(books[0].name);
  await click(p, 'lock:0');
  await submit(p);
  await nav(p, 'home');
  await p.screenshot({ path: info.outputPath('inicio.png') });
  await click(p, 'book:0');
  await expect(p.locator('[data-body]')).toContainText('En el puerto');
  await nav(p, 'notes');
  await click(p, 'note');
  await p.fill('dialog textarea', 'Una historia de mar.');
  await submit(p);
  await nav(p, 'backup');
  await click(p, 'export');
  const ws = await download(p);
  expect(ws.schemaVersion).toBe(8);
  expect(ws.series[0].synopsis).toBe('Una historia de mar.');
  expect(ws.series[0].orders.chronological).toEqual(['b2', 'b0', 'b1']);
  await p.check('[name=scope][value="1"]');
  await click(p, 'export');
  const single = await download(p);
  expect(single.schemaVersion).toBe(7);
  expect(single.books).toHaveLength(1);
  await p.reload();
  await click(p, 'series:0');
  await nav(p, 'books');
  await click(p, 'more:1');
  await click(p, 'detach');
  await submit(p);
  await expect(p.locator('tbody tr')).toHaveCount(2);
  await nav(p, 'settings');
  await click(p, 'delete');
  await submit(p);
  await expect(p.locator('[data-volume]')).toHaveCount(3);
});
test('catálogo, homónimos, cambios locales y comunes, mapa y persistencia', async ({
  page: p,
}, info) => {
  await setup(p);
  await nav(p, 'catalog');
  for (let i = 0; i < 2; i++) {
    await click(p, 'match');
    await expect(p.locator('dialog[open] [value=separate]')).toBeChecked();
    await p.check('dialog[open] [value=link]');
    await submit(p);
  }
  await p.fill('[name=filter]', 'Clara');
  await expect(p.locator('tbody tr:visible')).toHaveCount(1);
  await click(p, 'compare:0');
  for (const [i, job] of ['Cartógrafa', 'Jefa de expedición'].entries()) {
    await click(p, 'local:' + i);
    await p.fill('dialog[open] [name=occupation]', job);
    await submit(p);
  }
  await expect(p.locator('thead .cover')).toHaveCount(2);
  await expect(p.locator('thead select')).toHaveCount(2);
  await p.screenshot({ path: info.outputPath('evolucion.png') });
  await p.selectOption('[name=left]', '1');
  await expect(p.locator('[name=right]')).toHaveValue('0');
  await click(p, 'shared:0');
  await p.fill('dialog[open] [name=birthPlace]', 'El faro');
  await p.check('dialog[open] [name=target][value="1"]');
  await submit(p);
  await p.click('dialog[open] button:text("Aplicar cambios")');
  await nav(p, 'map');
  await p.screenshot({ path: info.outputPath('mapa.png') });
  await nav(p, 'backup');
  await click(p, 'export');
  const ws = await download(p);
  expect(ws.books.map((b) => b.characters[0].birthPlace)).toEqual([
    'Puerto Gris',
    'El faro',
    'Puerto Gris',
  ]);
  await p.reload();
  await click(p, 'series:0');
  await nav(p, 'evolution');
  await expect(p.locator('tbody')).toContainText('Jefa de expedición');
  await expect(p.locator('tbody')).toContainText('Cartógrafa');
});
test('línea de tiempo, filtros, simultaneidad y orden narrativo', async ({ page: p }, info) => {
  await setup(p);
  await nav(p, 'timeline');
  await click(p, 'event');
  await p.fill('dialog [name=title]', 'Ivo recibe una señal');
  await p.fill('dialog [name=dateLabel]', '12/10/1986');
  await p.fill('dialog [name=startTime]', '21:00');
  await p.click('dialog summary');
  await p.locator('dialog [name=characterRefs]').first().check();
  await p.locator('dialog [name=placeRefs]').first().check();
  await submit(p);
  await expect(p.locator('.event')).toHaveCount(4);
  await expect(p.locator('.event').filter({ hasText: 'Ivo recibe' })).toContainText(
    'Faro del Estrecho'
  );
  await p.screenshot({ path: info.outputPath('tiempo.png') });
  await click(p, 'sim:1');
  await expect(p.locator('dialog[open] .panel')).toHaveCount(2);
  await p.keyboard.press('Escape');
  await p.selectOption('[name=characterRef]', { index: 1 });
  await expect(p.locator('.event')).toHaveCount(1);
  await p.selectOption('[name=characterRef]', { index: 0 });
  await click(p, 'mode:narrative');
  await click(p, 'later:0');
  await expect(p.locator('.event h3').first()).toHaveText('Llega la primera carta');
  await nav(p, 'home');
  await p.screenshot({ path: info.outputPath('serie.png') });
  await p.reload();
  await click(p, 'series:0');
  await nav(p, 'timeline');
  await click(p, 'mode:narrative');
  await expect(p.locator('.event h3').first()).toHaveText('Llega la primera carta');
});
test('importa la serie en limpio y conserva ambas copias ante un conflicto', async ({
  page: p,
  browser,
}) => {
  await setup(p);
  await click(p, 'lock:0');
  await submit(p);
  await nav(p, 'backup');
  await click(p, 'export');
  const backup = await download(p);
  const fresh = await browser.newPage();
  try {
    await fresh.goto(p.url());
    const upload = async () => {
      const chooser = fresh.waitForEvent('filechooser');
      await fresh.click('[data-act=import-ws]');
      await (
        await chooser
      ).setFiles({
        name: 'serie.json',
        mimeType: 'application/json',
        buffer: Buffer.from(JSON.stringify(backup)),
      });
    };
    await upload();
    await fresh.click('[data-imp=merge]');
    await click(fresh, 'series:0');
    await nav(fresh, 'backup');
    await click(fresh, 'export');
    const restored = await download(fresh);
    expect(restored.books).toEqual(backup.books);
    expect(restored.series).toEqual(backup.series);
    await click(fresh, 'library');
    await upload();
    await expect(fresh.locator('[data-imp=merge]')).toBeDisabled();
    await expect(fresh.locator('[data-imp=replace]')).toBeDisabled();
    await fresh.click('[data-imp=merge-new]');
    await expect(fresh.locator('[data-volume]')).toHaveCount(6);
    await click(fresh, 'series:1');
    await nav(fresh, 'backup');
    await click(fresh, 'export');
    const copy = await download(fresh);
    expect(copy.series[0].id).not.toBe(backup.series[0].id);
    expect(copy.series[0].orders.publication).toEqual(copy.books.map((b) => b.id));
    expect(copy.books.map((b) => b.name)).toEqual(books.map((b) => b.name));
    expect(copy.series[0].members[0].protected).toBe(true);
    expect(copy.books.some((b) => books.some((x) => x.id === b.id))).toBe(false);
  } finally {
    await fresh.close();
  }
});
test('serie con teclado, temas, tableta grande y búsqueda del manual', async ({
  page: p,
}, info) => {
  await setup(p);
  for (const [i, theme] of ['salvia', 'grafito', 'brasas', 'lino'].entries()) {
    await p.setViewportSize(i % 2 ? { width: 1032, height: 1376 } : { width: 1376, height: 1032 });
    await p.getByRole('button', { name: 'Cambiar tema' }).click();
    await p.click('#theme-picker [data-theme-id=' + theme + ']');
    await p.locator('[data-nav=series-home]').focus();
    await p.keyboard.press('Enter');
    await expect(p.locator('.rn-page .book')).toHaveCount(3);
    await expect
      .poll(() => p.locator('.rn-page .hero img').evaluate((el) => el.naturalWidth))
      .toBeGreaterThan(0);
    expect(
      await p.locator('[data-main]').evaluate((el) => el.scrollWidth - el.clientWidth)
    ).toBeLessThan(2);
    await p.screenshot({ path: info.outputPath(theme + '.png') });
  }
  await click(p, 'library');
  await p.getByRole('button', { name: 'Manual de usuario' }).click();
  await p.getByRole('searchbox', { name: 'Buscar en el manual' }).fill('equivalencia');
  await p.getByRole('button', { name: 'Línea de tiempo de la serie' }).click();
  await expect(p.locator('.nl-manual article')).toContainText('Bruma');
});
test('convertir desde lista, crear una precuela y restaurar una versión sin desvincular el libro', async ({
  page: p,
}) => {
  const prior = { ...books[0], id: 'anterior', name: 'El faro antiguo' };
  await importBooks(p, [
    { ...books[0], snapshots: [{ id: 'snap', label: 'Anterior', payload: prior }] },
  ]);
  await p.click('[data-list]');
  await p.click('.as-list .nl-series-action');
  await click(p, 'convert');
  await p.fill('dialog[open] [name=name]', 'Las islas');
  await submit(p);
  await nav(p, 'books');
  await click(p, 'add');
  await p.selectOption('dialog[open] [name=kind]', 'prequel');
  await p.fill('dialog[open] [name=title]', 'Los primeros días');
  await submit(p);
  await expect(p.locator('tbody tr')).toHaveCount(2);
  await click(p, 'book:0');
  await p.click('[data-nav=snapshots]');
  await p.click('[data-restore]');
  await p.click('[data-cf-ok]');
  await p.click('[data-act=series-back]');
  await expect(p.locator('.rn-page .book').first()).toContainText('El faro antiguo');
  await nav(p, 'backup');
  await click(p, 'export');
  const backup = await download(p);
  expect(backup.books[0].id).toBe('b0');
  expect(backup.series[0].members[1].kind).toBe('prequel');
});
