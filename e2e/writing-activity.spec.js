import { test, expect } from '@playwright/test';
const tab = (page, name) => page.click(`.nl-writing nav [data-open="${name}"]`);
test.beforeEach(async ({ page: p }) => {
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
