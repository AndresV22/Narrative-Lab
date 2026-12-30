import { it, expect } from 'vitest';
import { normalizeBook } from './models.js';
import { buildExportPayload } from './import-export-workspace.js';

it('reexporta un libro anterior con sus notas y marcadores opcionales', () => {
  const book = normalizeBook({ id: 'b', notes: [{ id: 'n', content: 'texto' }] });
  expect(book.readingBookmarks).toEqual([]);
  book.readingBookmarks.push({ sourceKind: 'chapter', sourceId: 'a', offset: 5, name: 'Luz' });
  book.readingBookmarks.push({ sourceKind: 'chapter', sourceId: 'a', offset: 9, quote: 'El puerto' });
  const copy = normalizeBook(buildExportPayload({ books: [book], schemaVersion: 7 }).books[0]);
  expect(copy.notes[0].content).toBe('texto');
  expect(copy.readingBookmarks).toEqual(book.readingBookmarks);
});
it('conserva el estado opcional del comentario', () => {
  const old = normalizeBook({ editorComments: [{ id: 'c', body: 'Nota' }] });
  expect(old.editorComments[0].resolved).toBeFalsy();
  old.editorComments[0].resolved = true;
  expect(normalizeBook(old).editorComments[0].resolved).toBe(true);
});
