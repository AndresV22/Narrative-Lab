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
  expect(second.universes[1].works[0].id).toBe(second.series[2].id);
  expect(second.universes[1].works[2].id).toBe(second.books[9].id);
  await click(p, 'series:2');
  await nav(p, 'spoilers');
  await click(p, 'cut:0');
  await expect(p.locator('.sg-saga')).toContainText('Aprendiz en Puerto Gris');
  await expect(p.locator('.sg-saga')).not.toContainText('guardiana del código');
});
