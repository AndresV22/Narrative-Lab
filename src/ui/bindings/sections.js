import { createNote, createAct, createExtraBlock, createWorldRule } from '../../domain/models.js';
import { sortByOrder } from '../../core/utils.js';
import { showConfirmModal } from '../ui-modals.js';
import { renderSidebar } from '../ui-shell.js';

/**
 * Aplica al acto el título, descripción y asignación de capítulos desde el formulario.
 * @param {import('../../core/types.js').Book} book
 * @param {import('../../core/types.js').Act} act
 * @param {HTMLElement} main
 */
function syncActFromForm(book, act, main) {
  const titleEl = main.querySelector(`[data-act-title="${act.id}"]`);
  const descEl = main.querySelector(`[data-act-desc="${act.id}"]`);
  if (titleEl && 'value' in titleEl)
    act.title = String(/** @type {HTMLInputElement} */ (titleEl).value);
  if (descEl && 'value' in descEl)
    act.description = String(/** @type {HTMLTextAreaElement} */ (descEl).value);
  for (const ch of sortByOrder(book.chapters || [], 'order')) {
    const cb = main.querySelector(`input[data-act-ch="${act.id}"][data-ch-id="${ch.id}"]`);
    const checked = !!(cb && /** @type {HTMLInputElement} */ (cb).checked);
    for (const other of book.acts || []) {
      if (other.id === act.id) continue;
      other.chapterIds = (other.chapterIds || []).filter((id) => id !== ch.id);
    }
    if (!act.chapterIds) act.chapterIds = [];
    if (checked) {
      if (!act.chapterIds.includes(ch.id)) act.chapterIds.push(ch.id);
    } else {
      act.chapterIds = act.chapterIds.filter((id) => id !== ch.id);
    }
  }
}

export function bindSectionsView({ app, book, main }) {
  if (app.state.view === 'extras' && !app.state.extraId) {
    main.querySelector('[data-add-extra]')?.addEventListener('click', () => {
      const eb = createExtraBlock({ title: 'Nuevo extra' });
      if (!book.extraBlocks) book.extraBlocks = [];
      book.extraBlocks.push(eb);
      app.persist();
      app.openExtraEditor(eb.id);
    });
    main.querySelectorAll('[data-open-extra]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-open-extra');
        if (id) app.openExtraEditor(id);
      });
    });
    main.querySelectorAll('[data-del-extra]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-del-extra');
        if (id) app.deleteExtraBlockById(id);
      });
    });
  }

  if (app.state.view === 'extras' && app.state.extraId) {
    const eb = book.extraBlocks?.find((x) => x.id === app.state.extraId);
    if (eb) {
      main.querySelector('[data-back-extras]')?.addEventListener('click', () => {
        app.state.extraId = null;
        app.refresh();
      });
      main.querySelector('[data-extra-title]')?.addEventListener('change', (e) => {
        eb.title = /** @type {HTMLInputElement} */ (e.target).value;
        app.persist();
        renderSidebar(app);
      });
      main.querySelector('[data-save-extra]')?.addEventListener('click', () => {
        app.persist();
        app.state.extraId = null;
        app.refresh();
      });
      main.querySelector('[data-del-extra-editor]')?.addEventListener('click', () => {
        app.deleteExtraBlockById(eb.id);
      });
    }
  }

  if (app.state.view === 'worldRules' && !app.state.worldRuleId) {
    if (!book.rules) book.rules = [];
    main.querySelector('[data-add-world-rule]')?.addEventListener('click', () => {
      const r = createWorldRule({ title: 'Nueva regla' });
      book.rules.push(r);
      app.persist();
      app.openWorldRuleEditor(r.id);
    });
    main.querySelectorAll('[data-open-world-rule]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-open-world-rule');
        if (id) app.openWorldRuleEditor(id);
      });
    });
    main.querySelectorAll('[data-del-world-rule]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-del-world-rule');
        if (id) app.deleteWorldRuleById(id);
      });
    });
  }

  if (app.state.view === 'worldRules' && app.state.worldRuleId) {
    const rule = book.rules?.find((x) => x.id === app.state.worldRuleId);
    if (rule) {
      main.querySelector('[data-back-world-rules]')?.addEventListener('click', () => {
        app.state.worldRuleId = null;
        app.refresh();
      });
      main.querySelector('[data-world-rule-title]')?.addEventListener('change', (e) => {
        rule.title = /** @type {HTMLInputElement} */ (e.target).value;
        app.persist();
        renderSidebar(app);
      });
      main.querySelector('[data-save-world-rule]')?.addEventListener('click', () => {
        app.persist();
        app.state.worldRuleId = null;
        app.refresh();
      });
      main.querySelector('[data-del-world-rule-editor]')?.addEventListener('click', () => {
        app.deleteWorldRuleById(rule.id);
      });
    }
  }

  if (app.state.view === 'acts' && !app.state.actId) {
    main.querySelector('[data-add-act]')?.addEventListener('click', () => {
      const a = createAct({ order: (book.acts || []).length });
      if (!book.acts) book.acts = [];
      book.acts.push(a);
      app.persist();
      app.openActEditor(a.id);
    });
    main.querySelectorAll('[data-open-act]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-open-act');
        if (id) app.openActEditor(id);
      });
    });
    main.querySelectorAll('[data-del-act]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-del-act');
        if (!id) return;
        const ok = await showConfirmModal(app, {
          title: 'Eliminar acto',
          message: '¿Eliminar este acto? Los capítulos no se borran.',
          confirmLabel: 'Eliminar',
          danger: true,
        });
        if (!ok) return;
        book.acts = (book.acts || []).filter((a) => a.id !== id);
        if (app.state.actId === id) app.state.actId = null;
        app.persist();
        app.refresh();
      });
    });
  }

  if (app.state.view === 'acts' && app.state.actId) {
    const act = book.acts?.find((a) => a.id === app.state.actId);
    if (act) {
      main.querySelector('[data-back-acts]')?.addEventListener('click', () => {
        app.state.actId = null;
        app.refresh();
      });
      main.querySelector('[data-save-act]')?.addEventListener('click', () => {
        syncActFromForm(book, act, main);
        app.persist();
        app.state.actId = null;
        app.refresh();
      });
      main
        .querySelector(`[data-del-act-editor="${act.id}"]`)
        ?.addEventListener('click', async () => {
          const ok = await showConfirmModal(app, {
            title: 'Eliminar acto',
            message: '¿Eliminar este acto? Los capítulos no se borran.',
            confirmLabel: 'Eliminar',
            danger: true,
          });
          if (!ok) return;
          book.acts = (book.acts || []).filter((a) => a.id !== act.id);
          app.state.actId = null;
          app.persist();
          app.refresh();
        });
      main.querySelectorAll(`[data-act-ch="${act.id}"]`).forEach((cb) => {
        cb.addEventListener('change', () => {
          const chId = cb.getAttribute('data-ch-id');
          if (!chId) return;
          const checked = /** @type {HTMLInputElement} */ (cb).checked;
          for (const other of book.acts || []) {
            if (other.id === act.id) continue;
            other.chapterIds = (other.chapterIds || []).filter((id) => id !== chId);
          }
          if (!act.chapterIds) act.chapterIds = [];
          if (checked) {
            if (!act.chapterIds.includes(chId)) act.chapterIds.push(chId);
          } else {
            act.chapterIds = act.chapterIds.filter((id) => id !== chId);
          }
          app.persist();
        });
      });
    }
  }

  if (app.state.view === 'notes') {
    main.querySelector('[data-add-note]')?.addEventListener('click', () => {
      const n = createNote({ title: 'Nueva nota' });
      book.notes.push(n);
      app.persist();
      app.state.noteId = n.id;
      app.setView('note');
    });
    main.querySelectorAll('[data-open-note]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-open-note');
        if (id) {
          app.state.noteId = id;
          app.setView('note');
        }
      });
    });
    main.querySelectorAll('[data-del-note]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.getAttribute('data-del-note');
        if (id) app.deleteNoteById(id);
      });
    });
  }

  if (app.state.view === 'note' && app.state.noteId) {
    const note = book.notes.find((n) => n.id === app.state.noteId);
    if (note) {
      main.querySelector('[data-back-notes]')?.addEventListener('click', () => {
        app.state.noteId = null;
        app.setView('notes');
      });
      main.querySelector('[data-save-note]')?.addEventListener('click', () => {
        app.persist();
        app.state.noteId = null;
        app.setView('notes');
      });
      main.querySelector('[data-note-title]')?.addEventListener('change', (e) => {
        note.title = /** @type {HTMLInputElement} */ (e.target).value;
        app.persist();
      });
    }
  }
}
