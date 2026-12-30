import { sortByOrder } from '../../core/utils.js';
import { esc, statusField, more, meter } from '../planning.js';

export function explorer(root, book, prefs, save, drop) {
  const chapters = sortByOrder(book.chapters);
  const acts = sortByOrder(book.acts);
  const assigned = new Set(acts.flatMap((a) => a.chapterIds));
  const collapsed = new Set(prefs.closed || []);
  const expanded = (id) => (collapsed.has(id) ? '' : 'open');
  const title = (item, index) => esc((prefs.number === false ? '' : index + 1 + '. ') + item.title);
  function row(ch) {
    const id = esc(ch.id);
    return `<details data-fold="${id}" ${expanded(ch.id)}>
     <summary data-target="${id}" draggable="true" class="nl-branch"><span>${title(ch, chapters.indexOf(ch))}</span>
     ${meter(book, [ch])}${statusField(book, ch)}
     <button data-overview="${id}">Abrir</button><button data-new-scene="${id}" title="Crear escena">+ Escena</button>${more(ch)}</summary>
     <div class="nl-leaves"><button data-write="${id}">Texto del capítulo</button>
     ${sortByOrder(ch.scenes)
       .map(
         (sc, i) => `<div draggable="true" class="nl-branch" data-target="${esc(sc.id)}">
       <button data-write="${esc(sc.id)}">${title(sc, i)}</button>${statusField(book, sc)}
       <button data-card="${esc(sc.id)}">Ficha</button>${more(sc)}</div>`
       )
       .join('')}</div></details>`;
  }
  if (!acts.length) {
    root.innerHTML = chapters.map(row).join('');
  } else
    root.innerHTML = [...acts, { id: '', title: 'Sin acto' }]
      .map((act) => {
        const list = chapters.filter((ch) =>
          act.id ? act.chapterIds.includes(ch.id) : !assigned.has(ch.id)
        );
        return `<details class="nl-act" data-fold="${esc(act.id)}" ${expanded(act.id)}>
    <summary data-target-act="${esc(act.id)}">${esc(act.title)} ${meter(book, list)}</summary>${list.map(row).join('')}</details>`;
      })
      .join('');
  if (!chapters.length)
    root.insertAdjacentHTML('beforeend', '<p>Crea un capítulo para empezar.</p>');
  root.querySelectorAll('details').forEach(
    (el) =>
      (el.ontoggle = () => {
        if (!el.isConnected) return;
        if (el.open) collapsed.delete(el.dataset.fold);
        else collapsed.add(el.dataset.fold);
        prefs.closed = [...collapsed];
        save();
      })
  );
  let dragging;
  root.ondragstart = (e) => {
    dragging = e.target.closest('[data-target]')?.dataset.target;
    if (dragging) e.dataTransfer.setData('text/plain', dragging);
  };
  const target = (e) => e.target.closest('[data-target],[data-target-act]');
  root.ondragover = (e) => {
    if (dragging && target(e)) {
      e.preventDefault();
      target(e).classList.add('nl-drop');
    }
  };
  root.ondragleave = (e) => target(e)?.classList.remove('nl-drop');
  root.ondragend = () => {
    dragging = null;
    root.querySelectorAll('.nl-drop').forEach((el) => el.classList.remove('nl-drop'));
  };
  root.ondrop = (e) => {
    e.preventDefault();
    const el = target(e);
    if (!el || !dragging) return;
    const { target: id, targetAct } = el.dataset;
    if (id !== dragging)
      drop(
        dragging,
        id,
        targetAct,
        e.clientY > el.getBoundingClientRect().top + el.offsetHeight / 2
      );
  };
}
