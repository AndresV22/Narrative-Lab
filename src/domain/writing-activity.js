import { isWorkday } from './writing-schedule.js';
import { localDay, shift, totals } from './writing-plan.js';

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

// Los días sin plan y los descansos no interrumpen la racha.
export function writingStreak(plan, today = localDay()) {
  const dates = [...activityDays(plan)]
    .filter(([date, day]) => date <= today && day.credit > 0 && isWorkday(plan, date))
    .map(([date]) => date)
    .sort();
  function missed(after, before) {
    for (let date = shift(after, 1); date < before; date = shift(date, 1)) {
      const vacation = plan.breaks.find((r) => r.from <= date && date <= r.to);
      if (vacation) date = vacation.to;
      else if (isWorkday(plan, date)) return true;
    }
    return false;
  }
  let current = 0,
    best = 0,
    previous;
  for (const date of dates) {
    if (previous && missed(previous, date)) current = 0;
    current++;
    best = Math.max(best, current);
    previous = date;
  }
  if (previous && missed(previous, today)) current = 0;
  return { current, best };
}

export function trends(plan, period, today = localDay()) {
  const from = shift(today, 1 - period);
  const rows = plan.sessions.filter((s) => s.date >= from && s.date <= today);
  const total = totals(rows, from, today);
  const previous = totals(plan.sessions, shift(from, -period), shift(from, -1));
  const byType = new Map();
  for (const s of rows) byType.set(s.type, (byType.get(s.type) || 0) + s.ms);
  const span = period === 7 ? 1 : period === 30 ? 5 : 10;
  const series = [];
  for (let i = 0; i < period; i += span) {
    const start = shift(from, i),
      end = shift(start, span - 1);
    series.push({ start, end, ...totals(rows, start, end) });
  }
  const active = new Set(
    rows.filter((s) => s.typed || s.deleted || s.pasted || s.ms).map((s) => s.date)
  ).size;
  return { total, previous, byType, series, active };
}
