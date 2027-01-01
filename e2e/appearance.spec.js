import { test, expect } from '@playwright/test';
import { importBooks } from './import-books.js';

test('los cinco fondos cargan como imágenes desde la raíz de la aplicación', async ({ page }) => {
  await page.goto('./');
  for (const name of ['library', 'desk', 'forest', 'patio', 'hearth']) {
    if (name !== 'library') {
      await page.click('[data-background]');
      await page.locator('.nl-ambience select[name=library]').selectOption(name);
      await page.locator('.nl-ambience [value=save]').click();
    }
    const url = new URL(`backgrounds/${name}.jpg`, page.url()).href;
    const main = page.locator('.nl-center');
    await expect(page.locator('html')).toHaveCSS('--scene-library', `url("${url}")`);
    await main.evaluate(async (element) => {
      const image = new Image();
      image.src = getComputedStyle(element, '::before').backgroundImage.slice(5, -2);
      await image.decode();
    });
  }
});

test('fondos independientes, previsualización, imagen propia y cancelación', async ({ page }) => {
  await page.goto('/');
  await page.click('[data-background]');
  const dialog = page.locator('dialog.nl-ambience');
  await dialog.locator('select[name=editor]').selectOption('desk');
  await dialog.locator('select[name=library]').selectOption('forest');
  await dialog.locator('input[type=file]').setInputFiles('public/backgrounds/library.jpg');
  await expect(dialog.locator('select[name=library]')).toHaveValue('custom');
  await dialog.locator('[value=save]').click();
  await page.reload();
  await page.click('[data-background]');
  await expect(dialog.locator('select[name=editor]')).toHaveValue('desk');
  await expect(dialog.locator('select[name=library]')).toHaveValue('custom');
  await dialog.locator('[data-reset]').click();
  await page.keyboard.press('Escape');
  await page.click('[data-background]');
  await expect(dialog.locator('select[name=library]')).toHaveValue('custom');
});

test('el fondo automático sigue la paleta y respeta una elección fija', async ({ page }) => {
  await page.goto('/');
  const html = page.locator('html');
  for (const [theme, file] of Object.entries({
    lino: 'patio',
    brasas: 'hearth',
    salvia: 'forest',
    grafito: 'library',
  })) {
    await page.click('[popovertarget=theme-picker]');
    await page.click('#theme-picker [data-theme-id=' + theme + ']');
    await expect(html).toHaveCSS(
      '--scene-library',
      'url("' + new URL('backgrounds/' + file + '.jpg', page.url()).href + '")'
    );
    await expect(html).toHaveCSS('--scene-editor', 'none');
  }
  await page.click('[data-background]');
  await page.selectOption('dialog [name=library]', 'desk');
  await page.selectOption('dialog [name=editor]', 'theme');
  await page.click('dialog [value=save]');
  await page.click('[popovertarget=theme-picker]');
  await page.click('#theme-picker [data-theme-id=lino]');
  await page.reload();
  await expect(html).toHaveCSS('--scene-library', /desk\.jpg/);
  await expect(html).toHaveCSS('--scene-editor', /patio\.jpg/);
});

test('Primeros pasos resalta Abrir sin que el bosque se superponga a la barra', async ({
  page,
}) => {
  await page.goto('/');
  await page.click('[popovertarget=theme-picker]');
  await page.click('[data-theme-id=salvia]');
  await page.click('[data-create-book]');
  await page.click('[data-save-meta]');
  await page.click('[data-nav=bookHome]');
  await page.click('main [data-tour]');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('.nl-tour h2')).toHaveText('Alterna entre documentos');
  const clip = await page.locator('[data-open-document]').boundingBox();
  const spot = await page.locator('[data-spot]').boundingBox();
  expect(Math.abs(spot.x + spot.width / 2 - clip.x - clip.width / 2)).toBeLessThan(1);
  expect(Math.abs(spot.y + spot.height / 2 - clip.y - clip.height / 2)).toBeLessThan(1);
  const button = await page.screenshot({ clip });
  const style = await page.addStyleTag({ content: 'html { --scene-library: none !important }' });
  expect(button.equals(await page.screenshot({ clip }))).toBe(true);
  await style.evaluate((el) => el.remove());
});

async function openLongScene(page, paged) {
  await page.setViewportSize({ width: 1470, height: 780 });
  const paragraph =
    '<p>El viento del sur trajo una señal. Clara anotó en su cuaderno la hora y volvió a la cubierta.</p>';
  await importBooks(page, [
    {
      id: 'b',
      name: 'Ecos de Marte',
      chapters: [
        {
          id: 'c',
          title: 'El puerto',
          scenes: [{ id: 's', title: 'La señal', content: paragraph.repeat(60) }],
        },
      ],
    },
  ]);
  await page.click('[data-background]');
  await page.selectOption('dialog [name=editor]', 'desk');
  await page.click('dialog [value=save]');
  await page.click('[data-lib-open=b]');
  await page.click('[data-nav=chapters]');
  await page.click('[data-open-ch]');
  await page.click('[data-open-sc]');
  if (paged) {
    await page.click('[data-page-mode-toggle]');
    await page.selectOption('[data-page-size]', 'a5');
  }
}

async function adjustPage(page) {
  for (const axis of ['x', 'y']) {
    const input = page.locator('[data-editor-margin-' + axis + ']');
    await input.fill('2');
    await input.press('Tab');
  }
  await page.click('[data-zoom-in]');
  await expect(page.locator('[data-nl-zoom-label]')).toHaveText('110%');
  await expect
    .poll(() =>
      page
        .locator('[data-ed-scene] .nl-page')
        .evaluateAll(
          (pages) => pages.length > 1 && pages.every((el) => el.scrollHeight <= el.clientHeight)
        )
    )
    .toBe(true);
}

test('cambiar los márgenes con Tab redistribuye las hojas y conserva la selección', async ({
  page,
}) => {
  await openLongScene(page, true);
  const host = page.locator('[data-ed-scene]');
  const text = await host.textContent();
  await host.focus();
  await page.keyboard.press('ControlOrMeta+Home');
  for (let i = 0; i < 2; i++) await page.keyboard.press('Shift+ArrowRight');
  const selection = await page.evaluate(() => window.getSelection().toString());
  expect(selection).toHaveLength(2);
  await adjustPage(page);
  await expect(page.locator('[data-zoom-out]')).toBeFocused();
  await page.click('[data-cmd=bold]');
  await expect(host.locator('b,strong,span[style*="font-weight"]')).toHaveText(selection);
  expect(await host.textContent()).toBe(text);
});

for (const paged of [false, true]) {
  test(
    'Escritorio permanece al final del texto en ' + (paged ? 'A5' : 'continuo'),
    async ({ page }) => {
      await openLongScene(page, paged);
      if (paged) await adjustPage(page);

      const desk = page.locator('[data-nl-editor-desk]');
      await expect
        .poll(() => desk.evaluate((el) => el.scrollHeight / el.clientHeight))
        .toBeGreaterThan(2);
      const { x, y, height } = await desk.boundingBox();
      // Compara una franja lateral de la foto, fuera del papel y de las barras.
      const clip = { x: x + 15, y: y + height - 76, width: 30, height: 40 };
      const photo = () => page.screenshot({ clip, animations: 'disabled' });
      const start = await photo();
      await desk.evaluate((el) => {
        el.scrollTop = el.scrollHeight;
      });
      await expect
        .poll(() =>
          desk.evaluate(
            (el) => el.scrollTop > 0 && el.scrollHeight - el.clientHeight - el.scrollTop < 1
          )
        )
        .toBe(true);
      await expect.poll(async () => start.equals(await photo())).toBe(true);
      // Quitar la imagen solo después de las dos capturas para evitar una recarga intermedia.
      await page.addStyleTag({ content: 'html { --scene-editor: none !important }' });
      expect(start.equals(await photo())).toBe(false);
    }
  );
}
