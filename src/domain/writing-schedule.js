import { monday, shift, localDay, totals } from './writing-plan.js';

export function weeklyPlan(plan, date) {
  const start = monday(date);
  return (
    plan.weeks.find((w) => w.date === start) ?? {
      date: start,
      days: plan.days,
      minutes: 0,
      chapters: [],
    }
  );
}
export function setWeek(plan, week) {
  plan.weeks = plan.weeks.filter((w) => w.date !== week.date).concat(week);
}
export function isWorkday(plan, date) {
  return (
    weeklyPlan(plan, date).days.includes((new Date(date).getUTCDay() + 6) % 7) &&
    !plan.breaks.some((r) => date >= r.from && date <= r.to)
  );
}

// Cuenta semanas enteras de una vez y descuenta descansos sin duplicar solapamientos.
function available(plan, start, end) {
  const weeks = new Map(plan.weeks.map((w) => [w.date, w.days]));
  let count = 0;
  for (let date = monday(start); date.length === 10 && date <= end; date = shift(date, 7)) {
    const days = weeks.get(date) ?? plan.days;
    const last = shift(date, 6);
    const breaks = plan.breaks.filter((r) => r.to >= date && r.from <= last);
    if (!breaks.length && date >= start && last <= end) count += days.length;
    else
      count += days.filter((n) => {
        const d = shift(date, n);
        return d >= start && d <= end && !breaks.some((r) => r.from <= d && d <= r.to);
      }).length;
  }
  return count;
}

function completion(plan, start, remaining, rate) {
  if (!rate || remaining <= 0) return '';
  let left = Math.ceil(remaining / rate);
  // Evita recorrer plazos inverosímiles con metas desproporcionadas.
  for (let i = 0; i < 36525; i++) {
    const date = shift(start, i);
    if (isWorkday(plan, date) && --left <= 0) return date;
  }
  return '';
}

export function forecast(plan, goal, total, today = localDay()) {
  const remaining = Math.max(0, goal - total);
  if (!goal || !remaining) return { remaining, complete: !!goal };
  const scheduled = isWorkday(plan, today);
  const credit = totals(plan.sessions, today, today, plan.includePaste).credit;
  const deadline = plan.mode === 'deadline' && plan.deadline;
  const workdays = deadline ? available(plan, today, deadline) : 0;
  const rate = plan.daily || Math.ceil(plan.weekly / plan.days.length);
  const pending = deadline
    ? workdays
      ? Math.ceil(remaining / workdays)
      : 0
    : Math.max(0, rate - credit);
  const planned = deadline
    ? workdays
      ? deadline
      : ''
    : completion(plan, shift(today, 1), remaining - (scheduled ? pending : 0), rate);
  const windowStart = shift(today, -27);
  const dates = plan.sessions
    .map((s) => s.date)
    .filter((d) => d >= windowStart && d <= today)
    .sort();
  let pace = 0;
  if (dates.length) {
    const net = totals(plan.sessions, dates[0], today).net;
    const span = (Date.parse(today) - Date.parse(dates[0])) / 86400000 + 1;
    pace = Math.max(0, net / span);
  }
  const duration = pace ? Math.ceil(remaining / pace) : 0;
  return {
    remaining,
    scheduled,
    workdays,
    pending,
    planned: scheduled && pending >= remaining ? today : planned,
    pace,
    estimated: duration && duration <= 36525 ? shift(today, duration) : '',
  };
}
