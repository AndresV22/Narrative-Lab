import { it, expect, vi } from 'vitest';
import { bindGraphView } from './graph.js';

it('una carga atrasada no desmonta el mapa de una vista posterior', async () => {
  const main = document.createElement('main');
  main.innerHTML = '<div data-graph-host></div>';
  const app = { state: {} };
  bindGraphView({ main, app, book: {} });
  main.replaceChildren();
  const current = { destroy: vi.fn() };
  app.graphHandle = current;
  await vi.dynamicImportSettled();
  expect(current.destroy).not.toHaveBeenCalled();
  expect(app.graphHandle).toBe(current);
});
