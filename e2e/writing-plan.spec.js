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
