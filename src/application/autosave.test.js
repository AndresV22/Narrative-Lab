import { beforeEach, afterEach, expect, it, vi } from 'vitest';
import { createAutosave } from './autosave.js';

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.clearAllTimers();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

it('agrupa cambios desde la última edición y comunica el estado', async () => {
  const save = vi.fn();
  const status = vi.fn();
  const autosave = createAutosave({ save }, 100);
  autosave.onStatus(status);
  autosave.schedule({ books: [] });
  await vi.advanceTimersByTimeAsync(80);
  const latest = { books: [{ name: 'Noche' }] };
  autosave.schedule(latest);
  await vi.advanceTimersByTimeAsync(99);
  expect(save).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(1);
  expect(save.mock.calls).toEqual([[latest]]);
  expect(status.mock.calls.flat()).toEqual(['saving', 'saved']);
  await vi.advanceTimersByTimeAsync(1500);
  expect(status).toHaveBeenLastCalledWith('idle');
});

it('cambiar el intervalo cancela el pendiente y afecta a las siguientes ediciones', async () => {
  const save = vi.fn();
  const autosave = createAutosave({ save }, 50);
  autosave.schedule({});
  autosave.setDelay(200);
  autosave.schedule({ books: [] });
  await vi.advanceTimersByTimeAsync(199);
  expect(save).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(1);
  expect(save).toHaveBeenCalledTimes(1);
});

it('cancelar un guardado no afecta a otra instancia', async () => {
  const save = vi.fn();
  const first = createAutosave({ save }, 100);
  const second = createAutosave({ save }, 100);
  first.schedule({ books: [] });
  second.schedule({ books: ['B'] });
  first.cancel();
  await vi.advanceTimersByTimeAsync(100);
  expect(save.mock.calls).toEqual([[{ books: ['B'] }]]);
});

it('notifica errores en segundo plano y propaga los de guardado inmediato', async () => {
  const error = new Error('Sin espacio');
  const save = vi.fn().mockRejectedValue(error);
  const status = vi.fn();
  vi.spyOn(console, 'error').mockImplementation(() => {});
  const autosave = createAutosave({ save }, 100);
  autosave.onStatus(status);
  autosave.schedule({});
  await vi.advanceTimersByTimeAsync(100);
  expect(status.mock.calls.flat()).toEqual(['saving', 'error']);
  await expect(autosave.flush({})).rejects.toBe(error);
});
