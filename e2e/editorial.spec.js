import { test, expect } from '@playwright/test';
test.beforeEach(async ({ page: p }) => {
  await p.goto('/');
  await p.click('[data-create-book]');
  await p.click('[data-save-meta]');
});
test('fichas plegables, guía de destacados, cobertura y comparación', async ({ page: p }) => {
  await p.click('[data-nav=characters]');
  await p.click('[data-add-char]');
  await p.getByText('Descripción y personalidad', { exact: true }).click();
  await expect(p.locator('#character-description')).toBeHidden();
  await p.click('[data-nav=analysis]');
  await expect(p.locator('[data-coverage]')).toContainText('Muestra limitada');
  await p.click('[data-nav=snapshots]');
  await expect(p.locator('[data-snap-compare]')).toBeDisabled();
  for (let i = 0; i < 2; i++) await p.click('[data-save-snap]');
  await p.selectOption('[data-snap-diff-b]', { index: 1 });
  await expect(p.locator('[data-snap-compare]')).toBeEnabled();
  await p.click('[data-nav=highlights]');
  await expect(p.locator('main')).toContainText('Guardar en frases destacadas');
  await p.click('[data-go-manuscript]');
  await expect(p.locator('[data-add-ch]')).toBeVisible();
});
test('escaleta estrecha separa estados y acciones', async ({ page: p }, info) => {
  await p.setViewportSize({ width: 820, height: 600 });
  await p.click('[data-add-ch]');
  await p.click('[data-add-sc]');
  await p.click('[data-nav=chapters]');
  await p.click('[data-mode=outline]');
  const row = p.locator('tr[data-row]').first();
  await expect(row.locator('[data-column=Estado] select')).toBeVisible();
  await expect(row.locator('[data-column=Acciones]')).toContainText('Abrir');
  await expect(row.locator('[data-column=Acciones]')).toHaveCSS('position', 'static');
  await p.screenshot({ path: info.outputPath('escaleta.png') });
});
