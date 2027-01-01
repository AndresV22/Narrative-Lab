import { csvText } from '../../narrative/csv.js';
import { sortByOrder, wordCountFromHtml, normalizeSearch } from '../../core/utils.js';
import { stateOf, statesOf } from '../../domain/planning.js';
import { esc, people, more, statusField, options } from '../planning.js';

const columns = {
  chapter: 'Capítulo',
  title: 'Escena',
  state: 'Estado',
  povId: 'POV',
  placeId: 'Lugar',
  words: 'Palabras',
  storyDate: 'Fecha',
  summary: 'Resumen',
  objective: 'Objetivo',
  conflict: 'Conflicto',
  outcome: 'Resultado',
  tension: 'Tensión',
  emotion: 'Emoción',
  tags: 'Etiquetas',
  privateNotes: 'Notas',
};
const defaults = ['chapter', 'title', 'state', 'povId', 'placeId', 'words'];
export function outline(root, book, app, move) {
  const key = 'nl_columns_' + book.id;
  let visible = (localStorage.getItem(key) || defaults.join(','))
    .split(',')
    .filter((k) => Object.hasOwn(columns, k));
  const chapters = sortByOrder(book.chapters);
  const choices = { povId: people(book), placeId: book.places };
  const rows = chapters.flatMap((ch) =>
    [ch, ...sortByOrder(ch.scenes)].map((item) => ({ ch, item }))
  );
  let sort = '',
    direction = 1;
  const selected = new Set();
  root.innerHTML = `<div class="nl-plan-bar">
 <input name="nl-filter" type="search" data-filter placeholder="Filtrar escaleta…" aria-label="Filtrar escaleta">
 <select name="nl-filter-state" data-filter-state aria-label="Filtrar por estado">${options(statesOf(book), null, 'Todos los estados')}</select>
 <details><summary>Columnas</summary><div class="nl-columns">${Object.entries(columns)
   .map(
     ([k, title]) =>
       `<label><input name="nl-visible-columns" type="checkbox" value="${k}" ${visible.includes(k) ? 'checked' : ''}> ${title}</label>`
   )
   .join('')}</div></details>
 <button data-csv>Exportar CSV</button></div>
 <div class="nl-plan-bar" data-bulk hidden><span></span>
 <select name="nl-assign" data-assign aria-label="Asignar estado">${options(statesOf(book), null, 'Asignar estado…')}</select>
 <select name="nl-move-many" data-move-many aria-label="Mover escenas a">${options(chapters, null, 'Mover escenas a…')}</select></div>
 <div class="nl-table-wrap"><table><thead></thead><tbody></tbody></table></div>`;
  const q = (sel) => root.querySelector(sel);
  const bulk = q('[data-bulk]');
  const wrap = q('.nl-table-wrap');
  // El desplazamiento nativo no descuenta el espacio ocupado por la columna fija.
  wrap.addEventListener('focusin', ({ target }) => {
    const actions = target.closest('tr')?.lastElementChild;
    if (!actions || actions.contains(target) || getComputedStyle(actions).position !== 'sticky') return;
    const field = target.getBoundingClientRect();
    const left = wrap.getBoundingClientRect().left + 5;
    const right = actions.getBoundingClientRect().left - 5;
    if (field.right > right) wrap.scrollLeft += field.right - right;
    else if (field.left < left) wrap.scrollLeft += field.left - left;
  });
  function value({ ch, item }, k) {
    if (k === 'chapter') return ch.title;
    if (k === 'title' && item === ch) return '';
    if (k === 'state') return stateOf(book, item).name;
    if (k === 'words') return wordCountFromHtml(item.content);
    if (choices[k]) return choices[k].find((o) => o.id === item[k])?.name || '';
    return item[k] ?? '';
  }
  function filtered() {
    const query = normalizeSearch(q('[data-filter]').value);
    const state = q('[data-filter-state]').value;
    const result = rows.filter(
      (row) =>
        (!state || stateOf(book, row.item).id === state) &&
        (!query ||
          Object.keys(columns).some((k) => normalizeSearch(String(value(row, k))).includes(query)))
    );
    if (sort)
      result.sort(
        (a, b) =>
          direction *
          String(value(a, sort)).localeCompare(String(value(b, sort)), 'es', { numeric: true })
      );
    return result;
  }
  function cell(row, k) {
    const { ch, item } = row;
    const label = 'name="outline-' + k + '" aria-label="' + columns[k] + '" data-cell="' + k + '"';
    if (k === 'state') return statusField(book, item);
    if (k === 'words') return value(row, k);
    if (k === 'chapter' && item !== ch) return esc(ch.title);
    if (k === 'title' && item === ch) return '—';
    if (choices[k]) return `<select ${label}>${options(choices[k], item[k], '—')}</select>`;
    return `<input ${label} ${k === 'tension' ? 'type="number" min="1" max="10"' : ''} value="${esc(value(row, k))}">`;
  }
  function updateBulk() {
    bulk.hidden = !selected.size;
    bulk.querySelector('span').textContent = selected.size + ' seleccionados';
    q('[data-move-many]').hidden = chapters.some((ch) => selected.has(ch.id));
    const checks = [...root.querySelectorAll('[data-pick]')];
    q('[data-all]').checked = !!checks.length && checks.every((el) => el.checked);
  }
  function render() {
    q('thead').innerHTML =
      `<tr><th><input name="nl-all" type="checkbox" aria-label="Seleccionar filas visibles" data-all></th>${visible.map((k) => `<th><button data-sort="${k}">${columns[k]} ${sort === k ? (direction === 1 ? '↑' : '↓') : ''}</button></th>`).join('')}<th>Acciones</th></tr>`;
    q('tbody').innerHTML =
      filtered()
        .map((row) => {
          const { ch, item } = row;
          const id = esc(item.id);
          return `<tr class="${ch === item ? 'nl-ch-row' : ''}" data-row="${id}"><td><input name="nl-pick" type="checkbox" aria-label="Seleccionar ${esc(item.title)}" data-pick="${id}" ${selected.has(item.id) ? 'checked' : ''}></td>${visible.map((k) => '<td data-column="' + columns[k] + '">' + cell(row, k) + '</td>').join('')}
     <td data-column="Acciones"><button data-write="${id}">Abrir</button> ${ch === item ? '<button title="Crear escena" data-new-scene="' + id + '">+ Escena</button>' : '<button data-card="' + id + '">Ficha</button>'} ${more(item)}</td></tr>`;
        })
        .join('') || `<tr><td colspan="${visible.length + 2}">Sin resultados</td></tr>`;
    updateBulk();
  }
  q('[data-filter]').oninput = q('[data-filter-state]').onchange = () => {
    selected.clear();
    render();
  };
  q('.nl-columns').onchange = (e) => {
    const list = [...root.querySelectorAll('.nl-columns :checked')].map((el) => el.value);
    if (!list.length) {
      e.target.checked = true;
      return;
    }
    visible = list;
    localStorage.setItem(key, list.join(','));
    render();
  };
  q('thead').onclick = (e) => {
    const k = e.target.dataset.sort;
    if (!k) return;
    direction = sort === k ? -direction : 1;
    sort = k;
    render();
  };
  q('thead').onchange = (e) => {
    for (const input of root.querySelectorAll('[data-pick]')) {
      input.checked = e.target.checked;
      if (input.checked) selected.add(input.dataset.pick);
      else selected.delete(input.dataset.pick);
    }
    updateBulk();
  };
  q('tbody').onchange = (e) => {
    const input = e.target;
    const { pick, cell: k } = input.dataset;
    if (pick) {
      if (input.checked) selected.add(pick);
      else selected.delete(pick);
      updateBulk();
      return;
    }
    if (!k) return;
    const row = rows.find((r) => r.item.id === input.closest('tr').dataset.row);
    if (!input.reportValidity()) {
      input.value = value(row, k);
      return;
    }
    const field = k === 'chapter' ? 'title' : k;
    row.item[field] = k === 'tension' && input.value ? Number(input.value) : input.value;
    if (k === 'chapter')
      for (const tr of root.querySelectorAll('tbody tr')) {
        const other = rows.find((r) => r.item.id === tr.dataset.row);
        if (other?.ch === row.ch && other.item !== row.ch)
          tr.cells[input.closest('td').cellIndex].textContent = input.value;
      }
    app.persist();
  };
  q('[data-assign]').onchange = (e) => {
    if (!e.target.value) return;
    for (const { item } of rows) if (selected.has(item.id)) item.stateId = e.target.value;
    app.persist();
    app.refresh();
  };
  q('[data-move-many]').onchange = (e) => {
    if (e.target.value) move([...selected], e.target.value);
  };
  q('[data-csv]').onclick = () => {
    const lines = [
      visible.map((k) => columns[k]),
      ...filtered().map((row) => visible.map((k) => value(row, k))),
    ];
    const data = csvText(lines);
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([data], { type: 'text/csv;charset=utf-8' }));
    link.download = 'Escaleta - ' + book.name + '.csv';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  };
  render();
}
