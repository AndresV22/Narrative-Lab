import { test, expect } from '@playwright/test';

for (const kind of ['note', 'extra', 'place', 'plot']) {
  test('espacio para escribir en ambas vistas de ' + kind, async ({ page }) => {
    await page.setViewportSize({ width: 1470, height: 700 });
    await page.goto('/');
    await page.click('[data-create-book]');
    await page.click('[data-save-meta]');
    await page.click('[data-nav=' + kind + 's]');
    await page.click('[data-add-' + kind + ']');
    const desk = page.locator('[data-nl-editor-desk]');
    const host = page.locator('[data-ed-' + kind + ']');
    for (const mode of ['normal', 'página']) {
      if (mode === 'página') await page.click('[data-page-mode-toggle]');
      await expect(desk).toHaveCount(1);
      const height = await desk.evaluate((el) => el.clientHeight);
      expect(height).toBeGreaterThanOrEqual(250);
      await desk.scrollIntoViewIfNeeded();
      await expect(desk).toBeInViewport({ ratio: 0.8 });
      if (mode === 'normal') await host.locator('p').first().click();
      else {
        await expect(desk).toHaveClass(/nl-editor-page-mode/);
        await host.locator('p').last().click();
        await page.keyboard.press('ControlOrMeta+End');
      }
      for (let i = 0; i < 12; i++) {
        await page.keyboard.type(
          'Desde la orilla se veía el último barco de la tarde. Las luces anunciaban la tormenta.'
        );
        await page.keyboard.press('Enter');
      }
      await page.keyboard.type('Final en vista ' + mode);
      await expect(host).toContainText('Final en vista ' + mode);
    }
    await page.click('[data-save-' + kind + ']');
    await page.click('[data-open-' + kind + ']');
    await expect(host).toContainText('Final en vista normal');
    await expect(host).toContainText('Final en vista página');
    await page.setViewportSize({ width: 960, height: 610 });
    await expect.poll(() => desk.evaluate((el) => el.clientHeight)).toBeGreaterThanOrEqual(200);
  });
}

test('todos los editores dejan sitio al texto en ventanas estrechas', async ({ page }) => {
  await page.goto('/');
  await page.click('[data-create-book]');
  await page.click('[data-save-meta]');
  const desk = page.locator('[data-nl-editor-desk]');
  for (const section of [
    'synopsis',
    'historicalContext',
    'prologue',
    'epilogue',
    'worldRules',
    'chapter',
    'scene',
    'notes',
    'extras',
    'places',
    'plots',
  ]) {
    await test.step(section, async () => {
      const chapter = ['chapter', 'scene'].includes(section);
      await page.click('[data-nav=' + (chapter ? 'chapters' : section) + ']');
      if (chapter) {
        await page.click('[data-add-ch]');
        await page.click(section === 'chapter' ? '[data-ch-text]' : '[data-add-sc]');
      }
      const add = {
        worldRules: 'world-rule',
        notes: 'note',
        extras: 'extra',
        places: 'place',
        plots: 'plot',
      }[section];
      if (add) await page.click('[data-add-' + add + ']');
      await expect(desk).toHaveCount(1);
      const first = desk.locator('[contenteditable=true] p').first();
      await first.click();
      await page.keyboard.type('En el faro');
      await page.keyboard.press('Enter');
      await page.keyboard.type('Segunda línea');
      for (const [width, height] of [
        [1024, 640],
        [750, 600],
        [480, 760],
      ]) {
        await page.setViewportSize({ width, height });
        // La barra lateral cambia de ancho al cruzar el umbral de la vista compacta.
        await page.locator('[data-sidebar]').evaluate(async (el) => {
          el.getBoundingClientRect();
          await Promise.allSettled(el.getAnimations().map((a) => a.finished));
        });
        const pageTools = page.locator('[data-tools-show="3"]');
        if (await pageTools.isVisible()) await pageTools.click();
        for (const paged of [false, true]) {
          if ((await desk.evaluate((el) => el.classList.contains('nl-editor-page-mode'))) !== paged)
            await page.click('[data-page-mode-toggle]');
          await expect
            .poll(() => desk.evaluate((el) => el.clientHeight), {
              message: section + ' (' + width + ', página ' + paged + ')',
            })
            .toBeGreaterThanOrEqual(200);
          await desk.scrollIntoViewIfNeeded();
          await expect(desk).toBeInViewport({ ratio: 0.8 });
          await expect(first).toContainText('En el faro');
          await expect(first).toBeInViewport();
        }
      }
      await page.keyboard.type(' terminada');
      await expect(desk).toContainText('Segunda línea terminada');
      await page.setViewportSize({ width: 1280, height: 800 });
    });
  }
});
