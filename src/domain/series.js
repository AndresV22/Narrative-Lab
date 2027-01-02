import {hasAtlas} from './world/atlas.js'
import {hasWorld,validateWorld,populated} from './world/model.js'
import { validatePlan, detachSources } from './saga.js';
import { deepClone, uuid } from '../core/utils.js';
import { safePicture } from './story-records.js';
import { ensureCalendars } from './series-time.js';
import { validCalendar } from './story-calendar.js';
import { formatCharacterDisplayName } from './character-display.js';

export const kinds = {
  character: 'characters',
  place: 'places',
  object: 'storyObjects',
  relationship: 'relationships',
  rule: 'rules',
  event: 'events',
};
export const fields = {
  character: ['name', 'paternalSurname', 'maternalSurname', 'birthDate', 'birthPlace'],
  place: ['name', 'description', 'placeKind'],
  object: ['title', 'description'],
  relationship: ['type', 'description'],
  rule: ['title', 'content'],
  event: [
    'title',
    'content',
    'dateLabel',
    'narrativeDate',
    'startTime',
    'endDate',
    'endTime',
    'precision',
  ],
};
export const orders = {
  publication: 'Publicación',
  chronological: 'Cronología',
  recommended: 'Lectura recomendada',
};
export const volumes = {
  novel: 'Novela',
  prequel: 'Precuela',
  story: 'Relato',
  parallel: 'Historia paralela',
};
export const localCharacter = ['occupation', 'residenceLabel', 'residencePlaceId', 'lifeStatus'];
export const localEvent = ['precision', 'calendarId', 'characterIds', 'placeIds'];
export const membership = (ws, id) =>
  ws.series?.find((s) => s.members.some((m) => m.bookId === id));
export const protectedBook = (ws, id) =>
  membership(ws, id)?.members.some((m) => m.bookId === id && m.protected);
export const key = (r) => JSON.stringify([r.bookId, r.kind, r.id]);
export const label = (kind, item) =>
  kind === 'character'
    ? formatCharacterDisplayName(item)
    : item.name || item.title || item.description || item.type || 'Sin título';
export function newSeries(name, author = '') {
  return {
    id: uuid(),
    name,
    author,
    category: '',
    description: '',
    synopsis: '',
    coverImageDataUrl: '',
    status: 'En curso',
    rules: [],
    notes: [],
    settings: {},
    members: [],
    orders: { publication: [], chronological: [], recommended: [] },
    catalog: [],
    links: [],
    excludedRefs: [],
    calendars: [],
    equivalences: [],
    narrativeOrder: [],
    createdAt: new Date().toISOString(),
  };
}
function check(ok, message = 'Estructura de serie inválida') {
  if (!ok) throw new Error(message);
}
function ids(items) {
  check(Array.isArray(items) && items.every((v) => typeof v === 'string' && v.length > 0));
  const set = new Set(items);
  check(set.size === items.length, 'Identificadores repetidos en el respaldo');
  return set;
}
export function records(s, books) {
  const members = new Set(s.members.map((m) => m.bookId)),
    map = new Map();
  for (const b of books) {
    if (!members.has(b.id)) continue;
    for (const [kind, collection] of Object.entries(kinds)) {
      for (const item of b[collection] || []) {
        const local = { bookId: b.id, kind, id: item.id };
        check(
          !map.has(key(local)) && item.id,
          'Hay fichas sin identificador o repetidas en ' + b.name
        );
        map.set(key(local), { local, item, book: b });
      }
    }
  }
  return map;
}
export function validateSeries(list, books) {
  check(Array.isArray(list));
  if (!list.length) return [];
  const free = ids(books.map((b) => b.id));
  ids(list.map((s) => s.id));
  for (const s of list) {
    check(typeof s.name === 'string' && s.name.trim());
    for (const k of [
      'members',
      'catalog',
      'links',
      'excludedRefs',
      'calendars',
      'equivalences',
      'narrativeOrder',
      'notes',
      'rules',
    ])
      check(Array.isArray(s[k]));
    if (s.coverImageDataUrl) check(safePicture(s.coverImageDataUrl), 'Portada de serie inválida');
    for (const m of s.members)
      check(
        free.delete(m.bookId) && Object.hasOwn(volumes, m.kind) && typeof m.protected === 'boolean',
        'Entrega ausente o repetida'
      );
    for (const k of Object.keys(orders)) {
      const set = ids(s.orders[k]);
      check(
        set.size === s.members.length && s.members.every((m) => set.has(m.bookId)),
        'Orden de entregas incompleto'
      );
    }
    ids(s.catalog.map((e) => e.id));
    const entries = new Map(s.catalog.map((e) => [e.id, e]));
    const available = records(s, books);
    check(
      Array.isArray(s.distinct ?? []) &&
        (s.distinct ?? []).every(
          (pair) => Array.isArray(pair) && pair.length === 2 && pair.every((id) => entries.has(id))
        )
    );
    for (const e of s.catalog) {
      check(e.sources === undefined || Array.isArray(e.sources));
      check(Number.isSafeInteger(e.revision) && e.revision >= 0);
      check(
        Object.hasOwn(kinds, e.kind) &&
          e.common &&
          typeof e.common === 'object' &&
          typeof e.origin?.label === 'string'
      );
      for (const [k, kind] of [
        ['characterRefs', 'character'],
        ['placeRefs', 'place'],
      ]) {
        check(
          Array.isArray(e[k] ?? []) && (e[k] ?? []).every((id) => entries.get(id)?.kind === kind),
          'Referencia de suceso inválida'
        );
      }
      check(
        fields[e.kind].every((k) => e.common[k] === undefined || typeof e.common[k] === 'string')
      );
    }
    for (const l of s.links)
      check(
        entries.get(l.entryId)?.kind === l.local.kind &&
          available.delete(key(l.local)) &&
          Array.isArray(l.localFields),
        'Vínculo de catálogo inválido'
      );
    for (const r of s.excludedRefs) {
      check(available.delete(key(r)), 'Participación inválida');
      if (r.entryId) check(entries.get(r.entryId)?.kind === r.kind);
    }
    for (const id of ids(s.narrativeOrder))
      check(entries.get(id)?.kind === 'event', 'Suceso desconocido');
    const calendarIds = ids(s.calendars.map((c) => c.id));
    for (const entry of s.catalog)
      if (entry.calendarId) check(calendarIds.has(entry.calendarId), 'Calendario desconocido');
    check(
      s.calendars.every(validCalendar) &&
        s.equivalences.every((eq) => calendarIds.has(eq.calendarId) && Number.isFinite(eq.offset)),
      'Calendario inválido'
    );
    validateWorld(s,books);
    validatePlan(s, books);
    for (const row of [...s.rules, ...s.notes])
      check(typeof row.title === 'string' && typeof row.content === 'string');
  }
  return list;
}

// Las copias locales siguen completas, incluso tras separar la última participación.
export function syncCatalog(s, books) {
  const map = records(s, books);
  detachSources(s, books);
  const members = new Set(s.members.map((m) => m.bookId));
  ensureCalendars(
    s,
    books.filter((b) => members.has(b.id))
  );
  const claimed = new Set();
  s.links = s.links.filter((l) => map.has(key(l.local)));
  s.excludedRefs = s.excludedRefs.filter((r) => map.has(key(r)));
  for (const r of s.excludedRefs) claimed.add(key(r));
  const byId = new Map(s.catalog.map((e) => [e.id, e]));
  for (const l of s.links) {
    const k = key(l.local);
    claimed.add(k);
    const e = byId.get(l.entryId),
      { item } = map.get(k);
    l.localFields = fields[e.kind].filter((f) => (e.common[f] ?? '') !== (item[f] ?? ''));
  }
  for (const [k, { local, item, book }] of map) {
    if (claimed.has(k)) continue;
    const common = Object.fromEntries(fields[local.kind].map((f) => [f, item[f] ?? '']));
    const id = uuid();
    s.catalog.push({
      id,
      kind: local.kind,
      common,
      revision: 1,
      origin: { ...local, label: book.name },
    });
    s.links.push({ entryId: id, local, acceptedRevision: 1, localFields: [] });
  }
  return map;
}
export function addMember(ws, s, book, kind = 'novel') {
  check(
    !membership(ws, book.id) && Object.hasOwn(volumes, kind),
    'El libro ya pertenece a una serie'
  );
  check(
    !ws.universes?.some((u) => u.works.some((w) => w.kind === 'book' && w.id === book.id)),
    'Primero desvincula este libro independiente en Universo.'
  );
  const member = { bookId: book.id, kind, protected: false };
  // Comprobar cada referencia antes de modificar las listas de la serie.
  records({ members: [member] }, [book]);
  s.members.push(member);
  for (const k of Object.keys(orders)) s.orders[k].push(book.id);
  syncCatalog(s, ws.books);
}
export function separate(s, id, books = []) {
  if(s.world?.bindings)s.world.bindings=s.world.bindings.filter(b=>b.bookId!==id)
  detachSources(s, books, id);
  s.members = s.members.filter((m) => m.bookId !== id);
  for (const k of Object.keys(orders)) s.orders[k] = s.orders[k].filter((x) => x !== id);
  s.links = s.links.filter((l) => l.local.bookId !== id);
  s.excludedRefs = s.excludedRefs.filter((r) => r.bookId !== id);
}
export function move(s, order, index, delta) {
  const a = s.orders[order],
    next = index + delta;
  if (index >= 0 && index < a.length && next >= 0 && next < a.length)
    [a[index], a[next]] = [a[next], a[index]];
}
export function schemaFor(books, series, universes) {
  if(books.some(hasAtlas)||series?.some(hasAtlas))return 11;
  if(books.some(hasWorld)||series?.some(s=>populated(s.world)))return 10;
  if (universes?.length || series?.some((s) => s.saga)) return 9;
  return series?.length ||
    books.some(
      (b) =>
        b.characters?.some((c) => localCharacter.some((k) => k in c)) ||
        b.events?.some((e) => localEvent.some((k) => k in e)) ||
        b.snapshots?.some((s) => s.payload && schemaFor([s.payload]) === 8)
    )
    ? 8
    : 7;
}
export function seriesBackup(ws, s, legacy=false) {
  const members = new Set(s.members.map((m) => m.bookId));
  return {
    schemaVersion: legacy?8:schemaFor(ws.books.filter(b=>members.has(b.id)),[s]),
    books: ws.books.filter((b) => members.has(b.id)).map(b=>legacy?withoutWorld(b):b),
    series: [legacy?withoutWorld({...s,saga:undefined}):s],
  };
}
const extraNames = {
  occupation: 'Ocupación',
  residenceLabel: 'Residencia',
  residencePlaceId: 'Lugar de residencia',
  lifeStatus: 'Situación',
  precision: 'Precisión',
  calendarId: 'Calendario',
  characterIds: 'Personajes',
  placeIds: 'Lugares',
};
function compatibleNotes(copy) {
  const notes = [];
  for (const snapshot of copy.snapshots || []) compatibleNotes(snapshot.payload);
  const place = (id) => copy.places.find((p) => p.id === id)?.name || id;
  const character = (id) => {
    const person = copy.characters.find((c) => c.id === id);
    return person ? label('character', person) : id;
  };
  const format = {
    precision: (v) =>
      ({ exact: 'Exacta', approximate: 'Aproximada', unknown: 'Desconocida' })[v] || v,
    residencePlaceId: place,
    placeIds: (ids) => ids.map(place).join(', '),
    characterIds: (ids) => ids.map(character).join(', '),
  };
  for (const [items, keys, kind] of [
    [copy.characters, localCharacter, 'character'],
    [copy.events, localEvent, 'event'],
  ]) {
    for (const item of items) {
      const lines = [];
      for (const k of keys) {
        if (item[k]?.length)
          lines.push(extraNames[k] + ' · ' + (format[k] ? format[k](item[k]) : item[k]));
        delete item[k];
      }
      if (lines.length) notes.push(label(kind, item) + '\n' + lines.join('\n'));
    }
  }
  if (notes.length)
    copy.notes.push({
      id: uuid(),
      title: 'Datos adicionales de la entrega',
      content: notes
        .join('\n\n')
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('\n', '<br>'),
    });
}
export function withoutWorld(owner){
 const copy=deepClone(owner)
 function strip(v){delete v.world;for(const s of v.snapshots||[])strip(s.payload)}
 strip(copy);return copy
}
export function bookBackup(book,legacy=false) {
  if(!legacy&&hasWorld(book))return {schemaVersion:schemaFor([book]),books:[deepClone(book)]}
  const copy = withoutWorld(book);
  compatibleNotes(copy);
  return { schemaVersion: 7, books: [copy] };
}
