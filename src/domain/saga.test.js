import { it, expect } from 'vitest';
import { addMember, newSeries, separate, seriesBackup, bookBackup } from './series.js';
import {
  buildExportPayload,
  parseAndValidate,
  serializeWorkspace,
  mergeWorkspacesKeepBoth,
} from './import-export-workspace.js';
import { draftPlan, validatePlan, orderedSlots, validateUniverses, unlinkWork } from './saga.js';

const html = '<p><strong>Clara</strong> vuelve.</p><p>Fin.</p>';
function sample(schemaVersion = 7) {
  const raw = {
    schemaVersion,
    books: [
      { id: 'b', name: 'El faro', chapters: [{ id: 'a', scenes: [{ id: 'x', content: html }] }] },
    ],
  };
  return parseAndValidate(raw).workspace;
}
function round(ws) {
  const parsed = parseAndValidate(JSON.parse(serializeWorkspace(ws)));
  expect(parsed.ok, parsed.error).toBe(true);
  return parsed.workspace;
}
function saga() {
  const ws = sample(),
    s = newSeries('Las islas');
  ws.series.push(s);
  addMember(ws, s, ws.books[0]);
  s.members[0].protected = true;
  const p = (s.saga = draftPlan(s));
  p.slots.push({ id: 'next', bookId: null, workingTitle: 'La vuelta' });
  const origin = {
    slotId: p.slots[0].id,
    source: { bookId: 'b', kind: 'scene', chapterId: 'a', id: 'x' },
  };
  p.threads.push({
    id: 'q',
    kind: 'clue',
    title: 'Faro',
    status: 'resolved',
    origin,
    intended: { slotId: 'next' },
    resolution: { at: { slotId: origin.slotId }, text: 'Luz' },
  });
  ws.universes = [
    {
      id: 'u',
      name: 'Mar',
      works: [{ kind: 'series', id: s.id }],
      connections: [],
      identities: [],
    },
  ];
  return ws;
}
it.each([null, 1, 2, 3, 4, 5, 6, 7])('conserva HTML y referencias antiguas %s', (v) => {
  const ws = sample(v);
  expect(round(ws).books).toEqual(ws.books);
  expect(ws.books[0].chapters[0].scenes[0].content).toBe(html);
  expect(buildExportPayload(ws).schemaVersion).toBe(7);
  const s = newSeries('Mar');
  ws.series.push(s);
  addMember(ws, s, ws.books[0]);
  draftPlan(s);
  expect(round(ws).schemaVersion).toBe(8);
  expect(round(ws).series).toEqual(ws.series);
});
it('respalda y duplica sin compartir referencias entre sagas', () => {
  const ws = round(saga());
  expect(ws.schemaVersion).toBe(9);
  expect(round(seriesBackup(ws, ws.series[0])).universes).toBeUndefined();
  expect(round(bookBackup(ws.books[0])).schemaVersion).toBe(7);
  const both = round(mergeWorkspacesKeepBoth(ws, ws));
  const copy = both.series[1];
  expect(both.universes[1].works[0].id).toBe(copy.id);
  expect(copy.saga.threads[0].origin.source.bookId).toBe(both.books[1].id);
  separate(copy, both.books[1].id, both.books);
  expect(round(both).series[1].saga.threads[0].status).toBe('active');
  expect(both.series[0]).toEqual(ws.series[0]);
});
it('rechaza ciclos, referencias rotas y extensiones mal etiquetadas', () => {
  const ws = saga(),
    s = ws.series[0];
  expect(parseAndValidate({ ...ws, schemaVersion: 8 }).ok).toBe(false);
  const slot = s.saga.slots[1];
  slot.afterSlotId = 'next';
  expect(() => orderedSlots(s, s.saga)).toThrow();
  delete slot.afterSlotId;
  s.saga.threads[0].origin.source.id = 'roto';
  expect(() => validatePlan(s, ws.books)).toThrow();
});
it('valida derivados sin ciclos y conserva las obras al quitar conexiones', () => {
  const ws = saga(),
    u = ws.universes[0],
    other = newSeries('Eco');
  ws.series.push(other);
  u.works.push({ kind: 'series', id: other.id });
  const from = 'series:' + other.id,
    to = 'series:' + ws.series[0].id;
  u.connections.push({ id: 'd', kind: 'spinOffOf', from, to });
  expect(round(ws).universes).toEqual(ws.universes);
  u.connections.push({ id: 'r', kind: 'spinOffOf', from: to, to: from });
  expect(() => validateUniverses([u], ws.series, ws.books)).toThrow();
  unlinkWork(u, from);
  expect(u.connections).toEqual([]);
  expect(ws.series).toHaveLength(2);
});
