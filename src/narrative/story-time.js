import { fictionalDay } from '../domain/story-calendar.js';
import { displayDateToIso, isoDateToDisplay } from '../core/date-format.js';

// Los días relativos no tienen un origen común con las fechas de calendario.
export function storyDay(value, calendar) {
  const text = String(value || '').trim();
  const relative = /^d[ií]a\s+(\d{1,8})$/iu.exec(text);
  if (relative) return { scale: 'relative', day: Number(relative[1]) };
  const iso = displayDateToIso(isoDateToDisplay(text) || text);
  if (!iso) return fictionalDay(text, calendar);
  const [year, month, date] = iso.split('-').map(Number);
  return { scale: 'civil', year, month, date, day: Date.parse(iso) / 86400000 };
}

function minutes(time) {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return null;
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
}

export function interval(scene, calendar) {
  const start = storyDay(scene.storyDate, calendar);
  const end = scene.endDate ? storyDay(scene.endDate, calendar) : start;
  const t = minutes(scene.storyTime),
    u = minutes(scene.endTime);
  const from = start && t !== null ? start.day * 1440 + t : null;
  const until = end && u !== null ? end.day * 1440 + u : null;
  const comparable = start && end && start.scale === end.scale;
  const inverted =
    !!comparable && (start.day > end.day || (from !== null && until !== null && from > until));
  return { start, end, from, until, inverted, comparable: !!comparable };
}

export function lifeAt(character, at, calendar) {
  const birth = storyDay(character.birthDate, calendar);
  const death = storyDay(character.deathDate, calendar);
  const result = { status: 'Sin datos suficientes' };
  if (!at) return result;
  if (birth?.scale === at.scale) {
    if (birth.day > at.day) return { status: 'Antes de nacer', code: 'birth' };
    if (birth.year !== undefined) {
      const before = at.month < birth.month || (at.month === birth.month && at.date < birth.date);
      result.age = at.year - birth.year - Number(before);
    }
    result.status = 'Con vida';
  }
  if (death?.scale === at.scale) {
    if (death.day < at.day) return { status: 'Tras la muerte', code: 'death' };
    result.status = at.day === death.day ? 'Día de fallecimiento' : 'Con vida';
  }
  return result;
}
