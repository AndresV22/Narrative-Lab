import { escapeHtml, uuid, sortByOrder } from '../core/utils.js';
import { formatCharacterDisplayName } from '../domain/character-display.js';
import { stateOf, statesOf, progress } from '../domain/planning.js';
import { linkCharacterToScene } from '../narrative/relations.js';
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
  return `<select data-state="${esc(item.id)}" class="nl-state" aria-label="Estado de ${esc(item.title)}" style="--state:${state.color}">${options(statesOf(book), state.id)}</select>`;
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

function checks(title, key, items, ids) {
  return `<fieldset><legend>${title}</legend>${items.map((item) => `<label><input type="checkbox" name="${key}" value="${esc(item.id)}" ${ids.includes(item.id) ? 'checked' : ''}> ${esc(item.name || item.title)}</label>`).join('') || '<small>Aún no hay fichas.</small>'}</fieldset>`;
}
export function sceneCard(app, book, chapter, scene, host) {
  const chars = people(book);
  const links = book.relationships.filter(
    (r) => r.type === 'character_scene' && r.to.id === scene.id
  );
  const inputs = {
    summary: 'Resumen',
    objective: 'Objetivo',
    conflict: 'Conflicto',
    outcome: 'Resultado',
    privateNotes: 'Notas privadas',
  };
  const dialog = panel(
    'Ficha de escena',
    `<div class="nl-fields">
 <label class="wide">Título<input name="title" value="${esc(scene.title)}"></label>
 <label>Estado${statusField(book, scene)}</label>
 <label>Punto de vista<select name="povId">${options(chars, scene.povId, 'Sin definir')}</select></label>
 <label>Lugar<select name="placeId">${options(book.places, scene.placeId, 'Sin definir')}</select></label>
 ${book.storyCalendar ? `<small class="wide">${esc(book.storyCalendar.name)} · Ejemplo: 1 ${esc(book.storyCalendar.months[0].name)} 12</small>` : ''}
 <label>Fecha narrativa<input name="storyDate" placeholder="DD/MM/AAAA o Día 1" value="${esc(scene.storyDate)}"></label>
 <label>Hora inicial<input type="time" name="storyTime" value="${esc(scene.storyTime)}"></label>
 <label>Fecha final<input name="endDate" placeholder="Mismo día" value="${esc(scene.endDate)}"></label>
 <label>Hora final<input type="time" name="endTime" value="${esc(scene.endTime)}"></label>
 <label>Tipo temporal<select name="temporalType">${options(
   [
     { id: 'present', name: 'Presente' },
     { id: 'flashback', name: 'Flashback' },
     { id: 'flashforward', name: 'Flashforward' },
     { id: 'dream', name: 'Sueño' },
     { id: 'memory', name: 'Recuerdo' },
   ],
   scene.temporalType
 )}</select></label>
 <div class="wide"><button data-records="knowledgeFacts">Conocimiento</button> <button data-records="storyObjects">Objetos</button> <small data-draft-status></small></div>
 <label>Tensión (1–10)<input name="tension" type="number" min="1" max="10" value="${esc(scene.tension)}"></label>
 <label>Emoción<input name="emotion" value="${esc(scene.emotion)}"></label>
 <label class="wide">Etiquetas<input name="tags" value="${esc(scene.tags)}"></label>
 ${checks(
   'Personajes presentes',
   'characters',
   chars,
   links.map((r) => r.from.id)
 )}
 ${checks('Eventos relacionados', 'events', book.events, scene.eventIds || [])}
 ${checks('Tramas', 'plots', book.plots, scene.plotIds || [])}
 ${Object.entries(inputs)
   .map(
     ([key, label]) =>
       `<label class="wide">${label}<textarea name="${key}" rows="2">${esc(scene[key])}</textarea></label>`
   )
   .join('')}
 </div><footer><button data-save-card>Guardar ficha</button></footer>`,
    host
  );
  dialog.classList.add('nl-drawer');
  const pending = {};
  dialog.querySelectorAll('[data-records]').forEach(
    (button) =>
      (button.onclick = async () => {
        const { manageRecords } = await import('./story-records.js');
        if (dialog.open)
          manageRecords(
            { ...book, ...pending },
            button.dataset.records,
            (key, items) => {
              pending[key] = items;
              dialog.querySelector('[data-draft-status]').textContent =
                'Cambios pendientes de guardar en la ficha.';
            },
            scene
          );
      })
  );
  dialog.querySelector('[data-save-card]').onclick = () => {
    const tension = dialog.querySelector('[name=tension]');
    if (!tension.reportValidity()) return;
    Object.assign(book, pending);
    for (const field of dialog.querySelectorAll('[name]:not([type=checkbox])'))
      scene[field.name] = field.value.trim();
    if (tension.value) scene.tension = Number(tension.value);
    else delete scene.tension;
    scene.title = scene.title || 'Sin título';
    scene.stateId = dialog.querySelector('[data-state]').value;
    const checked = (name) =>
      [...dialog.querySelectorAll('[name=' + name + ']:checked')].map((input) => input.value);
    scene.plotIds = checked('plots');
    scene.eventIds = checked('events');
    const ids = checked('characters');
    book.relationships = book.relationships.filter(
      (r) => !links.includes(r) || ids.includes(r.from.id)
    );
    for (const id of ids) linkCharacterToScene(book, id, chapter.id, scene.id);
    dialog.dispatchEvent(new Event('return-to-editor'));
    app.persist();
    if (host) {
      app.els.main.querySelector('[data-sc-title]').value = scene.title;
      host.dispatchEvent(new Event('scene-card-saved'));
    } else app.refresh();
  };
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
    row.innerHTML = `<input type="color" aria-label="Color" value="${color}"><input required aria-label="Nombre del estado" value="${esc(name)}"><label><input type="checkbox" ${complete ? 'checked' : ''}> Final</label><button title="Subir">↑</button><button title="Bajar">↓</button><button title="Eliminar estado">×</button>`;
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
    `<input type="search" aria-label="Buscar en el banco" placeholder="Buscar en el banco"><div data-bank-list></div>`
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
     <select aria-label="Capítulo de destino">${options(sortByOrder(book.chapters), chapterId)}</select> <button ${book.chapters.length ? '' : 'disabled'}>Recuperar</button>`;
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
