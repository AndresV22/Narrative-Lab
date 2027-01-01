import { resolveFragment } from '../../domain/fragments.js';
import { formatHighlightSource, inferChapterIdForSceneHighlight } from '../../editor/highlight-source.js';
import { showConfirmModal } from '../ui-modals.js';

function removalMessage(book, entry) {
  return '¿Quitar «' + entry.excerpt + '» de Frases destacadas?\nOrigen: ' +
    formatHighlightSource(book, entry) + '.\nEl texto permanecerá en el manuscrito.';
}

export function removeHighlight(book, id) {
  const entry = book.highlights.find((item) => item.id === id);
  if (!entry) return;
  const chapterId =
    entry.sourceKind === 'scene' ? inferChapterIdForSceneHighlight(book, entry) : entry.chapterId;
  const source = resolveFragment(book, entry.sourceKind, entry.sourceId, chapterId);
  const template = document.createElement('template');
  template.innerHTML = source.read();
  const marks = [...template.content.querySelectorAll('[data-nl-highlight-id]')].filter(
    (mark) => mark.dataset.nlHighlightId === id
  );
  for (const mark of marks) mark.replaceWith(...mark.childNodes);
  if (marks.length) source.write(template.innerHTML);
  book.highlights = book.highlights.filter((item) => item.id !== id);
}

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
        const entry = book.highlights.find(h => h.id === id);
        if (!entry) return;
        const ok = await showConfirmModal(app, {
          title: 'Eliminar frase destacada',
          message: removalMessage(book, entry),
          confirmLabel: 'Eliminar',
          danger: true,
        });
        if (!ok) return;
        removeHighlight(book, id);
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
          message: removalMessage(book, hl),
          confirmLabel: 'Eliminar',
          danger: true,
        });
        if (!ok) return;
        removeHighlight(book, hl.id);
        app.state.highlightId = null;
        app.persist();
        app.refresh();
      });
    }
  }
}
