import { it, expect } from 'vitest';
import { parseAndValidate, serializeWorkspace } from './import-export-workspace.js';
import { addMember, newSeries, syncCatalog } from './series.js';
import { catalogIndex, candidates, resolveMatch, reuse, setShared, withdraw } from './catalog.js';
function setup() {
  const ws = parseAndValidate({
    books: ['a', 'b', 'c'].map((id, i) => ({
      id,
      name: id,
      characters: i < 2 ? [{ id: 'p', name: 'Clara', age: String(21 + i) }] : [],
      places: [{ id: 'l', name: id }],
      storyObjects: [{ id: 'o', title: 'Reloj ' + id, ownerId: 'p' }],
    })),
  }).workspace;
  const s = newSeries('Las islas');
  ws.series.push(s);
  for (const b of ws.books) addMember(ws, s, b);
  const index = () => catalogIndex(s, syncCatalog(s, ws.books));
  return { ws, s, index };
}
it('mantiene separados homónimos hasta confirmar y nunca cambia un libro protegido', () => {
  const { ws, s, index } = setup();
  const [a, b] = candidates(s, index().list)[0];
  resolveMatch(s, a, b, true);
  const e = index().byId.get(a.id);
  expect(e.rows.map((r) => r.item.age)).toEqual(['21', '22']);
  s.members[0].protected = true;
  setShared(s, e, { name: 'Lucía' }, ['a', 'b']);
  expect(ws.books[0].characters[0].name).toBe('Clara');
  expect(ws.books[1].characters[0].name).toBe('Lucía');
  expect(index().edges).toHaveLength(2);
  const c = reuse(s, index(), e, ws.books[2]);
  expect(c.id).not.toBe('p');
  expect(c.name).toBe('Lucía');
  withdraw(s, e.rows[1].link);
  expect(index().byId.get(a.id).rows).toHaveLength(2);
  expect(ws.books[1].characters).toHaveLength(1);
  const saved = parseAndValidate(JSON.parse(serializeWorkspace(ws))).workspace;
  const copy = saved.series[0];
  const restored = catalogIndex(copy, syncCatalog(copy, saved.books));
  const prior = reuse(copy, restored, restored.byId.get(a.id), saved.books[1]);
  expect(prior.age).toBe('22');
  expect(saved.books[1].characters).toHaveLength(1);
  expect(copy.excludedRefs).toEqual([]);
  expect(parseAndValidate(JSON.parse(serializeWorkspace(saved))).ok).toBe(true);
});
it('recuerda la decisión de no fusionar y rechaza destinos con ficha previa', () => {
  const { s, index, ws } = setup();
  const [a, b] = candidates(s, index().list)[0];
  resolveMatch(s, a, b, false);
  expect(candidates(s, index().list)).toEqual([]);
  expect(() => reuse(s, index(), a, ws.books[0])).toThrow();
});
