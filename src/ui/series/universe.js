import { uuid } from '../../core/utils.js';
import { workKey, unlinkWork, validateUniverses, snapshotUniverses } from '../../domain/saga.js';
import { membership, kinds, label } from '../../domain/series.js';
import { display, kindNames } from '../../domain/catalog.js';
import { esc, ic, btn, title, dialog, field, icon, enter, bind } from './shared.js';
import { choice, hint } from './saga-controls.js';

function chart(works, u) {
  if (!works.length) return hint('Vincula una obra para comenzar el mapa.');
  const positions = [
    [40, 47],
    [74, 25],
    [73, 74],
    [16, 76],
  ];
  const rows = Math.ceil(works.length / 3),
    height = works.length > 4 ? rows * 175 : 360;
  const pts = works.map((w, i) =>
    works.length <= 4 ? positions[i] : [17 + (i % 3) * 33, ((Math.floor(i / 3) + 0.5) * 100) / rows]
  );
  const islands = pts.map(([x, y], i) => {
    const pts = Array.from({ length: 58 }, (_, k) => {
      const a = (k * Math.PI) / 29 + i,
        d =
          (!i && works.length <= 4 ? 60 : 37) *
          (1 + 0.17 * Math.cos(a * 3) + 0.18 * Math.sin(a * 6) + 0.08 * Math.cos(a * 17));
      return (1.5 * d * Math.cos(a)).toFixed(1) + ',' + (d * Math.sin(a)).toFixed(1);
    }).join(' ');
    return `<g transform="translate(${x * 10} ${(y * height) / 100}) rotate(-23)">${[1.6, 1.4, 1.2, 1, 0.76, 0.51].map((scale) => `<polygon points="${pts}" transform="scale(${scale})" fill="${scale === 1 ? '#386260' : 'none'}" stroke="#bfd8ba" opacity="${scale === 1 ? 1 : 0.28}" stroke-width=".8"/>`).join('')}</g>`;
  });
  const point = (k) => pts[works.findIndex((w) => w.key === k)];
  const paths = u.connections.map((c) => {
    const [x, y] = point(c.from),
      [a, b] = point(c.to);
    return `<path d="M${10 * x} ${(y * height) / 100} Q${5 * (x + a)} ${((b + y) * height) / 200 + (b > y ? 92 : -92)} ${10 * a} ${(b * height) / 100}" stroke="#e8c483" fill="none" stroke-width="2" stroke-dasharray="${c.kind === 'sharedWorld' ? '6 6' : 'none'}"/>`;
  });
  return `<div class="chart" style="aspect-ratio:1000/${height};min-height:${height}px"><svg aria-hidden="true" viewBox="0 0 1000 ${height}" preserveAspectRatio="none"><defs><pattern id="lat" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M0 40V0H40" fill="none" stroke="#92b8ac" opacity=".24"/></pattern></defs><rect width="1000" height="${height}" fill="url(#lat)"/>${islands.join('')}${paths.join('')}<g transform="translate(91 80)" stroke="#d9c496" fill="none"><circle r="34"/><circle r="29"/>${[0, 45, 90, 135, 180, 225, 270, 315].map((i) => `<path transform="rotate(${i})" d="M-6 -6L0 -${i % 90 ? 24 : 43}L6 -6Z" fill="#d9c496" fill-opacity=".45"/>`).join('')}</g></svg>${works.map((w, i) => `<button data-sg="work:${i}" style="left:${pts[i][0]}%;top:${pts[i][1]}%">${ic(w.icon)}<span>${esc(w.data.name)}</span></button>`).join('')}</div>`;
}
export function universeView({ app, s, go, state, save }) {
  const ws = app.workspace,
    worlds = snapshotUniverses(ws),
    current =
      state.world ??
      Math.max(
        0,
        worlds.findIndex((u) => u.works.some((w) => w.kind === 'series' && w.id === s.id))
      );
  const u = worlds[current];
  const all = [
    ...ws.series.map((data) => ({ data, kind: 'series', icon: 'layer-group', type: 'Serie' })),
    ...ws.books
      .filter((b) => !membership(ws, b.id))
      .map((data) => ({ data, kind: 'book', icon: 'book-open', type: 'Libro' })),
  ].map((w) => ({ ...w, id: w.data.id, key: w.kind + ':' + w.data.id }));
  const byKey = (key) => all.find((w) => w.key === key);
  const works = (u?.works || []).map((w) => byKey(workKey(w)));
  const available = all.filter((w) => !works.includes(w));
  let selection;

  const choices = (list) => list.map((w) => w.type + ' · ' + w.data.name);
  function apply(next, extra = {}) {
    validateUniverses(next, ws.series, ws.books);
    ws.universes = next;
    save('universe', { world: current, ...extra });
  }
  function modify(change, extra) {
    const next = structuredClone(worlds);
    change(next[current]);
    apply(next, extra);
  }
  const picker = worlds.length
    ? choice(
        'universe',
        'Universo',
        worlds.map((w) => w.name),
        String(current)
      )
    : '';
  const html =
    `<div class="between mb">${picker}${btn('Crear universo', 'create', 'plus')}</div>` +
    (!u
      ? title('Universo', 'Reúne series y libros independientes en un mundo compartido.') +
        hint('Pulsa Crear universo. Se vinculará esta serie sin mover ningún libro.')
      : title(
          u.name,
          u.description || 'Un universo compartido por series y libros independientes.',
          btn('Vincular obra', 'link', 'plus', 'main')
        ) +
        chart(works, u) +
        `<div class="grid top"><div class="panel"><h2>Obras vinculadas</h2>${works.map((w, i) => `<button class="result" data-sg="work:${i}"><span class="badge">${ic(w.icon)}</span><div class="grow"><strong>${esc(w.data.name)}</strong><p>${w.type}</p></div><span data-indicator></span></button>`).join('')}</div>
 <section class="panel" data-work-details aria-live="polite"></section></div>
 <div class="row mt">${btn('Editar universo', 'edit', 'pen', 'link')}${btn('Eliminar universo', 'deleteWorld', 'trash', 'danger')}</div>`);
  // Actualizar solo la ficha evita perder el foco o volver al inicio del mapa.
  function selectWork(root, selected) {
    const pick = works[selected];
    const related = pick
      ? u.connections.filter((c) => c.from === pick.key || c.to === pick.key)
      : [];
    const shared = pick ? u.identities.filter((i) => i.refs.some((r) => r.work === pick.key)) : [];
    selection = { selected, pick, related, shared };
    if (!pick) return;
    for (const button of root.querySelectorAll('[data-sg^="work:"]')) {
      const active = button.dataset.sg === 'work:' + selected;
      if (button.getAttribute('aria-pressed') === String(active)) continue;
      button.setAttribute('aria-pressed', String(active));
      const indicator = button.querySelector('[data-indicator]');
      if (indicator) indicator.innerHTML = ic(active ? 'circle-check' : 'chevron-right');
    }
    const panel = root.querySelector('[data-work-details]');
    panel.innerHTML = `<div class="eyebrow">${pick.type}</div><h2 class="mt">${esc(pick.data.name)}</h2><p>${esc(pick.data.description || pick.data.author)}</p><hr><strong>Referencias del universo</strong>
 ${related.map((c) => `<p>${c.kind === 'sharedWorld' ? 'Mundo común' : pick.key === c.from ? 'Deriva de' : 'Da origen a'} · ${esc(byKey(c.from === pick.key ? c.to : c.from).data.name)} ${esc(c.note)}</p>`).join('')}
 ${shared
   .map(
     (i) =>
       `<div class="between"><p>${esc(i.label)} · ${esc(
         i.refs
           .filter((r) => r.work !== pick.key)
           .map((r) => byKey(r.work).data.name)
           .join(', ')
       )}${i.refs.some((r) => r.detached) ? ' · Referencia anterior' : ''}</p>${icon('xmark', 'forget:' + u.identities.indexOf(i), 'Retirar referencia')}</div>`
   )
   .join('')}
 <div class="row mt">${btn(pick.kind === 'series' ? 'Ver plan global' : 'Abrir libro', 'open', 'book-open', 'link')}${works.length > 1 ? btn('Conectar fichas', 'identity', 'link', 'link') : ''}${btn('Desvincular obra', 'unlink', 'link-slash', 'link')}</div>`;
    bind(panel, action);
  }
  function entries(w) {
    return w.kind === 'series'
      ? w.data.catalog.map((e) => ({
          kind: e.kind,
          id: e.id,
          name: display(e) + ' · ' + e.origin.label,
        }))
      : Object.entries(kinds).flatMap(([kind, key]) =>
          (w.data[key] || []).map((x) => ({ kind, id: x.id, name: label(kind, x) }))
        );
  }
  function action(a, x) {
    const { selected, pick, related, shared } = selection;
    if (a === 'work') {
      if (selected !== Number(x)) {
        state.pick = Number(x);
        selectWork(app.els.main, state.pick);
      }
      return;
    }
    if (a === 'open')
      return pick.kind === 'series' ? enter(app, pick.data, 'plan') : app.openBook(pick.id);
    if (a === 'create' || a === 'edit') {
      const old = a === 'edit' ? u : null;
      dialog(
        old ? 'Editar universo' : 'Crear universo',
        field('name', 'Nombre del universo', old?.name, true) +
          field('description', 'Descripción', old?.description, false, true) +
          (old ? '' : hint('La primera obra será ' + s.name + '.')),
        'Guardar',
        (v) => {
          if (old) return modify((next) => Object.assign(next, v));
          apply(
            [
              ...worlds,
              {
                id: uuid(),
                ...v,
                works: [{ kind: 'series', id: s.id }],
                connections: [],
                identities: [],
              },
            ],
            { world: worlds.length }
          );
        }
      );
    }
    if (a === 'link') {
      if (!available.length)
        return dialog(
          'Vincular obra',
          hint('Crea otra serie o libro independiente desde la biblioteca.')
        );
      dialog(
        'Vincular obra',
        choice('work', 'Obra', choices(available), '0') +
          (works.length
            ? choice('origin', 'Conectar con', choices(works), String(selected)) +
              choice('kind', 'Vínculo', {
                sharedWorld: 'Comparten mundo',
                spinOffOf: 'La nueva obra deriva de la elegida',
              }) +
              field('note', 'Qué comparten')
            : '') +
          hint('Los contenidos de cada obra se mantienen independientes.'),
        'Vincular',
        (v) => {
          const w = available[v.work];
          modify(
            (next) => {
              next.works.push({ kind: w.kind, id: w.id });
              if (works.length)
                next.connections.push({
                  id: uuid(),
                  from: w.key,
                  to: works[v.origin].key,
                  kind: v.kind,
                  note: v.note,
                });
            },
            { pick: works.length }
          );
        }
      );
    }
    if (a === 'unlink')
      dialog(
        'Desvincular obra',
        `<p>${esc(pick.data.name)} seguirá en la biblioteca. Se retirarán ${related.length} conexiones y su participación en ${shared.length} referencias.</p>`,
        'Desvincular',
        () => modify((next) => unlinkWork(next, pick.key))
      );
    if (a === 'deleteWorld')
      dialog(
        'Eliminar universo',
        hint(
          'Se eliminarán solo la agrupación y sus conexiones. Las series y libros seguirán en la biblioteca.'
        ),
        'Eliminar universo',
        () =>
          apply(
            worlds.filter((v) => v !== u),
            { world: 0 }
          )
      );
    if (a === 'identity') {
      const left = entries(pick),
        right = works
          .filter((w) => w !== pick)
          .flatMap((w) => entries(w).map((v) => ({ ...v, w })));
      if (!left.length || !right.length)
        return dialog(
          'Conectar fichas',
          hint('Crea primero una ficha del mismo tipo en ambas obras.')
        );
      const d = dialog(
        'Conectar fichas',
        field('label', 'Nombre compartido', '', true) +
          choice(
            'left',
            pick.data.name,
            left.map((v) => kindNames[v.kind] + ' · ' + v.name),
            '0'
          ) +
          '<div data-right></div>' +
          hint('Confirma que son la misma identidad. El vínculo no copia ni actualiza campos.'),
        'Confirmar vínculo',
        (v) => {
          const first = left[v.left],
            other = right[v.right];
          if (!other || other.kind !== first.kind) throw new Error('Elige fichas del mismo tipo.');
          const refs = [
            { work: pick.key, entryId: first.id },
            { work: other.w.key, entryId: other.id },
          ];
          if (
            u.identities.some(
              (i) =>
                i.kind === first.kind &&
                refs.every((r) => i.refs.some((t) => t.work === r.work && t.entryId === r.entryId))
            )
          )
            throw new Error('Estas fichas ya están conectadas.');
          modify(
            (next) => next.identities.push({ id: uuid(), kind: first.kind, label: v.label, refs }),
            { pick: selected }
          );
        }
      );
      const input = d.querySelector('[name=left]');
      input.onchange = () => {
        const opts = Object.fromEntries(
          right.flatMap((v, i) =>
            v.kind === left[input.value].kind ? [[i, v.w.data.name + ' · ' + v.name]] : []
          )
        );
        d.querySelector('[data-right]').innerHTML = Object.keys(opts).length
          ? choice('right', 'Ficha equivalente', opts)
          : hint('No hay otra ficha de este tipo.');
      };
      input.onchange();
    }
    if (a === 'forget')
      dialog('Retirar referencia', hint('Las fichas se conservan en ambas obras.'), 'Retirar', () =>
        modify((next) => next.identities.splice(x, 1), { pick: selected })
      );
  }
  return {
    html,
    action,
    mount(root) {
      selectWork(root, works[state.pick] ? state.pick : 0);
      const select = root.querySelector('[name=universe]');
      if (select) select.onchange = () => go('universe', { world: Number(select.value) });
    },
  };
}
