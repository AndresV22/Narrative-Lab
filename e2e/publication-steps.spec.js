import { test, expect } from '@playwright/test';
test.beforeEach(async ({ page: p }) => {
  await p.goto('/');
  await p.click('[data-create-book]');
  await p.click('[data-save-meta]');
});
test('pasos de publicación mantienen el acceso a la vista previa', async ({ page: p }) => {
  await p.click('[data-nav=publication]');
  for (const step of ['content', 'paper', 'cover', 'metadata']) {
    await p.click('[data-step=' + step + ']');
    await expect(p.locator('[data-group=' + step + ']')).toHaveAttribute('open', '');
  }
  await p.click('[data-step=review]');
  await expect(p.locator('[data-page]')).toBeFocused();
});
