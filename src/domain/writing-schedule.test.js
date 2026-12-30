import { expect, it } from 'vitest';
import { normalizePlan } from './writing-plan.js';
import { forecast, setWeek, weeklyPlan } from './writing-schedule.js';
const monday = '2027-01-04';
it('recalcula el esfuerzo con días laborables, vacaciones y cambios semanales', () => {
  const p = normalizePlan({
    mode: 'deadline',
    deadline: '2027-01-10',
    breaks: [
      { from: '2027-01-05', to: '2027-01-06' },
      { from: '2027-01-06', to: '2027-01-06' },
    ],
  });
  expect(forecast(p, 1000, 200, monday)).toMatchObject({ workdays: 3, pending: 267 });
  setWeek(p, { date: monday, days: [0, 6], minutes: 30, chapters: ['1'] });
  expect(forecast(p, 1000, 300, monday)).toMatchObject({ workdays: 2, pending: 350 });
  expect(weeklyPlan(p, '2027-01-10').minutes).toBe(30);
  expect(weeklyPlan(p, '2027-01-11').days).toHaveLength(5);
  setWeek(p, { date: monday, days: [] });
  expect(forecast(p, 1000, 300, monday)).toMatchObject({ workdays: 0, planned: '' });
});
it('proyecta por ritmo elegido y por avance neto reciente sin sumar el trabajo de hoy dos veces', () => {
  const p = normalizePlan({
    weekly: 500,
    sessions: [{ id: '1', date: monday, typed: 100, deleted: 50 }],
  });
  expect(forecast(p, 1000, 500, monday)).toMatchObject({
    pending: 0,
    planned: '2027-01-11',
    estimated: '2027-01-14',
    pace: 50,
  });
  expect(forecast(p, 500, 500, monday).complete).toBe(true);
  expect(forecast(p, 0, 500, monday).complete).toBe(false);
  expect(forecast(p, 1000, 500, '2027-02-15').estimated).toBe('');
});
