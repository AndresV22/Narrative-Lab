import { position } from '../series-time.js';
import { interval, storyDay } from '../../narrative/story-time.js';

export const atlasKinds = {
  language: 'Idioma',
  term: 'Palabra',
  species: 'Especie',
  creature: 'Criatura',
  system: 'Sistema',
  region: 'Territorio',
  atlasMap: 'Mapa',
  era: 'Era',
  milestone: 'Hito histórico',
};
export const specialized = (k) => Object.hasOwn(atlasKinds, k);
export function hasAtlas(owner) {
  const w = owner?.world;
  return Boolean(
    w?.geography?.length ||
    w?.history?.length ||
    w?.templates?.some((t) => specialized(t.kind)) ||
    w?.entries?.some((e) => specialized(e.kind)) ||
    owner?.snapshots?.some((s) => hasAtlas(s.payload))
  );
}
// Solo se recorren referencias tipadas. Los identificadores de reglas y puntos son locales.
export function mapRefs(value, visit) {
  if (!value || typeof value !== 'object') return value;
  if (value.kind && typeof value.id === 'string') return visit(value);
  for (const k of Object.keys(value)) value[k] = mapRefs(value[k], visit);
  return value;
}
export function walkAtlas(w, visit) {
  for (const e of w.entries) if (specialized(e.kind)) mapRefs(e.details, visit);
  mapRefs(w.geography, visit);
  mapRefs(w.history, visit);
}
function requireValue(ok, msg = 'Revisa los datos de la ficha de mundo.') {
  if (!ok) throw Error(msg);
}
const text = (x) => typeof x === 'string' && x.trim().length > 0;
const list = (l, valid) => Array.isArray(l) && l.every(valid);
const unique = (values) => new Set(values).size === values.length;
const identity = (r) => JSON.stringify([r.kind, r.id]);
function checkList(rows, key) {
  requireValue(
    list(rows, (x) => text(x?.id) && !x.kind) &&
      unique(rows.map((x) => x.id)) &&
      unique(rows.map(key)),
    'Hay elementos repetidos o sin identificar.'
  );
}
export function usage(rule, n) {
  if (!Number.isSafeInteger(n) || n < 1 || n > 9999) return null;
  return { cost: rule.cost * n, allowed: n <= rule.limit };
}
export function checkImage(d) {
  const error = 'Usa una imagen PNG, JPEG o WebP válida de hasta 5 MiB y 24 megapíxeles.';
  const { width, height, imageDataUrl: url } = d;
  requireValue(
    [width, height].every((x) => Number.isSafeInteger(x) && x > 0) &&
      width * height <= 24000000 &&
      typeof url === 'string' &&
      url.length < 6990600,
    error
  );
  const mime = /^data:image\/(png|jpeg|webp);base64,/.exec(url);
  requireValue(mime, error);
  const data = atob(url.slice(mime[0].length));
  requireValue(data.length > 32 && data.length <= 5 * 1024 * 1024, error);
  // Leer la cabecera evita fiarse de unas dimensiones manipuladas en el JSON.
  const byte = (i) => data.charCodeAt(i);
  const little = (i, n) => (n ? byte(i) + 256 * little(i + 1, n - 1) : 0);
  const big = (i, n) => (n ? byte(i + n - 1) + 256 * big(i, n - 1) : 0);
  const dimensions = (x, y) =>
    requireValue((x === width && y === height) || (x === height && y === width), error);
  if (mime[1] === 'png') {
    requireValue(
      data.startsWith('\x89PNG\r\n\x1a\n') &&
        data.slice(12, 16) === 'IHDR' &&
        data.slice(-8, -4) === 'IEND' &&
        !data.includes('acTL'),
      error
    );
    return dimensions(big(16, 4), big(20, 4));
  }
  if (mime[1] === 'webp') {
    requireValue(
      data.startsWith('RIFF') && data.slice(8, 12) === 'WEBP' && little(4, 4) + 8 === data.length,
      error
    );
    const type = data.slice(12, 16);
    if (type === 'VP8X') {
      requireValue(
        !(byte(20) & 2) && (data.includes('VP8 ', 30) || data.includes('VP8L', 30)),
        error
      );
      return dimensions(little(24, 3) + 1, little(27, 3) + 1);
    }
    if (type === 'VP8L' && byte(20) === 47) {
      const bits = little(21, 4);
      return dimensions((bits & 16383) + 1, ((bits >>> 14) & 16383) + 1);
    }
    requireValue(type === 'VP8 ' && data.slice(23, 26) === '\x9d\x01\x2a', error);
    return dimensions(little(26, 2) & 16383, little(28, 2) & 16383);
  }
  requireValue(data.startsWith('\xff\xd8\xff') && data.endsWith('\xff\xd9'), error);
  for (let i = 2; i < data.length - 8 && byte(i) === 255; ) {
    while (byte(i) === 255) i++;
    const marker = byte(i++),
      length = big(i, 2);
    requireValue(length >= 2 && i + length <= data.length, error);
    if (marker >= 192 && marker <= 207 && ![196, 200, 204].includes(marker))
      return dimensions(big(i + 5, 2), big(i + 3, 2));
    i += length;
  }
  throw Error(error);
}
export function atlasPosition(d, owner, calendarId = d.calendarId) {
  const calendar = owner.calendars?.find((c) => c.id === calendarId) || owner.storyCalendar;
  return position(
    d,
    calendar,
    owner.equivalences?.find((v) => v.calendarId === calendar?.id),
    calendarId || owner.id
  );
}
function checkDates(d, owner) {
  if (d.calendarId)
    requireValue(
      owner.calendars?.some((c) => c.id === d.calendarId) ||
        owner.storyCalendar?.id === d.calendarId,
      'Calendario desconocido.'
    );
  if (d.precision === 'unknown') return;
  const calendar = owner.calendars?.find((c) => c.id === d.calendarId) || owner.storyCalendar;
  if (d.precision) {
    const slot = interval({ ...d, storyDate: d.dateLabel, storyTime: d.startTime }, calendar);
    requireValue(
      !slot.inverted && (!d.startTime || slot.from !== null) && (!d.endTime || slot.until !== null),
      'Comprueba las horas de inicio y fin.'
    );
  }
  const a = storyDay(d.dateLabel, calendar),
    b = d.endDate ? storyDay(d.endDate, calendar) : a;
  requireValue(
    a && b && a.scale === b.scale && a.day <= b.day,
    'Revisa las fechas y el calendario.'
  );
}
export function checkRange(era, event, owner) {
  if (!era || event.precision === 'approximate' || event.precision === 'unknown') return;
  const a = atlasPosition(era, owner),
    b = atlasPosition(event, owner);
  if (a.group !== b.group || !Number.isFinite(b.day)) return;
  const end = era.endDate ? atlasPosition({ ...era, dateLabel: era.endDate }, owner).day : Infinity;
  requireValue(
    b.day >= a.day &&
      b.day <= end &&
      (!event.endDate || atlasPosition({ ...event, dateLabel: event.endDate }, owner).day <= end),
    'La fecha está fuera de la era elegida. Cambia de era o revisa la fecha.'
  );
}
export function validateAtlas(w, owner, resolve) {
  const geography = w.geography || [],
    history = w.history || [];
  const is = (r, ...ks) => text(r?.id) && ks.includes(resolve(r));
  const place = (r) => is(r, 'region', 'place');
  const refs = (arr, valid) => list(arr, valid) && unique(arr.map(identity));
  const known = (r) => text(r?.id) && !!resolve(r);
  const entries = new Map(w.entries.map((e) => [e.id, e]));
  for (const e of w.entries) {
    if (!specialized(e.kind)) continue;
    const d = e.details;
    requireValue(d && typeof d === 'object' && !d.kind);
    switch (e.kind) {
      case 'language':
        requireValue(text(d.script) && refs(d.speakers, known));
        break;
      case 'term':
        requireValue(
          is(d.language, 'language') &&
            text(e.summary) &&
            text(d.pronunciation) &&
            text(d.part) &&
            list(d.variants, text) &&
            refs(d.related, (r) => is(r, 'term') && r.id !== e.id)
        );
        break;
      case 'species':
        requireValue(refs(d.habitats, place) && text(d.traits));
        break;
      case 'creature':
        requireValue(
          is(d.species, 'species') &&
            (!d.location || place(d.location)) &&
            text(d.traits) &&
            refs(d.connections, known)
        );
        break;
      case 'system':
        requireValue(
          ['magic', 'technology'].includes(d.mode) &&
            text(d.source) &&
            refs(d.users, known) &&
            d.rules?.length
        );
        checkList(d.rules, (r) => r.id);
        for (const r of d.rules)
          requireValue(
            [r.name, r.resource, r.period, r.condition].every(text) &&
              Number.isFinite(r.cost) &&
              r.cost >= 0 &&
              Number.isFinite(r.cost * 9999) &&
              Number.isSafeInteger(r.limit) &&
              r.limit > 0,
            'Comprueba el coste y el límite de usos.'
          );
        break;
      case 'region':
        requireValue(text(d.type));
        break;
      case 'atlasMap':
        requireValue(place(d.area));
        checkImage(d);
        checkList(d.pins, (p) => identity(p.place));
        for (const p of d.pins)
          requireValue(
            place(p.place) && [p.x, p.y].every((n) => Number.isFinite(n) && n >= 0 && n <= 1),
            'Marcador fuera del mapa.'
          );
        break;
      case 'milestone':
        requireValue(['exact', 'approximate', 'unknown'].includes(d.precision));
        checkDates(d, owner);
        break;
      case 'era':
        checkDates(d, owner);
        break;
    }
  }
  checkList(geography, (g) => identity(g.place));
  const parents = new Map();
  for (const g of geography) {
    requireValue(place(g.place) && (g.parent === null || place(g.parent)));
    parents.set(identity(g.place), g.parent && identity(g.parent));
  }
  const done = new Set();
  for (const node of parents.keys()) {
    const path = new Set();
    for (let id = node; id && !done.has(id); id = parents.get(id)) {
      requireValue(
        parents.has(id) && !path.has(id),
        'Un territorio no puede depender de sí mismo ni de un descendiente.'
      );
      path.add(id);
    }
    for (const id of path) done.add(id);
  }
  checkList(history, (h) => identity(h.event));
  for (const h of history) {
    requireValue(
      is(h.event, 'event', 'milestone') &&
        (!h.era || is(h.era, 'era')) &&
        (!h.place || place(h.place))
    );
    if (h.era && h.event.kind === 'entry')
      checkRange(entries.get(h.era.id).details, entries.get(h.event.id).details, owner);
  }
}
