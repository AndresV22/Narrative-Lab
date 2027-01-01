import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
test.beforeEach(async ({ page: p }) => {
  await p.goto('/');
  await p.click('[data-create-book]');
  await p.click('[data-save-meta]');
  await p.click('[data-add-ch]');
  await p.click('[data-add-sc]');
  await p.click('[data-ed-scene]');
  await p.keyboard.type('El bosque');
});
test('versiones, papelera, lectura y reemplazo', async ({ page: p }) => {
  await p.click('[data-versions]');
  await p.click('[data-checkpoint]');
  await p.keyboard.press('Escape');
  await p.keyboard.type(' verde');
  await expect(p.locator('[data-ed-scene]')).toHaveText('El bosque verde');
  await p.click('[data-versions]');
  await expect(p.locator('[data-history] ins')).toContainText('verde');
  await p.click('[data-revert]');
  await p.click('dialog[aria-label="Restaurar versión"] [data-confirm-restore]');
  await expect(p.locator('[data-ed-scene]')).toHaveText('El bosque');
  await p.click('[data-back-sc]');
  await p.click('[data-del-sc]');
  await p.click('[data-cf-ok]');
  await p.click('[data-back-ch]');
  await p.click('[data-trash]');
  await p.click('[data-restore]');
  await p.click('[data-replace]');
  await p.locator('dialog input').first().fill('bosque');
  await p.locator('dialog input').last().fill('puerto');
  await p.click('[data-preview]');
  await p.click('[data-apply]');
  await p.click('[data-read]');
  await expect(p.locator('dialog article')).toContainText('El puerto');
});
test('consulta y diccionario sin alterar el texto, descarga opcional', async ({ page: p }) => {
  await p.click('[data-consult]');
  for (const name of ['Lugares', 'Notas', 'Diccionario'])
    await p.click('[data-tab="' + name + '"]');
  await p.locator('dialog textarea').fill('bosque');
  await p.getByText('Guardar diccionario').click();
  await p.keyboard.type(' azul');
  await expect(p.locator('[data-ed-scene]')).toHaveText('El bosque azul');
  await expect(p.locator('[data-dictionary]')).toHaveText('bosque');
  await p.click('[data-action=app-settings]');
  const download = p.waitForEvent('download');
  await p.selectOption('[data-auto-backup]', '15');
  const raw = JSON.parse(await readFile(await (await download).path(), 'utf8'));
  expect(raw.books[0].chapters[0].scenes[0].content.replaceAll('&nbsp;', ' ')).toBe(
    '<p>El bosque azul</p>'
  );
});

test('consulta por @nombre compuesto y regreso al manuscrito paginado', async ({ page }) => {
  await page.click('[data-nav=characters]');
  await page.click('[data-add-char]');
  await page.click('[data-save-char]');
  await page.click('[data-nav=chapters]');
  await page.click('[data-open-ch]');
  await page.click('[data-open-sc]');
  await page.click('[data-page-mode-toggle]');
  await page.locator('[data-ed-scene] p').click();
  await page.keyboard.press('End');
  await page.keyboard.type(' @Nuevo personaje');
  await expect(page.locator('[data-consult]')).toHaveText('@Nuevo personaje');
  await page.click('[data-consult]');
  await expect(page.locator('dialog details[open] summary')).toHaveText('Nuevo personaje');
  await page.waitForTimeout(550);
  await page.click('[data-return]');
  await page.keyboard.type(' vuelve');
  await expect(page.locator('[data-ed-scene]')).toHaveText('El bosque @Nuevo personaje vuelve');
});

test('consulta vacía permite crear', async ({ page }) => {
  await page.click('[data-consult]');
  await expect(page.locator('[data-items]')).toContainText('Aún no hay personajes');
  await page.getByText('Crear personaje', { exact: true }).click();
  await expect(page.locator('[data-f=name]')).toBeVisible();
});
for (const paged of [false, true]) {
  test('justificar preserva saltos y citas · ' + paged, async ({ page }) => {
    if (paged) await page.click('[data-page-mode-toggle]');
    const host = page.locator('[data-ed-scene]');
    await host.locator('p').first().click();
    await page.keyboard.press('End');
    await page.selectOption('[data-block-style]', 'blockquote');
    await page.keyboard.press('Enter');
    await page.keyboard.type('La ventana.');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter');
    await page.keyboard.type('La noche.');
    await page.keyboard.press('Shift+Enter');
    await page.keyboard.type('El viento.');
    for (const line of [
      'Nadie se movió al escuchar el golpe de la ventana. El farero dejó la linterna junto al mapa y salió despacio.',
      'Sobre la mesa quedaron tres cartas sin abrir. La primera traía un sello de otro país y una fecha imposible.',
      'Al otro lado de la bahía se encendió una luz. Luego otra. El barco volvía por fin a casa.',
    ]) {
      await page.keyboard.press('Enter');
      await page.keyboard.type(line);
    }
    await page.waitForTimeout(650);
    const original = await host.innerHTML();
    await page.keyboard.press('ControlOrMeta+a');
    await page.hover('[data-cmd=justifyFull]');
    await expect(page.locator('.nl-alignment-preview')).toContainText('El bosque');
    expect(await host.innerHTML()).toBe(original);
    await page.click('[data-cmd=justifyFull]');
    await expect(host.locator('blockquote')).toHaveCSS('text-align', 'justify');
    await expect(host.locator('p').last()).toHaveCSS('text-align', 'justify');
    expect((await host.innerHTML()).replaceAll(' style="text-align: justify;"', '')).toBe(original);
    await page.click('[data-undo]');
    await expect.poll(() => host.innerHTML()).toBe(original);
  });
}

test('dos cambios, versión sin marcas y cancelación de restauración', async ({ page: p }) => {
  await p.click('[data-versions]');
  await p.click('[data-checkpoint]');
  await p.keyboard.press('Escape');
  await p.keyboard.press('ControlOrMeta+a');
  await p.keyboard.type('La playa');
  await p.click('[data-versions]');
  await expect(p.locator('[data-history] del')).toHaveText(['El', 'bosque']);
  await p.click('[data-next-change]');
  await expect(p.locator('[data-history] ins.nl-active-change')).toHaveText('playa');
  await p.check('[data-full-text]');
  await expect(p.locator('[data-history] ins')).toHaveCount(0);
  await p.click('[data-revert]');
  await p.click('dialog[aria-label="Restaurar versión"] [data-cancel]');
  await expect(p.locator('[data-ed-scene]')).toHaveText('La playa');
});

test('frase destacada muestra selección y origen, quitar conserva el manuscrito', async ({
  page: p,
}) => {
  await p.keyboard.press('ControlOrMeta+a');
  await p.click('[data-highlight-btn]');
  await expect(p.locator('body')).toContainText('«El bosque»');
  await expect(p.locator('body')).toContainText('Origen: Escena');
  await p.click('[data-cf-ok]');
  await p.click('[data-nav=highlights]');
  await p.click('[data-del-hl]');
  await expect(p.locator('body')).toContainText('El texto permanecerá en el manuscrito');
  await p.click('[data-cf-ok]');
  await p.click('[data-nav=chapters]');
  await p.click('[data-open-ch]');
  await p.click('[data-open-sc]');
  await expect(p.locator('[data-ed-scene]')).toHaveText('El bosque');
});

test('consulta con fichas separa filtro vacío y regreso al texto', async ({ page }) => {
  await page.click('[data-consult]');
  await page.getByText('Crear personaje', { exact: true }).click();
  await page.fill('[data-f=name]', 'Adela');
  await page.click('[data-nav=chapters]');
  await page.click('[data-open-ch]');
  await page.click('[data-open-sc]');
  await page.click('[data-consult]');
  await page.fill('[aria-label="Filtrar fichas"]', 'nadie');
  await expect(page.locator('[data-items]')).toContainText('Sin coincidencias');
  await page.click('[data-return]');
  await expect(page.locator('[data-ed-scene]')).toHaveText('El bosque');
});

test('historial conserva los nombres tras quitar una oración larga e insertar otra', async ({
  page,
}) => {
  const removed =
    'El agua se enfrió lentamente bajo la lámpara mientras la señal seguía sonando y los últimos pasajeros se acomodaban en el banco más alejado del ruido. ';
  async function write(first, second) {
    await page.keyboard.press('ControlOrMeta+a');
    await page.keyboard.type(first);
    await page.keyboard.press('Enter');
    await page.keyboard.type(second);
  }
  await write('Tomó el café reciclado. ' + removed + 'Ivo miró la luna.', 'Al amanecer salió.');
  await page.click('[data-versions]');
  await page.click('[data-checkpoint]');
  await page.keyboard.press('Escape');
  await write('Tomó el café tibio. Ivo miró la luna.', 'La puerta se cerró. Al amanecer salió.');
  await page.click('[data-versions]');
  const panel = page.locator('[data-history]');
  await expect(panel.locator('pre').first()).toContainText('reciclado');
  await expect(panel.locator('pre').last()).toContainText('tibio');
  const changes = (await panel.locator('del, ins').allTextContents()).join(' ');
  expect(changes).toContain('tibio');
  expect(changes).toContain('pasajeros');
  expect(changes).toContain('puerta');
  expect(changes).not.toMatch(/Ivo|Al /);
  await expect(panel.locator(':is(input,select):not([id],[name])')).toHaveCount(0);
});

test('respaldo v6 con historial, cambios de un solo lado, espacios y copia previa a restaurar', async ({
  page,
}) => {
  const content = '<p>El bosque verde</p><p>Volvió Ana</p>';
  const versions = [
    '<p>El bosque</p><p>Volvió Ana temprano</p>',
    '<p>El bosque verde Volvió Ana</p>',
    '<p>El <b>bosque</b> verde<br>Volvió Ana</p>',
    '',
  ].map((html, i) => ({ title: 'Versión ' + i, content: html, date: 1700000000000 - i }));
  const scene = { id: 's', title: 'El bosque', content, versions };
  const chapter = { id: 'c', title: 'Camino', scenes: [scene] };
  const data = { schemaVersion: 6, books: [{ id: 'b', name: 'La costa', chapters: [chapter] }] };
  await page.click('[data-back]');
  const chooser = page.waitForEvent('filechooser');
  await page.click('[data-act=import-ws]');
  await (
    await chooser
  ).setFiles({
    name: 'historial-v6.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(data)),
  });
  await page.click('[data-imp=replace]');
  await page.click('[data-cf-ok]');
  await page.click('[data-open-book=b]');
  await page.click('[data-nav=chapters]');
  await page.click('[data-open-ch=c]');
  await page.click('[data-open-sc=s]');
  await page.click('[data-versions]');
  const panel = page.locator('[data-history]');
  const select = panel.locator('select');
  await expect(panel.locator('del')).toHaveText(['temprano']);
  await expect(panel.locator('ins')).toHaveText(['verde']);
  await expect(panel.locator('[data-count]')).toHaveText('1 de 2');
  await expect(panel.locator('.nl-active-change')).toHaveText(['verde']);
  await page.click('[data-next-change]');
  await expect(panel.locator('.nl-active-change')).toHaveText(['temprano']);
  await page.click('[data-prev-change]');
  await expect(panel.locator('.nl-active-change')).toHaveText(['verde']);
  await select.selectOption('1');
  await expect(panel.locator('del span')).toHaveAttribute('data-spacing', '·');
  await expect(panel.locator('ins span')).toHaveAttribute('data-spacing', '↵');
  await expect(panel.locator('[data-legend] span')).toBeVisible();
  await expect(panel.locator('ins').getByRole('img')).toHaveAccessibleName('salto de línea');
  await expect(panel.locator('ins')).toBeVisible();
  await panel.locator('[data-full-text]').check();
  expect(await panel.locator('pre').last().textContent()).toBe('El bosque verde\nVolvió Ana');
  await panel.locator('[data-full-text]').uncheck();
  await select.selectOption('2');
  await expect(panel.locator('[data-count]')).toHaveText('Sin diferencias de texto');
  await expect(panel.locator('[data-difference]')).toHaveCount(0);
  await select.selectOption('3');
  await expect(panel.locator('del')).toHaveCount(0);
  await expect(panel.locator('ins')).toHaveCount(1);
  await select.selectOption('0');
  await page.click('[data-revert]');
  await page.click('dialog[aria-label="Restaurar versión"] [data-confirm-restore]');
  await expect(page.locator('[data-ed-scene]')).toContainText('temprano');
  await page.click('[data-back]');
  const download = page.waitForEvent('download');
  await page.click('[data-act=export-ws]');
  const saved = JSON.parse(await readFile(await (await download).path(), 'utf8'));
  const restored = saved.books[0].chapters[0].scenes[0];
  expect(restored.content).toBe(versions[0].content);
  expect(restored.versions[0]).toMatchObject({ title: scene.title, content });
  expect(restored.versions.slice(1)).toEqual(versions);
});
