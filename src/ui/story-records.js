import { uuid } from '../core/utils.js';
import { knowledgeActions } from '../domain/story-records.js';
import { sceneRows } from '../narrative/continuity.js';
import { panel } from './manuscript-tools.js';
import { esc, options, people } from './planning.js';

function choices(items, id, empty) {
  const missing = id && !items.some((i) => i.id === id);
  return options(missing ? [...items, { id, name: 'Referencia no disponible' }] : items, id, empty);
}

export function manageRecords(book, key, onSave, scene) {
  const records = book[key] || [];
  const actions = knowledgeActions;
  const title = 'Conocimiento';
  const singular = 'dato';
  const dialog = panel(title, '');
  const body = dialog.querySelector('section');
  const characters = people(book);
  const scenes = sceneRows(book).map((r) => ({
    id: r.scene.id,
    name:
      r.chapter.title +
      ' › ' +
      r.scene.title +
      (r.scene.storyDate ? ' · ' + r.scene.storyDate : ''),
  }));
  function commit(items) {
    dialog.close();
    onSave(key, items);
  }
  function list() {
    body.innerHTML = `<p class="text-sm text-nl-muted">Registra qué descubre o usa cada personaje y en qué escena.</p>
  ${scene ? `<p>Escena actual · ${esc(scene.title)}</p>` : ''}
  <button data-create-record>+ Nuevo ${singular}</button>
  <div class="nl-record-list">${records
    .map(
      (r, i) => `<button data-record="${i}"><strong>${esc(r.title)}</strong>
    <small>${r.entries.length} registros ${scene && r.entries.some((e) => e.sceneId === scene.id) ? '· En esta escena' : ''}</small></button>`
    )
    .join('')}</div>`;
    body.querySelector('[data-create-record]').onclick = () => edit();
    body
      .querySelectorAll('[data-record]')
      .forEach((b) => (b.onclick = () => edit(records[b.dataset.record])));
  }
  function edit(record) {
    const draft = record ? structuredClone(record) : { id: uuid(), entries: [] };
    body.innerHTML = `<div class="nl-fields">
    <label class="wide">Información o secreto<input data-record-title required value="${esc(draft.title)}"></label>
    <label class="wide">Descripción<textarea data-description rows="2">${esc(draft.description)}</textarea></label>
   </div><h3>Historial</h3>
   <div data-entries></div>
   <button data-add-entry ${scenes.length ? '' : 'disabled'}>+ Añadir registro</button>
   ${!scenes.length ? '<p>Crea una escena para añadir registros.</p>' : ''}
   <div class="nl-actions"><button data-save-record>${scene ? 'Aplicar a la ficha' : 'Guardar'}</button><button data-cancel>Cancelar</button>
   ${record ? '<button data-remove>Eliminar</button>' : ''}</div>`;
    const entries = body.querySelector('[data-entries]');
    function add(e = {}) {
      const row = document.createElement('div');
      row.className = 'nl-fields nl-record-row';
      row.dataset.id = e.id || uuid();
      row.innerHTML = `<label class="wide">Escena<select required data-scene-ref>${choices(scenes, e.sceneId || scene?.id, 'Elegir escena')}</select></label>
     <label>Acción<select data-action-ref>${options(
       Object.entries(actions).map(([id, name]) => ({ id, name })),
       e.action
     )}</select></label>
     <label>Personaje<select required data-person-ref>${choices(characters, e.personId, 'Elegir personaje')}</select></label>
     <button class="wide">Quitar registro</button>`;
      row.querySelector('button').onclick = () => row.remove();
      entries.append(row);
      return row;
    }
    draft.entries.forEach(add);
    if (scene && !draft.entries.some((e) => e.sceneId === scene.id)) add();
    body.querySelector('[data-add-entry]').onclick = () => add().querySelector('select').focus();
    body.querySelector('[data-cancel]').onclick = list;
    body.querySelector('[data-remove]')?.addEventListener('click', () => {
      if (window.confirm('¿Eliminar «' + record.title + '» y su historial?'))
        commit(records.filter((r) => r !== record));
    });
    body.querySelector('[data-save-record]').onclick = () => {
      const input = body.querySelector('[data-record-title]');
      input.value = input.value.trim();
      for (const el of body.querySelectorAll('input,select')) if (!el.reportValidity()) return;
      draft.title = input.value;
      draft.description = body.querySelector('[data-description]').value.trim();
      draft.entries = [...entries.children].map((row) => ({
        id: row.dataset.id,
        sceneId: row.querySelector('[data-scene-ref]').value,
        action: row.querySelector('[data-action-ref]').value,
        personId: row.querySelector('[data-person-ref]').value,
      }));
      commit(record ? records.map((r) => (r === record ? draft : r)) : [...records, draft]);
    };
    body.querySelector('[data-record-title]').focus();
  }
  if (records.length) list();
  else edit();
}
