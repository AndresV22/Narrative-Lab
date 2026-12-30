import { it, expect } from 'vitest';
import { profile } from '../domain/style-review.js';
import { analyze, paragraphs, exceptions } from './style-review.js';
const check = (text, opts) => analyze([{ text, start: 0 }], profile(opts)).map((h) => h.rule);
it.each([
  ['repeat', 'Puerto gris, puerto gris, puerto gris.'],
  ['filler', 'En realidad sí, en realidad no.'],
  ['adverb', 'Lentamente, suavemente y finalmente.'],
  ['sentence', 'Un día de lluvia.', { sentence: 3 }],
  ['paragraph', 'Un día. Otra vez.', { paragraph: 3 }],
  ['opening', 'Ana lee. Ana corre. Ana duerme.'],
  ['custom', 'Camina sin rumbo.', { custom: 'sin rumbo' }],
  ['dialogue', '— Hola —Dijo Ana.'],
  ['dialogue', '-Hola.'],
  ['spacing', '«Hola”.'],
  ['spacing', 'Hola,, amigo.'],
])('detecta %s en %s', (rule, text, opts) => expect(check(text, opts)).toContain(rule));
it('respeta el alcance, diálogos correctos, exclusiones y categorías desactivadas', () => {
  expect(check('—Hola —dijo Ana—. ¿Vienes?...')).toEqual([]);
  expect(check('Luna de sol luna de sol luna.', { window: 3 })).toEqual([]);
  expect(check('Hola  allí.', { disabled: ['spacing'] })).toEqual([]);
  const p = profile();
  expect([
    ...exceptions({ characters: [{ name: 'Clara' }], places: [{ name: 'Faro' }] }, p, ['Bruma']),
  ]).toEqual(expect.arrayContaining(['clara', 'faro', 'bruma', 'desde']));
});
it('mantiene posiciones entre estilos y separa párrafos', () => {
  const root = document.createElement('div');
  root.innerHTML = '<p>Uno</p><blockquote><p>Dos<b>  tres</b>.</p></blockquote>';
  const [h] = analyze(paragraphs(root));
  expect(h.start).toBe(6);
  expect(h.fix).toBe(' ');
  expect(h.key).not.toBe(analyze([{ text: 'Dos  más.', start: 3 }])[0].key);
});
it('detecta puntuación de incisos y espacios de edición sin tocar un espacio protegido aislado', () => {
  expect(check('—Hola. —dijo Ana.')).toContain('dialogue');
  expect(check('—Hola —preguntó Ana.')).not.toContain('dialogue');
  expect(check('Hola\u00a0 Ana.')).toContain('spacing');
  expect(check('Hola\u00a0Ana.')).not.toContain('spacing');
});
it('reactiva una oración larga si cambia después de los primeros cien caracteres', () => {
  const key = (end) =>
    analyze([{ text: 'Camino '.repeat(40) + end, start: 0 }]).find((h) => h.rule === 'sentence')
      .key;
  expect(key('cerca')).not.toEqual(key('lejos'));
});
