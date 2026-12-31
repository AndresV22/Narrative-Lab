import { it, expect } from 'vitest';
import { buildEdition, editionHtml, roman } from './publication.js';
import { profile } from '../domain/publication.js';
const book = {
  name: 'Isla',
  acts: [{ id: 'a', title: 'I', chapterIds: ['c'] }],
  chapters: [
    {
      id: 'c',
      title: 'Noche',
      content: '<p>Mar</p>',
      scenes: [
        { id: '1', title: 'Vela', content: '<p>TODO</p>' },
        { id: '2', title: 'Sur', content: 'Sur' },
      ],
    },
  ],
};
it('crea un índice navegable según selección sin alterar el libro', () => {
  const before = JSON.stringify(book);
  const p = {
    ...profile(book),
    omit: ['2'],
    acts: true,
    legal: '2026',
    bio: 'Autora',
    sceneTitles: true,
  };
  const edition = buildEdition(book, p);
  const html = editionHtml(edition);
  expect(html).toContain('href="#pub-');
  expect(html).toContain('Vela');
  expect(html).not.toContain('Sur');
  expect(edition.issues.some((i) => i.message.includes('provisional'))).toBe(true);
  expect(edition.sections.map((s) => s.kind)).toEqual([
    'title',
    'extra',
    'toc',
    'act',
    'chapter',
    'extra',
  ]);
  expect(JSON.stringify(book)).toBe(before);
  expect(roman(49)).toBe('XLIX');
});
it('bloquea un manuscrito sin contenido y respeta el alcance del capítulo', () => {
  const p = { ...profile(book), omit: ['c'] };
  expect(buildEdition(book, p).issues.some((i) => i.blocking)).toBe(true);
  expect(buildEdition(book, p, 'c').sections).toHaveLength(1);
});

it('incluye los agradecimientos en el índice y tras el epílogo solo en el libro completo', () => {
  const story = { ...book, epilogue: '<p>Fin</p>' };
  const p = { ...profile(book), thanks: 'Gracias a Clara', bio: 'Autora' };
  const { sections } = buildEdition(story, p);
  const thanks = sections.at(-2);
  expect(sections.at(-3).title).toBe('Epílogo');
  expect(thanks.html).toContain('Gracias a Clara');
  expect(sections.find(s => s.kind === 'toc').html).toContain('href="#' + thanks.id + '">Agradecimientos');
  expect(editionHtml(buildEdition(story, p, 'c'))).not.toContain('Agradecimientos');
  expect(editionHtml(buildEdition(story, { ...p, thanks: ' ' }))).not.toContain('Agradecimientos');
});
