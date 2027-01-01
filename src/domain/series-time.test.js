import { it, expect } from 'vitest';
import { timeline, overlaps, equivalence } from './series-time.js';
import { newSeries } from './series.js';
const cal = { name: 'Islas', months: [{ name: 'Bruma', days: 12 }] };
it('solo alinea calendarios con equivalencias y horas precisas, ordena y filtra', () => {
  const s = newSeries('Mar'),
    books = [{ id: 'a', storyCalendar: cal }, { id: 'b' }];
  s.orders.recommended = ['b', 'a'];
  const list = ['3 Bruma 12', '12/10/1986', '12/10/1986', 'Invierno'].map((dateLabel, i) => ({
    id: 'e' + i,
    kind: 'event',
    rows: [
      {
        book: books[i ? 1 : 0],
        item: { dateLabel, startTime: '21:00', precision: i === 2 ? 'approximate' : 'exact' },
      },
    ],
  }));
  const index = { list, edges: [{ a: list[0], b: { id: 'c', kind: 'character' } }] };
  const rows = () => timeline(s, index, books);
  expect(rows().at(-1).day).toBe(Infinity);
  expect(rows()[1].from).toBe(null);
  expect(overlaps(rows()[0], rows()[2])).toBe(false);
  expect(() => equivalence(s.calendars[0], '13 Bruma 12', '12/10/1986')).toThrow();
  s.equivalences.push(equivalence(s.calendars[0], '3 Bruma 12', '12/10/1986'));
  const aligned = rows();
  expect(overlaps(aligned[0], aligned[1])).toBe(true);
  expect(overlaps(aligned[0], aligned[2])).toBe(false);
  expect(timeline(s, index, books, { character: 'c' })).toHaveLength(1);
  expect(timeline(s, index, books, { source: 'b' })).toHaveLength(3);
  expect(timeline(s, index, books, { mode: 'narrative' })[0].source.book.id).toBe('b');
});
