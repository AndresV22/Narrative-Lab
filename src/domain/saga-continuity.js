import { ensureCalendars, position, overlaps } from './series-time.js';
import { lifeAt, storyDay, interval } from '../narrative/story-time.js';
import { display } from './catalog.js';
import { predicates, sourceItem } from './saga.js';

const warnings = {
  simultaneous:
    'El personaje figura en lugares distintos a la misma hora. Revisa la escena o la identidad de los lugares.',
  date: 'Las fechas del mismo suceso difieren o el final precede al inicio.',
  age: 'La edad declarada no coincide con la fecha de nacimiento.',
  state: 'Dos estados excluyentes coinciden en el tiempo.',
  heldBy: 'El mismo objeto tiene dos poseedores exclusivos.',
  location: 'El tiempo entre lugares es menor que el mínimo indicado para el trayecto.',
  relation: 'La misma relación tiene dos estados excluyentes.',
  use: 'Se usa un dato antes de su primer aprendizaje registrado.',
  rule: 'La acción difiere de la regla vigente.',
};
export function reviewSaga({ s, plan, index, books }) {
  const issues = [],
    unknown = [],
    calendars = ensureCalendars(s, books);
  const pos = (ev, b) => {
    const cal = calendars.get(b.id);
    return position(
      ev,
      cal,
      s.equivalences.find((e) => e.calendarId === cal?.id),
      b.id
    );
  };
  function issue(ruleId, entry, a, b) {
    const evidenceRefs = [a.id, b.id],
      evidenceRevision = JSON.stringify([
        entry.id,
        ...[a, b].map((x) => [
          x.id,
          x.value,
          x.originalValue,
          x.at?.slotId,
          x.at?.source?.id,
          x.at?.source?.chapterId,
          x.note,
          x.group,
          x.day,
          x.from,
          x.until,
          x.min,
          x.predicate,
          x.detail,
        ]),
      ]);
    const exception = plan.exceptions.find(
      (e) => e.ruleId === ruleId && e.evidenceRevision === evidenceRevision
    );
    issues.push({
      ruleId,
      title: display(entry),
      message: warnings[ruleId],
      evidenceRefs,
      evidenceRevision,
      pair: [a, b],
      exception,
    });
  }
  // Solo la misma identidad con presencia explícita y hora conocida permite cruzar escenas.
  for (const entry of index.list.filter((e) => e.kind === 'character')) {
    const visits = [];
    for (const { book, item } of entry.rows) {
      const slot = plan.slots.find((v) => v.bookId === book.id);
      const present = new Set(
        (book.relationships || [])
          .filter((r) => !r.disabled && r.type === 'character_scene' && r.from?.id === item.id)
          .map((r) => r.to.id)
      );
      for (const ch of book.chapters || [])
        for (const scene of ch.scenes) {
          if (
            !scene.placeId ||
            !(scene.povId === item.id || present.has(scene.id)) ||
            ['dream', 'memory'].includes(scene.temporalType)
          )
            continue;
          const place = index.find(book.id, { kind: 'place', id: scene.placeId });
          if (!place) continue;
          const time = pos(
            { ...scene, dateLabel: scene.storyDate, startTime: scene.storyTime },
            book
          );
          if (time.from === null) continue;
          const row = {
            ...time,
            book,
            id: JSON.stringify([slot.id, ch.id, scene.id]),
            detail: [ch.title, scene.title, scene.storyDate, scene.storyTime].join(' · '),
            value: display(place),
            originalValue: place.id,
            context: scene.content,
          };
          for (const prev of visits)
            if (
              prev.book !== book &&
              prev.originalValue !== place.id &&
              prev.value !== row.value &&
              overlaps(prev, row)
            )
              issue('simultaneous', entry, prev, row);
          visits.push(row);
        }
    }
  }
  for (const entry of index.list.filter((e) => e.kind === 'event')) {
    const rows = [];
    for (const { book, item } of entry.rows) {
      const cal = calendars.get(book.id);
      const row = {
        book,
        id: 'event:' + plan.slots.find((v) => v.bookId === book.id)?.id + ':' + item.id,
        value: item.dateLabel,
        detail: item.title,
        context: item.content,
        ...pos(item, book),
      };
      if (!Number.isFinite(row.day) || item.precision === 'approximate') continue;
      if (interval({ ...item, storyDate: item.dateLabel, storyTime: item.startTime }, cal).inverted)
        issue('date', entry, row, { ...row, value: item.endDate || item.endTime });
      for (const prev of rows)
        if (prev.group === row.group && prev.day !== row.day) issue('date', entry, prev, row);
      rows.push(row);
    }
  }
  const groups = new Map();
  for (const f of plan.facts) {
    const slot = plan.slots.find((v) => v.id === f.at.slotId),
      book = books.find((b) => b.id === slot?.bookId),
      ref = f.at.source;
    const entry = index.byId.get(f.subjectEntryId);
    if (!book || !entry || ref?.detached) {
      unknown.push(f);
      continue;
    }
    const src = ref && sourceItem(book, ref);
    const ev = {
      dateLabel: f.date || src?.storyDate || src?.dateLabel,
      startTime: f.date ? f.time : f.time || src?.storyTime || src?.startTime,
      endDate: f.endDate || (!f.date && src?.endDate) || '',
      endTime: f.endTime || (!f.date && src?.endTime) || '',
      precision: f.precision || src?.precision,
    };
    const time = pos(ev, book);
    const value = ['learn', 'use'].includes(f.predicate)
      ? plan.reveals.find((r) => r.id === f.value).title
      : ['heldBy', 'location'].includes(f.predicate)
        ? display(index.byId.get(f.value))
        : f.value;
    const row = {
      ...f,
      ...time,
      originalValue: f.value,
      context: src?.content || src?.description,
      book,
      entry,
      value,
      detail: [predicates[f.predicate], ref?.label, ev.dateLabel, ev.startTime]
        .filter(Boolean)
        .join(' · '),
    };
    if (
      !Number.isFinite(row.day) ||
      ['approximate', 'unknown'].includes(ev.precision) ||
      (!f.date && ['flashback', 'dream', 'memory'].includes(src?.temporalType))
    ) {
      unknown.push(f);
      continue;
    }
    if (
      interval({ ...ev, storyDate: ev.dateLabel, storyTime: ev.startTime }, calendars.get(book.id))
        .inverted
    ) {
      issue('date', entry, row, { ...row, value: ev.endDate || ev.endTime });
      continue;
    }
    if (f.predicate === 'age') {
      const birth =
        entry.rows.find((x) => x.book === book)?.item.birthDate || entry.common.birthDate;
      const date =
        row.group === 'civil' && Math.abs(row.day) <= 100000000
          ? new Date(row.day * 86400000).toISOString().slice(0, 10)
          : ev.dateLabel;
      const cal = calendars.get(book.id);
      const life = lifeAt({ birthDate: birth }, storyDay(date, cal), cal);
      if (life.age === undefined && !life.code) unknown.push(f);
      else if (life.age !== Number(f.value))
        issue(
          'age',
          entry,
          {
            book,
            id: entry.id,
            value: birth,
            detail: 'Nacimiento · ' + (life.code ? life.status : life.age + ' años en esa fecha'),
          },
          row
        );
      continue;
    }
    const type = { learn: 'use', action: 'rule' }[f.predicate] || f.predicate;
    const k = JSON.stringify([entry.id, type, time.group, type === 'use' ? f.value : '']);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(row);
  }
  for (const rows of groups.values()) {
    rows.sort((a, b) => a.day - b.day || (a.from ?? -Infinity) - (b.from ?? -Infinity));
    const learn = rows.find((r) => r.predicate === 'learn');
    for (const [i, a] of rows.entries()) {
      if (a.predicate === 'use') {
        if (!learn) unknown.push(a);
        else if (
          a.day < learn.day ||
          (a.day === learn.day && a.from !== null && learn.from !== null && a.from < learn.from)
        )
          issue('use', a.entry, a, learn);
        continue;
      }
      if (a.predicate === 'learn') continue;
      if (a.from === null) {
        unknown.push(a);
        continue;
      }
      for (let j = i + 1; j < rows.length; j++) {
        const b = rows[j];
        if (b.from === null) continue;
        if (a.predicate === 'location') {
          if (
            a.originalValue !== b.originalValue &&
            (b.from === a.from || b.from - a.until < Number(b.min || 0))
          )
            issue('location', a.entry, a, b);
          break;
        }
        if (b.from > a.until) break;
        if (a.originalValue === b.originalValue || !overlaps(a, b)) continue;
        if (['action', 'rule'].includes(a.predicate)) {
          if (a.predicate !== b.predicate) issue('rule', a.entry, a, b);
        } else issue(a.predicate, a.entry, a, b);
      }
    }
  }
  return { issues, unknown };
}
