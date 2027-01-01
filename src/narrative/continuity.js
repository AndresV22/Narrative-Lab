import { recordIssues } from './story-records.js';
import { continuitySettings } from '../domain/continuity-settings.js';
import { sortByOrder } from '../core/utils.js';
import { formatCharacterDisplayName } from '../domain/character-display.js';
import { interval, lifeAt, storyDay } from './story-time.js';

export function sceneRows(book) {
  const participants = new Map();
  for (const link of book.relationships) {
    if (link.type !== 'character_scene') continue;
    if (!participants.has(link.to.id)) participants.set(link.to.id, new Set());
    participants.get(link.to.id).add(link.from.id);
  }
  const places = new Map(book.places.map((p) => [p.id, p.name]));
  return sortByOrder(book.chapters).flatMap((chapter, index) =>
    sortByOrder(chapter.scenes).map((scene) => ({
      chapter,
      index,
      scene,
      people: [...(participants.get(scene.id) || [])],
      place: places.get(scene.placeId),
      ...interval(scene, book.storyCalendar),
    }))
  );
}

export function compareRows(a, b) {
  if (!a.start || !b.start) return Number(!a.start) - Number(!b.start);
  return (
    a.start.scale.localeCompare(b.start.scale) ||
    a.start.day - b.start.day ||
    (a.from ?? -Infinity) - (b.from ?? -Infinity)
  );
}

export function continuity(book, rows = sceneRows(book)) {
  const rules = continuitySettings(book.continuityRules);
  const decisions = new Map((book.continuityDecisions || []).map((d) => [d.key, d]));
  const issues = [],
    byPerson = new Map();
  const events = new Map(book.events.map((e) => [e.id, e]));
  const chars = new Map(book.characters.map((c) => [c.id, c]));
  function report(code, level, message, refs, person, event, record = []) {
    if (rules.disabled.includes(code)) return;
    const key = JSON.stringify([
      code,
      person?.id,
      event?.id,
      refs.map((r) => r.scene.id),
      ...record.slice(0, 2),
    ]);
    const signature = JSON.stringify([
      refs.map((r) => [
        r.start,
        r.end,
        r.from,
        r.until,
        r.scene.placeId,
        r.scene.temporalType || 'present',
      ]),
      ...record.slice(2),
      ...(event?.narrativeDate ? [event.narrativeDate] : []),
      event?.dateLabel,
      code === 'birth' ? person.birthDate : code === 'death' ? person.deathDate : null,
    ]);
    const saved = decisions.get(key);
    const decision = saved?.signature === signature ? saved : null;
    issues.push({ code, level, message, refs, person, event, key, signature, decision });
  }
  let previous;
  for (const r of rows) {
    const { scene: s, start, end, from } = r;
    if (r.inverted) report('inverted', 'Alta', 'La escena termina antes de comenzar.', [r]);
    if (!start || ['dream', 'memory'].includes(s.temporalType)) continue;
    if (!s.temporalType || s.temporalType === 'present') {
      if (
        previous?.start.scale === start.scale &&
        (start.day < previous.start.day ||
          (from !== null && previous.from !== null && from < previous.from))
      )
        report(
          'order',
          'Informativa',
          'La narración retrocede en el tiempo. Comprueba si el salto es intencional.',
          [previous, r]
        );
      previous = r;
    }
    for (const id of s.eventIds || []) {
      const event = events.get(id);
      // Comparar con el calendario de la escena si el evento tiene dos fechas.
      const label = start.scale !== 'civil' && event?.narrativeDate
        ? event.narrativeDate : event?.dateLabel;
      const day = storyDay(label, book.storyCalendar);
      if (
        day?.scale === start.scale &&
        r.comparable &&
        !r.inverted &&
        (day.day < start.day || day.day > end.day)
      )
        report(
          'event',
          'Media',
          'El evento «' +
            event.title +
            '» (' +
            label +
            ') queda fuera de las fechas de la escena.',
          [r],
          null,
          event
        );
    }
    for (const id of r.people) {
      const person = chars.get(id);
      if (!person) continue;
      const life = lifeAt(person, start, book.storyCalendar);
      if (life.code)
        report(
          life.code,
          'Alta',
          formatCharacterDisplayName(person) +
            (life.code === 'birth'
              ? ' aparece antes de nacer (' + person.birthDate + ').'
              : ' aparece después de morir (' + person.deathDate + ').'),
          [r],
          person
        );
      if (
        !r.place ||
        r.inverted ||
        !r.comparable ||
        from === null ||
        (r.until === null && start.day !== end.day)
      )
        continue;
      if (!byPerson.has(person)) byPerson.set(person, []);
      byPerson.get(person).push(r);
    }
  }
  for (const [person, appearances] of byPerson) {
    const name = formatCharacterDisplayName(person);
    let active = [],
      previousVisit;
    for (const r of appearances.sort(compareRows)) {
      active = active.filter(
        (a) => a.start.scale === r.start.scale && (a.from === r.from || a.until > r.from)
      );
      for (const a of active) {
        if (a.scene.placeId !== r.scene.placeId)
          report(
            'overlap',
            'Alta',
            name + ' figura en dos lugares al mismo tiempo.',
            [a, r],
            person
          );
      }
      const gap = previousVisit?.until == null ? null : r.from - previousVisit.until;
      if (
        gap !== null &&
        gap >= 0 &&
        gap < rules.minutes &&
        previousVisit.start.scale === r.start.scale &&
        previousVisit.scene.placeId !== r.scene.placeId &&
        previousVisit.from !== r.from &&
        !active.length
      )
        report(
          'travel',
          'Media',
          name + ' cambia de lugar en ' + gap + ' min. Comprueba si el trayecto es posible.',
          [previousVisit, r],
          person
        );
      previousVisit = r;
      active.push(r);
    }
  }
  recordIssues(book, rows, chars, report);
  return issues;
}

export function describeScene({ scene: s, place }) {
  const start = [s.storyDate, s.storyTime].filter(Boolean).join(' ');
  const end = [s.endDate, s.endTime].filter(Boolean).join(' ');
  return [end ? (start || 'Sin inicio') + ' → ' + end : start, place].filter(Boolean).join(' · ');
}
