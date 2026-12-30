import { afterEach, expect, it, vi } from 'vitest';
import { createWritingTracker } from './writing-tracker.js';
import { normalizePlan } from '../domain/writing-plan.js';
afterEach(() => vi.useRealTimers());
function setup() {
  vi.useFakeTimers();
  const book = {};
  const t = createWritingTracker(vi.fn());
  t.sync(book);
  const write = () => t.edit('scene', 'a', 'b', '', 'uno dos', 'insertText');
  return { book, t, write };
}
it('solo registra manuscrito, permite deshacer incluso tras cerrar una sesión', () => {
  const { book, t, write } = setup();
  t.edit('synopsis', '', '', '', 'texto');
  t.edit('chapter', 'b', '', 'uno', '<b>uno</b>');
  expect(book.writingPlan).toBeUndefined();
  const change = write();
  t.edit('scene', 'a', 'b', 'uno dos', 'uno dos tres', 'insertFromPaste');
  t.remove({ id: 'b', content: 'uno', scenes: [{ content: 'dos tres' }] });
  t.sync({});
  change(-1);
  const [s] = book.writingPlan.sessions;
  expect(s).toMatchObject({ typed: 0, pasted: 1, deleted: 3, chapter: 'b' });
  change(1);
  expect(s.typed).toBe(2);
});
it('pausa por inactividad y al ocultar y cierra tras media hora', () => {
  const { t, write } = setup();
  vi.setSystemTime(new Date(2027, 1, 5, 12));
  write();
  vi.advanceTimersByTime(6 * 60000);
  expect(t.paused).toBe(true);
  expect(t.active().ms).toBe(300000);
  write();
  t.pause();
  vi.advanceTimersByTime(60000);
  write();
  expect(t.active().ms).toBe(300000);
  vi.advanceTimersByTime(30 * 60000);
  expect(t.active()).toBeUndefined();
});
it('respeta el registro desactivado y separa una sesión manual a medianoche', () => {
  const { t, book, write } = setup();
  vi.setSystemTime(new Date(2027, 1, 5, 23, 59));
  book.writingPlan = normalizePlan({ auto: false });
  write();
  expect(t.active()).toBeUndefined();
  t.start('Revisión', 'b');
  vi.advanceTimersByTime(120000);
  t.pause();
  write();
  expect(book.writingPlan.sessions.map((s) => s.ms)).toEqual([60000, 60000]);
  expect(t.active().typed).toBe(0);
  t.resume();
  write();
  expect(t.active().typed).toBe(2);
});
