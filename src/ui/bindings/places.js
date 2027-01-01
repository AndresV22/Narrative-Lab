import { createPlace } from '../../domain/models.js';
import {
  linkPlaceToCharacter,
  linkPlaceToPlot,
  linkPlaceToEvent,
  removeRelationship,
} from '../../narrative/relations.js';
import { showToast } from '../toast.js';
import { showConfirmModal } from '../ui-modals.js';

/**
 * @param {import('../../core/types.js').Place} place
 * @param {HTMLElement} main
 */
function syncPlaceFieldsFromDom(place, main) {
  const n = main.querySelector('[data-place-name]');
  if (n && 'value' in n) place.name = String(/** @type {HTMLInputElement} */ (n).value);
  const k = main.querySelector('[data-place-kind]');
  if (k && 'value' in k) {
    place.placeKind = /** @type {'ciudad'|'pueblo'|'pais'|'region'|'otro'} */ (
      /** @type {HTMLSelectElement} */ (k).value
    );
  }
}

export function bindPlacesView({ app, book, main, redraw }) {
  if (app.state.view === 'places') {
    if (!book.places) book.places = [];
    main.querySelector('[data-add-place]')?.addEventListener('click', () => {
      const p = createPlace({ name: 'Nuevo lugar' });
      book.places.push(p);
      app.persist();
      app.state.placeId = p.id;
      app.setView('place');
    });
    main.querySelectorAll('[data-open-place]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-open-place');
        if (id) {
          app.state.placeId = id;
          app.setView('place');
        }
      });
    });
    main.querySelectorAll('[data-del-place]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.getAttribute('data-del-place');
        if (id) app.deletePlaceById(id);
      });
    });
  }

  if (app.state.view === 'place' && app.state.placeId) {
    const place = book.places?.find((p) => p.id === app.state.placeId);
    if (place) {
      main.querySelector('[data-place-name]')?.insertAdjacentHTML('afterend',
        '<p class="text-xs text-nl-muted">El nombre y el tipo se guardan automáticamente.</p>');
      main.querySelectorAll('[data-place-name],[data-place-kind]').forEach((field) => {
        field.addEventListener('input', () => {
          syncPlaceFieldsFromDom(place, main);
          app.persist();
        });
      });
      main.querySelector('[data-back-places]')?.addEventListener('click', () => {
        syncPlaceFieldsFromDom(place, main);
        app.applyEditorHtml('place', place.id, null, app.editor?.getHtml() || place.description);
        app.persist();
        app.state.placeId = null;
        app.setView('places');
      });
      main.querySelector('[data-save-place]')?.addEventListener('click', () => {
        syncPlaceFieldsFromDom(place, main);
        app.applyEditorHtml('place', place.id, null, app.editor?.getHtml() || place.description);
        app.persist();
        app.state.placeId = null;
        app.setView('places');
      });
      main.querySelector('[data-del-place-editor]')?.addEventListener('click', () => {
        app.deletePlaceById(place.id);
      });
      main.querySelector('[data-place-add-char]')?.addEventListener('click', () => {
        syncPlaceFieldsFromDom(place, main);
        app.applyEditorHtml('place', place.id, null, app.editor?.getHtml() || place.description);
        const sel = /** @type {HTMLSelectElement | null} */ (
          main.querySelector('[data-place-sel-char]')
        );
        const charId = sel?.value?.trim();
        if (!charId) {
          showToast('Elige un personaje', 'warning');
          return;
        }
        linkPlaceToCharacter(book, place.id, charId, {});
        app.persist();
        if (sel) sel.value = '';
        redraw();
      });
      main.querySelector('[data-place-add-plot]')?.addEventListener('click', () => {
        syncPlaceFieldsFromDom(place, main);
        app.applyEditorHtml('place', place.id, null, app.editor?.getHtml() || place.description);
        const sel = /** @type {HTMLSelectElement | null} */ (
          main.querySelector('[data-place-sel-plot]')
        );
        const plotId = sel?.value?.trim();
        if (!plotId) {
          showToast('Elige una trama', 'warning');
          return;
        }
        linkPlaceToPlot(book, place.id, plotId, {});
        app.persist();
        if (sel) sel.value = '';
        redraw();
      });
      main.querySelector('[data-place-add-ev]')?.addEventListener('click', () => {
        syncPlaceFieldsFromDom(place, main);
        app.applyEditorHtml('place', place.id, null, app.editor?.getHtml() || place.description);
        const sel = /** @type {HTMLSelectElement | null} */ (
          main.querySelector('[data-place-sel-ev]')
        );
        const evId = sel?.value?.trim();
        if (!evId) {
          showToast('Elige un evento', 'warning');
          return;
        }
        linkPlaceToEvent(book, place.id, evId, {});
        app.persist();
        if (sel) sel.value = '';
        redraw();
      });
      main.querySelectorAll('[data-place-rel-rm]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const rid = btn.getAttribute('data-place-rel-rm');
          if (!rid) return;
          const ok = await showConfirmModal(app, {
            title: 'Quitar vínculo',
            message: '¿Quitar esta relación del lugar?',
            confirmLabel: 'Quitar',
            danger: true,
          });
          if (!ok) return;
          syncPlaceFieldsFromDom(place, main);
          app.applyEditorHtml('place', place.id, null, app.editor?.getHtml() || place.description);
          removeRelationship(book, rid);
          app.persist();
          redraw();
        });
      });
    }
  }
}
