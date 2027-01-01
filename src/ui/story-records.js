import { objectHistory, sceneIndex } from '../narrative/story-records.js';
import { uuid, readFileAsDataUrl } from '../core/utils.js';
import {
  knowledgeActions,
  objectActions,
  objectStates,
  safePicture,
} from '../domain/story-records.js';
import { sceneRows } from '../narrative/continuity.js';
import { panel } from './manuscript-tools.js';
import { esc, options, people } from './planning.js';

function choices(items, id, empty) {
  const missing = id && !items.some((i) => i.id === id);
  return options(missing ? [...items, { id, name: 'Referencia no disponible' }] : items, id, empty);
}

export function manageRecords(book, key, onSave, scene, listHost) {
  const records = book[key] || [];
  const isObject = key === 'storyObjects';
  const actions = isObject ? objectActions : knowledgeActions;
  const title = isObject ? 'Objetos' : 'Qué sabe cada personaje';
  const guide = isObject ? `<div class="text-sm space-y-2 mb-3">
    <p>Sigue cada objeto de una escena a otra. Indica quién lo tiene, dónde está y en qué estado se encuentra. Añade un registro cada vez que alguien lo use, lo entregue o cambie su estado.</p>
    <p>Por ejemplo, si registras que Ana pierde la llave y luego la usa sin haberla recuperado, Continuidad te avisará.</p>
  </div>` : `<div class="text-sm space-y-2 mb-3">
    <p>¿Un personaje usa una pista antes de descubrirla? Añade dos registros para el mismo personaje y dato. Elige <strong>Descubre</strong> en una escena y <strong>Usa la información</strong> en la otra.</p>
    <p>Por ejemplo, si Ana abre la caja con el código el lunes y lo descubre el martes, Continuidad te avisará. Solo se comparan los registros que añades.</p>
  </div>`;
  const singular = isObject ? 'objeto' : 'dato';
  let dialog = listHost ? null : panel(title, '');
  const characters = people(book);
  const rows = sceneRows(book);
  const index = sceneIndex(rows);
  const scenes = rows.map((r) => ({
    id: r.scene.id,
    name:
      r.chapter.title +
      ' › ' +
      r.scene.title +
      (r.scene.storyDate ? ' · ' + r.scene.storyDate : ''),
  }));
  function summary(record) {
    if (!isObject)
      return [
        ...new Set(
          record.entries
            .map((e) => characters.find((c) => c.id === e.personId)?.name)
            .filter(Boolean)
        ),
      ].join(', ');
    const { state, ownerId, placeId } = objectHistory(record, index);
    return [
      objectStates[state],
      characters.find((c) => c.id === ownerId)?.name,
      book.places.find((p) => p.id === placeId)?.name,
    ]
      .filter(Boolean)
      .join(' · ');
  }
  function commit(items) {
    dialog.close();
    onSave(key, items);
  }
  function list() {
    const body = listHost || dialog.querySelector('section');
    body.innerHTML = `${guide}
  ${scene ? `<p>Escena actual · ${esc(scene.title)}</p>` : ''}
  <button data-create-record>+ Nuevo ${singular}</button>
  <div class="nl-record-list">${records
    .map(
      (r, i) => `<button data-record="${i}">${isObject && safePicture(r.imageDataUrl) ? `<img alt="" class="w-16 rounded" src="${esc(r.imageDataUrl)}">` : ''}<strong>${esc(r.title)}</strong>
    <span>${esc(summary(r))}</span>
    <small>${r.entries.length} registros ${scene && r.entries.some((e) => e.sceneId === scene.id) ? '· En esta escena' : ''}</small></button>`
    )
    .join('')}</div>`;
    body.querySelector('[data-create-record]').onclick = () => edit();
    body
      .querySelectorAll('[data-record]')
      .forEach((b) => (b.onclick = () => edit(records[b.dataset.record])));
  }
  function edit(record) {
    if (listHost) dialog = panel(title, '');
    const body = dialog.querySelector('section');
    const draft = record ? structuredClone(record) : { id: uuid(), entries: [] };
    dialog.scrollTop = 0;
    body.innerHTML = `${guide}<div class="nl-fields">
    <label class="wide">${isObject ? 'Nombre del objeto' : 'Información o secreto'}<input name="nl-record-title" data-record-title required value="${esc(draft.title)}"></label>
    <label class="wide">Descripción<textarea name="nl-description" data-description rows="2">${esc(draft.description)}</textarea></label>
   ${
     isObject
       ? `<label>Estado inicial<select name="nl-initial" data-initial>${options(
           Object.entries(objectStates).map(([id, name]) => ({ id, name })),
           draft.state
         )}</select></label>
   <label>Portador inicial<select name="nl-owner" data-owner>${choices(characters, draft.ownerId, 'Sin definir')}</select></label>
   <label>Lugar inicial<select name="nl-place" data-place>${choices(book.places, draft.placeId, 'Sin definir')}</select></label>
   <label>Imagen<input name="nl-picture" data-picture type="file" accept="image/png,image/jpeg,image/gif,image/webp"></label>
   <div class="wide"><img data-preview class="w-24 rounded" alt="" hidden><button data-clear-picture hidden>Quitar imagen</button><p role="alert"></p></div>`
       : ''
   }
   </div><h3>Historial</h3>
   <p class="text-sm text-nl-muted">Se usan las fechas comparables. Sin fecha u hora suficiente, el orden del manuscrito es orientativo.</p>
   ${scene?`<p>Al añadir un registro se selecciona «${esc(scene.title)}».</p>`:''}
   <div data-entries></div>
   <button data-add-entry ${scenes.length ? '' : 'disabled'}>+ Añadir registro</button>
   ${!scenes.length ? '<p>Crea una escena para añadir registros.</p>' : ''}
   <div class="nl-actions"><button data-save-record>${scene ? 'Aplicar a la ficha' : 'Guardar'}</button><button data-cancel>Cancelar</button>
   ${record ? '<button data-remove>Eliminar</button>' : ''}</div>`;
    if (isObject) {
      const file = body.querySelector('[data-picture]');
      const clear = body.querySelector('[data-clear-picture]');
      const preview = body.querySelector('[data-preview]');
      const save = body.querySelector('[data-save-record]');
      function display(url) {
        draft.imageDataUrl = safePicture(url);
        clear.hidden = preview.hidden = !draft.imageDataUrl;
        if (draft.imageDataUrl) preview.src = draft.imageDataUrl;
        else preview.removeAttribute('src');
      }
      display(draft.imageDataUrl);
      clear.onclick = () => {
        file.value = '';
        display('');
      };
      file.onchange = async () => {
        if (!file.files[0]) return;
        const error = body.querySelector('[role=alert]');
        error.textContent = '';
        save.disabled = clear.disabled = file.disabled = true;
        try {
          const url = await readFileAsDataUrl(file.files[0]);
          if (!safePicture(url)) throw new Error();
          display(url);
        } catch {
          file.value = '';
          error.textContent = 'Selecciona una imagen PNG, JPEG, GIF o WebP.';
        } finally {
          save.disabled = clear.disabled = file.disabled = false;
        }
      };
    }
    const entries = body.querySelector('[data-entries]');
    function add(e = {}) {
      const row = document.createElement('div');
      row.className = 'nl-fields nl-record-row';
      row.dataset.id = e.id || uuid();
      row.innerHTML = `<label class="wide">Escena<select name="nl-scene-ref" required data-scene-ref>${choices(scenes, e.sceneId || scene?.id, 'Elegir escena')}</select></label>
     <label>Acción<select name="nl-action-ref" data-action-ref>${options(
       Object.entries(actions).map(([id, name]) => ({ id, name })),
       e.action
     )}</select></label>
     <label>Personaje<select name="nl-person-ref" required data-person-ref>${choices(characters, e.personId, 'Elegir personaje')}</select></label>
     ${isObject ? `<label class="wide">Lugar<select name="nl-place-ref" data-place-ref>${choices(book.places, e.placeId, 'Lugar de la escena')}</select></label>` : ''}
     <button class="wide">Quitar registro</button>`;
      if (isObject) {
        const action = row.querySelector('[data-action-ref]');
        const actor = row.querySelector('[data-person-ref]');
        action.onchange = () => {
          actor.required = action.value === 'transfer';
        };
        action.onchange();
      }
      row.querySelector('button').onclick = () => row.remove();
      entries.append(row);
      return row;
    }
    if (isObject) {
      const { history } = objectHistory(draft, index);
      history.forEach((h) => add(h.entry));
      draft.entries.filter((e) => !index.has(e.sceneId)).forEach(add);
    } else draft.entries.forEach(add);
    if (scene && !record) add();
    body.querySelector('[data-add-entry]').onclick = () => add().querySelector('select').focus();
    body.querySelector('[data-cancel]').onclick = listHost ? () => dialog.close() : list;
    body.querySelector('[data-remove]')?.addEventListener('click', () => {
      if (window.confirm('¿Eliminar «' + record.title + '» y su historial?'))
        commit(records.filter((r) => r !== record));
    });
    body.querySelector('[data-save-record]').onclick = () => {
      const input = body.querySelector('[data-record-title]');
      input.value = input.value.trim();
      for (const el of body.querySelectorAll('input,select')) if (!el.reportValidity()) return;
      if (isObject) {
        draft.state = body.querySelector('[data-initial]').value;
        draft.ownerId = body.querySelector('[data-owner]').value;
        draft.placeId = body.querySelector('[data-place]').value;
      }
      draft.title = input.value;
      draft.description = body.querySelector('[data-description]').value.trim();
      draft.entries = [...entries.children].map((row) => ({
        id: row.dataset.id,
        ...(isObject ? { placeId: row.querySelector('[data-place-ref]').value } : {}),
        sceneId: row.querySelector('[data-scene-ref]').value,
        action: row.querySelector('[data-action-ref]').value,
        personId: row.querySelector('[data-person-ref]').value,
      }));
      commit(record ? records.map((r) => (r === record ? draft : r)) : [...records, draft]);
    };
    body.querySelector('[data-record-title]').focus();
  }
  if (listHost || records.length) list();
  else edit();
}
