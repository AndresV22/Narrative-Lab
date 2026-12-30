import { test, expect } from '@playwright/test';
const tab = (page, name) => page.click(`.nl-writing nav [data-open="${name}"]`);
test.beforeEach(async ({ page: p }) => {
  await p.clock.install();
  await p.goto('/');
  await p.click('[data-create-book]');
  await p.click('[data-save-meta]');
  await p.click('[data-nav=writingPlan]');
});
test('el diario permite retomar, corregir y eliminar una nota', async ({ page: p }) => {
  await tab(p, 'Diario');
  await p.fill('[name=note]', '<b>Isla</b>');
  await p.fill('[name=next]', 'Continuar en el faro');
  await p.click('.nl-writing .nl-primary');
  await tab(p, 'Resumen');
  await expect(p.locator('.nl-writing')).toContainText('Continuar en el faro');
  await p.click('[data-open=Diario][data-date]');
  await expect(p.locator('[name=note]')).toHaveValue('<b>Isla</b>');
  await p.fill('[name=note]', 'Revisado');
  await p.click('.nl-writing .nl-primary');
  await expect(p.locator('[data-entry]')).toHaveCount(1);
  p.once('dialog', (d) => d.accept());
  await p.click('[data-remove-entry]');
  await expect(p.locator('[data-entry]')).toHaveCount(0);
});

test('hitos manuales y por extensión en el resumen', async ({ page: p }) => {
  await tab(p, 'Hitos');
  await p.click('[data-new-milestone]');
  await p.fill('dialog [name=title]', 'Primer acto');
  await p.click('dialog .nl-fields button');
  await p.click('[data-complete]');
  await expect(p.locator('[data-milestone]')).toContainText('Completado');
  await p.click('[data-new-milestone]');
  await p.fill('dialog [name=title]', 'Comienzo');
  await p.fill('dialog [name=words]', '2');
  await p.click('dialog .nl-fields button');
  await tab(p, 'Resumen');
  await expect(p.locator('.nl-writing')).toContainText('Comienzo');
  await p.click('[data-nav=prologue]');
  await p.locator('[contenteditable=true] p').first().click();
  await p.keyboard.type('Un faro');
  await p.click('[data-nav=writingPlan]');
  await tab(p, 'Hitos');
  await expect(p.locator('[data-milestone]').filter({ hasText: 'Comienzo' })).toContainText(
    'Completado'
  );
});

test('el calendario anual y mensual comparte el día con el diario', async ({ page: p }) => {
  await tab(p, 'Actividad');
  await p.click('[data-period=year]');
  await expect(p.locator('.nl-year section')).toHaveCount(12);
  await p.click('[data-offset="-1"]');
  const first = p.locator('[data-day]').first();
  const date = await first.getAttribute('data-day');
  await first.click();
  await p.click('[data-period=month]');
  await expect(p.locator('[data-day]')).toHaveCount(31);
  await p.click('[data-diary]');
  await expect(p.locator('.nl-writing [type=date]')).toHaveValue(date);
});

test('las rachas son opcionales y se conservan al reabrir el libro', async ({ page: p }) => {
  await expect(p.locator('.nl-writing')).not.toContainText('Racha de escritura');
  await tab(p, 'Configuración');
  await p.check('[name=streaks]');
  await p.click('.nl-writing .nl-primary');
  await p.keyboard.press('ControlOrMeta+s');
  await expect(p.locator('[data-save-status]')).toHaveAttribute('data-state', 'saved');
  await p.reload();
  await p.click('[data-lib-open]');
  await p.click('[data-nav=writingPlan]');
  await expect(p.locator('.nl-writing')).toContainText('Racha de escritura');
});

test('el gráfico compara palabras y tiempo con los datos del calendario', async ({ page: p }) => {
  await tab(p, 'Sesiones');
  await p.click('[data-log]');
  await p.fill('dialog [name=typed]', '123');
  await p.fill('dialog [name=minutes]', '19');
  await p.click('dialog .nl-fields button');
  await tab(p, 'Actividad');
  await expect(p.locator('[data-detail]')).toContainText('123 escritas');
  await expect(p.locator('[data-trends] strong')).toHaveText('123');
  await p.selectOption('[data-period-days]', '90');
  await p.selectOption('[data-measure]', 'ms');
  await expect(p.locator('[data-trends] strong')).toHaveText('19');
  await expect(p.locator('.nl-bar')).toHaveCount(10);
});

for (const mode of ['pomodoro', 'countdown'])
  test('reloj de sesión desde el editor · ' + mode, async ({ page: p }) => {
    await tab(p, 'Sesiones');
    await p.click('[data-start]');
    await p.selectOption('dialog [name=timer]', mode);
    await p.fill('[name=focusMinutes]', '1');
    if (mode === 'pomodoro') await p.fill('[name=restMinutes]', '1');
    await p.click('dialog .nl-fields button');
    await expect(p.locator('[data-clock]')).toContainText('Trabajo');
    await p.click('[data-nav=prologue]');
    await p.locator('[contenteditable=true] p').first().click();
    await p.keyboard.type('Una noche');
    await p.click('[data-pause-clock]');
    await p.clock.fastForward(70000);
    await expect(p.locator('[data-session-timer]')).toContainText('En pausa');
    await p.click('[data-pause-clock]');
    await p.clock.fastForward(62000);
    await p.clock.runFor(1100);
    if (mode === 'pomodoro') {
      await expect(p.locator('[data-session-timer]')).toContainText('Descanso');
      await p.clock.fastForward(62000);
      await p.clock.runFor(1100);
      await p.click('[data-next-clock]');
      await expect(p.locator('[data-session-timer]')).toContainText('Trabajo');
      await p.click('[data-end-clock]');
    }
    await p.click('[data-nav=writingPlan]');
    await tab(p, 'Sesiones');
    await expect(p.locator('[data-records]')).toContainText('1 min');
    await expect(p.locator('[data-records]')).toContainText('2 escritas');
  });
