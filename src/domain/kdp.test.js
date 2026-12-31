import { it, expect } from 'vitest';
import { dimensions, paperErrors } from './kdp.js';
const p = {
  binding: 'soft',
  size: '6x9',
  paper: 'white',
  autoGutter: true,
  inner: 10,
  outer: 10,
  top: 10,
  bottom: 10,
};
it('calcula sangrado exterior, páginas pares y cubierta completa', () => {
  expect(dimensions({ ...p, bleed: true }, 199)).toMatchObject({
    width: 155.575,
    height: 234.95,
    inner: 12.7,
    count: 200,
    coverHeight: 234.95,
  });
  expect(dimensions(p, 200).coverWidth).toBeCloseTo((12.25 + 0.4504) * 25.4);
  expect([150, 151, 301, 501, 701].map((n) => dimensions(p, n).gutter)).toEqual([
    9.6, 12.7, 15.9, 19.1, 22.3,
  ]);
});
it('comprueba límites según encuadernación, tinta y márgenes', () => {
  expect(dimensions({ ...p, paper: 'cream' }).max).toBe(776);
  expect(dimensions({ ...p, paper: 'standard' }).min).toBe(72);
  const hard = { ...p, binding: 'hard', size: '5x8' };
  expect(dimensions(hard)).toMatchObject({ min: 75, max: 550 });
  expect(paperErrors(hard, dimensions(hard))).toHaveLength(1);
  expect(paperErrors(p, dimensions({ ...p, autoGutter: false }, 400))).toHaveLength(1);
});
