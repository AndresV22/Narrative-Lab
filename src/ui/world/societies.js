import { dialog, btn, select, esc, ic } from '../series/shared.js';
import { seal } from './art.js';
import {
  dimensions,
  relations,
  group,
  ref,
  convert,
  templates,
  version,
} from '../../domain/world/model.js';
import { relationForm, entryForm } from './forms.js';

const families = {
  groups: ['organization', 'faction'],
  peoples: ['culture', 'religion', 'civilization'],
  politics: ['government', 'economy'],
};
const choose = (name, list, current, label) =>
  select(name, Object.fromEntries(list.map((x) => [x.i, x.title])), String(current?.i), label);
const pact = (l) => ['ally', 'rival'].includes(l.type);
const plus = (label, action) => btn(label, action, 'plus', 'text');
const create = (k, label) => btn(label, 'create:' + k, 'plus', 'primary');
const empty = (text, action) =>
  `<div class="box empty"><h2>Da el primer paso</h2><p>${text}</p>${action}</div>`;
function groups(ctx, items, x) {
  const { edges, get, entity, w } = ctx;
  const links = edges.get(x);
  const members = links.filter(({ l }) => l.type === 'member');
  const parent = links.find(({ l }) => l.type === 'partOf' && get(l.from) === x);
  const children = links.filter(({ l }) => l.type === 'partOf' && get(l.to) === x);
  const external = links.filter(({ l }) => pact(l));
  return `<div class="filters">${choose('focus', items, x, 'Organización o facción')}${btn('Ver alianzas', 'navigate:pacts', 'handshake')}</div>
 <div class="split even"><section class="box tree"><div class="spread"><h2>Jerarquía</h2>${plus('Añadir subgrupo', 'connect:partOf')}</div>
 ${parent ? entity(parent.other, 'Grupo superior') + '<div class="stem"></div>' : ''}
 <div class="central">${seal(x.kind)}<h2>${esc(x.title)}</h2><p>${esc(x.summary)}</p>${btn('Abrir ficha', 'open:' + x.i, 'arrow-right', 'text')}</div>
 ${children.map(({ other }) => '<div class="stem"></div>' + entity(other, 'Grupo subordinado')).join('')}
 </section><div><section class="box"><div class="spread"><h2>Miembros · ${members.length}</h2>${plus('Añadir miembro', 'connect:member')}</div>
 ${members.map(({ l, other }) => `<div class="row"><div class="grow">${entity(other, [l.role, l.label].filter(Boolean).join(' · '))}</div>${btn('Editar cargo', 'change:' + w.links.indexOf(l), 'user-pen', 'text')}</div>`).join('') || '<p>Asigna un cargo a un personaje del libro o del catálogo común.</p>'}</section>
 <section class="box"><h2>Relaciones exteriores</h2>${external.map(({ l, other }) => entity(other, relations[l.type])).join('') || '<p>Registra alianzas y rivalidades entre grupos.</p>'}${plus('Nuevo pacto', 'connect:ally')}</section></div></div>`;
}
function mapView({ rows, w, get, tabs }, state) {
  const links = w.links.filter((l) => pact(l) && (!state.filter || state.filter === l.type));
  const chosen = links.find((l) => l.id === state.pact) || links[0];
  const nodes = rows.filter(
    (x) =>
      group(x.kind) && (!state.filter || links.some((l) => get(l.from) === x || get(l.to) === x))
  );
  const lit = (x) => chosen && (get(chosen.from) === x || get(chosen.to) === x);
  const point = (i) => ({
    x: i % 2 === 0 ? 25 : 75,
    y: (100 * (Math.floor(i / 2) + 0.5)) / Math.ceil(nodes.length / 2),
  });
  const at = (r) => point(nodes.indexOf(get(r)));
  const line = (l) => {
    const a = at(l.from),
      b = at(l.to);
    const bend = a.x === b.x && Math.abs(a.y - b.y) > 110 / Math.ceil(nodes.length / 2);
    return `<path d="M${a.x} ${a.y} ${bend ? 'Q' + (a.x === 25 ? -20 : 120) + ' ' + (a.y + b.y) / 2 : 'L'} ${b.x} ${b.y}" fill="none" vector-effect="non-scaling-stroke" stroke-width="${l === chosen ? 4 : 2}" stroke="var(--${l.type === 'rival' ? 'danger' : 'accent'})" ${l.type === 'rival' ? 'stroke-dasharray="6 5"' : ''}/>`;
  };
  return (
    `<div class="tabs">${tabs({ all: 'Todas', ally: 'Alianzas', rival: 'Rivalidades' }, state.filter || 'all', 'filter')}</div>` +
    (!nodes.length
      ? empty(
          'Se necesitan dos grupos para registrar un pacto. Crea una organización o cambia el filtro.',
          create('organization', 'Nueva organización')
        )
      : `<div class="split network"><section class="box"><div class="row legend"><span>Alianza</span><span>Rivalidad</span></div>
 <div class="map" style="height:${Math.max(400, Math.ceil(nodes.length / 2) * 188)}px">
 <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">${links.map(line).join('')}</svg>
 ${nodes.map((x, i) => `<button class="node ${lit(x) ? 'lit' : ''}" data-sg="open:${x.i}" style="left:${point(i).x}%;top:${point(i).y}%">${seal(x.kind)}<span>${esc(x.title)}</span></button>`).join('')}</div></section>
 <section class="box"><h2>Acuerdos y conflictos</h2>${links.map((l) => `<button class="pact ${l === chosen ? 'lit' : ''}" aria-pressed="${l === chosen}" data-sg="pact:${w.links.indexOf(l)}"><strong class="kicker ${l.type === 'rival' ? 'rival' : ''}">${ic(l.type === 'rival' ? 'bolt' : 'handshake')} ${relations[l.type]}</strong>${esc(get(l.from).title + ' y ' + get(l.to).title)}${l === chosen ? ' <span>' + esc(l.label) + '</span>' : ''}</button>`).join('') || '<p>Crea dos grupos y elige Nuevo pacto para conectarlos.</p>'}
 ${chosen ? btn('Editar pacto', 'change:' + w.links.indexOf(chosen), 'pen', 'text') + btn('Eliminar pacto', 'dropPact:' + w.links.indexOf(chosen), 'trash', 'text') + '<small>Selecciona una relación para resaltarla en el mapa.</small>' : ''}</section></div>`)
  );
}
function societies({ w, entity, get, edges }, items, x) {
  const display = (f) => {
    const v = x.values[f.id];
    if (v == null) return 'Sin definir';
    return esc(
      f.type === 'ref'
        ? get(v).title
        : f.type === 'choice'
          ? f.options.find((o) => o.id === v)?.label
          : f.type === 'boolean'
            ? v
              ? 'Sí'
              : 'No'
            : v
    );
  };
  const trade = x.kind === 'economy',
    council = x.kind === 'government';
  const links = edges.get(x);
  return `<div class="split"><div class="box"><h2>${council || trade ? 'Gobiernos y economías' : 'Culturas, religiones y civilizaciones'}</h2>
 ${items.map((y) => `<button class="entity ${y === x ? 'lit' : ''}" aria-pressed="${y === x}" data-sg="focus:${y.i}">${seal(y.kind)}<span class="grow"><strong>${esc(y.title)}</strong><small>${esc(y.category)}</small></span>${ic('chevron-right')}</button>`).join('')}</div>
 <div><section class="box"><div class="headcard">${seal(x.kind)}<div><span class="kicker">${esc(x.category)}</span><h2>${esc(x.title)}</h2></div></div>
 <p>${esc(x.summary)}</p><dl>${version(w, x)
   .fields.map((f) => `<div><dt>${esc(f.label)}</dt><dd>${display(f)}</dd></div>`)
   .join('')}</dl>
 ${btn('Abrir ficha', 'open:' + x.i, 'arrow-right', 'text')}</section><section class="box"><h2>${trade ? 'Comercio y unidades' : council ? 'Territorios y vínculos' : 'Fichas relacionadas'}</h2>
 ${links.map(({ l, other }) => entity(other, l.label || relations[l.type])).join('') || '<p>Conecta esta ficha con otra para explicar cómo se relacionan.</p>'}
 <div class="row">${trade ? plus('Socio comercial', 'connect:trades') + plus('Moneda o unidad', 'connect:uses') : council ? plus('Civilización gobernada', 'connect:governs') : plus('Añadir vínculo', 'connect:related')}</div></section></div></div>`;
}
function converter({ tabs, rows, get, entity }, dimension) {
  const list = rows.filter((x) => x.measure?.dimension === dimension);
  const nav = `<div class="tabs">${tabs(dimensions, dimension, 'dimension')}</div>`;
  if (!list.length)
    return {
      html:
        nav +
        empty(
          'Define una unidad base con valor 1/1. Añade después otra del mismo sistema, por ejemplo un cobre que valga 1/12 de una corona.',
          btn('Crear base', 'new', 'plus')
        ),
    };
  const label = (x) => x.values.f0 || x.title;
  return {
    html:
      nav +
      `<div class="split even"><section class="box"><h2>Equivalencias</h2>${list
        .map((x) => {
          const b = get(ref(x.measure.baseId));
          return entity(
            x,
            x === b
              ? 'Unidad de referencia'
              : x.measure.d + ' ' + label(x) + ' = ' + x.measure.n + ' ' + label(b)
          );
        })
        .join('')}</section><section class="box converter"><h2>Convertir una cantidad</h2>
 <div class="amount"><label>Cantidad<input name="amount" inputmode="decimal" value="1"></label><label>De ${choose('from', list, list[0], 'Unidad de origen')}</label></div><div class="row"><label class="grow">A <span data-to></span></label>${btn('Intercambiar', 'swap', 'arrow-right-arrow-left', 'text')}</div>
 <div class="total"><small>Resultado</small><output aria-live="polite"></output></div></section></div><div class="hint">${ic('circle-info')} Estas equivalencias son de consulta. Convertir una cantidad conserva el texto de las escenas.</div>`,
    mount(root) {
      const amount = root.querySelector('[name=amount]'),
        from = root.querySelector('[name=from]'),
        out = root.querySelector('output'),
        swap = root.querySelector('[data-sg=swap]');
      let to;
      function refresh() {
        if (!to.value) {
          out.textContent = 'Añade otra unidad con la misma base.';
          return;
        }
        const x = rows[from.value],
          y = rows[to.value];
        try {
          out.textContent = convert(amount.value, x.measure, y.measure) + ' ' + label(y);
        } catch (err) {
          out.textContent = err.message;
        }
      }
      function targets(current) {
        const options = list.filter(
          (x) => x.i !== Number(from.value) && x.measure.baseId === rows[from.value].measure.baseId
        );
        root.querySelector('[data-to]').innerHTML = choose(
          'to',
          options,
          current || options[0],
          'Unidad de destino'
        );
        to = root.querySelector('[name=to]');
        to.onchange = refresh;
        swap.disabled = !options.length;
        refresh();
      }
      swap.onclick = () => {
        const prev = rows[from.value];
        from.value = to.value;
        targets(prev);
      };
      amount.oninput = refresh;
      from.onchange = () => targets();
      targets();
    },
  };
}
export function societyView(ctx, page, state, draw) {
  const { w, rows } = ctx,
    types = families[page];
  const list = rows.filter((x) => types?.includes(x.kind)),
    x = list.find((x) => x.i === state.focus) || list[0];
  const dimension = state.dimension || 'money';
  const type = page === 'measures' ? (dimension === 'money' ? 'currency' : 'unit') : types?.[0];
  const view =
    page === 'pacts'
      ? { html: mapView(ctx, state) }
      : page === 'measures'
        ? converter(ctx, dimension)
        : !types
          ? null
          : !x
            ? {
                html: empty(
                  'Crea una ficha con una de las plantillas de esta sección. Después podrás relacionarla con otras.',
                  btn('Crear ficha', 'new', 'plus')
                ),
              }
            : { html: page === 'groups' ? groups(ctx, list, x) : societies(ctx, list, x) };
  if (!view) return;
  const options = {
    groups: 'Nueva organización o facción',
    peoples: 'Nueva ficha',
    politics: 'Nuevo gobierno o economía',
    measures: dimension === 'money' ? 'Nueva moneda' : 'Nueva unidad',
  };
  const connect = { ...ctx, save: () => ctx.save() };
  return {
    ...view,
    buttons:
      page === 'pacts'
        ? btn('Nuevo pacto', 'connect:ally', 'plus', 'primary')
        : btn(options[page], 'new', 'plus', 'primary'),
    action(a, id) {
      if (a === 'connect' || a === 'change') {
        const link = a === 'change' ? w.links[id] : null;
        return relationForm(connect, x, a === 'connect' ? id : link.type, link);
      }
      if (a === 'new' || a === 'create') {
        const t = templates(w).find((t) => t.kind === (id || type));
        if (!t)
          return dialog(
            'Plantilla retirada',
            '<p>Abre Plantillas para restaurar esta categoría.</p>'
          );
        return entryForm({ ...ctx, dimension }, null, t);
      }
      if (a === 'filter') state.filter = id === 'all' ? null : id;
      else if (a === 'dimension') state.dimension = id;
      else if (a === 'focus') state.focus = Number(id);
      else if (a === 'pact') state.pact = w.links[id].id;
      else return;
      draw(a + ':' + id);
    },
    mount(root) {
      view.mount?.(root);
      const select = root.querySelector('[name=focus]');
      if (select)
        select.onchange = () => {
          state.focus = Number(select.value);
          const parent = root.parentElement;
          draw();
          parent?.querySelector('[name=focus]')?.focus();
        };
    },
  };
}
