import { shift, totals } from './writing-plan.js';

export function activityDays(plan) {
  const groups = new Map();
  for (const s of plan.sessions) {
    if (!groups.has(s.date)) groups.set(s.date, []);
    groups.get(s.date).push(s);
  }
  const history = plan.history.slice().sort((a, b) => a.date.localeCompare(b.date));
  const days = new Map();
  for (const [date, rows] of groups) {
    const target = history.findLast((h) => h.date <= date);
    const result = totals(rows, date, date, target?.includePaste ?? plan.includePaste);
    const daily = target?.daily ?? (history.length ? 0 : plan.daily);
    if (result.typed || result.pasted || result.deleted || result.ms) {
      days.set(date, { ...result, rows, daily, met: daily > 0 && result.credit >= daily });
    }
  }
  return days;
}
export function monthDates(month) {
  const dates = [];
  for (let i = 0; i < 31; i++) {
    const date = shift(month + '-01', i);
    if (!date.startsWith(month)) break;
    dates.push(date);
  }
  return dates;
}
export function adjacentMonth(month, offset) {
  const date = new Date(month + '-01');
  date.setUTCMonth(date.getUTCMonth() + offset);
  return date.toISOString().slice(0, 7);
}
