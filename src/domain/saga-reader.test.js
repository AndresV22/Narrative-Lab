import { it, expect } from 'vitest';
import { readerProjection, approval } from './saga-reader.js';
it('aplica el corte inclusivo y retira una versión si cambia su fuente o su orden', () => {
  const target = { kind: 'premise' },
    ctx = {
      s: { orders: { publication: ['b', 'c'] } },
      plan: { premise: 'secreto privado', readerEntries: [] },
    };
  for (const id of ['b', 'c'])
    ctx.plan.readerEntries.push({
      target,
      title: 'Resumen',
      field: 'pista',
      visibleFromBookId: id,
      text: id === 'b' ? 'Luz' : 'Secreto futuro',
      ...approval(ctx, target, id),
    });
  const first = readerProjection(ctx, 'b');
  expect(first.entries[0].text).toBe('Luz');
  expect(JSON.stringify(first)).not.toMatch(/privado|futuro/);
  expect(readerProjection(ctx, 'c').entries.map((e) => e.text)).toEqual(['Secreto futuro']);
  expect(readerProjection(ctx, 'x').entries).toEqual([]);
  ctx.s.orders.publication.reverse();
  expect(readerProjection(ctx, 'b').entries).toEqual([]);
  ctx.s.orders.publication.reverse();
  ctx.plan.premise = 'otro';
  expect(readerProjection(ctx, 'b').entries).toEqual([]);
});
