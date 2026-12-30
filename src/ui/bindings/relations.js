import { escapeHtml, sortByOrder } from '../../core/utils.js';
import {
  linkCharacterToChapter,
  linkCharacterToScene,
  linkEventToEvent,
  linkCharacterToCharacter,
  linkCharacterToEvent,
  linkPlotToCharacter,
  linkPlotToEvent,
  linkPlotToChapter,
  linkPlaceToCharacter,
  linkPlaceToPlot,
  linkPlaceToEvent,
  removeRelationship,
} from '../../narrative/relations.js';
import { showToast } from '../toast.js';
import { showConfirmModal } from '../ui-modals.js';
import { rerenderRightPanelChrome } from './shared.js';

export function bindRelationsView({ app, book, main, redraw }) {
  const modal = main.querySelector('[data-rel-modal]');
  function createLink(link) {
    const before = book.relationships.length;
    link();
    if (book.relationships.length === before) {
      showToast('Esta relación ya existe. Puedes editarla en el listado.', 'warning');
      return;
    }
    app.persist();
    closeModal();
    redraw();
    rerenderRightPanelChrome(app);
    showToast('Relación creada');
  }
  const showWizardType = () => {
    main.querySelector('[data-rel-wiz-type]')?.classList.remove('hidden');
    main.querySelector('[data-rel-wiz-form]')?.classList.add('hidden');
  };
  const openModal = () => {
    if (modal instanceof HTMLElement) {
      modal.classList.remove('hidden');
      modal.classList.add('flex', 'items-center', 'justify-center');
      showWizardType();
    }
  };
  const closeModal = () => {
    if (modal instanceof HTMLElement) {
      modal.classList.add('hidden');
      modal.classList.remove('flex', 'items-center', 'justify-center');
    }
  };
  main.querySelector('[data-rel-open-wizard]')?.addEventListener('click', openModal);
  main.querySelector('[data-rel-modal-close]')?.addEventListener('click', closeModal);
  modal?.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });
  main.querySelector('[data-rel-wiz-back]')?.addEventListener('click', showWizardType);
  const panels = ['pc', 'ps', 'ee', 'cc', 'ce', 'plc', 'ple', 'plch', 'plcc', 'plpp', 'plev'];
  main.querySelectorAll('[data-rel-wiz-pick]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const k = btn.getAttribute('data-rel-wiz-pick');
      main.querySelector('[data-rel-wiz-type]')?.classList.add('hidden');
      const form = main.querySelector('[data-rel-wiz-form]');
      form?.classList.remove('hidden');
      for (const p of panels) {
        main.querySelector(`[data-rel-wiz-panel-${p}]`)?.classList.toggle('hidden', p !== k);
      }
      if (k === 'ps') {
        const wzCh = main.querySelector('[data-wz-ps-ch]');
        const wzSc = main.querySelector('[data-wz-ps-sc]');
        if (wzCh && wzSc) {
          const chId = /** @type {HTMLSelectElement} */ (wzCh).value;
          const ch = book.chapters.find((c) => c.id === chId);
          wzSc.innerHTML =
            '<option value="">Escena</option>' +
            (ch
              ? sortByOrder(ch.scenes, 'order')
                  .map((s) => `<option value="${s.id}">${escapeHtml(s.title)}</option>`)
                  .join('')
              : '');
        }
      }
    });
  });
  main.querySelector('[data-wz-ps-ch]')?.addEventListener('change', () => {
    const chId = /** @type {HTMLSelectElement} */ (main.querySelector('[data-wz-ps-ch]')).value;
    const ch = book.chapters.find((c) => c.id === chId);
    const wzSc = main.querySelector('[data-wz-ps-sc]');
    if (!wzSc) return;
    wzSc.innerHTML =
      '<option value="">Escena</option>' +
      (ch
        ? sortByOrder(ch.scenes, 'order')
            .map((s) => `<option value="${s.id}">${escapeHtml(s.title)}</option>`)
            .join('')
        : '');
  });
  main.querySelector('[data-wz-pc-add]')?.addEventListener('click', () => {
    const c = /** @type {HTMLSelectElement} */ (main.querySelector('[data-wz-pc-char]'));
    const h = /** @type {HTMLSelectElement} */ (main.querySelector('[data-wz-pc-ch]'));
    const d = /** @type {HTMLTextAreaElement} */ (main.querySelector('[data-wz-pc-desc]'));
    if (!c?.value || !h?.value) return showToast('Completa la selección para vincular', 'warning');
    createLink(() =>
      linkCharacterToChapter(book, c.value, h.value, { description: d?.value || '' })
    );
  });
  main.querySelector('[data-wz-ps-add]')?.addEventListener('click', () => {
    const c = /** @type {HTMLSelectElement} */ (main.querySelector('[data-wz-ps-char]'));
    const chId = /** @type {HTMLSelectElement} */ (main.querySelector('[data-wz-ps-ch]')).value;
    const scId = /** @type {HTMLSelectElement} */ (main.querySelector('[data-wz-ps-sc]')).value;
    const d = /** @type {HTMLTextAreaElement} */ (main.querySelector('[data-wz-ps-desc]'));
    if (!c?.value || !chId || !scId)
      return showToast('Completa la selección para vincular', 'warning');
    createLink(() =>
      linkCharacterToScene(book, c.value, chId, scId, { description: d?.value || '' })
    );
  });
  main.querySelector('[data-wz-ee-add]')?.addEventListener('click', () => {
    const a = /** @type {HTMLSelectElement} */ (main.querySelector('[data-wz-ee-a]')).value;
    const b = /** @type {HTMLSelectElement} */ (main.querySelector('[data-wz-ee-b]')).value;
    const d = /** @type {HTMLTextAreaElement} */ (main.querySelector('[data-wz-ee-desc]'));
    if (a && a === b) return showToast('Selecciona dos elementos distintos', 'warning');
    if (!a || !b) return showToast('Completa la selección para vincular', 'warning');
    createLink(() => linkEventToEvent(book, a, b, { description: d?.value || '' }));
  });
  main.querySelector('[data-wz-cc-add]')?.addEventListener('click', () => {
    const a = /** @type {HTMLSelectElement} */ (main.querySelector('[data-wz-cc-a]')).value;
    const b = /** @type {HTMLSelectElement} */ (main.querySelector('[data-wz-cc-b]')).value;
    const role = /** @type {HTMLSelectElement} */ (main.querySelector('[data-wz-cc-role]')).value;
    const d = /** @type {HTMLTextAreaElement} */ (main.querySelector('[data-wz-cc-desc]'));
    if (a && a === b) return showToast('Selecciona dos elementos distintos', 'warning');
    if (!a || !b) return showToast('Completa la selección para vincular', 'warning');
    if (!role) {
      showToast('Elige el tipo de vínculo entre personajes', 'warning');
      return;
    }
    createLink(() => linkCharacterToCharacter(book, a, b, { role, description: d?.value || '' }));
  });
  main.querySelector('[data-wz-ce-add]')?.addEventListener('click', () => {
    const c = /** @type {HTMLSelectElement} */ (main.querySelector('[data-wz-ce-char]'))?.value;
    const ev = /** @type {HTMLSelectElement} */ (main.querySelector('[data-wz-ce-ev]'))?.value;
    const d = /** @type {HTMLTextAreaElement} */ (main.querySelector('[data-wz-ce-desc]'));
    if (!c || !ev) return showToast('Completa la selección para vincular', 'warning');
    createLink(() => linkCharacterToEvent(book, c, ev, { description: d?.value || '' }));
  });
  main.querySelector('[data-wz-plc-add]')?.addEventListener('click', () => {
    const plotId = /** @type {HTMLSelectElement} */ (main.querySelector('[data-wz-plc-plot]'))
      ?.value;
    const charId = /** @type {HTMLSelectElement} */ (main.querySelector('[data-wz-plc-char]'))
      ?.value;
    const d = /** @type {HTMLTextAreaElement} */ (main.querySelector('[data-wz-plc-desc]'));
    if (!plotId || !charId) return showToast('Completa la selección para vincular', 'warning');
    createLink(() => linkPlotToCharacter(book, plotId, charId, { description: d?.value || '' }));
  });
  main.querySelector('[data-wz-ple-add]')?.addEventListener('click', () => {
    const plotId = /** @type {HTMLSelectElement} */ (main.querySelector('[data-wz-ple-plot]'))
      ?.value;
    const evId = /** @type {HTMLSelectElement} */ (main.querySelector('[data-wz-ple-ev]'))?.value;
    const d = /** @type {HTMLTextAreaElement} */ (main.querySelector('[data-wz-ple-desc]'));
    if (!plotId || !evId) return showToast('Completa la selección para vincular', 'warning');
    createLink(() => linkPlotToEvent(book, plotId, evId, { description: d?.value || '' }));
  });
  main.querySelector('[data-wz-plch-add]')?.addEventListener('click', () => {
    const plotId = /** @type {HTMLSelectElement} */ (main.querySelector('[data-wz-plch-plot]'))
      ?.value;
    const chId = /** @type {HTMLSelectElement} */ (main.querySelector('[data-wz-plch-ch]'))?.value;
    const d = /** @type {HTMLTextAreaElement} */ (main.querySelector('[data-wz-plch-desc]'));
    if (!plotId || !chId) return showToast('Completa la selección para vincular', 'warning');
    createLink(() => linkPlotToChapter(book, plotId, chId, { description: d?.value || '' }));
  });
  main.querySelector('[data-wz-plcc-add]')?.addEventListener('click', () => {
    const placeId = /** @type {HTMLSelectElement} */ (main.querySelector('[data-wz-plcc-place]'))
      ?.value;
    const charId = /** @type {HTMLSelectElement} */ (main.querySelector('[data-wz-plcc-char]'))
      ?.value;
    const d = /** @type {HTMLTextAreaElement} */ (main.querySelector('[data-wz-plcc-desc]'));
    if (!placeId || !charId) return showToast('Completa la selección para vincular', 'warning');
    createLink(() => linkPlaceToCharacter(book, placeId, charId, { description: d?.value || '' }));
  });
  main.querySelector('[data-wz-plpp-add]')?.addEventListener('click', () => {
    const placeId = /** @type {HTMLSelectElement} */ (main.querySelector('[data-wz-plpp-place]'))
      ?.value;
    const plotId = /** @type {HTMLSelectElement} */ (main.querySelector('[data-wz-plpp-plot]'))
      ?.value;
    const d = /** @type {HTMLTextAreaElement} */ (main.querySelector('[data-wz-plpp-desc]'));
    if (!placeId || !plotId) return showToast('Completa la selección para vincular', 'warning');
    createLink(() => linkPlaceToPlot(book, placeId, plotId, { description: d?.value || '' }));
  });
  main.querySelector('[data-wz-plev-add]')?.addEventListener('click', () => {
    const placeId = /** @type {HTMLSelectElement} */ (main.querySelector('[data-wz-plev-place]'))
      ?.value;
    const evId = /** @type {HTMLSelectElement} */ (main.querySelector('[data-wz-plev-ev]'))?.value;
    const d = /** @type {HTMLTextAreaElement} */ (main.querySelector('[data-wz-plev-desc]'));
    if (!placeId || !evId) return showToast('Completa la selección para vincular', 'warning');
    createLink(() => linkPlaceToEvent(book, placeId, evId, { description: d?.value || '' }));
  });

  const chSel = main.querySelector('[data-rel-ps-ch]');
  const scSel = main.querySelector('[data-rel-ps-sc]');
  chSel?.addEventListener('change', () => {
    const chId = /** @type {HTMLSelectElement} */ (chSel).value;
    const ch = book.chapters.find((c) => c.id === chId);
    if (!scSel) return;
    scSel.innerHTML =
      '<option value="">Escena</option>' +
      (ch
        ? sortByOrder(ch.scenes, 'order')
            .map((s) => `<option value="${s.id}">${escapeHtml(s.title)}</option>`)
            .join('')
        : '');
  });
  main.querySelector('[data-rel-pc-add]')?.addEventListener('click', () => {
    const c = /** @type {HTMLSelectElement} */ (main.querySelector('[data-rel-pc-char]'));
    const h = /** @type {HTMLSelectElement} */ (main.querySelector('[data-rel-pc-ch]'));
    if (!c?.value || !h?.value) return showToast('Completa la selección para vincular', 'warning');
    createLink(() => linkCharacterToChapter(book, c.value, h.value));
  });
  main.querySelector('[data-rel-ps-add]')?.addEventListener('click', () => {
    const c = /** @type {HTMLSelectElement} */ (main.querySelector('[data-rel-ps-char]'));
    const chId = /** @type {HTMLSelectElement} */ (main.querySelector('[data-rel-ps-ch]')).value;
    const scId = /** @type {HTMLSelectElement} */ (main.querySelector('[data-rel-ps-sc]')).value;
    if (!c?.value || !chId || !scId)
      return showToast('Completa la selección para vincular', 'warning');
    createLink(() => linkCharacterToScene(book, c.value, chId, scId));
  });
  main.querySelector('[data-rel-ee-add]')?.addEventListener('click', () => {
    const a = /** @type {HTMLSelectElement} */ (main.querySelector('[data-rel-ee-a]')).value;
    const b = /** @type {HTMLSelectElement} */ (main.querySelector('[data-rel-ee-b]')).value;
    if (a && a === b) return showToast('Selecciona dos elementos distintos', 'warning');
    if (!a || !b) return showToast('Completa la selección para vincular', 'warning');
    createLink(() => linkEventToEvent(book, a, b));
  });
  main.querySelector('[data-rel-cc-add]')?.addEventListener('click', () => {
    const a = /** @type {HTMLSelectElement} */ (main.querySelector('[data-rel-cc-a]')).value;
    const b = /** @type {HTMLSelectElement} */ (main.querySelector('[data-rel-cc-b]')).value;
    const role = /** @type {HTMLSelectElement} */ (main.querySelector('[data-rel-cc-role]')).value;
    if (a && a === b) return showToast('Selecciona dos elementos distintos', 'warning');
    if (!a || !b) return showToast('Completa la selección para vincular', 'warning');
    if (!role) {
      showToast('Elige el tipo de vínculo', 'warning');
      return;
    }
    createLink(() => linkCharacterToCharacter(book, a, b, { role }));
  });
  main.querySelectorAll('[data-rel-del]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.getAttribute('data-rel-del');
      if (!id) return;
      const ok = await showConfirmModal(app, {
        title: 'Eliminar relación',
        message: '¿Eliminar esta relación del mapa?',
        confirmLabel: 'Eliminar',
        danger: true,
      });
      if (!ok) return;
      removeRelationship(book, id);
      app.persist();
      redraw();
    });
  });
  book.relationships?.forEach((r) => {
    main.querySelector(`[data-rel-desc="${r.id}"]`)?.addEventListener('change', (e) => {
      r.description = /** @type {HTMLTextAreaElement} */ (e.target).value;
      app.persist();
    });
    main.querySelector(`[data-rel-visible="${r.id}"]`)?.addEventListener('change', (e) => {
      r.disabled = !(/** @type {HTMLInputElement} */ (e.target).checked);
      app.persist();
    });
  });
}
