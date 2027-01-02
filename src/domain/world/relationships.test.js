import { it, expect } from 'vitest';
import fixture from '../../../docs/ejemplo-mundos-v10.json';
import { directory, matches, connections } from './directory.js';
import { draft } from './model.js';

it('resuelve cada relación por entrega aunque coincidan los ids de escenas y personajes', () => {
  const s = fixture.series[0];
  const before = JSON.stringify(fixture);
  const rows = directory(s, draft(s), fixture.books);
  const cards = rows.filter((r) => r.kind === 'relationship');
  expect(cards).toHaveLength(3);
  for (const b of fixture.books.slice(0, 3)) {
    const scene = b.chapters[0].scenes[0];
    const row = cards.find((r) => r.items[0].book === b.name);
    expect(row.title).toContain(scene.title);
    expect(row.category).toBe('Personaje → Escena');
    expect(matches(row, b.name, true)).toBe(true);
    expect(row.title).not.toContain('character_scene');
  }
  expect(JSON.stringify(fixture)).toBe(before);
});

it('muestra el papel, conserva la dirección y no inventa fichas al retirar un destino', () => {
  const book = {
    characters: [
      { id: 'a', name: 'Ada' },
      { id: 'b', name: 'Luz' },
    ],
    relationships: [
      {
        id: 'r',
        type: 'character_character',
        from: { kind: 'character', id: 'a' },
        to: { kind: 'character', id: 'b' },
        meta: { role: 'madre' },
      },
    ],
  };
  const w = draft(book);
  const rows = directory(book, w);
  expect(rows.at(-1).title).toBe('Ada es madre de Luz');
  expect(connections(w, rows).map((x) => x.to.id)).toEqual(['a', 'b']);
  expect(w.links).toEqual([]);
  book.characters.pop();
  expect(connections(w, directory(book, w))).toHaveLength(1);
  expect(directory(book, w).at(-1).title).toContain('Ficha no disponible');
});
