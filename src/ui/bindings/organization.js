import { sortByOrder, stripHtml } from '../../core/utils.js';
import { createScene } from '../../domain/models.js';
import {
  locate,
  restructure,
  duplicate,
  mergeNext,
  chapterToScene,
  promoteScene,
  moveScenes,
  moveChapter,
  bankScene,
  recoverScene,
  splitItem,
} from '../../domain/structure.js';
import {
  esc,
  options,
  more,
  statusField,
  sceneCard,
  configureStates,
  bankPanel,
  meter,
} from '../planning.js';
import { stateOf } from '../../domain/planning.js';
import { panel } from '../manuscript-tools.js';
import { showToast } from '../toast.js';
import { explorer } from '../views/explorer.js';
import { outline } from '../views/outline.js';
import { trackPosition, jump, splitAtCursor } from '../../editor/positions.js';

function bookmarks(app, item, host, tracker) {
  const offset = tracker.position();
  const dialog = panel(
    'Marcadores',
    `<input name="nl-bookmark-name" placeholder="Nombre del marcador" aria-label="Nombre del marcador"><button data-mark>Marcar posición actual</button><section data-marks></section>`,
    host
  );
  const list = dialog.querySelector('[data-marks]');
  function render() {
    list.innerHTML = (item.bookmarks || [])
      .map(
        (mark, i) =>
          `<div class="nl-plan-bar"><button data-jump="${i}">${esc(mark.label)}</button><button data-remove="${i}" title="Eliminar marcador">×</button></div>`
      )
      .join('');
  }
  list.onclick = (e) => {
    const { jump: index, remove } = e.target.dataset;
    if (index !== undefined) {
      dialog.dispatchEvent(new Event('return-to-editor'));
      jump(host, item.bookmarks[index].offset);
    } else if (remove !== undefined) {
      item.bookmarks.splice(Number(remove), 1);
      app.persist();
      render();
    }
  };
  dialog.querySelector('[data-mark]').onclick = () => {
    const label =
      dialog.querySelector('input').value.trim() ||
      'Marcador ' + ((item.bookmarks?.length || 0) + 1);
    (item.bookmarks ??= []).push({ label, offset });
    app.persist();
    dialog.dispatchEvent(new Event('return-to-editor'));
  };
  render();
}

function navigation(root, app, book, ch, scene, open) {
  const host = app.editor.host;
  const item = scene || ch;
  const tracker = trackPosition(host, book, item);
  const cleanup = app.cleanupTools;
  app.cleanupTools = () => {
    tracker.dispose();
    cleanup?.();
  };
  const chapters = sortByOrder(book.chapters);
  const scenes = chapters.flatMap((c) => sortByOrder(c.scenes));
  const bar = document.createElement('nav');
  bar.className = 'nl-plan-bar nl-path';
  bar.setAttribute('aria-label', 'Navegación del manuscrito');
  const step = (list, from, offset, kind) => {
    const target = list[list.indexOf(from) + offset];
    const label = kind + (offset === 1 ? ' siguiente' : ' anterior');
    return `<button aria-label="${label}" title="${label}${target ? ' · ' + esc(target.title) : ''}" ${target ? 'data-step="' + esc(target.id) + '"' : 'disabled'}>${offset === 1 ? '›' : '‹'}</button>`;
  };
  const back = root.firstElementChild;
  bar.innerHTML = `<button data-index>Capítulos</button> / ${step(chapters, ch, -1, 'Capítulo')}${step(chapters, ch, 1, 'Capítulo')}
 ${scene ? '/ ' + step(scenes, scene, -1, 'Escena') + step(scenes, scene, 1, 'Escena') + '<button data-card="' + esc(scene.id) + '">Ficha</button>' : ''}
 <button data-bookmarks title="Marcadores"><i class="fa-regular fa-bookmark"></i> Marcadores</button>${more(item)}`;
  back.replaceWith(bar);
  import('../continuity-alerts.js').then(({ bindAlerts }) => {
    if (bar.isConnected) bindAlerts(bar, host, app, book, ch, scene);
  });
  bar.children[1].before(back);
  bar.querySelector('[data-index]').onclick = () => app.setView('chapters');
  bar.querySelectorAll('[data-step]').forEach(
    (btn) =>
      (btn.onclick = () => {
        const { chapter, scene: next } = locate(book, btn.dataset.step);
        if (next) open(next.id);
        else if (scene && chapter.scenes.length) open(sortByOrder(chapter.scenes)[0].id);
        else open(chapter.id);
      })
  );
  bar.querySelector('[data-bookmarks]').onclick = () => bookmarks(app, item, host, tracker);
}

export function bindOrganization(main, app, book, ch, scene) {
  const root = main.firstElementChild;
  const host = app.editor?.host;
  const key = 'nl_structure_' + book.id;
  let prefs = {};
  try {
    prefs = JSON.parse(localStorage.getItem(key)) || {};
  } catch {
    localStorage.removeItem(key);
  }
  const save = () => localStorage.setItem(key, JSON.stringify(prefs));
  function open(id, overview = false) {
    const { chapter, scene } = locate(book, id);
    app.state.chapterId = chapter.id;
    app.state.sceneId = scene?.id || null;
    app.setView(scene ? 'scene' : overview ? 'chapter' : 'chapterText');
  }
  function apply(label, change, go) {
    try {
      const id = restructure(book, label, change);
      app.persist();
      if (go === 'index') app.setView('chapters');
      else if (go === 'parent') open(ch.id, true);
      else if (go === 'open') open(id);
      else if (go === 'overview') open(id, true);
      else app.refresh();
      showToast(label + ' · Copia anterior en Historial', 'success');
    } catch (error) {
      showToast(error.message, 'error');
    }
  }
  function move(ids, target, before) {
    apply(
      'Mover escenas',
      (draft) => moveScenes(draft, ids, target, before),
      host ? 'index' : null
    );
  }
  function drop(id, target, actId, after) {
    const source = locate(book, id);
    const destination = target ? locate(book, target) : null;
    if (source.scene) {
      if (!destination) return;
      const list = sortByOrder(destination.chapter.scenes);
      const before =
        destination.scene && (after ? list[list.indexOf(destination.scene) + 1]?.id : target);
      if (id !== before) move([id], destination.chapter.id, before);
    } else {
      const anchor = destination?.chapter;
      if (anchor === source.chapter) return;
      const act = actId ?? book.acts.find((a) => a.chapterIds.includes(anchor.id))?.id;
      const list = sortByOrder(book.chapters);
      const before = anchor && (after ? list[list.indexOf(anchor) + 1]?.id : anchor.id);
      if (before !== id) apply('Mover capítulo', (draft) => moveChapter(draft, id, before, act));
    }
  }
  function menu(id) {
    const { item, chapter, scene: sc } = locate(book, id);
    const list = sortByOrder(sc ? chapter.scenes : book.chapters);
    const next = list[list.indexOf(item) + 1];
    const dialog = panel(
      esc(item.title),
      `<div class="nl-actions">
   ${statusField(book, item)}
   <label><input name="nl-exclude" type="checkbox" data-exclude ${item.excluded ? 'checked' : ''}> Excluir de la exportación ${sc ? 'del capítulo y del libro' : 'del libro'}</label>
   <div data-operations></div></div>`,
      host
    );
    dialog.classList.add('nl-action-menu');
    dialog.querySelector('[data-state]').onchange = (e) => setStatus(item, e.target);
    dialog.querySelector('[data-exclude]').onchange = (e) => {
      item.excluded = e.target.checked;
      app.persist();
    };
    const close = () => dialog.dispatchEvent(new Event('return-to-editor'));
    function action(label, fn) {
      const btn = document.createElement('button');
      btn.textContent = label;
      btn.onclick = () => {
        close();
        fn();
      };
      dialog.querySelector('[data-operations]').append(btn);
    }
    if (!host) action('Abrir editor', () => open(id));
    if (sc) action('Ficha de escena', () => sceneCard(app, book, chapter, sc, host));
    action('Duplicar', () => apply('Duplicar', (draft) => duplicate(draft, id)));
    if (host)
      action('Dividir en el cursor', () => {
        try {
          const parts = splitAtCursor(host);
          apply('Dividir', (draft) => splitItem(draft, id, parts), 'open');
        } catch (error) {
          showToast(error.message, 'warning');
        }
      });
    if (next)
      action('Fusionar con «' + next.title + '»', () => {
        if (
          confirm(
            '¿Unir ambos textos en orden? Se conservará el título de «' +
              item.title +
              '» y se guardará una copia previa.'
          )
        )
          apply('Fusionar', (draft) => mergeNext(draft, id));
      });
    if (sc) {
      const targets = sortByOrder(book.chapters).filter((c) => c !== chapter);
      if (targets.length) {
        const select = document.createElement('select');
        select.name = 'move-scene';
        select.setAttribute('aria-label', 'Mover escena a');
        select.innerHTML = options(targets, null, 'Mover escena a…');
        dialog.querySelector('[data-operations]').append(select);
        select.onchange = () => {
          if (select.value) {
            close();
            move([id], select.value);
          }
        };
      }
      if (list.indexOf(sc) > 0 || stripHtml(chapter.content).trim())
        action('Nuevo capítulo desde esta escena', () =>
          apply('Dividir capítulo', (draft) => splitItem(draft, chapter.id, null, id), 'overview')
        );
      action('Convertir en capítulo', () =>
        apply('Convertir escena en capítulo', (draft) => promoteScene(draft, id), 'overview')
      );
      action('Enviar al banco', () =>
        apply('Enviar al banco', (draft) => bankScene(draft, id), host ? 'parent' : null)
      );
    } else if (stripHtml(item.content).trim())
      action('Convertir texto en escena', () =>
        apply('Convertir texto en escena', (draft) => chapterToScene(draft, id), 'open')
      );
  }
  function setStatus(item, field) {
    item.stateId = field.value;
    field.style.setProperty('--state', stateOf(book, item).color);
    app.persist();
    if (!host) {
      const wrap = root.querySelector('.nl-table-wrap');
      const left = wrap?.scrollLeft;
      const top = main.scrollTop;
      app.refresh();
      main.scrollTop = top;
      if (wrap) main.querySelector('.nl-table-wrap').scrollLeft = left;
    }
  }
  root.addEventListener('mousedown', (e) => {
    if (e.target.closest('[data-more],[data-card],[data-bookmarks]')) e.preventDefault();
  });
  root.addEventListener('contextmenu', (e) => {
    const row = e.target.closest('[data-target],[data-row],[data-ch-id],[data-sc-id]');
    if (!row || e.target.closest('input,textarea,select')) return;
    e.preventDefault();
    menu(row.querySelector('[data-more]').dataset.more);
  });
  root.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    const { write, overview, more: actions, card, newScene } = btn.dataset;
    if (write || overview || actions || card || newScene) e.preventDefault();
    if (write || overview) open(write || overview, !!overview);
    if (actions) menu(actions);
    if (card) {
      const { chapter, scene } = locate(book, card);
      sceneCard(app, book, chapter, scene, host);
    }
    if (newScene) {
      const { chapter } = locate(book, newScene);
      const scene = createScene({ order: chapter.scenes.length });
      chapter.scenes.push(scene);
      app.persist();
      open(scene.id);
    }
  });
  root.addEventListener('change', (e) => {
    if (e.target.dataset.state) setStatus(locate(book, e.target.dataset.state).item, e.target);
  });
  if (host) {
    navigation(root, app, book, ch, scene, open);
    return;
  }
  if (ch) {
    const bar = root.firstElementChild;
    bar.classList.add('nl-plan-bar');
    bar.insertAdjacentHTML('beforeend', meter(book, [ch]) + statusField(book, ch) + more(ch));
    for (const row of root.querySelectorAll('[data-sc-id]')) {
      const { scene } = locate(book, row.dataset.scId);
      row.lastElementChild.insertAdjacentHTML(
        'beforebegin',
        statusField(book, scene) +
          '<button class="nl-more" data-card="' +
          esc(scene.id) +
          '">Ficha</button>' +
          more(scene)
      );
    }
    return;
  }
  const mode = prefs.view || 'list';
  const list = root.querySelector('[data-ch-list]');
  const bar = document.createElement('div');
  bar.className = 'nl-plan-bar nl-tabs';
  bar.innerHTML = `<div role="group" aria-label="Vista de capítulos">${[
    ['list', 'Lista'],
    ['tree', 'Explorador'],
    ['outline', 'Escaleta'],
  ]
    .map(
      ([id, label]) => `<button data-mode="${id}" aria-pressed="${mode === id}">${label}</button>`
    )
    .join('')}</div>
 ${meter(book, book.chapters)}
 <button data-bank>Banco (${book.sceneBank?.length || 0})</button>
 <button data-config>Estados</button>
 ${mode === 'tree' ? '<label><input name="nl-number" type="checkbox" data-number ' + (prefs.number === false ? '' : 'checked') + '> Numerar</label>' : ''}`;
  list.before(bar);
  bar.querySelectorAll('[data-mode]').forEach(
    (btn) =>
      (btn.onclick = () => {
        prefs.view = btn.dataset.mode;
        save();
        app.refresh();
      })
  );
  bar.querySelector('[data-config]').onclick = () => configureStates(app, book);
  bar.querySelector('[data-bank]').onclick = () =>
    bankPanel(app, book, (id, target) =>
      apply('Recuperar escena', (draft) => recoverScene(draft, id, target))
    );
  if (mode === 'list') {
    for (const row of list.children) {
      const { item } = locate(book, row.dataset.chId);
      row.lastElementChild.insertAdjacentHTML('beforebegin', statusField(book, item) + more(item));
    }
    return;
  }
  root.classList.replace('nl-view', 'nl-view-wide');
  const body = document.createElement('div');
  body.className = 'nl-organize';
  list.nextElementSibling.remove();
  list.replaceWith(body);
  if (mode === 'tree') {
    bar.querySelector('[data-number]').onchange = (e) => {
      prefs.number = e.target.checked;
      save();
      app.refresh();
    };
    explorer(body, book, prefs, save, drop);
  } else outline(body, book, app, move);
}
