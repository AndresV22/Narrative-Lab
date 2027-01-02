import { test, expect } from '@playwright/test';
async function open(p) {
  await p.goto('/');
  await p.click('[data-act=app-settings]');
  await expect(p.getByText('Versión 1.10.2')).toBeVisible();
  const files = p.waitForEvent('filechooser');
  await p.click('[data-act=import-ws]');
  const book = {
    id: 'b',
    name: 'La isla',
    chapters: [
      {
        id: 'c',
        title: 'Puerto',
        scenes: [
          { id: 's', title: 'Niebla', content: '<p>Ventana, ventana, <b>ventana</b>  azul.</p>' },
        ],
      },
      ...Array.from({ length: 30 }, (_, i) => ({
        id: 'other' + i,
        title: 'Día ' + i,
        content: '<p>El barco pasa por la costa.</p>'.repeat(40),
      })),
    ],
  };
  await (
    await files
  ).setFiles({
    name: 'obra.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ schemaVersion: 7, books: [book] })),
  });
  await p.click('[data-imp=replace]');
  await p.click('[data-cf-ok]');
  await enter(p);
}
async function enter(p) {
  await p.click('[data-open-book=b]');
  await p.click('[data-nav=styleReview]');
}
test('selección, decisiones persistentes y restauración', async ({ page: p }) => {
  await open(p);
  const total = await p.locator('[data-category=repeat] strong').textContent();
  await p.click('[data-category=repeat]');
  await p.click('.nl-style [data-edit]');
  await expect.poll(() => p.evaluate(() => window.getSelection().toString())).toBe('ventana');
  await p.getByText('← Volver a revisión de estilo').click();
  await p.click('[data-intent]');
  await p.keyboard.press('ControlOrMeta+s');
  await expect(p.getByText('Al día', { exact: true })).toBeVisible();
  await p.reload();
  await enter(p);
  await p.click('[data-decisions]');
  await expect(p.locator('.nl-style article')).toContainText('Intencional');
  await p.click('.nl-style [data-restore]');
  await p.click('[data-tab=summary]');
  await expect(p.locator('[data-category=repeat] strong')).toHaveText(total);
});
test('vista previa y corrección conservan los estilos y el historial', async ({ page: p }) => {
  await open(p);
  await p.click('[data-category=spacing]');
  await p.click('.nl-style [data-preview]');
  await expect(p.locator('[data-change] blockquote')).toHaveText('Ventana, ventana, ventana azul.');
  await p.click('.nl-style [data-cancel]');
  await p.click('.nl-style [data-preview]');
  await p.click('.nl-style [data-apply]');
  await expect(p.locator('.nl-style section')).toContainText('No hay observaciones');
  await p.click('[data-tab=summary]');
  await p.click('[data-category=repeat]');
  await p.click('.nl-style [data-edit]');
  await expect(p.locator('[data-ed-scene] b')).toHaveText('ventana');
  await expect
    .poll(() => p.locator('[data-ed-scene]').textContent())
    .toBe('Ventana, ventana, ventana azul.');
  await p.click('[data-nav=snapshots]');
  await expect(p.locator('[data-snap-label-edit]').first()).toHaveValue('Antes de corregir estilo');
});
test('perfiles y expresiones del autor', async ({ page: p }) => {
  await open(p);
  await p.click('[data-tab=settings]');
  await p.fill('.nl-style [name=name]', 'Novela');
  await p.fill('.nl-style [name=custom]', 'azul');
  await p.getByText('Guardar como nuevo').click();
  await expect(p.locator('[data-category=custom] strong')).toHaveText('1');
  await p.click('[data-tab=settings]');
  await p.selectOption('[data-profile]', '0');
  await expect(p.locator('[data-category=custom] strong')).toHaveText('0');
});
test('configuración accesible con los cuatro temas en una ventana estrecha', async ({
  page: p,
}) => {
  await open(p);
  await p.click('[data-sidebar-collapse]');
  await p.setViewportSize({ width: 540, height: 760 });
  for (const theme of ['lino', 'brasas', 'salvia', 'grafito']) {
    await p.getByRole('button', { name: 'Cambiar tema' }).click();
    await p.click('#theme-picker [data-theme-id=' + theme + ']');
    await p.click('[data-tab=settings]');
    await expect(p.locator('.nl-style [name=custom]')).toBeVisible();
    expect(
      await p.locator('main').evaluate((el) => el.scrollWidth - el.clientWidth)
    ).toBeLessThanOrEqual(1);
  }
});
test('modelos, orientación y salto a la primera aparición', async ({ page: p }) => {
  await open(p);
  await p.click('[data-category=repeat]');
  await expect(p.locator('.nl-priority')).toHaveText('Recomendación');
  await expect(p.locator('[data-occurrence] option')).toHaveCount(3);
  await p.selectOption('.nl-style [aria-label=Prioridad]', 'Recomendación');
  await p.getByText('Ver todas las apariciones').click();
  await expect(p.locator('[data-match]')).toHaveCount(3);
  await p.click('[data-match="0"]');
  await p.click('.nl-style [data-edit]');
  await expect.poll(() => p.evaluate(() => window.getSelection().toString())).toBe('Ventana');
  await p.getByText('← Volver a revisión de estilo').click();
  await p.click('[data-criteria]');
  await expect(p.locator('[data-profile] option')).toHaveCount(5);
  await expect(p.locator('.nl-style [name=window]')).toHaveValue('150');
  await p.selectOption('[data-profile]', '1');
  await p.click('[data-tab=settings]');
  await expect(p.locator('.nl-style [name=sentence]')).toHaveValue('20');
  await expect(p.locator('[name=families]')).not.toBeChecked();
});

test('avisos solapados enlazan la aparición elegida entre categorías', async ({ page: p }) => {
  await open(p);
  await p.click('[data-tab=settings]');
  await p.fill('.nl-style [name=name]', 'Ecos');
  await p.fill('.nl-style [name=custom]', 'ventana');
  await p.getByText('Guardar como nuevo').click();
  await p.click('[data-category=custom]');
  await p.getByText(/Otros avisos en el mismo pasaje/).click();
  await p.locator('[data-related]').filter({ hasText: /repet/i }).first().click();
  await expect(p.locator('[data-occurrence]')).toHaveValue('0');
  await p.selectOption('[data-occurrence]', '1');
  await expect(p.locator('[data-related]')).toHaveCount(1);
});
