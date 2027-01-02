import { it, expect } from 'vitest';
import raw from '../../../docs/ejemplo-atlas-v11.json';
import previous from '../../../docs/ejemplo-mundos-v10.json';
import {
  parseAndValidate,
  buildExportPayload,
  mergeWorkspacesKeepBoth,
} from '../import-export-workspace.js';
import { createSnapshot } from '../models.js';
import { bookBackup, seriesBackup } from '../series.js';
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
