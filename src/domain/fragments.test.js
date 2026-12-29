import { expect, it } from 'vitest';
import { resolveFragment } from './fragments.js';

it.each([
  ['synopsis', 'Sinopsis'],
  ['historicalContext', 'Contexto'],
  ['worldRules', 'Reglas del mundo'],
  ['prologue', 'Prólogo'],
  ['epilogue', 'Epílogo'],
  ['extras', 'Extras'],
])('lee y escribe la sección %s', (kind, title) => {
  const book = { [kind]: 'antes' };
  const fragment = resolveFragment(book, kind);
  expect(fragment.title).toBe(title);
  expect(fragment.read()).toBe('antes');
  fragment.write('<p>después</p>');
  expect(book[kind]).toBe('<p>después</p>');
});

it.each([
  ['worldRule', 'rules', 'content', 'Regla'],
  ['chapter', 'chapters', 'content', 'Capítulo'],
  ['extra', 'extraBlocks', 'content', 'Extra'],
  ['note', 'notes', 'content', 'Nota'],
  ['plot', 'plots', 'description', 'Trama'],
  ['place', 'places', 'description', 'Lugar'],
])('selecciona el campo y título de %s por identificador', (kind, list, field, fallback) => {
  const target = { id: 'b', [field]: 'antes' };
  const book = { [list]: [{ id: 'a' }, target] };
  expect(resolveFragment(book, kind, 'b').title).toBe(fallback);
  target[kind === 'place' ? 'name' : 'title'] = '  Niebla ';
  const fragment = resolveFragment(book, kind, 'b');
  expect(fragment.title).toBe('Niebla');
  expect(fragment.read()).toBe('antes');
  fragment.write('después');
  expect(target[field]).toBe('después');
  expect(book[list][0]).toEqual({ id: 'a' });
});

it('limita la escena al capítulo solicitado y compone el título para PDF', () => {
  const book = {
    chapters: ['A', 'B'].map((id) => ({
      id,
      title: id,
      scenes: [{ id: 's', title: ' Mar ', content: id }],
    })),
  };
  const scene = resolveFragment(book, 'scene', 's', 'B');
  expect(scene.title).toBe('Mar — B');
  expect(scene.read()).toBe('B');
  scene.write('nuevo');
  expect(book.chapters.map((ch) => ch.scenes[0].content)).toEqual(['A', 'nuevo']);
});

it('ignora destinos desconocidos o eliminados', () => {
  const book = { chapters: [] };
  for (const kind of ['scene', 'chapter', 'unknown']) {
    const fragment = resolveFragment(book, kind, 'x', 'y');
    expect(fragment.read()).toBe('');
    fragment.write('texto');
  }
  expect(book).toEqual({ chapters: [] });
});
