import { expect, test } from '@playwright/test';

async function linePosition(desk) {
  return desk.evaluate((element) => {
    // Medimos la última letra escrita sin depender de cómo el editor restaura la selección.
    const last = [...element.querySelectorAll('[contenteditable=true] p')].at(-1);
    const walker = document.createTreeWalker(last, NodeFilter.SHOW_TEXT);
    let node;
    while (walker.nextNode()) if (walker.currentNode.length) node = walker.currentNode;
    const range = document.createRange();
    range.setStart(node, node.length - 1);
    range.setEnd(node, node.length);
    const line = range.getBoundingClientRect();
    const view = element.getBoundingClientRect();
    return { delta: (line.top + line.bottom - view.top - view.bottom) / 2, top: element.scrollTop };
  });
}

for (const paged of [false, true]) {
  test(
    'Máquina de escribir mantiene la línea centrada al hacer una pausa en ' +
      (paged ? 'página' : 'continua'),
    async ({ page }) => {
      await page.goto('/');
      await page.click('[data-create-book]');
      await page.click('[data-save-meta]');
      await page.click('[data-add-ch]');
      await page.click('[data-ch-text]');
      if (paged) {
        await page.click('[data-page-mode-toggle]');
        await page.selectOption('[data-page-size]', 'a5');
      }
      await page.click('[data-writing-mode=typewriter]');
      const desk = page.locator('[data-nl-editor-desk]');
      await desk.locator('p').first().click();
      const sentence =
        'Mientras el faro giraba sobre la bahía, las olas se acercaban a los escalones del muelle. ';
      for (let i = 0; i < 12; i++) {
        await page.keyboard.type(sentence);
        await page.keyboard.press('Enter');
      }
      await page.keyboard.type(sentence.repeat(5) + 'Aguardó');
      await expect.poll(async () => Math.abs((await linePosition(desk)).delta)).toBeLessThan(2);
      const before = await linePosition(desk);
      // La repaginación se ejecuta tras 450 ms sin escribir.
      await page.waitForTimeout(850);
      const after = await linePosition(desk);
      expect(Math.abs(after.delta)).toBeLessThan(2);
      expect(Math.abs(after.top - before.top)).toBeLessThan(2);
      await page.keyboard.type(' unos segundos.');
      await expect(desk).toContainText('Aguardó unos segundos.');
      // También debe conservar la línea cuando se corrige un párrafo por dentro.
      await page.keyboard.press('ArrowUp');
      await page.keyboard.press('ArrowUp');
      await page.keyboard.type('Luz');
      await settle(page);
      const top = await desk.evaluate((el) => el.scrollTop);
      await page.waitForTimeout(850);
      expect(Math.abs((await desk.evaluate((el) => el.scrollTop)) - top)).toBeLessThan(2);
      await page.keyboard.type(' tenue');
      await expect(desk).toContainText('Luz tenue');
    }
  );
}

const paragraphs = [
  'La niebla había borrado las últimas luces del puerto. Inés se detuvo junto al embarcadero, se quitó los guantes y abrió la carta que llevaba toda la noche en el bolsillo. Había una mancha de tinta sobre la fecha, pero el nombre de su hermano seguía allí.',
  'El viento volvió a levantar las olas. Desde la otra orilla llegó el sonido de una campana y luego el de unos pasos sobre la madera. Cada vez que el faro giraba, una sombra aparecía entre las redes y se perdía detrás de los viejos botes de pesca.',
  'Al amanecer encontró la respuesta bajo una piedra blanca, justo donde su padre dejaba las llaves del almacén. Esta vez reconoció la letra antes de desdoblar el papel. Se sentó en el muelle y esperó a que el sol secara las tablas mojadas.',
  'A lo lejos se oyó un motor. La lancha azul dobló el último recodo del canal y se acercó a la escalera. Inés levantó la mano, sin saber si alguien podría verla desde la cabina.',
];

async function settle(page) {
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
  );
}

async function startTypewriter(page, paged) {
  await page.goto('/');
  await page.click('[data-create-book]');
  await page.click('[data-save-meta]');
  await page.click('[data-add-ch]');
  await page.click('[data-add-sc]');
  if (paged) {
    await page.click('[data-page-mode-toggle]');
    await page.selectOption('[data-page-size]', 'a5');
  }
  await page.click('[data-writing-mode=typewriter]');
  const desk = page.locator('[data-nl-editor-desk]');
  await desk.locator('p').first().click();
  await settle(page);
  return desk;
}

for (const paged of [false, true]) {
  const mode = paged ? 'página' : 'continua';
  test('Enter y primera letra sin saltos en máquina de escribir · ' + mode, async ({ page }) => {
    const desk = await startTypewriter(page, paged);
    await page.keyboard.press('Enter');
    for (const [i, paragraph] of paragraphs.entries()) {
      if (i) await page.keyboard.press('Enter');
      await settle(page);
      const blank = await desk.evaluate((el) => el.scrollTop);
      if (i === 2) await page.waitForTimeout(650);
      await page.keyboard.type(paragraph[0]);
      await settle(page);
      const first = await linePosition(desk);
      expect
        .soft(Math.abs(first.top - blank), 'Primera letra del párrafo ' + (i + 1))
        .toBeLessThan(2);
      await page.keyboard.type(paragraph.slice(1));
      await settle(page);
      const before = await linePosition(desk);
      await page.waitForTimeout(700);
      const after = await linePosition(desk);
      expect.soft(Math.abs(after.top - before.top)).toBeLessThan(2);
      expect.soft(Math.abs(after.delta)).toBeLessThan(2);
    }
    await expect(desk.locator('p')).toHaveText(['', ...paragraphs]);
  });

  test(
    'raya, sangría, interlineado y zoom al reanudar la escritura · ' + mode,
    async ({ page }) => {
      const desk = await startTypewriter(page, paged);
      const cmd = (name) => page.click('[data-cmd=' + name + ']');
      await page.click('[data-zoom-out]');
      await page.click('[data-zoom-out]');
      await page.waitForTimeout(240);
      await cmd('insertText');
      await settle(page);
      expect.soft(Math.abs((await linePosition(desk)).delta)).toBeLessThan(2);
      await page.keyboard.type(paragraphs[0]);
      await page.keyboard.press('Enter');
      await page.selectOption('[data-line-height]', 'relaxed');
      await cmd('indent');
      await cmd('insertText');
      await page.keyboard.type(paragraphs[1]);
      await expect(desk.locator('p').nth(1)).toHaveCSS('margin-left', '32px');
      await expect(desk.locator('p').nth(1)).toHaveClass(/nl-lh-relaxed/);
      await page.keyboard.press('Enter');
      await cmd('outdent');
      await page.selectOption('[data-line-height]', 'compact');
      await cmd('justifyFull');
      await page.keyboard.type(paragraphs[2]);
      await page.waitForTimeout(650);
      await page.click('[data-zoom-in]');
      await page.waitForTimeout(240);
      expect.soft(Math.abs((await linePosition(desk)).delta)).toBeLessThan(2);
      await page.keyboard.press('Enter');
      if (paged) {
        for (const axis of ['x', 'y']) {
          await page.click('[data-editor-margin-' + axis + ']');
          await page.keyboard.press('ControlOrMeta+a');
          await page.keyboard.type('2');
          await page.keyboard.press('Enter');
          await expect(desk.locator('[contenteditable=true]')).toBeFocused();
        }
        await expect(desk.locator('.nl-page').first()).toHaveCSS('padding-left', /^75\.59/);
        await expect(desk.locator('.nl-page').first()).toHaveCSS('padding-top', /^75\.59/);
      }
      await cmd('insertText');
      await page.keyboard.type(paragraphs[3]);
      await page.waitForTimeout(700);
      const content = await desk.locator('[contenteditable=true]').textContent();
      expect(content).toBe(paragraphs.map((s, i) => (i === 2 ? s : '—' + s)).join(''));
      expect(Math.abs((await linePosition(desk)).delta)).toBeLessThan(2);
    }
  );
}
