import { escapeHtml, stripHtml } from '../core/utils.js';
import { createCharacter, createPlace, createNote } from '../domain/models.js';
import { comparisonText, compareWords } from '../narrative/word-comparison.js';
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
    <input placeholder="Buscar" name="query" aria-label="Buscar"><input placeholder="Reemplazar por" name="replacement" aria-label="Reemplazar por">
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
          ) => `<label class="nl-entry"><input type="checkbox" checked name="replaceLocations" value="${i}"> ${escapeHtml(change.location)} · ${change.count}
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
  const dialog = panel(
    'Modo lectura',
    '<nav class="nl-reading" aria-label="Índice del manuscrito"><ol></ol></nav><article></article>'
  );
  readingControls(dialog);
  setupReader(dialog, app, book);
  const review = app.els.main.querySelector('.nl-style');
  if (review)
    dialog.addEventListener(
      'close',
      () => {
        if (review.isConnected) review.dispatchEvent(new Event('reader-closed'));
      },
      { once: true }
    );
}

export function bindBookTools(main, app, book) {
  const bar = document.createElement('div');
  bar.className = 'nl-book-tools';
  bar.innerHTML = '<button data-trash>Papelera</button>';
  if (!book) {
    const last = app.workspace.books.find((b) => b.id === localStorage.getItem('nl-last-reader'));
    if (last) {
      const resume = document.createElement('button');
      resume.textContent = 'Continuar leyendo · ' + last.name;
      resume.onclick = () => {
        app.openBook(last.id);
        continuousReading(app);
      };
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
  const heading=main.querySelector('.nl-library h1');
  if(heading) heading.after(bar);
  else main.firstElementChild.prepend(bar);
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
      ? `<select aria-label="Versión" name="sceneVersion">${scene.versions.map((v, i) => `<option value="${i}">${new Date(v.date).toLocaleString('es')} · ${escapeHtml(v.title)}</option>`).join('')}</select><div class="nl-compare"><section><strong>Versión elegida</strong><pre></pre></section><section><strong>Actual</strong><pre></pre></section></div><button data-revert>Restaurar versión</button>`
      : 'Aún no hay versiones guardadas.';
    const select = content.querySelector('select');
    if (!select) return;
    const [before, now] = content.querySelectorAll('pre');
    select.insertAdjacentHTML(
      'afterend',
      `
      <div class="nl-actions">
        <button data-prev-change>Anterior</button><span aria-live="polite" data-count></span>
        <button data-next-change>Siguiente</button>
        <label><input type="checkbox" data-full-text name="showFullText"> Texto completo</label>
      </div><p data-legend>Rojo tachado para eliminaciones y verde subrayado para incorporaciones. <span hidden>· indica espacio, ↵ salto de línea y ⇥ tabulación.</span></p>`
    );
    const full = content.querySelector('[data-full-text]');
    const prev = content.querySelector('[data-prev-change]');
    const next = content.querySelector('[data-next-change]');
    const changes = [];
    let position;
    function move(step) {
      const count = changes.length;
      for (const mark of changes[position] || []) mark.classList.remove('nl-active-change');
      position = Math.max(0, Math.min(position + step, count - 1));
      prev.disabled = position === 0;
      next.disabled = position >= count - 1;
      content.querySelector('[data-count]').textContent = full.checked
        ? 'Texto completo'
        : count
          ? position + 1 + ' de ' + count
          : 'Sin diferencias de texto';
      for (const mark of changes[position] || []) {
        mark.classList.add('nl-active-change');
        mark.scrollIntoView({ block: 'nearest' });
      }
    }
    select.onchange = full.onchange = () => {
      const old = comparisonText(scene.versions[select.value].content);
      const current = comparisonText(scene.content);
      before.replaceChildren();
      now.replaceChildren();
      changes.length = 0;
      position = 0;
      if (full.checked) {
        before.textContent = old;
        now.textContent = current;
      } else {
        for (const [left, right] of compareWords(old, current)) {
          if (left === right) {
            before.append(left);
            now.append(right);
            continue;
          }
          const marks = [];
          for (const [column, tag, value] of [
            [before, 'del', left],
            [now, 'ins', right],
          ]) {
            if (!value) continue;
            const mark = document.createElement(tag);
            mark.dataset.difference = '';
            if (value.trim()) {
              mark.textContent = value;
            } else {
              // Las etiquetas ins y del no admiten nombre accesible. Nombrar el símbolo.
              const symbol = document.createElement('span');
              symbol.setAttribute('role', 'img');
              const chars = Array.from(value);
              symbol.dataset.spacing = chars
                .map((c) => (c === '\n' ? '↵' : c === '\t' ? '⇥' : '·'))
                .join('');
              const description = chars
                .map((c) => (c === '\n' ? 'salto de línea' : c === '\t' ? 'tabulación' : 'espacio'))
                .join(', ');
              symbol.setAttribute('aria-label', description);
              symbol.title = description;
              symbol.textContent = value;
              mark.append(symbol);
            }
            marks.push(mark);
            column.append(mark);
          }
          changes.push(marks);
        }
      }
      const legend = content.querySelector('[data-legend]');
      legend.hidden = !changes.length;
      legend.querySelector('span').hidden = !content.querySelector('[data-spacing]');
      move(0);
    };
    prev.onclick = () => move(-1);
    next.onclick = () => move(1);
    select.onchange();
    content.querySelector('[data-revert]').onclick = () => {
      const version = scene.versions[select.value];
      const confirmation = panel(
        'Restaurar versión',
        `<p>Se reemplazarán el título y el texto de «${escapeHtml(scene.title)}» por la versión
          «${escapeHtml(version.title)}» del ${new Date(version.date).toLocaleString('es')}.</p>
         <p>Se conservará una copia del estado actual. Las demás escenas no cambiarán.</p>
         <div class="nl-actions"><button data-cancel>Cancelar</button>
           <button data-confirm-restore>Restaurar escena</button></div>`
      );
      const cancel = confirmation.querySelector('[data-cancel]');
      cancel.focus();
      cancel.onclick = () => confirmation.close();
      confirmation.querySelector('[data-confirm-restore]').onclick = () => {
        confirmation.close();
        restoreVersion(scene, version);
        dialog.close();
        app.persist();
        app.refresh();
      };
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

function references(app, book, host, query = '') {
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
    `<button data-return class="mb-4">← Volver al manuscrito</button><nav>${Object.keys(groups)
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
        '<label>Palabras que el corrector debe omitir, una por línea<textarea rows="7" name="dictionary"></textarea></label><button>Guardar diccionario</button>';
      const input = items.querySelector('textarea');
      input.value = dictionary().join('\n');
      items.querySelector('button').onclick = () => {
        localStorage.setItem('nl_dictionary', input.value);
        dialog.dispatchEvent(new Event('return-to-editor'));
        appDictionaryRefresh(host);
      };
      return;
    }
    if (!groups[name].length) {
      const [label, create, list, view, key] = {
        Personajes: ['personaje', createCharacter, 'characters', 'character', 'characterId'],
        Lugares: ['lugar', createPlace, 'places', 'place', 'placeId'],
        Notas: ['nota', createNote, 'notes', 'note', 'noteId'],
      }[name];
      items.innerHTML =
        '<p>Aún no hay ' + name.toLowerCase() + '.</p><button>Crear ' + label + '</button>';
      items.querySelector('button').onclick = () => {
        dialog.dispatchEvent(new Event('return-to-editor'));
        const card = create(view === 'note' ? { title: 'Nueva nota' } : { name: 'Nuevo ' + label });
        book[list].push(card);
        app.state[key] = card.id;
        app.persist();
        app.setView(view);
      };
      return;
    }
    items.innerHTML =
      '<input aria-label="Filtrar fichas" name="cardSearch" placeholder="Filtrar fichas"><div></div>';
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
  button.onclick = () => references(app, book, host);
  for (const [action, label] of [
    ['note', 'Nueva nota'],
    ['journal', 'Diario'],
  ]) {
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
    button.onclick = () => references(app, book, host, character?.name || '');
  };
  host.addEventListener('input', consult);
  let disposeLive;
  let disposed = false;
  if (['chapter', 'scene', 'prologue', 'epilogue'].includes(kind)) {
    import('../editor/style-live.js').then(({ bindLive }) => {
      if (!disposed && host.isConnected)
        disposeLive = bindLive(app, book, controls, kind, id, panel);
    });
  }
  return () => {
    disposed = true;
    disposeLive?.();
    host.removeEventListener('input', consult);
  };
}
