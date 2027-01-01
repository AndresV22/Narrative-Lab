import { escapeHtml as esc } from '../../core/utils.js';
import { planOf, progress } from '../../domain/writing-plan.js';
import { computeProgressWordStats } from '../../narrative/export.js';
import { countWarningIssues } from '../../narrative/analysis.js';
import { lastWritingPosition } from '../../infrastructure/prefs.js';
import { panel } from '../manuscript-tools.js';
import { readPreference, savePreference } from '../appearance.js';

const key = 'nl_shelf';
const n = (x) => x.toLocaleString('es-CL');
const title = (b) => esc(b.name || 'Sin título');

export function cover(b, i = 0) {
  const longest = Math.max(1, ...(b.name || '').split(/\s+/).map((w) => w.length));
  return `<span class="nl-cover" data-tint="${i % 4}">${
    b.coverImageDataUrl
      ? `<img loading="lazy" src="${esc(b.coverImageDataUrl)}" alt="">`
      : `<span class="nl-cover-type"><small>${esc(b.author || 'Manuscrito')}</small><strong style="font-size:min(13cqw,${Math.max(7, 130 / longest)}cqw)">${title(b)}</strong><span aria-hidden="true">✦</span></span>`
  }</span>`;
}

function meter(total, goal) {
  if (!goal) return n(total) + ' palabras';
  const percent = Math.min(100, Math.round((100 * total) / goal));
  return `<span>${n(total)} de ${n(goal)} palabras</span><span class="nl-meter"><progress value="${percent}" max="100" aria-label="Avance"></progress> ${percent} %</span>`;
}

export function shelf(books, last) {
  const cards = books
    .map(
      (b, i) => `<article data-volume="${esc(b.id)}">
 <button type="button" data-lib-open="${esc(b.id)}" class="nl-book" title="${title(b)}">${cover(b, i)}<strong>${title(b)}</strong>
 <span class="text-sm text-nl-muted">${esc(b.status || 'Borrador')} · ${b.chapters.length} ${b.chapters.length === 1 ? 'capítulo' : 'capítulos'}</span></button>
 <button class="nl-chip" data-manage aria-label="Organizar ${title(b)}">•••</button></article>`
    )
    .join('');
  const stats = last && computeProgressWordStats(last.book);
  return `${
    last
      ? `<button data-resume class="nl-tile nl-resume">${cover(last.book, books.indexOf(last.book))}
 <span><small>Continuar escribiendo</small><strong>${title(last.book)}</strong>${[last.chapter.title, last.scene?.title].filter(Boolean).map(esc).join(' · ')}
 <span class="block mt-2">${meter(stats.total, stats.goal)}</span></span><span class="nl-gold">Continuar →</span></button>`
      : ''
  }
 ${
   cards
     ? `<div class="nl-shelf-bar"><h2>Mis libros</h2>
 <select name="shelf-filter" class="nl-chip" aria-label="Filtrar libros"></select>
 <select name="shelf-order" class="nl-chip" aria-label="Ordenar libros"><option value="recent">Actividad reciente</option><option value="title">Título</option><option value="date">Creación</option><option value="progress">Progreso</option></select>
 <button class="nl-chip" data-list aria-label="Vista de lista"><i class="fa-solid fa-list"></i></button></div><div class="nl-shelf">${cards}</div><p class="nl-tile" data-no-books hidden>Sin libros en este filtro. Usa ••• en un libro para organizarlo.</p>`
     : '<p class="nl-tile">Crea tu primer libro con «Nuevo libro» o importa un respaldo desde la barra lateral.</p>'
 }`;
}

export function bindShelf(main, books, app) {
  const grid = main.querySelector('.nl-shelf');
  if (!grid) return;
  const prefs = readPreference(key, {});
  const filter = main.querySelector('[name=shelf-filter]'),
    order = main.querySelector('[name=shelf-order]'),
    list = main.querySelector('[data-list]');
  const map = new Map(books.map((b) => [b.id, b]));
  const entries = [...grid.children].map((card) => {
    const book = map.get(card.dataset.volume);
    const item = prefs['id:' + book.id] || {};
    card.querySelector('[data-manage]').onclick = () => {
      const dialog = panel(
        'Organizar libro',
        `<h3>${title(book)}</h3><form><label><input name="favorite" type="checkbox" ${item.favorite ? 'checked' : ''}> Favorito</label>
 <label>Colección <input name="collection" list="shelf-names" maxlength="60" placeholder="Ej. Misterio" value="${esc(item.collection || '')}"></label>
 <datalist id="shelf-names">${collections()
   .map((v) => `<option value="${esc(v)}"></option>`)
   .join('')}</datalist>
 <button>Guardar</button></form><p>Deja el nombre en blanco para retirar el libro de la colección. Solo en este navegador.</p>`
      );
      const form = dialog.querySelector('section form');
      form.onsubmit = (e) => {
        e.preventDefault();
        item.favorite = form.elements.favorite.checked;
        item.collection = form.elements.collection.value.trim();
        prefs['id:' + book.id] = item;
        dialog.close();
        app.refreshSidebar();
        update();
      };
    };
    return { book, item, card };
  });
  const collections = () =>
    [...new Set(entries.map((e) => e.item.collection).filter(Boolean))].sort();
  main.querySelector('.nl-library').addEventListener('filter-books', ({ detail }) => {
    filter.value = detail;
    if (detail === '') order.value = 'recent';
    update();
    grid.scrollIntoView({ block: 'nearest' });
  });
  order.value = prefs.order || 'recent';
  function update(persist = true) {
    const selected = filter.value;
    filter.replaceChildren(
      new Option('Todos', ''),
      new Option('Favoritos', 'fav'),
      ...collections().map((c) => new Option(c, 'c:' + c)),
      ...[...new Set(books.map((b) => b.status))].map((s) => new Option(s, 's:' + s))
    );
    filter.value = selected;
    if (filter.selectedIndex < 0) filter.selectedIndex = 0;
    grid.classList.toggle('as-list', !!prefs.list);
    list.setAttribute('aria-pressed', !!prefs.list);
    prefs.order = order.value;
    for (const entry of entries) {
      const { book: b, item, card } = entry;
      card.hidden =
        !!filter.value &&
        !(
          (filter.value === 'fav' && item.favorite) ||
          filter.value === 'c:' + item.collection ||
          filter.value === 's:' + b.status
        );
      card.querySelector('[data-manage]').textContent = item.favorite ? '★ •••' : '•••';
      if (order.value === 'progress' && entry.percent == null) {
        const { total, goal } = computeProgressWordStats(b);
        entry.percent = goal ? total / goal : 0;
      }
    }
    entries.sort((a, b) =>
      order.value === 'title'
        ? a.book.name.localeCompare(b.book.name, 'es')
        : order.value === 'date'
          ? b.book.createdAt.localeCompare(a.book.createdAt)
          : order.value === 'progress'
            ? b.percent - a.percent
            : readTime(b) - readTime(a)
    );
    grid.append(...entries.map((e) => e.card));
    main.querySelector('[data-no-books]').hidden = entries.some((e) => !e.card.hidden);
    if (persist) savePreference(key, prefs);
  }
  const times = readPreference('nl_activity', {});
  const readTime = ({ book }) => times[book.id] || Date.parse(book.createdAt) || 0;
  filter.onchange = order.onchange = () => update();
  list.onclick = () => {
    prefs.list = !prefs.list;
    update();
  };
  update(false);
}

export function bookHome(main, book, app) {
  const saved = lastWritingPosition({ books: [book] }, book.id);
  const last = saved || { chapter: book.chapters[0] };
  const { goal, total } = computeProgressWordStats(book),
    plan = planOf(book),
    [today] = progress(plan);
  const link = (v, l) => `<button data-home="${v}">${l} <span>›</span></button>`;
  const count = book.editorComments.filter((c) => !c.resolved).length;
  main.innerHTML = `<div class="nl-view-wide nl-home">
 <div class="flex flex-wrap items-center justify-between gap-3"><h1>${title(book)}</h1><button class="nl-chip" data-home="settings">Editar libro</button></div>
 <section class="nl-tile nl-hero">${book.coverImageDataUrl ? `<img alt="" src="${esc(book.coverImageDataUrl)}">` : ''}
 <small>${esc(book.status)} · Manuscrito</small><h2>${esc(last.chapter?.title || 'Tu primer capítulo')}</h2>
 <p>${esc(last.scene?.title || '')}</p>
 <button class="nl-gold mt-4" data-continue>${last.chapter ? 'Continuar escribiendo' : 'Ir a capítulos'} →</button></section>
 <div class="nl-home-grid"><section class="nl-tile"><h2>Progreso del libro</h2>${meter(total, goal)}</section>
 <section class="nl-tile"><h2>Meta de hoy</h2>${plan.daily ? `<div class="nl-goal"><strong style="--progress:${Math.min(100, Math.round((today.credit / plan.daily) * 100))}%">${Math.min(100, Math.round((today.credit / plan.daily) * 100))}%</strong><span>${n(today.credit)} de ${n(plan.daily)} palabras<br>${today.credit >= plan.daily ? 'Meta alcanzada' : 'Te faltan ' + n(plan.daily - today.credit) + ' palabras'}</span></div>` : link('writingPlan', 'Definir meta diaria')}</section>
 <section class="nl-tile"><h2>Pendientes</h2>${link('reader', 'Comentarios sin resolver · ' + count)}${link('analysis', 'Avisos de análisis · ' + countWarningIssues(book))}${link('continuity', 'Revisar continuidad')}</section>
 <section class="nl-tile"><h2>Accesos rápidos</h2>${link('chapters', 'Capítulos')}${link('characters', 'Personajes')}${link('notes', 'Notas')}${link('reader', 'Modo lectura')}</section></div></div>`;
  main
    .querySelectorAll('[data-home]')
    .forEach(
      (el) =>
        (el.onclick = () =>
          app.els.sidebar.querySelector('[data-nav="' + el.dataset.home + '"]').click())
    );
  main.querySelector('[data-continue]').onclick = () => {
    if (!last.chapter) return app.setView('chapters');
    app.state.chapterId = last.chapter.id;
    app.state.sceneId = last.scene?.id || null;
    app.setView(
      last.scene ? 'scene' : !saved && last.chapter.scenes.length ? 'chapter' : 'chapterText'
    );
  };
}

export function libraryLinks(books) {
  if (!books.length) return '';
  const prefs = readPreference(key, {});
  const names = new Set(books.map((b) => prefs['id:' + b.id]?.collection).filter(Boolean));
  const button = (id, label, icon) =>
    `<button class="nav-item" data-library-filter="${esc(id)}"><i aria-hidden="true" class="fa-solid fa-${icon}"></i>${esc(label)}</button>`;
  return `<div class="nl-library-links">
    ${button('', 'Recientes', 'clock')}
    ${button('fav', 'Favoritos', 'star')}
    <h3>Colecciones</h3>
    ${
      [...names]
        .sort()
        .map((name) => button('c:' + name, name, 'folder'))
        .join('') || '<p>Usa ••• en una portada para crear una colección.</p>'
    }
    <h3>Libros</h3>
  </div>`;
}
