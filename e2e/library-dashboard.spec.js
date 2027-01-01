import { test, expect } from '@playwright/test';
import { importBooks } from './import-books.js';

test('reparto de palabras con varios libros, uno solo con texto y sin datos', async ({ page }) => {
  await importBooks(
    page,
    [225, 75, 0].map((words, i) => ({
      id: 'b' + i,
      name: 'Libro ' + i,
      chapters: [{ id: 'c' + i, content: '<p>' + 'mar '.repeat(words) + '</p>' }],
    }))
  );
  const panel = page.getByRole('heading', { name: /Reparto de palabras/ }).locator('..');
  const ring = panel.locator('svg');
  // Comprobar los cuatro cuadrantes pintados, incluso si el SVG ocupa espacio pero está vacío.
  async function quadrants() {
    await ring.scrollIntoViewIfNeeded();
    return ring.evaluate((svg) => {
      const { x, y, width, height } = svg.getBoundingClientRect();
      return [1, 3, 5, 7].map((i) => {
        const angle = (i * Math.PI) / 4;
        const el = document.elementFromPoint(
          x + width * (0.5 + 0.31 * Math.cos(angle)),
          y + height * (0.5 + 0.31 * Math.sin(angle))
        );
        if (el?.ownerSVGElement !== svg) return null;
        const style = getComputedStyle(el);
        return style.fill === 'none' ? style.stroke : style.fill;
      });
    });
  }
  await expect(panel).toContainText('225 (75%)');
  const split = await quadrants();
  expect(split).not.toContain(null);
  expect(new Set(split).size).toBe(2);
  await page.check('[data-dash-mode=subset]');
  await page.uncheck('[data-dash-book=b1]');
  await expect(panel).toContainText('225 (100%)');
  const full = await quadrants();
  expect(full).not.toContain(null);
  expect(new Set(full).size).toBe(1);
  for (const width of [1024, 390]) {
    await page.setViewportSize({ width, height: 680 });
    const title = panel.getByText('Libro 0');
    await expect
      .poll(() => title.evaluate((el) => el.clientWidth >= el.scrollWidth && el.clientWidth > 36))
      .toBe(true);
    expect(await panel.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThan(2);
  }
  await page.uncheck('[data-dash-book=b0]');
  await expect(panel).toContainText('Sin datos para el gráfico circular');
  await expect(ring).toHaveCount(0);
});
