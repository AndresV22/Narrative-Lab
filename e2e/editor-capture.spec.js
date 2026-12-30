import { test, expect } from '@playwright/test';
for (const kind of ['chapter', 'scene', 'prologue', 'epilogue', 'synopsis', 'historicalContext']) {
  test('apuntes desde ' + kind, async ({ page: p }) => {
    await p.goto('/');
    await p.click('[data-create-book]');
    await p.click('[data-save-meta]');
    if (['chapter', 'scene'].includes(kind)) {
      await p.click('[data-add-ch]');
      await p.click(kind === 'chapter' ? '[data-ch-text]' : '[data-add-sc]');
      if (kind === 'scene') await p.click('[data-page-mode-toggle]');
    } else await p.click('[data-nav=' + kind + ']');
    const host = p.locator('[contenteditable=true]').first();
    await host.locator('p').first().click();
    if (['chapter', 'scene'].includes(kind))
      for (let i = 0; i < 16; i++) {
        await p.keyboard.type(
          'La luz del puerto se apagaba mientras la niebla avanzaba sobre el agua.'
        );
        await p.keyboard.press('Enter');
      }
    await p.keyboard.type('Inicio');
    await p.click('[data-capture=note]');
    await p.fill('dialog [name=title]', 'La pista');
    await p.fill('dialog textarea', 'Uno\n<dos>');
    await p.click('dialog .nl-fields button');
    await p.keyboard.type(' y final');
    await expect(host).toContainText('Inicio y final');
    await p.click('[data-capture=journal]');
    await p.fill('dialog [name=note]', 'Avance');
    await p.click('dialog .nl-primary');
    await p.click('[data-capture=journal]');
    await expect(p.locator('dialog [name=note]')).toHaveValue('Avance');
    await p.fill('dialog [name=next]', 'Seguir');
    await p.click('dialog .nl-primary');
    await p.keyboard.type('.');
    await expect(host).toContainText('Inicio y final.');
    await p.click('[data-nav=notes]');
    await p.click('[data-open-note]');
    await expect(p.locator('[data-ed-note]')).toContainText('<dos>');
    await p.click('[data-nav=writingPlan]');
    await expect(p.locator('.nl-writing')).toContainText('Seguir');
  });
}
