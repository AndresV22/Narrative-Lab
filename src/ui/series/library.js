import { addMember, membership, newSeries, volumes } from '../../domain/series.js';
import { safePicture } from '../../domain/story-records.js';
import { readFileAsDataUrl } from '../../core/utils.js';
import { createEmptyBook } from '../../domain/models.js';
import { btn, hero, dialog, field, select, esc, enter, saveSeries, ic } from './shared.js';

export function editSeries(app, s = null, book = null) {
  const ws = app.workspace;
  const choices = ws.books.filter((b) => !membership(ws, b.id));
  const t = s ? 'Editar serie' : book ? 'Convertir en serie' : 'Iniciar serie';
  dialog(
    t,
    `${field('name', 'Título de la serie', s?.name, true)}
 <div class="grid">${field('author', 'Autor', s?.author ?? book?.author ?? ws.authorProfile?.name)}${field('category', 'Género', s?.category)}</div>
 <label class="field">Estado${select('status', { 'En curso': 'En curso', Terminada: 'Terminada', 'En pausa': 'En pausa' }, s?.status, 'Estado')}</label>
 ${field('description', 'Descripción', s?.description, false, true)}
 <label class="field">Portada panorámica (opcional)<input type="file" name="picture" accept="image/png,image/jpeg,image/webp,image/gif"></label>
 ${s?.coverImageDataUrl ? '<label><input type="checkbox" name="remove"> Recuperar ilustración original</label>' : ''}
 ${s ? '' : book ? `<p>${esc(book.name)} será la primera entrega. Conservará su manuscrito, fichas e historial.</p>` : `<label class="field">Primera entrega${select('first', { '': 'Empezar sin libros', ...Object.fromEntries(choices.map((b) => [b.id, b.name])) }, '', 'Primera entrega')}</label>`}`,
    s ? 'Guardar cambios' : 'Crear serie',
    async (v) => {
      const next = s || newSeries(v.name);
      let coverImageDataUrl = v.remove ? '' : next.coverImageDataUrl;
      if (v.picture.size) {
        coverImageDataUrl = safePicture(await readFileAsDataUrl(v.picture));
        if (!coverImageDataUrl) throw new Error('Elige una imagen PNG, JPG, GIF o WebP.');
      }
      const first = book || choices.find((b) => b.id === v.first);
      if (!s && first) addMember(ws, next, first);
      const { name, author, category, status, description } = v;
      Object.assign(next, { name, author, category, status, description, coverImageDataUrl });
      if (!s) ws.series.push(next);
      saveSeries(app, next, 'home');
    }
  );
}
export function addVolume(app, s, book, idea) {
  const ws = app.workspace;
  const choices = ws.books.filter((b) => !membership(ws, b.id));
  if (!s && !ws.series.length) return editSeries(app, null, book);
  const d = dialog(
    'Añadir entrega',
    `<label class="field">Serie${s ? esc(s.name) : select('destination', Object.fromEntries(ws.series.map((x) => [x.id, x.name])), null, 'Serie')}</label>
 ${book ? `<strong>${esc(book.name)}</strong>` : `<label class="field">Libro${select('source', { '': 'Crear un libro nuevo', ...Object.fromEntries(choices.map((b) => [b.id, b.name])) }, '', 'Libro')}</label>${field('title', 'Título del nuevo libro', idea?.workingTitle, true)}`}
 <label class="field">Tipo de entrega${select('kind', volumes, 'novel', 'Tipo de entrega')}</label>
 <p>Se añadirá al final de los tres órdenes. Las fichas con el mismo nombre quedarán separadas hasta que las revises.</p>
 ${s ? btn('Importar JSON a la biblioteca', 'import', 'file-arrow-up', 'link') : ''}`,
    'Añadir entrega',
    (v) => {
      const target = s || ws.series.find((x) => x.id === v.destination);
      const source = book || choices.find((b) => b.id === v.source);
      const b = source || createEmptyBook({ name: v.title, author: target.author });
      addMember(ws, target, b, v.kind);
      if (!source) ws.books.push(b);
      if (idea) {
        const slot = target.saga.slots.find((v) => v.id === idea.id);
        slot.bookId = b.id;
        delete slot.afterSlotId;
      }
      saveSeries(app, target, idea ? 'plan' : 'books');
    }
  );
  const input = d.querySelector('[name=source]');
  if (input)
    input.onchange = () => {
      const title = d.querySelector('[name=title]');
      title.disabled = !!input.value;
      title.parentElement.hidden = title.disabled;
    };
  const load = d.querySelector('[data-sg=import]');
  if (load)
    load.onclick = () => {
      d.close();
      app.triggerImportWorkspace();
    };
}
export function librarySeries(app) {
  const series = app.workspace.series || [];
  return series.length
    ? `<div class="rn-series"><div class="series-list stack">${series.map((s, i) => hero(s, btn('Abrir serie', 'series:' + i, 'book-open', 'main'), true)).join('')}</div></div>`
    : '';
}
export function librarySidebar(app, collapsed) {
  const series = app.workspace.series || [];
  const start = `<button type="button" data-start-series title="Iniciar serie" aria-label="Iniciar serie">${collapsed ? ic('layer-group') + ic('plus') : '+'}</button>`;
  const rows = series
    .map(
      (s, i) => `<button type="button" class="nav-item" data-series-index="${i}" title="${esc(s.name)}" aria-label="${esc(s.name)}">
        ${ic('layer-group')}<span class="sidebar-nav-label truncate">${esc(s.name)}</span>
      </button>`
    )
    .join('');
  return `<section class="nl-library-links nl-series-links" aria-label="Series">
    ${collapsed ? start : `<h3><span>Series</span>${start}</h3>`}
    ${rows || (collapsed ? '' : '<p>Pulsa + para iniciar una serie.</p>')}
  </section>`;
}
export function bindLibrarySeries(app, root) {
  root.querySelectorAll('[data-start-series]').forEach((b) => (b.onclick = () => editSeries(app)));
  root
    .querySelectorAll('[data-series-index]')
    .forEach((b) => (b.onclick = () => enter(app, app.workspace.series[b.dataset.seriesIndex])));
  root
    .querySelectorAll('[data-sg^="series:"]')
    .forEach(
      (b) => (b.onclick = () => enter(app, app.workspace.series[b.dataset.sg.split(':')[1]]))
    );
  root.querySelectorAll('[data-volume]').forEach((card) => {
    const book = app.workspace.books.find((b) => b.id === card.dataset.volume);
    const s = membership(app.workspace, book.id);
    const button = document.createElement('button');
    button.className = 'nl-series-action';
    button.textContent = s ? s.name : 'Organizar en serie';
    button.onclick = () => {
      if (s) return enter(app, s);
      const d = dialog(
        'Organizar en serie',
        `<h3>${esc(book.name)}</h3>${btn('Convertir en serie', 'convert', 'layer-group') + (app.workspace.series.length ? btn('Agregar a una serie existente', 'add', 'plus') : '')}<p>Tu libro conserva sus capítulos, fichas e historial.</p>`
      );
      d.querySelector('[data-sg=convert]').onclick = () => {
        d.close();
        editSeries(app, null, book);
      };
      const add = d.querySelector('[data-sg=add]');
      if (add)
        add.onclick = () => {
          d.close();
          addVolume(app, null, book);
        };
    };
    card.append(button);
  });
}
