import { test, expect } from '@playwright/test';
import { importBooks } from './import-books.js';
const nav = (p, k) => p.click(`[data-nav="series-${k}"]`);
const click = (p, a) => p.locator(`[data-sg="${a}"]`).first().click();
const dialog = (p) => p.locator('dialog[open]').last();
const field = (p, key) => dialog(p).locator('[name="' + key + '"]');
const fill = (p, k, v) => field(p, k).fill(v);
const submit = async (p) => {
  const d = dialog(p);
  await d.locator('button[type=submit]').click();
  await expect(d).toHaveCount(0);
};
const shot = async (p, name) => {
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: 'test-results/saga-' + name + '.png' });
};
async function setup(p) {
  await p.setViewportSize({ width: 1440, height: 960 });
  await p.addInitScript(() => localStorage.setItem('nl_theme', 'salvia'));
  await importBooks(
    p,
    ['La señal del faro', 'Cartas a la deriva', 'Antes de la niebla', 'Los vigías de sal'].map(
      (name, i) => ({
        name,
        id: 'b' + i,
        author: 'Eva Isla',
        characters: [{ id: 'c', name: 'Clara', paternalSurname: 'Vidal', birthDate: '1962-03-08' }],
        places: [{ id: 'l', name: 'Puerto Gris' }],
        notes: [{ id: 'n', title: 'Nota privada', content: 'Juramento oculto' }],
        chapters: [
          {
            id: 'ch',
            title: 'El puerto',
            scenes: [
              {
                id: 'sc',
                title: 'La luz',
                content:
                  '<p><strong>Clara</strong> vuelve con la brújula.</p><p>La señal ' + i + '</p>',
                povId: 'c',
              },
            ],
          },
        ],
      })
    )
  );
  await p.click('[data-main] [data-start-series]');
  await fill(p, 'name', 'Las islas del eco');
  await fill(p, 'author', 'Eva Isla');
  await field(p, 'first').selectOption('b0');
  await submit(p);
  await nav(p, 'books');
  for (const id of ['b1', 'b2']) {
    await click(p, 'add');
    await field(p, 'source').selectOption(id);
    await submit(p);
  }
}
test('plan, arcos, revelaciones y resolución real', async ({ page: p }) => {
  await setup(p);
  await nav(p, 'plan');
  await click(p, 'premise');
  await fill(p, 'title', 'El misterio del estrecho');
  await fill(
    p,
    'premise',
    'Cada invierno una señal atraviesa las islas. Clara debe descubrir quién responde desde la otra orilla.'
  );
  await submit(p);
  for (const [i, v] of [
    'Descubrir quién encendió el faro abandonado.',
    'Seguir las cartas hasta la isla que falta en el mapa.',
    'Reconstruir el último viaje de Tomás.',
  ].entries()) {
    await click(p, 'goal:' + i);
    await fill(p, 'objective', v);
    await submit(p);
  }
  await click(p, 'future');
  await fill(p, 'workingTitle', 'El último puerto');
  await fill(p, 'objective', 'Decidir el destino del faro.');
  await submit(p);
  await click(p, 'arc');
  await fill(p, 'title', 'El secreto del faro');
  for (const [i, v] of [
    'La primera señal',
    'Una carta sin firma',
    'El último viaje',
    'La decisión de Clara',
  ].entries())
    await fill(p, 'beat' + i, v);
  await submit(p);
  await shot(p, 'plan');
  await click(p, 'tab:reveals');
  await click(p, 'reveal');
  await fill(p, 'title', 'La clave');
  await fill(p, 'detail', 'Clara reconoce los destellos.');
  await submit(p);
  await nav(p, 'threads');
  await click(p, 'newThread');
  await fill(p, 'title', 'La brújula sin aguja');
  await fill(p, 'setup', 'Tomás deja su brújula bajo la puerta.');
  await field(p, 'intended').selectOption({ label: 'El último puerto' });
  await fill(p, 'payoff', 'Clara descubre la inscripción.');
  await submit(p);
  await shot(p, 'cabos');
  const status = p.locator('[name=status]');
  await status.selectOption('resolved');
  await p.keyboard.press('Escape');
  await expect(status).toHaveValue('open');
  await nav(p, 'plan');
  await click(p, 'goal:3');
  await click(p, 'convert');
  await submit(p);
  await nav(p, 'threads');
  await status.selectOption('resolved');
  await expect(field(p, 'at').locator('option:checked')).toHaveText('El último puerto');
  await submit(p);
  await expect(status).toHaveValue('resolved');
  await status.selectOption('active');
  await expect(p.getByText(/Resolución anterior/)).toBeVisible();
});
test('continuidad, excepciones y revisión de evidencia', async ({ page: p }) => {
  await setup(p);
  await nav(p, 'review');
  await click(p, 'fact');
  await fill(p, 'value', '29');
  await fill(p, 'date', '12/10/1986');
  await fill(p, 'note', 'Clara cumple años en el puerto.');
  await submit(p);
  await click(p, 'tab:open');
  await shot(p, 'continuidad');
  await click(p, 'except');
  await fill(p, 'reason', 'La protagonista miente sobre su edad.');
  await submit(p);
  await click(p, 'except');
  await expect(p.getByText('Posible contradicción')).toBeVisible();
});

async function approve(p) {
  await nav(p, 'spoilers');
  await click(p, 'approve');
  await field(p, 'target').selectOption({
    label: 'Texto · La señal del faro · El puerto · La luz',
  });
  await dialog(p).locator('[data-origin] summary').click();
  await expect(dialog(p).locator('[data-origin] p')).toContainText('brújula');
  await fill(p, 'title', 'La carta de Clara');
  await fill(p, 'text', 'Clara vio una luz en el puerto.');
  await submit(p);
  await click(p, 'cut:0');
}
test('control de spoilers antes de cambiar de vista', async ({ page: p }) => {
  await setup(p);
  await approve(p);
  await expect(p.locator('.sg-saga')).not.toContainText('Antes de la niebla');
  await shot(p, 'spoilers');
  await nav(p, 'plan');
  await expect(p.locator('.sg-saga')).not.toContainText('Cartas a la deriva');
  await nav(p, 'review');
  await expect(p.getByText('Solo en vista de autor')).toBeVisible();
  await click(p, 'scope');
  await click(p, 'cut');
  await expect(p.locator('.sg-saga')).toContainText('Antes de la niebla');
});

test('estadísticas y búsqueda respetan el límite', async ({ page: p }) => {
  await setup(p);
  await nav(p, 'stats');
  await click(p, 'tab:pov');
  await expect(p.locator('.statrow strong').first()).toHaveText('1');
  await click(p, 'tab:total');
  await shot(p, 'estadisticas');
  await nav(p, 'search');
  const q = p.locator('.sg-saga [name=query]');
  await q.fill('brujula');
  await expect(p.locator('.result mark')).toHaveCount(3);
  await shot(p, 'busqueda');
  await approve(p);
  await nav(p, 'stats');
  await expect(p.locator('.statrow')).toHaveCount(1);
  await nav(p, 'search');
  await q.fill('juramento');
  await expect(p.locator('[data-results]')).toContainText('0 resultados');
  await q.fill('Clara');
  await expect(p.locator('.result')).toHaveCount(1);
});

import JSZip from 'jszip';
import { readFile } from 'node:fs/promises';
test('descargas Word y PDF con revisión y corte', async ({ page: p }) => {
  await setup(p);
  await nav(p, 'documents');
  const doc = p.locator('.sg-saga [name=doc]');
  for (const type of ['bible', 'timeline', 'report', 'all']) await doc.selectOption(type);
  await expect(p.locator('.sheet')).toContainText('La señal 2');
  await approve(p);
  await click(p, 'documents');
  await expect(doc).not.toContainText('Informe');
  await expect(p.locator('.sg-saga')).not.toContainText('Cartas a la deriva');
  await shot(p, 'exportar');
  for (const fmt of ['docx', 'direct']) {
    await click(p, 'format:' + fmt);
    await click(p, 'preview');
    const pending = p.waitForEvent('download', { timeout: 12000 });
    await submit(p);
    const file = await pending;
    const bytes = await readFile(await file.path());
    if (fmt === 'docx') {
      const zip = await JSZip.loadAsync(bytes);
      const texts = await Promise.all(zip.file(/\.xml$/).map((f) => f.async('string')));
      expect(texts.join('')).toContain('Clara vio una luz');
      expect(texts.join('')).not.toMatch(/brújula|Juramento|niebla|Las islas del eco/);
    } else expect(bytes.subarray(0, 4).toString()).toBe('%PDF');
  }
});

test('universo, derivación, identidad compartida y cancelación', async ({ page: p }) => {
  await setup(p);
  await nav(p, 'universe');
  await click(p, 'create');
  await fill(p, 'name', 'Archipiélago de Bruma');
  await fill(p, 'description', 'Historias de la costa y sus fareros.');
  await submit(p);
  await click(p, 'link');
  await field(p, 'kind').selectOption('spinOffOf');
  await fill(p, 'note', 'Faro del Estrecho');
  await submit(p);
  await click(p, 'identity');
  await fill(p, 'label', 'Clara Vidal');
  await submit(p);
  await expect(p.locator('.sg-saga')).toContainText('Clara Vidal');
  await shot(p, 'universo');
  await click(p, 'unlink');
  await p.keyboard.press('Escape');
  await expect(p.locator('.chart button')).toHaveCount(2);
  await click(p, 'unlink');
  await submit(p);
  await expect(p.locator('.chart button')).toHaveCount(1);
  await click(p, 'deleteWorld');
  await submit(p);
  await click(p, 'library');
  await expect(p.locator('[data-volume]')).toHaveCount(4);
});
test('cuatro temas, navegación por teclado y manual de saga', async ({ page: p }) => {
  await setup(p);
  for (const [i, theme] of ['salvia', 'grafito', 'brasas', 'lino'].entries()) {
    await p.setViewportSize(i % 2 ? { width: 1032, height: 1376 } : { width: 1376, height: 1032 });
    await p.getByRole('button', { name: 'Cambiar tema' }).click();
    await p.click('#theme-picker [data-theme-id=' + theme + ']');
    for (const k of [
      'plan',
      'threads',
      'review',
      'spoilers',
      'stats',
      'search',
      'documents',
      'universe',
    ]) {
      await p.locator('[data-nav=series-' + k + ']').press('Enter');
      await expect(p.locator('.sg-saga h1')).toBeVisible();
      expect(
        await p.locator('[data-main]').evaluate((el) => el.scrollWidth - el.clientWidth)
      ).toBeLessThan(2);
    }
  }
  await nav(p, 'plan');
  await p.locator('[data-sg=future]').press('Enter');
  await p.keyboard.press('Tab');
  await p.keyboard.press('Shift+Tab');
  await p.keyboard.press('Escape');
  await expect(p.locator('[data-sg=future]')).toBeFocused();
  await click(p, 'library');
  await p.getByRole('button', { name: 'Manual de usuario' }).click();
  const q = p.getByRole('searchbox', { name: 'Buscar en el manual' });
  for (const [term, name] of [
    ['Planear entrega', 'Planificación y continuidad de la saga'],
    ['aprendizaje', 'Continuidad de la saga'],
    ['aprobar texto', 'Control de spoilers'],
    ['brujula', 'Estadísticas y búsqueda de la serie'],
    ['Volumen conjunto', 'Exportar la serie'],
    ['Conectar fichas', 'Universos compartidos'],
  ]) {
    await q.fill(term);
    await p.getByRole('button', { name, exact: true }).click();
    await expect(p.locator('.nl-manual article h1')).toHaveText(name);
    await p.getByText('← Volver al índice').click();
    await expect(q).toHaveValue(term);
  }
});

const examplePath = 'docs/ejemplo-saga-v9.json';
async function upload(p, file = examplePath) {
  const choose = p.waitForEvent('filechooser');
  await p.click('[data-act=import-ws]');
  await (await choose).setFiles(file);
}
async function example(p) {
  await p.setViewportSize({ width: 1440, height: 960 });
  await p.addInitScript(() => localStorage.setItem('nl_theme', 'salvia'));
  await p.goto('/');
  await upload(p);
  await p.click('[data-imp=merge]');
  await expect(p.locator('[data-volume]')).toHaveCount(5);
}
async function download(p, selector) {
  const file = p.waitForEvent('download');
  await p.click(selector);
  return readFile(await (await file).path());
}

test('el manual de la serie conserva la pantalla, el foco y el límite de lectura', async ({
  page: p,
}) => {
  await example(p);
  await p.setViewportSize({ width: 1022, height: 664 });
  await click(p, 'series:0');
  await nav(p, 'stats');
  await click(p, 'tab:pace');
  const trigger = p.getByRole('button', { name: 'Manual de usuario', exact: true });
  const manual = p.getByRole('dialog', { name: 'Manual de usuario' });
  const search = manual.getByRole('searchbox');
  await expect(trigger).toBeInViewport();
  await shot(p, 'acceso-manual');
  await trigger.press('Enter');
  await expect(search).toBeFocused();
  await search.fill('ritmo');
  const topic = manual.getByRole('button', { name: 'Estadísticas y búsqueda de la serie' });
  await topic.press('Enter');
  await expect(manual.locator('article')).toContainText('palabras por escena');
  await shot(p, 'manual');
  await manual.getByText('← Volver al índice').click();
  await expect(search).toHaveValue('ritmo');
  await expect(topic).toBeFocused();
  await p.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await expect(p.locator('[data-sg="tab:pace"]')).toHaveClass(/active/);

  await nav(p, 'spoilers');
  await click(p, 'cut:0');
  await nav(p, 'stats');
  await p.click('[data-sidebar-collapse]');
  await trigger.click();
  await expect(search).toBeFocused();
  await manual.getByRole('button', { name: 'Volver a la serie' }).click();
  await expect(manual).toHaveCount(0);
  await expect(p.locator('[data-sg=scope]')).toContainText('Hasta el libro 1');
  await expect(p.locator('.metrics h2').first()).toHaveText('7');
  await trigger.press('Enter');
  await search.fill('equivalencia');
  await search.press('Escape');
  await expect(trigger).toBeFocused({ timeout: 1000 });
});

test('los cuatro respaldos conservan íntegros los datos de su alcance al reimportar', async ({
  page: p,
  browser,
}) => {
  const original = JSON.parse(await readFile(examplePath, 'utf8'));
  await example(p);
  const complete = await download(p, '[data-act=export-ws]');
  await click(p, 'series:0');
  await nav(p, 'backup');
  const exportFile = async (action) => {
    await click(p, action);
    return download(p, 'dialog[open] button[type=submit]');
  };
  const series = await exportFile('export');
  const legacy = await exportFile('legacy');
  await p.check('[name=scope][value="1"]');
  const book = await exportFile('export');
  const first = original.series[0];
  const old = structuredClone(first);
  delete old.saga;
  const single = structuredClone(original.books[0]);
  delete single.characters[0].occupation;
  single.notes.push({
    id: expect.any(String),
    title: 'Datos adicionales de la entrega',
    content: 'Clara Vidal<br>Ocupación · Cartógrafa',
  });
  for (const [buffer, schema, books, sagas, universes] of [
    [complete, 9, original.books, original.series, original.universes],
    [series, 9, original.books.slice(0, 3), [first], undefined],
    [legacy, 8, original.books.slice(0, 3), [old], undefined],
    [book, 7, [single], undefined, undefined],
  ]) {
    const data = JSON.parse(buffer);
    expect(data.schemaVersion).toBe(schema);
    expect(data.books).toEqual(books);
    expect(data.series).toEqual(sagas);
    expect(data.universes).toEqual(universes);
    const other = await browser.newPage();
    try {
      await other.goto(p.url());
      await upload(other, { name: 'copia.json', mimeType: 'application/json', buffer });
      await other.click('[data-imp=merge]');
      await expect(other.locator('[data-volume]')).toHaveCount(books.length);
      await other.reload();
      const result = JSON.parse(await download(other, '[data-act=export-ws]'));
      expect(result).toEqual({ ...data, exportedAt: expect.any(String) });
    } finally {
      await other.close();
    }
  }
});

for (const reuse of [false, true]) {
  test(
    'convertir, resolver, separar y conservar el libro ' + (reuse ? 'existente' : 'nuevo'),
    async ({ page: p }) => {
      const original = JSON.parse(await readFile(examplePath, 'utf8'));
      const plan = original.series[0].saga;
      const snapshot = async () => {
        await expect(p.locator('[data-save-status]')).toHaveAttribute('data-state', 'saved');
        await p.reload();
        return JSON.parse(await download(p, '[data-act=export-ws]'));
      };
      await example(p);
      await click(p, 'series:0');
      if (reuse) {
        await nav(p, 'universe');
        await click(p, 'work:2');
        await click(p, 'unlink');
        await submit(p);
      }
      await nav(p, 'plan');
      await click(p, 'goal:3');
      await click(p, 'convert');
      if (reuse) await field(p, 'source').selectOption(original.books[4].id);
      await submit(p);
      const converted = await snapshot();
      const book = converted.books.at(-1);
      expect(converted.books).toHaveLength(reuse ? 5 : 6);
      expect(converted.books.slice(0, 5)).toEqual(original.books);
      expect(book.name).toBe(reuse ? 'Un verano en Bruma' : 'El último puerto');
      plan.slots[3].bookId = book.id;
      expect(converted.series[0].saga).toEqual(plan);
      for (const order of Object.values(converted.series[0].orders))
        expect(order.at(-1)).toBe(book.id);
      await click(p, 'series:0');
      await nav(p, 'threads');
      await p.locator('[name=status]').selectOption('resolved');
      await expect(field(p, 'at').locator('option:checked')).toHaveText(book.name);
      await fill(p, 'text', 'Clara encontró la aguja.');
      await submit(p);
      await nav(p, 'books');
      await click(p, 'more:3');
      await click(p, 'detach');
      await submit(p);
      const separated = await snapshot();
      const saga = separated.series[0].saga;
      expect(separated.books).toEqual(converted.books);
      expect(saga.slots[3]).toMatchObject({
        bookId: null,
        workingTitle: book.name,
        objective: plan.slots[3].objective,
      });
      expect(saga.threads[0]).toMatchObject({
        status: 'active',
        history: [{ at: { slotId: 'p3' }, text: 'Clara encontró la aguja.' }],
      });
      expect(saga.threads[0].resolution).toBeUndefined();
      await click(p, 'series:0');
      await nav(p, 'settings');
      await click(p, 'delete');
      await submit(p);
      const remaining = await snapshot();
      expect(remaining.books).toEqual(converted.books);
      expect(remaining.series).toEqual([original.series[1]]);
      expect(remaining.universes[0].connections).toEqual([]);
      expect(remaining.universes[0].identities).toEqual([]);
    }
  );
}

test('las tres lecturas filtran también los selectores y las herramientas privadas', async ({
  page: p,
}) => {
  await example(p);
  await click(p, 'series:0');
  const pages = await p
    .locator('[data-nav^=series-]')
    .evaluateAll((els) => els.map((el) => el.dataset.nav.slice(7)));
  expect(pages).toContain('backup');
  for (const i of [2, 0, 1]) {
    await nav(p, 'spoilers');
    await click(p, 'cut:' + i);
    const root = p.locator('.sg-saga');
    await expect(root).toContainText(i ? 'guardiana del código' : 'Aprendiz en Puerto Gris');
    for (const page of pages) {
      await nav(p, page);
      await expect(root.locator('[data-sg=scope]').first()).toContainText(
        'Hasta el libro ' + (i + 1)
      );
      if (!['plan', 'threads', 'spoilers', 'stats', 'search', 'documents'].includes(page))
        await expect(root).toContainText('Solo en vista de autor');
      if (page === 'stats')
        await expect(root.locator('.metrics h2').first()).toHaveText(String([7, 14, 19][i]));
      if (page === 'search') {
        await expect(root.locator('[data-row]')).toHaveCount([6, 9, 12][i]);
        await root.locator('[name=query]').fill('tinta roja');
        await expect(root.locator('[data-row]')).toHaveCount(0);
      }
      if (page === 'documents')
        await expect(root.locator('[name=doc]')).not.toContainText('Informe');
      const text = await root.textContent();
      expect(text).not.toMatch(
        /tinta roja|giró hacia el norte|El último puerto|La clave de los fareros/i
      );
      if (i < 2) expect(text).not.toMatch(/El juramento|Antes de la niebla|Tomás/);
      if (!i) expect(text).not.toMatch(/guardiana|Cartas a la deriva|La carta cerrada/);
      else expect(text).not.toContain('Aprendiz en Puerto Gris');
    }
  }
});

test('Universo conserva el foco y el desplazamiento al elegir una isla o una fila', async ({
  page: p,
}) => {
  await example(p);
  await p.setViewportSize({ width: 1022, height: 664 });
  await click(p, 'series:0');
  await nav(p, 'universe');
  const main = p.locator('[data-main]');
  const buttons = main.locator('[data-sg^="work:"]');
  const names = ['Las islas del eco', 'Crónicas de sal', 'Un verano en Bruma'];
  await expect(buttons).toHaveCount(6);
  await p.locator('[data-sg=link]').focus();
  for (let i = 0; i < 6; i++) {
    await p.keyboard.press('Tab');
    const button = buttons.nth(i);
    await expect(button).toBeFocused();
    const before = await main.evaluate((el) => el.scrollTop);
    await p.keyboard.press(i < 3 ? 'Enter' : 'Space');
    await expect(button).toBeFocused({ timeout: 1000 });
    await expect(button).toBeInViewport();
    // Una ficha más corta puede reducir el desplazamiento máximo al final del panel.
    const after = await main.evaluate((el) => ({
      top: el.scrollTop,
      max: el.scrollHeight - el.clientHeight,
    }));
    expect(after.top).toBe(Math.min(before, after.max));
    await expect(main.locator('section.panel h2')).toHaveText(names[i % 3]);
    await expect(main.locator('[data-sg^="work:"][aria-pressed=true]')).toHaveCount(2);
    await expect(main.locator(`[data-sg="work:${i % 3}"][aria-pressed=true]`)).toHaveCount(2);
  }
  await p.keyboard.press('Shift+Tab');
  await expect(buttons.nth(4)).toBeFocused();
  await p.keyboard.press('Enter');
  await expect(buttons.nth(4)).toBeFocused();
  await expect(main.locator('section.panel')).toContainText('Deriva de · Las islas del eco');
  await click(p, 'unlink');
  await expect(dialog(p)).toContainText('Crónicas de sal');
  await p.keyboard.press('Escape');
  await expect(main.locator('[data-sg=unlink]')).toBeFocused();
});

test('el mapa con tres obras se ajusta al espacio disponible al ampliar la vista', async ({
  page: p,
}) => {
  await example(p);
  await click(p, 'series:0');
  await nav(p, 'universe');
  const islands = p.locator('.sg-saga .chart button');
  await expect(islands).toHaveCount(3);
  for (const [width, height] of [
    [1022, 664],
    [818, 531],
    [681, 443],
    [1032, 1376],
    [1376, 1032],
  ]) {
    await p.setViewportSize({ width, height });
    await p.evaluate(() => document.fonts.ready);
    expect(
      await p.locator('[data-main]').evaluate((el) => el.scrollWidth - el.clientWidth)
    ).toBeLessThan(2);
    const boxes = await islands.evaluateAll((els) =>
      els.map((b) => b.getBoundingClientRect().toJSON())
    );
    for (const [i, a] of boxes.entries()) {
      expect(a.left).toBeGreaterThanOrEqual(0);
      expect(a.right).toBeLessThanOrEqual(width);
      for (const b of boxes.slice(i + 1))
        expect(
          a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top
        ).toBe(true);
    }
  }
});

test('PDF y Word de saga sin páginas de relleno ni metadatos privados del autor', async ({
  page: p,
}) => {
  const { PDFDocument } = await import('pdf-lib');
  await example(p);
  await click(p, 'series:0');
  await nav(p, 'documents');
  for (const [limit, type, count] of [
    [0, 'all', 6],
    [0, 'timeline', 3],
    [0, 'report', 3],
    [1, 'bible', 5],
    [2, 'all', 2],
    [3, 'timeline', 3],
  ]) {
    await p.locator('.sg-saga [name=limit]').selectOption(String(limit));
    await p.locator('.sg-saga [name=doc]').selectOption(type);
    for (const format of ['direct', 'docx']) {
      await click(p, 'format:' + format);
      await click(p, 'preview');
      const title = await dialog(p).locator('form > h3').innerText();
      const data = await download(p, 'dialog[open] button[type=submit]');
      if (format === 'direct') {
        const pdf = await PDFDocument.load(data, { updateMetadata: false });
        expect(pdf.getPageCount()).toBe(count);
        expect(pdf.getTitle()).toBe(title);
        expect(pdf.getAuthor()).toBe(limit ? '' : 'Eva Isla');
      } else {
        const zip = await JSZip.loadAsync(data);
        const xml = await zip.file('word/document.xml').async('string');
        const meta = await zip.file('docProps/core.xml').async('string');
        expect(xml).not.toContain('oddPage');
        expect(meta).toContain(title);
        if (limit) expect(meta).not.toMatch(/Eva Isla|Las islas del eco/);
        else expect(meta).toContain('Eva Isla');
      }
    }
  }
});

test('ejemplo v9 completo, recarga, exportación compatible y segunda saga independiente', async ({
  page: p,
}) => {
  const original = JSON.parse(await readFile(examplePath, 'utf8'));
  await example(p);
  await p.reload();
  const first = JSON.parse(await download(p, '[data-act=export-ws]'));
  for (const k of ['series', 'books', 'universes']) expect(first[k]).toEqual(original[k]);
  await click(p, 'series:0');
  for (const k of [
    'plan',
    'threads',
    'review',
    'spoilers',
    'stats',
    'search',
    'documents',
    'universe',
  ]) {
    await nav(p, k);
    if (k === 'search') await p.locator('.sg-saga [name=query]').fill('brujula');
    if (k === 'documents') await p.locator('.sg-saga [name=doc]').selectOption('bible');
    await shot(p, 'ejemplo-' + k);
  }
  await nav(p, 'review');
  await expect(p.locator('.choices button')).toHaveCount(2);
  await nav(p, 'stats');
  await expect(p.locator('.metrics')).toContainText('1 h 00 min');
  await nav(p, 'backup');
  await click(p, 'legacy');
  const legacy = JSON.parse(await download(p, 'dialog[open] button[type=submit]'));
  expect(legacy.schemaVersion).toBe(8);
  expect(legacy.series[0].saga).toBeUndefined();
  expect(legacy.books).toEqual(original.books.slice(0, 3));
  await click(p, 'library');
  await upload(p);
  await expect(p.locator('[data-imp=replace]')).toBeDisabled();
  await p.click('[data-imp=merge-new]');
  await expect(p.locator('[data-volume]')).toHaveCount(10);
  const second = JSON.parse(await download(p, '[data-act=export-ws]'));
  const keys = ['books', 'series', 'universes'];
  const ids = new Map();
  const used = new Set(keys.flatMap((k) => original[k].map((row) => row.id)));
  for (const key of keys) {
    const n = original[key].length;
    expect(second[key]).toHaveLength(2 * n);
    expect(second[key].slice(0, n)).toEqual(original[key]);
    for (const [i, copy] of second[key].slice(n).entries()) {
      expect(used.has(copy.id)).toBe(false);
      used.add(copy.id);
      ids.set(original[key][i].id, copy.id);
    }
  }
  // Una referencia antigua pasaría inadvertida si solo normalizáramos los ids de la copia.
  for (const key of keys) {
    const expected = JSON.stringify(original[key], (_, value) => {
      if (typeof value !== 'string') return value;
      const ref = /^(book|series):(.+)$/.exec(value);
      if (ref) return ref[1] + ':' + ids.get(ref[2]);
      return ids.get(value) ?? value;
    });
    expect(second[key].slice(original[key].length)).toEqual(JSON.parse(expected));
  }
  await click(p, 'series:2');
  await nav(p, 'spoilers');
  await click(p, 'cut:0');
  await expect(p.locator('.sg-saga')).toContainText('Aprendiz en Puerto Gris');
  await expect(p.locator('.sg-saga')).not.toContainText('guardiana del código');
});

test('Eliminar un arco y su idea deja intactas las entregas', async ({page:p})=>{
  await setup(p);
  await nav(p,'plan');
  await click(p,'future');
  await fill(p,'workingTitle','La bahía');
  await submit(p);
  await click(p,'arc');
  await fill(p,'title','Un arco temporal');
  await fill(p,'beat3','El regreso');
  await submit(p);
  await click(p,'arc:0');
  await click(p,'dropArc');
  await submit(p);
  await click(p,'goal:3');
  await click(p,'dropIdea');
  await submit(p);
  await expect(p.locator('[data-sg^="goal:"]')).toHaveCount(3);
});
