import { it, expect } from 'vitest';
import { wordDelta } from './word-delta.js';
import { wordCountFromHtml } from '../core/utils.js';
it('separa bloques y conserva palabras con estilos en línea y espacios especiales', () => {
  expect(wordCountFromHtml('<p>Un</p><p>fa<b>ro</b>&nbsp;azul<br>alto</p>')).toBe(4);
  expect(wordDelta('<p>faro</p>', '<blockquote><i>faro</i></blockquote>')).toEqual({
    typed: 0,
    deleted: 0,
    pasted: 0,
  });
});
it('no multiplica palabras por pulsación y reconoce recortes y pegado', () => {
  expect(wordDelta('fa', 'far').typed).toBe(0);
  expect(wordDelta('fro', 'faro').typed).toBe(0);
  expect(wordDelta('Un faro', 'Un f').deleted).toBe(0);
  expect(wordDelta('Un faro', 'Un ').deleted).toBe(1);
  expect(wordDelta('Un faro', 'Un faro azul', 'insertFromPaste')).toEqual({
    typed: 0,
    deleted: 0,
    pasted: 1,
  });
  expect(wordDelta('Un faro', 'Un mar azul', 'insertFromPaste')).toEqual({
    typed: 0,
    deleted: 1,
    pasted: 2,
  });
  expect(wordDelta('Un faro', 'Un mar')).toEqual({ typed: 1, deleted: 1, pasted: 0 });
});
