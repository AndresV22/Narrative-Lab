import { it, expect } from 'vitest';
import { reviewSettings, profile } from './style-review.js';
import { buildExportPayload, parseAndValidate } from './import-export-workspace.js';
it('conserva libros v7 con y sin perfiles y decisiones', () => {
  const old = { id: 'libro', name: 'Bruma', chapters: [{ id: 'c', content: '<p>Antes</p>' }] };
  const copy = (b) =>
    buildExportPayload(parseAndValidate({ schemaVersion: 7, books: [b] }).workspace).books[0];
  expect(copy(old)).toMatchObject(old);
  expect(copy(old).styleReview).toBeUndefined();
  const styleReview = reviewSettings({
    profiles: [profile(), profile({ name: 'Breve', sentence: 12, custom: 'quizás' })],
    active: 1,
    decisions: [{ key: 'a', action: 'intent' }],
  });
  expect(copy({ ...old, styleReview })).toMatchObject({ ...old, styleReview });
  expect(reviewSettings({ profiles: [null], active: 3 })).toEqual(reviewSettings());
});
