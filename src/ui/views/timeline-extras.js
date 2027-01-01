/**
 * Línea de tiempo y extras — Narrative Lab
 */

import { isoDateToDisplay, displayDateToIso } from '../../core/date-format.js';
import { escapeHtml, sortByOrder } from '../../core/utils.js';
import { editorCardWithHost } from '../../editor/editor.js';
import { listRelationships } from '../../narrative/relations.js';
import { formatCharacterDisplayName } from '../../domain/character-display.js';

/**
 * @param {import('../../core/types.js').Book} book
 * @param {import('../../app.js').App} app
 */
export function renderTimelineMerged(book, app) {
  const evs = sortByOrder((book.events || []).slice(), 'sortKey');
  // Ordenar solo los huecos con hora de la misma fecha, sin mover los demás.
  const timed = new Map();
  evs.forEach((ev, i) => {
    const date = displayDateToIso(ev.dateLabel) || (isoDateToDisplay(ev.dateLabel) && ev.dateLabel);
    if (!ev.startTime || !date) return;
    const key = date;
    if (!timed.has(key)) timed.set(key, []);
    timed.get(key).push(i);
  });
  for (const slots of timed.values()) {
    const ordered = slots.map(i => evs[i]).sort((a,b) => a.startTime.localeCompare(b.startTime));
    slots.forEach((slot,i) => { evs[slot] = ordered[i]; });
  }
  const selId = app.state.timelineEventId;
  const selected = selId ? evs.find((e) => e.id === selId) : null;

  const timelineBlocks = evs.length
    ? evs
        .map((ev) => {
          const active = ev.id === selId;
          return `
            <div
              draggable="true"
              data-timeline-ev="${ev.id}"
              class="relative mb-8 rounded-lg border transition-colors cursor-pointer select-none ${
                active ? 'border-indigo-500 bg-nl-raised/40 ring-1 ring-indigo-500/30' : 'border-transparent hover:border-nl-border hover:bg-nl-raised/20'
              }"
            >
              <div class="absolute -left-5 top-1 w-3 h-3 rounded-full bg-indigo-500 ring-4 ring-nl-bg"></div>
              <div class="text-xs text-indigo-300 mb-1">${escapeHtml([isoDateToDisplay(ev.dateLabel) || ev.dateLabel, ev.startTime].filter(Boolean).join(' ') || '—')}${ev.endDate || ev.endTime ? ' → ' + escapeHtml([isoDateToDisplay(ev.endDate || ''), ev.endTime].filter(Boolean).join(' ')) : ''}
                ${ev.narrativeDate ? ' · ' + escapeHtml(ev.narrativeDate) : ''}</div>
              <div class="font-medium text-white">${escapeHtml(ev.title || 'Evento')}</div>
              <div class="text-sm text-nl-muted mt-1">${escapeHtml((ev.content || '').slice(0, 280))}</div>
            </div>
          `;
        })
        .join('')
    : '<p class="text-nl-muted text-sm">Sin eventos. Pulsa «+ Evento».</p>';

  const charEvRels = selected
    ? listRelationships(book).filter(
        (r) =>
          r.type === 'character_event' &&
          r.from.kind === 'character' &&
          r.to.kind === 'event' &&
          r.to.id === selected.id
      )
    : [];
  const linkedIds = new Set(charEvRels.map(r => r.from.id));
  const available = (book.characters || []).filter(c => !linkedIds.has(c.id));
  const linkedChars =
    selected && charEvRels.length
      ? `<ul class="space-y-1 mb-2">
          ${charEvRels
            .map((r) => {
              const c = book.characters?.find((x) => x.id === r.from.id);
              const name = c ? formatCharacterDisplayName(c) : r.from.id;
              return `<li class="flex items-center justify-between gap-2 text-xs text-slate-300">
                <span>${escapeHtml(name)}</span>
                <button type="button" data-ev-unlink-char="${r.id}" class="text-red-400 hover:text-red-300 shrink-0">Quitar</button>
              </li>`;
            })
            .join('')}
        </ul>`
      : '<p class="text-xs text-nl-muted mb-2">Ningún personaje vinculado.</p>';

  const editor =
    selected
      ? `
    <div class="mt-8 p-4 rounded-xl border border-nl-border bg-nl-surface space-y-3">
      <h3 class="text-sm font-medium text-slate-200">Editar evento</h3>
      <p class="text-xs text-nl-muted">Los cambios se guardan al escribir. Pulsa Guardar evento para volver a la tarjeta.</p>
      <div class="flex flex-wrap gap-2 items-center">
        <input aria-label="Título del evento" name="eventTitle" data-ev-title="${selected.id}" class="flex-1 min-w-[140px] bg-nl-raised border border-nl-border rounded px-2 py-1.5 text-sm text-white font-medium" value="${escapeHtml(selected.title)}" placeholder="Título" />
        <label class="flex items-center gap-1 text-xs text-nl-muted shrink-0"><span class="whitespace-nowrap">Fecha</span>
          <input type="date" lang="es" name="eventDate" data-ev-date="${selected.id}" class="bg-nl-raised border border-nl-border rounded px-2 py-1.5 text-xs w-[140px]" title="DD/MM/AAAA (selector)" />
        </label>
        <label class="flex items-center gap-1 text-xs text-nl-muted"><span>Orden</span>
          <input name="eventOrder" data-ev-sort="${selected.id}" type="number" class="w-16 bg-nl-raised border border-nl-border rounded px-1 py-1" value="${selected.sortKey}" />
        </label>
      </div>
      <div class="flex flex-wrap gap-3 text-sm">
        <label>Hora de inicio <input type="time" name="startTime" data-hour value="${escapeHtml(selected.startTime || '')}"></label>
        <label>Fecha de fin <input type="date" name="endDate" data-until value="${escapeHtml(selected.endDate || '')}"></label>
        <label>Hora de fin <input type="time" name="endTime" data-stop value="${escapeHtml(selected.endTime || '')}"></label>
      </div>
      <p data-invalid-period hidden role="alert">El final es anterior al inicio. Se conserva el último intervalo válido. Corrige la fecha o la hora para guardar el cambio.</p>
      <label class="text-sm">Fecha narrativa libre
        <input name="narrativeDate" data-story-label class="bg-nl-raised border border-nl-border rounded p-2" placeholder="Día 1 o fecha ficticia">
      </label>
      <button type="button" data-clear-story-label class="underline text-xs">Quitar fecha narrativa</button>
      <p class="text-xs text-nl-muted">Puedes combinar ambas fechas, por ejemplo, 10/05/2200 y «Primera marea». Borrar una conserva la otra.</p>
      <textarea aria-label="Descripción del evento" name="eventContent" data-ev-body="${selected.id}" rows="5" class="w-full text-sm bg-nl-bg border border-nl-border rounded px-2 py-2 text-slate-200">${escapeHtml(selected.content)}</textarea>
      <div class="pt-2 border-t border-nl-border space-y-2">
        <h4 class="text-xs font-medium text-slate-400 uppercase tracking-wide">Personajes vinculados</h4>
        ${linkedChars}
        <div class="flex flex-wrap gap-2 items-end">
          <div class="flex-1">
            <input type="search" name="characterSearch" data-filter-person aria-label="Buscar personajes" placeholder="Buscar personajes" class="w-full p-2 bg-nl-raised">
            <div class="grid max-h-40 overflow-auto">${available.map(c => `<label class="p-1"><input type="checkbox" name="eventCharacters" data-person value="${escapeHtml(c.id)}"> ${escapeHtml(formatCharacterDisplayName(c))}</label>`).join('') || 'Sin personajes pendientes.'}</div>
            <p data-person-count aria-live="polite"></p>
          </div>
          <button type="button" data-ev-link-char="${selected.id}" class="px-3 py-1.5 rounded-lg bg-indigo-600/90 text-white text-xs hover:bg-indigo-500">Vincular seleccionados</button>
        </div>
      </div>
      <div class="flex flex-wrap gap-2">
        <button type="button" data-save-ev="${selected.id}" class="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm">Guardar evento</button>
        <button type="button" data-del-ev="${selected.id}" class="px-4 py-2 rounded-lg border border-red-500/30 text-red-300 text-sm hover:bg-red-500/10">Eliminar</button>
      </div>
    </div>
  `
      : `<p class="text-sm text-nl-muted mt-6">Selecciona un punto en la línea para editar.</p>`;

  return `
    <div class="nl-view space-y-6">
      <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 class="text-lg font-semibold text-white">Línea de tiempo</h2>
          <p class="text-xs text-nl-muted mt-2 max-w-xl">Arrastra para reordenar. Pulsa un evento para seleccionarlo y editarlo junto a su tarjeta.</p>
        </div>
        <button type="button" data-chronology class="rounded-lg border border-nl-border p-2 text-sm">Cronología visual</button>
        <button type="button" data-add-ev class="shrink-0 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-sm text-white">+ Evento</button>
      </div>
      <div class="relative pl-8">
        <div class="absolute left-3 top-0 bottom-0 w-px nl-timeline-line"></div>
        <div data-timeline-list>${timelineBlocks}</div>
      </div>
      <div data-event-form>${editor}</div>
    </div>
  `;
}

export function renderExtrasList(book) {
  const list = book.extraBlocks || [];
  return `
    <div class="nl-view">
      <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-6">
        <h2 class="text-lg font-semibold text-white">Extras</h2>
        <button type="button" data-add-extra class="shrink-0 px-4 py-2 rounded-lg bg-indigo-600 text-sm text-white hover:bg-indigo-500">+ Nuevo extra</button>
      </div>
      <ul class="space-y-2">
        ${list.map((eb) => `
          <li class="flex items-center gap-2 p-3 rounded-lg border border-nl-border bg-nl-surface">
            <button type="button" data-open-extra="${eb.id}" class="flex-1 text-left text-white hover:text-indigo-300 text-sm">${escapeHtml(eb.title)}</button>
            <button type="button" data-del-extra="${eb.id}" class="text-xs text-red-400 hover:text-red-300 px-2 shrink-0">Eliminar</button>
          </li>
        `).join('') || '<li class="text-nl-muted text-sm">Pulsa «+ Nuevo extra» para guardar material complementario, como un glosario.</li>'}
      </ul>
    </div>
  `;
}

/**
 * @param {import('../../core/types.js').Book} book
 * @param {import('../../core/types.js').ExtraBlock} eb
 */
export function renderExtraEditor(book, eb) {
  return `
    <div class="nl-view-editor nl-view-grow gap-2">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <button type="button" data-back-extras class="text-sm text-indigo-400 hover:text-indigo-300">← Lista de extras</button>
        <div class="flex flex-wrap gap-3">
          <button type="button" data-save-extra class="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm">Guardar extra</button>
          <button type="button" data-del-extra-editor class="px-4 py-2 rounded-lg border border-red-500/30 text-red-300 text-sm hover:bg-red-500/10">Eliminar extra</button>
        </div>
      </div>
      <input name="nl-extra-title" aria-label="Título del extra" data-extra-title class="text-xl font-semibold bg-transparent border-b border-nl-border w-full text-white py-2 focus:outline-none focus:border-indigo-500" value="${escapeHtml(eb.title)}" />
      ${editorCardWithHost('data-ed-extra class="nl-editor min-h-[240px]"')}
    </div>
  `;
}
