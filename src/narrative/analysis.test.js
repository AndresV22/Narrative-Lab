import { describe, it, expect } from 'vitest';
import { detectNarrativeIssues, getTimelineConflicts } from './analysis.js';

describe('getTimelineConflicts', () => {
  it('avisa si un evento posterior en la línea tiene fecha calendario anterior', () => {
    const book = {
      events: [
        { id: 'a', title: 'Presente', dateLabel: '01/01/2020', sortKey: 0, content: '' },
        { id: 'b', title: 'Pasado', dateLabel: '01/01/2019', sortKey: 1, content: '' },
      ],
    };
    const c = getTimelineConflicts(/** @type {import('../core/types.js').Book} */ (book));
    expect(c.some((x) => x.code === 'event_date_order_mismatch')).toBe(true);
  });

  it('no avisa si las fechas van en orden no decreciente', () => {
    const book = {
      events: [
        { id: 'a', title: 'A', dateLabel: '01/01/2019', sortKey: 0, content: '' },
        { id: 'b', title: 'B', dateLabel: '01/01/2020', sortKey: 1, content: '' },
      ],
    };
    const c = getTimelineConflicts(/** @type {import('../core/types.js').Book} */ (book));
    expect(c.some((x) => x.code === 'event_date_order_mismatch')).toBe(false);
  });

  it('ignora pares con etiquetas no numéricas DD/MM/AAAA', () => {
    const book = {
      events: [
        { id: 'a', title: 'A', dateLabel: 'Era antigua', sortKey: 0, content: '' },
        { id: 'b', title: 'B', dateLabel: '01/01/2020', sortKey: 1, content: '' },
      ],
    };
    const c = getTimelineConflicts(/** @type {import('../core/types.js').Book} */ (book));
    expect(c.some((x) => x.code === 'event_date_order_mismatch')).toBe(false);
  });
});

it('reconoce personajes y tramas conectados a eventos o lugares aunque se oculten en el grafo', () => {
  const issues = detectNarrativeIssues({
    characters: [{ id: 'a' }, { id: 'b' }, { id: 'c' }],
    plots: [{ id: 'p' }],
    events: [{ id: 'e' }],
    places: [{ id: 'l' }],
    relationships: [
      {
        type: 'character_event',
        from: { kind: 'character', id: 'a' },
        to: { kind: 'event', id: 'e' },
      },
      {
        type: 'place_character',
        from: { kind: 'place', id: 'l' },
        to: { kind: 'character', id: 'b' },
        disabled: true,
      },
      { type: 'place_plot', from: { kind: 'place', id: 'l' }, to: { kind: 'plot', id: 'p' } },
    ],
  });
  expect(issues.map((i) => i.code)).toEqual(['character_no_links']);
  expect(issues[0].characterId).toBe('c');
});

it('detecta una inversión aunque haya una etiqueta libre entre fechas comparables', () => {
  const events = ['22/05/1990', 'Invierno', '1990-05-12'].map((dateLabel, sortKey) => ({
    id: String(sortKey), dateLabel, sortKey,
  }));
  expect(getTimelineConflicts({ events })).toMatchObject([
    { code: 'event_date_order_mismatch', eventId: '2' },
  ]);
});
