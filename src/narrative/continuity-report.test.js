import { it, expect } from 'vitest';
import { reportContent } from './continuity-report.js';

it('escapa texto, protege las celdas y diferencia decisiones vigentes e históricas', () => {
  const decision = { intentional: true, reason: '=2+3', message: 'Secreto' };
  const book = {
    name: '<b>Isla</b>',
    continuityDecisions: [decision, { message: 'Antiguo', reason: '@nota' }],
  };
  const issues = [{ message: 'Secreto', refs: [], decision, level: 'Alta' }];
  const csv = reportContent(book, issues, 'csv');
  expect(csv).toContain("'=2+3");
  expect(csv).toContain("'@nota");
  const html = reportContent(book, issues, 'pdf');
  expect(html).toContain('&lt;b&gt;Isla');
  expect(html).toContain('Ya no se aplica');
  expect(html.match(/Secreto/g)).toHaveLength(1);
});
