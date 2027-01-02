import { it, expect } from 'vitest';
import fixture from '../../../docs/ejemplo-mundos-v10.json';
import old from '../../../docs/ejemplo-saga-v9.json';
import {
  parseAndValidate,
  buildExportPayload,
  mergeWorkspacesKeepBoth,
} from '../import-export-workspace.js';
import { seriesBackup, bookBackup, separate } from '../series.js';
import { createSnapshot } from '../models.js';
import { archive, restore } from '../recovery.js';
import { prepareShare, remapCatalog } from './share.js';
import { ref, convert } from './model.js';
function read(raw = fixture) {
  const r = parseAndValidate(JSON.parse(JSON.stringify(raw)));
  expect(r.error).toBeUndefined();
  return r.workspace;
}
it('conserva el esquema anterior al consultar y serializar', () => {
  const w = read(old);
  expect(buildExportPayload(w).schemaVersion).toBe(9);
  expect(read(buildExportPayload(w))).toEqual(w);
});
it('mantiene los campos y el manuscrito en biblioteca, serie y libro autónomo', () => {
  const w = read();
  expect(w.schemaVersion).toBe(10);
  expect(read(buildExportPayload(w))).toEqual(w);
  const b = w.books[1],
    s = w.series[0];
  expect(read(seriesBackup(w, s)).series[0]).toEqual(s);
  expect(read(bookBackup(b)).books[0]).toEqual(b);
  const compat = read(bookBackup(b, true));
  expect(compat.schemaVersion).toBe(7);
  expect(compat.books[0].chapters).toEqual(b.chapters);
  expect(compat.books[0].world).toBeUndefined();
  expect(read(seriesBackup(w, s, true)).schemaVersion).toBe(8);
  expect(b.world.mentions).toHaveLength(3);
  const snap = createSnapshot('Antes', b);
  delete b.world;
  b.snapshots = [snap];
  expect(read(bookBackup(b)).schemaVersion).toBe(10);
  expect(read(bookBackup(b, true)).schemaVersion).toBe(7);
});
it('los nuevos ID y la separación conservan la autonomía de cada copia', () => {
  const w = read(),
    both = read(mergeWorkspacesKeepBoth(w, w)),
    copy = both.series[2],
    b = both.books[6];
  expect(copy.world.bindings[0].bookId).toBe(b.id);
  expect(b.id).not.toBe(w.books[1].id);
  separate(copy, b.id, both.books);
  expect(copy.world.bindings).toHaveLength(0);
  expect(read(buildExportPayload(both)).books[6].world).toEqual(w.books[1].world);
});
it('prepara sin mutar, respeta protección y conserva las fichas al desvincular', () => {
  const {
      series: [s],
      books,
    } = read(),
    before = structuredClone(books);
  const plan = prepareShare(
    s,
    books,
    'league',
    books.map((b) => b.id)
  );
  expect(books).toEqual(before);
  plan.apply();
  expect(books[0]).toEqual(before[0]);
  expect(books[2].world.entries[0].title).toBe('Liga de la Sal');
  prepareShare(s, books, 'league', []).apply();
  expect(books[2].world.entries).toHaveLength(1);
  expect(s.world.bindings).toHaveLength(1);
});
it('comparte la base de una medida y convierte en ambos sentidos', () => {
  const {
    series: [s],
    books,
  } = read();
  prepareShare(s, books, 'cent', [books[1].id]).apply();
  const [a, b] = books[1].world.entries.filter((e) => e.measure).map((e) => e.measure);
  expect(convert('3', a, b)).toBe('36');
  expect(convert('6', b, a)).toBe('0,5');
  expect(() => convert('1', a, { ...b, dimension: 'mass' })).toThrow();
});
it.each([
  (w) => (w.schemaVersion = 9),
  (w) => (w.series[0].world.links[0].to.id = 'ausente'),
  (w) => (w.series[0].world.entries.find((e) => e.measure).measure.d = 0),
  (w) =>
    w.series[0].world.links.push({
      id: 'ciclo',
      type: 'partOf',
      label: '',
      from: ref('order'),
      to: ref('watch'),
    }),
  (w) =>
    w.series[0].world.links.push({
      id: 'duplicado',
      type: 'ally',
      label: '',
      from: ref('league'),
      to: ref('order'),
    }),
  (w) => (w.books[1].world.templates = []),
  (w) => (w.books[1].world.mentions[0].text = 'Clara Vídal'),
  (w) => (w.books[1].world.mentions[0].target.id = 'no existe'),
])('rechaza referencias rotas, ciclos y versiones incoherentes', (mutate) => {
  const data = structuredClone(fixture);
  mutate(data);
  expect(parseAndValidate(data).ok).toBe(false);
});
it('preserva por defecto la variante de cada entrega y exige selección explícita para sobrescribirla', () => {
  const {
    books,
    series: [s],
  } = read();
  const b = books[1],
    binding = s.world.bindings[0],
    ids = [b.id];
  b.world.entries[0].title = 'La torre local';
  prepareShare(s, books, binding.entryId, ids).apply();
  expect(b.world.entries[0].title).toBe('La torre local');
  prepareShare(s, books, binding.entryId, ids, ids).apply();
  expect(b.world.entries[0].title).toBe('Orden del Faro');
  expect(b.world.entries).toHaveLength(1);
  expect(b.world.mentions[2].target.id).toBe(binding.localId);
});
it.each([undefined, 1, 2, 3, 4, 5, 6, 7])(
  'dos ciclos de lectura y escritura con respaldo anterior %s',
  (schemaVersion) => {
    const raw = bookBackup(read().books[1], true);
    const first = read({ ...raw, schemaVersion });
    const second = read(buildExportPayload(first));
    expect(second.books[0].chapters).toEqual(raw.books[0].chapters);
    expect(read(buildExportPayload(second))).toEqual(first);
    expect(second.books[0].world).toBeUndefined();
  }
);
it('la papelera recupera las tres marcas originales con la escena', () => {
  const ws = read(),
    b = ws.books[1],
    ch = b.chapters[0],
    old = structuredClone(b.world.mentions);
  archive(ws, b, ch, ch.scenes[1]);
  expect(b.world.mentions).toHaveLength(0);
  restore(ws, ws.trash[0]);
  expect(b.world.mentions).toEqual(old);
  expect(read(buildExportPayload(ws)).books[1].world).toEqual(b.world);
});
it('la fusión de catálogo evita vínculos inválidos y conserva los alias', () => {
  const s = read().series[0],
    places = s.catalog.filter((e) => e.kind === 'place');
  const [a, b] = places.map((x) => ref(x.id, 'catalog'));
  s.world.extensions.push({ target: b, tags: ['Puerto'], aliases: ['La isla'] });
  s.world.links.push({ id: 'local', from: a, to: b, type: 'related', label: 'Frontera' });
  expect(() => remapCatalog(s, b.id, a.id)).toThrow(/conflicto/);
  s.world.links.pop();
  const w = remapCatalog(s, b.id, a.id);
  expect(w.extensions.find((e) => e.target.id === a.id)).toMatchObject({
    tags: ['Costa', 'Puerto'],
    aliases: ['El puerto viejo', 'La isla'],
  });
});
