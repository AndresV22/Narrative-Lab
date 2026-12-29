import { it, expect } from 'vitest';
import { archive, restore, checkpoint, restoreVersion } from './recovery.js';
import {
  createEmptyBook,
  createChapter,
  createScene,
  createEmptyWorkspace,
  migrateWorkspace,
  validateWorkspace,
} from './models.js';
import { applyPlan, replacementPlan } from '../narrative/replacement-plan.js';
import { serializeWorkspace } from './import-export-workspace.js';

function setup() {
  const scene = createScene({ content: '<p title="Sol">Sol <b>Sol</b></p>' });
  const chapter = createChapter({ scenes: [scene] });
  const book = createEmptyBook({ chapters: [chapter] });
  const ws = createEmptyWorkspace();
  ws.books.push(book);
  return { ws, book, chapter, scene };
}
it('restaura por orden de dependencia con vínculos y actos', () => {
  const { ws, book, chapter, scene } = setup();
  book.acts = [{ id: 'a', chapterIds: [chapter.id] }];
  book.relationships = [
    { id: 'r', from: { kind: 'character' }, to: { kind: 'scene', id: scene.id } },
  ];
  const original = structuredClone(book);
  archive(ws, book, chapter, scene);
  archive(ws, book, chapter);
  archive(ws, book);
  expect(() => restore(ws, ws.trash[2])).toThrow();
  while (ws.trash.length) restore(ws, ws.trash[0]);
  expect(book).toEqual(original);
});
it('reemplaza texto literal y conserva la versión en un respaldo v7', () => {
  const { ws, book, scene } = setup();
  const changes = replacementPlan(book, 'Sol', '$&<');
  expect(changes[0].count).toBe(2);
  expect(applyPlan(book, changes)).toBe(true);
  expect(scene.content).toBe('<p title="Sol">$&amp;&lt; <b>$&amp;&lt;</b></p>');
  const saved = validateWorkspace(JSON.parse(serializeWorkspace(ws))).workspace.books[0].chapters[0]
    .scenes[0];
  restoreVersion(saved, saved.versions[0]);
  expect(saved.content).toContain('Sol <b>Sol');
  expect(saved.versions[0].content).toBe(scene.content);
  for (let i = 0; i < 25; i++) {
    saved.title = String(i);
    checkpoint(saved);
  }
  expect(saved.versions).toHaveLength(20);
});

it('conserva la papelera al reabrir y la excluye de los respaldos antiguos y nuevos', () => {
  const { ws, book, chapter, scene } = setup();
  const legacy = JSON.parse(serializeWorkspace(ws));
  const restored = validateWorkspace(legacy).workspace.books[0].chapters[0].scenes[0];
  expect(restored.content).toBe(scene.content);
  expect(restored).not.toHaveProperty('versions');
  archive(ws, book, chapter, scene);
  expect(JSON.parse(serializeWorkspace(ws))).not.toHaveProperty('trash');
  const local = migrateWorkspace(structuredClone(ws));
  restore(local, local.trash[0]);
  expect(local.books[0].chapters[0].scenes[0].content).toBe(scene.content);
});
