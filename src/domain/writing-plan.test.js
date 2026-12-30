import { expect, it } from 'vitest';
import { buildExportPayload, parseAndValidate } from './import-export-workspace.js';
import { createEmptyBook, createSnapshot } from './models.js';
import { normalizePlan, progress, saveTargets } from './writing-plan.js';
const copy = (book) =>
  buildExportPayload(parseAndValidate({ schemaVersion: 7, books: [book] }).workspace).books[0];
it('conserva el manuscrito y la meta anterior sin exigir datos de planificación', () => {
  const old = { ...createEmptyBook(), wordGoal: 14600, prologue: '<p>Texto original</p>' };
  expect(copy(old)).toMatchObject({ wordGoal: 14600, prologue: old.prologue });
  expect(copy(old)).not.toHaveProperty('writingPlan');
  const plan = normalizePlan({
    daily: 100,
    auto: false,
    weeks: [{ date: '2026-12-28', days: [1], minutes: 20, chapters: ['a'] }],
    sessions: [{ id: 'a', date: '2026-12-28', typed: 20, pasted: 9, ms: 2400 }],
  });
  saveTargets(plan, '2026-12-28');
  const book = { ...old, writingPlan: plan };
  expect(copy(copy(book)).writingPlan).toEqual(plan);
  expect(createSnapshot('Prueba', book).payload).not.toHaveProperty('writingPlan');
});
it('separa día local, semana desde lunes y mes incluso en Año Nuevo', () => {
  const plan = normalizePlan({
    sessions: ['2026-12-27', '2026-12-31', '2027-01-01', '2027-01-02'].map((date) => ({
      id: date,
      date,
      typed: 10,
      deleted: 2,
      pasted: 8,
    })),
  });
  expect(progress(plan, '2027-01-01').map((x) => x.credit)).toEqual([10, 20, 10]);
  plan.includePaste = true;
  expect(progress(plan, '2027-01-01')[0]).toMatchObject({ credit: 18, net: 16 });
  saveTargets(plan, '2027-01-01');
  plan.daily = 900;
  saveTargets(plan, '2027-01-02');
  expect(plan.history.map((h) => h.daily)).toEqual([0, 900]);
});

it('conserva entradas de diario y abre planes previos sin diario', () => {
  const book = createEmptyBook();
  expect(copy({ ...book, writingPlan: { daily: 40 } }).writingPlan.journal).toEqual([]);
  const entry = { date: '2027-01-01', note: 'Una idea <br>', next: 'Revisar el final' };
  expect(copy({ ...book, writingPlan: { journal: [entry, null] } }).writingPlan.journal).toEqual([
    entry,
  ]);
});

it('conserva hitos manuales y por extensión en un respaldo', () => {
  const milestones = [
    { title: 'Releer', words: 0, date: '', done: true },
    { title: 'Inicio', words: 25, date: '2027-01-01', done: false },
  ];
  expect(
    copy({ ...createEmptyBook(), writingPlan: { milestones } }).writingPlan.milestones
  ).toEqual(milestones);
});
