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
 <button class="nl-chip" data-star aria-label="Favorito · ${title(b)}" aria-pressed="false"><i aria-hidden="true" class="fa-regular fa-star"></i></button>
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
 <button class="nl-chip" data-list aria-label="Vista de lista"><i class="fa-solid fa-list"></i></button></div><div class="nl-shelf">${cards}</div><p class="nl-tile" data-no-books hidden>Sin libros en este filtro. Elige Todos para ver tus libros o edita la colección desde la barra lateral.</p>`
     : '<p class="nl-tile">Crea tu primer libro con «Nuevo libro» o importa un respaldo desde la barra lateral.</p>'
 }`;
}

export function bindShelf(main, books, app) {
  const grid = main.querySelector('.nl-shelf');
  const prefs = readPreference(key, {});
  const filter = main.querySelector('[name=shelf-filter]'),
    order = main.querySelector('[name=shelf-order]'),
    list = main.querySelector('[data-list]');
  const map = new Map(books.map((b) => [b.id, b]));
  const library = main.querySelector('.nl-library');
  library.addEventListener('manage-collection', ({ detail }) => {
    organize(prefs, books, detail, null, () => {
      app.refreshSidebar();
      if (grid) update(false);
    });
  });
  if (!grid) return;
  const entries = [...grid.children].map((card) => {
    const book = map.get(card.dataset.volume);
    const id = 'id:' + book.id;
    const star = card.querySelector('[data-star]');
    star.onclick = () => {
      const item = (prefs[id] ??= {});
      item.favorite = !item.favorite;
      update();
      if (card.hidden) filter.focus();
      else star.focus({ preventScroll: true });
    };
    card.querySelector('[data-manage]').onclick = () =>
      organize(prefs, books, '', book, () => {
        app.refreshSidebar();
        update(false);
      });
    return { book, id, card, star };
  });
  library.addEventListener('filter-books', ({ detail }) => {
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
      ...collectionNames(prefs, books).map((c) => new Option(c, 'c:' + c)),
      ...[...new Set(books.map((b) => b.status))].map((s) => new Option(s, 's:' + s))
    );
    filter.value = selected;
    if (filter.selectedIndex < 0) filter.selectedIndex = 0;
    grid.classList.toggle('as-list', !!prefs.list);
    list.setAttribute('aria-pressed', !!prefs.list);
    prefs.order = order.value;
    for (const entry of entries) {
      const { book: b, card } = entry;
      const item = prefs[entry.id] || {};
      card.hidden =
        !!filter.value &&
        !(
          (filter.value === 'fav' && item.favorite) ||
          memberships(item).some((name) => filter.value === 'c:' + name) ||
          filter.value === 's:' + b.status
        );
      entry.star.setAttribute('aria-pressed', !!item.favorite);
      entry.star.firstChild.className = (item.favorite ? 'fa-solid' : 'fa-regular') + ' fa-star';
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
 <div class="flex flex-wrap items-center justify-between gap-3"><h1>${title(book)}</h1><button class="nl-chip ml-auto" data-tour><i class="fa-regular fa-compass" aria-hidden="true"></i> Primeros pasos</button><button class="nl-chip" data-home="settings">Editar libro</button></div>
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

export function libraryLinks(books, seriesSection) {
  const prefs = readPreference(key, {});
  const names = collectionNames(prefs, books);
  const button = (id, label, icon) =>
    `<button class="nav-item" data-library-filter="${esc(id)}"><i aria-hidden="true" class="fa-solid fa-${icon}"></i>${esc(label)}</button>`;
  return `<div class="nl-library-links">
    ${button('', 'Recientes', 'clock')}
    ${button('fav', 'Favoritos', 'star')}
    ${seriesSection}
    <h3>Colecciones <button data-collection="" aria-label="Crear colección" title="Crear colección">+</button></h3>
    ${names.map((name) => `<div class="nl-folder">${button('c:' + name, name, 'folder')}<button data-collection="${esc(name)}" aria-label="Editar colección ${esc(name)}" title="Editar colección">•••</button></div>`).join('') || '<p>Pulsa + para agrupar tus libros.</p>'}
  </div>`;
}

function memberships(item) {
  return item?.collections ?? (item?.collection ? [item.collection] : []);
}

function collectionNames(prefs, books) {
  return [
    ...new Set([
      ...(prefs.collections || []),
      ...books.flatMap((b) => memberships(prefs['id:' + b.id])),
    ]),
  ].sort((a, b) => a.localeCompare(b, 'es'));
}

function organize(prefs, books, current, book, onSave) {
  const names = collectionNames(prefs, books);
  const options = book ? names : books.map((b) => b.id);
  const selected = new Set(
    book
      ? memberships(prefs['id:' + book.id])
      : options.filter((id) => memberships(prefs['id:' + id]).includes(current))
  );
  const dialog = panel(
    book ? 'Organizar libro' : current ? 'Editar colección' : 'Crear colección',
    `
    <form class="nl-organizer">
      ${book ? `<div class="nl-mini-cover">${cover(book)}<div><strong>${title(book)}</strong><p>Elige una o varias colecciones.</p></div></div>` : ''}
      ${
        current
          ? `<h3>${esc(current)}</h3>`
          : `<label>${book ? 'Nueva colección (opcional)' : 'Nombre de la colección'}
        <input name="collection" maxlength="60" autocomplete="off" placeholder="Ej. Misterio" ${book ? '' : 'required'}></label>`
      }
      ${
        options.length
          ? `<div class="nl-pick-bar"><strong>${book ? 'Colecciones' : 'Libros'} · <output></output></strong>
        <button type="button" data-all>Todos</button><button type="button" data-none>Ninguno</button></div>
        <div class="nl-pick-list">${options
          .map(
            (id, i) => `<label>
        <input type="checkbox" name="member" value="${esc(id)}" ${selected.has(id) ? 'checked' : ''}>
        ${book ? '<i class="fa-solid fa-folder"></i>' : cover(books[i], i)}
        <span>${book ? esc(id) : title(books[i])}</span></label>`
          )
          .join('')}</div>`
          : `<p>${book ? 'Escribe un nombre para crear tu primera colección con este libro.' : 'Puedes añadir libros más adelante desde ••• junto a la colección.'}</p>`
      }
      <p>${current || book ? 'Desmarcar conserva los libros en la biblioteca. ' : ''}Solo en este navegador.</p>
      <footer>${current ? '<button type="button" data-delete-collection>Eliminar colección</button>' : ''}<button type="button" data-cancel>Cancelar</button>
        <button type="submit" class="nl-gold">${current || book ? 'Guardar cambios' : 'Crear colección'}</button></footer>
    </form>`
  );
  dialog.classList.add('nl-organizer-dialog');
  const form = dialog.querySelector('.nl-organizer');
  const input = form.elements.collection;
  const boxes = [...form.querySelectorAll('[name=member]')];
  const count = () => {
    if (boxes.length)
      form.querySelector('output').textContent =
        boxes.filter((b) => b.checked).length + ' de ' + boxes.length;
  };
  count();
  form.onchange = count;
  form.onclick = (e) => {
    if (e.target.matches('[data-delete-collection]')) {
      const confirm = panel(
        'Eliminar colección',
        `<p>¿Eliminar «${esc(current)}»? Se conservarán los libros, los favoritos y las demás colecciones.</p>
        <footer class="flex justify-end gap-3 mt-5"><button data-keep>Cancelar</button><button data-remove class="text-nl-danger">Eliminar</button></footer>`
      );
      confirm.querySelector('[data-keep]').onclick = () => confirm.close();
      confirm.querySelector('[data-keep]').focus();
      confirm.querySelector('[data-remove]').onclick = () => {
        const next = { ...prefs, collections: names.filter((n) => n !== current) };
        // Incluye libros en la papelera para que restaurarlos no recree la colección.
        for (const [id, item] of Object.entries(prefs)) {
          if (!id.startsWith('id:') || !memberships(item).includes(current)) continue;
          const collections = memberships(item).filter((n) => n !== current);
          next[id] = { ...item, collections, collection: collections[0] || '' };
        }
        if (!savePreference(key, next)) return;
        Object.assign(prefs, next);
        confirm.close();
        dialog.close();
        onSave();
      };
    }
    if (e.target.matches('[data-cancel]')) dialog.close();
    if (e.target.matches('[data-all],[data-none]')) {
      for (const box of boxes) box.checked = e.target.hasAttribute('data-all');
      count();
    }
  };
  if (input) {
    input.oninput = () => input.setCustomValidity('');
    input.focus();
  }
  form.onsubmit = (e) => {
    e.preventDefault();
    const name = current || input.value.trim();
    if (
      !current &&
      ((!name && (!book || !names.length)) ||
        (name && names.some((n) => n.toLowerCase() === name.toLowerCase())))
    ) {
      input.setCustomValidity(
        name ? 'Ya existe una colección con este nombre.' : 'Escribe un nombre para la colección.'
      );
      input.reportValidity();
      return;
    }
    const checked = new Set(boxes.filter((b) => b.checked).map((b) => b.value));
    const next = { ...prefs, collections: [...new Set([...names, name].filter(Boolean))] };
    for (const id of book ? [book.id] : options) {
      const key = 'id:' + id;
      const previous = memberships(prefs[key]);
      const collections = book
        ? [...checked, name].filter(Boolean)
        : [...previous.filter((n) => n !== name), ...(checked.has(id) ? [name] : [])];
      next[key] = { ...prefs[key], collections, collection: collections[0] || '' };
    }
    if (!savePreference(key, next)) return;
    Object.assign(prefs, next);
    dialog.close();
    onSave();
  };
}
