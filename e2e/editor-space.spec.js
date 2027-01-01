import { test, expect } from '@playwright/test';
for (const paged of [false, true])
  test(
    'barra y página accesibles en ventana estrecha · ' + (paged ? 'página' : 'continua'),
    async ({ page: p }, info) => {
      await p.setViewportSize({ width: 820, height: 600 });
      await p.goto('/');
      await p.click('[data-create-book]');
      await p.click('[data-save-meta]');
      await p.click('[data-add-ch]');
      await p.click('[data-add-sc]');
      if (paged) await p.click('[data-page-mode-toggle]');
      const host = p.locator('[data-ed-scene]');
      await host.locator('p').first().click();
      for (let i = 0; i < 5; i++) {
        await p.keyboard.type(
          'La senal se perdio al llegar al puerto. Clara guardo el mapa y miro hacia la torre. '.repeat(
            3
          )
        );
        await p.keyboard.press('Enter');
      }
      await p.keyboard.type('Fin del recorrido.');
      await expect(host).toContainText('Fin del recorrido.');
      const toolbar = p.locator('[data-nl-toolbar]');
      await expect(toolbar.locator('[data-tools]:visible')).toHaveCount(7);
      expect(await toolbar.evaluate((n) => n.scrollWidth - n.clientWidth)).toBeLessThan(2);
      await p.click('[data-comments-panel-toggle]');
      await expect(p.locator('[data-nl-comments-list]')).toBeVisible();
      await p.click('[data-right-panel-collapse]');
      for (let i = 0; i < 3; i++) await p.click('[data-zoom-in]');
      await p.click('[data-nav=synopsis]');
      await expect(p.locator('[data-right]')).toHaveClass(/w-0/);
      for (const width of [820, 660, 510, 410]) {
        await p.setViewportSize({ width, height: 600 });
        await p.waitForTimeout(220);
        const desk = p.locator('[data-nl-editor-desk]');
        const bounds = await toolbar.boundingBox(),
          area = await desk.boundingBox();
        expect(bounds.y + bounds.height).toBeLessThanOrEqual(area.y + 1);
        expect(area.height).toBeGreaterThan(185);
        expect(await toolbar.evaluate((n) => n.scrollHeight - n.clientHeight)).toBeLessThan(2);
        for (const button of await toolbar.locator('[data-tools-show]:visible').all()) {
          await button.click();
          const active = await button.getAttribute('data-tools-show');
          await expect(toolbar.locator('[data-tools="' + active + '"]').first()).toBeVisible();
          expect(await toolbar.evaluate((n) => n.scrollWidth - n.clientWidth)).toBeLessThan(2);
          expect((await desk.boundingBox()).height).toBeGreaterThan(185);
        }
        expect(
          await p.locator('[data-writing-controls]').evaluate((n) => n.scrollWidth - n.clientWidth)
        ).toBeLessThan(2);
        const first = await p.locator('[data-ed] p').first().boundingBox();
        expect(first.x).toBeGreaterThanOrEqual(area.x);
      }
      await p.screenshot({ path: info.outputPath('editor.png') });
    }
  );

test('el editor compacto conserva la selección al cambiar de grupo', async ({ page: p }) => {
  await p.setViewportSize({ width: 390, height: 680 });
  await p.goto('/');
  await p.click('[data-create-book]');
  await p.click('[data-save-meta]');
  await p.click('[data-add-ch]');
  await p.click('[data-add-sc]');
  const host = p.locator('[data-ed-scene]');
  await host.locator('p').first().click();
  await p.keyboard.type('El faro iluminaba la costa.');
  await p.keyboard.press('ControlOrMeta+a');
  await p.click('[data-tools-show="1"]');
  await p.selectOption('[data-block-style]', 'blockquote');
  await expect(host.locator('blockquote')).toHaveText('El faro iluminaba la costa.');
  await p.click('[data-tools-show="3"]');
  await p.click('[data-page-mode-toggle]');
  await expect(p.locator('[data-nl-editor-desk]')).toHaveClass(/nl-editor-page-mode/);
  await p.click('[data-tools-show="2"]');
  await p.click('[data-comments-panel-toggle]');
  await expect(p.locator('[data-nl-comments-list]')).toBeVisible();
  await p.click('[data-right-panel-collapse]');
  await p.click('[data-tools-show="0"]');
  await expect(p.locator('[data-font-family]')).toBeVisible();
  await expect(host.locator('blockquote')).toHaveText('El faro iluminaba la costa.');
});
