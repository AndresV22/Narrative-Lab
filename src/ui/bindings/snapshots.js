import { createSnapshot } from '../../domain/models.js';
import { escapeHtml } from '../../core/utils.js';
import { showConfirmModal } from '../ui-modals.js';

function deepCloneBook(b) {
  return JSON.parse(JSON.stringify(b));
}

export function bindSnapshotsView({ app, book, main, redraw }) {
  main.querySelector('[data-save-snap]')?.addEventListener('click', () => {
    const inp = main.querySelector('[data-snap-label]');
    const label =
      inp && 'value' in inp ? String(/** @type {HTMLInputElement} */ (inp).value) : 'Snapshot';
    const snap = createSnapshot(label || 'Snapshot', { ...book, snapshots: [] });
    book.snapshots.unshift(snap);
    app.persist();
    redraw();
  });
  main.querySelectorAll('[data-snap-label-edit]').forEach((el) => {
    el.addEventListener('change', (e) => {
      const id = el.getAttribute('data-snap-label-edit');
      const s = id ? book.snapshots.find((x) => x.id === id) : undefined;
      if (!s) return;
      const v = String(/** @type {HTMLInputElement} */ (e.target).value).trim();
      s.label = v || 'Snapshot';
      app.persist();
    });
  });
  main.querySelectorAll('[data-del-snap]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.getAttribute('data-del-snap');
      if (!id) return;
      const ok = await showConfirmModal(app, {
        title: 'Eliminar snapshot',
        message: '¿Eliminar este snapshot? Esta acción no se puede deshacer.',
        confirmLabel: 'Eliminar',
        danger: true,
      });
      if (!ok) return;
      book.snapshots = book.snapshots.filter((x) => x.id !== id);
      app.persist();
      redraw();
    });
  });
  main.querySelectorAll('[data-restore]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.getAttribute('data-restore');
      const s = book.snapshots.find((x) => x.id === id);
      if (!s) return;
      const ok = await showConfirmModal(app, {
        title: 'Restaurar versión',
        message: '¿Restaurar esta versión? Se sobrescribirá el libro actual.',
        confirmLabel: 'Restaurar',
        danger: true,
      });
      if (!ok) return;
      const idx = app.workspace.books.findIndex((b) => b.id === book.id);
      if (idx >= 0) {
        const restored = deepCloneBook(s.payload);
        // El vínculo a la serie pertenece al libro actual, incluso en copias antiguas.
        restored.id = book.id;
        if (book.exportHistory) restored.exportHistory = book.exportHistory;
        if (book.writingPlan) {
          restored.writingPlan = book.writingPlan;
          restored.wordGoal = book.wordGoal;
        }
        restored.snapshots = [createSnapshot('Antes de restaurar', { ...book, snapshots: [] }), ...book.snapshots];
        app.workspace.books[idx] = restored;
        app.persist();
        app.refresh();
      }
    });
  });
  const compare = main.querySelector('[data-snap-compare]');
  const versions = [...main.querySelectorAll('[data-snap-diff-a],[data-snap-diff-b]')];
  function checkVersions() {
    const [a,b] = versions;
    compare.disabled = !a.value || !b.value || a.value === b.value;
    main.querySelector('[data-compare-help]').textContent = book.snapshots.length < 2
      ? 'Guarda al menos dos versiones para comparar.'
      : compare.disabled ? 'Elige dos versiones distintas.' : 'Compara palabras, estructura y capítulos.';
    main.querySelector('[data-snap-diff-result]').classList.add('hidden');
  }
  if (compare) {
    versions.forEach(el => el.addEventListener('change',checkVersions));
    checkVersions();
  }
  compare?.addEventListener('click', async () => {
    const idA = /** @type {HTMLSelectElement} */ (main.querySelector('[data-snap-diff-a]'))?.value;
    const idB = /** @type {HTMLSelectElement} */ (main.querySelector('[data-snap-diff-b]'))?.value;
    if (!idA || !idB || idA === idB) {
      alert('Elige dos snapshots distintos.');
      return;
    }
    const sa = book.snapshots.find((x) => x.id === idA);
    const sb = book.snapshots.find((x) => x.id === idB);
    if (!sa || !sb) return;
    const { diffBookPayloads } = await import('../../narrative/snapshot-diff.js');
    const d = diffBookPayloads(sa.payload, sb.payload);
    const out = main.querySelector('[data-snap-diff-result]');
    if (!out) return;
    out.classList.remove('hidden');
    const titleForChapterId = (chid) => {
      const ch = book.chapters.find((c) => c.id === chid);
      return ch ? ch.title : chid;
    };
    const chapterLines = d.changedChapters
      .map(
        (id) =>
          `<li>${escapeHtml(titleForChapterId(id))} <span class="text-nl-muted">(${escapeHtml(id)})</span></li>`
      )
      .join('');
    const sign = (n) => (n >= 0 ? `+${n}` : String(n));
    out.innerHTML = `
        <p><strong class="text-slate-200">Δ palabras:</strong> ${sign(d.deltaWords)}</p>
        <p><strong class="text-slate-200">Estructura:</strong> capítulos ${sign(d.deltaChapters)}, escenas ${sign(d.deltaScenes)}, personajes ${sign(
          d.deltaCharacters
        )}, eventos ${sign(d.deltaEvents)}, tramas ${sign(d.deltaPlots)}, lugares ${sign(d.deltaPlaces)}, relaciones ${sign(d.deltaRelationships)}</p>
        <p class="text-slate-200 font-medium mt-2">Capítulos cambiados (${d.changedChapters.length})</p>
        <ul class="list-disc pl-4 space-y-0.5 max-h-32 overflow-y-auto nl-scroll">${chapterLines || '<li class="text-nl-muted">Ninguno</li>'}</ul>
      `;
  });
}
