import { it, expect } from 'vitest';
import { createEmptyBook } from './models.js';
import { profile, preset } from './publication.js';
import { parseAndValidate, buildExportPayload } from './import-export-workspace.js';
const copy = (book) =>
  buildExportPayload(parseAndValidate({ schemaVersion: 7, books: [book] }).workspace).books[0];
it('conserva libros anteriores y perfiles de edición independientes en JSON', () => {
  const book = { ...createEmptyBook(), name: 'Mar', synopsis: '<p>Original</p>' };
  expect(copy(book)).not.toHaveProperty('publication');
  const first = profile(book);
  const second = {
    ...first,
    ...preset('kdp'),
    name: 'Papel',
    omit: ['a'],
    legal: 'Derechos',
    isbn: '123',
  };
  book.publication = { profiles: [first, second], active: 1 };
  expect(copy(copy(book))).toMatchObject({
    publication: book.publication,
    synopsis: book.synopsis,
  });
  expect(first.size).toBe('A5');
});
