import {linkEntries} from './saga.js';
import { normalizeSearch, uuid } from '../core/utils.js';
import {
  createCharacter,
  createEvent,
  createPlace,
  createWorldRule,
  createRelationship,
} from './models.js';
import { label, key, kinds, fields } from './series.js';
export const kindNames = {
  character: 'Personajes',
  place: 'Lugares',
  object: 'Objetos',
  relationship: 'Relaciones',
  rule: 'Reglas',
  event: 'Sucesos',
};
export const display = (e) => label(e.kind, e.common);
export function catalogIndex(s, map) {
  const byId = new Map(s.catalog.map((e) => [e.id, { ...e, rows: [] }]));
  const local = new Map();
  for (const link of s.links) {
    const row = map.get(key(link.local)),
      entry = byId.get(link.entryId);
    entry.rows.push({ ...row, link });
    local.set(key(link.local), entry);
  }
  const find = (bookId, ref) => local.get(key({ bookId, kind: ref.kind, id: ref.id }));
  const list = [...byId.values()];
  // Los identificadores locales solo tienen sentido dentro de su libro.
  const edges = [];
  for (const e of list) {
    for (const { book, item } of e.rows) {
      const add = (a, b, name) => {
        if (a && b && a !== b) edges.push({ a, b, name, book });
      };
      const lookup = (kind, id) => find(book.id, { kind, id });
      if (e.kind === 'relationship' && !item.disabled)
        add(
          find(book.id, item.from),
          find(book.id, item.to),
          item.meta?.role || item.description || 'Vínculo'
        );
      if (e.kind === 'object') {
        add(e, lookup('character', item.ownerId), 'En poder de');
        add(e, lookup('place', item.placeId), 'En');
      }
      if (e.kind === 'character') {
        add(e, lookup('place', item.residencePlaceId), 'Residencia');
        const place = book.places.find((p) => p.name && p.name === item.birthPlace);
        if (place) add(e, lookup('place', place.id), 'Nacimiento');
      }
      if (e.kind === 'event') {
        for (const id of item.characterIds || []) add(e, lookup('character', id), 'Participa');
        for (const id of item.placeIds || []) add(e, lookup('place', id), 'Ocurre en');
      }
    }
    for (const id of [...(e.characterRefs || []), ...(e.placeRefs || [])])
      if (byId.has(id)) edges.push({ a: e, b: byId.get(id), name: 'Suceso de serie' });
  }
  return { list, edges, find, byId };
}
export function candidates(s, list) {
  const groups = new Map(),
    ignored = new Set((s.distinct || []).map((pair) => JSON.stringify([...pair].sort())));
  const out = [];
  for (const entry of list) {
    if (!entry.rows.length || entry.kind === 'relationship') continue;
    const name = normalizeSearch(display(entry)).trim();
    if (!name) continue;
    const k = entry.kind + ':' + name;
    const group = groups.get(k) || [];
    const first = group.find(
      (other) =>
        !ignored.has(JSON.stringify([other.id, entry.id].sort())) &&
        !other.rows.some((row) => entry.rows.some((r) => r.book === row.book))
    );
    if (first) out.push([first, entry]);
    group.push(entry);
    groups.set(k, group);
  }
  return out;
}
export function resolveMatch(s, a, b, same,universes) {
  if (a.id === b.id || a.kind !== b.kind) throw new Error('Fichas incompatibles');
  if (!same) {
    (s.distinct ??= []).push([a.id, b.id]);
    return;
  }
  const existing = new Set(s.links.filter((l) => l.entryId === a.id).map((l) => l.local.bookId));
  const moved = s.links.filter((l) => l.entryId === b.id);
  if (moved.some((l) => existing.has(l.local.bookId)))
    throw new Error('Ya hay una participación en la misma entrega.');
  for (const l of moved) {
    l.entryId = a.id;
    l.acceptedRevision = 0;
  }
  // Conservar las diferencias y la procedencia sin sobrescribir ninguna ficha local.
  const target = s.catalog.find((e) => e.id === a.id);
  const old = s.catalog.find((e) => e.id === b.id);
  (target.sources ??= []).push(old);
  s.catalog = s.catalog.filter((e) => e.id !== b.id);
  const replace = (ids) => [...new Set(ids.map((id) => (id === b.id ? a.id : id)))];
  for (const e of s.catalog)
    for (const k of ['characterRefs', 'placeRefs']) if (e[k]) e[k] = replace(e[k]);
  for (const ref of s.excludedRefs) if (ref.entryId === b.id) ref.entryId = a.id;
  if(s.world){
    const remap=r=>{if(r?.kind==='catalog'&&r.id===b.id)r.id=a.id}
    for(const l of s.world.links||[]){remap(l.from);remap(l.to)}
    for(const row of [...(s.world.entries||[]),...(s.world.extensions||[])]){
      remap(row.target)
      Object.values(row.values||{}).forEach(remap)
    }
  }
  linkEntries(s,b.id,a.id,universes);
  s.narrativeOrder = replace(s.narrativeOrder);
  s.distinct = (s.distinct || []).map(replace).filter((ids) => ids.length === 2);
}
export function setShared(s, e, changes, targets) {
  const entry = s.catalog.find((x) => x.id === e.id);
  const patch = Object.fromEntries(
    fields[e.kind]
      .filter((k) => typeof changes[k] === 'string' && changes[k] !== entry.common[k])
      .map((k) => [k, changes[k]])
  );
  if (!Object.keys(patch).length) return;
  Object.assign(entry.common, patch);
  entry.revision++;
  for (const { book, item, link } of e.rows) {
    if (!targets.includes(book.id) || s.members.some((m) => m.bookId === book.id && m.protected))
      continue;
    Object.assign(item, patch);
    link.acceptedRevision = entry.revision;
  }
}
export function withdraw(s, link) {
  s.links = s.links.filter((l) => l !== link);
  s.excludedRefs.push({ ...link.local, entryId: link.entryId });
}
export function reuse(s, index, e, b) {
  if (
    s.members.find((m) => m.bookId === b.id)?.protected !== false ||
    e.rows.some((r) => r.book === b)
  )
    throw new Error('Elige otra entrega editable.');
  const prior = s.excludedRefs.find((r) => r.entryId === e.id && r.bookId === b.id);
  if (prior) {
    const item = b[kinds[e.kind]].find((x) => x.id === prior.id);
    if (!item) throw new Error('La ficha local ya no existe.');
    s.excludedRefs = s.excludedRefs.filter((r) => r !== prior);
    s.links.push({
      entryId: e.id,
      local: { bookId: b.id, kind: e.kind, id: item.id },
      acceptedRevision: 0,
      localFields: [],
    });
    return item;
  }
  const from = e.rows[0];
  const match = (ref) => {
    const other = from && index.find(from.book.id, ref);
    const target = other?.rows.find((r) => r.book === b);
    if (!target)
      throw new Error(
        'Reutiliza primero las fichas relacionadas en el destino. Los enlaces a capítulos o escenas son locales.'
      );
    return { kind: ref.kind, id: target.item.id };
  };
  const data = Object.fromEntries(fields[e.kind].map((k) => [k, e.common[k] ?? '']));
  let item;
  switch (e.kind) {
    case 'character':
      item = createCharacter(data);
      break;
    case 'place':
      item = createPlace(data);
      break;
    case 'object':
      item = {
        ...data,
        id: uuid(),
        entries: [],
        state: 'intact',
        ownerId: '',
        placeId: '',
        imageDataUrl: '',
      };
      break;
    case 'rule':
      item = createWorldRule(data);
      break;
    case 'event':
      item = createEvent(data);
      break;
    case 'relationship':
      if (!from) throw new Error('Faltan los extremos de esta relación.');
      item = createRelationship(data.type, match(from.item.from), match(from.item.to), {
        description: data.description,
        meta: { role: from.item.meta?.role || '' },
      });
      break;
  }
  (b[kinds[e.kind]] ??= []).push(item);
  s.links.push({
    entryId: e.id,
    local: { bookId: b.id, kind: e.kind, id: item.id },
    acceptedRevision: e.revision,
    localFields: [],
  });
  return item;
}
