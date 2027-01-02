import { draft, key, targets } from './world/model.js';
import {protectedBook} from './series.js';
import { uuid } from '../core/utils.js';

export function archive(ws, book, chapter, scene) {
  const item = scene || chapter || book;
  const list = scene ? chapter.scenes : chapter ? book.chapters : ws.books;
  const ids = new Set(scene ? [scene.id] : (chapter?.scenes || []).map((s) => s.id));
  const linked = (ref) =>
    (ref.kind === 'chapter' && ref.id === chapter?.id && !scene) ||
    (ref.kind === 'scene' && ids.has(ref.id));
  const links = chapter ? book.relationships.filter((r) => linked(r.from) || linked(r.to)) : [];
  const acts = chapter && !scene ? book.acts.filter((a) => a.chapterIds.includes(chapter.id)) : [];
  const entry = {
    id: uuid(),
    item,
    index: list.indexOf(item),
    date: Date.now(),
    links,
    bookId: chapter ? book.id : null,
    chapterId: scene ? chapter.id : null,
    acts: acts.map((a) => [a.id, a.chapterIds.indexOf(chapter.id)]),
  };
  if (chapter && book.world?.mentions) {
    const affected = m => linked(m.source);
    entry.mentions = book.world.mentions.filter(affected);
    book.world.mentions = book.world.mentions.filter(m => !affected(m));
  }
  (ws.trash ??= []).unshift(entry);
  list.splice(entry.index, 1);
  if (chapter) book.relationships = book.relationships.filter((r) => !links.includes(r));
  for (const act of acts) act.chapterIds.splice(act.chapterIds.indexOf(chapter.id), 1);
}

export function restore(ws, entry) {
  if(entry.bookId&&protectedBook(ws,entry.bookId))throw new Error('Desprotege la entrega antes de restaurar contenido.');
  const book = ws.books.find((b) => b.id === entry.bookId);
  const chapter = book?.chapters.find((c) => c.id === entry.chapterId);
  const list = entry.chapterId ? chapter?.scenes : entry.bookId ? book?.chapters : ws.books;
  if (!list) throw new Error('Primero restaura el libro o capítulo de origen.');
  if (list.some((item) => item.id === entry.item.id)) throw new Error('El elemento ya existe.');
  if (entry.mentions?.length) {
    const known = targets(book, draft(book));
    const ids = new Set(book.world?.mentions?.map(m => m.id));
    book.world ??= draft(book);
    book.world.mentions ??= [];
    for (const m of entry.mentions) {
      if (!known.has(key(m.target))) m.state = 'detached';
      if (ids.has(m.id)) m.id = uuid();
      book.world.mentions.push(m);
    }
  }
  list.splice(entry.index, 0, entry.item);
  if (book) {
    list.forEach((item, index) => (item.order = index));
    for (const link of entry.links)
      if (!book.relationships.some((r) => r.id === link.id)) book.relationships.push(link);
    for (const [id, index] of entry.acts) {
      const act = book.acts.find((a) => a.id === id);
      if (act && !act.chapterIds.includes(entry.item.id))
        act.chapterIds.splice(index, 0, entry.item.id);
    }
  }
  ws.trash = ws.trash.filter((row) => row !== entry);
}

export function checkpoint(scene) {
  const versions = (scene.versions ??= []);
  if (versions[0]?.content === scene.content && versions[0].title === scene.title) return;
  versions.unshift({ title: scene.title, content: scene.content, date: Date.now() });
  versions.splice(20);
}

export function restoreVersion(scene, version) {
  checkpoint(scene);
  scene.title = version.title;
  scene.content = version.content;
}
