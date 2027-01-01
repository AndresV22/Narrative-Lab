import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import JSZip from 'jszip';
async function open(p, long = false) {
  await p.goto('/');
  await p.click('[data-create-book]');
  await p.click('[data-save-meta]');
  await p.click('[data-add-ch]');
  await p.fill('[data-ch-title]', 'El faro');
  await p.click('[data-add-sc]');
  await p.fill('[data-sc-title]', 'La señal');
  if (long) await p.click('[data-page-mode-toggle]');
  await p.locator('[data-ed-scene] p').first().click();
  for (let i = 0; i < (long ? 35 : 1); i++) {
    await p.keyboard.type(
      'El barco se aleja de la costa. Una luz anuncia la llegada de los viajeros.'
    );
    await p.keyboard.press('Enter');
  }
  await p.keyboard.type('Fin del viaje');
  await p.click('[data-nav=publication]');
  await expect(p.locator('[data-publish]')).toBeEnabled();
}
async function download(p, selector = '[data-publish]') {
  const wait = p.waitForEvent('download', { timeout: 8000 });
  await p.click(selector);
  return readFile(await (await wait).path());
}
test('KDP, navegación, márgenes y portada en un manuscrito extenso', async ({ page: p }) => {
  await open(p, true);
  await p.selectOption('[data-field=template]', 'kdp');
  await p.click('[data-group=paper] summary');
  await p.check('[data-field=bleed]');
  await expect(p.locator('.pub-status')).toContainText('155.575');
  await p.fill('[data-field=outer]', '3');
  await expect(p.locator('.pub-report')).toContainText('9.6');
  await expect(p.locator('[data-publish]')).toBeDisabled();
  await p.fill('[data-field=outer]', '15');
  await expect(p.locator('[data-publish]')).toBeEnabled();
  await p.click('[data-next]');
  await p.click('.toc-row a');
  await expect(p.locator('.pub-flow h2')).toContainText('El faro');
  await p.click('[data-full]');
  await p.click('[data-zoom="1"]');
  await p.click('[data-full]');
  await p.click('[data-group=cover] summary');
  await p.selectOption('[data-field=cover]', 'design');
  await expect(p.locator('.pub-stage canvas')).toBeVisible();
  expect((await download(p, '[data-jpg]')).length).toBeGreaterThan(5000);
});
test('perfil, selección y archivos de edición', async ({ page: p }) => {
  await open(p);
  await p.click('[data-copy]');
  const dialog = p.getByRole('dialog', { name: 'Duplicar perfil' });
  await dialog.getByLabel('Nombre del perfil').fill('Revisión');
  await dialog.getByRole('button', { name: 'Crear copia' }).click();
  await expect(p.locator('[data-profile] option:checked')).toHaveText('Revisión');
  await p.click('[data-group=content] summary');
  await p.click('.pub-settings [data-all="0"]');
  await expect(p.locator('[data-publish]')).toBeDisabled();
  await p.click('.pub-settings [data-all="1"]');
  await p.check('[data-field=sceneTitles]');
  await p.click('[data-group=extra] summary');
  await p.fill('[data-field=dedication]', 'Para Ana');
  for (const format of ['txt', 'md', 'docx', 'epub']) {
    await p.selectOption('[data-field=format]', format);
    const bytes = await download(p);
    const text = ['txt', 'md'].includes(format)
      ? bytes.toString()
      : await (await JSZip.loadAsync(bytes))
          .file(format === 'docx' ? 'word/document.xml' : 'OEBPS/chapter.xhtml')
          .async('string');
    expect(text).toContain('Para Ana');
    expect(text).toContain('La señal');
    expect(text).toContain('Fin del viaje');
  }
  await p.click('[data-nav=export]');
  await expect(p.locator('[aria-label="Perfil de publicación"] option')).toHaveCount(3);
});

test('impresión usa hojas medidas y el texto mantiene su cuerpo al cambiar de tema', async ({
  page: p,
}) => {
  await open(p);
  await p.selectOption('[data-field=template]', 'kdp');
  await p.click('[data-group=extra] summary');
  await p.click('[data-field=thanks]');
  await p.keyboard.type('Gracias a Clara por leer el borrador.');
  await p.keyboard.press('Enter');
  await p.keyboard.type('Y a Mateo por sus comentarios.');
  await expect(p.locator('[data-publish]')).toBeEnabled();
  await p.click('[data-next]');
  await p.getByRole('link', { name: /Agradecimientos/ }).click();
  await expect(p.locator('[data-page]')).toHaveValue('4');
  await p.evaluate(() => {
    const append = document.body.append.bind(document.body);
    document.body.append = (...nodes) => {
      append(...nodes);
      for (const node of nodes)
        if (node.tagName === 'IFRAME')
          node.contentWindow.print = () => {
            node.dataset.printed = 'yes';
          };
    };
  });
  await p.click('[data-publish]');
  const frame = p.frameLocator('iframe[data-printed]');
  await expect(frame.locator('.pub-sheet')).toHaveCount(4);
  await expect(frame.locator('.pub-sheet').nth(2)).toContainText('Fin del viaje');
  await expect(frame.locator('.pub-sheet').last().locator('h2')).toHaveText('Agradecimientos');
  await expect(frame.locator('.pub-sheet').last().locator('p')).toHaveText([
    'Gracias a Clara por leer el borrador.', 'Y a Mateo por sus comentarios.',
  ]);
  await expect(frame.locator('.pub-sheet').first()).toHaveCSS('width', /57[56]/);
  const print = await p.context().newPage();
  await print.setContent(await frame.locator('html').evaluate((el) => el.outerHTML));
  const pdf = (await print.pdf({ preferCSSPageSize: true })).toString('latin1');
  expect(pdf.match(/\/Type\s*\/Page\b/g)).toHaveLength(4);
  expect(pdf).toMatch(/\/MediaBox\s*\[0 0 432 648\]/);
  await print.close();
  await p.click('[data-sidebar-collapse]');
  await p.setViewportSize({ width: 560, height: 800 });
  for (const theme of ['lino', 'brasas', 'salvia', 'grafito']) {
    await p.getByRole('button', { name: 'Cambiar tema' }).click();
    await p.click('#theme-picker [data-theme-id=' + theme + ']');
    await expect(p.locator('.pub-sheet p').first()).toHaveCSS('font-size', '16px');
    expect(
      await p.locator('main').evaluate((el) => el.scrollWidth - el.clientWidth)
    ).toBeLessThanOrEqual(1);
  }
});
test('una copia guardada se reutiliza al exportar desde el editor', async ({ page: p }) => {
  await open(p);
  await p.click('[data-group=content] summary');
  await p.check('[data-field=sceneTitles]');
  await p.keyboard.press('ControlOrMeta+s');
  await expect(p.locator('[data-save-status]')).toHaveAttribute('data-state', 'saved');
  await p.reload();
  await p.click('[data-lib-open]');
  await p.click('[data-nav=chapters]');
  await p.click('[data-open-ch]');
  await p.click('[data-open-sc]');
  await p.click('[data-export-fragment]');
  await p.selectOption('[data-export-scope]', 'book');
  await p.selectOption('dialog [aria-label="Perfil de publicación"]', '0');
  expect((await download(p, 'dialog [data-exp=txt]')).toString()).toContain('La señal');
});

test('PDF directo con páginas KDP, índice navegable y fuentes incrustadas', async ({ page: p }) => {
  const { PDFDocument, PDFName } = await import('pdf-lib');
  await open(p, true);
  await p.selectOption('[data-field=template]', 'kdp');
  await p.selectOption('[data-field=format]', 'direct');
  await expect(p.locator('[data-publish]')).toBeEnabled();
  const count = Number(await p.locator('[data-page]').getAttribute('max'));
  const bytes = await download(p);
  const pdf = await PDFDocument.load(bytes);
  expect(pdf.getPageCount()).toBe(count);
  expect(pdf.getPage(0).getWidth()).toBeCloseTo(432, 5);
  expect(pdf.getPage(0).getHeight()).toBeCloseTo(648, 5);
  expect(pdf.getPage(1).node.Annots().size()).toBeGreaterThan(0);
  const resources = pdf.getPage(2).node.Resources();
  expect(resources.lookup(PDFName.of('Font')).keys().length).toBeGreaterThan(0);
  expect(
    pdf.context.enumerateIndirectObjects().some(([, obj]) => obj.has?.(PDFName.of('FontFile2')))
  ).toBe(true);
});

test('Word aplica estilos nativos, capítulos en impar, enlaces y folios', async ({ page: p }) => {
  await open(p);
  await p.selectOption('[data-field=format]', 'docx');
  const zip = await JSZip.loadAsync(await download(p));
  const xml = await zip.file('word/document.xml').async('string');
  expect(xml).toContain('w:val="Heading1"');
  expect(xml).toContain('w:val="oddPage"');
  expect(xml).toContain('w:anchor="pub_');
  expect(xml).toContain('w:bookmarkStart');
  expect(await zip.file('word/settings.xml').async('string')).toContain('w:mirrorMargins');
  expect(xml).toContain('w:val="Cuerpo"');
  expect(await zip.file('word/styles.xml').async('string')).toContain('Cita del libro');
  expect(await zip.file('word/footer1.xml').async('string')).toContain('PAGE');
});

test('EPUB 3 incluye portada, metadatos escapados, fecha, manifiesto y navegación', async ({
  page: p,
}) => {
  await open(p);
  await p.selectOption('[data-field=template]', 'ebook');
  await p.click('[data-group=metadata] summary');
  await p.fill('[data-field=author]', 'Clara & Sol');
  await p.fill('[data-field=isbn]', '9780000000002');
  await p.click('[data-group=cover] summary');
  await p.selectOption('[data-field=cover]', 'design');
  const bytes = await download(p);
  expect(bytes.subarray(30, 58).toString()).toBe('mimetypeapplication/epub+zip');
  const zip = await JSZip.loadAsync(bytes);
  const xml = (path) => zip.file('OEBPS/' + path).async('string');
  const opf = await xml('content.opf');
  expect(opf).toContain('Clara &amp; Sol');
  expect(opf).toContain('9780000000002');
  expect(opf).toContain('dcterms:modified');
  expect(opf).toContain('properties="cover-image"');
  expect((await zip.file('OEBPS/cover.jpg').async('nodebuffer')).length).toBeGreaterThan(5000);
  const nav = await xml('nav.xhtml');
  const chapter = await xml('chapter.xhtml');
  expect(chapter).toContain('id="' + nav.match(/chapter.xhtml#([^"]+)/)[1] + '"');
  for (const data of [nav, chapter, opf, await xml('cover.xhtml')]) {
    expect(
      await p.evaluate(
        (text) =>
          new DOMParser().parseFromString(text, 'application/xml').querySelector('parsererror')
            ?.textContent || '',
        data
      )
    ).toBe('');
  }
});

test('historial de libro y PDF directo de escena guardados tras recargar', async ({ page: p }) => {
  await open(p);
  const history = p.getByRole('dialog', { name: 'Historial de exportaciones' });
  await p.click('[data-export-history]');
  await expect(history).toContainText('Aún no hay exportaciones');
  await history.getByRole('button', { name: 'Cerrar' }).click();
  await p.selectOption('[data-field=format]', 'txt');
  await download(p);
  await p.click('[data-nav=chapters]');
  await p.click('[data-open-ch]');
  await p.click('[data-open-sc]');
  await p.click('[data-export-fragment]');
  const pdf = await download(p, 'dialog [data-exp=direct]');
  expect(pdf.toString('ascii', 0, 4)).toBe('%PDF');
  await p.keyboard.press('ControlOrMeta+s');
  await expect(p.locator('[data-save-status]')).toHaveAttribute('data-state', 'saved');
  await p.reload();
  await p.click('[data-lib-open]');
  await p.click('[data-nav=publication]');
  await p.click('[data-export-history]');
  await expect(history.locator('li')).toHaveCount(2);
  await expect(history.locator('li').first()).toContainText('Escena · La señal');
  await expect(history.locator('li').first()).toContainText('Sin perfil · 18 palabras');
  await expect(history.locator('li').last()).toContainText('Texto · Libro completo');
  await expect(history.locator('li').last()).toContainText('Mi edición · 18 palabras');
});

test('duplicar y renombrar perfil valida el nombre y permite cancelar sin modificar el original', async ({page}) => {
  await open(page);
  const names = page.locator('[data-profile] option');
  const original = await names.first().innerText();
  await page.click('[data-copy]');
  const input = page.getByLabel('Nombre del perfil');
  await input.fill(original);
  await input.press('Enter');
  await expect(page.locator('[data-profile-form] [role=alert]')).toContainText('diferente');
  await page.keyboard.press('Escape');
  await expect(names).toHaveCount(1);
  await page.click('[data-copy]');
  await input.fill('Lectores');
  await input.press('Enter');
  await expect(names).toHaveText([original, 'Lectores']);
  await page.click('[data-rename]');
  await input.fill('Lectores de prueba');
  await input.press('Enter');
  await expect(names).toHaveText([original,'Lectores de prueba']);
});
