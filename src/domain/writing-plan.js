export const activities = [
  'Escritura',
  'Revisión',
  'Planificación',
  'Investigación',
  'Corrección',
  'Lectura',
];
export const weekdays = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
const dayMs = 86400000;
const iso = (ms) => new Date(ms).toISOString().slice(0, 10);
export const localDay = (now = new Date()) => iso(now.getTime() - now.getTimezoneOffset() * 60000);
export const shift = (date, n) => iso(Date.parse(date) + n * dayMs);
const weekday = (date) => (new Date(date).getUTCDay() + 6) % 7;
export const monday = (date) => shift(date, -weekday(date));
const dateOK = (s) =>
  typeof s === 'string' &&
  /^\d{4}-\d\d-\d\d$/.test(s) &&
  Number.isFinite(Date.parse(s)) &&
  iso(Date.parse(s)) === s;
const array = (a) => (Array.isArray(a) ? a : []);
const amount = (n) => (Number.isSafeInteger(n) && n > 0 ? n : 0);
const days = (a) =>
  [...new Set(array(a).filter((n) => Number.isInteger(n) && n >= 0 && n < 7))].sort();
const id = (s) => (typeof s === 'string' ? s : '');
function targets(p) {
  return {
    daily: amount(p.daily),
    weekly: amount(p.weekly),
    monthly: amount(p.monthly),
    includePaste: p.includePaste === true,
  };
}
export function normalizePlan(p = {}) {
  const selected = days(p.days);
  return {
    ...targets(p),
    auto: p.auto !== false,
    streaks: p.streaks === true,
    milestones: array(p.milestones)
      .filter((m) => id(m?.title).trim())
      .map((m) => ({
        title: id(m.title),
        date: dateOK(m.date) ? m.date : '',
        words: amount(m.words),
        done: m.done === true,
      })),
    journal: array(p.journal)
      .filter((entry) => dateOK(entry?.date))
      .map((entry) => ({
        date: entry.date,
        note: id(entry.note),
        next: id(entry.next),
      })),
    mode: p.mode === 'deadline' ? 'deadline' : 'pace',
    deadline: dateOK(p.deadline) ? p.deadline : '',
    days: selected.length ? selected : [0, 1, 2, 3, 4],
    breaks: array(p.breaks)
      .filter((r) => dateOK(r?.from) && dateOK(r.to) && r.from <= r.to)
      .map(({ from, to }) => ({ from, to })),
    weeks: array(p.weeks)
      .filter((w) => dateOK(w?.date))
      .map((w) => ({
        date: monday(w.date),
        days: days(w.days),
        minutes: amount(w.minutes),
        chapters: array(w.chapters).filter(id),
      })),
    sessions: array(p.sessions)
      .filter((s) => id(s?.id) && dateOK(s.date))
      .map((s) => ({
        id: s.id,
        date: s.date,
        type: activities.includes(s.type) ? s.type : activities[0],
        chapter: id(s.chapter),
        source: ['auto', 'clock'].includes(s.source) ? s.source : 'manual',
        started: amount(s.started),
        ms: amount(s.ms),
        typed: amount(s.typed),
        deleted: amount(s.deleted),
        pasted: amount(s.pasted),
      })),
    history: array(p.history)
      .filter((h) => dateOK(h?.date))
      .map((h) => ({ date: h.date, ...targets(h) })),
  };
}
export function planOf(book) {
  return book.writingPlan ?? normalizePlan();
}
export function totals(sessions, from, to, includePaste = false) {
  const result = { typed: 0, deleted: 0, pasted: 0, ms: 0 };
  for (const s of sessions) {
    if (s.date < from || s.date > to) continue;
    for (const k of ['typed', 'deleted', 'pasted', 'ms']) result[k] += s[k];
  }
  return {
    ...result,
    net: result.typed + result.pasted - result.deleted,
    credit: result.typed + (includePaste ? result.pasted : 0),
  };
}
export function progress(plan, today = localDay()) {
  return [today, monday(today), today.slice(0, 8) + '01'].map((from) =>
    totals(plan.sessions, from, today, plan.includePaste)
  );
}
export function saveTargets(plan, today = localDay()) {
  const latest = plan.history.at(-1);
  if (latest?.date === today) plan.history.pop();
  plan.history.push({ date: today, ...targets(plan) });
}
