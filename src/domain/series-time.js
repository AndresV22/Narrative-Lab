import { interval, storyDay } from '../narrative/story-time.js';
import { uuid } from '../core/utils.js';
export function ensureCalendars(s, books) {
  const byBook = new Map();
  for (const b of books) {
    const c = b.storyCalendar;
    if (!c) continue;
    let match = s.calendars.find(
      (v) => v.name === c.name && JSON.stringify(v.months) === JSON.stringify(c.months)
    );
    if (!match) {
      match = { id: uuid(), name: c.name, months: c.months.map((m) => ({ ...m })) };
      s.calendars.push(match);
    }
    byBook.set(b.id, match);
  }
  return byBook;
}
export function equivalence(calendar, fiction, civil) {
  const a = storyDay(fiction, calendar),
    b = storyDay(civil);
  if (a?.scale !== 'fiction' || b?.scale !== 'civil')
    throw new Error('Comprueba ambas fechas y los nombres de los meses.');
  return { calendarId: calendar.id, fiction, civil, offset: b.day - a.day };
}
export function position(ev, calendar, eq, source) {
  const unknown = { group: '~', day: Infinity, from: null, until: null };
  if (ev.precision === 'unknown') return unknown;
  const slot = interval({ ...ev, storyDate: ev.dateLabel, storyTime: ev.startTime }, calendar);
  if (!slot.start) return unknown;
  let group = slot.start.scale,
    offset = 0;
  if (group === 'fiction') {
    group = 'fiction:' + calendar.id;
    if (eq) {
      group = 'civil';
      offset = eq.offset;
    }
  }
  if (group === 'relative') group += ':' + source;
  const valid =
    slot.comparable && !slot.inverted && ev.precision !== 'approximate' && slot.from !== null;
  return {
    group,
    day: slot.start.day + offset,
    from: valid ? slot.from + offset * 1440 : null,
    until: valid ? (slot.until ?? slot.from) + offset * 1440 : null,
  };
}
export function overlaps(a, b) {
  return (
    a !== b &&
    a.group === b.group &&
    a.from !== null &&
    b.from !== null &&
    a.from <= b.until &&
    b.from <= a.until
  );
}
export function timeline(s, index, books, filter = {}) {
  const calendars = ensureCalendars(s, books),
    offsets = new Map(s.equivalences.map((e) => [e.calendarId, e]));
  const rank = new Map(s.narrativeOrder.map((id, i) => [id, i]));
  const order = new Map(s.orders.recommended.map((id, i) => [id, i]));
  const related = new Map();
  for (const { a, b } of index.edges) {
    for (const [x, y] of [
      [a, b],
      [b, a],
    ])
      if (x.kind === 'event') {
        if (!related.has(x)) related.set(x, new Map());
        related.get(x).set(y.id, y);
      }
  }
  const rows = [];
  for (const e of index.list) {
    if (e.kind !== 'event') continue;
    const source =
      filter.source && filter.source !== 'series'
        ? e.rows.find((r) => r.book.id === filter.source)
        : e.rows[0];
    if (filter.source === 'series' ? e.rows.length : filter.source && !source) continue;
    const refs = related.get(e);
    if (
      (filter.character && !refs?.has(filter.character)) ||
      (filter.place && !refs?.has(filter.place))
    )
      continue;
    const ev = source?.item || e.common;
    const calendar =
      calendars.get(source?.book.id) || s.calendars.find((c) => c.id === e.calendarId);
    rows.push({
      entry: e,
      related: refs ? [...refs.values()] : [],
      ev,
      calendar,
      source,
      rank: rank.get(e.id) ?? Infinity,
      bookRank: order.get(source?.book.id) ?? Infinity,
      ...position(ev, calendar, offsets.get(calendar?.id), source?.book.id || 'series'),
    });
  }
  if (filter.mode === 'narrative')
    return rows.sort(
      (a, b) =>
        a.rank - b.rank || a.bookRank - b.bookRank || (a.ev.sortKey || 0) - (b.ev.sortKey || 0)
    );
  return rows.sort(
    (a, b) =>
      (a.group < b.group ? -1 : a.group > b.group ? 1 : 0) ||
      a.day - b.day ||
      (a.from ?? Infinity) - (b.from ?? Infinity)
  );
}
