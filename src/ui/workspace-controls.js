import { bindPanelWidths } from './panel-widths.js';
import { downloadWorkspaceJson } from '../domain/import-export-workspace.js';
import { showToast } from './toast.js';

export function bindWorkspaceControls(app) {
  bindPanelWidths(app.els);
  const badge = app.els.saveStatus;
  const save = () => app.autosave.background();
  badge.onclick = save;
  function suspend() {
    app.writingTracker.pause();
    save();
  }
  window.addEventListener('pagehide', suspend);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) suspend();
  });
  window.addEventListener('beforeunload', (event) => {
    if (!app.autosave.dirty) return;
    save();
    event.preventDefault();
    event.returnValue = true;
  });

  async function previous() {
    try {
      const copy = await app.repository.previous();
      if (!copy) return showToast('Todavía no hay una versión anterior.', 'warning');
      downloadWorkspaceJson(
        copy.data,
        'biblioteca-anterior-' +
          new Date(copy.updatedAt || Date.now()).toISOString().slice(0, 10) +
          '.json'
      );
      showToast('Copia descargada. Usa Importar para revisar las opciones de recuperación.');
    } catch {
      showToast('No se pudo recuperar la copia anterior.', 'error');
    }
  }

  app.els.main.addEventListener('click', (event) => {
    if (event.target.closest('[data-previous]')) previous();
  });

  function commands() {
    if (document.querySelector('dialog[open]') || app.els.modalHost.childElementCount) return;
    const dialog = document.createElement('dialog');
    dialog.className = 'nl-commands';
    dialog.setAttribute('aria-label', 'Acciones rápidas');
    dialog.innerHTML =
      '<form method="dialog"><button class="float-right" aria-label="Cerrar">✕</button><h2 class="font-serif text-2xl">Acciones rápidas</h2></form><input name="nl-command-search" aria-label="Buscar acción" placeholder="Buscar una acción…" autofocus><div data-results></div>';
    const input = dialog.querySelector('input');
    const results = dialog.querySelector('[data-results]');
    const actions = [
      ['Guardar cambios · Ctrl/⌘ S', save],
      ['Descargar respaldo JSON', () => app.exportWorkspace()],
      ['Descargar versión anterior (JSON)', previous],
      ['Buscar en la biblioteca', () => app.openSearch()],
      ['Ajustes', () => app.setView('appSettings')],
    ];
    if (app.editor) {
      for (const button of app.editor.host
        .closest('.nl-editor-card')
        .querySelectorAll('[data-writing-mode]')) {
        actions.unshift([button.textContent.trim(), () => button.click()]);
      }
    }
    for (const button of app.els.sidebar.querySelectorAll('[data-nav]')) {
      actions.push([button.title, () => button.click()]);
    }
    const normalize = (text) => text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
    function filter() {
      results.replaceChildren();
      for (const [title, action] of actions) {
        if (!normalize(title).includes(normalize(input.value))) continue;
        const item = document.createElement('button');
        item.textContent = title;
        item.onclick = () => {
          dialog.close();
          action();
        };
        results.append(item);
      }
      if (!results.childElementCount) results.textContent = 'Sin resultados';
    }
    input.oninput = filter;
    dialog.onkeydown = (e) => {
      if (e.key === 'Enter' && e.target === input) results.firstElementChild?.click();
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const items = [input, ...results.children];
        items[
          (items.indexOf(e.target) + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length
        ]?.focus();
      }
    };
    filter();
    dialog.onclose = () => dialog.remove();
    (document.fullscreenElement || document.body).append(dialog);
    dialog.showModal();
  }
  document.querySelector('[data-commands]').onclick = commands;
  document.querySelector('[data-save-backup]').onclick = () => app.exportWorkspace();
  document.querySelector('[data-retry]').onclick = save;
  document.addEventListener('keydown', (event) => {
    if (!(event.metaKey || event.ctrlKey) || event.altKey || event.shiftKey) return;
    const key = event.key.toLowerCase();
    if (key === 'k' || key === 's') {
      event.preventDefault();
      if (key === 'k') commands();
      else save();
    }
  });
}
