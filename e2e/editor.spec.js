import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import JSZip from 'jszip';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.click('[data-act="new-book"]');
  await page.click('[data-save-meta]');
  await page.click('[data-add-ch]');
});

async function download(page, selector) {
  const pending = page.waitForEvent('download', { timeout: 10000 });
  await page.click(selector);
  return readFile(await (await pending).path());
}

test('Enter en cita mantiene el bloque y en una línea vacía sale', async ({ page }) => {
  await page.click('[data-ch-text]');
  const host = page.locator('[data-ed-chapter]');
  await host.click();
  await page.keyboard.type('Primera voz');
  await page.selectOption('[data-block-style]', 'blockquote');
  await page.keyboard.press('Enter');
  await page.keyboard.type('Segunda voz');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  await page.keyboard.type('Narrador');
  await expect(host.locator('blockquote')).toHaveCount(1);
  await expect(host.locator('blockquote')).toHaveText('Primera vozSegunda voz');
  await expect(host.locator('blockquote br')).toHaveCount(1);
  await expect(host.locator('p')).toHaveText('Narrador');
  await page.click('[data-back-chapter]');
  await page.click('main summary');
  const txt = await download(page, '[data-exp="txt"]');
  expect(txt.toString().split('\n').slice(1)).toEqual(['Primera voz', 'Segunda voz', 'Narrador']);
});

test('escenas primero y edición inmediata sin perder el último cambio', async ({ page }) => {
  await expect(page.locator('[contenteditable=true]')).toHaveCount(0);
  await page.click('[data-add-sc]');
  await page.click('[data-ed-scene]');
  await page.keyboard.type('Ultima frase');
  await page.click('[data-back-sc]');
  await page.click('[data-open-sc]');
  await expect(page.locator('[data-ed-scene]')).toHaveText('Ultima frase');
  await page.click('[data-back]');
  await page.click('[data-lib-open]');
  await page.click('[data-nav=chapters]');
  await expect(page.locator('[data-open-ch]')).toHaveCount(1);
});

const lines = Array.from(
  { length: 40 },
  (_, i) =>
    i +
    ' ' +
    [
      'Al llegar al puerto, la viajera vio las luces del faro. La marea cubria las rocas y los pescadores recogian sus redes antes del amanecer.',
      'El hombre que esperaba en el muelle llevaba una libreta de tapas verdes. Al verla, la guardo en el bolsillo y se puso de pie.',
      'Sobre la mesa encontro una carta escrita a mano, una llave y el mapa de la isla. Afuera el viento golpeaba los cristales.',
      'Durante mucho tiempo nadie hablo en el puerto de la noche en que se apago el faro. Los barcos se habian perdido de vista.',
    ][i % 4]
);

for (const mode of ['chapter', 'scene']) {
  test('escritura larga y exportación de ' + mode, async ({ page }) => {
    await page.click(mode === 'scene' ? '[data-add-sc]' : '[data-ch-text]');
    await page.click('[data-page-mode-toggle]');
    await page.selectOption('[data-page-size]', 'a5');
    const host = page.locator('[contenteditable=true]');
    await host.locator('p').first().click();
    const toolbar = page.locator('[data-nl-toolbar]');
    const top = (await toolbar.boundingBox()).y;
    for (const [i, line] of lines.entries()) {
      if (i) {
        await page.keyboard.press('Enter');
        // Se supera el retardo de 450 ms para que se repagine con el párrafo vacío.
        if (i % 5 === 0) await page.waitForTimeout(550);
      }
      await page.keyboard.type(line);
    }
    await page.waitForTimeout(600);
    expect(await host.locator('.nl-page').count()).toBeGreaterThan(2);
    expect((await toolbar.boundingBox()).y).toBe(top);
    expect(
      await page.locator('[data-nl-editor-desk]').evaluate((el) => el.scrollTop)
    ).toBeGreaterThan(0);
    await expect(host.locator('p').last()).toBeInViewport();
    await page.click(mode === 'scene' ? '[data-back-sc]' : '[data-back-chapter]');
    await page.click('main summary');
    const txt = (await download(page, '[data-exp="txt"]')).toString();
    expect(txt.split('\n').slice(1)).toEqual(lines);
    await page.click('[data-nav="export"]');
    const md = (await download(page, '[data-exp="md"]')).toString();
    expect(md.split('\n\n').slice(2)).toEqual(lines);
    const doc = await JSZip.loadAsync(await download(page, '[data-exp="docx"]'));
    const xml = await doc.file('word/document.xml').async('string');
    expect(xml.match(/<w:p>/g)?.length).toBe(lines.length + 2);
    const epub = await JSZip.loadAsync(await download(page, '[data-exp="epub"]'));
    const xhtml = await epub.file('OEBPS/chapter.xhtml').async('string');
    expect(xhtml.match(/<p>/g)?.length).toBe(lines.length);
    // Conserva la vista de impresión mientras Chrome genera el PDF sin diálogo.
    await page.evaluate(() => {
      window.print = () => {
        const root = document.querySelector('#nl-print-root');
        root.replaceWith(root.cloneNode(true));
      };
    });
    await page.click('[data-exp="pdf"]');
    expect(await page.locator('#nl-print-root article p').allTextContents()).toEqual(lines);
    const pdf = await page.pdf({ preferCSSPageSize: true });
    expect(pdf.toString('ascii', 0, 5)).toBe('%PDF-');
    expect(pdf.toString('latin1').match(/\/Type \/Page\b/g).length).toBeGreaterThan(1);
  });
}

test('Enter en una continuación de página crea un párrafo persistente', async ({ page }) => {
  await page.click('[data-ch-text]');
  await page.click('[data-page-mode-toggle]');
  await page.selectOption('[data-page-size]', 'a5');
  const host = page.locator('[data-ed-chapter]');
  await host.locator('p').click();
  const long = lines.slice(0, 16).join(' ');
  await page.keyboard.type(long);
  await expect(host.locator('[data-nl-page-cont]').first()).toBeAttached();
  await page.waitForTimeout(600);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(600);
  await page.keyboard.type('Nuevo parrafo');
  await page.keyboard.press('Shift+Enter');
  await page.keyboard.type('Otra linea');
  await page.waitForTimeout(600);
  await expect(host.locator('p').last()).toHaveText('Nuevo parrafoOtra linea');
  await expect(host.locator('p').last()).toBeInViewport();
  await page.click('[data-back-chapter]');
  await page.click('main summary');
  const txt = await download(page, '[data-exp="txt"]');
  expect(txt.toString().split('\n').slice(1)).toEqual([long, 'Nuevo parrafo', 'Otra linea']);
});

test('respaldo v7, opciones de capítulo y libro y reexportación sin alterar el original', async ({
  page,
}) => {
  const chapter = {
    id: 'c1',
    title: 'El viaje',
    order: 0,
    chapterGoal: 'Llegar al puerto',
    content: '<p>Salida</p>',
    scenes: [
      { id: 's2', order: 1, title: 'El muelle', content: '<p>Segunda</p>' },
      { id: 's1', order: 0, title: 'El faro', content: '<p>Primera<br>luz</p>' },
    ],
  };
  const backup = {
    schemaVersion: 7,
    exportFormatVersion: 1,
    books: [
      {
        id: 'b1',
        name: 'La costa',
        chapters: [
          chapter,
          {
            id: 'c2',
            order: 1,
            title: 'Regreso',
            content: '<p>Fin</p>',
            chapterGoal: '',
            scenes: [],
          },
        ],
      },
    ],
  };
  await page.click('[data-back]');
  const chooser = page.waitForEvent('filechooser');
  await page.click('[data-act="import-ws"]');
  await (
    await chooser
  ).setFiles({
    name: 'anterior.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(backup)),
  });
  await page.click('[data-imp="replace"]');
  await page.click('[data-cf-ok]');
  await page.click('[data-open-book="b1"]');
  await page.click('[data-nav=chapters]');
  await page.click('[data-open-ch="c1"]');
  await page.click('main summary');
  const text = async () => (await download(page, '[data-exp="txt"]')).toString();
  expect(await text()).toBe('El viaje\nSalida\nPrimera\nluz\nSegunda');
  await page.check('[data-scene-titles]');
  expect(await text()).toBe('El viaje\nSalida\nEl faro\nPrimera\nluz\nEl muelle\nSegunda');
  await page.check('[data-chapter-goals]');
  expect(await text()).toContain('Objetivo del capítulo: Llegar al puerto');
  await page.click('[data-nav="export"]');
  expect(await text()).toBe('La costa\nEl viaje\nSalida\nPrimera\nluz\nSegunda\nRegreso\nFin');
  await page.check('[data-chapter-goals]');
  expect(await text()).toContain('Objetivo del capítulo: Llegar al puerto');
  await page.click('[data-back]');
  const saved = JSON.parse((await download(page, '[data-act="export-ws"]')).toString());
  expect(saved.schemaVersion).toBe(7);
  expect(saved.books[0].chapters).toEqual(backup.books[0].chapters);
});

test('modo continuo: scroll y Enter en mitad de un párrafo', async ({ page }) => {
  await page.click('[data-add-sc]');
  const host = page.locator('[data-ed-scene]');
  await host.click();
  const toolbar = page.locator('[data-nl-toolbar]');
  const top = (await toolbar.boundingBox()).y;
  for (const line of lines.slice(0, 18)) {
    await page.keyboard.type(line);
    await page.keyboard.press('Enter');
  }
  await page.keyboard.type('MareaAlta');
  for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(600);
  await page.keyboard.type('Muy ');
  await expect(host.locator('p').last()).toHaveText('Muy Alta');
  await expect(host.locator('p').nth(18)).toHaveText('Marea');
  await page.locator('[data-nl-editor-desk]').hover();
  await page.mouse.wheel(0, -500);
  expect((await toolbar.boundingBox()).y).toBe(top);
  await expect(toolbar).toBeInViewport();
});

test('Exportar desde la barra respeta el alcance y las opciones', async ({ page }) => {
  await page.click('[data-ch-goal]');
  await page.keyboard.type('Objetivo secreto');
  await page.click('[data-ch-text]');
  await page.click('[data-ed-chapter]');
  await page.keyboard.type('Inicio');
  await page.click('[data-back-chapter]');
  await page.click('[data-add-sc]');
  await page.click('[data-ed-scene]');
  await page.keyboard.type('En el mar');
  const open = () => page.click('[data-export-fragment]');
  const text = async () => (await download(page, 'dialog [data-exp="txt"]')).toString();
  await open();
  await expect(page.locator('dialog [data-scene-titles]')).not.toBeChecked();
  await expect(page.locator('dialog [data-chapter-goals]')).not.toBeChecked();
  expect(await text()).toBe('Capítulo sin título\nEn el mar');
  await open();
  await page.check('dialog [data-scene-titles]');
  await page.check('dialog [data-chapter-goals]');
  expect(await text()).toBe(
    'Capítulo sin título\nObjetivo del capítulo: Objetivo secreto\nNueva escena\nEn el mar'
  );
  await open();
  await page.selectOption('[data-export-scope]', 'chapter');
  expect(await text()).toBe('Capítulo sin título\nInicio\nEn el mar');
  await open();
  await page.selectOption('[data-export-scope]', 'book');
  expect(await text()).toBe('Nuevo libro\nCapítulo sin título\nInicio\nEn el mar');
});

test.describe('carga controlada de fuentes', () => {
  // La precarga de la aplicación sin conexión eludiría la espera simulada por page.route.
  test.use({ serviceWorkers: 'block' });

  test('A5 al 80% recupera el espacio de la cita al cargar la cursiva', async ({ page }) => {
    let release;
    const pending = new Promise((resolve) => {
      release = resolve;
    });
    await page.route('**/*crimson-pro*400-italic*.woff2*', async (route) => {
      await pending;
      await route.continue();
    });
    await page.evaluate(() => localStorage.setItem('nl_editor_zoom_pct', '80'));
    await page.click('[data-ch-text]');
    await page.click('[data-page-mode-toggle]');
    await page.selectOption('[data-page-size]', 'a5');
    await expect(page.locator('[data-nl-zoom-label]')).toHaveText('80%');
    await expect(page.locator('[data-editor-margin-y]')).toHaveValue('1.32');
    const host = page.locator('[data-ed-chapter]');
    await host.locator('p').click();
    const voices = Array.from(
      { length: 12 },
      (_, i) => i + ' Esperamos nuevas informaciones sobre el objeto encontrado.'
    );
    voices.push('— BBC News, transmisión internacional traducida al español.');
    try {
      for (const [i, line] of voices.entries()) {
        if (i) await page.keyboard.press('Enter');
        await page.keyboard.type(line);
        if (!i) await page.selectOption('[data-block-style]', 'blockquote');
      }
      await page.waitForTimeout(550);
      await expect(host.locator('blockquote').nth(1)).toHaveCount(1);
    } finally {
      release();
    }
    await page.evaluate(() => document.fonts.ready.then(() => true));
    await expect(host.locator('blockquote')).toHaveCount(1);
    await expect(host.locator('blockquote')).toHaveText(voices.join(''));
    await expect(host.locator('blockquote br')).toHaveCount(voices.length - 1);
    await page.keyboard.type(' Fin.');
    await expect(host.locator('blockquote')).toHaveText(voices.join('') + ' Fin.');
  });
});
