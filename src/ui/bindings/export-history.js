import { wordCountFromHtml } from '../../core/utils.js';

export function manuscriptRecord(book, format, p, chapter, scope) {
  const omitted = new Set(p?.omit);
  let words = 0;
  if (!chapter) {
    if (p?.prologue !== false) words += wordCountFromHtml(book.prologue || '');
    if (p?.epilogue !== false) words += wordCountFromHtml(book.epilogue || '');
  }
  for (const ch of book.chapters || []) {
    if (chapter ? ch.id !== chapter.id : ch.excluded || omitted.has(ch.id)) continue;
    words += wordCountFromHtml(ch.content || '');
    for (const scene of ch.scenes || []) {
      if (!scene.excluded && !omitted.has(scene.id))
        words += wordCountFromHtml(scene.content || '');
    }
  }
  return {
    format,
    profile: p?.name || 'Sin perfil',
    scope: scope || (chapter ? 'Capítulo · ' + chapter.title : 'Libro completo'),
    words,
  };
}

export function logExport(app, book, record) {
  if (!app) return;
  book.exportHistory ??= [];
  book.exportHistory.unshift({ ...record, date: new Date().toISOString() });
  app.persist();
}
