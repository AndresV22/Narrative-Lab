import { it, expect } from 'vitest';
import { manuscriptStats, summarize, frequent } from './style-stats.js';
it('agrega escenas por capítulo, omite incisos y cuenta formas sin distinguir mayúsculas', () => {
  const ch = { kind: 'chapter', id: 'c', title: 'Uno' },
    s = { kind: 'scene', chapterId: 'c', id: 's' };
  const stats = manuscriptStats([ch, s], [{ sourceKind: 'scene', sourceId: 's', body: 'Revisar' }]);
  expect(summarize(stats.total).diversity).toBe(0);
  stats.collect(ch, [{ text: 'Ana llegó.' }], []);
  stats.collect(s, [{ text: '—Hola —dijo Ana—, hola.' }], [{}]);
  expect(stats.groups).toHaveLength(1);
  expect(stats.groups[0].comments[0].item).toBe(s);
  expect(summarize(stats.total)).toMatchObject({
    words: 6,
    unique: 4,
    dialogue: 33,
    paragraph: 3,
    alerts: 1,
    diversity: 67,
  });
  expect(frequent(stats.total)[0]).toEqual(['ana', 2]);
});

it('incluye la comilla de continuación de diálogo y permite abrir capítulos vacíos', () => {
  const chapter = {kind:'chapter', id:'a', title:'Uno'};
  const empty = {kind:'chapter', id:'b', title:'Dos'};
  const stats = manuscriptStats([chapter,empty],[]);
  stats.collect(chapter,[{text:'»Volvemos a casa.'}],[]);
  expect(summarize(stats.total).dialogue).toBe(100);
  expect(stats.groups[1].source).toBe(empty);
});
