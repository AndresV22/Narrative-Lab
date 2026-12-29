import { showConfirmModal } from '../ui-modals.js';

export function bindHighlightsView({ app, book, main, redraw }) {
  if (!app.state.highlightId) {
    main.querySelectorAll('[data-open-hl]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-open-hl');
        if (id) app.openHighlightEditor(id);
      });
    });
    main.querySelectorAll('[data-del-hl]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-del-hl');
        if (!id) return;
        const ok = await showConfirmModal(app, {
          title: 'Eliminar frase destacada',
          message: '¿Eliminar esta frase destacada?',
          confirmLabel: 'Eliminar',
          danger: true,
        });
        if (!ok) return;
        book.highlights = book.highlights.filter((x) => x.id !== id);
        app.persist();
        redraw();
      });
    });
  }

  if (app.state.highlightId) {
    const hl = book.highlights?.find((x) => x.id === app.state.highlightId);
    if (hl) {
      main.querySelector('[data-back-highlights]')?.addEventListener('click', () => {
        app.state.highlightId = null;
        app.refresh();
      });
      main.querySelector(`[data-save-hl="${hl.id}"]`)?.addEventListener('click', () => {
        const desc = main.querySelector(`[data-hl-desc="${hl.id}"]`);
        const sel = main.querySelector(`[data-hl-char="${hl.id}"]`);
        hl.description =
          desc && 'value' in desc ? String(/** @type {HTMLTextAreaElement} */ (desc).value) : '';
        hl.characterId =
          sel && 'value' in sel ? String(/** @type {HTMLSelectElement} */ (sel).value) : '';
        app.persist();
        app.state.highlightId = null;
        app.refresh();
      });
      main.querySelector(`[data-go-hl="${hl.id}"]`)?.addEventListener('click', () => {
        app.openHighlightSource(hl);
      });
      main.querySelector(`[data-del-hl="${hl.id}"]`)?.addEventListener('click', async () => {
        const ok = await showConfirmModal(app, {
          title: 'Eliminar frase destacada',
          message: '¿Eliminar esta frase destacada?',
          confirmLabel: 'Eliminar',
          danger: true,
        });
        if (!ok) return;
        book.highlights = book.highlights.filter((x) => x.id !== hl.id);
        app.state.highlightId = null;
        app.persist();
        app.refresh();
      });
    }
  }
}
