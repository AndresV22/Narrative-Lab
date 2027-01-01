import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { importBooks } from './import-books.js';
const pkg = JSON.parse(readFileSync('package.json', 'utf8'));

async function book(page) {
  await page.goto('/');
  await page.click('[data-create-book]');
  await page.click('[data-save-meta]');
  await page.click('[data-add-ch]');
  await page.fill('[data-ch-title]', 'Puerto');
  await page.click('[data-add-sc]');
  await page.fill('[data-sc-title]', 'Marea');
  await page.click('[data-ed-scene] p');
  await page.keyboard.type('La costa amanecio serena.');
}
const button = (page, name) => page.getByRole('button', { name, exact: true }).click();

test('Ajustes muestra la versión del paquete', async ({ page }) => {
  await page.goto('/');
  await page.click('[data-action=app-settings]');
  await expect(page.getByText('Versión ' + pkg.version, { exact: true })).toBeVisible();
});

test('ficha, explorador, escaleta, CSV, estados y banco', async ({ page }) => {
  await book(page);
  await page.click('[data-card]');
  await page.fill('[name=summary]', 'Una visita');
  await page.fill('[name=tension]', '7');
  await page.click('[data-save-card]');
  await page.click('[data-index]');
  await page.click('[data-config]');
  await page.locator('[data-states] [required]').first().fill('Por escribir');
  await page.click('[data-save-states]');
  await page.click('[data-mode=tree]');
  await expect(page.locator('.nl-leaves [data-write]').last()).toContainText('Marea');
  await page.locator('.nl-leaves [data-more]').click();
  await button(page, 'Duplicar');
  await expect(page.locator('.nl-leaves [data-card]')).toHaveCount(2);
  await page.click('[data-mode=outline]');
  await page.locator('[data-cell=title]').last().fill('Noche');
  await page.locator('[data-cell=title]').last().press('Tab');
  await page.click('[data-all]');
  await page.selectOption('[data-assign]', 'done');
  await expect(page.locator('.nl-tabs .nl-meter')).toContainText('100%');
  await page.fill('[data-filter]', 'Noche');
  await expect(page.locator('tbody tr')).toHaveCount(1);
  const download = page.waitForEvent('download');
  await page.click('[data-csv]');
  expect(await readFile(await (await download).path(), 'utf8')).toContain('Noche');
  await page.click('tbody [data-more]');
  await button(page, 'Enviar al banco');
  await page.click('[data-bank]');
  await page.fill('dialog input', 'serena');
  await button(page, 'Recuperar');
  await expect(page.locator('tbody [data-cell=title]').last()).toHaveValue('Noche');
  await page.locator('tbody [data-write]').last().click();
  await page.click('[data-card]');
  await expect(page.locator('[name=summary]')).toHaveValue('Una visita');
  await expect(page.locator('[name=tension]')).toHaveValue('7');
});

for (const paged of [false, true])
  test(
    'dividir, navegar, fusionar y marcar en ' + (paged ? 'página' : 'continua'),
    async ({ page }) => {
      await book(page);
      if (paged) await page.click('[data-page-mode-toggle]');
      await page.locator('[data-ed-scene] p').click();
      await page.keyboard.press('End');
      for (let i = 0; i < 7; i++) await page.keyboard.press('ArrowLeft');
      await page.click('[data-bookmarks]');
      await page.fill('dialog input', 'Punto');
      await page.click('[data-mark]');
      await page.click('[data-more]');
      await button(page, 'Dividir en el cursor');
      await expect(page.locator('[data-ed-scene]')).toHaveText('serena.');
      await button(page, 'Escena anterior');
      await expect(page.locator('[data-ed-scene]')).toHaveText('La costa amanecio');
      page.once('dialog', (dialog) => dialog.accept());
      await page.click('[data-more]');
      await page.locator('[data-operations] button').filter({ hasText: 'Fusionar' }).click();
      await expect(page.locator('[data-ed-scene] p')).toHaveCount(2);
      await page.click('[data-bookmarks]');
      await button(page, 'Punto');
      await page.keyboard.type('X');
      await expect(page.locator('[data-ed-scene]')).toContainText('X');
    }
  );

test('mueve escenas entre capítulos con arrastre y selección múltiple', async ({ page }) => {
  await book(page);
  await page.click('[data-index]');
  await page.click('[data-add-ch]');
  await page.fill('[data-ch-title]', 'Isla');
  await page.click('[data-back-ch]');
  await page.click('[data-mode=tree]');
  const chapters = page.locator('summary[data-target]');
  await page.locator('.nl-leaves [data-target]').dragTo(chapters.last());
  await expect(page.locator('.nl-leaves').last()).toContainText('Marea');
  await page.click('[data-mode=outline]');
  await page.locator('[data-pick]').last().check();
  await page.selectOption('[data-move-many]', { label: 'Puerto' });
  await expect(page.locator('tbody tr').nth(1)).toContainText('Puerto');
  await page.click('[data-mode=tree]');
  await expect(page.locator('.nl-leaves').first()).toContainText('Marea');
});

test('lectura continua agrupa las escenas y permite volver al índice', async ({ page }) => {
  await book(page);
  await page.click('[data-back-sc]');
  await page.click('[data-add-sc]');
  await page.fill('[data-sc-title]', 'Faro');
  await page.click('[data-index]');
  await page.click('[data-add-ch]');
  await page.fill('[data-ch-title]', 'Isla');
  await page.click('[data-add-sc]');
  await page.fill('[data-sc-title]', 'Desembarco');
  await page.click('[data-index]');
  const state = page.locator('select[data-state]').first();
  await expect(state).toHaveCSS('appearance', 'none');
  await expect(state).toHaveCSS('padding-right', '32px');
  await state.selectOption('done');
  await expect(state).toHaveValue('done');
  await page.click('[data-read]');
  const chapters = page.locator('dialog nav ol > li');
  await expect(chapters.locator(':scope > button')).toHaveText(['Puerto', 'Isla']);
  await expect(chapters.first().locator('ul button')).toHaveText(['Marea', 'Faro']);
  await expect(chapters.last().locator('ul button')).toHaveText(['Desembarco']);
  await expect(chapters.first().locator('ul')).toHaveCSS('list-style-type', 'disc');
  await chapters.last().getByText('Desembarco').click();
  await expect(page.locator('dialog article h3').last()).toBeFocused();
  await button(page, '↑ Índice');
  await expect(chapters.first().locator('button').first()).toBeFocused();
});

test('el lector amplía la pantalla y recuerda la presentación sin editar el texto', async ({
  page,
}) => {
  await book(page);
  await page.click('[data-index]');
  await page.click('[data-read]');
  const reader = page.locator('dialog.nl-reader');
  const text = reader.locator('article');
  const settings = reader.locator('summary');
  await button(page, 'Pantalla completa');
  await expect.poll(() => page.evaluate(() => !!document.fullscreenElement)).toBe(true);
  await expect(reader).toHaveCSS('height', '800px');
  await settings.click();
  for (const [label, value] of [
    ['Fuente', 'Georgia'],
    ['Tamaño', '2rem'],
    ['Interlineado', '2.0'],
    ['Ancho de columna', '32rem'],
  ]) {
    const select = reader.getByLabel(label);
    await expect(select).toHaveCSS('appearance', 'none');
    await expect(select).toHaveCSS('padding-right', '32px');
    await expect(select).toHaveCSS('background-position', /11\.2px/);
    await select.selectOption(value);
  }
  await expect(text).toHaveCSS('font-family', 'Georgia');
  await expect(text).toHaveCSS('line-height', '64px');
  await expect(text).toHaveCSS('max-width', '512px');
  await button(page, 'Salir de pantalla completa');
  await expect.poll(() => page.evaluate(() => !!document.fullscreenElement)).toBe(false);
  await reader.getByRole('button', { name: 'Cerrar' }).click();
  await page.click('[data-read]');
  await expect(text).toHaveCSS('font-size', '32px');
  await expect(text).toContainText('La costa amanecio serena.');
  await settings.click();
  await button(page, 'Restablecer');
  await expect(text).toHaveCSS('font-size', '20px');
  await page.keyboard.press('Escape');
  await expect(reader).toBeVisible();
  await expect(reader.getByRole('progressbar')).toBeVisible();
  await button(page, 'Pantalla completa');
  await reader.getByRole('button', { name: 'Cerrar' }).click();
  await expect.poll(() => page.evaluate(() => !!document.fullscreenElement)).toBe(false);
});

test('el lector indica el avance y permite ampliar sin la API de pantalla completa', async ({
  page,
}) => {
  await book(page);
  // El manuscrito debe ocupar más de una pantalla incluso con la barra compacta.
  for (let i = 0; i < 5; i++) {
    await page.keyboard.press('Enter');
    await page.keyboard.type('Regresaron al puerto al amanecer.');
  }
  await page.click('[data-index]');
  await page.evaluate(() => {
    document.documentElement.requestFullscreen = undefined;
  });
  await page.setViewportSize({ width: 390, height: 440 });
  await page.click('[data-read]');
  const reader = page.locator('dialog.nl-reader');
  await button(page, 'Pantalla completa');
  await expect(reader).toHaveCSS('height', '440px');
  const progress = reader.getByRole('progressbar');
  await expect(progress).toHaveJSProperty('value', 0);
  await reader.locator('section').evaluate((el) => (el.scrollTop = el.scrollHeight));
  await expect(progress).toHaveJSProperty('value', 1);
  await page.keyboard.press('Escape');
  await expect(reader).toBeVisible();
  await expect(reader.getByText('Pantalla completa', { exact: true })).toBeVisible();
});

test('capítulo, escena y exportación identifican los campos antes de recargar', async ({
  page,
}) => {
  const missing = page.locator(':is(input,textarea,select):not([id],[name])');
  const profile = page.getByLabel('Perfil de publicación', { exact: true });
  await book(page);
  await expect(page.getByLabel('Título de escena', { exact: true })).toHaveValue('Marea');
  await expect(missing).toHaveCount(0);
  await page.click('[data-export-fragment]');
  for (const scope of ['fragment', 'chapter', 'book']) {
    await page.selectOption('[data-export-scope]', scope);
    await expect(profile).toHaveValue('');
    await expect(missing).toHaveCount(0);
  }
  await page.keyboard.press('Escape');
  await page.click('[data-back-sc]');
  await expect(page.getByLabel('Título del capítulo')).toHaveValue('Puerto');
  const goal = page.getByLabel('Objetivo del capítulo', { exact: true });
  await page.locator('label[for="chapter-goal"]').click();
  await expect(goal).toBeFocused();
  await goal.fill('Descubrir quién encendió el faro.');
  await goal.press('Tab');
  const states = page.locator('select[data-state]');
  await expect(states).toHaveCount(2);
  await states.first().selectOption('planned');
  await states.last().selectOption('writing');
  await page.getByText('Exportar capítulo completo', { exact: true }).click();
  await expect(profile).toHaveValue('');
  await expect(missing).toHaveCount(0);
  await page.click('[data-nav=export]');
  await expect(profile).toHaveValue('');
  await expect(missing).toHaveCount(0);
  await page.click('[data-nav=chapters]');
  await page.click('[data-open-ch]');
  await expect(states.first()).toHaveValue('planned');
  await expect(states.last()).toHaveValue('writing');
  await expect(goal).toHaveValue('Descubrir quién encendió el faro.');
});

test('Escaleta muestra Palabras completa al abrir y ordenar sin desplazar la tabla', async ({ page }) => {
  await page.setViewportSize({ width: 1470, height: 780 });
  await importBooks(page, [{
    id: 'marte', name: 'Ecos de Marte',
    characters: [{ id: 'clara', name: 'Clara', paternalSurname: 'Vidal' }],
    places: [{ id: 'islote', name: 'El islote de las mareas' }],
    chapters: [{
      id: 'puerto', title: 'El puerto',
      scenes: [{ id: 's1', title: 'La señal' }, { id: 's2', title: 'La llegada' }],
    }],
  }]);
  await page.click('[data-lib-open=marte]');
  await page.click('[data-nav=chapters]');
  await page.click('[data-mode=outline]');
  await page.evaluate(() => document.fonts.ready);
  const table = page.locator('.nl-table-wrap');
  const words = table.locator('[data-sort=words]');
  async function checkColumns() {
    // Medir antes de dar foco. Al tabular se corrige automáticamente el desplazamiento.
    const visible = await table.evaluate((wrap) => {
      const button = wrap.querySelector('[data-sort=words]');
      const actions = wrap.querySelector('th:last-child');
      const rect = button.getBoundingClientRect();
      return wrap.scrollLeft === 0 && wrap.scrollWidth <= wrap.clientWidth + 1 &&
        (!actions.getClientRects().length || rect.right <= actions.getBoundingClientRect().left);
    });
    expect(visible).toBe(true);
  }
  await checkColumns();
  await words.click();
  await expect(words).toContainText('Palabras ↑');
  for (const width of [1470, 1280, 1152, 1140, 1022, 960]) {
    await page.setViewportSize({ width, height: 664 });
    await checkColumns();
  }
});

test('Escaleta mantiene el foco fuera de la columna fija en ambos sentidos', async ({page}) => {
  await book(page);
  await page.click('[data-nav=chapters]');
  await page.click('[data-mode=outline]');
  await page.click('.nl-plan-bar summary');
  await page.check('.nl-columns [value=summary]');
  await page.check('.nl-columns [value=objective]');
  await page.click('.nl-plan-bar summary');
  for (const width of [1152, 1440]) {
    await page.setViewportSize({width, height:720});
    const table = page.locator('.nl-table-wrap');
    for (const key of ['Tab','Shift+Tab']) {
      const items = table.locator('button:visible,input:visible,select:visible');
      const count = await items.count();
      await (key === 'Tab' ? items.first() : items.last()).focus();
      for(let i=1; i<count; i++){
        await page.keyboard.press(key);
        const focused = table.locator(':focus');
        await expect(focused).toHaveCount(1);
        await expect.poll(() => focused.evaluate(el=>{
          const b = el.getBoundingClientRect();
          return el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));
        })).toBe(true);
      }
    }
  }
});
