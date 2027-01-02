/**
 * Modales (búsqueda, plantillas, import) — Narrative Lab
 */

import { worldSearchRows } from '../domain/world/directory.js';
import { currentSeries, enter } from './series/shared.js';
import { protectedBook } from '../domain/series.js';
import { normalizeSearch, debounce, escapeHtml } from '../core/utils.js';
import { searchWorkspace } from '../narrative/search.js';

/**
 * Escape cierra el modal, foco vuelve al activador previo.
 * @param {HTMLElement} root
 * @param {() => void} close
 */
function attachModalDismiss(root, close) {
  const prev = document.activeElement;
  const onKey = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      document.removeEventListener('keydown', onKey, true);
      close();
      if (prev instanceof HTMLElement) prev.focus();
    }
  };
  document.addEventListener('keydown', onKey, true);
  return () => document.removeEventListener('keydown', onKey, true);
}

export function renderSearchModal(app) {
  // Al limitar revelaciones, todas las entradas a Buscar usan la misma proyección.
  const series = currentSeries(app);
  if (series && app.state.series.cut) {
    enter(app, series, 'search');
    app.els.main.querySelector('[name=query]')?.focus();
    return;
  }
  const host = app.els.modalHost;
  host.innerHTML = `
    <div class="fixed inset-0 z-50 flex items-start justify-center pt-24 bg-black/60 backdrop-blur-sm" data-close-modal>
      <div class="w-full max-w-lg rounded-xl border border-nl-border bg-nl-surface shadow-xl p-4" data-stop role="dialog" aria-modal="true" aria-labelledby="nl-search-title">
        <h2 id="nl-search-title" class="sr-only">Búsqueda global</h2>
        <input name="nl-q" aria-label="Buscar en la biblioteca" aria-describedby="nl-search-keys" type="search" data-q class="w-full bg-nl-raised border border-nl-border rounded-lg px-3 py-2 text-sm mb-3" placeholder="Buscar en sinopsis, prólogo, capítulos, escenas, notas, eventos, extras…" autofocus />
        <p id="nl-search-keys" class="text-xs text-nl-muted mb-2">↑ ↓ para recorrer resultados · Enter para abrir · Esc para cerrar</p>
        <ul data-results class="max-h-64 overflow-y-auto nl-scroll text-sm space-y-2"></ul>
      </div>
    </div>
  `;
  const overlay = /** @type {HTMLElement|null} */ (host.querySelector('[data-close-modal]'));
  const panel = /** @type {HTMLElement|null} */ (host.querySelector('[data-stop]'));
  const inp = /** @type {HTMLInputElement|null} */ (host.querySelector('[data-q]'));
  const results = /** @type {HTMLElement|null} */ (host.querySelector('[data-results]'));

  const delayedSearch = debounce(run, 80);
  let pending = false;
  function close() {
    delayedSearch.cancel();
    removeDismiss();
    host.innerHTML = '';
  }
  const removeDismiss = attachModalDismiss(/** @type {HTMLElement} */ (overlay), close);

  function run() {
    pending = false;
    const q = inp?.value || '';
    if (!results) return;
    if (!q.trim()) {
      results.innerHTML = '<li>Busca en todos tus libros. Prueba con el nombre de un personaje, como «Mara».</li>';
      return;
    }
    const hits = searchWorkspace(app.workspace, q);
    const worldHits = [];
    const query = normalizeSearch(q.trim());
    for (const owner of [...app.workspace.books, ...(app.workspace.series || [])]) {
      if (!owner.members && protectedBook(app.workspace, owner.id)) continue;
      for (const row of worldSearchRows(owner, app.workspace.books)) {
        if (!normalizeSearch(row.title + ' ' + row.text).includes(query)) continue;
        hits.push({
          kind: 'encyclopedia', id: String(worldHits.length), bookId: owner.id,
          bookName: owner.name, label: 'Enciclopedia · ' + row.title, excerpt: row.text.slice(0, 160),
        });
        worldHits.push({owner, target: row.target});
      }
    }
    hits.sort((a,b)=>a.bookName.localeCompare(b.bookName,'es'));
    function marked(value) {
      const i=value.toLowerCase().indexOf(q.trim().toLowerCase());
      if(i<0)return escapeHtml(value);
      const end=i+q.trim().length;
      return escapeHtml(value.slice(0,i))+'<mark>'+escapeHtml(value.slice(i,end))+'</mark>'+escapeHtml(value.slice(end));
    }
    results.innerHTML = hits.map((h) => `
      <li>
        <button type="button" class="w-full text-left p-2 rounded hover:bg-nl-raised focus-visible:bg-nl-raised focus-visible:-outline-offset-2" data-hit="${escapeHtml(h.bookId)}" data-kind="${h.kind}" data-id="${escapeHtml(h.id)}" data-ch="${escapeHtml(h.chapterId || '')}">
          <div class="text-nl-accent text-xs font-semibold">${escapeHtml(h.bookName)} · ${escapeHtml(h.label)}</div>
          <div class="text-nl-muted text-sm">${marked(h.excerpt)}</div>
        </button>
      </li>
    `).join('') || '<li class="text-nl-muted text-sm px-2">Sin resultados.</li>';

    results.querySelectorAll('button[data-hit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const bookId = btn.getAttribute('data-hit');
        const kind = btn.getAttribute('data-kind');
        const id = btn.getAttribute('data-id');
        const chId = btn.getAttribute('data-ch') || '';
        if (!bookId) return;
        if (kind === 'encyclopedia') {
          const { owner, target } = worldHits[Number(id)];
          close();
          app.state.worldTarget = target;
          if (owner.members) return enter(app, owner, 'world');
          app.openBook(owner.id);
          app.setView('world');
          return;
        }
        const searchQ = (inp?.value || '').trim();
        /** @type {Set<string>} */
        const highlightKinds = new Set([
          'synopsis',
          'prologue',
          'historicalContext',
          'worldRule',
          'chapter',
          'scene',
          'note',
          'extra',
          'plot',
          'place',
        ]);
        const kindStr = kind || '';
        app.state.pendingSearchHighlight =
          kindStr && highlightKinds.has(kindStr) && searchQ ? { query: searchQ } : null;
        close();
        app.state.bookId = bookId;
        if (kind === 'synopsis') app.setView('synopsis');
        else if (kind === 'prologue') app.setView('prologue');
        else if (kind === 'historicalContext') app.setView('historicalContext');
        else if (kind === 'worldRules') app.setView('worldRules');
        else if (kind === 'worldRule' && id) app.openWorldRuleEditor(id);
        else if (kind === 'event') {
          app.state.timelineEventId = id;
          app.setView('timeline');
        }
        else if (kind === 'extra' && id) app.openExtraEditor(id);
        else if (kind === 'note') {
          app.state.noteId = id;
          app.setView('note');
        } else if (kind === 'plot' && id) {
          app.state.plotId = id;
          app.setView('plot');
        } else if (kind === 'place' && id) {
          app.state.placeId = id;
          app.setView('place');
        } else if (kind === 'chapter') {
          app.state.chapterId = id;
          app.setView('chapterText');
        } else if (kind === 'scene') {
          app.state.chapterId = chId;
          app.state.sceneId = id;
          app.setView('scene');
        } else app.refresh();
      });
    });
  }

  panel?.addEventListener('keydown', (e) => {
    if (e.isComposing || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const fromInput = e.target === inp;
    const openFirst = fromInput && e.key === 'Enter';
    if (!openFirst && e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    if (fromInput && e.key === 'ArrowUp') return;
    e.preventDefault();
    // Una pulsación rápida debe usar la consulta actual, incluso durante la espera.
    if (pending) {
      delayedSearch.cancel();
      run();
    }
    const hits = [...results.querySelectorAll('button[data-hit]')];
    if (openFirst) return hits[0]?.click();
    const index = hits.indexOf(e.target);
    if (e.key === 'ArrowDown') hits[index + 1]?.focus();
    else (hits[index - 1] || inp)?.focus();
  });
  inp?.addEventListener('input', () => {
    pending = true;
    results?.replaceChildren();
    delayedSearch();
  });
  overlay?.addEventListener('click', (e) => {
    if (e.target === overlay) close();
  });
  panel?.addEventListener('click', (e) => e.stopPropagation());
  queueMicrotask(() => inp?.focus());
  run();
}

/**
 * Plantilla modal: elegir novela / cuento / guion
 * @param {import('../app.js').App} app
 */
export function renderTemplateModal(app, templates) {
  const host = app.els.modalHost;
  host.innerHTML = `
    <div class="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/60 p-4 py-8 sm:py-12" data-backdrop>
      <div class="max-w-md w-full h-[min(90vh,calc(100vh-4rem))] flex flex-col rounded-xl border border-nl-border bg-nl-surface shadow-xl overflow-hidden my-auto" role="dialog" aria-modal="true" aria-labelledby="nl-tpl-title" data-tpl-panel>
        <div class="px-6 pt-6 pb-3 shrink-0">
          <h3 id="nl-tpl-title" class="text-lg font-semibold text-white">Nuevo libro desde plantilla</h3>
          <p class="text-xs text-nl-muted mt-1">Desplázate para ver todas las opciones.</p>
        </div>
        <ul class="flex-1 min-h-0 overflow-y-auto nl-scroll overscroll-contain px-6 space-y-2 pb-2 touch-pan-y">
          ${templates.map((t) => `
            <li>
              <button type="button" data-tpl="${escapeHtml(t.id)}" class="w-full text-left p-3 rounded-lg border border-nl-border hover:border-indigo-500/50">
                <div class="font-medium text-white">${escapeHtml(t.name)}</div>
                <div class="text-xs text-nl-muted">${escapeHtml(t.description)}</div><div class="text-xs text-nl-muted mt-1">3 actos · ${t.chapters.length} capítulos · Kanban de escritura</div>
              </button>
            </li>
          `).join('')}
        </ul>
        <div class="shrink-0 px-6 py-4 border-t border-nl-border bg-nl-surface">
          <button type="button" data-cancel class="text-sm text-nl-muted hover:text-white">Cancelar</button>
        </div>
      </div>
    </div>
  `;
  const backdrop = /** @type {HTMLElement|null} */ (host.querySelector('[data-backdrop]'));
  function close() {
    removeDismiss();
    host.innerHTML = '';
  }
  const removeDismiss = attachModalDismiss(/** @type {HTMLElement} */ (backdrop), close);
  backdrop?.addEventListener('click', (e) => {
    if (e.target === backdrop) close();
  });
  host.querySelector('[data-cancel]')?.addEventListener('click', close);
  host.querySelectorAll('[data-tpl]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-tpl');
      removeDismiss();
      host.innerHTML = '';
      if (id) app.createFromTemplateId(id);
    });
  });
}

/**
 * Import workspace modal
 */
export function renderImportModal(app) {
  const host = app.els.modalHost;
  const incoming=app.pendingImport;
  const books=Array.isArray(incoming?.books)?incoming.books:[];
  const series=Array.isArray(incoming?.series)?incoming.series:[];
  const conflicts=books.filter(b=>app.workspace.books.some(x=>x.id===b?.id));
  const sameSeries=series.filter(s=>app.workspace.series.some(x=>x.id===s?.id));
  const worlds=Array.isArray(incoming?.universes)?incoming.universes:[];
  const sameWorld=worlds.filter(u=>app.workspace.universes?.some(x=>x.id===u?.id));
  const protectedVolumes=app.workspace.series?.some(s=>s.members.some(m=>m.protected));
  const blocked=sameWorld.length||conflicts.some(b=>app.workspace.universes?.some(u=>u.works.some(w=>w.kind==='book'&&w.id===b.id)))||sameSeries.length||conflicts.some(b=>app.workspace.series.some(s=>s.members.some(m=>m.bookId===b.id)));
  host.innerHTML = `
    <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" data-imp-backdrop>
      <div class="max-w-md w-full rounded-xl border border-nl-border bg-nl-surface p-6" role="dialog" aria-modal="true" aria-labelledby="nl-imp-title">
        <h3 id="nl-imp-title" class="text-lg font-semibold text-white mb-2">Importar workspace</h3>
        <p class="text-sm text-nl-muted mb-4">${books.length} libros · ${series.length} series · ${worlds.length} universos. Al fusionar se conserva tu perfil si ya está configurado.</p>
        ${conflicts.length||sameSeries.length||sameWorld.length?`<div class="mb-4 max-h-40 overflow-auto"><strong>Identificadores coincidentes</strong>
        ${[...conflicts,...sameSeries,...sameWorld].map(x=>'<p>'+escapeHtml(String(x.name||'Sin título'))+'</p>').join('')}
        <p>${blocked?'Hay vínculos de serie. Elige nuevos identificadores para conservar ambas versiones.':'Fusionar por id sustituye estos libros. Con nuevos ids conservarás las dos versiones.'}</p></div>`:'<p class="text-sm mb-4">Sin coincidencias de identificador.</p>'}
        <div class="flex flex-col gap-2">
          ${protectedVolumes?'<p class="text-sm">Para reemplazar toda la biblioteca, desprotege primero las entregas en sus series.</p>':''}
          <button type="button" data-imp="replace" ${protectedVolumes?'disabled':''} class="disabled:opacity-50 py-2 rounded-lg bg-red-500/20 text-red-300 border border-red-500/30 text-sm">Reemplazar todo</button>
          <button type="button" data-imp="merge" ${blocked?'disabled':''} class="disabled:opacity-50 py-2 rounded-lg bg-indigo-600 text-white text-sm">Fusionar (por id)</button>
          <button type="button" data-imp="merge-new" class="py-2 rounded-lg border border-nl-border text-sm">Fusionar (nuevos ids si hay conflicto)</button>
          <button type="button" data-cancel class="text-sm text-nl-muted mt-2">Cancelar</button>
        </div>
      </div>
    </div>
  `;
  const backdrop = /** @type {HTMLElement|null} */ (host.querySelector('[data-imp-backdrop]'));
  function close() {
    removeDismiss();
    host.innerHTML = '';
    app.pendingImport = null;
  }
  const removeDismiss = attachModalDismiss(/** @type {HTMLElement} */ (backdrop), close);
  backdrop?.addEventListener('click', (e) => {
    if (e.target === backdrop) close();
  });
  host.querySelector('[data-cancel]')?.addEventListener('click', close);
  host.querySelector('[data-imp="replace"]')?.addEventListener('click', () => {
    removeDismiss();
    app.applyImport('replace');
  });
  host.querySelector('[data-imp="merge"]')?.addEventListener('click', () => {
    removeDismiss();
    app.applyImport('merge');
  });
  host.querySelector('[data-imp="merge-new"]')?.addEventListener('click', () => {
    removeDismiss();
    app.applyImport('merge-new');
  });
}

/**
 * Confirma el borrado del workspace y preferencias locales (IndexedDB + localStorage de la app).
 * @param {import('../app.js').App} app
 */
export function renderClearWorkspaceModal(app) {
  const host = app.els.modalHost;

  function mountSecond() {
    host.innerHTML = `
    <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm" data-clear-ws-backdrop>
      <div class="max-w-md w-full rounded-xl border border-red-500/30 bg-nl-surface p-6 shadow-xl" role="dialog" aria-modal="true" aria-labelledby="nl-clear-ws2-title" data-clear-stop>
        <h3 id="nl-clear-ws2-title" class="text-lg font-semibold text-white mb-2">¿Seguro sin copia de seguridad?</h3>
        <p class="text-sm text-nl-muted mb-4">El borrado es <strong class="text-slate-200">definitivo</strong> en este navegador. <strong class="text-red-300">No podrás recuperar el contenido</strong> desde la aplicación.</p>
        <p class="text-sm text-slate-400 mb-4 border border-nl-border rounded-lg p-3 bg-nl-bg/80">Puedes cancelar y usar «Exportar workspace (JSON)» en Ajustes o en la barra lateral para guardar una copia antes de borrar.</p>
        <div class="flex flex-col gap-2">
          <button type="button" data-clear-ws2-confirm class="py-2.5 rounded-lg bg-red-600/90 hover:bg-red-500 text-white text-sm font-medium">Estoy seguro</button>
          <button type="button" data-clear-ws2-cancel class="py-2 rounded-lg border border-nl-border text-sm text-slate-300 hover:bg-nl-raised">Cancelar</button>
        </div>
      </div>
    </div>`;
    const backdrop = /** @type {HTMLElement|null} */ (host.querySelector('[data-clear-ws-backdrop]'));
    const panel = host.querySelector('[data-clear-stop]');
    function close2() {
      removeDismiss2();
      host.innerHTML = '';
    }
    const removeDismiss2 = attachModalDismiss(/** @type {HTMLElement} */ (backdrop), close2);
    backdrop?.addEventListener('click', (e) => {
      if (e.target === backdrop) close2();
    });
    panel?.addEventListener('click', (e) => e.stopPropagation());
    host.querySelector('[data-clear-ws2-cancel]')?.addEventListener('click', close2);
    host.querySelector('[data-clear-ws2-confirm]')?.addEventListener('click', async () => {
      removeDismiss2();
      host.innerHTML = '';
      await app.wipeAllLocalData();
    });
  }

  function mountFirst() {
    host.innerHTML = `
    <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm" data-clear-ws-backdrop>
      <div class="max-w-md w-full rounded-xl border border-nl-border bg-nl-surface p-6 shadow-xl" role="dialog" aria-modal="true" aria-labelledby="nl-clear-ws-title" data-clear-stop>
        <h3 id="nl-clear-ws-title" class="text-lg font-semibold text-white mb-2">Eliminar datos del navegador</h3>
        <p class="text-sm text-nl-muted mb-3">¿Estás seguro de que quieres eliminar <strong class="text-slate-200">todos los datos del navegador</strong>? Se borrarán libros, workspace y preferencias locales de esta app (IndexedDB y espacio asociado).</p>
        <p class="text-sm text-slate-300 mb-4">Antes de continuar, conviene hacer una <strong class="text-white">copia de seguridad</strong> en JSON si quieres poder restaurar el contenido más adelante.</p>
        <div class="flex flex-col gap-2">
          <button type="button" data-clear-ws-with-backup class="py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium">Sí, y descargar copia de seguridad</button>
          <button type="button" data-clear-ws-no-backup class="py-2.5 rounded-lg border border-amber-500/40 bg-amber-500/10 text-amber-100 text-sm">Sí, no descargar nada</button>
          <button type="button" data-clear-ws-cancel class="py-2 rounded-lg border border-nl-border text-sm text-slate-300 hover:bg-nl-raised">Cancelar</button>
        </div>
      </div>
    </div>`;
    const backdrop = /** @type {HTMLElement|null} */ (host.querySelector('[data-clear-ws-backdrop]'));
    const panel = host.querySelector('[data-clear-stop]');
    function close1() {
      removeDismiss1();
      host.innerHTML = '';
    }
    const removeDismiss1 = attachModalDismiss(/** @type {HTMLElement} */ (backdrop), close1);
    backdrop?.addEventListener('click', (e) => {
      if (e.target === backdrop) close1();
    });
    panel?.addEventListener('click', (e) => e.stopPropagation());
    host.querySelector('[data-clear-ws-cancel]')?.addEventListener('click', close1);
    host.querySelector('[data-clear-ws-with-backup]')?.addEventListener('click', async () => {
      removeDismiss1();
      host.innerHTML = '';
      app.exportWorkspace();
      await app.wipeAllLocalData();
    });
    host.querySelector('[data-clear-ws-no-backup]')?.addEventListener('click', () => {
      removeDismiss1();
      mountSecond();
    });
  }

  mountFirst();
}

/**
 * Vista ampliada de una imagen (carátula, personaje, etc.).
 * @param {import('../app.js').App} app
 * @param {string} src
 * @param {string} [title]
 */
export function renderImageLightbox(app, src, title = '') {
  const host = app.els.modalHost;
  host.innerHTML = `
    <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" data-img-backdrop>
      <div class="max-w-5xl w-full max-h-[95vh] flex flex-col gap-3">
        <div class="flex justify-between items-center gap-4">
          <p class="text-sm text-slate-300 truncate">${escapeHtml(title)}</p>
          <button type="button" data-img-close class="shrink-0 px-3 py-1.5 rounded-lg border border-nl-border text-sm text-slate-300 hover:bg-nl-raised">Cerrar</button>
        </div>
        <div class="rounded-xl overflow-hidden border border-nl-border bg-nl-bg flex justify-center items-center min-h-0 flex-1">
          <img src="" alt="" class="max-h-[85vh] max-w-full object-contain" data-img-full />
        </div>
      </div>
    </div>
  `;
  const img = /** @type {HTMLImageElement|null} */ (host.querySelector('[data-img-full]'));
  if (img) img.src = src;
  const backdrop = /** @type {HTMLElement|null} */ (host.querySelector('[data-img-backdrop]'));
  function close() {
    removeDismiss();
    host.innerHTML = '';
  }
  const removeDismiss = attachModalDismiss(/** @type {HTMLElement} */ (backdrop), close);
  backdrop?.addEventListener('click', (e) => {
    if (e.target === backdrop) close();
  });
  host.querySelector('[data-img-close]')?.addEventListener('click', close);
}

/**
 * Modal de texto multilínea (nuevo comentario o editar).
 * @param {import('../app.js').App} app
 * @param {{ title: string, initialValue?: string, hint?: string, okLabel?: string }} opts
 * @returns {Promise<string|null>}
 */
export function showEditorCommentBodyModal(app, opts) {
  const { title, initialValue = '', hint = '', okLabel = 'Guardar' } = opts;
  return new Promise((resolve) => {
    const host = app.els.modalHost;
    host.innerHTML = `
      <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" data-ec-backdrop>
        <div class="w-full max-w-lg rounded-xl border border-nl-border bg-nl-surface shadow-xl p-4" data-ec-panel role="dialog" aria-modal="true" aria-labelledby="nl-ec-title">
          <h2 id="nl-ec-title" class="text-sm font-semibold text-white mb-2">${escapeHtml(title)}</h2>
          ${hint ? `<p class="text-xs text-nl-muted mb-2">${escapeHtml(hint)}</p>` : ''}
          <textarea name="nl-ec-ta" aria-label="Comentario" data-ec-ta class="w-full min-h-[120px] bg-nl-raised border border-nl-border rounded-lg px-3 py-2 text-sm text-slate-200 mb-3 nl-scroll" placeholder="Escribe el comentario…"></textarea>
          <div class="flex justify-end gap-2">
            <button type="button" data-ec-cancel class="px-3 py-1.5 rounded-lg border border-nl-border text-sm text-slate-300 hover:bg-nl-raised">Cancelar</button>
            <button type="button" data-ec-ok class="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-sm text-white">${escapeHtml(okLabel)}</button>
          </div>
        </div>
      </div>
    `;
    const backdrop = /** @type {HTMLElement} */ (host.querySelector('[data-ec-backdrop]'));
    const ta = /** @type {HTMLTextAreaElement} */ (host.querySelector('[data-ec-ta]'));
    if (ta) ta.value = initialValue;
    function finish(val) {
      removeDismiss();
      host.innerHTML = '';
      resolve(val);
    }
    const removeDismiss = attachModalDismiss(backdrop, () => finish(null));
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) finish(null);
    });
    host.querySelector('[data-ec-panel]')?.addEventListener('click', (e) => e.stopPropagation());
    host.querySelector('[data-ec-cancel]')?.addEventListener('click', () => finish(null));
    host.querySelector('[data-ec-ok]')?.addEventListener('click', () => {
      finish(ta.value.trim() || null);
    });
    queueMicrotask(() => {
      ta?.focus();
      const len = ta?.value.length ?? 0;
      ta?.setSelectionRange(len, len);
    });
  });
}

/**
 * Confirmación genérica (sustituye a confirm()).
 * @param {import('../app.js').App} app
 * @param {{ title: string, message: string, confirmLabel?: string, cancelLabel?: string, danger?: boolean }} opts
 * @returns {Promise<boolean>}
 */
export function showConfirmModal(app, opts) {
  const {
    title,
    message,
    confirmLabel = 'Confirmar',
    cancelLabel = 'Cancelar',
    danger = false,
  } = opts;
  return new Promise((resolve) => {
    const host = app.els.modalHost;
    const okClass = danger
      ? 'px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-sm text-white'
      : 'px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-sm text-white';
    host.innerHTML = `
      <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" data-cf-backdrop>
        <div class="w-full max-w-md rounded-xl border border-nl-border bg-nl-surface shadow-xl p-4" data-cf-panel role="dialog" aria-modal="true">
          <h2 class="text-sm font-semibold text-white mb-2">${escapeHtml(title)}</h2>
          <p class="text-sm text-slate-300 mb-4 whitespace-pre-wrap">${escapeHtml(message)}</p>
          <div class="flex justify-end gap-2">
            <button type="button" data-cf-cancel class="px-3 py-1.5 rounded-lg border border-nl-border text-sm text-slate-300 hover:bg-nl-raised">${escapeHtml(cancelLabel)}</button>
            <button type="button" data-cf-ok class="${okClass}">${escapeHtml(confirmLabel)}</button>
          </div>
        </div>
      </div>
    `;
    const backdrop = /** @type {HTMLElement} */ (host.querySelector('[data-cf-backdrop]'));
    function finish(ok) {
      removeDismiss();
      host.innerHTML = '';
      resolve(ok);
    }
    const removeDismiss = attachModalDismiss(backdrop, () => finish(false));
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) finish(false);
    });
    host.querySelector('[data-cf-panel]')?.addEventListener('click', (e) => e.stopPropagation());
    host.querySelector('[data-cf-cancel]')?.addEventListener('click', () => finish(false));
    host.querySelector('[data-cf-ok]')?.addEventListener('click', () => finish(true));
  });
}

/**
 * Reemplazo global opcional al cambiar nombre/apellidos/apodos del personaje.
 * @param {import('../app.js').App} app
 * @param {import('../domain/character-rename-pairs.js').RenamePair[]} pairs
 * @returns {Promise<'cancel' | { applyPairs: { old: string, new: string }[] }>}
 */
export function showCharacterRenameModal(app, pairs) {
  return new Promise((resolve) => {
    const host = app.els.modalHost;
    host.innerHTML = `
      <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" data-cr-backdrop>
        <div class="w-full max-w-lg rounded-xl border border-nl-border bg-nl-surface shadow-xl p-4 max-h-[min(90vh,32rem)] flex flex-col" data-cr-panel role="dialog" aria-modal="true">
          <h2 class="text-sm font-semibold text-white mb-2">Cambios en el libro</h2>
          <p class="text-xs text-nl-muted mb-3">Puedes reemplazar el texto anterior por el nuevo en todo el contenido del libro (capítulos, sinopsis, notas, etc.). Desmarca lo que no quieras tocar.</p>
          <ul class="space-y-2 mb-4 overflow-y-auto nl-scroll text-sm flex-1 min-h-0 pr-1">
            ${pairs
              .map(
                (p, i) => `
              <li class="flex gap-2 items-start">
                <input type="checkbox" id="cr-${i}" data-cr-i="${i}" checked class="mt-1 shrink-0" />
                <label for="cr-${i}" class="text-slate-300 cursor-pointer">${escapeHtml(p.label)}</label>
              </li>
            `
              )
              .join('')}
          </ul>
          <div class="flex flex-wrap justify-end gap-2 shrink-0 pt-2 border-t border-nl-border">
            <button type="button" data-cr-cancel class="px-3 py-1.5 rounded-lg border border-nl-border text-sm text-slate-300 hover:bg-nl-raised">Cancelar</button>
            <button type="button" data-cr-skip class="px-3 py-1.5 rounded-lg border border-nl-border text-sm text-slate-300 hover:bg-nl-raised">Guardar sin reemplazar</button>
            <button type="button" data-cr-ok class="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-sm text-white">Aplicar seleccionados y guardar</button>
          </div>
        </div>
      </div>
    `;
    const backdrop = /** @type {HTMLElement|null} */ (host.querySelector('[data-cr-backdrop]'));
    function finish(/** @type {'cancel' | { applyPairs: { old: string, new: string }[] }} */ result) {
      removeDismiss();
      host.innerHTML = '';
      resolve(result);
    }
    const removeDismiss = attachModalDismiss(/** @type {HTMLElement} */ (backdrop), () => finish('cancel'));
    backdrop?.addEventListener('click', (e) => {
      if (e.target === backdrop) finish('cancel');
    });
    host.querySelector('[data-cr-panel]')?.addEventListener('click', (e) => e.stopPropagation());
    host.querySelector('[data-cr-cancel]')?.addEventListener('click', () => finish('cancel'));
    host.querySelector('[data-cr-skip]')?.addEventListener('click', () => finish({ applyPairs: [] }));
    host.querySelector('[data-cr-ok]')?.addEventListener('click', () => {
      /** @type {{ old: string, new: string }[]} */
      const applyPairs = [];
      pairs.forEach((p, i) => {
        const cb = /** @type {HTMLInputElement|null} */ (host.querySelector(`[data-cr-i="${i}"]`));
        if (cb?.checked) applyPairs.push({ old: p.old, new: p.new });
      });
      finish({ applyPairs });
    });
  });
}
