import { it, expect } from 'vitest';
import { readerProjection, approval, currentApproval } from './saga-reader.js';
import fixture from '../../docs/ejemplo-saga-v9.json';

function example() {
  const {
    books,
    series: [s],
  } = structuredClone(fixture);
  return { s, books: books.slice(0, 3), plan: s.saga };
}

it('solo invalida versiones afectadas por el cambio de publicación, incluso con una precuela', () => {
  const ctx = example();
  const { orders } = ctx.s;
  const stale = () => ctx.plan.readerEntries.filter((r) => !currentApproval(ctx, r));
  const before = readerProjection(ctx, orders.publication[1]);
  orders.chronological.reverse();
  orders.recommended.reverse();
  expect(readerProjection(ctx, orders.publication[1])).toEqual(before);
  expect(stale()).toHaveLength(0);
  const [first, second, third] = orders.publication;
  orders.publication = [first, third, second];
  expect(stale()).toEqual(ctx.plan.readerEntries.filter((r) => r.visibleFromBookId !== first));
  const initial = readerProjection(ctx, first).entries;
  expect(readerProjection(ctx, third).entries).toEqual(initial);
  // Al llegar a la nueva versión pendiente, tampoco se debe recuperar la antigua de Clara.
  expect(initial).toContainEqual(expect.objectContaining({ text: 'Aprendiz en Puerto Gris.' }));
  expect(readerProjection(ctx, second).entries).toEqual(
    initial.filter((e) => e.kind !== 'character')
  );
});

it('retira cada redacción modificada hasta su nueva aprobación y respeta la entrega de origen', () => {
  const ctx = example();
  const { s, plan, books } = ctx;
  const [first, second] = s.orders.publication;
  const scene = plan.readerEntries.find(
    (r) => r.target.kind === 'scene' && r.target.bookId === second
  );
  expect(approval(ctx, scene.target, first)).toBeNull();
  books[1].chapters[0].scenes[0].content = '<p>Texto privado nuevo</p>';
  plan.slots[0].objective = 'Objetivo privado nuevo';
  plan.threads[0].payoff = 'Resolución privada nueva';
  plan.premise = 'Trama privada nueva';
  const stale = plan.readerEntries.filter((r) => !currentApproval(ctx, r));
  expect(stale.map((r) => r.target.kind).sort()).toEqual(['premise', 'scene', 'slot', 'thread']);
  const visible = () => readerProjection(ctx, second).entries;
  for (const r of stale)
    expect(visible().some((e) => e.text === r.text && e.kind === r.target.kind)).toBe(false);
  scene.text = 'Una carta llegó al faro.';
  Object.assign(scene, approval(ctx, scene.target, second));
  expect(visible()).toContainEqual(expect.objectContaining({ text: scene.text }));
  expect(JSON.stringify(visible())).not.toMatch(/privad[ao] nuev/);
  expect(readerProjection(ctx, first).entries.some((e) => e.text === scene.text)).toBe(false);
});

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
