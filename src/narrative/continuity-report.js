import { escapeHtml } from '../core/utils.js';
import { checks, continuitySettings } from '../domain/continuity-settings.js';
import { describeScene } from './continuity.js';
import { csvText } from './csv.js';
import { downloadText, exportDocxFromHtml, injectPrintRoot, sanitizeFilename } from './export.js';

function reportRows(book, issues) {
  const rows = issues.map((issue) => ({
    status: issue.decision
      ? issue.decision.intentional
        ? 'Intencional'
        : 'Descartado'
      : 'Pendiente',
    level: issue.level,
    message: issue.message,
    context: issue.refs
      .map((r) =>
        [r.chapter.title + ' › ' + r.scene.title, describeScene(r)].filter(Boolean).join(' · ')
      )
      .join(' / '),
    reason: issue.decision?.reason || '',
  }));
  const applied = new Set(issues.map((i) => i.decision));
  for (const d of book.continuityDecisions || []) {
    if (!applied.has(d))
      rows.push({
        status: (d.intentional ? 'Intencional' : 'Descartado') + ' · Ya no se aplica',
        level: '',
        message: d.message,
        context: d.context || '',
        reason: d.reason,
      });
  }
  return rows;
}

export function reportContent(book, issues, format) {
  const rows = reportRows(book, issues);
  if (format === 'csv')
    return csvText([
      ['Libro', 'Estado', 'Prioridad', 'Aviso', 'Escenas', 'Justificación'],
      ...rows.map((r) => [book.name, r.status, r.level, r.message, r.context, r.reason]),
    ]);
  const pending = rows.filter((r) => r.status === 'Pendiente');
  const decisions = rows.filter((r) => r.status !== 'Pendiente');
  const rules = continuitySettings(book.continuityRules);
  const group = (name, list) =>
    `<h2>${name} · ${list.length}</h2>` +
    list
      .map(
        (r) => `
   <h3>${escapeHtml([r.level, r.status].filter(Boolean).join(' · '))}</h3>
   <p>${escapeHtml(r.message)}</p><p>${escapeHtml(r.context)}</p>
   ${r.reason ? '<p>Justificación: ' + escapeHtml(r.reason) + '</p>' : ''}`
      )
      .join('');
  return `<article class="nl-book-export"><h1>Continuidad · ${escapeHtml(book.name)}</h1>
 ${rules.disabled.length ? '<p>Comprobaciones desactivadas: ' + rules.disabled.map((k) => checks[k]).join(', ') + '.</p>' : ''}
 ${group('Avisos pendientes', pending)}${group('Decisiones', decisions)}</article>`;
}

export function exportReport(book, issues, format) {
  const name = sanitizeFilename('Continuidad - ' + book.name);
  const content = reportContent(book, issues, format);
  if (format === 'csv') return downloadText(name + '.csv', content, 'text/csv;charset=utf-8');
  if (format === 'docx') return exportDocxFromHtml(content, name);
  return injectPrintRoot(content);
}
