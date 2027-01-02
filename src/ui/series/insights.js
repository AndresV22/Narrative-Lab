import { normalizeSearch } from '../../core/utils.js';
import { metrics, searchIndex } from '../../narrative/saga-insights.js';
import { display } from '../../domain/catalog.js';
import { ic, esc, seg, tag, cover, title, select, dialog } from './shared.js';
const fmt = (n) => n.toLocaleString('es-ES', { useGrouping: 'always' });
const minutes = (n) => Math.floor(n / 60) + ' h ' + String(n % 60).padStart(2, '0') + ' min';
const time = (ms) => (ms == null ? 'Sin registro' : minutes(Math.round(ms / 60000)));
const headers = {
  total: 'Avance',
  ms: 'Tiempo',
  appearances: 'Apariciones',
  pace: 'Ritmo',
  pov: 'Punto de vista',
};
export function statsView(ctx) {
  const { state, reader, index, go, audience } = ctx;
  const tab = reader ? 'total' : state.tab || 'total';
  const people = reader ? [] : index.list.filter((e) => e.kind === 'character');
  const person = state.person ?? people[0]?.id;
  const options = Object.fromEntries(
    people.map((e) => [e.id, display(e) + ' · ' + e.origin.label])
  );
  const filter = ['appearances', 'pov'].includes(tab)
    ? select(
        'person',
        tab === 'pov' ? { '': 'Sin asignar', ...options } : options,
        person,
        'Personaje'
      )
    : '';
  const data = metrics(ctx, person);
  const cards = [
    ['Palabras', fmt(data.total)],
    ...(reader
      ? []
      : [
          ['Avance', data.progress == null ? 'Sin meta' : data.progress + ' %'],
          ['Escritura', time(data.ms)],
        ]),
    ['Lectura estimada', minutes(data.reading)],
  ];
  const names = {
    total: 'Palabras del manuscrito',
    ms: 'Tiempo de escritura',
    appearances: 'Escenas vinculadas',
    pace: 'Palabras por escena',
    pov: 'Escenas por voz narrativa',
  };
  const max = Math.max(1, ...data.rows.map((r) => r[tab] || 0));
  const info = {
    total:
      'El avance pondera únicamente las entregas con meta. La lectura se estima a 200 palabras por minuto.',
    ms: 'Se suman sesiones registradas por entrega.',
    appearances:
      'Cada escena vinculada al personaje cuenta una vez. No se cuentan menciones libres.',
    pace: 'La media excluye textos fuera de escenas.',
    pov: 'Elige Sin asignar para revisar las escenas que aún no tienen voz asignada.',
  };
  const html =
    title(
      'Estadísticas',
      reader
        ? 'Solo se cuentan fragmentos aprobados para lectores.'
        : 'Compara las entregas que tienen manuscrito.'
    ) +
    `<div class="metrics panel mb">${cards.map(([t, v]) => `<div><small>${t}</small><h2>${v}</h2></div>`).join('')}</div>${reader ? '' : `<div class="top mb">${seg(headers, tab, 'tab', 'tabs')}</div>`}
 <div class="panel"><div class="between mb"><h2>${names[tab]}</h2>${filter}${tag(audience, 'book-open')}</div>
 ${data.rows.map((r, i) => `<div class="statrow">${cover(r.book, i, 'mini')}<div class="grow"><div class="between"><h3>${esc(r.book.name)}</h3><strong>${tab === 'ms' ? time(r.ms) : r[tab] == null ? 'Sin escenas' : fmt(r[tab])}</strong></div><div class="meter"><div style="width:${(100 * r[tab]) / max}%"></div></div><small>${reader ? 'Texto aprobado' : tab === 'total' ? (r.goal ? Math.round((100 * r.total) / r.goal) + ' % de la meta de ' + fmt(r.goal) + ' palabras' : 'Sin meta') : r.count + ' escenas · ' + fmt(r.total) + ' palabras'}</small></div></div>`).join('') || 'Añade una entrega para comparar sus datos.'}</div><p class="mt">${reader ? 'Las metas, sesiones y fichas internas se mantienen privadas.' : info[tab]}</p>`;
  return {
    html,
    action(a, x) {
      if (a === 'tab') go('stats', { tab: x, person: person || undefined });
    },
    mount(root) {
      const input = root.querySelector('[name=person]');
      if (input) input.onchange = () => go('stats', { tab, person: input.value });
    },
  };
}
function highlighted(text, q, short) {
  const i = q ? normalizeSearch(text).indexOf(normalizeSearch(q)) : -1;
  if (i < 0) return esc(short && text.length > 170 ? text.slice(0, 170) + '…' : text);
  const start = short ? Math.max(i - 55, 0) : 0,
    end = short ? i + q.length + 105 : text.length;
  return (
    (start ? '…' : '') +
    esc(text.slice(start, i)) +
    '<mark>' +
    esc(text.slice(i, i + q.length)) +
    '</mark>' +
    esc(text.slice(i + q.length, end)) +
    (end < text.length ? '…' : '')
  );
}
export function searchView(ctx) {
  const { reader, books, audience, app, locked } = ctx;
  const list = reader?.books || books,
    search = searchIndex(ctx);
  const groups = { all: 'Todo', text: 'Manuscritos', card: 'Fichas', note: 'Notas' };
  if (reader) delete groups.note;
  const html =
    title('Buscar en la serie', 'Localiza una frase, una ficha o una nota y consulta su origen.') +
    `<div class="panel"><div class="flex wide">${ic('magnifying-glass')}<input type="search" name="query" aria-label="Buscar en la serie" placeholder="Prueba con Clara o brújula">${select('volume', ['Todos los libros', ...list.map((b) => b.name)], '0', 'Origen')}</div><div class="mt">${seg(groups, 'all', 'group', 'tabs')}</div><div data-results aria-live="polite"></div></div>`;
  let group = 'all',
    update;
  return {
    html,
    action(a, x) {
      if (a === 'group') {
        group = x;
        update();
      }
    },
    mount(root) {
      const input = root.querySelector('[name=query]'),
        volume = root.querySelector('[name=volume]'),
        out = root.querySelector('[data-results]');
      let count = 40;
      update = (more = false) => {
        if (!more) count = 40;
        const q = input.value.trim(),
          rows = search(q, group === 'all' ? '' : group, list[volume.value - 1]);
        for (const b of root.querySelectorAll('.tabs button'))
          b.classList.toggle('active', b.dataset.sg === 'group:' + group);
        out.innerHTML =
          `<div class="between mt"><strong>${rows.length} resultados</strong>${tag(audience, 'eye')}</div>` +
          rows
            .slice(0, count)
            .map(
              (r, i) =>
                `<button class="result" data-row="${i}">${r.book ? cover(r.book, list.indexOf(r.book), 'mini') : ic('layer-group')}<div class="grow"><div class="eyebrow">${esc(r.book?.name || 'Serie')} · ${groups[r.kind]}</div><h3>${highlighted(r.title, q)}</h3><p>${highlighted(r.text, q, true)}</p></div>${ic('chevron-right')}</button>`
            )
            .join('') +
          (rows.length > count
            ? '<button data-more>Ver más</button>'
            : !rows.length
              ? '<p>No hay resultados para estos filtros.</p>'
              : '');
        out.onclick = (e) => {
          if (e.target.closest('[data-more]')) {
            count += 40;
            return update(true);
          }
          const b = e.target.closest('[data-row]');
          if (!b) return;
          const r = rows[b.dataset.row],
            editable = r.ref && !locked(r.book);
          if (r.target && (!r.book || !locked(r.book))) {
            app.state.worldTarget = r.target;
            if (!r.book) return ctx.go('world');
            app.openBook(r.book.id);
            app.setView('world');
            return;
          }
          dialog(
            r.title,
            `<article class="note whitespace-pre-wrap">${highlighted(r.text, q)}</article>`,
            editable ? 'Abrir en el libro' : '',
            () => {
              app.openBook(r.book.id);
              app.state.chapterId = r.ref.chapter;
              app.state.sceneId = r.ref.scene;
              app.setView(r.ref.scene ? 'scene' : 'chapterText');
            }
          );
        };
      };
      input.oninput = volume.onchange = () => update();
      update();
    },
  };
}
