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

test('Manual y acciones de biblioteca comparten tamaño, iconos y alineación', async ({ page }) => {
  await page.goto('/');
  const actions = page.locator('.nl-library-footer button');
  await expect(actions).toHaveCount(5);
  await expect(actions.locator('i')).toHaveCount(5);
  const styles = await actions.evaluateAll((buttons) =>
    buttons.map((b) => {
      const s = getComputedStyle(b);
      return [
        s.fontSize,
        s.lineHeight,
        b.querySelector('span').getBoundingClientRect().left,
        b.getBoundingClientRect().height,
      ].join('/');
    })
  );
  expect(new Set(styles).size).toBe(1);
  await page.click('[data-sidebar-collapse]');
  await expect(actions.locator('span:visible')).toHaveCount(0);
  await page.getByRole('button', { name: 'Manual de usuario' }).click();
  await expect(page.locator('.nl-manual')).toBeVisible();
});

test('descartar el aviso, quitar accesos con el grupo plegado y conservar el logo', async ({
  page: p,
}) => {
  await p.goto('/');
  await p.click('[data-create-book]');
  await p.click('[data-save-meta]');
  await p.click('[data-dismiss-reminder]');
  expect(await p.evaluate(() => localStorage.getItem('nl_last_export_iso'))).toBeNull();
  await p.click('[aria-label="Fijar Publicación"]');
  await p.click('[aria-label="Desfijar Publicación"]');
  await expect(p.locator('.nl-pinned button')).toHaveCount(0);
  await p.click('[aria-label="Fijar Exportar libro"]');
  await p.locator('.nl-nav-group summary').filter({ hasText: 'Publicación' }).click();
  await p.click('[aria-label="Quitar acceso a Exportar libro"]');
  await p.reload();
  await expect(p.locator('.nl-reminder')).toHaveCount(0);
  await p.click('[data-lib-open]');
  await expect(p.locator('.nl-pinned button')).toHaveCount(0);
  await p.setViewportSize({ width: 375, height: 600 });
  await expect(p.locator('header .fa-book-open').first()).toBeInViewport();
  await expect(p.locator('header [data-action=toggle-right]')).toBeInViewport();
  await p.click('[data-sidebar-expand]');
  expect(await p.locator('[data-sidebar-nav]').evaluate((n) => n.clientHeight)).toBeGreaterThan(
    310
  );
});
