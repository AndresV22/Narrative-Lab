import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { test, expect, chromium } from '@playwright/test';
const sg = (p, a) => p.locator('[data-sg="' + a + '"]').first();
const click = (p, a) => sg(p, a).click();
const dialog = (p) => p.locator('dialog[open]').last();
const input = (p, k) => dialog(p).locator('[name="' + k + '"]');
const submit = async (p) => {
  await dialog(p).locator('[type=submit]').click();
  await expect(p.locator('dialog[open] [role=alert]:visible')).toHaveCount(0);
};
const shot = async (p, name) => {
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: 'test-results/world-' + name + '.png' });
};
async function setup(p) {
  if (p.viewportSize()) await p.setViewportSize({ width: 1440, height: 960 });
  await p.addInitScript(() => localStorage.setItem('nl_theme', 'salvia'));
  await p.goto('/');
  const chooser = p.waitForEvent('filechooser');
  await p.click('[data-act=import-ws]');
  await (await chooser).setFiles('docs/ejemplo-atlas-v11.json');
  await p.click('[data-imp=merge]');
  await expect(p.locator('[data-volume]')).toHaveCount(5);
  await click(p, 'series:0');
  await p.click('[data-nav=series-world]');
  await expect(p.locator('.nl-world')).toContainText('Orden del Faro');
}
const pages = ['lexicon', 'bestiary', 'systems', 'geography', 'atlas', 'eras'];
const nav = (p, k) => p.locator('[data-nav=series-' + k + ']').press('Enter');
const act = (p, a) =>
  p
    .locator('.nl-atlas [data-a="' + a + '"]')
    .first()
    .click();
const reload = async (p) => {
  await expect(p.locator('[data-save-status]')).toHaveAttribute('data-state', 'saved');
  await p.reload();
  await click(p, 'series:0');
};
test('Idiomas, especies y límites se conservan en la serie', async ({ page: p }) => {
  await setup(p);
  await nav(p, 'lexicon');
  await shot(p, 'idiomas');
  await p.fill('#word', 'alun');
  await expect(p.locator('#definition')).toContainText('Alún');
  await act(p, 'lang:ves');
  await expect(p.locator('#definition')).toContainText('Viento');
  await act(p, 'newLang');
  await input(p, 'title').fill('Nérido');
  await input(p, 'script').fill('Estelas');
  await submit(p);
  await act(p, 'newWord');
  await p.keyboard.press('Escape');
  await expect(p.locator('#words')).toContainText('Sin coincidencias');
  await act(p, 'newWord');
  for (const [k, v] of Object.entries({
    title: 'Sel',
    summary: 'sendero de sal',
    pronunciation: 'sel',
  }))
    await input(p, k).fill(v);
  await submit(p);
  await nav(p, 'bestiary');
  await shot(p, 'garza');
  await act(p, 'animal:alba');
  await expect(p.locator('.nl-atlas')).toContainText('Anillada');
  await act(p, 'newCreature');
  await input(p, 'title').fill('Nube');
  await input(p, 'traits').fill('Pico dorado');
  await submit(p);
  await nav(p, 'systems');
  for (const [n, expected] of [
    [2, '4 cristales'],
    [3, '6 cristales'],
    [4, '8 cristales'],
    [-1, 'entero'],
    [1.5, 'entero'],
  ]) {
    await p.fill('#uses', String(n));
    await expect(p.locator('#cost')).toContainText(expected);
  }
  await expect(p.locator('.nl-atlas .tabs [aria-pressed=true]')).toHaveText('Magia');
  await shot(p, 'sistemas');
  await act(p, 'mode:technology');
  await p.fill('#uses', '7');
  await expect(p.locator('#cost')).toContainText('21 litros');
  await act(p, 'newRule');
  await input(p, 'action').fill('Pedir ayuda');
  await input(p, 'condition').fill('Sin viento');
  await submit(p);
  await reload(p);
  await nav(p, 'lexicon');
  await p.getByRole('button', { name: 'Nérido' }).click();
  await expect(p.locator('#definition')).toContainText('sendero de sal');
  await nav(p, 'bestiary');
  await expect(p.locator('.nl-atlas')).toContainText('Nube');
  await nav(p, 'systems');
  await expect(p.locator('.nl-atlas .tabs [aria-pressed=true]')).toHaveText('Magia');
  await shot(p, 'sistemas');
  await act(p, 'mode:technology');
  await expect(p.locator('.nl-atlas')).toContainText('Pedir ayuda');
  await p.locator('.nl-atlas button').filter({hasText:'Pedir ayuda'}).first().click();
  await act(p,'dropRule');
  await submit(p);
  await expect(p.locator('.nl-atlas')).not.toContainText('Pedir ayuda');
});
test('Mapa y geografía mantienen destinos, coordenadas y eventos', async ({ page: p }) => {
  await setup(p);
  await nav(p, 'geography');
  await shot(p, 'lugares');
  await act(p, 'place:faro');
  await act(p, 'move');
  const parent = input(p, 'parent');
  await expect(parent.locator('option[value=faro],option[value=bosque]')).toHaveCount(0);
  await expect(parent).not.toContainText('Puerto Gris');
  await expect(parent.locator('option[value=bruma]')).toHaveCount(1);
  await p.keyboard.press('Escape');
  await act(p, 'attach');
  await expect(input(p, 'existing')).toContainText('La señal del faro');
  await submit(p);
  await expect(p.locator('.tree .item')).toHaveCount(8);
  await act(p, 'detachPlace');
  await p.keyboard.press('Escape');
  await expect(p.locator('.tree .item')).toHaveCount(8);
  await act(p, 'detachPlace');
  await submit(p);
  await expect(p.locator('.tree .item')).toHaveCount(7);
  await act(p, 'attach');
  await expect(input(p, 'existing')).toContainText('La señal del faro');
  await p.keyboard.press('Escape');
  await nav(p, 'atlas');
  await shot(p, 'mapa');
  await expect(p.locator('.mapDetail')).toContainText('Cartas a la deriva');
  await p.locator('.pin').nth(1).press('Enter');
  await expect(p.locator('.pin.active')).toBeFocused();
  await p.getByText('1 acontecimiento', { exact: true }).click();
  await expect(p.locator('.nl-atlas')).toContainText('La noche de las garzas');
  await nav(p, 'eras');
  await shot(p, 'eras');
  await act(p, 'allEras');
  await expect(p.locator('.event')).toHaveCount(6);
  await act(p, 'newHist');
  await input(p, 'title').fill('Rumbo norte');
  await input(p, 'date').fill('01/01/1987');
  await input(p, 'era').selectOption('luces');
  await dialog(p).locator('[type=submit]').click();
  await expect(dialog(p)).toContainText('fuera de la era');
  await input(p, 'date').fill('01/01/1977');
  await input(p, 'startTime').fill('14:00');
  await input(p, 'endTime').fill('13:00');
  await dialog(p).locator('[type=submit]').click();
  await expect(dialog(p)).toContainText('horas de inicio y fin');
  await input(p, 'endTime').fill('15:00');
  await submit(p);
  await expect(p.locator('.nl-atlas')).toContainText('15:00');
  await reload(p);
  await nav(p, 'eras');
  await expect(p.locator('.event')).toHaveCount(4);
  await nav(p, 'atlas');
  await act(p, 'upload');
  await input(p, 'title').fill('Rutas de prueba');
  const data = await p.locator('.chart img').getAttribute('src');
  await input(p, 'img').setInputFiles({
    name: 'rutas.webp',
    mimeType: 'image/webp',
    buffer: Buffer.from(data.split(',')[1], 'base64'),
  });
  await submit(p);
  await expect(dialog(p)).toHaveCount(0);
  await act(p, 'placePin');
  await input(p, 'x').fill('33');
  await input(p, 'y').fill('55');
  await submit(p);
  await act(p, 'plus');
  await act(p, 'plus');
  await expect(p.locator('.pin')).toHaveCount(1);
  await act(p, 'placePin');
  await submit(p);
  await p.locator('.chart img').click({ position: { x: 156, y: 95 } });
  await expect(p.locator('.pin')).toHaveCount(2);
  await act(p, 'removePin');
  await p.keyboard.press('Escape');
  await act(p, 'removePin');
  await submit(p);
  await reload(p);
  await nav(p, 'atlas');
  await expect(p.locator('.pin')).toHaveCount(4);
  await p.selectOption('#mapId', { label: 'Rutas de prueba' });
  await expect(p.locator('.pin')).toHaveCount(1);
  expect(await p.locator('.pin').evaluate((el) => [el.style.left, el.style.top])).toEqual([
    '33%',
    '55%',
  ]);
});
test('Cuatro temas, teclado y límite de lector', async ({ page: p }) => {
  await setup(p);
  for (const theme of ['grafito', 'lino', 'brasas', 'salvia']) {
    await p.getByRole('button', { name: 'Cambiar tema' }).click();
    await p.click('#theme-picker [data-theme-id=' + theme + ']');
    for (const [width, height] of [
      [1440, 910],
      [1152, 728],
      [960, 607],
      [1022, 664],
      [1032, 1376],
      [1376, 1032],
    ]) {
      await p.setViewportSize({ width, height });
      for (const k of pages) {
        await nav(p, k);
        await expect(p.locator('.nl-atlas h1')).toBeVisible();
        expect(
          await p.locator('[data-main]').evaluate((el) => el.scrollWidth - el.clientWidth),
          k + ' ' + width
        ).toBeLessThan(2);
      }
    }
  }
  await nav(p, 'spoilers');
  await click(p, 'cut:0');
  for (const k of pages) {
    await nav(p, k);
    await expect(p.locator('[data-main]')).toContainText('Solo en vista de autor');
    await expect(p.locator('.nl-atlas')).toHaveCount(0);
  }
});

test('Creación en un libro sin atlas, cancelación, vínculos y recarga', async ({ page: p }) => {
  await setup(p);
  await p.click('[data-lib]');
  await p.locator('[data-volume]').nth(1).click();
  const book = (k) => p.locator('[data-nav="' + k + '"]').press('Enter');
  await book('geography');
  await act(p, 'newRegion');
  await p.keyboard.press('Escape');
  await expect(p.locator('.tree')).toHaveCount(0);
  await act(p, 'newRegion');
  await input(p, 'title').fill('Canal');
  await submit(p);
  await expect(p.locator('.tree')).toContainText('Canal');
  await book('bestiary');
  await act(p, 'newSpecies');
  await input(p, 'title').fill('Gaviota');
  await input(p, 'traits').fill('Pico azul');
  await submit(p);
  await expect(p.locator('.nl-atlas')).toContainText('Pico azul');
  await book('eras');
  await act(p, 'newEra');
  await input(p, 'title').fill('Era de prueba');
  await input(p, 'start').fill('01/01/1900');
  await submit(p);
  await act(p, 'nativeHistory');
  await submit(p);
  await expect(p.locator('.event')).toHaveCount(1);
  await expect(p.locator('.nl-atlas')).toContainText('21:00');
  await book('timeline');
  await p.click('[data-timeline-ev="evento"]');
  await p.fill('[data-hour]', '22:13');
  await p.locator('[data-hour]').press('Tab');
  await expect(p.locator('[data-save-status]')).toHaveAttribute('data-state', 'saved');
  await book('eras');
  await expect(p.locator('.event')).toHaveCount(1);
  await expect(p.locator('.nl-atlas')).toContainText('22:13');
  await act(p, 'editHistory');
  await input(p, 'remove').check();
  await submit(p);
  await expect(p.locator('.event')).toHaveCount(0);
  await book('timeline');
  await expect(p.locator('[data-timeline-ev=evento]')).toContainText('22:13');
  await book('systems');
  await act(p, 'newSystem');
  for (const [key, v] of Object.entries({
    title: 'Señales',
    action: 'Avisar',
    condition: 'Sin niebla',
  }))
    await input(p, key).fill(v);
  await submit(p);
  await act(p, 'editRule');
  await input(p, 'cost').fill('5');
  await submit(p);
  await expect(p.locator('#cost')).toContainText('5 cristales');
  await expect(p.locator('[data-save-status]')).toHaveAttribute('data-state', 'saved');
  await p.reload();
  await p.locator('[data-volume]').nth(1).click();
  await book('geography');
  await expect(p.locator('.tree')).toContainText('Canal');
  await book('systems');
  await expect(p.locator('#cost')).toContainText('10 cristales');
});

test('Consultar no aumenta el esquema y la carta se exporta íntegra solo en la copia completa', async ({
  page: p,
}) => {
  await setup(p);
  const original = JSON.parse(await readFile('docs/ejemplo-atlas-v11.json', 'utf8'));
  const download = async (a) => {
    await click(p, a);
    const file = p.waitForEvent('download');
    await submit(p);
    return JSON.parse(await readFile(await (await file).path(), 'utf8'));
  };
  await nav(p, 'atlas');
  await act(p, 'edit:carta');
  await input(p, 'img').setInputFiles({
    name: 'rota.png',
    mimeType: 'image/png',
    buffer: Buffer.from('png'),
  });
  await expect(p.locator('[data-preview]')).not.toBeEmpty();
  await p.keyboard.press('Escape');
  await nav(p, 'backup');
  const full = await download('export');
  expect(full.schemaVersion).toBe(11);
  expect(full.series[0].world).toEqual(original.series[0].world);
  const compact = await download('legacy');
  expect(compact.schemaVersion).toBe(8);
  expect(compact.series[0].world).toBeUndefined();
  expect(compact.books.map((b) => b.chapters)).toEqual(
    original.books.slice(0, 3).map((b) => b.chapters)
  );
  await p.click('[name=scope][value="1"]');
  await p.selectOption('[name=exportBook]', '1');
  expect((await download('export')).schemaVersion).toBe(10);
});
test('Alias y términos privados solo aparecen con acceso de autor', async ({ page: p }) => {
  await setup(p);
  await nav(p, 'search');
  const q = p.locator('[name=query]');
  for (const t of ['Navegante', 'Aël']) {
    await q.fill(t);
    await expect(p.locator('[data-row]').first()).toBeVisible();
  }
  await p.locator('[data-action=search]').first().click();
  await p.fill('[data-q]', 'Alún');
  await p.locator('[data-kind=encyclopedia]').first().click();
  await click(p, 'special');
  await expect(p.locator('#definition')).toContainText('Alún');
  await nav(p, 'spoilers');
  await click(p, 'cut:0');
  await p.locator('[data-action=search]').first().click();
  await expect(q).toBeFocused();

  for (const t of ['Navegante', 'Aël', 'Alún']) {
    await q.fill(t);
    await expect(p.locator('[data-row]')).toHaveCount(0);
  }
});

test('La búsqueda superior abre Sel con Enter y con flecha abajo y Enter', async ({ page: p }) => {
  await setup(p);
  await nav(p, 'lexicon');
  await act(p, 'newLang');
  await input(p, 'title').fill('Nérido');
  await input(p, 'script').fill('Estelas');
  await submit(p);
  await act(p, 'newWord');
  await input(p, 'title').fill('Sel');
  await input(p, 'summary').fill('camino de sal');
  await input(p, 'pronunciation').fill('/sel/');
  await submit(p);
  await reload(p);
  const open = p.locator('[data-action=search]').first();
  const q = p.locator('[data-q]');
  const hits = p.locator('[data-hit]');
  for (const down of [false, true]) {
    await nav(p, 'geography');
    await open.press('Enter');
    await q.fill('Sel');
    await expect(hits.first()).toContainText('Enciclopedia · Sel');
    if (down) {
      await q.press('ArrowDown');
      await expect(hits.first()).toBeFocused();
      await shot(p, 'busqueda-teclado');
    }
    await p.keyboard.press('Enter');
    await expect(q).toHaveCount(0);
    await expect(sg(p, 'special')).toBeFocused();
    await p.keyboard.press('Enter');
    await expect(p.locator('#definition')).toContainText('camino de sal');
    await expect(p.locator('.nl-atlas .tabs .chosen')).toContainText('Nérido');
  }
});

test('Flechas, consulta nueva sin espera, cero resultados y Escape en búsqueda global', async ({
  page: p,
}) => {
  await setup(p);
  const open = p.locator('[data-action=search]').first();
  await open.press('Enter');
  const q = p.locator('[data-q]'),
    hits = p.locator('[data-hit]');
  await q.fill('Puerto');
  await expect(hits.nth(1)).toBeVisible();
  await q.press('ArrowDown');
  await p.keyboard.press('ArrowDown');
  await expect(hits.nth(1)).toBeFocused();
  await p.keyboard.press('ArrowUp');
  await expect(hits.first()).toBeFocused();
  await p.keyboard.press('ArrowUp');
  await expect(q).toBeFocused();
  await q.fill('zzznada999');
  await q.press('Enter');
  await expect(q).toBeFocused();
  await expect(hits).toHaveCount(0);
  await q.press('Escape');
  await expect(open).toBeFocused();
  await open.press('Enter');
  await q.fill('Alún');
  await q.press('Enter');
  await expect(sg(p, 'special')).toBeFocused();
  await p.keyboard.press('Enter');
  await expect(p.locator('#definition')).toContainText('Alún');
});

test('Zoom nativo de Chrome en perfiles temporales', async ({ baseURL }, info) => {
  test.setTimeout(180000);
  for (const zoom of [1, 1.25, 1.5]) {
    const path = info.outputPath('zoom' + zoom);
    await mkdir(path + '/Default', { recursive: true });
    const level = Math.log(zoom) / Math.log(1.2);
    await writeFile(
      path + '/Default/Preferences',
      JSON.stringify({
        partition: {
          default_zoom_level: { x: level },
          per_host_zoom_levels: { x: { '127.0.0.1': { zoom_level: level } } },
        },
      })
    );
    const ctx = await chromium.launchPersistentContext(path, {
      channel: 'chrome',
      headless: true,
      baseURL,
      viewport: null,
      args: ['--window-size=1440,960', '--force-device-scale-factor=1'],
    });
    try {
      const p = ctx.pages()[0];
      await setup(p);
      const metrics = await p.evaluate(() => [devicePixelRatio, innerWidth, innerHeight]);
      expect(metrics[1]).toBeGreaterThan(0);
      expect(metrics[0]).toBeCloseTo(zoom, 2);
      for (const theme of ['grafito', 'lino', 'brasas', 'salvia']) {
        await p.getByRole('button', { name: 'Cambiar tema' }).click();
        await p.click('#theme-picker [data-theme-id=' + theme + ']');
        for (const [i, k] of pages.entries()) {
          await nav(p, k);
          await expect(p.locator('.nl-atlas h1')).toBeVisible();
          expect(
            await p.locator('[data-main]').evaluate((el) => el.scrollWidth - el.clientWidth),
            k + ' ' + theme
          ).toBeLessThan(2);
          const action = ['newLang', 'newSpecies', 'newSystem', 'newRegion', 'upload', 'newEra'][i];
          const target = p.locator('.nl-atlas [data-a="' + action + '"]').first();
          await target.press('Enter');
          await expect(dialog(p)).toBeVisible();
          await p.keyboard.press('Tab');
          await p.keyboard.press('Shift+Tab');
          await p.keyboard.press('Escape');
          await expect(target).toBeFocused();
        }
      }
    } finally {
      await ctx.close();
    }
  }
});

test('Edición, dependencias y retirada de una era sin perder los hechos', async ({ page: p }) => {
  await setup(p);
  await nav(p, 'bestiary');
  await act(p, 'edit:garza');
  await act(p, 'remove:garza');
  await expect(dialog(p)).toContainText('Ficha en uso');
  await expect(dialog(p)).toContainText('Alba');
  await p.keyboard.press('Escape');
  await nav(p, 'eras');
  await act(p, 'edit:luces');
  await input(p, 'endDate').fill('01/01/1700');
  await dialog(p).locator('[type=submit]').click();
  await expect(dialog(p).locator('[role=alert]')).toBeVisible();
  await input(p, 'endDate').fill('31/12/1977');
  await dialog(p).locator('[type=submit]').click();
  await expect(dialog(p)).toContainText('fuera de la era');
  await input(p, 'endDate').fill('31/12/1978');
  await input(p, 'title').fill('Era corregida');
  await submit(p);
  await expect(p.locator('.eraTitle')).toContainText('Era corregida');
  await act(p, 'edit:luces');
  await act(p, 'remove:luces');
  await p.keyboard.press('Escape');
  await expect(p.locator('.eraTitle')).toContainText('Era corregida');
  await act(p, 'edit:luces');
  await act(p, 'remove:luces');
  await submit(p);
  await reload(p);
  await nav(p, 'eras');
  await act(p, 'allEras');
  await expect(p.locator('.event')).toHaveCount(6);
  await expect(p.locator('.nl-atlas')).not.toContainText('Era corregida');
});

test('Mapas propios PNG y JPEG permanecen después de guardar', async ({ page: p }) => {
  await setup(p);
  await nav(p, 'atlas');
  for (const type of ['png', 'jpeg']) {
    const data = await p.evaluate((t) => {
      const el = document.createElement('canvas');
      el.width = 200;
      el.height = 130;
      const ctx = el.getContext('2d');
      ctx.fillStyle = '#437765';
      ctx.fillRect(0, 0, 200, 130);
      return el.toDataURL('image/' + t).split(',')[1];
    }, type);
    await act(p, 'upload');
    await input(p, 'title').fill('Carta ' + type);
    await input(p, 'img').setInputFiles({
      name: 'mapa.' + type,
      mimeType: 'image/' + type,
      buffer: Buffer.from(data, 'base64'),
    });
    await submit(p);
    await expect(p.locator('.chart img')).toHaveAttribute('width', '200');
  }
  await reload(p);
  await nav(p, 'atlas');
  for (const type of ['png', 'jpeg']) {
    await p.selectOption('#mapId', { label: 'Carta ' + type });
    expect(
      await p.locator('.chart img').evaluate(async (img) => {
        await img.decode();
        return [img.naturalWidth, img.naturalHeight];
      })
    ).toEqual([200, 130]);
  }
});
