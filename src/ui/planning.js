import { escapeHtml, uuid, sortByOrder } from '../core/utils.js';
import { formatCharacterDisplayName } from '../domain/character-display.js';
import { stateOf, statesOf, progress } from '../domain/planning.js';
import { panel } from './manuscript-tools.js';

export function esc(value) {
  return escapeHtml(String(value ?? ''))
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}
export function options(items, id, empty) {
  return (
    (empty ? '<option value="">' + esc(empty) + '</option>' : '') +
    items
      .map(
        (item) =>
          `<option value="${esc(item.id)}" ${item.id === id ? 'selected' : ''}>${esc(item.name || item.title)}</option>`
      )
      .join('')
  );
}
export function people(book) {
  return book.characters.map((c) => ({ id: c.id, name: formatCharacterDisplayName(c) }));
}
export function statusField(book, item) {
  const state = stateOf(book, item);
  return `<select name="stateId" data-state="${esc(item.id)}" class="nl-state" aria-label="Estado de ${esc(item.title)}" style="--state:${state.color}">${options(statesOf(book), state.id)}</select>`;
}
export function meter(book, chapters) {
  const { done, total, percent } = progress(book, chapters);
  return total
    ? `<span class="nl-meter" title="${done} de ${total} terminados"><progress value="${percent}" max="100"></progress> ${percent}%</span>`
    : '';
}
export function more(item) {
  return `<button type="button" data-more="${esc(item.id)}" class="nl-more" title="Opciones de ${esc(item.title)}" aria-label="Opciones de ${esc(item.title)}">•••</button>`;
}

export async function sceneCard(app, book, chapter, scene, host) {
  const view = app.state.view;
  const card = await import('./scene-card.js');
  if (app.getCurrentBook() === book && app.state.view === view && (!host || host.isConnected))
    card.sceneCard(app, book, chapter, scene, host);
}

export function configureStates(app, book) {
  const dialog = panel(
    'Estados de escritura',
    `<p>El primer estado se asigna por defecto. Marca los que cuentan como terminados.</p>
 <div data-states></div><button data-add-state>+ Estado</button> <button data-save-states>Guardar estados</button>`
  );
  const list = dialog.querySelector('[data-states]');
  function add({ id = uuid(), name = '', color = '#5796dc', complete = false }) {
    const row = document.createElement('div');
    row.className = 'nl-state-edit';
    row.dataset.id = id;
    row.innerHTML = `<input name="nl-state-color" type="color" aria-label="Color" value="${color}"><input name="nl-state-name" required aria-label="Nombre del estado" value="${esc(name)}"><label><input name="nl-state-complete" type="checkbox" ${complete ? 'checked' : ''}> Final</label><button title="Subir">↑</button><button title="Bajar">↓</button><button title="Eliminar estado">×</button>`;
    const [up, down, remove] = row.querySelectorAll('button');
    up.onclick = () => row.previousElementSibling?.before(row);
    down.onclick = () => row.nextElementSibling?.after(row);
    remove.onclick = () => {
      if (list.children.length > 1) row.remove();
    };
    list.append(row);
  }
  statesOf(book).forEach(add);
  dialog.querySelector('[data-add-state]').onclick = () => {
    add({});
    list.lastChild.querySelector('[required]').focus();
  };
  dialog.querySelector('[data-save-states]').onclick = () => {
    const states = [...list.children].map((row) => {
      const [color, name, complete] = row.querySelectorAll('input');
      return {
        id: row.dataset.id,
        color: color.value,
        name: name.value.trim(),
        complete: complete.checked,
      };
    });
    if (
      states.some((s) => !s.name) ||
      new Set(states.map((s) => s.name.toLowerCase())).size !== states.length
    )
      return alert('Escribe un nombre distinto para cada estado.');
    const items = [
      ...book.chapters.flatMap((ch) => [ch, ...ch.scenes]),
      ...(book.sceneBank || []).map((e) => e.scene),
    ];
    const changed = items.filter((item) => !states.some((s) => s.id === stateOf(book, item).id));
    if (
      changed.length &&
      !confirm('Los elementos cuyo estado se eliminó pasarán a ' + states[0].name + '. ¿Continuar?')
    )
      return;
    for (const item of items)
      item.stateId = changed.includes(item) ? states[0].id : stateOf(book, item).id;
    book.writingStates = states;
    dialog.close();
    app.persist();
    app.refresh();
  };
}

export function bankPanel(app, book, restore) {
  const dialog = panel(
    'Banco de escenas',
    `<input name="nl-bank-search" type="search" aria-label="Buscar en el banco" placeholder="Buscar en el banco"><div data-bank-list></div>`
  );
  const input = dialog.querySelector('input');
  const list = dialog.querySelector('[data-bank-list]');
  input.oninput = () => {
    list.replaceChildren();
    for (const { scene, chapterId } of book.sceneBank || []) {
      const doc = document.createElement('template');
      doc.innerHTML = scene.content;
      doc.content.querySelectorAll('br').forEach((br) => br.replaceWith('\n'));
      doc.content.querySelectorAll('p,li,h2,h3,blockquote').forEach((block) => block.after('\n'));
      const text = doc.content.textContent;
      if (
        ![scene.title, scene.summary, scene.tags, text]
          .join(' ')
          .toLowerCase()
          .includes(input.value.toLowerCase())
      )
        continue;
      const entry = document.createElement('div');
      entry.className = 'nl-entry';
      entry.innerHTML = `<details><summary>${esc(scene.title)}</summary><pre>${esc(text)}</pre></details>
     <select name="nl-target-chapter" aria-label="Capítulo de destino">${options(sortByOrder(book.chapters), chapterId)}</select> <button ${book.chapters.length ? '' : 'disabled'}>Recuperar</button>`;
      entry.querySelector('button').onclick = () => {
        dialog.close();
        restore(scene.id, entry.querySelector('select').value);
      };
      list.append(entry);
    }
    if (!list.children.length)
      list.textContent = input.value
        ? 'Sin resultados.'
        : 'Envía escenas al banco desde el menú ••• para guardarlas fuera del manuscrito.';
  };
  input.oninput();
}
