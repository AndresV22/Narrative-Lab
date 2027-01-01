import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { App } from './app.js';
import { createEmptyWorkspace } from './domain/models.js';

let app;
beforeEach(async () => {
  vi.useFakeTimers();
  // jsdom no implementa la consulta de ancho de la ventana del editor.
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: vi.fn() }));
  document.body.innerHTML = '<div id="app-root"></div>';
  app = new App({ load: async () => createEmptyWorkspace(), save: vi.fn() });
  await app.init();
  document.querySelector('[data-act="new-book"]').click();
});

afterEach(() => {
  app.disposeEditor();
  vi.clearAllTimers();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  document.body.replaceChildren();
});

it('crea un libro desde la biblioteca y guarda su contenido una sola vez', async () => {
  expect(app.state.view).toBe('settings');
  expect(app.workspace.books).toHaveLength(1);
  app.applyEditorHtml('synopsis', null, null, '<p>Inicio</p>');
  await app.persistImmediate();
  await vi.advanceTimersByTimeAsync(5000);
  expect(app.repository.save).toHaveBeenCalledTimes(1);
  expect(app.repository.save.mock.calls[0][0].books[0].synopsis).toBe('<p>Inicio</p>');
});

it.each([
  ['characters', 'char', 'characters', 'characterId'],
  ['plots', 'plot', 'plots', 'plotId'],
  ['places', 'place', 'places', 'placeId'],
  ['notes', 'note', 'notes', 'noteId'],
  ['extras', 'extra', 'extraBlocks', 'extraId'],
  ['worldRules', 'world-rule', 'rules', 'worldRuleId'],
  ['acts', 'act', 'acts', 'actId'],
])('conecta el botón de creación de %s con el elemento seleccionado', (view, button, list, key) => {
  vi.spyOn(app, 'attachEditor').mockImplementation(() => {});
  app.setView(view);
  app.refreshMain();
  app.els.main.querySelector(`[data-add-${button}]`).click();
  const items = app.getCurrentBook()[list];
  expect(items).toHaveLength(1);
  expect(app.state[key]).toBe(items[0].id);
});

it('abre y cierra el asistente de relaciones', () => {
  app.setView('relations');
  const main = app.els.main;
  const modal = main.querySelector('[data-rel-modal]');
  main.querySelector('[data-rel-open-wizard]').click();
  expect(modal.classList.contains('hidden')).toBe(false);
  main.querySelector('[data-rel-modal-close]').click();
  expect(modal.classList.contains('hidden')).toBe(true);
});

it('el autoguardado de metadatos no sobrescribe otros campos de un libro anterior', async () => {
  const book = app.getCurrentBook();
  book.author = 'Autora original';
  book.category = 'Categoría antigua';
  const name = document.querySelector('[data-f="name"]');
  name.value = 'El faro';
  name.dispatchEvent(new Event('input', { bubbles: true }));
  await app.persistImmediate();
  expect(app.repository.save.mock.lastCall[0].books[0]).toMatchObject({
    name: 'El faro', author: 'Autora original', category: 'Categoría antigua',
  });
});
