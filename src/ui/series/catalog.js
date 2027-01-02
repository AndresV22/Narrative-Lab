import { removeCatalogItem } from '../../domain/series-removal.js';
import { normalizeSearch, stripHtml } from '../../core/utils.js';
import {
  kindNames,
  display,
  resolveMatch,
  reuse,
  setShared,
  withdraw,
} from '../../domain/catalog.js';
import { fields, label } from '../../domain/series.js';
import {
  esc,
  ic,
  btn,
  icon,
  tag,
  field,
  seg,
  tbl,
  select,
  title,
  dialog,
  bind,
  cover,
} from './shared.js';

const names = {
  name: 'Nombre',
  paternalSurname: 'Primer apellido',
  maternalSurname: 'Segundo apellido',
  birthDate: 'Nacimiento',
  birthPlace: 'Lugar de nacimiento',
  title: 'Título',
  description: 'Descripción',
  dateLabel: 'Fecha',
  narrativeDate: 'Fecha narrativa',
  startTime: 'Hora',
  endDate: 'Hasta',
  endTime: 'Hora final',
  age: 'Edad',
  occupation: 'Ocupación',
  residenceLabel: 'Residencia',
  lifeStatus: 'Situación',
};
const symbols = {
  character: 'user',
  place: 'location-dot',
  object: 'compass',
  relationship: 'link',
  rule: 'scale-balanced',
  event: 'calendar-days',
};
const avatar = (e, big = '') =>
  `<span class="badge round ${big}" style="--tint:${['#3b665e', '#694553', '#455779', '#79512b'][e.id.charCodeAt(0) % 4]}">${
    e.kind === 'character'
      ? esc(
          display(e)
            .split(/\s+/)
            .slice(0, 2)
            .map((w) => w[0])
            .join('')
        )
      : ic(symbols[e.kind])
  }</span>`;
const hint = (e) =>
  [e.common.birthPlace, e.common.birthDate].filter(Boolean).join(' · ') ||
  e.common.dateLabel ||
  e.common.description ||
  stripHtml(e.common.content) ||
  'Origen · ' + e.origin.label;
const linkTo = (list, e) => 'detail:' + list.indexOf(e);
const summary = (e, book) =>
  `<div class="panel"><div class="eyebrow">${esc(book)}</div><h3 class="mt-2">${esc(display(e))}</h3><p>${esc(hint(e))}</p><small>${esc(e.rows[0]?.item.occupation || '')}</small></div>`;
export function catalogSummary({ list }, matches) {
  return `<div class="panel"><div class="between"><h2>Catálogo común</h2>${icon('arrow-right', 'go:catalog', 'Ver catálogo')}</div>
${matches.length ? btn('Revisar coincidencias (' + matches.length + ')', 'match', 'clone', 'link') : ''}
${
  list
    .slice(0, 2)
    .map(
      (e) =>
        `<div class="line">${avatar(e)}<div class="grow"><strong>${esc(display(e))}</strong><br><small>${esc(e.origin.label)} · ${e.rows.length} ${e.rows.length === 1 ? 'entrega' : 'entregas'}</small></div>${icon('chevron-right', linkTo(list, e), display(e))}</div>`
    )
    .join('') || '<p>Añade fichas en tus libros para reunirlas aquí.</p>'
}</div>`;
}
function graph(e, index) {
  const { edges, list } = index;
  if (!e) return '<div class="panel">Crea una ficha en un libro para empezar el mapa.</div>';
  const links = edges
    .filter((x) => x.a === e || x.b === e)
    .map((x) => ({ ...x, target: x.a === e ? x.b : x.a }));
  const nodes = [...new Set(links.map((l) => l.target))].slice(0, 6);
  const positions = nodes.map((n, i) => {
    const angle = (2 * Math.PI * i) / nodes.length - Math.PI / 2;
    return {
      n,
      x: 50 + 32 * Math.cos(angle),
      y: 50 + 34 * Math.sin(angle),
      text: links.find((l) => l.target === n).name,
    };
  });
  return (
    title(
      'Mapa conjunto',
      'Elige una ficha para explorar sus conexiones.',
      btn('Ver catálogo', 'go:catalog', 'book-atlas')
    ) +
    select(
      'focus',
      list.map((n) => display(n) + ' · ' + n.origin.label),
      String(list.indexOf(e)),
      'Ficha central'
    ) +
    (links.length
      ? `<div class="panel network top"><svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">${positions.map(({ x, y }) => `<line x1="50" y1="50" x2="${x}" y2="${y}" stroke="rgb(var(--nl-control))" stroke-width="1.5" vector-effect="non-scaling-stroke"/>`).join('')}</svg>
 ${[{ n: e, x: 50, y: 50 }, ...positions].map(({ n, x, y, text }) => `<button class="node ${n === e ? 'main' : ''}" style="left:${x}%;top:${y}%" data-sg="${linkTo(list, n)}">${ic(symbols[n.kind])}${esc(display(n))}</button>${text ? `<span class="edge" style="left:${(50 + x) / 2}%;top:${(50 + y) / 2}%">${esc(text.slice(0, 20))}</span>` : ''}`).join('')}</div>
 <div class="panel top">${links.map((l) => `<div class="between">${btn(display(l.target), 'center:' + list.indexOf(l.target), 'route', 'link')}<span>${esc(l.name)} · ${esc(l.book?.name || 'Serie')}</span></div>`).join('')}</div>`
      : '<p class="panel top">Esta ficha aún no tiene conexiones. Añade una relación en su libro o vincúlala a un suceso de la serie.</p>')
  );
}
const localNames = ['age', 'occupation', 'residenceLabel', 'lifeStatus'];
function evolution(ctx, e) {
  const { index, state, locked } = ctx,
    { list, edges } = index;
  if (!e)
    return '<div class="panel">Crea un personaje en una de las entregas para comparar sus cambios.</div>';
  const id = list.indexOf(e),
    rows = e.rows;
  const pair = [rows[state.left || 0], rows[state.right ?? 1]].filter(Boolean);
  const characters = Object.fromEntries(
    list.flatMap((v, i) =>
      v.kind === 'character' ? [[i, display(v) + ' · ' + v.origin.label]] : []
    )
  );
  const picker = (name, r) =>
    select(
      name,
      rows.map((z) => z.book.name),
      String(rows.indexOf(r)),
      'Comparar ' + (name === 'left' ? 'primera' : 'segunda') + ' entrega'
    );
  return (
    `<div class="between mb"><h2>Evolución</h2>${select('character', characters, String(id), 'Personaje')}</div><div class="panel row">${avatar(e, 'big')}<div class="grow"><div class="eyebrow">Personaje · ${rows.length} ${rows.length === 1 ? 'entrega' : 'entregas'}</div><h1>${esc(display(e))}</h1><p>${esc(hint(e))}</p></div>${btn('Editar datos comunes', 'shared:' + id, 'pen')}</div>
 <div class="between top mb">${btn('Ver participaciones', linkTo(list, e), 'book-open', 'link')}${btn('Ver mapa', 'center:' + id, 'diagram-project', 'link')}</div>
 ${rows.length < 2 ? '<p class="info mb">Reutiliza el personaje en otra entrega o revisa las coincidencias del catálogo para comparar su evolución.</p>' : ''}` +
    (rows.length
      ? tbl(
          [
            'Por entrega',
            ...pair.map(
              (r, i) =>
                `<div class="row">${cover(r.book, ctx.books.indexOf(r.book), 'mini')}<div>${picker(i ? 'right' : 'left', r)}<p>${locked(r.book) ? 'Protegida' : esc(r.book.status)}</p></div></div>`
            ),
          ],
          [
            ...localNames.map((k) => [
              names[k],
              ...pair.map(
                ({ item }, i) =>
                  (i ? ic('arrow-right') + ' &nbsp;' : '') + esc(item[k] || 'Sin registrar')
              ),
            ]),
            [
              'Relaciones',
              ...pair.map((r) =>
                esc(
                  edges
                    .filter((l) => l.book === r.book && (l.a === e || l.b === e))
                    .map((l) => display(l.a === e ? l.b : l.a) + ' · ' + l.name)
                    .join(', ') || 'Sin registrar'
                )
              ),
            ],
            [
              '',
              ...pair.map((r) =>
                btn(
                  locked(r.book) ? 'Consultar ficha' : 'Editar solo aquí',
                  'local:' + rows.indexOf(r),
                  locked(r.book) ? 'lock' : 'pen',
                  'link'
                )
              ),
            ],
          ]
        ) +
        '<div class="info top">' +
        ic('shield-halved') +
        ' La edad, ocupación y residencia se guardan en cada entrega. Los cambios comunes requieren elegir destinos.</div>'
      : '')
  );
}
export function catalogView(ctx) {
  const { index, state, matches } = ctx,
    { list } = index;
  const { page, kind = 'character', entry } = state;
  if (page === 'map') return graph(list[entry] || index.edges[0]?.a || list[0], index);
  if (page === 'evolution')
    return evolution(ctx, list[entry] || list.find((n) => n.kind === 'character'));
  const entries = list.filter((e) => e.kind === kind);
  return (
    title(
      'Catálogo común',
      'Cada entrega aporta sus fichas. Consulta el origen antes de reutilizarlas.',
      btn('Ver mapa', 'go:map', 'diagram-project')
    ) +
    seg(kindNames, kind, 'kind', 'tabs') +
    `<div class="between mb top"><input name="filter" type="search" placeholder="Buscar en ${kindNames[kind].toLowerCase()}…" aria-label="Filtrar fichas">${matches.length ? btn('Revisar coincidencias (' + matches.length + ')', 'match', 'clone') : tag('Sin coincidencias pendientes', 'check')}</div>` +
    (entries.length
      ? tbl(
          ['Ficha', 'Procedencia', ''],
          entries.map((e) => [
            `<div class="flex">${avatar(e)}<div><h3>${esc(display(e))}</h3><small>${esc(hint(e).slice(0, 95))}</small></div></div>`,
            `<div class="stack tight">${e.rows.map((r) => `<small>${ic('book')} ${esc(r.book.name)}${r.link.localFields.length ? ' · Versión local' : ''}</small>`).join('') || esc(e.origin.label) + ' · Sin participación'}</div>`,
            btn('Ver ficha', linkTo(list, e), 'arrow-right', 'link') +
              (kind === 'character'
                ? btn('Evolución', 'compare:' + list.indexOf(e), 'route', 'link')
                : ''),
          ])
        ) + '<p data-empty hidden>Sin resultados. Prueba con otro nombre.</p>'
      : '<p class="panel">Añade una ficha en una entrega para verla aquí. Las reglas generales se escriben en Sinopsis y notas.</p>')
  );
}
function editCommon(ctx, e) {
  const { s, locked, save } = ctx;
  const keys = fields[e.kind].filter((k) => names[k]);
  const d = dialog(
    'Editar datos comunes',
    keys.map((k) => field(k, names[k], e.common[k], false, k === 'description')).join('') +
      `<div class="eyebrow">Actualizar también en</div>${e.rows
        .map(
          ({ book, link, item }, i) =>
            `<label class="panel row"><input name="target" type="checkbox" value="${i}" ${locked(book) ? 'disabled' : ''}><span>${esc(book.name)} ${locked(book) ? tag('Protegida', 'lock') : ''}<small class="block">${esc(
              link.localFields
                .filter((k) => names[k])
                .map((k) => names[k] + ' · ' + (item[k] || 'vacío'))
                .join(', ')
            )}</small></span></label>`
        )
        .join(
          ''
        )}<p>Solo los campos modificados se copiarán a los libros marcados. Los demás conservarán su versión.</p>`,
    'Revisar cambios',
    (v, form) => {
      const targets = new FormData(form).getAll('target').map((i) => e.rows[i]);
      const modified = keys.filter((k) => v[k] !== e.common[k]);
      if (!modified.length) throw new Error('Modifica al menos un campo.');
      dialog(
        'Confirmar cambios',
        `<div class="detail">Ficha común · ${esc(display(e))}</div>${[...targets, { item: e.common }].map(({ book, item }) => `<div><strong>${esc(book?.name || 'Catálogo')}</strong>${modified.map((k) => `<p>${names[k]} · ${esc(item[k] || '—')} → ${esc(v[k] || '—')}</p>`).join('')}</div>`).join('')}`,
        'Aplicar cambios',
        () => {
          setShared(
            s,
            e,
            v,
            targets.map((r) => r.book.id)
          );
          d.close();
          save('catalog', { kind: e.kind });
        }
      );
      return false;
    }
  );
}
export function catalogActions(ctx, root) {
  const { index, s, books, locked, state, save, go, matches } = ctx,
    { list } = index;
  const filter = root.querySelector('[name=filter]');
  if (filter)
    filter.oninput = () => {
      const rows = [...root.querySelectorAll('tbody tr')];
      rows.forEach(
        (r) =>
          (r.hidden = !normalizeSearch(r.querySelector('h3').textContent).includes(
            normalizeSearch(filter.value)
          ))
      );
      const empty = root.querySelector('[data-empty]');
      if (empty) empty.hidden = rows.some((r) => !r.hidden);
    };
  for (const el of root.querySelectorAll('[name=focus],[name=character]'))
    el.onchange = () => go(state.page, { entry: Number(el.value) });
  for (const el of root.querySelectorAll('[name=left],[name=right]'))
    el.onchange = () => {
      let [left, right] = ['left', 'right'].map((k) =>
        Number(root.querySelector('[name=' + k + ']')?.value)
      );
      if (left === right) {
        if (el.name === 'left') right = state.left ?? 0;
        else left = state.right ?? 1;
      }
      go('evolution', { entry: state.entry, left, right });
    };
  function act(a, x) {
    const i = Number(x),
      e = list[i];
    if (a === 'dropEntry') return confirmCatalog(ctx, e, 'catalog');
    if (a === 'kind') go('catalog', { kind: x });
    if (a === 'center') go('map', { entry: i });
    if (a === 'compare') go('evolution', { entry: i });
    if (a === 'match') {
      const [first, second] = matches[0];
      dialog(
        '¿Es la misma ficha?',
        `<p>Revisa los datos de origen. Vincular conserva las diferencias en cada libro y usa la primera ficha como referencia común.</p><div class="grid">${summary(first, first.origin.label)}${summary(second, second.origin.label)}</div>
 <label class="panel row"><input name="decision" type="radio" value="separate" checked>Mantenerlas separadas</label><label class="panel row"><input name="decision" type="radio" value="link">Vincular con la primera ficha</label>`,
        'Confirmar decisión',
        (v) => {
          resolveMatch(s, first, second, v.decision === 'link', ctx.universes);
          save('catalog', { kind: first.kind });
        }
      );
    }
    if (a === 'shared') editCommon(ctx, e);
    if (a === 'local') {
      const person = list[state.entry] || list.find((v) => v.kind === 'character');
      const { item, book } = person.rows[i];
      if (locked(book))
        return dialog(
          book.name,
          localNames.map((k) => `<p>${names[k]} · ${esc(item[k] || 'Sin registrar')}</p>`).join('')
        );
      dialog(
        'Editar solo en ' + book.name,
        localNames.map((k) => field(k, names[k], item[k])).join('') +
          select(
            'residencePlaceId',
            {
              '': 'Sin lugar vinculado',
              ...Object.fromEntries(book.places.map((p) => [p.id, p.name])),
            },
            item.residencePlaceId,
            'Lugar de residencia'
          ),
        'Guardar en este libro',
        (v) => {
          Object.assign(item, v);
          if (v.residencePlaceId)
            item.residenceLabel = book.places.find((p) => p.id === v.residencePlaceId).name;
          save('evolution', state);
        }
      );
    }
    if (a === 'detail') {
      const available = books.filter((b) => !locked(b) && !e.rows.some((r) => r.book === b));
      const d = dialog(
        display(e),
        `<div class="detail">${esc(hint(e))}</div><div class="eyebrow">Procedencia · ${esc(e.origin.label)}</div>
 ${e.rows.map(({ book, item }, j) => `<div class="between"><div><strong>${esc(book.name)}</strong><p>${esc(label(e.kind, item))}</p></div>${locked(book) ? tag('Protegida', 'lock') : btn('Retirar', 'withdraw:' + j, 'link-slash', 'link')}</div>`).join('')}
 ${e.kind === 'character' ? btn('Ver evolución', 'compare:' + i, 'route') : ''}
 ${btn('Editar datos comunes', 'shared:' + i, 'pen') + btn('Explorar mapa', 'center:' + i, 'diagram-project') + btn('Eliminar del catálogo', 'dropEntry:' + i, 'trash')}
 ${
   available.length
     ? `<label class="field">Reutilizar en otra entrega${select(
         'dest',
         available.map(
           (b) =>
             b.name +
             (s.excludedRefs.some((r) => r.entryId === e.id && r.bookId === b.id)
               ? ' · Volver a vincular'
               : '')
         ),
         '0',
         'Entrega de destino'
       )}</label><p>Se creará una ficha local con los datos comunes. Si ya la retiraste, se volverá a vincular con sus datos intactos.</p>`
     : '<p>No hay otras entregas editables.</p>'
 }`,
        available.length ? 'Reutilizar ficha' : '',
        (v) => {
          reuse(s, index, e, available[v.dest]);
          save('catalog', { kind: e.kind });
        }
      );
      bind(d, (a, j) => {
        d.close();
        if (a === 'withdraw')
          return dialog(
            'Retirar participación',
            '<p>Se conservarán la ficha común y la copia en el libro. Dejarán de compartir cambios.</p>',
            'Retirar',
            () => {
              withdraw(s, e.rows[j].link);
              save('catalog', { kind: e.kind });
            }
          );
        act(a, j);
      });
    }
  }
  return act;
}

export function confirmCatalog(ctx, e, page) {
  return dialog(
    'Eliminar del catálogo',
    '<p>Se quitará «' +
      esc(display(e)) +
      '» de la serie. Se conservarán las fichas propias de los libros.</p>',
    'Eliminar',
    () => {
      removeCatalogItem(ctx, e.id);
      ctx.save(page);
    }
  );
}
