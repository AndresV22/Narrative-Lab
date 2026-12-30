import { escapeHtml, stripHtml } from '../core/utils.js';
import { checkpoint, restore, restoreVersion } from '../domain/recovery.js';
import { setupReader } from './reader.js';
import { replacementPlan, applyPlan } from '../narrative/replacement-plan.js';
import { formatCharacterDisplayName } from '../domain/character-display.js';
import { applyDictionary, dictionary } from '../editor/dictionary.js';
import { readingControls } from './reading-controls.js';
import { showToast } from './toast.js';

export function panel(title, body, host) {
  const sel = window.getSelection();
  const range =
    sel?.rangeCount && host?.contains(sel.anchorNode) ? sel.getRangeAt(0).cloneRange() : null;
  const desk = host?.closest('[data-nl-editor-desk]');
  const top = desk?.scrollTop;
  const dialog = document.createElement('dialog');
  dialog.className = 'nl-manuscript';
  dialog.setAttribute('aria-label', title);
  dialog.innerHTML = `<form method="dialog"><h2>${title}</h2><button aria-label="Cerrar">Cerrar ×</button></form><section>${body}</section>`;
  function finish() {
    dialog.close();
    dialog.onclose = null;
    dialog.remove();
    if (!host?.isConnected) return;
    host.focus({ preventScroll: true });
    if (range && host.contains(range.startContainer)) {
      sel.removeAllRanges();
      sel.addRange(range);
    }
    desk.scrollTop = top;
  }
  dialog.onclose = finish;
  dialog.oncancel = (e) => {
    e.preventDefault();
    finish();
  };
  dialog.querySelector('form').onsubmit = (e) => {
    e.preventDefault();
    finish();
  };
  dialog.addEventListener('return-to-editor', finish);
  (document.fullscreenElement || document.body).append(dialog);
  dialog.showModal();
  return dialog;
}

function trash(app) {
  const rows = app.workspace.trash || [];
  const dialog = panel(
    'Papelera',
    rows
      .map(
        (row, i) => `<div class="nl-entry">
    <strong>${row.chapterId ? 'Escena' : row.bookId ? 'Capítulo' : 'Libro'} · ${escapeHtml(row.item.title || row.item.name || 'Sin título')}</strong>
    <small>${new Date(row.date).toLocaleString('es')}</small>
    <button data-restore="${i}">Restaurar</button>
    <button data-purge="${i}">Eliminar definitivamente</button></div>`
      )
      .join('') || 'La papelera está vacía.'
  );
  dialog.querySelector('section').onclick = (e) => {
    const { restore: index, purge } = e.target.dataset;
    try {
      if (index !== undefined) restore(app.workspace, rows[index]);
      else if (purge !== undefined && confirm('¿Eliminar definitivamente este elemento?'))
        rows.splice(Number(purge), 1);
      else return;
      dialog.close();
      app.persist();
      app.refresh();
    } catch (error) {
      alert(error.message);
    }
  };
}

function replace(app, book) {
  const dialog = panel(
    'Buscar y reemplazar',
    `<p>Coincidencias exactas, respetando mayúsculas. Selecciona los campos que quieras cambiar.</p>
    <input placeholder="Buscar" aria-label="Buscar"><input placeholder="Reemplazar por" aria-label="Reemplazar por">
    <button data-preview>Revisar coincidencias</button><div data-list></div><button data-apply hidden>Aplicar y guardar snapshot</button>`
  );
  const [query, next] = dialog.querySelectorAll('input');
  const list = dialog.querySelector('[data-list]');
  const apply = dialog.querySelector('[data-apply]');
  dialog.oninput = (e) => {
    if (e.target === query || e.target === next) {
      list.replaceChildren();
      apply.hidden = true;
    }
  };
  dialog.querySelector('[data-preview]').onclick = () => {
    const changes = replacementPlan(book, query.value, next.value);
    list.innerHTML =
      changes
        .map(
          (
            change,
            i
          ) => `<label class="nl-entry"><input type="checkbox" checked value="${i}"> ${escapeHtml(change.location)} · ${change.count}
      <p>${escapeHtml(change.preview)} → ${escapeHtml(change.preview.split(query.value).join(next.value))}</p></label>`
        )
        .join('') || 'Sin cambios.';
    apply.hidden = !changes.length;
    apply.onclick = () => {
      const selected = [...list.querySelectorAll(':checked')].map((input) => changes[input.value]);
      if (!applyPlan(book, selected)) return alert('Selecciona campos y revisa las coincidencias.');
      dialog.close();
      app.persist();
      app.refresh();
    };
  };
}

export function continuousReading(app) {
  if (app.editor) app.setView('chapters');
  const book = app.getCurrentBook();
  if (!book) return;
  const dialog = panel('Modo lectura', '<nav class="nl-reading" aria-label="Índice del manuscrito"><ol></ol></nav><article></article>');
  readingControls(dialog);
  setupReader(dialog, app, book);
  const review = app.els.main.querySelector('.nl-style');
  if (review) dialog.addEventListener('close', () => {
    if (review.isConnected) review.dispatchEvent(new Event('reader-closed'));
  }, { once: true });
}

export function bindBookTools(main, app, book) {
  const bar = document.createElement('div');
  bar.className = 'nl-book-tools';
  bar.innerHTML = '<button data-trash>Papelera</button>';
  if (!book) {
    const last = app.workspace.books.find(b => b.id === localStorage.getItem('nl-last-reader'));
    if (last) {
      const resume = document.createElement('button');
      resume.textContent = 'Continuar leyendo · ' + last.name;
      resume.onclick = () => { app.openBook(last.id); continuousReading(app); };
      bar.prepend(resume);
    }
  }
  if (book) {
    bar.insertAdjacentHTML(
      'afterbegin',
      '<button data-read>Lectura continua</button><button data-replace>Buscar y reemplazar</button>'
    );
    bar.querySelector('[data-replace]').onclick = () => replace(app, book);
    bar.querySelector('[data-read]').onclick = () => continuousReading(app);
  }
  bar.querySelector('[data-trash]').onclick = () => trash(app);
  main.firstElementChild.prepend(bar);
}

function historyPanel(app, scene, host) {
  const dialog = panel(
    'Historial de escena',
    '<button data-checkpoint>Guardar versión</button><div data-history></div>',
    host
  );
  const content = dialog.querySelector('[data-history]');
  function render() {
    content.innerHTML = scene.versions?.length
      ? `<select aria-label="Versión">${scene.versions.map((v, i) => `<option value="${i}">${new Date(v.date).toLocaleString('es')} · ${escapeHtml(v.title)}</option>`).join('')}</select><div class="nl-compare"><section><strong>Versión elegida</strong><pre></pre></section><section><strong>Actual</strong><pre></pre></section></div><button data-revert>Restaurar versión</button>`
      : 'Aún no hay versiones guardadas.';
    const select = content.querySelector('select');
    if (!select) return;
    const [before, now] = content.querySelectorAll('pre');
    const plain = (html) => stripHtml(html.replace(/<br\s*\/?>|<\/p>/gi, '\n'));
    now.textContent = plain(scene.content);
    select.onchange = () => (before.textContent = plain(scene.versions[select.value].content));
    select.onchange();
    content.querySelector('[data-revert]').onclick = () => {
      restoreVersion(scene, scene.versions[select.value]);
      dialog.close();
      app.persist();
      app.refresh();
    };
  }
  render();
  dialog.querySelector('[data-checkpoint]').onclick = () => {
    checkpoint(scene);
    app.persist();
    render();
    showToast('Versión guardada');
  };
}

function references(book, host, query = '') {
  const groups = {
    Personajes: book.characters.map((c) => [
      formatCharacterDisplayName(c),
      [c.role, c.description, c.personality, c.goals, c.conflicts, c.narrativeArc]
        .filter(Boolean)
        .join('\n'),
    ]),
    Lugares: book.places.map((p) => [p.name, p.description]),
    Notas: book.notes.map((n) => [n.title, n.content]),
  };
  const dialog = panel(
    'Consulta',
    `<nav><button data-return>Manuscrito</button>${Object.keys(groups)
      .map((name) => `<button data-tab="${name}">${name}</button>`)
      .join('')}<button data-tab="Diccionario">Diccionario</button></nav><div data-items></div>`,
    host
  );
  const items = dialog.querySelector('[data-items]');
  dialog.querySelector('[data-return]').onclick = () =>
    dialog.dispatchEvent(new Event('return-to-editor'));
  function tab(name) {
    dialog
      .querySelectorAll('[data-tab]')
      .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tab === name)));
    if (name === 'Diccionario') {
      items.innerHTML =
        '<label>Palabras que el corrector debe omitir, una por línea<textarea rows="7"></textarea></label><button>Guardar diccionario</button>';
      const input = items.querySelector('textarea');
      input.value = dictionary().join('\n');
      items.querySelector('button').onclick = () => {
        localStorage.setItem('nl_dictionary', input.value);
        dialog.dispatchEvent(new Event('return-to-editor'));
        appDictionaryRefresh(host);
      };
      return;
    }
    items.innerHTML = '<input aria-label="Filtrar fichas" placeholder="Filtrar fichas"><div></div>';
    const filter = items.querySelector('input');
    filter.value = query;
    filter.oninput = () => {
      const rows = groups[name].filter(([title]) =>
        title.toLowerCase().includes(filter.value.toLowerCase())
      );
      items.querySelector('div').innerHTML =
        rows
          .map(
            ([title, body]) =>
              `<details class="nl-entry" ${rows.length === 1 ? 'open' : ''}><summary>${escapeHtml(title)}</summary><pre>${escapeHtml(stripHtml(body || ''))}</pre></details>`
          )
          .join('') || 'Sin coincidencias.';
    };
    filter.oninput();
  }
  dialog.querySelectorAll('[data-tab]').forEach(
    (b) =>
      (b.onclick = () => {
        query = '';
        tab(b.dataset.tab);
      })
  );
  tab('Personajes');
}

function appDictionaryRefresh(host) {
  host
    .querySelectorAll('[data-dictionary]')
    .forEach((span) => span.replaceWith(...span.childNodes));
  applyDictionary(host);
}

export function bindManuscriptTools(app, book, kind, id, chapterId) {
  const host = app.editor.host;
  const controls = host.closest('.nl-editor-card')?.querySelector('[data-writing-controls]');
  if (!controls) return;
  const button = document.createElement('button');
  button.textContent = 'Consultar';
  button.title = 'Personajes, lugares, notas y diccionario';
  button.dataset.consult = '';
  controls.prepend(button);
  button.onmousedown = (e) => e.preventDefault();
  button.onclick = () => references(book, host);
  for (const [action, label] of [['note', 'Nueva nota'], ['journal', 'Diario']]) {
    const capture = document.createElement('button');
    capture.type = 'button';
    capture.dataset.capture = action;
    capture.textContent = label;
    capture.onmousedown = (event) => event.preventDefault();
    capture.onclick = async () => {
      const { captureEntry } = await import('./editor-capture.js');
      if (host.isConnected) captureEntry(app, book, host, action);
    };
    button.after(capture);
  }
  if (kind === 'scene') {
    const scene = book.chapters.find((c) => c.id === chapterId)?.scenes.find((s) => s.id === id);
    const history = document.createElement('button');
    history.textContent = 'Historial';
    history.dataset.versions = '';
    history.onmousedown = (e) => e.preventDefault();
    history.onclick = () => historyPanel(app, scene, host);
    controls.prepend(history);
  }
  applyDictionary(host);
  const consult = (e) => {
    if (e.isComposing) return;

    const sel = window.getSelection();
    const node = sel?.anchorNode;
    const match =
      node?.nodeType === 3 &&
      node.data.slice(0, sel.anchorOffset).match(/(?:^|\s)@([\p{L}\p{M}\d_’' -]+)$/u);
    const character =
      match && book.characters.find((c) => c.name.toLowerCase() === match[1].toLowerCase());
    if (e.data?.endsWith(' ') || e.inputType === 'insertParagraph') {
      const block = node?.parentElement?.closest('p,blockquote,li,h2,h3');
      applyDictionary(e.inputType === 'insertParagraph' ? host : block || host);
    }
    button.textContent = character ? '@' + character.name : 'Consultar';
    button.onclick = () => references(book, host, character?.name || '');
  };
  host.addEventListener('input', consult);
  let disposeLive;
  let disposed=false;
  if (['chapter','scene','prologue','epilogue'].includes(kind)) {
    import('../editor/style-live.js').then(({bindLive})=>{
      if (!disposed && host.isConnected) disposeLive=bindLive(app,book,controls,kind,id,panel);
    });
  }
  return () => {
    disposed=true;
    disposeLive?.();
    host.removeEventListener('input', consult);
  };
}
