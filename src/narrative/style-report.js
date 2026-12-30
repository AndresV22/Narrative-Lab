import { frequent, summarize } from './style-stats.js';
import { rules } from '../domain/style-review.js';
import { escapeHtml } from '../core/utils.js';
import { csvText } from './csv.js';
import { downloadText, exportDocxFromHtml, injectPrintRoot, sanitizeFilename } from './export.js';
export function styleReport(book, profile, stats, hits, decisions, format) {
  const title = 'Revisión de estilo · ' + book.name + ' · ' + profile.name;
  const lines = [['Sección', 'Fragmento', 'Indicador', 'Resultado', 'Detalle']];
  for (const b of [stats.total, ...stats.groups]) {
    const r = summarize(b);
    for (const [metric, value] of Object.entries({
      Palabras: r.words,
      'Formas distintas': r.unique,
      'Diversidad (%)': r.diversity,
      'Diálogo con raya (%)': r.dialogue,
      'Palabras por oración': r.sentence,
      'Palabras por párrafo': r.paragraph,
      'Minutos a 200 palabras/min': r.minutes,
      Avisos: r.alerts,
    }))
      lines.push(['Estadísticas', r.title, metric, String(value), '']);
    lines.push([
      'Vocabulario',
      r.title,
      'Frecuencia',
      frequent(b)
        .map(([w, n]) => w + ' (' + n + ')')
        .join(', '),
      '',
    ]);
  }
  const location = (item) =>
    [stats.byItem.get(item).title, item.kind === 'scene' ? item.title : '']
      .filter(Boolean)
      .join(' › ');
  for (const h of hits) {
    const status = decisions.get(h.key);
    lines.push([
      'Avisos',
      location(h.item),
      rules[h.rule],
      status === 'intent' ? 'Intencional' : status ? 'Ignorado' : 'Pendiente',
      h.matches ? h.matches.length + ' apariciones · ' + h.sample : h.detail + ' ' + h.sample,
    ]);
  }
  for (const b of stats.groups)
    for (const { item, comment } of b.comments)
      if (!comment.resolved)
        lines.push(['Comentarios', location(item), 'Pendiente', '', comment.body]);
  if (format === 'csv') return csvText(lines.map((row, i) => [i ? title : 'Informe', ...row]));
  let section = '';
  const content = lines
    .slice(1)
    .map(([key, ...row]) => {
      const header = key === section ? '' : '<h2>' + key + '</h2>';
      section = key;
      return header + '<p>' + escapeHtml(row.filter(Boolean).join(' · ')) + '</p>';
    })
    .join('');
  return (
    '<article class="nl-book-export"><h1>' + escapeHtml(title) + '</h1>' + content + '</article>'
  );
}
export function exportStyle(book, profile, stats, hits, decisions, format) {
  const content = styleReport(book, profile, stats, hits, decisions, format);
  const name = sanitizeFilename('Estilo - ' + book.name);
  if (format === 'csv') return downloadText(name + '.csv', content, 'text/csv;charset=utf-8');
  if (format === 'docx') return exportDocxFromHtml(content, name);
  return injectPrintRoot(content);
}
