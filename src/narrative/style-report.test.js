import { it, expect } from 'vitest';
import { styleReport } from './style-report.js';
import { manuscriptStats } from './style-stats.js';

it('escapa el texto del informe, conserva decisiones y omite comentarios resueltos', () => {
  const item = { kind: 'chapter', id: 'c', title: 'El viaje' };
  const comments = ['=2+3', 'Privado'].map((body, i) => ({
    sourceKind: 'chapter',
    sourceId: 'c',
    body,
    resolved: i === 1,
  }));
  const stats = manuscriptStats([item], comments);
  const render = (format) =>
    styleReport(
      { name: '<script>' },
      { name: 'Prueba' },
      stats,
      [{ item, key: 'h', sample: '<img>', rule: 'spacing', detail: 'Prueba' }],
      new Map([['h', 'intent']]),
      format
    );
  expect(render('pdf')).not.toContain('<script>');
  expect(render('pdf')).toContain('&lt;img&gt;');
  expect(render('csv')).toContain('Intencional');
  expect(render('csv')).toContain("'=2+3");
  expect(render('csv')).not.toContain('Privado');
});
