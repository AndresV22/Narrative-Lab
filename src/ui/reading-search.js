import { textNodes } from './reading-content.js';

export function bindReadingSearch({ dialog, button, form, items, go }) {
  const search = document.createElement('div');
  search.className = 'nl-find';
  search.hidden = true;
  form.after(search);
  search.innerHTML =
    '<input name="nl-reader-search" type="search" placeholder="Buscar en el libro" aria-label="Buscar en el libro"><label><input name="nl-reader-case" type="checkbox"> Mayúsculas</label><span role="status"></span>';
  const input = search.querySelector('input'),
    sensitive = search.querySelector('input[type=checkbox]');
  const count = search.querySelector('span');
  let hits = [],
    active = 0;
  function reveal() {
    count.textContent = hits.length ? active + 1 + ' de ' + hits.length : '0 resultados';
    CSS.highlights?.delete('nl-current');
    const hit = hits[active];
    if (!hit) return;
    go(hit.item, hit.start);
    CSS.highlights?.set('nl-current', new Highlight(hit.range));
    input.focus({ preventScroll: true });
  }
  function find() {
    hits = [];
    active = 0;
    const needle = input.value;
    if (needle) {
      const exp = new RegExp(
        needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
        sensitive.checked ? 'gu' : 'giu'
      );
      for (const item of items) {
        const nodes = textNodes(item.body);
        let cursor = 0,
          n = 0;
        for (const m of item.body.textContent.matchAll(exp)) {
          const start = m.index,
            end = start + m[0].length;
          while (cursor + nodes[n].length <= start) cursor += nodes[n++].length;
          const range = document.createRange();
          range.setStart(nodes[n], start - cursor);
          while (cursor + nodes[n].length < end) cursor += nodes[n++].length;
          range.setEnd(nodes[n], end - cursor);
          hits.push({ item, start, range });
        }
      }
    }
    if (CSS.highlights) {
      const all = new Highlight();
      for (const h of hits) all.add(h.range);
      CSS.highlights.set('nl-results', all);
    }
    reveal();
  }
  function step(dir) {
    if (hits.length) {
      active = (active + dir + hits.length) % hits.length;
      reveal();
    }
  }
  function clearSearch() {
    CSS.highlights?.delete('nl-results');
    CSS.highlights?.delete('nl-current');
    search.hidden = true;
  }
  dialog.addEventListener('close', clearSearch);
  input.oninput = sensitive.onchange = find;
  input.onkeydown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      step(e.shiftKey ? -1 : 1);
    }
  };
  button('Anterior', () => step(-1), search);
  button('Siguiente', () => step(1), search);
  button('Cerrar búsqueda', clearSearch, search);
  button('Buscar', () => {
    if (!search.hidden) return clearSearch();
    search.hidden = false;
    input.focus();
    find();
  });
  dialog.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Escape' && !search.hidden) {
        e.preventDefault();
        e.stopImmediatePropagation();
        clearSearch();
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'f') {
        e.preventDefault();
        search.hidden = false;
        input.focus();
        find();
      }
    },
    true
  );

  return () => {
    if (!search.hidden) find();
  };
}
