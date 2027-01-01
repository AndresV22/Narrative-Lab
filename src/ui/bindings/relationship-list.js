import { escapeHtml, normalizeSearch } from '../../core/utils.js';
import { formatCharacterDisplayName } from '../../domain/character-display.js';
import { characterLinkCanonicalPhrase, removeRelationship } from '../../narrative/relations.js';
import { showConfirmModal } from '../ui-modals.js';
import { rerenderRightPanelChrome } from './shared.js';

const pageSize = 20;

export function relTypeLabel(t) {
  if (t === 'character_chapter') return 'Personaje → Capítulo';
  if (t === 'character_scene') return 'Personaje → Escena';
  if (t === 'event_event') return 'Evento ↔ Evento';
  if (t === 'character_character') return 'Personaje ↔ Personaje';
  if (t === 'character_event') return 'Personaje → Evento';
  if (t === 'plot_character') return 'Trama → Personaje';
  if (t === 'plot_event') return 'Trama → Evento';
  if (t === 'plot_chapter') return 'Trama → Capítulo';
  if (t === 'place_character') return 'Lugar → Personaje';
  if (t === 'place_plot') return 'Lugar → Trama';
  if (t === 'place_event') return 'Lugar → Evento';
  return String(t);
}

export function indexLabels(book) {
  const labels = new Map();
  const add = (kind, item, title) => labels.set(kind + ':' + item.id, title || 'Sin título');
  for (const person of book.characters || [])
    add('character', person, formatCharacterDisplayName(person));
  for (const chapter of book.chapters) {
    add('chapter', chapter, chapter.title);
    for (const scene of chapter.scenes) add('scene', scene, chapter.title + ' · ' + scene.title);
  }
  for (const plot of book.plots) add('plot', plot, plot.title);
  for (const place of book.places) add('place', place, place.name);
  for (const event of book.events) add('event', event, event.title);
  return ({ kind, id }) => labels.get(kind + ':' + id) || 'Origen no disponible';
}

export function bindRelationshipList(root, book, app) {
  const query = root.querySelector('[data-rel-query]');
  const type = root.querySelector('[data-rel-kind]');
  const filter = root.querySelector('[data-rel-filter]');
  const prev = root.querySelector('[data-rel-prev]');
  const next = root.querySelector('[data-rel-next]');
  const list = root.querySelector('ul');
  const label = indexLabels(book);
  const title = (r) => characterLinkCanonicalPhrase(r, label(r.from), label(r.to));
  const types = new Set(book.relationships.map((r) => r.type));
  for (const key of types) type.add(new Option(relTypeLabel(key), key));
  let page = 0;

  function row(r) {
    const li = document.createElement('li');
    const id = escapeHtml(r.id);
    li.innerHTML = `<details>
      <summary><strong></strong> <span>${escapeHtml(relTypeLabel(r.type))}</span> <small></small></summary>
      <label>Descripción<textarea name="rel-desc" data-rel-desc="${id}" rows="2"></textarea></label>
      <div class="nl-links-nav">
        <label><input type="checkbox" name="rel-visible" data-rel-visible="${id}"> Visible en el grafo</label>
        <button type="button" data-rel-del="${id}">Eliminar</button>
      </div>
    </details>`;
    const name = li.querySelector('strong');
    const status = li.querySelector('small');
    const desc = li.querySelector('textarea');
    const visible = li.querySelector('input');
    name.textContent = title(r);
    desc.value = r.description || '';
    visible.checked = !r.disabled;
    status.textContent = r.disabled ? 'Oculta' : '';
    desc.oninput = () => {
      r.description = desc.value;
      name.textContent = title(r);
      app.persist();
    };
    visible.onchange = () => {
      r.disabled = !visible.checked;
      app.persist();
      if (filter.value) render();
      else status.textContent = r.disabled ? 'Oculta' : '';
    };
    li.querySelector('button').onclick = async () => {
      const ok = await showConfirmModal(app, {
        title: 'Eliminar relación',
        message: '¿Eliminar el vínculo «' + title(r) + '»?',
        confirmLabel: 'Eliminar',
        danger: true,
      });
      if (!ok) return;
      removeRelationship(book, r.id);
      app.persist();
      render();
      rerenderRightPanelChrome(app);
    };
    return li;
  }

  function render() {
    const words = normalizeSearch(query.value).trim().split(/\s+/).filter(Boolean);
    const matches = book.relationships
      .filter((r) => {
        if (type.value && r.type !== type.value) return false;
        if (filter.value && (filter.value === 'hidden') !== !!r.disabled) return false;
        if (!words.length) return true;
        const text = normalizeSearch(
          [label(r.from), label(r.to), title(r), r.description, relTypeLabel(r.type)].join(' ')
        );
        return words.every((w) => text.includes(w));
      })
      .reverse();
    const total = matches.length;
    page = Math.max(0, Math.min(page, Math.ceil(total / pageSize) - 1));
    const start = page * pageSize;
    prev.disabled = page === 0;
    next.disabled = start + pageSize >= total;
    prev.hidden = next.hidden = total <= pageSize;
    root.querySelector('[data-rel-count]').textContent =
      total === 1
        ? '1 relación'
        : total
          ? `${start + 1}–${Math.min(total, start + pageSize)} de ${total} relaciones`
          : book.relationships.length
            ? 'Sin coincidencias. Prueba con otros filtros.'
            : 'No hay relaciones.';
    list.replaceChildren(...matches.slice(start, start + pageSize).map(row));
  }

  const restart = () => {
    page = 0;
    render();
  };
  query.oninput = restart;
  type.onchange = filter.onchange = restart;
  root.querySelector('[data-rel-clear]').onclick = () => {
    query.value = type.value = filter.value = '';
    restart();
    query.focus();
  };
  prev.onclick = () => {
    page--;
    render();
  };
  next.onclick = () => {
    page++;
    render();
  };
  render();
}
