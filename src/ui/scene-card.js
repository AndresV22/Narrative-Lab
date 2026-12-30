import { linkCharacterToScene } from '../narrative/relations.js';
import { panel } from './manuscript-tools.js';
import { esc, options, people, statusField } from './planning.js';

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
 <div class="wide"><button data-records="knowledgeFacts">Qué sabe cada personaje</button> <button data-records="storyObjects">Objetos</button> <small data-draft-status></small></div>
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
