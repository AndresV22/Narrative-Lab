import { it, expect } from 'vitest';
import {
  addMember,
  newSeries,
  move,
  separate,
  syncCatalog,
  bookBackup,
  seriesBackup,
} from './series.js';
import {
  parseAndValidate,
  serializeWorkspace,
  mergeWorkspaces,
  mergeWorkspacesKeepBoth,
} from './import-export-workspace.js';
import { createSnapshot } from './models.js';
const round = (ws) => parseAndValidate(JSON.parse(serializeWorkspace(ws))).workspace;
function example() {
  const ws = parseAndValidate({
    schemaVersion: 6,
    books: ['A', 'B', 'C'].map((id) => ({
      id,
      name: id,
      characters: [{ id: 'p', name: 'Clara' }],
      chapters: [{ id: 'c', scenes: [{ id: 's', content: '<p>Mar</p>' }] }],
    })),
  }).workspace;
  const s = newSeries('Islas');
  ws.series.push(s);
  for (const b of ws.books.slice(0, 2)) addMember(ws, s, b);
  return { ws, s };
}
it('conserva libros anteriores independientes y sus campos al pasar por una serie', () => {
  const { ws, s } = example();
  expect(s.catalog).toHaveLength(2);
  expect(round(ws)).toEqual({ ...ws, schemaVersion: 8 });
  expect(round(seriesBackup(ws, s)).books).toEqual(ws.books.slice(0, 2));
  move(s, 'chronological', 0, 1);
  expect(s.orders.publication).toEqual(['A', 'B']);
  expect(s.orders.chronological).toEqual(['B', 'A']);
  expect(() => addMember(ws, s, ws.books[0])).toThrow();
  separate(s, 'A');
  expect(s.catalog).toHaveLength(2);
  expect(s.links).toHaveLength(1);
  expect(round(ws).books).toEqual(ws.books);
});
it('no modifica el original al crear una copia v7 y conserva los datos v8', () => {
  const { ws } = example();
  ws.books[0].characters[0].occupation = 'Piloto';
  ws.books[0].events.push({
    id: 'ev',
    title: 'Luz',
    precision: 'approximate',
    characterIds: ['p'],
  });
  ws.books[0].snapshots.push(createSnapshot('Antes', structuredClone(ws.books[0])));
  const copy = round(bookBackup(ws.books[0]));
  expect(copy.books[0].notes[0].content).toContain('Personajes · Clara');
  expect(copy.books[0].snapshots[0].payload.notes[0].content).toContain('Precisión · Aproximada');
  expect(copy.schemaVersion).toBe(7);
  expect(copy.books[0].notes[0].content).toContain('Piloto');
  expect(round(ws).books[0].characters[0].occupation).toBe('Piloto');
  expect(round(ws).books[0].events[0].characterIds).toEqual(['p']);
});
it('reasigna referencias de las copias y protege los vínculos al fusionar', () => {
  const { ws, s } = example();
  ws.books[0].snapshots.push(createSnapshot('Antes', ws.books[0]));
  s.catalog[0].sources = [{ origin: { bookId: 'A', label: 'A' } }];
  s.members[0].protected = true;
  expect(() => mergeWorkspaces(ws, ws)).toThrow();
  const copy = round(mergeWorkspacesKeepBoth(ws, ws));
  const id = copy.books[3].id;
  expect(copy.series[1].id).not.toBe(s.id);
  expect(copy.series[1].orders.publication[0]).toBe(id);
  expect(copy.series[1].links[0].local.bookId).toBe(id);
  expect(copy.books[3].snapshots[0].payload.id).toBe(id);
  expect(copy.series[1].catalog[0].sources[0].origin.bookId).toBe(id);
  expect(s.orders.publication[0]).toBe('A');
});
it('detecta referencias rotas e indexa altas y bajas sin leer las escenas', () => {
  const { ws, s } = example();
  ws.schemaVersion = 8;
  ws.books[0].characters = [];
  expect(parseAndValidate(ws).ok).toBe(false);
  syncCatalog(s, ws.books);
  expect(s.links).toHaveLength(1);
  expect(parseAndValidate(ws).ok).toBe(true);
  s.orders.publication.push('A');
  expect(parseAndValidate(ws).ok).toBe(false);
});
it('el catálogo conserva el calendario de la serie y no accede al manuscrito', () => {
  const { ws, s } = example();
  ws.books[0].storyCalendar = { name: 'Mar', months: [{ name: 'Bruma', days: 30 }] };
  ws.books[2].storyCalendar = { name: 'Otro', months: [{ name: 'Sol', days: 7 }] };
  for (const b of ws.books)
    Object.defineProperty(b, 'chapters', {
      get() {
        throw Error('Lectura de manuscrito');
      },
    });
  syncCatalog(s, ws.books);
  syncCatalog(s, ws.books);
  expect(s.calendars.map((c) => c.name)).toEqual(['Mar']);
});
