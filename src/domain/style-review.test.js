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
it('mantiene el perfil anterior activo y añade los cinco modelos sin duplicarlos', () => {
  const old = {
    name: 'General',
    sentence: 35,
    paragraph: 150,
    window: 100,
    custom: 'bruma',
    disabled: ['repeat'],
    filler: 2,
  };
  const incoming = {
    schemaVersion: 7,
    books: [{ id: 'b', styleReview: { profiles: [old], active: 0 } }],
  };
  const saved = buildExportPayload(parseAndValidate(incoming).workspace).books[0].styleReview;
  expect(saved.profiles[0]).toMatchObject(old);
  expect(saved.active).toBe(0);
  expect(saved.profiles.slice(1).map((p) => p.sentence)).toEqual([40, 20, 30, 55, 30]);
  expect(reviewSettings(saved)).toEqual(saved);
});
