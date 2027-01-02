import { removeCard, retireTemplate, templatePicture } from '../../domain/world/maintenance.js';
import { specialized } from '../../domain/world/atlas.js';
import { revise } from '../../domain/world/model.js';
import '../../styles/world.css';
import { jump } from '../../editor/positions.js';
import { esc, btn, ic, bind, dialog, select } from '../series/shared.js';
import {
  draft,
  validateWorld,
  key,
  ref,
  templates,
  version,
  relations,
  fieldTypes,
  dimensions,
} from '../../domain/world/model.js';
import {
  labels,
  directory,
  connections,
  occurrences,
  matches,
} from '../../domain/world/directory.js';
import { protectedBook } from '../../domain/series.js';
import { seal, sky } from './art.js';
import { entryForm, newTemplate, fieldForm, relationForm, shareForm } from './forms.js';

import { renderAtlas } from './atlas.js';
import { atlasPages, pageByKind, worldPages } from './pages.js';
import { societyView } from './societies.js';
import { enter } from '../series/shared.js';
const art = () => sky(['grafito', 'brasas'].includes(document.documentElement.dataset.theme));
const linkText = (l) => [relations[l.type], l.role, l.label].filter(Boolean).join(' · ');
const tabs = (items, value, action) =>
  Object.entries(items)
    .map(([k, title]) => btn(title, action + ':' + k, '', k === value ? 'chosen' : ''))
    .join('');
const badge = (e) =>
  e.picture
    ? `<img class="seal" style="border-radius:50%;object-fit:cover;aspect-ratio:1" alt="" src="${esc(e.picture)}">`
    : seal(e.kind);
function entity(e, desc) {
  return `<button class="entity" data-sg="open:${e.i}">${badge(e)}<span class="grow"><strong>${esc(e.title)}</strong><small>${esc(desc || e.category)}</small></span>${ic('chevron-right')}</button>`;
}
function design(ts, t, rows, w) {
  const restore = templates(w, true)
    .filter((x) => x.retired)
    .map((x, i) => btn('Restaurar ' + x.name, 'restoreTpl:' + i, 'rotate-left', 'text'))
    .join('');
  if (!t) return '<div class="box"><p>Crea o restaura una plantilla.</p>' + restore + '</div>';
  return `<div class="split"><div class="box"><div class="kicker">Plantillas disponibles</div>${restore}${ts.map((x, i) => `<button class="entity ${x === t ? 'lit' : ''}" data-sg="tpl:${i}">${badge(x)}<span class="grow"><strong>${esc(x.name)}</strong><small>${x.fields.length} campos</small></span>${ic('chevron-right')}</button>`).join('')}</div>
 <div class="box fields"><div class="kicker">${rows.filter((e) => e.templateId === t.id).length} fichas</div><h2>${esc(t.name)}</h2><div class="row">${btn('Editar plantilla', 'editTpl', 'pen', 'text')}${btn('Eliminar plantilla', 'removeTpl', 'trash', 'text')}</div>
 <p>Define qué quieres recordar en cada ficha. Las anteriores conservan sus campos.</p>
 ${t.fields.map((f, i) => `<div class="row"><span class="grow">${esc(f.label)}<small>${fieldTypes[f.type]}${f.required ? ' · Obligatorio' : ''}${f.options ? ' · ' + esc(f.options.map((x) => x.label).join(', ')) : ''}</small></span>${btn('Editar', 'field:' + i, 'pen', 'text') + btn('Eliminar campo', 'removeField:' + i, 'trash', 'text')}</div>`).join('')}
 ${btn('Añadir campo', 'field', 'plus', 'dashed')}<hr>${btn('Crear ficha con esta plantilla', 'use', 'plus', 'primary')}</div></div>`;
}
function details({ e, get, edges, marks, w, series, tab }) {
  const fields = version(w, e)?.fields || [];
  const info = fields
    .map((f) => {
      const v = e.values[f.id];
      const value =
        v == null
          ? 'Sin definir'
          : f.type === 'ref'
            ? btn(get(v).title, 'open:' + get(v).i, 'link', 'text')
            : esc(
                f.type === 'choice'
                  ? f.options.find((o) => o.id === v)?.label
                  : f.type === 'boolean'
                    ? v
                      ? 'Sí'
                      : 'No'
                    : v
              );
      return `<div><dt>${esc(f.label)}</dt><dd>${value}</dd></div>`;
    })
    .join('');
  const related = edges
    .map(
      ({ l, other }, i) =>
        `<div class="row"><div class="grow">${entity(other, linkText(l))}</div>${l.id && tab === 'links' ? btn('Editar', 'editLink:' + i, 'pen', 'text') + btn('Quitar', 'unlink:' + i, '', 'text') : ''}</div>`
    )
    .join('');
  const view = `<section class="box"><h2>Fichas vinculadas</h2>${related || '<p>Conecta esta ficha con una persona, un lugar u otro elemento de tu mundo.</p>'}${btn('Añadir vínculo', 'link', 'plus', 'dashed')}</section>`;
  const endpoints = (e.items || [])
    .map(
      (item) => `
    ${item.book ? '<div><dt>Entrega</dt><dd>' + esc(item.book) + '</dd></div>' : ''}
    <div><dt>Tipo</dt><dd>${esc(item.type)}</dd></div>
    <div><dt>Origen</dt><dd>${esc(item.from)}</dd></div>
    <div><dt>Destino</dt><dd>${esc(item.to)}</dd></div>
    ${item.description ? '<div><dt>Descripción</dt><dd>' + esc(item.description) + '</dd></div>' : ''}
    ${item.disabled ? '<div><dt>Grafo</dt><dd>Oculta</dd></div>' : ''}`
    )
    .join('');
  const basic = `<div class="box"><h2>Información</h2><dl>${endpoints}${info}
 ${e.measure ? `<div><dt>Equivalencia</dt><dd>${e.measure.n}/${e.measure.d} · ${esc(get(ref(e.measure.baseId)).title)} · ${dimensions[e.measure.dimension]}</dd></div>` : ''}
 ${e.aliases?.length ? '<div><dt>Otros nombres</dt><dd>' + esc(e.aliases.join(', ')) + '</dd></div>' : ''}
 <div><dt>Etiquetas</dt><dd>${esc(e.tags.join(' · ') || 'Sin etiquetas')}</dd></div></dl>
 ${e.templateRevision ? '<small>Plantilla · ' + esc(e.category) + '</small>' : '<p>Esta ficha procede de ' + (series ? 'Catálogo común' : 'tu libro') + '. Puedes añadir etiquetas y campos propios aquí.</p>'}</div>`;
  return (
    `<div class="hero dossier">${art()}${badge(e)}<div><div class="kicker">${esc(e.category)}</div><h2>${esc(e.title)}</h2><p>${esc(e.summary)}</p></div></div>
 <div class="tabs">${tabs({ info: 'Información', links: 'Vínculos · ' + edges.length, marks: 'Menciones · ' + marks.length }, tab, 'tab')}</div>` +
    (tab === 'links'
      ? view
      : tab === 'marks'
        ? `<div class="box"><h2>Apariciones en el manuscrito</h2>${marks.map(({ book, item, mark }, i) => `<div class="bookline"><div class="grow"><strong>${esc(book.name + ' · ' + (item?.title || 'Texto retirado'))}</strong><p>…${esc(mark.before)}<b>${esc(mark.text)}</b>${esc(mark.after)}…</p>${mark.state !== 'active' ? '<small>Requiere revisión</small>' : ''}</div>${item ? btn('Ver texto', 'jump:' + i, 'arrow-right', 'text') : ''}${!series ? btn('Desvincular', 'detach:' + i, '', 'text') : ''}</div>`).join('') || '<p>En una escena o capítulo escribe @ y el comienzo del nombre. Selecciona una sugerencia para crear una mención.</p>'}</div>`
        : `<div class="split">${basic}${view}</div>`)
  );
}
export function renderWorld(app, owner, page) {
  if (Object.hasOwn(atlasPages, page)) return renderAtlas(app, owner, page);
  const state = {};
  const main = app.els.main,
    series = !!owner.members,
    books = app.workspace.books;
  let selected = app.state.worldTarget,
    tab = 'info',
    templateId,
    query = '',
    kind = '',
    tag = '',
    compact = false;
  delete app.state.worldTarget;
  function draw(focus) {
    const w = draft(owner),
      ts = templates(w).filter((x) => !pageByKind[x.kind]),
      t = ts.find((x) => x.id === templateId) || ts[0],
      rows = directory(owner, w, books);
    for (const row of rows) if (row.templateId) row.picture = templatePicture(w, row);
    const index = new Map(rows.map((x) => [key(x.r), x]));
    const get = (r) => index.get(key(r)),
      e = selected && get(selected);
    const edges = new Map(rows.map((x) => [x, []])),
      all = connections(w, rows);
    for (const l of all) {
      const a = get(l.from),
        b = get(l.to);
      if (a && b) {
        edges.get(a).push({ l, other: b });
        edges.get(b).push({ l: l.type === 'endpoint' ? { ...l, label: 'Relación' } : l, other: a });
      }
    }
    const marks = occurrences(owner, w, books).filter((x) => get(x.target) === e);
    const active = edges.get(e) || [];
    const save = (target, id, current = w) => {
      try {
        validateWorld({ ...owner, world: current }, books);
      } catch (err) {
        Object.assign(w, draft(owner));
        throw err;
      }
      owner.world = current;
      owner.updatedAt = new Date().toISOString();
      app.persist();
      if (id) templateId = id;
      if (target) {
        if (!e || get(target) !== e) tab = 'info';
        selected = target;
      }
      draw();
    };
    const ctx = { app, owner, rows, w, save };
    const title = worldPages[page][0];
    const society = !e && societyView({ ...ctx, entity, get, edges, tabs }, page, state, draw);
    const heading = e
      ? btn('Volver a ' + title, 'back', 'arrow-left', 'text')
      : `<h1>${title}</h1>`;
    const actions =
      society?.buttons ||
      (e
        ? (series && e.r.kind === 'entry' ? btn('Compartir', 'share', 'share-nodes') : '') +
          (pageByKind[e.kind]
            ? btn('Abrir en ' + atlasPages[pageByKind[e.kind]][0], 'special', 'book-open')
            : '') +
          btn('Editar ficha', 'edit', 'pen', 'primary') +
          (e.r.kind === 'entry' && !specialized(e.kind)
            ? btn('Eliminar ficha', 'removeEntry', 'trash', 'text')
            : '')
        : page === 'templates'
          ? btn('Nueva plantilla', 'newTpl', 'plus', 'primary')
          : btn('Nueva ficha', 'new', 'plus', 'primary'));
    const options = Object.fromEntries(rows.map((x) => [x.kind, labels[x.kind]]));
    const tags = Object.fromEntries(rows.flatMap((x) => x.tags).map((x) => [x, x]));
    const intro = `<div class="hero">${art()}<div><div class="kicker">${series ? 'Mundo compartido' : 'Mundo del libro'}</div><h2>${esc(owner.name)}</h2><p>${rows.length} fichas · ${all.length} vínculos${series ? ' · ' + owner.members.length + ' entregas' : ''}</p></div></div>`;
    const filters = `<div class="filters"><input type="search" name="world-search" placeholder="Buscar ficha o alias…" aria-label="Buscar fichas" value="${esc(query)}">${select('kind', { '': 'Todas las categorías', ...options }, kind, 'Categoría')}${select('tag', { '': 'Todas las etiquetas', ...tags }, tag, 'Etiqueta')}<div class="seg">${tabs({ grid: 'Tarjetas', list: 'Lista' }, compact ? 'list' : 'grid', 'format')}</div></div><div data-results></div>`;
    const content =
      society?.html ||
      (e
        ? details({ e, get, edges: active, marks, w, series, tab })
        : page === 'templates'
          ? design(ts, t, rows, w)
          : page === 'share'
            ? `<div class="box"><h2>Copias por entrega</h2><p>Elige qué libros reciben cada ficha. Revisa los cambios antes de aplicarlos.</p>${
                rows
                  .filter((x) => x.r.kind === 'entry')
                  .map(
                    (x) =>
                      `<div class="row"><div class="grow">${entity(x, w.bindings.filter((b) => b.entryId === x.id).length + ' entregas vinculadas')}</div>${btn('Compartir', 'share:' + x.i, 'share-nodes')}</div>`
                  )
                  .join('') || '<p>Crea tu primera ficha para compartirla.</p>'
              }</div>`
            : intro + filters);
    main.innerHTML = `<div class="nl-world"><div class="crumb row">${ic(series ? 'layer-group' : 'book')} ${esc(owner.name)} ${ic('chevron-right')} ${esc(title)}</div><div class="spread top">${heading}<div class="row">${actions}</div></div>${content}</div>`;
    const root = main.firstElementChild;
    function results() {
      const found = rows.filter(
        (x) =>
          (!kind || x.kind === kind) && (!tag || x.tags.includes(tag)) && matches(x, query, true)
      );
      const area = root.querySelector('[data-results]');
      area.innerHTML =
        `<h2>${query || tag || kind ? 'Resultados' : 'Todas las fichas'} · ${found.length}</h2>` +
        (found.length
          ? `<div class="${compact ? 'rows box' : 'cards'}">${found.map((x) => (compact ? entity(x, x.items ? [x.category, x.summary].filter(Boolean).join(' · ') : '') : `<button class="card" data-sg="open:${x.i}"><span class="cardtop">${badge(x)}<span><span class="kicker">${esc(x.category)}</span><strong>${esc(x.title)}</strong></span></span><span class="desc">${esc(x.summary || x.aliases?.join(' · ') || 'Sin descripción')}</span><span class="spread foot"><span>${ic('link')} ${edges.get(x).length} vínculos</span><span>${esc(x.tags.slice(0, 2).join(' · '))}</span></span></button>`)).join('')}</div>`
          : `<div class="box empty"><h2>${rows.length ? 'No hay coincidencias' : 'Empieza a construir tu mundo'}</h2><p>${rows.length ? 'Cambia la búsqueda o los filtros.' : 'Crea una ficha, por ejemplo la Orden del Faro, y vincúlala con tus personajes.'}</p>${rows.length ? btn('Limpiar filtros', 'clear') : btn('Crear primera ficha', 'new', 'plus')}</div>`);
      bind(area, action);
    }
    function reset() {
      query = kind = tag = '';
    }
    function action(a, x) {
      const edge = active[x]?.l,
        occ = marks[x];
      switch (a) {
        case 'special': {
          app.state.atlasSelection = { entry: e.id };
          const target = pageByKind[e.kind];
          return series ? enter(app, owner, target) : app.setView(target);
        }
        case 'navigate':
          return series ? enter(app, owner, x) : app.setView(x);
        case 'focus':
        case 'filter':
        case 'dimension':
        case 'pact':
        case 'connect':
        case 'change':
        case 'create':
          return society.action(a, x);
        case 'back':
          selected = null;
          break;
        case 'open':
          selected = rows[x].r;
          tab = 'info';
          break;
        case 'tab':
          tab = x;
          break;
        case 'format':
          compact = x === 'list';
          break;
        case 'clear':
          reset();
          break;
        case 'new':
          return society ? society.action(a) : entryForm(ctx);
        case 'edit':
          return entryForm(ctx, e);
        case 'dropPact':
          return dialog(
            'Eliminar pacto',
            '<p>Se eliminará solo esta relación. Se conservan las dos fichas.</p>',
            'Eliminar',
            () => {
              w.links.splice(Number(x), 1);
              save();
            }
          );
        case 'removeEntry':
          return dialog(
            'Eliminar ficha',
            '<p>¿Eliminar «' +
              esc(e.title) +
              '» y sus vínculos? Las menciones conservarán el texto.</p>',
            'Eliminar',
            () => {
              removeCard(w, e.id, owner, app.workspace.series);
              selected = null;
              save();
            }
          );
        case 'editTpl':
          return newTemplate(ctx, t);
        case 'removeTpl':
          return dialog(
            'Eliminar plantilla',
            '<p>Se retirará «' +
              esc(t.name) +
              '» de las opciones para nuevas fichas. Se conservan las fichas existentes.</p>',
            'Eliminar',
            () => {
              retireTemplate(w, t);
              templateId = null;
              save();
            }
          );
        case 'restoreTpl': {
          const item = templates(w, true).filter((x) => x.retired)[x];
          delete item.retired;
          return save(null, item.id);
        }
        case 'removeField':
          return dialog(
            'Eliminar campo',
            '<p>Las fichas nuevas ya no incluirán «' +
              esc(t.fields[x].label) +
              '». Las existentes conservarán sus datos.</p>',
            'Eliminar',
            () => {
              revise(
                w,
                t,
                t.fields.filter((_, i) => i !== Number(x))
              );
              save(null, t.id);
            }
          );
        case 'tpl':
          templateId = ts[x].id;
          break;
        case 'use':
          return entryForm(ctx, null, t);
        case 'newTpl':
          return newTemplate(ctx);
        case 'field':
          return fieldForm(ctx, t, t.fields[x]);
        case 'share':
          return shareForm(ctx, e || rows[x]);
        case 'link':
          return relationForm(ctx, e);
        case 'editLink':
          return relationForm(ctx, e, edge.type, edge);
        case 'unlink':
          return dialog(
            'Quitar vínculo',
            '<p>Las dos fichas se conservarán.</p>',
            'Quitar vínculo',
            () => {
              w.links = w.links.filter((l) => l.id !== edge.id);
              save(e.r);
            }
          );
        case 'detach':
          return dialog(
            'Desvincular mención',
            '<p>El texto del manuscrito se conservará.</p>',
            'Desvincular',
            () => {
              w.mentions = w.mentions.filter((m) => m.id !== occ.mark.id);
              save(e.r);
            }
          );
        case 'jump': {
          const { book, ch, item, mark } = occ;
          if (protectedBook(app.workspace, book.id))
            return dialog(
              item.title,
              '<p>Entrega protegida</p><blockquote>' +
                esc(mark.before + mark.text + mark.after) +
                '</blockquote>'
            );
          if (series) app.openBook(book.id);
          app.state.chapterId = ch.id;
          app.state.sceneId = mark.source.kind === 'scene' ? item.id : null;
          app.setView(app.state.sceneId ? 'scene' : 'chapterText');
          const host = app.editor?.host;
          if (host && mark.state === 'active')
            requestAnimationFrame(() => {
              if (host.isConnected) jump(host, mark.start);
            });
          return;
        }
      }
      if (['open', 'back', 'page'].includes(a)) main.scrollTop = 0;
      draw(a + ':' + x);
    }
    bind(root, action);
    if (society) society.mount(root);
    if (root.querySelector('[data-results]')) {
      root.querySelector('input').oninput = (ev) => {
        query = ev.target.value;
        results();
      };
      root.querySelector('[name=kind]').onchange = (ev) => {
        kind = ev.target.value;
        results();
      };
      root.querySelector('[name=tag]').onchange = (ev) => {
        tag = ev.target.value;
        results();
      };
      results();
    }
    if (focus)
      (
        root.querySelector('[data-sg="' + focus + '"]') || root.querySelector('[data-sg=back]')
      )?.focus({ preventScroll: true });
  }
  draw(selected ? 'special' : undefined);
}
