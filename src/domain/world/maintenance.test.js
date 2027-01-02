import { it, expect } from 'vitest';
import fixture from '../../../docs/ejemplo-mundos-v10.json';
import { parseAndValidate, buildExportPayload } from '../import-export-workspace.js';
import { removePlanItem, removeCatalogItem } from '../series-removal.js';
import { removeCard, retireTemplate, templatePicture } from './maintenance.js';
import { templates, revise, ref, version } from './model.js';

const read = (raw = fixture) => parseAndValidate(JSON.parse(JSON.stringify(raw))).workspace;
it('retira un campo y la plantilla sin borrar valores ni imagen de una ficha antigua', () => {
  const ws = read(),
    w = ws.series[0].world,
    e = w.entries[0],
    t = version(w, e);
  const next = revise(w, t, t.fields.slice(1));
  next.picture = 'data:image/png;base64,YWJj';
  retireTemplate(w, next);
  expect(templates(w).some((x) => x.id === next.id)).toBe(false);
  expect(templatePicture(w, e)).toBe(next.picture);
  expect(version(w, e).fields[0].id).toBe('f0');
  expect(read(buildExportPayload(ws))).toEqual(ws);
});
it('bloquea dependencias y desvincula menciones sin modificar el texto', () => {
  const owner = { id: 'b' },
    m = { target: ref('id'), text: 'Luz', state: 'active' };
  const w = {
    entries: [{ id: 'id' }, { id: 'otro', title: 'Otro', values: { sede: ref('id') } }],
    extensions: [],
    links: [{ from: ref('id') }],
    mentions: [m],
  };
  expect(() => removeCard(w, 'id', owner)).toThrow(/Otro/);
  w.entries.pop();
  expect(() =>
    removeCard(w, 'id', owner, [{ world: { bindings: [{ bookId: 'b', localId: 'id' }] } }])
  ).toThrow();
  removeCard(w, 'id', owner);
  expect(w.links).toHaveLength(0);
  expect(m).toMatchObject({ text: 'Luz', state: 'detached' });
});
it('la serie conserva los libros al eliminar ideas, arcos y cabos y bloquea las referencias necesarias', () => {
  const ws = read(),
    s = ws.series[0],
    plan = s.saga;
  const slot = plan.slots.find((x) => !x.bookId);
  expect(() => removePlanItem(plan, 'slots', slot)).toThrow();
  for (const key of ['arcs', 'threads'])
    while (plan[key].length) removePlanItem(plan, key, plan[key][0]);
  removePlanItem(plan, 'slots', slot);
  expect(() => removePlanItem(plan, 'reveals', plan.reveals[0])).toThrow();
  expect(read(buildExportPayload(ws))).toEqual(ws);
});
it('protege participaciones y permite retirar un suceso de la serie sin tocar el manuscrito', () => {
  const ws = read(),
    s = ws.series[0],
    before = structuredClone(ws.books),
    ctx = { ...ws, s };
  expect(() => removeCatalogItem(ctx, s.links[0].entryId)).toThrow();
  s.catalog.push({ ...structuredClone(s.catalog[0]), id: 'idTemporal', kind: 'event' });
  s.narrativeOrder.push('idTemporal');
  removeCatalogItem(ctx, 'idTemporal');
  expect(ws.books).toEqual(before);
  expect(read(buildExportPayload(ws))).toEqual(ws);
});
