import { expect, it } from 'vitest';
import {
  createChapter,
  createScene,
  createEmptyBook,
  createEmptyWorkspace,
  createAct,
  createEditorComment,
  createHighlight,
  validateWorkspace,
  createCharacter,
} from './models.js';
import { serializeWorkspace } from './import-export-workspace.js';
import { assembleBookHtml, computeProgressWordStats } from '../narrative/export.js';
import { linkCharacterToScene } from '../narrative/relations.js';
import {
  restructure,
  duplicate,
  splitItem,
  mergeNext,
  chapterToScene,
  promoteScene,
  bankScene,
  recoverScene,
  moveScenes,
  moveChapter,
} from './structure.js';
import { statesOf, progress } from './planning.js';

function model() {
  const scene = createScene({
    id: 's',
    content:
      '<blockquote><span class="nl-comment-mark" data-nl-comment-id="cm">Mi voz</span></blockquote>',
    summary: 'mar',
    plotIds: ['a'],
    tension: 8,
    privateNotes: 'privado',
    bookmarks: [{ offset: 4, label: 'luz' }],
  });
  const chapter = createChapter({ id: 'c', content: '<p>Comienzo</p>', scenes: [scene] });
  const book = createEmptyBook({
    chapters: [chapter, createChapter({ id: 'd', order: 1, content: '<p>Final</p>' })],
    acts: [createAct({ id: 'act', chapterIds: ['c'] })],
    characters: [createCharacter({ id: 'p' })],
  });
  book.editorComments.push(
    createEditorComment(book.id, 'scene', 's', 'nota', { id: 'cm', chapterId: 'c' })
  );
  linkCharacterToScene(book, 'p', 'c', 's');
  return book;
}
function roundTrip(book) {
  const ws = createEmptyWorkspace();
  ws.books.push(book);
  return validateWorkspace(JSON.parse(serializeWorkspace(ws))).workspace.books[0];
}
it('restaura el banco desde JSON sin contarlo en el manuscrito y reasigna comentarios y relaciones', () => {
  const book = model();
  book.writingStates = [{ id: 'closed', name: 'Listo', complete: true, color: '#990000' }];
  restructure(book, 'banco', (b) => bankScene(b, 's'));
  const loaded = roundTrip(book);
  expect(statesOf(loaded)).toEqual(book.writingStates);
  expect(computeProgressWordStats(loaded).total).toBe(2);
  expect(assembleBookHtml(loaded)).not.toContain('Mi voz');
  restructure(loaded, 'volver', (b) => recoverScene(b, 's', 'd'));
  expect(loaded.chapters[1].scenes[0]).toMatchObject({
    privateNotes: 'privado',
    tension: 8,
    summary: 'mar',
    plotIds: ['a'],
  });
  expect(loaded.relationships[0].meta.chapterId).toBe('d');
  expect(loaded.editorComments[0].chapterId).toBe('d');
  expect(loaded.snapshots[0].payload.snapshots).toEqual([]);
  expect(progress(loaded, loaded.chapters).percent).toBe(100);
});
it('duplica los identificadores de forma independiente y permite mover las dos escenas', () => {
  const book = model();
  const id = restructure(book, 'copiar', (b) => duplicate(b, 'c'));
  const copy = book.chapters[1].scenes[0];
  expect(book.acts[0].chapterIds).toEqual(['c', id]);
  expect(copy.id).not.toBe('s');
  expect(copy.content).toContain(book.editorComments[1].id);
  expect(book.editorComments[1].id).not.toBe('cm');
  restructure(book, 'mover', (b) => moveScenes(b, ['s', copy.id], 'd'));
  expect(book.chapters[2].scenes.map((s) => s.order)).toEqual([0, 1]);
  expect(book.relationships.every((r) => r.meta.chapterId === 'd')).toBe(true);
  restructure(book, 'orden', (b) => moveChapter(b, 'd', 'c', 'act'));
  expect(book.chapters[0].id).toBe('d');
  expect(book.acts[0].chapterIds).toContain('d');
});
it('divide una anotación y conserva formato y marcadores al unir los fragmentos', () => {
  const book = model();
  const text = book.chapters[0].scenes[0].content;
  restructure(book, 'corte', (b) =>
    splitItem(b, 's', [text.replace('Mi voz', 'Mi '), text.replace('Mi voz', 'voz'), 3])
  );
  const right = book.chapters[0].scenes[1];
  expect(right.bookmarks[0].offset).toBe(1);
  expect(right.content).toContain(book.editorComments[1].id);
  restructure(book, 'unir', (b) => mergeNext(b, 's'));
  expect(book.chapters[0].scenes[0].bookmarks[0].offset).toBe(4);
  expect(book.editorComments.every((c) => c.sourceId === 's')).toBe(true);
  expect(book.chapters[0].scenes[0].content).toContain('<blockquote>');
});
it('mantiene el orden al fusionar capítulos con texto propio y convertir escenas', () => {
  const book = model();
  book.highlights.push(createHighlight(book.id, 'chapter', 'd', 'Final'));
  restructure(book, 'unir', (b) => mergeNext(b, 'c'));
  const html = assembleBookHtml(book);
  expect(html.indexOf('Mi voz')).toBeLessThan(html.indexOf('Final'));
  expect(book.highlights[0].sourceKind).toBe('scene');
  const id = restructure(book, 'convertir', (b) => chapterToScene(b, 'c'));
  expect(book.chapters[0].scenes[0].id).toBe(id);
  restructure(book, 'separar', (b) => splitItem(b, 'c', null, 's'));
  expect(book.chapters[1].scenes[0].id).toBe('s');
  const chId = restructure(book, 'promover', (b) => promoteScene(b, 's'));
  expect(book.editorComments[0]).toMatchObject({ sourceKind: 'chapter', sourceId: chId });
  expect(book.relationships[0].type).toBe('character_chapter');
});
it('admite un libro antiguo, excluye capítulos y escenas y revierte un cambio fallido', () => {
  const book = roundTrip(
    createEmptyBook({
      chapters: [
        createChapter({
          content: '<p>Texto</p>',
          scenes: [createScene({ content: '<p>Escena</p>' })],
        }),
      ],
    })
  );
  expect(book).not.toHaveProperty('writingStates');
  expect(statesOf(book)).toHaveLength(7);
  const original = structuredClone(book);
  expect(() => restructure(book, 'error', (b) => moveScenes(b, ['s'], 'no'))).toThrow();
  expect(book).toEqual(original);
  book.chapters[0].scenes[0].excluded = true;
  expect(assembleBookHtml(roundTrip(book))).not.toContain('Escena');
  book.chapters[0].excluded = true;
  expect(assembleBookHtml(roundTrip(book))).not.toContain('Texto');
});

it('al fusionar mantiene los eventos de ambas escenas y el intervalo de la ficha fechada', () => {
  const first = createScene({ eventIds: ['a'] });
  const second = createScene({
    eventIds: ['a', 'b'], storyDate: 'Día 1', storyTime: '18:00', endTime: '18:30',
  });
  const book = createEmptyBook({ chapters: [createChapter({ scenes: [first, second] })] });
  mergeNext(book, first.id);
  expect(first).toMatchObject({
    eventIds: ['a', 'b'], storyDate: 'Día 1', storyTime: '18:00', endTime: '18:30',
  });
});
