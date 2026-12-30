import { test, expect } from '@playwright/test';

const host = '[contenteditable=true]';
const mod = 'ControlOrMeta';
async function selectAll(page) {
  await page.locator(host).focus();
  await page.keyboard.press(mod + '+a');
}
async function start(page, paged, scene = true) {
  await page.goto('/');
  await page.click('[data-create-book]');
  await page.click('[data-save-meta]');
  await page.click('[data-add-ch]');
  await page.click(scene ? '[data-add-sc]' : '[data-ch-text]');
  if (paged) await page.click('[data-page-mode-toggle]');
  await page
    .locator(host + ' p')
    .first()
    .click();
}
async function size(page, n) {
  const field = page.locator('[data-font-size-px]');
  await field.click();
  await field.fill(String(n));
  await field.press('Enter');
}
async function sizes(page) {
  return page.locator(host).evaluate((root) => {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const result = [];
    while (walker.nextNode())
      if (walker.currentNode.textContent.trim())
        result.push(getComputedStyle(walker.currentNode.parentElement).fontSize);
    return [...new Set(result)];
  });
}
const cmd = (page, name) => page.click('[data-cmd="' + name + '"]');
test.describe.configure({ mode: 'default' });
for (const paged of [false, true]) {
  const view = paged ? 'hoja' : 'continua';
  test(view + ' · estilo de cita entre escenas con teclado', async ({ page }) => {
    await start(page, paged);
    await page.keyboard.type('Cada ola trae una historia.');
    await page.selectOption('[data-block-style]', 'blockquote');
    await selectAll(page);
    await page.selectOption('[data-font-family]', { label: 'Georgia' });
    for (const name of ['bold', 'underline']) await cmd(page, name);
    await page.selectOption('[data-line-height]', 'relaxed');
    await cmd(page, 'indent');
    await size(page, 28);
    expect(await sizes(page)).toEqual(['28px']);
    await page.waitForTimeout(600);
    await page.click('[data-font-size-step="1"]');
    expect(await sizes(page)).toEqual(['29px']);
    await page.click('[data-font-size-step="-1"]');
    await selectAll(page);
    await page.keyboard.press(mod + '+c');
    await page.click('[data-back-sc]');
    await page.click('[data-add-sc]');
    await page.locator(host + ' p').click();
    await page.keyboard.press(mod + '+v');
    const quote = page.locator(host + ' blockquote');
    await expect(quote).toHaveText('Cada ola trae una historia.');
    await expect(quote).toHaveCSS('margin-left', '32px');
    await expect(quote).toHaveClass(/nl-lh-relaxed/);
    expect(await sizes(page)).toEqual(['28px']);
    const styles = await quote.evaluate((el) => {
      const text = document.createTreeWalker(el, NodeFilter.SHOW_TEXT).nextNode();
      const css = getComputedStyle(text.parentElement);
      return [css.fontFamily, css.fontWeight, css.fontStyle, el.innerHTML];
    });
    expect(styles[0]).toContain('Georgia');
    expect(Number(styles[1])).toBeGreaterThanOrEqual(600);
    expect(styles[2]).toBe('italic');
    expect(styles[3]).toMatch(/underline|<u>/);
    await page.click('[data-undo]');
    await expect(quote).toHaveCount(0);
    await page.click('[data-redo]');
    await expect(quote).toHaveCount(1);
    await page.click('[data-back-sc]');
    await page.locator('[data-open-sc]').last().click();
    await expect(quote).toHaveText('Cada ola trae una historia.');
  });
  test(view + ' · párrafos, comentarios y destacados', async ({ page }) => {
    await start(page, paged);
    await page.keyboard.type('El cielo');
    await page.keyboard.press('Enter');
    await page.keyboard.type('El mar');
    await selectAll(page);
    await size(page, 32);
    await size(page, 16);
    expect(await sizes(page)).toEqual(['16px']);
    await page.selectOption('[data-line-height]', 'compact');
    await expect(page.locator(host + ' p.nl-lh-compact')).toHaveCount(2);
    await page.click('[data-highlight-btn]');
    await page.click('[data-cf-ok]');
    await expect(page.locator(host + ' p .nl-highlight-mark')).toHaveCount(2);
    await selectAll(page);
    await page.click('[data-new-comment-btn]');
    await page.fill('[data-ec-ta]', 'Revisar ritmo');
    await page.waitForTimeout(550);
    await page.click('[data-ec-ok]');
    await expect(page.locator(host + ' .nl-comment-mark')).toHaveCount(2);
    await page.click('[data-comment-goto]');
    await page.click('[data-comment-edit]');
    await page.fill('[data-ec-ta]', 'Listo');
    await page.click('[data-ec-ok]');
    await expect(page.locator('[data-comment-id]')).toContainText('Listo');
    await page.click('[data-comment-del]');
    await page.click('[data-cf-ok]');
    await expect(page.locator(host + ' .nl-comment-mark')).toHaveCount(0);
    await page.click('[data-nav=highlights]');
    await page.click('[data-del-hl]');
    await page.click('[data-cf-ok]');
    await page.click('[data-nav=chapters]');
    await page.click('[data-open-ch]');
    await page.click('[data-open-sc]');
    await expect(page.locator(host + ' .nl-highlight-mark')).toHaveCount(0);
    await expect(page.locator(host + ' p')).toHaveText(['El cielo', 'El mar']);
  });
  test(view + ' · listas entre capítulos', async ({ page }) => {
    await start(page, paged, false);
    await page.keyboard.type('Primero');
    await page.keyboard.press('Enter');
    await page.keyboard.type('Segundo');
    await selectAll(page);
    const ordered = paged;
    await cmd(page, ordered ? 'insertOrderedList' : 'insertUnorderedList');
    await selectAll(page);
    await page.keyboard.press(mod + '+c');
    await page.click('[data-back-chapter]');
    await page.click('[data-back-ch]');
    await page.click('[data-add-ch]');
    await page.click('[data-ch-text]');
    await page.locator(host + ' p').click();
    await page.keyboard.press(mod + '+v');
    await expect(page.locator(host + (ordered ? ' ol' : ' ul') + ' li')).toHaveText([
      'Primero',
      'Segundo',
    ]);
  });
}
for (const paged of [false, true]) {
  test(
    (paged ? 'hoja' : 'continua') + ' · formato de escritura, estructura, alineación y vistas',
    async ({ page }) => {
      await start(page, paged);
      await size(page, 23);
      await page.waitForTimeout(550);
      await page.keyboard.type('Texto de prueba');
      expect(await sizes(page)).toEqual(['23px']);
      await selectAll(page);
      for (const tag of ['h2', 'h3', 'p']) {
        await page.selectOption('[data-block-style]', tag);
        await expect(page.locator(host + ' ' + tag)).toHaveText('Texto de prueba');
      }
      for (const [command, align] of [
        ['justifyCenter', 'center'],
        ['justifyRight', 'right'],
        ['justifyFull', 'justify'],
        ['justifyLeft', 'left'],
      ]) {
        await cmd(page, command);
        await expect(page.locator(host + ' p')).toHaveCSS('text-align', align);
      }
      await cmd(page, 'indent');
      await cmd(page, 'outdent');
      await expect(page.locator(host + ' p')).toHaveCSS('margin-left', '0px');
      for (const name of ['italic', 'strikeThrough', 'superscript', 'subscript']) {
        await cmd(page, name);
        expect(await page.evaluate((name) => document.queryCommandState(name), name)).toBe(true);
        await cmd(page, name);
      }
      await page.click('[data-text-color-toggle]');
      await page.locator('[data-cmd=foreColor]').last().click();
      await expect(page.locator(host + ' [style*="color:"]').first()).toBeAttached();
      await page.click('[data-clear-format]');
      expect(await sizes(page)).toEqual(['17px']);
      await page.click('[data-comments-panel-toggle]');
      await expect(page.locator('[data-nl-comments-list]')).toBeVisible();
      await page.click('[data-comments-panel-toggle]');
      await page.click('[data-zoom-out]');
      await expect(page.locator('[data-nl-zoom-label]')).toHaveText('90%');
      await page.click('[data-zoom-in]');
      await page.click('[data-editor-fullscreen]');
      await expect.poll(() => page.evaluate(() => !!document.fullscreenElement)).toBe(true);
      await page.click('[data-editor-fullscreen-exit]');
      await expect.poll(() => page.evaluate(() => !!document.fullscreenElement)).toBe(false);
      if (!paged) await page.click('[data-page-mode-toggle]');
      for (const preset of ['letter', 'legal', 'a4', 'a5'])
        await page.selectOption('[data-page-size]', preset);
      for (const axis of ['x', 'y']) {
        const input = page.locator('[data-editor-margin-' + axis + ']');
        await input.fill('2');
        await input.press('Tab');
      }
      await expect(page.locator(host + ' .nl-page')).toHaveCSS('padding-left', /^75\.59/);
      await page.click('[data-page-mode-toggle]');
      await expect(page.locator(host)).toHaveText('Texto de prueba');
    }
  );
}

test('una selección que cruza hojas conserva el formato y se pega como un solo párrafo', async ({
  page,
}) => {
  await start(page, true);
  await page.selectOption('[data-page-size]', 'a5');
  const story = 'La campana del puerto sonaba al amanecer y las ventanas se abrieron. '
    .repeat(21)
    .trim();
  await page.keyboard.type(story);
  await selectAll(page);
  await size(page, 26);
  await page.waitForTimeout(650);
  await expect(page.locator(host + ' .nl-page').nth(1)).toBeAttached();
  expect(await sizes(page)).toEqual(['26px']);
  expect(
    await page.evaluate(() =>
      window.getSelection().getRangeAt(0).toString().replaceAll('\u00a0', ' ')
    )
  ).toEqual(story);
  await page.keyboard.press(mod + '+c');
  await page.click('[data-back-sc]');
  await page.click('[data-add-sc]');
  await page.click('[data-page-mode-toggle]');
  await page.locator(host + ' p').click();
  await page.keyboard.press(mod + '+v');
  await expect(page.locator(host + ' p')).toHaveCount(1);
  await expect(page.locator(host + ' p')).toHaveText(story);
  expect(await sizes(page)).toEqual(['26px']);
});

for (const paged of [false, true]) {
  test(
    (paged ? 'hoja' : 'continua') + ' · borrar formato de citas, títulos y listas',
    async ({ page }) => {
      await start(page, paged);
      const editor = page.locator(host);
      await page.keyboard.type('Una voz');
      await page.selectOption('[data-block-style]', 'blockquote');
      await page.keyboard.press('Enter');
      await page.keyboard.type('Otra voz');
      await selectAll(page);
      await cmd(page, 'bold');
      await cmd(page, 'indent');
      await page.click('[data-clear-format]');
      await expect(editor.locator('blockquote, b, strong, [style]')).toHaveCount(0);
      await expect(editor.locator('p br')).toHaveCount(1);
      await expect(editor.locator('p')).toHaveText('Una vozOtra voz');
      await page.click('[data-undo]');
      await expect(editor.locator('blockquote')).toHaveCount(1);
      await page.click('[data-redo]');
      await selectAll(page);
      await page.keyboard.type('Inicio');
      await page.selectOption('[data-block-style]', 'h2');
      await selectAll(page);
      await page.click('[data-clear-format]');
      await expect(editor.locator('p')).toHaveText('Inicio');
      await page.keyboard.press('ArrowRight');
      for (const line of ['Medio', 'Final']) {
        await page.keyboard.press('Enter');
        await page.keyboard.type(line);
      }
      for (const [command, tag] of [
        ['insertOrderedList', 'ol'],
        ['insertUnorderedList', 'ul'],
      ]) {
        await selectAll(page);
        await cmd(page, command);
        await expect(editor.locator(tag + ' li')).toHaveCount(3);
        await editor.locator('li').nth(1).click();
        await page.click('[data-clear-format]');
        await expect(editor.locator(tag + ' li')).toHaveText(['Inicio', 'Final']);
        await expect(editor.locator('p')).toHaveText('Medio');
        if (tag === 'ol') await expect(editor.locator('ol').last()).toHaveAttribute('start', '3');
        await selectAll(page);
        await page.click('[data-clear-format]');
        await expect(editor.locator('li, ul, ol')).toHaveCount(0);
        await expect(editor.locator('p')).toHaveText(['Inicio', 'Medio', 'Final']);
      }
      await page.click('[data-back-sc]');
      await page.click('[data-open-sc]');
      await expect(editor.locator('p')).toHaveText(['Inicio', 'Medio', 'Final']);
    }
  );
}
