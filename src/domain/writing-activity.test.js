import { it, expect } from 'vitest';
import { normalizePlan } from './writing-plan.js';
import { activityDays, monthDates, adjacentMonth } from './writing-activity.js';
it('agrupa sesiones por día y aplica la meta y pegado históricos', () => {
  const date = '2028-02-29';
  const plan = normalizePlan({
    daily: 500,
    history: [{ date, daily: 30, includePaste: true }],
    sessions: [
      { date, id: '1', typed: 20 },
      { date, id: '2', deleted: 5, pasted: 10 },
      { date: '2028-03-01', id: '3' },
    ],
  });
  const days = activityDays(plan);
  expect(days.size).toBe(1);
  expect(days.get(date)).toMatchObject({ credit: 30, daily: 30, met: true, net: 25 });
  expect(monthDates('2028-02').at(-1)).toBe(date);
  expect(adjacentMonth('2028-01', -1)).toBe('2027-12');
});
