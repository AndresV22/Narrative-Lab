import { it, expect } from 'vitest';
import raw from '../../../docs/ejemplo-atlas-v11.json';
import previous from '../../../docs/ejemplo-mundos-v10.json';
import {
  parseAndValidate,
  buildExportPayload,
  mergeWorkspacesKeepBoth,
} from '../import-export-workspace.js';
import { readerProjection } from '../saga-reader.js';
import { sagaDocument } from '../../narrative/saga-documents.js';
import { recordsForSearch } from '../../narrative/saga-insights.js';
import { equivalence, overlaps } from '../series-time.js';
import { duplicate, moveScenes, mergeNext, restructure } from '../structure.js';
import { convert } from './model.js';
import { createSnapshot } from '../models.js';
import { bookBackup, seriesBackup, separate } from '../series.js';
import { prepareShare } from './share.js';
import { usage, atlasPosition } from './atlas.js';
const read = (value = raw) => {
  const r = parseAndValidate(JSON.parse(JSON.stringify(value)));
  expect(r.error).toBeUndefined();
  return r.workspace;
};
it('abre y reexporta todos los campos de v10 y v11 dos veces', () => {
  for (const sample of [previous, raw]) {
    const base = read(sample);
    const payload = buildExportPayload(read(buildExportPayload(base)));
    expect(payload.schemaVersion).toBe(sample.schemaVersion);
    expect(read(payload)).toEqual(base);
    expect(read(seriesBackup(base, base.series[0])).series[0]).toEqual(base.series[0]);
    expect(bookBackup(base.books[1]).schemaVersion).toBe(10);
    expect(read(seriesBackup(base, base.series[0], true)).books.map((b) => b.chapters)).toEqual(
      base.books.slice(0, 3).map((b) => b.chapters)
    );
  }
  expect(parseAndValidate({ ...raw, schemaVersion: 10 }).error).toBeTruthy();
});
it('mantiene la independencia de cartas, eras y lugares al copiar', () => {
  const original = read(),
    copy = read(mergeWorkspacesKeepBoth(read(), read()));
  const w = copy.series[2].world;
  expect(w).toEqual({ ...original.series[0].world, bindings: w.bindings });
  w.entries.find((e) => e.kind === 'atlasMap').details.pins[0].x = 0;
  expect(copy.series[0]).toEqual(original.series[0]);
  expect(
    copy.series[2].world.bindings.every((r) => copy.books.slice(5).some((b) => b.id === r.bookId))
  ).toBe(true);
});
it('comparte dependencias, conserva el libro protegido y detecta atlas en instantáneas', () => {
  const {
      series: [s],
      books,
    } = read(),
    b = books[1],
    before = structuredClone(books[0]);
  for (const id of ['alba', 'carta', 'fundacion', 'ael', 'canto'])
    prepareShare(s, books, id, [b.id, books[0].id]).apply();
  expect(books[0]).toEqual(before);
  expect(read(bookBackup(b)).books[0]).toEqual(b);
  expect(b.world.geography.length).toBeGreaterThan(2);
  for (const pin of b.world.entries.find((e) => e.kind === 'atlasMap').details.pins) {
    expect(b.world.geography.map((g) => g.place)).toContainEqual(pin.place);
  }
  expect(b.world.history).toHaveLength(1);
  const snap = createSnapshot('Mapa', b);
  b.snapshots = [snap];
  delete b.world;
  expect(read(bookBackup(b)).schemaVersion).toBe(11);
  expect(read(bookBackup(b, true)).books[0].snapshots[0].payload.world).toBeUndefined();
});
it('rechaza datos inválidos sin modificar el original', () => {
  const cases = [
    (w) => (w.geography[0].parent = w.geography[1].place),
    (w) => (w.history[1].era = w.history[0].era),
    (_, d) => (d('carta').pins[0].x = 1.1),
    (_, d) => (d('carta').imageDataUrl = 'https://invalid'),
    (_, d) => (d('carta').imageDataUrl = d('carta').imageDataUrl.slice(0, 100)),
    (_, d) => (d('carta').width = 1),
    (_, d) => (d('carta').height = 24000001),
    (_, d) => (d('canto').rules[0].limit = -1),
    (_, d) => (d('alba').species.id = 'tal'),
    (_, d) => (d('ael').language.id = 'no-existe'),
    (_, d) => (d('luces').endDate = '01/01/1800'),
  ];
  for (const change of cases) {
    const data = JSON.parse(JSON.stringify(raw)),
      w = data.series[0].world;
    change(w, (id) => w.entries.find((e) => e.id === id).details);
    expect(parseAndValidate(data).error, String(change)).toBeTruthy();
  }
});
it('separa costes y periodos y evita inferir una hora', () => {
  const rules = read()
    .series[0].world.entries.filter((e) => e.kind === 'system')
    .map((e) => e.details.rules[0]);
  expect(usage(rules[0], 3)).toEqual({ cost: 6, allowed: true });
  expect(usage(rules[0], 4)).toEqual({ cost: 8, allowed: false });
  expect(usage(rules[1], 7)).toEqual({ cost: 21, allowed: false });
  for (const n of [0, -1, NaN, 1.5]) expect(usage(rules[0], n)).toBeNull();
  expect(atlasPosition({ dateLabel: '01/01/1986' }, {}).from).toBeNull();
});

it('separa los calendarios y solo reconoce simultaneidad con hora y equivalencia', () => {
  const cal = { id: 'bruma', name: 'Islas', months: [{ name: 'Bruma', days: 12 }] };
  const owner = { calendars: [cal], equivalences: [] };
  const event = {
    calendarId: cal.id,
    dateLabel: '3 Bruma 12',
    startTime: '21:00',
    precision: 'exact',
  };
  const civil = atlasPosition({ dateLabel: '12/10/1986', startTime: '21:00' }, owner);
  expect(atlasPosition(event, owner).group).not.toBe(civil.group);
  owner.equivalences.push(equivalence(cal, event.dateLabel, '12/10/1986'));
  expect(overlaps(atlasPosition(event, owner), civil)).toBe(true);
  for (const patch of [{ startTime: '' }, { precision: 'approximate' }, { precision: 'unknown' }])
    expect(overlaps(atlasPosition({ ...event, ...patch }, owner), civil)).toBe(false);
});
it('mantiene el texto completo y los destinos entre cada movimiento y al fusionar', () => {
  const b = read().books[1];
  const original = b.chapters[0].scenes[1].content;
  const id = restructure(b, 'Duplicar', (d) => duplicate(d, 'muelle'));
  for (const before of ['luz', undefined]) {
    restructure(b, 'Mover', (d) => moveScenes(d, [id], 'cap', before));
    const saved = read(bookBackup(b)).books[0];
    expect(saved.world.mentions).toHaveLength(6);
    for (const sceneId of [id, 'muelle']) {
      expect(saved.chapters[0].scenes.find((s) => s.id === sceneId).content).toEqual(original);
      expect(
        saved.world.mentions.filter((m) => m.source.id === sceneId && m.state === 'active')
      ).toHaveLength(3);
    }
  }
  restructure(b, 'Fusionar', (d) => mergeNext(d, 'muelle'));
  const saved = read(bookBackup(b)).books[0];
  expect(
    saved.world.mentions.filter((m) => m.source.id === 'muelle' && m.state === 'active')
  ).toHaveLength(6);
  expect(saved.chapters[0].scenes[1].content).toBe(original + original);
});
it('preserva capítulos y formato de cada instantánea en las dos copias compatibles', () => {
  const w = read(),
    s = w.series[0],
    b = w.books[1];
  const native = structuredClone(b.characters),
    chapters = structuredClone(b.chapters);
  prepareShare(s, w.books, 'cent', [b.id]).apply();
  const [a, c] = b.world.entries.filter((e) => e.measure).map((e) => e.measure);
  expect(convert('3', a, c)).toBe('36');
  prepareShare(s, w.books, 'carta', [b.id]).apply();
  expect(b.characters).toEqual(native);
  expect(b.chapters).toEqual(chapters);
  for (const book of w.books.slice(0, 3)) book.snapshots.push(createSnapshot('Antes', book));
  for (const backup of [bookBackup(b, true), seriesBackup(w, s, true)]) {
    const recovered = read(buildExportPayload(read(backup)));
    for (const book of recovered.books) {
      const original = w.books.find((x) => x.id === book.id);
      expect(book.world).toBeUndefined();
      expect(book.chapters).toEqual(original.chapters);
      expect(book.snapshots.map((x) => x.payload.chapters)).toEqual(
        original.snapshots.map((x) => x.payload.chapters)
      );
      for (const snap of book.snapshots) expect(snap.payload.world).toBeUndefined();
    }
  }
});

it('mantiene las conexiones de la copia al mover lugares, editar reglas y separar una entrega', () => {
  const base = read();
  const ws = read(mergeWorkspacesKeepBoth(read(), read()));
  const s = ws.series[2],
    w = s.world,
    book = ws.books[6];
  const entry = (id) => w.entries.find((e) => e.id === id);
  entry('garza').title = 'Garza de copia';
  entry('canto').details.rules[0].cost = 17;
  w.geography.find((g) => g.place.id === 'bosque').parent = { kind: 'entry', id: 'sur' };
  expect(read(buildExportPayload(ws)).series[2]).toEqual(s);
  expect(ws.series[0]).toEqual(base.series[0]);
  prepareShare(s, ws.books, 'carta', [book.id]).apply();
  prepareShare(s, ws.books, 'canto', [book.id]).apply();
  const before = structuredClone(book);
  separate(s, book.id, ws.books);
  expect(read(bookBackup(book)).books[0]).toEqual(before);
  expect(ws.books.slice(0, 5)).toEqual(base.books);
  expect(ws.series[0]).toEqual(base.series[0]);
});

it('excluye el atlas de búsquedas, contenidos y metadatos en cada límite de lector', () => {
  const ws = read();
  const s = ws.series[0];
  const ctx = { s, books: ws.books.slice(0, 3), plan: s.saga };
  const word = s.world.entries.find((e) => e.id === 'alun');
  word.summary = 'Identificador privado de la marea';
  expect(recordsForSearch(ctx).some((row) => row.text.includes(word.summary))).toBe(true);
  const clean = structuredClone(ctx);
  delete clean.s.world;
  for (const b of clean.books) delete b.world;
  for (const [i, id] of s.orders.publication.entries()) {
    const limited = (source) => ({
      ...source,
      reader: readerProjection(source, id),
      audience: 'Hasta el libro ' + (i + 1),
    });
    const view = limited(ctx),
      reference = limited(clean);
    expect(view.reader.entries.length).toBeGreaterThan(0);
    expect(view.reader).toEqual(reference.reader);
    expect(recordsForSearch(view)).toEqual(recordsForSearch(reference));
    for (const kind of ['one', 'all', 'bible', 'timeline']) {
      const result = sagaDocument(view, kind, 0, 'direct');
      expect(result).toEqual(sagaDocument(reference, kind, 0, 'direct'));
      expect(JSON.stringify(result)).not.toMatch(
        /Identificador privado|data:image|Navegante|Alún|Aël/
      );
    }
    expect(() => sagaDocument(view, 'report', 0, 'direct')).toThrow(/privado/);
  }
});
