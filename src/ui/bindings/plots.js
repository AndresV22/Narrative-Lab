import { createPlot, createPlotMilestone } from '../../domain/models.js';
import {
  linkPlotToCharacter,
  linkPlotToEvent,
  linkPlotToChapter,
  removeRelationship,
} from '../../narrative/relations.js';
import { showToast } from '../toast.js';
import { showConfirmModal } from '../ui-modals.js';

/**
 * @param {import('../../core/types.js').Plot} plot
 * @param {HTMLElement} main
 */
function syncPlotFieldsFromDom(plot, main) {
  const title = main.querySelector('[data-plot-title]');
  if (title && 'value' in title) plot.title = String(/** @type {HTMLInputElement} */ (title).value);
  const k = main.querySelector('[data-plot-kind]');
  if (k && 'value' in k) {
    plot.plotKind = /** @type {'principal'|'secundaria'|'subtrama'} */ (
      /** @type {HTMLSelectElement} */ (k).value
    );
  }
  const st = main.querySelector('[data-plot-status]');
  if (st && 'value' in st) {
    plot.status = /** @type {'no_iniciada'|'en_desarrollo'|'resuelta'} */ (
      /** @type {HTMLSelectElement} */ (st).value
    );
  }
  const g = main.querySelector('[data-plot-goal]');
  if (g && 'value' in g) plot.narrativeGoal = String(/** @type {HTMLTextAreaElement} */ (g).value);
  const cf = main.querySelector('[data-plot-conflict]');
  if (cf && 'value' in cf)
    plot.mainConflict = String(/** @type {HTMLTextAreaElement} */ (cf).value);
  const pr = main.querySelector('[data-plot-progress]');
  if (pr && 'value' in pr) {
    const n = parseInt(String(/** @type {HTMLInputElement} */ (pr).value), 10);
    plot.progressPercent = Number.isNaN(n) ? 0 : Math.max(0, Math.min(100, n));
  }
  /** @type {import('../../core/types.js').PlotMilestone[]} */
  const milestones = [];
  main.querySelectorAll('[data-mile-title]').forEach((el, i) => {
    const id = el.getAttribute('data-mile-title');
    if (!id) return;
    const mt = 'value' in el ? String(/** @type {HTMLInputElement} */ (el).value) : '';
    const doneEl = main.querySelector(`[data-mile-done="${id}"]`);
    const completed =
      doneEl && 'checked' in doneEl ? /** @type {HTMLInputElement} */ (doneEl).checked : false;
    milestones.push({ id, title: mt, order: i, completed });
  });
  plot.milestones = milestones;
}

export function bindPlotsView({ app, book, main, redraw }) {
  if (app.state.view === 'plots') {
    if (!book.plots) book.plots = [];
    main.querySelector('[data-add-plot]')?.addEventListener('click', () => {
      const p = createPlot({ title: 'Nueva trama' });
      book.plots.push(p);
      app.persist();
      app.state.plotId = p.id;
      app.setView('plot');
    });
    main.querySelectorAll('[data-open-plot]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-open-plot');
        if (id) {
          app.state.plotId = id;
          app.setView('plot');
        }
      });
    });
    main.querySelectorAll('[data-del-plot]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.getAttribute('data-del-plot');
        if (id) app.deletePlotById(id);
      });
    });
  }

  if (app.state.view === 'plot' && app.state.plotId) {
    const plot = book.plots?.find((p) => p.id === app.state.plotId);
    if (plot) {
      main.querySelector('[data-back-plots]')?.addEventListener('click', () => {
        syncPlotFieldsFromDom(plot, main);
        app.applyEditorHtml('plot', plot.id, null, app.editor?.getHtml() || plot.description);
        app.persist();
        app.state.plotId = null;
        app.setView('plots');
      });
      main.querySelector('[data-save-plot]')?.addEventListener('click', () => {
        syncPlotFieldsFromDom(plot, main);
        app.applyEditorHtml('plot', plot.id, null, app.editor?.getHtml() || plot.description);
        app.persist();
        app.state.plotId = null;
        app.setView('plots');
      });
      main.querySelector('[data-del-plot-editor]')?.addEventListener('click', () => {
        app.deletePlotById(plot.id);
      });
      main.querySelector('[data-plot-add-char]')?.addEventListener('click', () => {
        syncPlotFieldsFromDom(plot, main);
        app.applyEditorHtml('plot', plot.id, null, app.editor?.getHtml() || plot.description);
        const sel = /** @type {HTMLSelectElement | null} */ (
          main.querySelector('[data-plot-sel-char]')
        );
        const charId = sel?.value?.trim();
        if (!charId) {
          showToast('Elige un personaje', 'warning');
          return;
        }
        linkPlotToCharacter(book, plot.id, charId, {});
        app.persist();
        if (sel) sel.value = '';
        redraw();
      });
      main.querySelector('[data-plot-add-ev]')?.addEventListener('click', () => {
        syncPlotFieldsFromDom(plot, main);
        app.applyEditorHtml('plot', plot.id, null, app.editor?.getHtml() || plot.description);
        const sel = /** @type {HTMLSelectElement | null} */ (
          main.querySelector('[data-plot-sel-ev]')
        );
        const evId = sel?.value?.trim();
        if (!evId) {
          showToast('Elige un evento', 'warning');
          return;
        }
        linkPlotToEvent(book, plot.id, evId, {});
        app.persist();
        if (sel) sel.value = '';
        redraw();
      });
      main.querySelector('[data-plot-add-ch]')?.addEventListener('click', () => {
        syncPlotFieldsFromDom(plot, main);
        app.applyEditorHtml('plot', plot.id, null, app.editor?.getHtml() || plot.description);
        const sel = /** @type {HTMLSelectElement | null} */ (
          main.querySelector('[data-plot-sel-ch]')
        );
        const chId = sel?.value?.trim();
        if (!chId) {
          showToast('Elige un capítulo', 'warning');
          return;
        }
        linkPlotToChapter(book, plot.id, chId, {});
        app.persist();
        if (sel) sel.value = '';
        redraw();
      });
      main.querySelectorAll('[data-plot-rel-rm]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const rid = btn.getAttribute('data-plot-rel-rm');
          if (!rid) return;
          const ok = await showConfirmModal(app, {
            title: 'Quitar vínculo',
            message: '¿Quitar esta relación de la trama?',
            confirmLabel: 'Quitar',
            danger: true,
          });
          if (!ok) return;
          syncPlotFieldsFromDom(plot, main);
          app.applyEditorHtml('plot', plot.id, null, app.editor?.getHtml() || plot.description);
          removeRelationship(book, rid);
          app.persist();
          redraw();
        });
      });
      main.querySelector('[data-plot-add-milestone]')?.addEventListener('click', () => {
        if (!plot.milestones) plot.milestones = [];
        plot.milestones.push(createPlotMilestone({ title: 'Hito', order: plot.milestones.length }));
        app.persist();
        redraw();
      });
      main.querySelectorAll('[data-mile-del]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.getAttribute('data-mile-del');
          if (!id || !plot.milestones) return;
          plot.milestones = plot.milestones.filter((m) => m.id !== id);
          app.persist();
          redraw();
        });
      });
    }
  }
}
