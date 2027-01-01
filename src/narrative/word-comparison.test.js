import { it, expect } from 'vitest';
import { comparisonText, compareWords } from './word-comparison.js';
it('localiza sustituciones sin perder palabras o saltos', () => {
  const a = 'café reciclado con pan\nEl mar';
  const b = 'café tibio con pan\nEl sol';
  const chunks = [...compareWords(a, b)];
  expect(chunks.filter(([l, r]) => l !== r)).toEqual([
    ['reciclado', 'tibio'],
    ['mar', 'sol'],
  ]);
  expect(chunks.map((x) => x[0]).join('')).toBe(a);
  expect(chunks.map((x) => x[1]).join('')).toBe(b);
});

it('mantiene Ivo y Al al borrar una oración larga y añadir otra en otro párrafo', () => {
  const removed =
    'El agua se enfrió lentamente bajo la lámpara mientras la señal seguía sonando y los últimos pasajeros se acomodaban en el banco más alejado del ruido. ';
  const before = 'Tomó el café reciclado. ' + removed + 'Ivo miró la luna.\nAl amanecer salió.';
  const after = 'Tomó el café tibio. Ivo miró la luna.\nLa puerta se cerró. Al amanecer salió.';
  const chunks = [...compareWords(before, after)];
  const changes = chunks.filter(([l, r]) => l !== r);
  expect(changes.flat().join('')).not.toMatch(/Ivo|Al /);
  expect(chunks.map(([l]) => l).join('')).toBe(before);
  expect(chunks.map(([, r]) => r).join('')).toBe(after);
});

it('reconstruye textos vacíos, espacios y cambios separados por varias ventanas', () => {
  const long = 'noche de bruma\n'.repeat(400);
  for (const [a, b] of [
    ['', long],
    [long, ''],
    ['a  b', 'a\nb'],
    ['antes ' + long + 'fin', 'hoy ' + long + 'ayer'],
  ]) {
    const chunks = [...compareWords(a, b)];
    expect(chunks.map(([l]) => l).join('')).toBe(a);
    expect(chunks.map(([, r]) => r).join('')).toBe(b);
  }
});

it.each([
  ['<p>La <em>luz</em></p>', 'La luz'],
  ['<p><br></p>', ''],
  ['<p>Uno</p>\n  <p><br></p><p>Dos</p>', 'Uno\n\nDos'],
  ['<blockquote><p>Uno<br>Dos</p></blockquote><p>Tres</p>', 'Uno\nDos\nTres'],
  ['<ol><li>A</li><li>B</li></ol><div>C</div>', 'A\nB\nC'],
  ['A&nbsp;B\u200b', 'A B'],
  ['<p>Uno  dos</p><p>Texto\tfinal</p>', 'Uno  dos\nTexto\tfinal'],
])('extrae el texto de %s sin inventar saltos', (html, expected) => {
  expect(comparisonText(html)).toBe(expected);
});
