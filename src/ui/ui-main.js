import {currentSeries} from './series/shared.js';
import {renderSeries} from './series/space.js';
import {bindLibrarySeries} from './series/library.js';
import {bindShelf,bookHome} from './views/bookshelf.js';
import { bindOrganization } from './bindings/organization.js';
import { restructure } from '../domain/structure.js';
import {automaticBackup} from '../application/backups.js';
import { bindBookTools } from './manuscript-tools.js';
import { createChapter, createScene, createEmptyAuthorProfile } from '../domain/models.js';
import {
  exportReminderSummaryLine,
  getAutosaveMs,
  lastWritingPosition,
  setAutosaveMs,
  setDashboardBookFilter,
  setProgressMode,
  setSpellcheckEnabled,
  setSnapshotIntervalMinutes,
} from '../infrastructure/prefs.js';
import { readFileAsDataUrl, sortByOrder } from '../core/utils.js';
import { showToast } from './toast.js';
import { renderImageLightbox, renderClearWorkspaceModal } from './ui-modals.js';
import { renderSidebar } from './ui-shell.js';
import {
  wrapEditorSection,
  renderBookSettings,
  renderChaptersList,
  renderChapterOverview,
  renderChapterText,
  renderSceneEditor,
  renderCharacterList,
  renderCharacterForm,
  renderTimelineMerged,
  renderExtrasList,
  renderExtraEditor,
  renderActsList,
  renderActEditor,
  renderAppSettingsPanel,
  renderNotesList,
  renderNoteEditor,
  renderHighlightsList,
  renderHighlightEditor,
  renderGraphHost,
  renderSnapshots,
  renderRelations,
  renderExportPanel,
  renderWritingGuide,
  renderKanbanList,
  renderKanbanBoardView,
  renderPlotsList,
  renderPlotEditor,
  renderPlacesList,
  renderPlaceEditor,
} from './ui-views.js';
import { renderLibraryDashboard } from './views/library-dashboard.js';
import { renderAuthorProfileForm } from './views/author-profile.js';
import { renderWorldRulesList, renderWorldRuleEditor } from './views/world-rules.js';
import { NOVEL_CATEGORY_OTHER } from '../domain/book-categories.js';
import { gv, rerenderRightPanelChrome } from './bindings/shared.js';

import { bindCharactersView } from './bindings/characters.js';
import { bindTimelineView } from './bindings/timeline.js';
import { bindSectionsView } from './bindings/sections.js';
import { bindPlotsView } from './bindings/plots.js';
import { bindPlacesView } from './bindings/places.js';
import { bindHighlightsView } from './bindings/highlights.js';
import { bindSnapshotsView } from './bindings/snapshots.js';
import { bindRelationsView } from './bindings/relations.js';
import { bindGraphView } from './bindings/graph.js';
import { bindKanbanView } from './bindings/kanban.js';
import { bindExportView } from './bindings/export.js';
import { bindSceneView } from './bindings/scene.js';

/**
 * @param {HTMLElement} main
 * @param {import('../app.js').App} app
 */
function bindBookSettings(main, app) {
  main.querySelector('[data-cover-file]')?.addEventListener('change', async (e) => {
    const book = app.getCurrentBook();
    const f = /** @type {HTMLInputElement} */ (e.target).files?.[0];
    if (!book || !f) return;
    try {
      book.coverImageDataUrl = await readFileAsDataUrl(f);
      app.persist();
      renderMain(app);
      bindMainInteractions(app);
      renderSidebar(app);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Error');
    }
  });
  main.querySelector('[data-cover-zoom]')?.addEventListener('click', () => {
    const book = app.getCurrentBook();
    if (!book?.coverImageDataUrl) return;
    renderImageLightbox(app, book.coverImageDataUrl, 'Carátula');
  });
  main
    .querySelector('[data-go-author-profile]')
    ?.addEventListener('click', () => app.openAuthorProfile());
  main.querySelector('[data-f="category-sel"]')?.addEventListener('change', (e) => {
    const v = /** @type {HTMLSelectElement} */ (e.target).value;
    const customEl = main.querySelector('[data-f="category-custom"]');
    if (customEl) customEl.classList.toggle('hidden', v !== NOVEL_CATEGORY_OTHER);
  });
  // Al escribir, actualizar solo el campo editado para conservar metadatos antiguos.
  function updateMetadata(book, field) {
    const key = field.dataset.f;
    if (key === 'category-sel' || key === 'category-custom') {
      const category = gv(main, 'category-sel');
      book.category = category === NOVEL_CATEGORY_OTHER ? gv(main, 'category-custom').trim() : category;
    } else if (key === 'wordGoal') {
      if (!field.validity.valid) return;
      book.wordGoal = Number(field.value);
    } else if (['name', 'status', 'narratorType'].includes(key)) {
      book[key] = field.value;
    }
  }
  const fields = main.querySelectorAll('[data-f]');
  fields.forEach((field) => {
    field.addEventListener('input', () => {
      const book = app.getCurrentBook();
      if (!book) return;
      updateMetadata(book, field);
      app.persist();
    });
  });
  main.querySelector('[data-save-meta]')?.addEventListener('click', () => {
    const book = app.getCurrentBook();
    if (!book || !app.workspace) return;
    if (!main.querySelector('[data-f="wordGoal"]').reportValidity()) return;
    fields.forEach((field) => updateMetadata(book, field));
    const ap = app.workspace.authorProfile || createEmptyAuthorProfile();
    book.author = String(ap.name || '').trim();
    if (book.createdAt) book.date = book.createdAt.slice(0, 10);
    app.persist();
    const goChapters = app.state.afterNewBookMeta;
    app.state.afterNewBookMeta = false;
    renderSidebar(app);
    rerenderRightPanelChrome(app);
    if (goChapters) app.setView('chapters');
  });
}

/**
 * @param {HTMLElement} main
 * @param {import('../app.js').App} app
 */
function bindAuthorProfilePanel(main, app) {
  const ws = app.workspace;
  if (!ws) return;
  if (!ws.authorProfile) ws.authorProfile = createEmptyAuthorProfile();
  main.querySelector('[data-author-photo]')?.addEventListener('change', async (e) => {
    const f = /** @type {HTMLInputElement} */ (e.target).files?.[0];
    if (!f || !ws.authorProfile) return;
    try {
      ws.authorProfile.imageDataUrl = await readFileAsDataUrl(f);
      app.persist();
      app.refresh();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Error');
    }
  });
  main.querySelector('[data-save-author]')?.addEventListener('click', () => {
    if (!ws.authorProfile) return;
    ws.authorProfile.name = gv(main, 'author-name');
    ws.authorProfile.birthDate = gv(main, 'author-birth');
    ws.authorProfile.bio = gv(main, 'author-bio');
    app.persist();
    app.refresh();
  });
}

/**
 * @param {HTMLElement} main
 * @param {import('../core/types.js').Book} book
 * @param {import('../app.js').App} app
 */
function bindChaptersDnD(main, book, app) {
  main.querySelector('[data-add-ch]')?.addEventListener('click', () => {
    const ch = createChapter({ order: book.chapters.length });
    book.chapters.push(ch);
    app.persist();
    app.state.chapterId = ch.id;
    app.setView('chapter');
  });
  main.querySelectorAll('[data-open-ch]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-open-ch');
      if (id) {
        app.state.chapterId = id;
        app.setView('chapter');
      }
    });
  });
  main.querySelectorAll('[data-del-ch]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const id = btn.getAttribute('data-del-ch');
      if (id) app.deleteChapterById(id);
    });
  });

  const list = main.querySelector('[data-ch-list]');
  if (!list) return;
  let dragId = null;
  list.querySelectorAll('li[draggable]').forEach((li) => {
    li.addEventListener('dragstart', (e) => {
      dragId = li.getAttribute('data-ch-id');
      e.dataTransfer?.setData('text/plain', dragId || '');
    });
    li.addEventListener('dragover', (e) => e.preventDefault());
    li.addEventListener('drop', (e) => {
      e.preventDefault();
      const targetId = li.getAttribute('data-ch-id');
      if (!dragId || !targetId || dragId === targetId) return;
      const chapters = sortByOrder(book.chapters, 'order');
      const from = chapters.findIndex((c) => c.id === dragId);
      const to = chapters.findIndex((c) => c.id === targetId);
      if (from < 0 || to < 0) return;
      restructure(book, 'Reordenar capítulos', draft => {
        const items = draft.chapters;
        const [moved] = items.splice(from, 1);
        items.splice(to, 0, moved);
      });
      app.persist();
      renderMain(app);
      renderSidebar(app);
      bindMainInteractions(app);
    });
  });
}

/**
 * @param {HTMLElement} main
 * @param {import('../core/types.js').Book} book
 * @param {import('../core/types.js').Chapter} ch
 * @param {import('../app.js').App} app
 */
function bindChapterSceneDnD(main, book, ch, app) {
  main.querySelector('[data-back-ch]')?.addEventListener('click', () => app.setView('chapters'));
  const title = main.querySelector('[data-ch-title]');
  title?.addEventListener('change', () => {
    ch.title = /** @type {HTMLInputElement} */ (title).value;
    app.persist();
    renderSidebar(app);
  });
  const goal = main.querySelector('[data-ch-goal]');
  goal?.addEventListener('change', () => {
    ch.chapterGoal = /** @type {HTMLTextAreaElement} */ (goal).value;
    app.persist();
  });
  main.querySelector('[data-add-sc]')?.addEventListener('click', () => {
    const sc = createScene({ order: ch.scenes.length });
    ch.scenes.push(sc);
    app.persist();
    app.state.sceneId = sc.id;
    app.setView('scene');
  });
  main.querySelectorAll('[data-open-sc]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-open-sc');
      if (id) {
        app.state.sceneId = id;
        app.setView('scene');
      }
    });
  });
  main.querySelectorAll('[data-del-sc]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const sid = btn.getAttribute('data-del-sc');
      if (sid) app.deleteSceneById(ch.id, sid);
    });
  });

  const list = main.querySelector('[data-sc-list]');
  if (!list) return;
  let dragId = null;
  list.querySelectorAll('li[draggable]').forEach((li) => {
    li.addEventListener('dragstart', (e) => {
      dragId = li.getAttribute('data-sc-id');
      e.dataTransfer?.setData('text/plain', dragId || '');
    });
    li.addEventListener('dragover', (e) => e.preventDefault());
    li.addEventListener('drop', (e) => {
      e.preventDefault();
      const targetId = li.getAttribute('data-sc-id');
      if (!dragId || !targetId || dragId === targetId) return;
      const scenes = sortByOrder(ch.scenes, 'order');
      const from = scenes.findIndex((s) => s.id === dragId);
      const to = scenes.findIndex((s) => s.id === targetId);
      if (from < 0 || to < 0) return;
      restructure(book, 'Reordenar escenas', draft => {
        const items = draft.chapters.find(c => c.id === ch.id).scenes;
        const [moved] = items.splice(from, 1);
        items.splice(to, 0, moved);
      });
      app.persist();
      renderMain(app);
      bindMainInteractions(app);
    });
  });
}

/**
 * @param {HTMLElement} main
 * @param {import('../app.js').App} app
 */
function bindAppSettingsPanel(main, app) {
  const backup=main.querySelector('[data-auto-backup]');
  backup.value=localStorage.getItem('nl_backup_minutes')||'0';
  backup.onchange=()=>{
    localStorage.setItem('nl_backup_minutes',backup.value);
    localStorage.removeItem('nl_backup_last');
    automaticBackup(app.workspace);
  };
  const lastExportEl = main.querySelector('[data-last-export-label]');
  if (lastExportEl) lastExportEl.textContent = exportReminderSummaryLine();
  main.querySelector('[data-export-workspace-settings]')?.addEventListener('click', () => {
    app.exportWorkspace();
    if (lastExportEl) lastExportEl.textContent = exportReminderSummaryLine();
  });
  main.querySelector('[data-open-clear-workspace-modal]')?.addEventListener('click', () => {
    renderClearWorkspaceModal(app);
  });
  main.querySelector('[data-save-app-settings]')?.addEventListener('click', () => {
    const sel = /** @type {HTMLSelectElement|null} */ (main.querySelector('[data-app-autosave]'));
    const ms = sel ? parseInt(sel.value, 10) : 4000;
    setAutosaveMs(ms);
    app.autosave.setDelay(getAutosaveMs());
    const prog = main.querySelector('[data-prog-mode]:checked');
    const mode =
      prog && 'value' in prog ? String(/** @type {HTMLInputElement} */ (prog).value) : 'boundary';
    setProgressMode(mode === 'debounce' ? 'debounce' : 'boundary');
    const sc = /** @type {HTMLInputElement|null} */ (main.querySelector('[data-app-spellcheck]'));
    setSpellcheckEnabled(!!sc?.checked);
    const snapSel = /** @type {HTMLSelectElement|null} */ (
      main.querySelector('[data-app-snapshot-interval]')
    );
    if (snapSel) setSnapshotIntervalMinutes(parseInt(snapSel.value, 10) || 0);
    showToast('Ajustes guardados correctamente', 'success');
    app.refresh();
  });
}

export function renderMain(app) {
  app.els.desk?.remember();
  renderView(app);
  app.els.desk?.sync();
}

function renderView(app) {
  const { main } = app.els;
  app.disposeEditor();
  const series=currentSeries(app);
  if(series)return renderSeries(app,series);

  if (app.state.view === 'userManual') {
    main.innerHTML = '<p class="nl-view" role="status">Abriendo el manual…</p>';
    const loading = main.firstElementChild;
    import('./views/user-manual.js').then(({ showManual }) => {
      if (main.contains(loading)) showManual(main);
    }).catch(() => {
      if (main.contains(loading)) loading.textContent = 'No se pudo abrir el manual. Recarga la aplicación e inténtalo de nuevo.';
    });
    return;
  }

  if (app.state.view === 'writingGuide') {
    main.innerHTML = renderWritingGuide(app);
    return;
  }

  if (app.state.view === 'authorProfile') {
    const ws = app.workspace;
    if (!ws) return;
    const prof = ws.authorProfile || createEmptyAuthorProfile();
    main.innerHTML = renderAuthorProfileForm(prof);
    bindAuthorProfilePanel(main, app);
    return;
  }

  const book = app.getCurrentBook();
  if (!book) {
    if (app.state.view === 'appSettings') {
      main.innerHTML = renderAppSettingsPanel();
      bindAppSettingsPanel(main, app);
      return;
    }
    main.innerHTML = renderLibraryDashboard(app);
    bindShelf(main, app.workspace.books,app);
    bindLibrarySeries(app,main);
    bindBookTools(main,app);
    return;
  }

  const v = app.state.view;
  if (v === 'bookHome') return bookHome(main,book,app);
  if (v === 'settings') {
    main.innerHTML = renderBookSettings(book);
    bindBookSettings(main, app);
    return;
  }
  if (v === 'synopsis') {
    main.innerHTML = wrapEditorSection('Sinopsis', 'synopsis');
    app.attachEditor(main.querySelector('[data-ed]'), 'synopsis', null);
    return;
  }
  if (v === 'historicalContext') {
    main.innerHTML = wrapEditorSection('Contexto', 'historicalContext');
    app.attachEditor(main.querySelector('[data-ed]'), 'historicalContext', null);
    return;
  }
  if (v === 'worldRules') {
    if (app.state.worldRuleId) {
      const rule = book.rules?.find((x) => x.id === app.state.worldRuleId);
      if (!rule) {
        app.state.worldRuleId = null;
        app.refresh();
        return;
      }
      main.innerHTML = renderWorldRuleEditor(rule);
      app.attachEditor(main.querySelector('[data-ed-world-rule]'), 'worldRule', rule.id);
      return;
    }
    main.innerHTML = renderWorldRulesList(book);
    return;
  }
  if (v === 'prologue') {
    main.innerHTML = wrapEditorSection('Prólogo', 'prologue');
    app.attachEditor(main.querySelector('[data-ed]'), 'prologue', null);
    return;
  }
  if (v === 'epilogue') {
    main.innerHTML = wrapEditorSection('Epílogo', 'epilogue');
    app.attachEditor(main.querySelector('[data-ed]'), 'epilogue', null);
    return;
  }
  if (v === 'extras') {
    if (app.state.extraId) {
      const eb = book.extraBlocks?.find((x) => x.id === app.state.extraId);
      if (!eb) {
        app.state.extraId = null;
        app.refresh();
        return;
      }
      main.innerHTML = renderExtraEditor(book, eb);
      app.attachEditor(main.querySelector('[data-ed-extra]'), 'extra', eb.id);
      return;
    }
    main.innerHTML = renderExtrasList(book);
    return;
  }
  if (v === 'acts') {
    if (app.state.actId) {
      const act = book.acts?.find((a) => a.id === app.state.actId);
      if (!act) {
        app.state.actId = null;
        app.refresh();
        return;
      }
      main.innerHTML = renderActEditor(book, act);
      return;
    }
    main.innerHTML = renderActsList(book);
    return;
  }
  if (v === 'appSettings') {
    main.innerHTML = renderAppSettingsPanel();
    bindAppSettingsPanel(main, app);
    return;
  }
  if (v === 'chapters') {
    main.innerHTML = renderChaptersList(book, app);
    bindBookTools(main,app,book);
    bindOrganization(main, app, book);
    bindChaptersDnD(main, book, app);
    return;
  }
  if ((v === 'chapter' || v === 'chapterText') && app.state.chapterId) {
    const ch = book.chapters.find((c) => c.id === app.state.chapterId);
    if (!ch) {
      app.setView('chapters');
      return;
    }
    if (v === 'chapterText') {
      main.innerHTML = renderChapterText(ch);
      main.querySelector('[data-back-chapter]').addEventListener('click', () => app.setView('chapter'));
      app.attachEditor(main.querySelector('[data-ed-chapter]'), 'chapter', ch.id);
    bindOrganization(main, app, book, ch);
      return;
    }
    main.innerHTML = renderChapterOverview(ch);
    bindOrganization(main, app, book, ch);
    main.querySelector('[data-ch-text]').addEventListener('click', () => app.setView('chapterText'));
    bindExportView({ app, book, main, chapter: ch });
    bindChapterSceneDnD(main, book, ch, app);
    return;
  }
  if (v === 'scene' && app.state.chapterId && app.state.sceneId) {
    const ch = book.chapters.find((c) => c.id === app.state.chapterId);
    const sc = ch?.scenes.find((s) => s.id === app.state.sceneId);
    if (!ch || !sc) {
      app.setView('chapters');
      return;
    }
    main.innerHTML = renderSceneEditor(ch, sc);
    app.attachEditor(main.querySelector('[data-ed-scene]'), 'scene', sc.id, ch.id);
    bindOrganization(main, app, book, ch, sc);
    return;
  }
  if (v === 'characters') {
    main.innerHTML = renderCharacterList(book, app);
    return;
  }
  if (v === 'character' && app.state.characterId) {
    const ch = book.characters.find((c) => c.id === app.state.characterId);
    if (!ch) {
      app.setView('characters');
      return;
    }
    main.innerHTML = renderCharacterForm(book, ch, app);
    return;
  }
  if (v === 'timeline') {
    main.innerHTML = renderTimelineMerged(book, app);
    return;
  }
  if (v === 'notes') {
    main.innerHTML = renderNotesList(book, app);
    return;
  }
  if (v === 'note' && app.state.noteId) {
    const note = book.notes.find((n) => n.id === app.state.noteId);
    if (!note) {
      app.setView('notes');
      return;
    }
    main.innerHTML = renderNoteEditor(note, app);
    app.attachEditor(main.querySelector('[data-ed-note]'), 'note', note.id);
    return;
  }
  if (v === 'plots') {
    main.innerHTML = renderPlotsList(book);
    return;
  }
  if (v === 'plot' && app.state.plotId) {
    const plot = book.plots?.find((p) => p.id === app.state.plotId);
    if (!plot) {
      app.setView('plots');
      return;
    }
    main.innerHTML = renderPlotEditor(book, plot);
    app.attachEditor(main.querySelector('[data-ed-plot]'), 'plot', plot.id);
    return;
  }
  if (v === 'places') {
    main.innerHTML = renderPlacesList(book);
    return;
  }
  if (v === 'place' && app.state.placeId) {
    const place = book.places?.find((p) => p.id === app.state.placeId);
    if (!place) {
      app.setView('places');
      return;
    }
    main.innerHTML = renderPlaceEditor(book, place);
    app.attachEditor(main.querySelector('[data-ed-place]'), 'place', place.id);
    return;
  }
  if (v === 'highlights') {
    if (app.state.highlightId) {
      const hl = book.highlights?.find((x) => x.id === app.state.highlightId);
      if (!hl) {
        app.state.highlightId = null;
        app.refresh();
        return;
      }
      main.innerHTML = renderHighlightEditor(book, hl);
      return;
    }
    main.innerHTML = renderHighlightsList(book);
    return;
  }
  if (v === 'writingPlan') {
    main.innerHTML = '<div class="nl-view nl-organize nl-continuity nl-writing">Abriendo planificación…</div>';
    const root = main.firstElementChild;
    import('./writing-plan.js').then(({ showPlan }) => {
      if (main.contains(root)) showPlan(app, book, root);
    });
    return;
  }
  if (v === 'objects') {
    main.innerHTML = '<div class="nl-view nl-organize nl-continuity"><h2>Objetos</h2><section></section></div>';
    const list = main.querySelector('section');
    import('./story-records.js').then(({ manageRecords }) => {
      if (!main.contains(list)) return;
      manageRecords(book, 'storyObjects', (key, items) => {
        book[key] = items;
        app.persist();
        app.refresh();
      }, null, list);
    });
    return;
  }
  if (['publication','styleReview', 'continuity', 'analysis'].includes(v)) {
    main.innerHTML = '<p class="nl-view" role="status">Preparando revisión…</p>';
    const loading = main.firstElementChild;
    const view = {
      publication: () => import('./publication.js').then(m => m.showPublication),
      styleReview: () => import('./style-review.js').then(m => m.showStyleReview),
      continuity: () => import('./continuity.js').then(m => m.showContinuity),
      analysis: () => import('./views/analysis.js').then(m => () => {
        main.innerHTML = m.renderAnalysisPanel(book);
      }),
    };
    view[v]().then(render => {
      if (main.contains(loading)) render(app, book, main);
    }).catch(() => {
      if (main.contains(loading)) loading.textContent = 'No se pudo abrir la sección. Vuelve a intentarlo.';
    });
    return;
  }
  if (v === 'graph') {
    main.innerHTML = renderGraphHost(book, app);
    return;
  }
  if (v === 'snapshots') {
    main.innerHTML = renderSnapshots(book, app);
    return;
  }
  if (v === 'relations') {
    main.innerHTML = renderRelations(book, app);
    return;
  }
  if (v === 'export') {
    main.innerHTML = renderExportPanel(book, app);
    return;
  }
  if (v === 'kanban') {
    if (!book.kanbanBoards) book.kanbanBoards = [];
    main.innerHTML = renderKanbanList(book, app);
    return;
  }
  if (v === 'kanbanBoard') {
    if (!app.state.kanbanBoardId) {
      app.setView('kanban');
      return;
    }
    const kb = book.kanbanBoards?.find((b) => b.id === app.state.kanbanBoardId);
    if (!kb) {
      app.state.kanbanBoardId = null;
      app.state.kanbanTaskId = null;
      app.setView('kanban');
      return;
    }
    main.innerHTML = renderKanbanBoardView(book, kb, app);
    return;
  }

  main.innerHTML = `<div class="p-8 text-nl-muted">Vista no disponible.</div>`;
}

const bookBindings = new Map([
  ['characters', bindCharactersView],
  ['character', bindCharactersView],
  ['timeline', bindTimelineView],
  ['extras', bindSectionsView],
  ['worldRules', bindSectionsView],
  ['acts', bindSectionsView],
  ['notes', bindSectionsView],
  ['note', bindSectionsView],
  ['plots', bindPlotsView],
  ['plot', bindPlotsView],
  ['places', bindPlacesView],
  ['place', bindPlacesView],
  ['highlights', bindHighlightsView],
  ['snapshots', bindSnapshotsView],
  ['relations', bindRelationsView],
  ['graph', bindGraphView],
  ['kanban', bindKanbanView],
  ['kanbanBoard', bindKanbanView],
  ['export', bindExportView],
  ['scene', bindSceneView],
]);

export function bindMainInteractions(app) {
  app.els.main.querySelector('[data-go-manuscript]')?.addEventListener('click',()=>app.setView('chapters'));
  const main = app.els.main;
  if (app.state.view === 'writingGuide') {
    main
      .querySelector('[data-guide-back]')
      ?.addEventListener('click', () => app.openWritingGuide(null));
    main.querySelectorAll('[data-guide-open]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const gid = btn.getAttribute('data-guide-open');
        if (gid) app.openWritingGuide(gid);
      });
    });
    return;
  }

  if (app.state.view === 'authorProfile') {
    bindAuthorProfilePanel(main, app);
    return;
  }

  const book = app.getCurrentBook();
  if (!book) {
    if (app.state.view === 'appSettings') {
      // Los bindings ya se aplican en renderMain (evita doble listener en el botón de exportar).
      return;
    }
    main.querySelector('[data-resume]')?.addEventListener('click', () => {
      const last = lastWritingPosition(app.workspace);
      if (!last) return;
      app.openBook(last.book.id);
      if (!app.state.bookId) return;
      app.state.chapterId = last.chapter.id;
      app.state.sceneId = last.scene?.id ?? null;
      app.setView(last.scene ? 'scene' : 'chapterText');
    });
    main.querySelector('[data-create-book]')?.addEventListener('click',()=>app.createBook());
    main.querySelectorAll('[data-lib-open]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-lib-open');
        if (id) app.openBook(id);
      });
    });
    main.querySelectorAll('[data-dash-mode]').forEach((radio) => {
      radio.addEventListener('change', () => {
        if (!radio.checked) return;
        const mode = radio.getAttribute('data-dash-mode');
        const wrap = main.querySelector('[data-dash-subset-wrap]');
        if (wrap) wrap.classList.toggle('hidden', mode !== 'subset');
        if (mode === 'all') {
          setDashboardBookFilter('all');
        } else {
          const picked = [...main.querySelectorAll('[data-dash-book]:checked')]
            .map((el) => el.getAttribute('data-dash-book'))
            .filter(Boolean);
          const fallback = app.workspace?.books?.map((b) => b.id) ?? [];
          setDashboardBookFilter('subset', picked.length ? picked : fallback);
        }
        app.refresh();
      });
    });
    main.querySelectorAll('[data-dash-book]').forEach((cb) => {
      cb.addEventListener('change', () => {
        const ids = [...main.querySelectorAll('[data-dash-book]:checked')]
          .map((el) => el.getAttribute('data-dash-book'))
          .filter(Boolean);
        setDashboardBookFilter('subset', ids);
        app.refresh();
      });
    });
    return;
  }

  const bind = bookBindings.get(app.state.view);
  bind?.({
    app,
    book,
    main,
    redraw() {
      renderMain(app);
      bindMainInteractions(app);
    },
  });
}
