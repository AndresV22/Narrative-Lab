import { clean, transferMentions } from './world/mentions.js';
import { deepClone, sortByOrder, uuid, stripHtml } from '../core/utils.js';
import { createChapter, createScene, createSnapshot } from './models.js';
import { planFields } from './planning.js';

export function locate(book, id) {
  for (const chapter of book.chapters) {
    if (chapter.id === id) return { chapter, item: chapter };
    const scene = chapter.scenes.find((s) => s.id === id);
    if (scene) return { chapter, scene, item: scene };
  }
  throw new Error('El fragmento ya no está en el manuscrito.');
}

function reindex(items) {
  items.forEach((item, i) => (item.order = i));
}
function annotations(book) {
  return [...book.highlights, ...book.editorComments];
}

// Los cambios se aplican sobre una copia. El historial queda fuera de cada snapshot.
export function restructure(book, label, change) {
  const source = { ...book, snapshots: [] };
  const draft = deepClone(source);
  draft.chapters = sortByOrder(draft.chapters);
  for (const ch of draft.chapters) ch.scenes = sortByOrder(ch.scenes);
  const result = change(draft);
  reindex(draft.chapters);
  const parents = new Map();
  for (const ch of draft.chapters) {
    reindex(ch.scenes);
    for (const scene of ch.scenes) parents.set(scene.id, ch.id);
  }
  for (const m of draft.world?.mentions || []) {
    if (m.source.kind === 'scene' && parents.has(m.source.id)) m.source.chapterId = parents.get(m.source.id);
  }
  for (const row of annotations(draft)) {
    if (row.sourceKind === 'scene' && parents.has(row.sourceId))
      row.chapterId = parents.get(row.sourceId);
  }
  for (const link of draft.relationships) {
    if (link.type !== 'character_scene' || !parents.has(link.to.id)) continue;
    const chapterId = parents.get(link.to.id);
    link.meta = { ...link.meta, chapterId, key: [link.from.id, chapterId, link.to.id].join('|') };
  }
  for (const act of draft.acts) {
    const ids = new Set(act.chapterIds);
    act.chapterIds = draft.chapters.filter((ch) => ids.has(ch.id)).map((ch) => ch.id);
  }
  const snapshot = createSnapshot(label, source);
  Object.assign(book, draft, { snapshots: [snapshot, ...book.snapshots] });
  return result;
}

function insertAfter(list, anchor, item) {
  list.splice(list.indexOf(anchor) + 1, 0, item);
}
function shareAct(book, anchor, chapter) {
  for (const act of book.acts) {
    if (act.chapterIds.includes(anchor.id)) insertAfter(act.chapterIds, anchor.id, chapter.id);
  }
}
function transferLinks(book, from, to, copy) {
  const kind = to.scenes ? 'chapter' : 'scene';
  for (const link of [...book.relationships]) {
    if (link.to.id !== from.id || !['chapter', 'scene'].includes(link.to.kind)) continue;
    if (kind === 'scene' && link.type === 'plot_chapter') {
      to.plotIds = [...new Set([...(to.plotIds || []), link.from.id])];
      continue;
    }
    const next = copy ? deepClone(link) : link;
    next.to = { kind, id: to.id };
    if (next.from.kind === 'character') next.type = 'character_' + kind;
    if (kind === 'chapter' && next.meta) {
      delete next.meta.chapterId;
      delete next.meta.key;
    }
    if (copy) book.relationships.push({ ...next, id: uuid() });
  }
}

function retarget(row, item) {
  row.sourceId = item.id;
  row.sourceKind = item.scenes ? 'chapter' : 'scene';
  row.chapterId = '';
}

// Si la selección anotada cruza el corte, cada mitad conserva su propia anotación.
function transferMarks(book, from, to, mode) {
  const doc = document.createElement('template');
  doc.innerHTML = to.content;
  const left = document.createElement('template');
  left.innerHTML = from.content;
  transferMentions(book, from, to, mode, clean(left.content.textContent), clean(doc.content.textContent));
  for (const [collection, attr] of [
    ['highlights', 'data-nl-highlight-id'],
    ['editorComments', 'data-nl-comment-id'],
  ]) {
    const marks = [...doc.content.querySelectorAll('[' + attr + ']')];
    const remaining = new Set(
      [...left.content.querySelectorAll('[' + attr + ']')].map((el) => el.getAttribute(attr))
    );
    for (const row of [...book[collection]]) {
      if (row.sourceId !== from.id) continue;
      const selected = marks.filter((el) => el.getAttribute(attr) === row.id);
      if (mode === 'split' && !selected.length) continue;
      if (mode === 'copy' || (mode === 'split' && remaining.has(row.id))) {
        const clone = { ...row, id: uuid() };
        retarget(clone, to);
        book[collection].push(clone);
        for (const mark of selected) mark.setAttribute(attr, clone.id);
      } else retarget(row, to);
    }
  }
  to.content = doc.innerHTML;
}

function copyItem(book, item) {
  const copy = deepClone(item);
  copy.id = uuid();
  transferMarks(book, item, copy, 'copy');
  transferLinks(book, item, copy, true);
  if (item.scenes) copy.scenes = item.scenes.map((scene) => copyItem(book, scene));
  return copy;
}

export function duplicate(book, id) {
  const { chapter, item, scene } = locate(book, id);
  const copy = copyItem(book, item);
  copy.title += ' (copia)';
  insertAfter(scene ? chapter.scenes : book.chapters, item, copy);
  if (!scene) shareAct(book, chapter, copy);
  return copy.id;
}

export function moveScenes(book, ids, targetId, beforeId) {
  const target = book.chapters.find((ch) => ch.id === targetId);
  const moving = book.chapters.flatMap((ch) => ch.scenes).filter((sc) => ids.includes(sc.id));
  if (!target || !moving.length || ids.includes(beforeId))
    throw new Error('Elige un destino válido.');
  for (const ch of book.chapters) ch.scenes = ch.scenes.filter((sc) => !ids.includes(sc.id));
  const index = target.scenes.findIndex((sc) => sc.id === beforeId);
  target.scenes.splice(index < 0 ? target.scenes.length : index, 0, ...moving);
}

export function moveChapter(book, id, anchorId, actId) {
  const { chapter } = locate(book, id);
  book.chapters.splice(book.chapters.indexOf(chapter), 1);
  const index = book.chapters.findIndex((ch) => ch.id === anchorId);
  book.chapters.splice(index < 0 ? book.chapters.length : index, 0, chapter);
  for (const act of book.acts) {
    act.chapterIds = act.chapterIds.filter((key) => key !== id);
    if (act.id === actId) act.chapterIds.push(id);
  }
}

export function bankScene(book, id) {
  const { chapter, scene } = locate(book, id);
  const links = book.relationships.filter((r) => r.to.kind === 'scene' && r.to.id === id);
  book.relationships = book.relationships.filter((r) => !links.includes(r));
  chapter.scenes.splice(chapter.scenes.indexOf(scene), 1);
  (book.sceneBank ??= []).unshift({ scene, chapterId: chapter.id, links });
}
export function recoverScene(book, id, target) {
  const chapter = book.chapters.find((ch) => ch.id === target);
  const entry = book.sceneBank.find((row) => row.scene.id === id);
  if (!entry || !chapter || book.chapters.some((ch) => ch.scenes.some((sc) => sc.id === id)))
    throw new Error('Elige un capítulo de destino válido.');
  chapter.scenes.push(entry.scene);
  book.relationships.push(...entry.links);
  book.sceneBank.splice(book.sceneBank.indexOf(entry), 1);
}

export function splitItem(book, id, parts, beforeScene) {
  const { chapter, item, scene } = locate(book, id);
  const next = scene ? createScene() : createChapter();
  next.title = item.title + ' · 2';
  if (parts) {
    const [left, right, offset] = parts;
    if (!stripHtml(left).trim() || !stripHtml(right).trim())
      throw new Error('Coloca el cursor entre dos fragmentos de texto.');
    Object.assign(next, deepClone(planFields(item)), { content: right });
    item.content = left;
    if (item.bookmarks) {
      next.bookmarks = item.bookmarks
        .filter((m) => m.offset >= offset)
        .map((m) => ({ ...m, offset: m.offset - offset }));
      item.bookmarks = item.bookmarks.filter((m) => m.offset < offset);
    }
    transferMarks(book, item, next, 'split');
  }
  if (!scene) {
    const index = beforeScene ? chapter.scenes.findIndex((s) => s.id === beforeScene) : 0;
    if (index < 0) throw new Error('Selecciona una escena.');
    next.scenes = chapter.scenes.splice(index);
    shareAct(book, chapter, next);
  }
  transferLinks(book, item, next, true);
  insertAfter(scene ? chapter.scenes : book.chapters, item, next);
  return next.id;
}

export function chapterToScene(book, id) {
  const { chapter } = locate(book, id);
  if (!stripHtml(chapter.content).trim()) throw new Error('El capítulo no tiene texto propio.');
  const scene = createScene({
    title: chapter.title,
    content: chapter.content,
    bookmarks: chapter.bookmarks || [],
  });
  transferMarks(book, chapter, scene, 'move');
  transferLinks(book, chapter, scene, true);
  chapter.content = '';
  delete chapter.bookmarks;
  chapter.scenes.unshift(scene);
  return scene.id;
}

export function promoteScene(book, id) {
  const { chapter, scene } = locate(book, id);
  const next = createChapter({
    ...planFields(scene),
    title: scene.title,
    content: scene.content,
    chapterGoal: scene.objective || '',
  });
  transferMarks(book, scene, next, 'move');
  transferLinks(book, scene, next, false);
  chapter.scenes.splice(chapter.scenes.indexOf(scene), 1);
  insertAfter(book.chapters, chapter, next);
  shareAct(book, chapter, next);
  return next.id;
}

function joinText(book, first, second) {
  const container = document.createElement('template');
  container.innerHTML = first.content;
  const offset = container.content.textContent.length;
  if (second.bookmarks)
    first.bookmarks = [
      ...(first.bookmarks || []),
      ...second.bookmarks.map((m) => ({ ...m, offset: m.offset + offset })),
    ];
  first.content += second.content;
  transferMarks(book, second, first, 'move');
}

export function mergeNext(book, id) {
  const { chapter, item, scene } = locate(book, id);
  const list = scene ? chapter.scenes : book.chapters;
  const index = list.indexOf(item);
  const other = list[index + 1];
  if (!other) throw new Error('No hay un fragmento siguiente.');
  if (item.excluded !== other.excluded && (item.excluded || other.excluded))
    throw new Error('Iguala las opciones de exportación de ambos fragmentos antes de unirlos.');
  if (!scene) {
    // El texto propio va antes de las escenas. Mantener el orden de lectura al unir.
    if (item.scenes.length && stripHtml(other.content).trim()) chapterToScene(book, other.id);
    item.scenes.push(...other.scenes);
    item.chapterGoal = [item.chapterGoal, other.chapterGoal].filter(Boolean).join('\n');
    for (const act of book.acts) act.chapterIds = act.chapterIds.filter((key) => key !== other.id);
  }
  joinText(book, item, other);
  transferLinks(book, other, item, false);
  if (scene) {
    for (const record of [...(book.knowledgeFacts || []), ...(book.storyObjects || [])])
      for (const entry of record.entries)
        if (entry.sceneId === other.id) entry.sceneId = item.id;
  }
  for (const key of ['summary', 'objective', 'conflict', 'outcome', 'privateNotes', 'tags']) {
    if (other[key] && item[key] !== other[key])
      item[key] = [item[key], other[key]].filter(Boolean).join(key === 'tags' ? ', ' : '\n');
  }
  if (other.plotIds) item.plotIds = [...new Set([...(item.plotIds || []), ...other.plotIds])];
  if (other.eventIds) item.eventIds = [...new Set([...(item.eventIds || []), ...other.eventIds])];
  if (!item.storyDate && other.storyDate) {
    for (const key of ['storyDate', 'storyTime', 'endDate', 'endTime', 'temporalType'])
      if (other[key]) item[key] = other[key];
  }
  for (const key of ['povId', 'placeId', 'emotion', 'tension'])
    if (!item[key] && other[key]) item[key] = other[key];
  if (scene && other.versions)
    item.versions = [...(item.versions || []), ...other.versions]
      .sort((a, b) => b.date - a.date)
      .slice(0, 20);
  list.splice(index + 1, 1);
  return item.id;
}
