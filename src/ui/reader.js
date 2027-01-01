import { yieldToBrowser } from '../core/utils.js';
import { jump } from '../editor/positions.js';
import { createEditorComment, createHighlight } from '../domain/models.js';
import { renderManuscriptOptions } from './views/manuscript-options.js';
import { bindExportView } from './bindings/export.js';
import { removeHighlight } from './bindings/highlights.js';
import { bookmarkRange, fragments, draw, point, textNodes } from './reading-content.js';
import { bindReadingSearch } from './reading-search.js';

export async function setupReader(dialog, app, book) {
  const section = dialog.querySelector('section'),
    article = dialog.querySelector('article'),
    form = dialog.querySelector('form');
  const nav = dialog.querySelector('nav'),
    index = nav.querySelector('ol');
  const items = fragments(book);
  const storage = 'nl-read:' + book.id;
  let current = items[0],
    offset = 0;
  const button = (label, fn, parent = form) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.onclick = fn;
    if (parent === form) parent.querySelector('details').before(b);
    else parent.append(b);
    return b;
  };
  function save() {
    if (!current) return;
    try {
      localStorage.setItem(storage, JSON.stringify({ kind: current.kind, id: current.id, offset }));
      localStorage.setItem('nl-last-reader', book.id);
    } catch {
      /* Sesión local */
    }
  }
  const paged = () => section.classList.contains('paged');
  function go(item, pos = 0) {
    if (!item) return;
    current = item;
    offset = Math.max(0, Math.min(pos, item.body.textContent.length));
    if (paged()) {
      nav.hidden = true;
      article.hidden = false;
    }
    item.heading.tabIndex = -1;
    item.heading.focus({ preventScroll: true });
    const target = offset ? point(item.body, offset) : item.heading;
    if (paged()) {
      completeSpread(article.clientWidth);
      const x =
        target.getBoundingClientRect().left -
        article.getBoundingClientRect().left +
        article.scrollLeft;
      article.scrollLeft = Math.floor(x / article.clientWidth) * article.clientWidth;
      status();
      save();
      return;
    }
    section.scrollTop +=
      target.getBoundingClientRect().top - section.getBoundingClientRect().top - 6;
    save();
  }
  function locate() {
    if (paged()) return;
    const top = section.getBoundingClientRect().top;
    if (article.getBoundingClientRect().top > top + 10) return;
    current = items.find((i) => i.body.getBoundingClientRect().bottom > top + 8) || items.at(-1);
    if (!current) return;
    offset = 0;
    for (const n of textNodes(current.body)) {
      const range = document.createRange();
      range.selectNodeContents(n);
      if (range.getBoundingClientRect().bottom > top + 8) {
        let a = 0,
          b = n.length;
        while (a < b) {
          const mid = (a + b) >> 1;
          range.setEnd(n, mid + 1);
          if (range.getBoundingClientRect().bottom > top + 8) b = mid;
          else a = mid + 1;
        }
        offset += a;
        break;
      }
      offset += n.length;
    }
    save();
  }
  const heading = document.createElement('h1');
  heading.textContent = book.name;
  article.append(heading);
  if (book.author) {
    const by = document.createElement('p');
    by.textContent = book.author;
    article.append(by);
  }
  let chapter;
  let batch = 0;
  const entries = document.createDocumentFragment();
  section.setAttribute('aria-busy', 'true');
  const loading = document.createElement('p');
  loading.setAttribute('role', 'status');
  loading.textContent = 'Preparando la lectura…';
  nav.before(loading);
  for (const item of items) {
    if (batch >= 65000) {
      await yieldToBrowser();
      if (!dialog.open) return;
      batch = 0;
    }
    const scene = item.kind === 'scene';
    item.heading = document.createElement(scene ? 'h3' : 'h2');
    item.heading.textContent = item.title || 'Sin título';
    item.body = document.createElement('div');
    item.body.className = 'nl-prose';
    draw(item);
    const length = item.body.textContent.length;
    batch += length;
    if (length > 4000) {
      item.body.style.setProperty('--estimated-height', Math.ceil(length / 60) * 1.7 + 'em');
      item.body.classList.add('nl-long-prose');
    }
    article.append(item.heading, item.body);
    const entry = document.createElement('li');
    button(item.heading.textContent, () => go(item), entry);
    if (scene) {
      if (!chapter.querySelector('ul')) chapter.append(document.createElement('ul'));
      chapter.querySelector('ul').append(entry);
    } else {
      entries.append(entry);
      chapter = entry;
    }
  }
  index.append(entries);
  loading.remove();
  section.removeAttribute('aria-busy');
  if (!items.length) {
    nav.remove();
    article.append('Aún no hay texto para leer.');
    return;
  }
  button('↑ Índice', () => {
    closeDrawer();
    if (paged()) {
      nav.hidden = false;
      article.hidden = true;
    }
    section.scrollTop = 0;
    index.querySelector('button').focus({ preventScroll: true });
  });
  button('Desde el inicio', () => {
    closeDrawer();
    go(items[0]);
  });
  section.addEventListener('scroll', locate);
  let saved;
  try {
    saved = JSON.parse(localStorage.getItem(storage));
  } catch {
    /* Posición no disponible */
  }
  const last = items.find((i) => i.kind === saved?.kind && i.id === saved.id);
  if (last) {
    current = last;
    offset = Number.isSafeInteger(saved.offset) ? Math.max(0, saved.offset) : 0;
  }

  const footer = document.createElement('footer');
  dialog.append(footer);
  const info = document.createElement('span');
  footer.append(info);
  const groups = new Map();
  let total = 0;
  for (const i of items) {
    const key = i.chapterId || i.id;
    if (!groups.has(key)) groups.set(key, { title: i.title, size: 0 });
    i.group = groups.get(key);
    i.start = total;
    i.local = i.group.size;
    i.words = Array.from(i.body.childNodes, (n) => n.textContent)
      .join(' ')
      .split(/\s+/)
      .filter(Boolean).length;
    total += i.words;
    i.group.size += i.words;
  }
  function option(name, label, values, initial) {
    const box = document.createElement('label');
    box.textContent = label;
    const select = document.createElement('select');
    select.name = name;
    for (const [v, t] of Object.entries(values)) select.add(new Option(t, v, v === initial));
    select.value = localStorage.getItem('nl-reader-' + name) || initial;
    box.append(select);
    form.querySelector('.nl-reader-options button').before(box);
    select.onchange = () => {
      localStorage.setItem('nl-reader-' + name, select.value);
      applyOptions();
    };
    return select;
  }
  const layout = option(
    'layout',
    'Vista',
    { flow: 'Continua', page: 'Página', double: 'Doble página' },
    'flow'
  );
  const prev = button('‹', () => turn(-1), footer),
    pageLabel = document.createElement('span');
  footer.append(pageLabel);
  const next = button('›', () => turn(1), footer);
  prev.setAttribute('aria-label', 'Página anterior');
  next.setAttribute('aria-label', 'Página siguiente');
  const speed = option(
    'speed',
    'Palabras por minuto',
    { 150: 150, 200: 200, 250: 250, 300: 300, custom: 'Personalizar' },
    '200'
  );
  const customLabel = document.createElement('label');
  customLabel.textContent = 'Ritmo personalizado';
  const customSpeed = document.createElement('input');
  customSpeed.type = 'number';
  customSpeed.min = '1';
  customSpeed.name = 'customSpeed';
  customSpeed.defaultValue = '100';
  customSpeed.value = localStorage.getItem('nl-reader-customSpeed') || '100';
  customSpeed.onchange = () => {
    if (!customSpeed.value || !customSpeed.validity.valid)
      customSpeed.value = localStorage.getItem('nl-reader-customSpeed') || '100';
    localStorage.setItem('nl-reader-customSpeed', customSpeed.value);
    status();
  };
  customLabel.append(customSpeed);
  speed.parentElement.after(customLabel);
  const indicators = option('indicators', 'Indicadores', { on: 'Mostrar', off: 'Ocultar' }, 'on');
  function status() {
    const end = paged()
      ? article.scrollLeft + article.clientWidth >= article.scrollWidth - 1
      : section.scrollTop + section.clientHeight >= section.scrollHeight - 1;
    const fraction = offset / Math.max(1, current.body.textContent.length);
    const done = current.words * fraction;
    const pc = (n, d) => (end ? 100 : Math.floor((100 * n) / Math.max(1, d)));
    const wpm = speed.value === 'custom' ? customSpeed.valueAsNumber : Number(speed.value);
    const mins = (n) => Math.ceil((end ? 0 : n) / (wpm > 0 ? wpm : 100));
    const g = current.group;
    info.textContent = [
      g.title,
      current.kind === 'scene' ? current.title : '',
      'Capítulo ' +
        pc(current.local + done, g.size) +
        '% · ' +
        mins(g.size - current.local - done) +
        ' min',
      'Libro ' +
        pc(current.start + done, total) +
        '% · ' +
        mins(total - current.start - done) +
        ' min',
    ]
      .filter(Boolean)
      .join('  ·  ');
  }
  const paper = option(
    'paper',
    'Papel',
    { theme: 'Tema', white: 'Blanco', cream: 'Crema', sepia: 'Sepia', night: 'Nocturno' },
    'theme'
  );
  const spacing = option(
    'spacing',
    'Entre párrafos',
    { 0: 'Sin espacio', 0.6: 'Normal', 1.2: 'Amplio' },
    '0.6'
  );
  const indent = option('indent', 'Sangría', { no: 'Sin sangría', yes: 'Primera línea' }, 'no');
  const align = option(
    'align',
    'Alineación',
    { left: 'Izquierda', justify: 'Justificada' },
    'justify'
  );
  const scenes = option('titles', 'Títulos de escenas', { yes: 'Mostrar', no: 'Ocultar' }, 'yes');
  const marks = option('marks', 'Anotaciones', { yes: 'Mostrar', no: 'Ocultar' }, 'yes');
  function applyOptions() {
    customLabel.hidden = speed.value !== 'custom';
    section.dataset.paper = paper.value;
    section.classList.toggle('paged', layout.value !== 'flow');
    section.classList.toggle('double', layout.value === 'double');
    nav.hidden = paged();
    article.hidden = false;
    prev.hidden = next.hidden = pageLabel.hidden = !paged();
    if (!paged()) article.scrollLeft = 0;
    else requestAnimationFrame(pagePosition);
    article.style.setProperty('--gap', spacing.value + 'em');
    article.style.setProperty('--indent', indent.value === 'yes' ? '1.5em' : '0');
    article.style.textAlign = align.value;
    article.classList.toggle('no-marks', marks.value === 'no');
    article.classList.toggle('no-scenes', scenes.value === 'no');
    info.hidden = dialog.querySelector('progress').hidden = indicators.value === 'off';
    status();
  }
  form.querySelector('.nl-reader-options button').addEventListener('click', () => {
    form
      .querySelectorAll('.nl-reader-options :is(select,input)')
      .forEach((s) => localStorage.removeItem('nl-reader-' + s.name));
    applyOptions();
  });
  form.querySelector('details').addEventListener('change', () => {
    const focus = document.activeElement;
    go(current, offset);
    focus?.focus({ preventScroll: true });
    if (paged()) pagePosition();
  });
  section.addEventListener('scroll', status);
  applyOptions();

  const drawer = document.createElement('aside');
  drawer.hidden = true;
  const readingArea = document.createElement('div');
  readingArea.className = 'nl-reader-body';
  section.before(readingArea);
  readingArea.append(section, drawer);
  function closeDrawer() {
    drawer.hidden = true;
    drawer.replaceChildren();
  }
  function openDrawer(title) {
    drawer.replaceChildren();
    drawer.className = '';
    drawer.hidden = false;
    button('Cerrar panel', closeDrawer, drawer).focus();
    const h = document.createElement('h2');
    h.textContent = title;
    drawer.append(h);
  }
  dialog.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Escape' && !drawer.hidden) {
        e.preventDefault();
        e.stopImmediatePropagation();
        closeDrawer();
      }
    },
    true
  );
  button('Exportar', () => {
    openDrawer('Exportar libro');
    drawer.insertAdjacentHTML('beforeend', renderManuscriptOptions());
    bindExportView({ app, book, main: drawer });
  });

  const bookmarks = (book.readingBookmarks ??= []);
  function itemFor(row) {
    return items.find((i) => i.kind === row.sourceKind && i.id === row.sourceId);
  }
  function visitBookmark(row) {
    const item = itemFor(row);
    const match = bookmarkRange(item.body, row);
    closeDrawer();
    go(item, match?.offset ?? row.offset);
    const selection = window.getSelection();
    selection.removeAllRanges();
    if (match) selection.addRange(match.range);
  }
  function markAt(item, pos, quote) {
    openDrawer('Nuevo marcador');
    drawer.insertAdjacentHTML(
      'beforeend',
      '<label>Nombre<input name="nl-mark-name" data-mark-name placeholder="Opcional"></label><label>Nota<textarea name="nl-mark-note" data-mark-note placeholder="Opcional"></textarea></label>'
    );
    button(
      'Guardar marcador',
      () => {
        bookmarks.push({
          sourceKind: item.kind,
          sourceId: item.id,
          offset: pos,
          ...(quote ? { quote } : {}),
          name: drawer.querySelector('input').value.trim() || item.title,
          note: drawer.querySelector('textarea').value,
        });
        app.persist();
        listMarks();
      },
      drawer
    );
    drawer.querySelector('input').focus();
  }
  function listMarks() {
    openDrawer('Marcadores de lectura');
    button('Marcar aquí', () => markAt(current, offset), drawer);
    for (const group of groups.values()) {
      const rows = bookmarks.filter((b) => itemFor(b)?.group === group);
      if (!rows.length) continue;
      const title = document.createElement('strong');
      title.textContent = group.title;
      drawer.append(title);
      for (const row of rows) {
        const line = document.createElement('div');
        drawer.append(line);
        button(row.name + (row.note ? ' · ' + row.note : ''), () => visitBookmark(row), line);
        button(
          'Quitar',
          () => {
            bookmarks.splice(bookmarks.indexOf(row), 1);
            app.persist();
            listMarks();
          },
          line
        );
      }
    }
  }
  button('Marcadores', listMarks);

  const menu = document.createElement('div');
  menu.className = 'nl-read-selection';
  menu.hidden = true;
  dialog.append(menu);
  let selected;
  function pick() {
    const sel = window.getSelection();
    if (!sel.rangeCount || sel.isCollapsed) return;
    const range = sel.getRangeAt(0);
    const item = items.find((i) => i.body.contains(range.commonAncestorContainer));
    if (!item) {
      menu.hidden = true;
      return;
    }
    const before = range.cloneRange();
    before.selectNodeContents(item.body);
    before.setEnd(range.startContainer, range.startOffset);
    const start = before.toString().length;
    const quote = range.toString();
    if (!quote) return;
    const ids = new Set();
    for (const node of textNodes(item.body)) {
      if (
        !node.length ||
        !range.intersectsNode(node) ||
        (node === range.startContainer && range.startOffset === node.length) ||
        (node === range.endContainer && range.endOffset === 0)
      )
        continue;
      for (let el = node.parentElement; el && el !== item.body; el = el.parentElement)
        if (el.dataset.nlHighlightId) ids.add(el.dataset.nlHighlightId);
    }
    highlight.textContent =
      ids.size > 1 ? 'Quitar destacados' : ids.size ? 'Quitar destacado' : 'Destacar';
    selected = { item, start, end: start + quote.length, quote, ids, text: sel.toString() };
    menu.hidden = false;
  }
  article.addEventListener('pointerup', () => requestAnimationFrame(pick));
  article.addEventListener('keyup', pick);
  const selectionChanged = () => {
    if (window.getSelection()?.isCollapsed) menu.hidden = true;
    else pick();
  };
  document.addEventListener('selectionchange', selectionChanged);
  dialog.addEventListener('close', () =>
    document.removeEventListener('selectionchange', selectionChanged)
  );
  menu.addEventListener('mousedown', (e) => e.preventDefault());
  dialog.addEventListener('pointerdown', (e) => {
    if (!menu.contains(e.target)) menu.hidden = true;
  });
  menu.addEventListener('click', () => {
    menu.hidden = true;
  });
  function annotate(body) {
    const { item, start, end, text } = selected;
    const template = document.createElement('template');
    template.innerHTML = item.source.read();
    if (template.content.textContent !== item.body.textContent || start === end) return;
    const type = body ? 'comment' : 'highlight';
    const extra = { chapterId: item.chapterId || '' };
    const row = body
      ? createEditorComment(book.id, item.kind, item.id, body, extra)
      : createHighlight(book.id, item.kind, item.id, text, extra);
    let cursor = 0;
    for (const n of textNodes(template.content)) {
      const a = Math.max(0, start - cursor),
        b = Math.min(n.length, end - cursor);
      cursor += n.length;
      if (a >= b) continue;
      const span = document.createElement('span');
      span.className = 'nl-' + type + '-mark';
      span.setAttribute('data-nl-' + type + '-id', row.id);
      const range = document.createRange();
      range.setStart(n, a);
      range.setEnd(n, b);
      range.surroundContents(span);
    }
    item.source.write(template.innerHTML);
    (body ? book.editorComments : book.highlights).push(row);
    app.persist();
    draw(item);
    countPending();
    closeDrawer();
    refreshSearch();
  }
  const highlight = button(
    'Destacar',
    () => {
      const { item, ids } = selected;
      if (!ids.size) return annotate();
      const clear = () => {
        for (const id of ids) removeHighlight(book, id);
        app.persist();
        draw(item);
        closeDrawer();
        refreshSearch();
      };
      if (
        ids.size > 1 ||
        book.highlights.some((h) => ids.has(h.id) && (h.description || h.characterId))
      ) {
        openDrawer('Quitar destacados');
        drawer.append(
          'Se eliminarán las frases destacadas seleccionadas y sus datos asociados. El texto y los comentarios se conservarán.'
        );
        button('Confirmar', clear, drawer);
      } else clear();
    },
    menu
  );
  button(
    'Comentar',
    () => {
      openDrawer('Comentar pasaje');
      const input = document.createElement('textarea');
      input.name = 'reader-comment';
      input.setAttribute('aria-label', 'Comentario');
      input.placeholder = 'Comentario';
      drawer.append(input);
      button(
        'Guardar comentario',
        () => {
          if (input.value.trim()) annotate(input.value.trim());
        },
        drawer
      );
      input.focus();
    },
    menu
  );
  button('Marcar', () => markAt(selected.item, selected.start, selected.quote), menu);
  button(
    'Copiar',
    async () => {
      try {
        await navigator.clipboard.writeText(selected.text);
      } catch {
        openDrawer('Copia el texto');
        const t = document.createElement('textarea');
        t.name = 'reader-excerpt';
        t.setAttribute('aria-label', 'Texto seleccionado');
        t.value = selected.text;
        drawer.append(t);
        t.select();
      }
    },
    menu
  );

  button(
    'Editar',
    () => {
      const { item, start } = selected;
      current = item;
      offset = start;
      save();
      dialog.dispatchEvent(new Event('return-to-editor'));
      app.openHighlightSource({
        bookId: book.id,
        sourceKind: item.kind,
        sourceId: item.id,
        chapterId: item.chapterId,
      });
      const host = app.editor?.host;
      if (!host) return;
      const back = document.createElement('button');
      back.className = 'text-sm text-indigo-400 mb-2';
      back.textContent = '← Volver a la lectura';
      app.els.main.prepend(back);
      back.onclick = () => document.querySelector('[data-nav=reader]').click();
      jump(host, start);
    },
    menu
  );

  const reviewButton = button('Revisión', review);
  function observations() {
    return [
      ...book.editorComments.map((r) => [r, r.resolved ? 'resolved' : 'pending']),
      ...book.highlights.map((r) => [r, 'highlight']),
      ...bookmarks.map((r) => [r, 'bookmark']),
    ].filter(([r]) => itemFor(r));
  }
  function countPending() {
    reviewButton.textContent =
      'Revisión · ' + observations().filter(([, k]) => k === 'pending').length;
  }
  countPending();
  function review() {
    openDrawer('Revisión');
    const kind = document.createElement('select'),
      scope = document.createElement('select'),
      rows = document.createElement('div');
    kind.name = 'reader-kind';
    scope.name = 'reader-scope';
    kind.setAttribute('aria-label', 'Tipo de observación');
    scope.setAttribute('aria-label', 'Capítulo o escena');
    for (const [key, label] of Object.entries({
      all: 'Todas',
      pending: 'Pendientes',
      resolved: 'Resueltos',
      highlight: 'Destacados',
      bookmark: 'Marcadores',
    }))
      kind.add(new Option(label, key));
    scope.add(new Option('Todo el libro', ''));
    items.forEach((i, n) =>
      scope.add(
        new Option(i.kind === 'scene' ? i.group.title + ' · ' + i.title : i.title, String(n))
      )
    );
    drawer.className = 'nl-review';
    const filters = document.createElement('div');
    for (const [title, select] of [
      ['Revisión por capítulo o escena', scope],
      ['Tipo de observación', kind],
    ]) {
      const label = document.createElement('label');
      label.append(title, select);
      filters.append(label);
    }
    drawer.append(filters, rows);
    function refresh() {
      countPending();
      rows.replaceChildren();
      const fragment = items[scope.value];
      const entries = observations();
      for (const [k, title] of Object.entries({
        pending: 'Comentarios sin resolver',
        resolved: 'Comentarios resueltos',
        highlight: 'Frases destacadas',
        bookmark: 'Marcadores',
      })) {
        if (kind.value !== 'all' && k !== kind.value) continue;
        const group = document.createElement('div');
        const heading = document.createElement('h3');
        group.append(heading);
        for (const [r, type] of entries) {
          if (type !== k) continue;
          const i = itemFor(r);
          if (fragment && (fragment.kind === 'scene' ? i !== fragment : i.group !== fragment.group))
            continue;
          const line = document.createElement('div');
          line.className = 'py-2 border-b border-nl-border';
          group.append(line);
          const context = document.createElement('small');
          context.textContent = i.kind === 'scene' ? i.group.title + ' › ' + i.title : i.title;
          line.append(context);
          button(
            r.body || r.excerpt || r.name || 'Marcador',
            () => {
              if (k === 'bookmark') return visitBookmark(r);
              const mark =
                r.id &&
                [...i.body.querySelectorAll('span')].find(
                  (s) => s.dataset.nlCommentId === r.id || s.dataset.nlHighlightId === r.id
                );
              let pos = r.offset || 0;
              if (mark) {
                const range = document.createRange();
                range.selectNodeContents(i.body);
                range.setEndBefore(mark);
                pos = range.toString().length;
              }
              closeDrawer();
              go(i, pos);
            },
            line
          );
          if (k === 'pending' || k === 'resolved')
            button(
              r.resolved ? 'Reabrir' : 'Resolver',
              () => {
                r.resolved = !r.resolved;
                app.persist();
                refresh();
              },
              line
            );
        }
        const count = group.childElementCount - 1;
        if (count) {
          heading.textContent = title + ' · ' + count;
          rows.append(group);
        }
      }
      if (!rows.children.length) rows.textContent = 'Sin observaciones';
    }
    kind.onchange = scope.onchange = refresh;
    refresh();
  }

  const refreshSearch = bindReadingSearch({ dialog, button, form, items, go });
  function turn(direction) {
    dialog.focus({ preventScroll: true });
    article.scrollLeft += direction * article.clientWidth;
  }
  function completeSpread(width) {
    // Completar el último pliego impar para no repetir la página de la derecha.
    if (getComputedStyle(article).columnCount === '2') {
      const last = [...items.at(-1).body.getClientRects()].at(-1);
      if (last) {
        const x = last.left - article.getBoundingClientRect().left + article.scrollLeft;
        article.classList.toggle('odd-end', Math.floor((2 * x) / width) % 2 === 0);
      }
    }
  }
  function pagePosition() {
    if (!paged() || !article.clientWidth) return;
    const width = article.clientWidth;
    completeSpread(width);
    const max = article.scrollWidth - width;
    const left = article.getBoundingClientRect().left;
    const page = Math.round(article.scrollLeft / width);
    const pages = Math.round(max / width) + 1;
    pageLabel.textContent = page + 1 + ' / ' + pages;
    prev.disabled = page === 0;
    next.disabled = page >= pages - 1;
    dialog.querySelector('progress').value = max ? article.scrollLeft / max : 1;
    const visible = items.find((i) => i.body.getBoundingClientRect().right > left + 24);
    if (!visible) return;
    current = visible;
    let a = 0,
      b = current.body.textContent.length;
    while (a < b) {
      const mid = (a + b) >> 1;
      if (point(current.body, mid).getBoundingClientRect().left < left) a = mid + 1;
      else b = mid;
    }
    offset = a;
    save();
    status();
  }
  article.addEventListener('scroll', pagePosition);
  dialog.addEventListener('keydown', (e) => {
    if (article.hidden || !paged() || !drawer.hidden || e.target.matches('input,textarea,select'))
      return;
    const dir = ['ArrowRight', 'PageDown'].includes(e.key)
      ? 1
      : ['ArrowLeft', 'PageUp'].includes(e.key)
        ? -1
        : 0;
    if (dir) {
      e.preventDefault();
      turn(dir);
    }
  });
  let finger;
  article.addEventListener('touchstart', (e) => {
    finger = e.touches[0];
  });
  article.addEventListener('touchend', (e) => {
    if (!paged() || !finger || !getSelection().isCollapsed) return;
    const dx = finger.clientX - e.changedTouches[0].clientX;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(finger.clientY - e.changedTouches[0].clientY))
      turn(Math.sign(dx));
  });
  const resize = new ResizeObserver(() => {
    if (!paged()) status();
    if (paged() && !article.hidden) {
      const focus = document.activeElement;
      go(current, offset);
      pagePosition();
      focus?.focus({ preventScroll: true });
    }
  });
  // Al mover la sección al contenedor del lector se reinicia su desplazamiento.
  // Recuperar el punto de lectura solo cuando todos los controles ya están en su sitio.
  if (last) go(current, offset);
  else save();
  resize.observe(section);
  dialog.addEventListener('close', () => resize.disconnect());
}
