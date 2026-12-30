import { it, expect } from 'vitest';
import { normalizePlan } from './writing-plan.js';
import {
  trends,
  writingStreak,
  activityDays,
  monthDates,
  adjacentMonth,
} from './writing-activity.js';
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

it('las rachas respetan el fin de semana, vacaciones, pegado y el día en curso', () => {
  const plan = normalizePlan({
    breaks: [{ from: '2027-01-11', to: '2027-01-11' }],
    sessions: [
      { id: '1', date: '2027-01-08', typed: 1 },
      { id: '2', date: '2027-01-12', typed: 1 },
      { id: '3', date: '2027-01-13', pasted: 4 },
    ],
  });
  expect(writingStreak(plan, '2027-01-13')).toEqual({ current: 2, best: 2 });
  expect(writingStreak(plan, '2027-01-14')).toEqual({ current: 0, best: 2 });
  plan.includePaste = true;
  expect(writingStreak(plan, '2027-01-14').current).toBe(3);
});

it('compara periodos contiguos, agrupa por actividad y cuenta días únicos', () => {
  const plan = normalizePlan({
    sessions: [
      { date: '2027-01-01', id: 'a', typed: 5 },
      { date: '2027-01-02', id: 'b', typed: 11, ms: 60000 },
      { date: '2027-01-02', id: 'c', type: 'Revisión', ms: 80000, deleted: 3 },
    ],
  });
  const result = trends(plan, 7, '2027-01-08');
  expect(result.previous.typed).toBe(5);
  expect(result.series[0].net).toBe(8);
  expect(result.active).toBe(1);
  expect(result.byType.get('Revisión')).toBe(80000);
  expect(trends(plan, 90, '2027-01-08').series).toHaveLength(9);
});
