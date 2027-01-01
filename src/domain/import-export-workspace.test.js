import { describe, it, expect } from 'vitest';
import {
  APP_EXPORT_NAME,
  EXPORT_FORMAT_VERSION,
  buildExportPayload,
  mergeWorkspaces,
  mergeWorkspacesKeepBoth,
  parseAndValidate,
  serializeWorkspace,
} from './import-export-workspace.js';
import { createEmptyBook, createEmptyWorkspace, createKanbanBoard } from './models.js';

describe('buildExportPayload', () => {
  it('incluye metadatos y libros', () => {
    const ws = createEmptyWorkspace();
    const b = createEmptyBook({ name: 'Libro A' });
    ws.books.push(b);
    const p = buildExportPayload(ws);
    expect(p.appName).toBe(APP_EXPORT_NAME);
    expect(p.exportFormatVersion).toBe(EXPORT_FORMAT_VERSION);
    expect(p.books).toHaveLength(1);
    expect(p.books[0].name).toBe('Libro A');
    expect(p.authorProfile).toBeDefined();
    expect(p.exportedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });
});

describe('serializeWorkspace', () => {
  it('produce JSON parseable', () => {
    const ws = createEmptyWorkspace();
    const s = serializeWorkspace(ws);
    const o = JSON.parse(s);
    expect(o.books).toEqual([]);
  });
});

describe('mergeWorkspaces', () => {
  it('actualiza libro por id coincidente', () => {
    const base = createEmptyWorkspace();
    const b1 = createEmptyBook({ name: 'Uno' });
    base.books.push(b1);
    const incoming = createEmptyWorkspace();
    const b2 = { ...createEmptyBook({ name: 'Actualizado' }), id: b1.id };
    incoming.books.push(b2);
    const m = mergeWorkspaces(base, incoming);
    expect(m.books).toHaveLength(1);
    expect(m.books[0].name).toBe('Actualizado');
  });

  it('sustituye tableros Kanban al fusionar libro por id', () => {
    const base = createEmptyWorkspace();
    const b1 = createEmptyBook({ name: 'L' });
    b1.kanbanBoards = [createKanbanBoard({ name: 'Viejo' })];
    base.books.push(b1);
    const incoming = createEmptyWorkspace();
    const b2 = createEmptyBook({ name: 'L', id: b1.id });
    b2.kanbanBoards = [createKanbanBoard({ name: 'Nuevo' })];
    incoming.books.push(b2);
    const m = mergeWorkspaces(base, incoming);
    expect(m.books[0].kanbanBoards).toHaveLength(1);
    expect(m.books[0].kanbanBoards[0].name).toBe('Nuevo');
  });

  it('añade libros nuevos', () => {
    const base = createEmptyWorkspace();
    const a = createEmptyBook({ name: 'A' });
    base.books.push(a);
    const incoming = createEmptyWorkspace();
    const b = createEmptyBook({ name: 'B' });
    incoming.books.push(b);
    const m = mergeWorkspaces(base, incoming);
    expect(m.books).toHaveLength(2);
  });
});

describe('mergeWorkspacesKeepBoth', () => {
  it('reasigna id en colisión y actualiza bookId en highlights', () => {
    const base = createEmptyWorkspace();
    const b1 = createEmptyBook({ name: 'Original' });
    base.books.push(b1);
    const incoming = createEmptyWorkspace();
    const dup = createEmptyBook({ name: 'Copia' });
    dup.id = b1.id;
    dup.highlights = [{ bookId: b1.id, id: 'h1', excerpt: 'x' }];
    incoming.books.push(dup);
    const m = mergeWorkspacesKeepBoth(base, incoming);
    expect(m.books).toHaveLength(2);
    const added = m.books.find((x) => x.name === 'Copia');
    expect(added).toBeDefined();
    expect(added.id).not.toBe(b1.id);
    expect(added.highlights[0].bookId).toBe(added.id);
  });
});

describe('parseAndValidate', () => {
  it('delega en validateWorkspace', () => {
    const r = parseAndValidate({ books: [] });
    expect(r.ok).toBe(true);
  });
});

describe('compatibilidad de respaldos al reexportar', () => {
  function roundTrip(data) {
    const first = parseAndValidate(data);
    expect(first.ok).toBe(true);
    const second = parseAndValidate(JSON.parse(serializeWorkspace(first.workspace)));
    expect(second.ok).toBe(true);
    expect(second.workspace).toEqual(first.workspace);
    return second.workspace;
  }

  it.each([undefined, 1, 2, 3, 4, 5, 6, 7])(
    'conserva el manuscrito del esquema %s',
    (schemaVersion) => {
      const chapter = {
        id: 'c',
        title: 'El faro',
        chapterGoal: 'Recuperar la luz',
        content: '<p>Viento</p>',
        scenes: [
          { id: 's', title: 'Mar', content: '<blockquote>Uno<br>Dos</blockquote><p>Fin</p>' },
        ],
      };
      const old = {
        id: 'b',
        name: 'Las islas',
        worldRules: '<p>Siempre llueve</p>',
        extras: '<p>Glosario</p>',
        chapters: [chapter],
        events: [{ id: 'e', dateLabel: 'Invierno', title: 'Tormenta' }],
      };
      const data = schemaVersion ? { schemaVersion, books: [old] } : { books: [old] };
      const [book] = roundTrip(data).books;
      expect(book.chapters[0]).toMatchObject(chapter);
      expect(book.rules[0].content).toBe(old.worldRules);
      expect(book.extraBlocks[0].content).toBe(old.extras);
      expect(book.events).toMatchObject(old.events);
      expect(book.chapters[0].scenes[0]).not.toHaveProperty('versions');
    }
  );

  it('mantiene estados, historial, comentarios, vínculos y fechas en un respaldo completo', () => {
    const reference = { bookId: 'b', sourceKind: 'scene', sourceId: 's', chapterId: 'c' };
    const book = {
      id: 'b',
      name: 'Puerto',
      writingStates: [{ id: 'ready', name: 'Revisado', color: '#123456', complete: true }],
      chapters: [
        {
          id: 'c',
          title: 'Puerto',
          stateId: 'ready',
          chapterGoal: 'Volver',
          scenes: [
            {
              id: 's',
              title: 'Llegada',
              stateId: 'ready',
              content: '<p>Última luz</p>',
              versions: [{ date: 1700000000000, title: 'Borrador', content: '<p>Luz</p>' }],
            },
          ],
        },
      ],
      highlights: [{ ...reference, id: 'h', excerpt: 'luz' }],
      editorComments: [{ ...reference, id: 'm', body: 'Revisar', resolved: true }],
      characters: [{ id: 'p', name: 'Mara' }],
      events: [
        {
          id: 'e',
          dateLabel: '10/05/2200',
          narrativeDate: 'Primera marea',
          startTime: '23:50',
          endDate: '2200-05-11',
          endTime: '00:10',
        },
      ],
      relationships: [
        {
          id: 'r',
          type: 'character_event',
          from: { kind: 'character', id: 'p' },
          to: { kind: 'event', id: 'e' },
        },
      ],
    };
    const restored = roundTrip({ schemaVersion: 7, books: [book] });
    expect(restored.books[0]).toMatchObject(book);
  });
});
