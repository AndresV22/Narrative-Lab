import { test, expect } from '@playwright/test';
const sg = (p, a) => p.locator('[data-sg="' + a + '"]').first();
const click = (p, a) => sg(p, a).click();
const dialog = (p) => p.locator('dialog[open]').last();
const input = (p, k) => dialog(p).locator('[name="' + k + '"]');
const submit = async (p) => {
  await dialog(p).locator('[type=submit]').click();
  await expect(p.locator('dialog[open] [role=alert]:visible')).toHaveCount(0);
};
const shot = async (p, name) => {
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: 'test-results/world-' + name + '.png' });
};
async function setup(p) {
  await p.setViewportSize({ width: 1440, height: 960 });
  await p.addInitScript(() => localStorage.setItem('nl_theme', 'salvia'));
  await p.goto('/');
  const chooser = p.waitForEvent('filechooser');
  await p.click('[data-act=import-ws]');
  await (await chooser).setFiles('docs/ejemplo-mundos-v10.json');
  await p.click('[data-imp=merge]');
  await expect(p.locator('[data-volume]')).toHaveCount(5);
  await click(p, 'series:0');
  await p.click('[data-nav=series-world]');
  await expect(p.locator('.nl-world')).toContainText('Orden del Faro');
}
test('Enciclopedia, fichas, plantillas y copias por entrega', async ({ page: p }) => {
  await setup(p);
  expect((await p.locator('.nl-world').boundingBox()).width).toBeGreaterThan(950);
  await shot(p, 'enciclopedia');
  await p.getByLabel('Buscar fichas').fill('navegante');
  await expect(p.locator('.nl-world .card')).toHaveCount(1);
  await p.getByLabel('Buscar fichas').clear();
  await click(p, 'open:0');
  await expect(p.locator('.nl-world')).toContainText('Puerto Gris');
  await shot(p, 'ficha');
  await click(p, 'tab:marks');
  await expect(p.locator('.nl-world')).toContainText('La última guardia');
  await click(p, 'share');
  await expect(dialog(p).locator('[name=book0]')).toBeDisabled();
  await submit(p);
  await expect(dialog(p)).toContainText('Sustituir');
  await p.keyboard.press('Escape');
  await click(p, 'page:templates');
  await click(p, 'newTpl');
  await input(p, 'name').fill('Embarcación');
  await submit(p);
  await click(p, 'field');
  await input(p, 'label').fill('Tripulantes');
  await input(p, 'type').selectOption('number');
  await input(p, 'required').check();
  await submit(p);
  await click(p, 'use');
  await input(p, 'title').fill('La golondrina');
  await input(p, 'value0').fill('6');
  await submit(p);
  await expect(p.locator('.nl-world dd').first()).toHaveText('6');
  await click(p, 'share');
  await input(p, 'book1').check();
  await submit(p);
  await submit(p);
  await click(p, 'page:share');
  await expect(p.locator('.nl-world')).toContainText('La golondrina');
});
for (const paged of [false, true])
  test(
    'Menciones sin interferir con la escritura · ' + (paged ? 'página' : 'continuo'),
    async ({ page: p }) => {
      await setup(p);
      await click(p, 'open:0');
      await click(p, 'tab:marks');
      await click(p, 'jump:0');
      const host = p.locator('[data-ed-scene]');
      await expect(host).toContainText('Clara Vidal');
      if (paged) await p.click('[data-page-mode-toggle]');
      await host.locator('strong').first().click();
      await expect(dialog(p)).toContainText('Consulta rápida');
      await p.keyboard.press('Escape');
      await host.focus();
      const kb = p.keyboard,
        menu = p.locator('#rn-mention-options');
      await kb.press('ControlOrMeta+End');
      await kb.press('End');
      await kb.press('Enter');
      await kb.type('eva@Cla');
      await expect(menu).toBeHidden();
      await kb.type(' @');
      await expect(menu).toBeHidden();
      await kb.type('Cla');
      await expect(menu).toContainText('Clara Vidal');
      await kb.press('Escape');
      await kb.type('ra');
      await expect(menu).toBeHidden();
      await kb.type(' @Cla');
      await kb.press('Enter');
      await expect(host).toContainText('eva@Cla @Clara @Cla');
      await kb.type('Volvio @Ord');
      await expect(menu).toBeVisible();
      await kb.press('ArrowDown');
      if (!paged) await shot(p, 'mencion');
      await kb.press('Enter');
      await expect(host).toContainText('Volvio Orden del Faro');
      await kb.press('ControlOrMeta+z');
      await expect(host).toContainText('Volvio @Ord');
      await kb.press('ControlOrMeta+Shift+z');
      await expect(host).toContainText('Volvio Orden del Faro');
      await kb.press('Enter');
      await kb.type('Testigo');
      for (let i = 0; i < 7; i++) await kb.press('Shift+ArrowLeft');
      await kb.press('ControlOrMeta+c');
      await kb.press('ArrowRight');
      await kb.press('Enter');
      await kb.press('ControlOrMeta+v');
      await expect
        .poll(() => host.evaluate((el) => el.textContent.split('Testigo').length))
        .toBe(3);
      for (let i = 0; i < 5; i++) {
        await kb.press('Enter');
        await kb.type('Al volver al puerto encontro el mapa que creia perdido. '.repeat(4));
      }
      await p.click('[data-nav=world]');
      await click(p, 'open:0');
      await expect(sg(p, 'tab:marks')).toHaveText('Menciones · 2');
      await click(p, 'tab:marks');
      await expect(p.locator('.nl-world')).toContainText('Volvio');
      await click(p, 'jump:1');
      await expect(host).toContainText('Al volver al puerto');
    }
  );
