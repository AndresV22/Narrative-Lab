import { expect, it } from 'vitest';
import { bookmarkRange } from './reading-content.js';

it('recupera un pasaje único tras una edición incluso si cruza estilos', () => {
  const root = document.createElement('div');
  root.innerHTML = 'Hoy el <strong>faro</strong> brilló.';
  const result = bookmarkRange(root, { offset: 0, quote: 'el faro' });
  expect(result.offset).toBe(4);
  expect(result.range.toString()).toBe('el faro');
});

it('respeta la posición original en textos repetidos y evita seleccionar coincidencias ambiguas', () => {
  const root = document.createElement('div');
  root.textContent = 'Luz y Luz';
  expect(bookmarkRange(root, { offset: 6, quote: 'Luz' }).range.startOffset).toBe(6);
  expect(bookmarkRange(root, { offset: 1, quote: 'Luz' })).toBeNull();
  expect(bookmarkRange(root, { offset: 1 })).toBeNull();
});
