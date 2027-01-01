import { it, expect } from 'vitest';
import { metrics, searchIndex } from './saga-insights.js';
import { createEmptyBook, createChapter, createScene } from '../domain/models.js';
it('pondera por metas, separa el material privado y deduplica sesiones', () => {
  const book = (wordGoal) =>
    createEmptyBook({
      wordGoal,
      writingPlan: {
        sessions: [
          { id: 'x', ms: 500 },
          { id: 'x', ms: 500 },
        ],
      },
      notes: [{ title: 'Faro', content: 'La brújula' }],
      chapters: [
        createChapter({ content: '<p>Una luz</p>', scenes: [createScene({ content: 'Una luz' })] }),
      ],
    });
  const ctx = {
    books: [book(10), book(30), book(0)],
    s: { notes: [], rules: [], catalog: [] },
    index: { find: () => null },
  };
  expect(metrics(ctx)).toMatchObject({ total: 12, ms: 1500, progress: 20 });
  expect(metrics(ctx).rows[0].pace).toBe(2);
  expect(searchIndex(ctx)('BRUJULA', 'note')).toHaveLength(3);
  ctx.reader = { books: [{ name: 'Libro 1' }], entries: [] };
  expect(metrics(ctx).total).toBe(0);
  expect(searchIndex(ctx)('brujula')).toHaveLength(0);
});
