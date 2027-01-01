import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  SCHEMA_VERSION,
  createEmptyBook,
  createEmptyWorkspace,
  migrateWorkspace,
  validateWorkspace,
} from './models.js';

describe('validateWorkspace', () => {
  it('rechaza no-objeto', () => {
    const r = validateWorkspace(null);
    expect(r.ok).toBe(false);
  });

  it('rechaza sin books', () => {
    const r = validateWorkspace({});
    expect(r.ok).toBe(false);
  });

  it('rechaza books no array', () => {
    const r = validateWorkspace({ books: 'x' });
    expect(r.ok).toBe(false);
  });

  it('acepta workspace mínimo', () => {
    const r = validateWorkspace({ books: [] });
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.workspace.schemaVersion).toBe(SCHEMA_VERSION);
      expect(r.workspace.books).toEqual([]);
      expect(r.workspace.authorProfile).toBeDefined();
      expect(r.workspace.authorProfile.name).toBe('');
    }
  });

  it('rechaza esquema futuro', () => {
    const r = validateWorkspace({ schemaVersion: SCHEMA_VERSION + 99, books: [] });
    expect(r.ok).toBe(false);
  });
});

describe('migrateWorkspace', () => {
  it('normaliza libros y versión', () => {
    const ws = createEmptyWorkspace();
    const b = createEmptyBook({ name: 'Test' });
    ws.books.push(b);
    const m = migrateWorkspace(ws);
    expect(m.schemaVersion).toBe(SCHEMA_VERSION);
    expect(m.books[0].name).toBe('Test');
    expect(m.authorProfile).toBeDefined();
  });

  it('añade authorProfile si falta', () => {
    const m = migrateWorkspace({ schemaVersion: 1, books: [] });
    expect(m.authorProfile).toBeDefined();
  });
});

describe('normalizeBook via validateWorkspace', () => {
  beforeEach(() => {
    vi.spyOn(crypto, 'randomUUID').mockReturnValue('fixed-uuid-1');
  });

  it('rellena campos por defecto', () => {
    const r = validateWorkspace({
      books: [{}],
    });
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.workspace.books[0].id).toBe('fixed-uuid-1');
      expect(r.workspace.books[0].name).toBe('Sin título');
      expect(r.workspace.books[0].kanbanBoards).toEqual([]);
    }
  });

  it('normaliza kanbanBoards en el libro', () => {
    const r = validateWorkspace({
      books: [
        {
          kanbanBoards: [
            {
              id: 'b1',
              name: 'T1',
              columns: [
                { id: 'c1', title: 'A', order: 0, tasks: [{ id: 't1', title: 'X', description: '', startDate: '', dueDate: '', backgroundColor: '' }] },
              ],
            },
          ],
        },
      ],
    });
    expect(r.ok).toBe(true);
    if (r.ok) {
      const kb = r.workspace.books[0].kanbanBoards[0];
      expect(kb.name).toBe('T1');
      expect(kb.columns[0].tasks[0].title).toBe('X');
    }
  });

  it('normaliza personaje legacy sin campos nuevos', () => {
    const r = validateWorkspace({
      books: [
        {
          characters: [{ id: 'c1', name: 'Ana', role: 'secundario' }],
        },
      ],
    });
    expect(r.ok).toBe(true);
    if (r.ok) {
      const ch = r.workspace.books[0].characters[0];
      expect(ch.paternalSurname).toBe('');
      expect(ch.maternalSurname).toBe('');
      expect(ch.nicknames).toBe('');
      expect(ch.likes).toBe('');
      expect(ch.birthPlace).toBe('');
    }
  });
});

it('migra fechas libres y conserva intervalos tras reexportar', () => {
  const input = { schemaVersion: 7, books: [{ id:'b', events: [{ id:'e', dateLabel:'Invierno' }] }] };
  const first = validateWorkspace(input).workspace;
  const ev = first.books[0].events[0];
  expect(ev).toMatchObject({dateLabel:'Invierno',startTime:'',endDate:'',endTime:''});
  Object.assign(ev,{startTime:'03:16',endDate:'1990-05-26',endTime:'14:30'});
  const next = validateWorkspace(JSON.parse(JSON.stringify(first))).workspace;
  expect(next.schemaVersion).toBe(7);
  expect(next.books[0].events[0]).toEqual(ev);
});

it('conserva la fecha civil y su nombre narrativo sin cambiar el formato del respaldo', () => {
  const event = { id: 'e', dateLabel: '10/05/2200', narrativeDate: 'Primera marea' };
  const data = { schemaVersion: 7, books: [{ id: 'b', events: [event] }] };
  const { workspace } = validateWorkspace(data);
  const restored = validateWorkspace(JSON.parse(JSON.stringify(workspace))).workspace;
  expect(restored.books[0].events[0]).toMatchObject(event);
  expect(restored.schemaVersion).toBe(7);
});
