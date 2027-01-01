import { readFile } from 'node:fs/promises';
import { test, expect } from '@playwright/test';
test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.click('[data-act="new-book"]');
  await page.click('[data-save-meta]');
  await page.click('[data-add-ch]');
});
const plan = '[data-nav="writingPlan"]';
test('metas, descansos, plazo y panel de avance del libro', async ({ page: p }) => {
  await p.click(plan);
  await p.click('[data-open="Configuración"]');
  await p.fill('[name=daily]', '250');
  await p.fill('[name=weekly]', '1250');
  await p.selectOption('[name=mode]', 'deadline');
  await p.fill('[name=deadline]', '2038-01-22');
  await p.click('[data-add-break]');
  await p.fill('[name=from]', '2038-01-18');
  await p.fill('[name=to]', '2038-01-16');
  await p.click('.nl-writing .nl-primary');
  await expect(p.locator('.nl-writing [role=alert]')).toContainText('descanso');
  await p.fill('[name=to]', '2038-01-20');
  await p.click('.nl-writing .nl-primary');
  await expect(p.locator('.nl-plan-summary')).toContainText('Fecha objetivo');
  await expect(p.locator('progress[aria-label=Hoy]')).toHaveAttribute('max', '250');
  await p.click('[data-open="Configuración"]');
  await expect(p.locator('[name=from]')).toHaveValue('2038-01-18');
});

test('sesión manual, anotación externa, edición y eliminación', async ({ page: p }) => {
  await p.click(plan);
  await p.click('[data-open="Sesiones"]');
  await p.click('[data-start]');
  await p.selectOption('dialog [name=type]', 'Lectura');
  await p.click('dialog .nl-fields button');
  await p.click('[data-toggle]');
  await expect(p.locator('.nl-writing')).toContainText('En pausa');
  await p.click('[data-toggle]');
  await p.click('[data-stop]');
  await expect(p.locator('[data-records]')).toContainText('Lectura');
  await p.click('[data-log]');
  await p.fill('dialog [name=minutes]', '42');
  await p.fill('dialog [name=typed]', '300');
  await p.click('dialog .nl-fields button');
  await p.click('[data-edit="0"]');
  await p.fill('dialog [name=typed]', '350');
  await p.click('dialog .nl-fields button');
  await expect(p.locator('[data-records]')).toContainText('350 escritas');
  await p.click('[data-open="Resumen"]');
  await expect(p.locator('.nl-plan-summary strong')).toHaveText('0');
  await expect(p.locator('.nl-plan-grid')).toContainText('350');
  await p.click('[data-open="Sesiones"]');
  p.once('dialog', (d) => d.accept());
  await p.click('[data-delete="0"]');
  await expect(p.locator('[data-records]')).not.toContainText('350');
});
for (const paged of [false, true])
  test(
    'teclado, formato, pegado y deshacer en ' + (paged ? 'página' : 'vista normal'),
    async ({ page: p }) => {
      await p.context().grantPermissions(['clipboard-read', 'clipboard-write']);
      await p.click('[data-add-sc]');
      if (paged) await p.click('[data-page-mode-toggle]');
      await p.locator('[data-ed-scene] p').first().click();
      const count = 16,
        line = 'La niebla avanza por el puerto y cubre las casas del cerro.';
      for (let i = 0; i < count; i++) {
        await p.keyboard.type(line);
        await p.keyboard.press('Enter');
      }
      const words = count * line.split(' ').length;
      await p.keyboard.press('ControlOrMeta+a');
      await p.keyboard.press('ControlOrMeta+b');
      await p.keyboard.press('ControlOrMeta+c');
      await p.keyboard.press('ArrowRight');
      await p.keyboard.press('Enter');
      await p.keyboard.press('ControlOrMeta+v');
      await p.click('[data-undo]');
      await p.click('[data-redo]');
      await p.click(plan);
      await expect(p.locator('.nl-writing')).toContainText(
        words + ' escritas · ' + words + ' pegadas · 0 eliminadas'
      );
      await expect(p.locator('.nl-plan-summary strong')).toHaveText(String(words * 2));
      await p.click('[data-open="Configuración"]');
      await p.check('[name=includePaste]');
      await p.click('.nl-writing .nl-primary');
      await expect(p.locator('.nl-plan-grid strong').first()).toHaveText(String(words * 2));
    }
  );

test('semana independiente y acceso al capítulo prioritario', async ({ page: p }) => {
  await p.click(plan);
  await p.click('[data-open="Semana"]');
  await p.fill('[name=minutes]', '30');
  await p.check('.nl-writing [name=chapter]');
  await p.click('.nl-writing .nl-primary');
  await expect(p.locator('.nl-writing')).toContainText('150 minutos previstos');
  await p.click('[data-open="Semana"]');
  await p.click('[data-offset="7"]');
  await expect(p.locator('[name=minutes]')).toHaveValue('0');
  await p.click('[data-offset="0"]');
  await expect(p.locator('[name=minutes]')).toHaveValue('30');
  await p.click('[data-open="Resumen"]');
  await p.click('[data-focus-chapter]');
  await expect(p.locator('[data-add-sc]')).toBeVisible();
});
test('planificación en ventana estrecha con los cuatro temas', async ({ page: p }) => {
  await p.click(plan);
  await p.click('[data-sidebar-collapse]');
  await p.setViewportSize({ width: 540, height: 760 });
  for (const theme of ['lino', 'brasas', 'salvia', 'grafito']) {
    await p.getByRole('button', { name: 'Cambiar tema' }).click();
    await p.click('#theme-picker [data-theme-id=' + theme + ']');
    for (const tab of [
      'Resumen',
      'Configuración',
      'Semana',
      'Sesiones',
      'Actividad',
      'Diario',
      'Hitos',
    ]) {
      await p.click('.nl-writing nav [data-open="' + tab + '"]');
      expect(
        await p.locator('main').evaluate((el) => el.scrollWidth - el.clientWidth)
      ).toBeLessThanOrEqual(1);
    }
  }
});

test('respaldo anterior, movimientos y restauración sin duplicar actividad', async ({
  page: p,
}) => {
  await p.click('[data-back]');
  const pending = p.waitForEvent('filechooser');
  await p.click('[data-act=import-ws]');
  const content = '<p>Una noche sin luna</p>';
  const old = {
    id: 'old',
    name: 'Isla',
    wordGoal: 20000,
    chapters: [
      { id: 'a', title: 'Costa', scenes: [{ id: 's', title: 'Marea', content }] },
      { id: 'b', title: 'Puerto' },
    ],
  };
  await (
    await pending
  ).setFiles({
    name: 'antiguo.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ schemaVersion: 6, books: [old] })),
  });
  await p.click('[data-imp=replace]');
  await p.click('[data-cf-ok]');
  await p.click('[data-open-book=old]');
  await p.click('[data-nav=chapters]');
  await p.click('[data-mode=tree]');
  await p.locator('.nl-leaves [data-target]').dragTo(p.locator('summary[data-target]').last());
  await expect(p.locator('.nl-leaves').last()).toContainText('Marea');
  await p.click('[data-nav=snapshots]');
  await p.click('[data-save-snap]');
  await p.click('[data-nav=prologue]');
  await p.locator('[contenteditable=true] p').first().click();
  await p.keyboard.type('Al fin');
  await p.click('[data-nav=snapshots]');
  await p.locator('[data-restore]').first().click();
  await p.click('[data-cf-ok]');
  await p.click(plan);
  await expect(p.locator('.nl-plan-summary strong')).toHaveText('4');
  await expect(p.locator('.nl-writing')).toContainText('2 escritas · 0 pegadas · 0 eliminadas');
  await p.click('[data-back]');
  const download = p.waitForEvent('download');
  await p.click('[data-act=export-ws]');
  const [book] = JSON.parse(await readFile(await (await download).path(), 'utf8')).books;
  expect(book.wordGoal).toBe(20000);
  expect(book.chapters[1].scenes[0].content).toBe(content);
  expect(book.writingPlan.sessions).toHaveLength(1);
  expect(book.writingPlan.sessions[0].typed).toBe(2);
});
