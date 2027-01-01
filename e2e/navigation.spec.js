import { test, expect } from '@playwright/test';
test('atajos disponibles con grupos plegados y búsqueda con ejemplo', async ({ page: p }) => {
  await p.goto('/');
  await p.click('[data-create-book]');
  await p.click('[data-save-meta]');
  await p.click('[aria-label="Fijar Notas"]');
  await p.locator('summary').filter({ hasText: 'Recursos' }).first().click();
  await p.click('.nl-pinned button');
  await expect(p.locator('[data-add-note]')).toBeVisible();
  await expect(p.locator('[data-nav=notes]')).toBeHidden();
  await p.click('[data-action=search]');
  await expect(p.locator('[data-modal-host] [data-results]')).toContainText('Mara');
  await p.fill('[data-q]', 'inexistente');
  await expect(p.locator('[data-modal-host] [data-results]')).toContainText('Sin resultados');
});
