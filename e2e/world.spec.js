import { readFile } from 'node:fs/promises';
import { test, expect } from '@playwright/test';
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
  await p.setViewportSize({ width: 1440, height: 960 });
  await p.addInitScript(() => localStorage.setItem('nl_theme', 'salvia'));
  await p.goto('/');
  const chooser = p.waitForEvent('filechooser');
  await p.click('[data-act=import-ws]');
  await (await chooser).setFiles('docs/ejemplo-mundos-v10.json');
  await p.click('[data-imp=merge]');
  await expect(p.locator('[data-volume]')).toHaveCount(5);
  await click(p, 'series:0');
  await p.click('[data-nav=series-world]');
  await expect(p.locator('.nl-world')).toContainText('Orden del Faro');
}
test('Enciclopedia, fichas, plantillas y copias por entrega', async ({ page: p }) => {
  await setup(p);
  expect((await p.locator('.nl-world').boundingBox()).width).toBeGreaterThan(950);
  await shot(p, 'enciclopedia');
  await p.getByLabel('Buscar fichas').fill('navegante');
  await expect(p.locator('.nl-world .card')).toHaveCount(1);
  await p.getByLabel('Buscar fichas').clear();
  await click(p, 'open:0');
  await expect(p.locator('.nl-world')).toContainText('Puerto Gris');
  await shot(p, 'ficha');
  await click(p, 'tab:marks');
  await expect(p.locator('.nl-world')).toContainText('La última guardia');
  await click(p, 'share');
  await expect(dialog(p).locator('[name=book0]')).toBeDisabled();
  await submit(p);
  await expect(dialog(p)).toContainText('Sustituir');
  await expect(input(p, 'replace0')).not.toBeChecked();
  await dialog(p).locator('summary').click();
  await expect(dialog(p)).toContainText('En el libro');
  await p.keyboard.press('Escape');
  await p.click('[data-nav=series-templates]');
  await click(p, 'newTpl');
  await input(p, 'name').fill('Embarcación');
  await submit(p);
  await click(p, 'field');
  await input(p, 'label').fill('Tripulantes');
  await input(p, 'type').selectOption('number');
  await input(p, 'required').check();
  await submit(p);
  await click(p, 'use');
  await input(p, 'title').fill('La golondrina');
  await input(p, 'value0').fill('6');
  await submit(p);
  await expect(p.locator('.nl-world dd').first()).toHaveText('6');
  await click(p, 'share');
  await input(p, 'book1').check();
  await submit(p);
  await submit(p);
  await p.click('[data-nav=series-share]');
  await expect(p.locator('.nl-world')).toContainText('La golondrina');
});
for (const paged of [false, true])
  test(
    'Menciones sin interferir con la escritura · ' + (paged ? 'página' : 'continuo'),
    async ({ page: p }) => {
      await setup(p);
      await click(p, 'open:0');
      await click(p, 'tab:marks');
      await click(p, 'jump:0');
      const host = p.locator('[data-ed-scene]');
      await expect(host).toContainText('Clara Vidal');
      if (paged) await p.click('[data-page-mode-toggle]');
      await host.locator('strong').first().click();
      await expect(dialog(p)).toContainText('Consulta rápida');
      await p.keyboard.press('Escape');
      await host.focus();
      const kb = p.keyboard,
        menu = p.locator('#rn-mention-options');
      await kb.press('ControlOrMeta+a');
      await kb.press('ArrowRight');
      await kb.press('Enter');
      await kb.type('eva@Cla');
      await expect(menu).toBeHidden();
      await kb.type(' @');
      await expect(menu).toBeHidden();
      await kb.type('Cla');
      await expect(menu).toContainText('Clara Vidal');
      await kb.press('Escape');
      await kb.type('ra');
      await expect(menu).toBeHidden();
      await kb.type(' @Cla');
      await kb.press('Enter');
      await expect(host).toContainText('eva@Cla @Clara @Cla');
      await kb.type('Volvio @Ord');
      await expect(menu).toBeVisible();
      await kb.press('ArrowDown');
      if (!paged) await shot(p, 'mencion');
      await kb.press('Enter');
      await expect(host).toContainText('Volvio Orden del Faro');
      await kb.press('ControlOrMeta+z');
      await expect(host).toContainText('Volvio @Ord');
      await kb.press('ControlOrMeta+Shift+z');
      await expect(host).toContainText('Volvio Orden del Faro');
      await kb.press('Enter');
      await kb.type('Testigo');
      for (let i = 0; i < 7; i++) await kb.press('Shift+ArrowLeft');
      await kb.press('ControlOrMeta+c');
      await kb.press('ArrowRight');
      await kb.press('Enter');
      await kb.press('ControlOrMeta+v');
      await expect
        .poll(() => host.evaluate((el) => el.textContent.split('Testigo').length))
        .toBe(3);
      for (let i = 0; i < 5; i++) {
        await kb.press('Enter');
        await kb.type('Al volver al puerto encontro el mapa que creia perdido. '.repeat(4));
      }
      await p.click('[data-nav=world]');
      await click(p, 'open:0');
      await expect(sg(p, 'tab:marks')).toHaveText('Menciones · 2');
      await click(p, 'tab:marks');
      await expect(p.locator('.nl-world')).toContainText('Volvio');
      await click(p, 'jump:1');
      await expect(host).toContainText('Al volver al puerto');
      await p.getByRole('button', { name: 'Menciones', exact: true }).click();
      await input(p, 'suggest').uncheck();
      await kb.press('Escape');
      await host.focus();
      await kb.type(' @Cla');
      await expect(menu).toBeHidden();
      await expect(host).toContainText('@Cla');
    }
  );
const nav = (p, id) => p.click('[data-nav="series-' + id + '"]');
test('Sociedades, miembros, mapa de pactos y comercio', async ({ page: p }) => {
  await setup(p);
  await nav(p, 'groups');
  const root = p.locator('.nl-world').first();
  await expect(root).toContainText('Guardia del Norte');
  await expect(root).toContainText('Cartógrafa');
  await shot(p, 'grupos');
  await click(p, 'change:0');
  await input(p, 'role').fill('Vigía');
  await submit(p);
  await expect(root).toContainText('Vigía');
  await click(p, 'navigate:pacts');
  await click(p, 'pact:3');
  await expect(sg(p, 'pact:3')).toBeFocused();
  await expect(root).toContainText('Disputan');
  await expect(root.locator('.map path[vector-effect]')).toHaveCount(3);
  await shot(p, 'pactos');
  await click(p, 'filter:rival');
  await expect(root.locator('.node')).toHaveCount(2);
  await nav(p, 'peoples');
  await click(p, 'focus:3');
  await expect(root).toContainText('Rito');
  await click(p, 'focus:5');
  await expect(root).toContainText('Legado');
  await nav(p, 'politics');
  await expect(root).toContainText('Siete Islas');
  await click(p, 'focus:8');
  await expect(root).toContainText('Intercambia sal');
  await shot(p, 'politica');
  await click(p, 'connect:trades');
  await input(p, 'to').selectOption('0');
  await input(p, 'label').fill('Flete de aceite');
  await submit(p);
  await expect(root).toContainText('Flete de aceite');
});
test('Monedas, longitud y masa solo entre bases compatibles', async ({ page: p }) => {
  await setup(p);
  await nav(p, 'measures');
  const out = p.locator('.nl-world output');
  await p.fill('[name=amount]', '3');
  await expect(out).toContainText('36');
  await shot(p, 'monedas');
  await click(p, 'swap');
  await expect(out).toContainText('0,25');
  await click(p, 'dimension:length');
  await expect(p.locator('.nl-world')).toContainText('Legua de mar');
  await click(p, 'dimension:mass');
  await expect(p.locator('.nl-world')).toContainText('Saco');
  await click(p, 'new');
  await expect(input(p, 'dimension')).toHaveValue('mass');
  await input(p, 'title').fill('Piedra');
  await input(p, 'value0').fill('pd');
  await input(p, 'd').fill('0');
  await dialog(p).locator('[type=submit]').click();
  await expect(dialog(p).locator('[role=alert]')).toContainText('positivos');
  await input(p, 'd').fill('1');
  await submit(p);
  await expect(p.locator('.hero')).toContainText('Piedra');
  await click(p, 'back');
  await p.locator('[name=from]').selectOption({ label: 'Piedra' });
  await expect(out).toContainText('misma base');
});
test('Índice del manual, enlaces privados y alcance de lector', async ({ page: p }) => {
  await setup(p);
  await p.click('[data-nav=userManual]');
  const manual = p.getByRole('dialog', { name: 'Manual de usuario' });
  const q = manual.getByRole('searchbox');
  for (const name of [
    'Enciclopedia y vínculos',
    'Plantillas de la enciclopedia',
    'Menciones en el manuscrito',
    'Compartir fichas entre entregas',
    'Organizaciones y facciones',
    'Alianzas y rivalidades',
    'Pueblos y creencias',
    'Política y economía',
    'Monedas y medidas',
    'Idiomas y diccionario',
    'Especies y criaturas',
    'Magia y tecnología',
    'Geografía',
    'Mapas',
    'Historia y eras',
  ]) {
    await q.fill(name);
    await manual.getByRole('button', { name, exact: true }).press('Enter');
    await expect(manual.locator('article h1')).toHaveText(name);
    await manual.getByText('← Volver al índice').click();
    await expect(q).toHaveValue(name);
  }
  await p.keyboard.press('Escape');
  await nav(p, 'spoilers');
  await click(p, 'cut:0');
  for (const k of [
    'world',
    'templates',
    'share',
    'groups',
    'pacts',
    'politics',
    'peoples',
    'measures',
  ]) {
    await nav(p, k);
    await expect(p.locator('.sg-saga')).toContainText('Solo en vista de autor');
    await expect(p.locator('body')).not.toContainText('Orden del Faro');
  }
});
test('Desde cero, crear y editar en un libro autónomo y recuperar tras recarga', async ({
  page: p,
}) => {
  await p.goto('/');
  await p.click('[data-create-book]');
  await p.click('[data-save-meta]');
  await p.click('[data-nav=world]');
  await click(p, 'new');
  await input(p, 'title').fill('La casa azul');
  await submit(p);
  await expect(p.locator('.hero')).toContainText('La casa azul');
  await click(p, 'edit');
  await input(p, 'tags').fill('Barrio, Ciudad');
  await submit(p);
  await expect(p.locator('[data-save-status]')).toHaveAttribute('data-state', 'saved');
  await p.reload();
  await p.locator('[data-volume]').first().click();
  await p.click('[data-nav=world]');
  await p.locator('[name=tag]').selectOption('Barrio');
  await expect(p.locator('.nl-world .card')).toHaveCount(1);
});
test('Mundo en escritorio y tableta grande, nodos separados al cambiar de tamaño', async ({
  page: p,
}) => {
  await setup(p);
  await nav(p, 'pacts');
  for (const [width, height] of [
    [1440, 960],
    [1152, 768],
    [960, 640],
    [1032, 1376],
    [1376, 1032],
  ]) {
    await p.setViewportSize({ width, height });
    const root = p.locator('.nl-world');
    await expect(root.locator('.node')).toHaveCount(4);
    expect(
      await root.evaluate((n) => {
        const nodes = [...n.querySelectorAll('.node')].map((x) => x.getBoundingClientRect());
        return (
          n.scrollWidth <= n.clientWidth + 1 &&
          nodes.every((a, i) =>
            nodes
              .slice(i + 1)
              .every(
                (b) =>
                  a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom
              )
          )
        );
      })
    ).toBe(true);
  }
});
test('Fichas en cuatro temas y JSON privados y compatibles desde la serie', async ({ page: p }) => {
  await setup(p);
  for (const [i, theme] of ['grafito', 'lino', 'brasas', 'salvia'].entries()) {
    await p.setViewportSize(i % 2 ? { width: 1032, height: 1376 } : { width: 1376, height: 1032 });
    await p.getByRole('button', { name: 'Cambiar tema' }).click();
    await p.click('#theme-picker [data-theme-id=' + theme + ']');
    for (const k of ['world', 'groups', 'pacts', 'peoples', 'politics', 'measures']) {
      await p.locator('[data-nav=series-' + k + ']').press('Enter');
      await expect(p.locator('.nl-world h1')).toBeVisible();
      expect(
        await p.locator('[data-main]').evaluate((el) => el.scrollWidth - el.clientWidth)
      ).toBeLessThan(2);
      if (k === 'world') await shot(p, theme);
    }
  }
  for (const k of ['lexicon', 'bestiary', 'systems', 'geography', 'atlas', 'eras']) await nav(p, k);
  await nav(p, 'backup');
  const download = async (a) => {
    await click(p, a);
    const file = p.waitForEvent('download');
    await submit(p);
    return JSON.parse(await readFile(await (await file).path(), 'utf8'));
  };
  const original = JSON.parse(await readFile('docs/ejemplo-mundos-v10.json', 'utf8'));
  const series = await download('export');
  expect(series.schemaVersion).toBe(10);
  expect(series.series[0].world).toEqual(original.series[0].world);
  const reduced = await download('legacy');
  expect(reduced.schemaVersion).toBe(8);
  expect(reduced.series[0].world).toBeUndefined();
  await p.click('[name=scope][value="1"]');
  await p.selectOption('[name=exportBook]', '1');
  const local = await download('export');
  expect(local.schemaVersion).toBe(10);
  expect(local.books[0].world).toEqual(original.books[1].world);
  const book = await download('oldbook');
  expect(book.schemaVersion).toBe(7);
  expect(book.books[0].world).toBeUndefined();
  expect(book.books[0].chapters).toEqual(original.books[1].chapters);
});

test('Relaciones de la enciclopedia muestran tipo, entrega y extremos navegables', async ({
  page: p,
}) => {
  const ws = JSON.parse(await readFile('docs/ejemplo-mundos-v10.json', 'utf8'));
  const b = ws.books[0];
  const r = b.relationships[0];
  r.type = 'character_event';
  r.to = { kind: 'event', id: b.events[0].id };
  r.description = 'Clara transmite la primera señal.';
  const s = ws.series[0];
  s.members[0].protected = false;
  const link = s.links.find((l) => l.local.bookId === b.id && l.local.kind === 'relationship');
  s.catalog.find((e) => e.id === link.entryId).common = {
    type: r.type,
    description: r.description,
  };
  await p.addInitScript(() => localStorage.setItem('nl_theme', 'grafito'));
  await p.goto('/');
  const chooser = p.waitForEvent('filechooser');
  await p.click('[data-act=import-ws]');
  await (
    await chooser
  ).setFiles({
    name: 'relaciones.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(ws)),
  });
  await p.click('[data-imp=merge]');
  await click(p, 'series:0');
  await p.click('[data-nav=series-world]');
  const root = p.locator('.nl-world');
  await p.getByLabel('Buscar fichas').fill('primera señal');
  const card = root.locator('.card').filter({ hasText: 'Clara Vidal → El puerto' });
  await expect(card).toContainText('Personaje → Evento');
  await expect(card).toContainText(b.name);
  await click(p, 'format:list');
  await root.locator('.entity').filter({ hasText: 'Clara Vidal → El puerto' }).click();
  await expect(root).not.toContainText('character_event');
  await expect(root.locator('dl')).toContainText('El puerto');
  await expect(root.locator('section .entity')).toHaveCount(2);
  await root.screenshot({ path: 'test-results/relacion-serie.png' });
  await click(p, 'tab:links');
  await root.locator('.entity').filter({ hasText: 'El puerto' }).click();
  await expect(root.locator('.hero h2')).toHaveText('El puerto');
  await p.reload();
  await p.click('[data-lib-open=islas-0]');
  await p.click('[data-nav=world]');
  await card.click();
  await expect(root.locator('.hero')).toContainText(r.description);
  await root.locator('section .entity').filter({ hasText: 'Clara Vidal' }).click();
  await expect(root.locator('.hero h2')).toContainText('Clara Vidal');
});

test('Plantillas con imagen, campos y organizaciones con sede de tipo lugar', async ({
  page: p,
}) => {
  await setup(p);
  await nav(p, 'templates');
  await click(p, 'newTpl');
  await input(p, 'name').fill('Barco temporal');
  await input(p, 'picture').setInputFiles('docs/archipielago.webp');
  await submit(p);
  await expect(p.locator('.entity.lit img')).toBeVisible();
  await click(p, 'editTpl');
  await input(p, 'name').fill('Fragata');
  await submit(p);
  await click(p, 'field');
  await input(p, 'label').fill('Calado');
  await submit(p);
  await click(p, 'removeField:0');
  await submit(p);
  await expect(p.locator('.nl-world')).not.toContainText('Calado');
  await click(p, 'removeTpl');
  await submit(p);
  await expect(p.locator('.nl-world')).not.toContainText('Fragata');
  await nav(p, 'groups');
  await click(p, 'new');
  await input(p, 'title').fill('Guardia de prueba');
  await input(p,'value0').fill('Siempre listos');
  const options = await input(p, 'value3').locator('option').allTextContents();
  expect(options.length).toBeGreaterThan(1);
  expect(options.slice(1).every((x) => x.includes('Lugar'))).toBeTruthy();
  await input(p, 'value3').selectOption({ index: 1 });
  await submit(p);
  await click(p, 'removeEntry');
  await p.keyboard.press('Escape');
  await click(p, 'removeEntry');
  await submit(p);
  await p.reload();
  await click(p, 'series:0');
  await nav(p, 'world');
  await expect(p.locator('.nl-world')).not.toContainText('Guardia de prueba');
});
