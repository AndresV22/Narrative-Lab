import { unlinkWork } from '../../domain/saga.js';
import { uuid } from '../../core/utils.js';
import {
  syncCatalog,
  move,
  orders,
  volumes,
  separate,
  seriesBackup,
  bookBackup,
  protectedBook,
} from '../../domain/series.js';
import {hasWorld,populated} from '../../domain/world/model.js'
import { downloadWorkspaceJson } from '../../domain/import-export-workspace.js';
import { lastWritingPosition } from '../../infrastructure/prefs.js';
import { draw, fragments } from '../reading-content.js';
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
  hero,
  enter,
  saveSeries,
} from './shared.js';
import { addVolume, editSeries } from './library.js';
import { openSeriesManual } from '../manual.js';

import { catalogIndex, candidates } from '../../domain/catalog.js';
import { catalogView, catalogActions, catalogSummary } from './catalog.js';
import { timeView, timeSummary } from './timeline.js';
import { worldPages } from '../world/pages.js';
import { renderWorld } from '../world/explorer.js';
import { sagaPages, renderSaga } from './saga.js';
const pages = {
  home: ['Inicio de la serie', 'house'],
  books: ['Entregas', 'book-open'],
  notes: ['Sinopsis y notas', 'feather-pointed'],
  ...worldPages,
  catalog: ['Catálogo común', 'book-atlas'],
  evolution: ['Evolución', 'route'],
  map: ['Mapa conjunto', 'diagram-project'],
  timeline: ['Línea de tiempo', 'timeline'],
  ...sagaPages,
  backup: ['Respaldos JSON', 'file-arrow-down'],
  settings: ['Configuración', 'gear'],
};
export function seriesNav(app, s, collapsed, nav) {
  const el = app.els.sidebar;
  const toggle = collapsed ? 'expand' : 'collapse';
  el.innerHTML = `<div class="p-2 flex flex-wrap justify-between gap-2"><button data-lib class="p-2" aria-label="Biblioteca">${ic('arrow-left')} ${collapsed ? '' : 'Biblioteca'}</button><button class="nl-chip" data-sidebar-${toggle} aria-label="${collapsed ? 'Expandir' : 'Contraer'} barra lateral">${ic('angles-' + (collapsed ? 'right' : 'left'))}</button></div>
<div class="flex-1 overflow-y-auto p-2" data-sidebar-nav>
${collapsed ? '' : `<div class="rn-series"><div class="flex p-2">${cover(s, 0, 'mini')}<div class="grow"><div class="eyebrow">Serie</div><h3>${esc(s.name)}</h3><small>${esc(s.author)}</small></div></div><hr></div>`}
${Object.entries(pages)
  .map(
    ([k, [t, i]]) =>
      `${!collapsed && ['world','groups','lexicon','geography','catalog', 'backup', 'plan'].includes(k) ? `<h4 class="px-3 mt-6 mb-2 text-xs uppercase tracking-widest font-semibold text-nl-muted">${k==='lexicon'?'Saberes y naturaleza':k==='geography'?'Territorio e historia':k === 'world' ? 'Construcción de mundos' : k === 'groups' ? 'Sociedades' : k === 'plan' ? 'Planificación' : k === 'backup' ? 'Administrar' : 'Mundo compartido'}</h4>` : ''}${nav('series-' + k, t, 'fa-' + i)}`
  )
  .join('')}</div>
<div class="shrink-0 p-2 border-t border-nl-border">
  ${nav('userManual', 'Manual de usuario', 'fa-book-bookmark')}
</div>`;
  el.querySelector('[data-lib]').onclick = () => app.closeBook();
  const manual = el.querySelector('[data-nav="userManual"]');
  manual.setAttribute('aria-haspopup', 'dialog');
  manual.onclick = openSeriesManual;
  for (const b of el.querySelectorAll('[data-nav^="series-"]')) {
    const page = b.dataset.nav.slice(7);
    if (page === app.state.series.page) {
      b.classList.add('bg-nl-raised');
      b.setAttribute('aria-current', 'page');
      b.scrollIntoView?.({ block: 'nearest' });
    }
    b.onclick = () => enter(app, s, page);
  }
}
function backup(s, books, scope) {
  return (
    title('Respaldos JSON', 'Elige qué quieres conservar o compartir.') +
    `<div class="grid"><div class="panel stack"><h2>${ic('file-arrow-down')} Exportar</h2>
${['Serie completa', 'Libro autónomo'].map((t, i) => `<label class="panel flex" style="justify-content:start"><input type="radio" name="scope" value="${i}" ${scope === i ? 'checked' : ''} ${i && !books.length ? 'disabled' : ''}><div><strong>${t}</strong><p>${i ? 'Una entrega con las fichas que utiliza.' : 'Todos los libros, catálogo, vínculos, órdenes y notas.'}</p></div></label>`).join('')}
${
  scope
    ? select(
        'exportBook',
        books.map((b) => b.name),
        '0',
        'Libro a exportar'
      )
    : ''
}
<small>${(scope ? books.some(hasWorld) : books.some(hasWorld)||populated(s.world)) ? 'Los respaldos con enciclopedia usan el esquema 10 u 11, según el contenido. Revisa el formato al descargar.' : scope ? 'Esquema 7 · Compatible con Rinconcito 1.8.0.' : s.saga ? 'Esquema 9 · Incluye el plan privado.' : 'Esquema 8 · Requiere una versión con series.'}</small>${btn('Revisar exportación', 'export', 'download', 'main')}</div>
<div class="panel stack"><h2>${ic('file-arrow-up')} Importar</h2><p>Los respaldos anteriores se abren como libros independientes. Para incorporarlos, vuelve a Entregas y pulsa Añadir entrega.</p>
<div class="detail"><h3>Antes de importar</h3><p>Revisa los identificadores coincidentes. Elige nuevos identificadores para conservar ambas versiones.</p></div>
${btn('Importar respaldo JSON', 'import', 'file-arrow-up')}</div></div>`
  );
}
function exportCopy(ws, s, b, legacy = false) {
  const data=b?bookBackup(b,legacy):seriesBackup(ws,s,legacy)
  const modern=data.schemaVersion>=10
  const records=b?[b]:[s,...ws.books.filter(book=>s.members.some(m=>m.bookId===book.id))]
  const blocks=records.flatMap(x=>[x,...(x.snapshots||[]).map(v=>v.payload)]).map(x=>x.world).filter(Boolean)
  const count=k=>blocks.reduce((n,w)=>n+(w[k]?.length||0),0)
  const omitted=legacy&&blocks.length?`<p>Se omiten ${count('entries')} fichas, ${count('extensions')} ampliaciones, ${count('templates')} versiones de plantilla, ${count('links')} vínculos y ${count('mentions')} menciones, incluidas las instantáneas. Se conserva el texto. Guarda antes el respaldo completo.</p>`:''
  dialog(
    'Revisar exportación',
    `<h3>${esc((b || s).name)}</h3><p>${modern?'Esquema '+data.schemaVersion+' · Incluye datos privados de construcción de mundos.' : b ? 'Se guardará este libro con su historial y sus fichas en esquema 7. Los campos adicionales pasarán a una nota de texto. Se omitirán los vínculos de serie y otros libros.' : (s.saga && !legacy ? 'Esquema 9 · Incluye secretos y material privado. ' : legacy ? 'Copia en esquema 8. Se excluyen el plan, cabos, continuidad y versiones de lectura. ' : 'Esquema 8 · ') + s.members.length + ' entregas con su historial, catálogo, notas y línea de tiempo. No incluye universos ni libros ajenos a la serie.'}</p>${omitted}`,
    'Descargar JSON',
    () =>
      downloadWorkspaceJson(
        data,
        (b || s).name + '.json'
      )
  );
}
export function renderSeries(app, s) {
  const ws = app.workspace,
    state = app.state.series,
    main = app.els.main;
  const { page, order = 'publication', topic = 'synopsis', scope = 0 } = state;
  const index = catalogIndex(s, syncCatalog(s, ws.books));
  const map = new Map(ws.books.map((b) => [b.id, b]));
  const books = s.orders[order].map((id) => map.get(id));
  const locked = (b) => protectedBook(ws, b.id);
  const go = (p, extra) => enter(app, s, p, extra);
  const save = (p, extra) => saveSeries(app, s, p, extra);
  const next = books.filter((b) => !locked(b));
  const last = page === 'home' && lastWritingPosition({ books: next });
  const active = last?.book || next.find((b) => b.status !== 'Publicado') || next[0];
  const empty = `<div class="panel"><h3>Empieza tu serie</h3><p class="mb">Crea una entrega o incorpora un libro que ya hayas escrito.</p>${btn('Añadir entrega', 'add', 'plus', 'main')}</div>`;
  const cards =
    page === 'home' &&
    books
      .map(
        (b, i) =>
          `<button class="book" data-sg="book:${i}">${cover(b, i)}<div class="grow"><div class="eyebrow">${String(i + 1).padStart(2, '0')} · ${volumes[s.members.find((m) => m.bookId === b.id).kind]}</div><h3>${esc(b.name)}</h3>${tag(b.status, locked(b) ? 'lock' : '')}</div></button>`
      )
      .join('');
  const tabs = { synopsis: 'Sinopsis', rules: 'Reglas generales', notes: 'Notas' };
  const rows = s[topic];
  const ctx = {
    s,
    universes: ws.universes,
    books,
    locked,
    go,
    save,
    state,
    index,
    matches: candidates(s, index.list),
  };
  if (state.cut || sagaPages[page]) return renderSaga({ ...ctx, app }, main);
  if (Object.hasOwn(worldPages,page)) return renderWorld(app, s, page);
  const time = page === 'timeline' ? timeView(ctx) : null;
  let content = time?.content || '';
  if (page === 'home') {
    content =
      hero(
        s,
        (active ? btn('Continuar con ' + active.name, 'resume', 'feather-pointed', 'main') : '') +
          btn('Editar serie', 'edit', 'pen')
      ) +
      `<div class="between top mb"><div class="row"><h2>Entregas</h2>${tag(books.length + ' ' + (books.length === 1 ? 'libro' : 'libros'))}</div>${btn('Gestionar orden', 'go:books', 'arrow-right', 'link')}</div>${cards ? `<div class="grid books">${cards}</div>` : empty}`;
  }
  if (page === 'home')
    content += `<div class="grid top">${catalogSummary(index, ctx.matches)}${timeSummary(ctx)}</div>`;
  if (['catalog', 'map', 'evolution'].includes(page)) content = catalogView(ctx);
  if (page === 'books') {
    content =
      title(
        'Entregas',
        'Elige un orden y mueve cada libro con las flechas.',
        books.length ? btn('Añadir entrega', 'add', 'plus', 'main') : ''
      ) +
      (books.length
        ? `<div class="between mb">${seg(orders, order, 'order')}</div>` +
          tbl(
            ['Orden', 'Libro', 'Estado', 'Protección', ''],
            books.map((b, i) => [
              `<div class="flex tight">${i + 1}<div class="stack tight">${icon('chevron-up', 'up:' + i, 'Subir ' + b.name, !i)}${icon('chevron-down', 'down:' + i, 'Bajar ' + b.name, i === books.length - 1)}</div></div>`,
              `<button class="link" data-sg="book:${i}">${cover(b, s.orders.publication.indexOf(b.id), 'mini')}<h3 style="white-space:normal;text-align:left">${esc(b.name)}</h3></button>`,
              tag(b.status),
              btn(
                locked(b) ? 'Protegida' : 'Proteger',
                'lock:' + i,
                locked(b) ? 'lock' : 'lock-open',
                'link'
              ),
              icon('ellipsis', 'more:' + i, 'Opciones de ' + b.name),
            ])
          ) +
          `<div class="info top">${ic('circle-info')} Los otros dos órdenes se mantienen. Proteger una entrega bloquea su edición y los cambios comunes.</div>`
        : empty);
  }
  if (page === 'notes') {
    content =
      title(
        'Sinopsis y notas',
        'Material que pertenece a toda la serie.',
        btn(
          topic === 'synopsis' ? 'Editar sinopsis' : 'Añadir',
          'note',
          topic === 'synopsis' ? 'pen' : 'plus',
          'main'
        )
      ) +
      seg(tabs, topic, 'topic', 'tabs') +
      (topic === 'synopsis'
        ? `<div class="panel top note whitespace-pre-wrap">${esc(s.synopsis || 'Pulsa Editar sinopsis para resumir la historia que une a tus libros.')}</div>`
        : rows
            .map(
              (r, i) =>
                `<div class="panel top"><div class="between"><h3>${esc(r.title)}</h3><div>${icon('pen', 'note:' + i, 'Editar ' + r.title) + icon('trash', 'remove:' + i, 'Eliminar ' + r.title)}</div></div><p class="note whitespace-pre-wrap">${esc(r.content)}</p></div>`
            )
            .join('') || '<p class="panel top">Pulsa Añadir para escribir tu primera entrada.</p>');
  }
  if (page === 'settings')
    content =
      title('Configuración') +
      `<div class="panel stack">${btn('Editar datos y portada', 'edit', 'pen') + btn('Protección de entregas', 'go:books', 'lock') + btn('Eliminar serie', 'delete', 'trash', 'danger')}</div>`;
  if (page === 'backup')
    content =
      backup(s, books, scope) +
      (scope&&books.some(hasWorld)?btn('Copia compatible sin enciclopedia (esquema 7)','oldbook','download','top'):'') +
      ((s.saga||populated(s.world)||books.some(hasWorld)) && !scope
        ? btn('Copia sin planificación (esquema 8)', 'legacy', 'download', 'top')
        : '');
  if (page === 'read') {
    const b = map.get(state.bookId);
    const parts = fragments(b);
    content =
      title(
        b.name,
        'Entrega protegida · Solo lectura',
        btn('Gestionar protección', 'go:books', 'lock')
      ) +
      (parts.length
        ? select(
            'part',
            parts.map((f) => f.title),
            '0',
            'Fragmento'
          ) + '<section class="panel top note" data-body></section>'
        : '<p>Este libro aún no tiene capítulos.</p>');
  }
  main.innerHTML = `<div class="rn-series rn-page"><div class="trail">${btn('Biblioteca', 'library', '', 'link')}${ic('chevron-right')}${page === 'home' ? esc(s.name) : btn(s.name, 'go:home', '', 'link') + ic('chevron-right') + esc(pages[page]?.[0] || 'Lectura')}</div>${content}</div>`;
  const root = main.firstElementChild;
  if (page === 'read') {
    const parts = fragments(map.get(state.bookId)),
      picker = root.querySelector('[name=part]');
    if (picker) {
      picker.onchange = () =>
        draw({ ...parts[picker.value], body: root.querySelector('[data-body]') });
      picker.onchange();
    }
  }
  root
    .querySelectorAll('[name=scope]')
    .forEach((el) => (el.onchange = () => go('backup', { scope: Number(el.value) })));
  const handleTime = time?.connect(root);
  const catalogAction = catalogActions(ctx, root);
  bind(root, (a, x) => {
    handleTime?.(a, x);
    catalogAction(a, x);
    const i = Number(x),
      b = books[i];
    if (a === 'library') app.closeBook();
    if (a === 'go') go(x);
    if (a === 'book') app.openBook(b.id);
    if (a === 'resume') {
      app.openBook(active.id);
      if (last) {
        app.state.chapterId = last.chapter.id;
        app.state.sceneId = last.scene?.id;
        app.setView(last.scene ? 'scene' : 'chapterText');
      }
    }
    if (a === 'order') go('books', { order: x });
    if (a === 'topic') go('notes', { topic: x });
    if (a === 'add') addVolume(app, s);
    if (a === 'edit') editSeries(app, s);
    if (a === 'oldbook')return exportCopy(ws,s,books[root.querySelector('[name=exportBook]').value],true);
    if (a === 'legacy') exportCopy(ws, s, null, true);
    if (a === 'import') app.triggerImportWorkspace();
    if (a === 'export')
      exportCopy(ws, s, scope ? books[root.querySelector('[name=exportBook]').value] : null);
    if (a === 'up' || a === 'down') {
      move(s, order, i, a === 'up' ? -1 : 1);
      save('books', { order });
    }
    if (a === 'lock') {
      const m = s.members.find((m) => m.bookId === b.id);
      dialog(
        locked(b) ? 'Desproteger entrega' : 'Proteger entrega',
        `<h3>${esc(b.name)}</h3><p>${locked(b) ? 'Podrás volver a editarla. No se aplicarán cambios anteriores automáticamente.' : 'Quedará en modo de solo lectura y conservará su versión actual de las fichas comunes.'}</p>`,
        locked(b) ? 'Desproteger' : 'Proteger',
        () => {
          m.protected = !m.protected;
          save('books', { order });
        }
      );
    }
    if (a === 'more') {
      const m = s.members.find((m) => m.bookId === b.id);
      const d = dialog(
        'Opciones de entrega',
        `<h3>${esc(b.name)}</h3><label class="field">Tipo de entrega${select('kind', volumes, m.kind, 'Tipo de entrega')}</label>${btn('Exportar libro autónomo', 'copy', 'download') + btn('Separar de la serie', 'detach', 'link-slash', 'danger')}`,
        'Guardar',
        (v) => {
          m.kind = v.kind;
          save('books', { order });
        }
      );
      bind(d, (action) => {
        d.close();
        if (action === 'copy') return exportCopy(ws, s, b);
        dialog(
          'Separar de la serie',
          `<p>«${esc(b.name)}» quedará independiente y editable con su manuscrito, historial y fichas. El catálogo común se conserva. Si tiene un objetivo, quedará como idea. Se abrirán los cabos resueltos aquí y se retirarán sus permisos de lectura. Los cambios futuros ya no se compartirán.</p>`,
          'Separar libro',
          () => {
            separate(s, b.id, books);
            save('books', { order });
          }
        );
      });
    }
    if (a === 'note') {
      const single = topic === 'synopsis';
      dialog(
        tabs[topic],
        (single ? '' : field('title', 'Título', rows[i]?.title, true)) +
          field(
            'content',
            'Texto de la serie',
            single ? s.synopsis : rows[i]?.content,
            false,
            true
          ),
        'Guardar',
        (v) => {
          if (single) s.synopsis = v.content;
          else if (rows[i]) Object.assign(rows[i], v);
          else rows.push({ id: uuid(), ...v });
          save('notes', { topic });
        }
      );
    }
    if (a === 'remove')
      dialog(
        'Eliminar entrada',
        `<p>¿Eliminar «${esc(rows[i].title)}» de la serie?</p>`,
        'Eliminar',
        () => {
          rows.splice(i, 1);
          save('notes', { topic });
        }
      );
    if (a === 'delete') {
      const exclusive=s.world?.entries?.filter(e=>!s.world.bindings?.some(b=>b.entryId===e.id))||[]
      const d = dialog(
        'Eliminar serie',
        `<p>Se conservarán los ${books.length} libros como independientes editables. Se perderán la sinopsis de serie, las reglas generales, las notas comunes, los órdenes, el plan y sus vínculos con universos. Las copias locales se conservan.</p>${exclusive.length?'<p>Fichas exclusivas que se perderán ('+exclusive.length+') · '+esc(exclusive.map(x=>x.title).join(', '))+'</p>':''}${btn('Descargar respaldo de la serie', 'download', 'download')}`,
        'Eliminar serie y conservar libros',
        () => {
          for (const u of ws.universes || []) unlinkWork(u, 'series:' + s.id);
          ws.series = ws.series.filter((x) => x !== s);
          app.persist();
          app.closeBook();
        }
      );
      bind(d, () => downloadWorkspaceJson(seriesBackup(ws, s), s.name + '.json'));
    }
  });
}
