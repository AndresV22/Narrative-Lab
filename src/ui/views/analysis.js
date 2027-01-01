/**
 * Panel de análisis — Narrative Lab
 */

import { computeProgressWordStats } from '../../narrative/export.js';
import { wordCountFromHtml, escapeHtml } from '../../core/utils.js';
import {
  detectNarrativeIssues,
  getBookHealth,
  getBookStats,
  getTimelineConflicts,
} from '../../narrative/analysis.js';

/**
 * @param {import('../../core/types.js').Book} book
 */
export function renderAnalysisPanel(book) {
  const health = getBookHealth(book);
  const stats = getBookStats(book);
  const progress = computeProgressWordStats(book);
  const chapters = progress.chapters.reduce((n, c) => n + c.words, 0);
  const count = (items = []) => items.reduce((n, item) => n + wordCountFromHtml(item.content), 0);
  const totals = {
    'Prólogo y epílogo': progress.total - chapters,
    'Capítulos y escenas': chapters,
    Sinopsis: wordCountFromHtml(book.synopsis),
    Reglas: book.rules?.length ? count(book.rules) : wordCountFromHtml(book.worldRules),
    Extras: book.extraBlocks?.length ? count(book.extraBlocks) : wordCountFromHtml(book.extras),
    Eventos: count(book.events),
    Notas: count(book.notes),
  };
  const narrativeOnly = detectNarrativeIssues(book);
  const timelineIssues = getTimelineConflicts(book);

  const issueRow = (/** @type {import('../../core/types.js').NarrativeIssue} */ i) => {
    const icon =
      i.severity === 'warning'
        ? '<i class="fa-solid fa-triangle-exclamation text-amber-300/90 mr-1.5" aria-hidden="true"></i>'
        : '<i class="fa-solid fa-circle-info text-slate-500 mr-1.5" aria-hidden="true"></i>';
    const cls = i.severity === 'warning' ? 'text-amber-200/90' : 'text-slate-400';
    return `<li class="text-sm ${cls} pl-1 border-l-2 flex items-start gap-2 ${i.severity === 'warning' ? 'border-amber-500/60' : 'border-nl-border'}"><span class="shrink-0 mt-0.5">${icon}</span><span>${escapeHtml(i.message)}</span></li>`;
  };

  return `
    <div class="nl-view space-y-8">
      <div>
        <h2 class="text-lg font-semibold text-white mb-1">Análisis del libro</h2>
        <p class="text-sm text-nl-muted">Avisos importantes y sugerencias informativas. El contador del menú solo cuenta avisos (<i class="fa-solid fa-triangle-exclamation text-amber-400/80" aria-hidden="true"></i>).</p>
      </div>
      <section class="p-4 rounded-xl border border-nl-border bg-nl-surface space-y-3">
        <h3 class="text-sm font-medium text-slate-200">Salud narrativa</h3>
        <div class="flex items-baseline gap-3">
          <span class="text-4xl font-semibold text-white tabular-nums">${health.score}</span>
          <span class="text-sm text-nl-muted">/ 100</span>
        </div>
        <div class="text-sm text-nl-muted" data-coverage>
          ${stats.chapterCount} capítulos · ${stats.sceneCount} escenas · ${progress.total} palabras de manuscrito.
          ${stats.chapterCount < 2 && stats.sceneCount < 2 ? '<strong>Muestra limitada.</strong>' : ''}
          La puntuación refleja los avisos narrativos y de cronología detectados. No mide la calidad literaria.
        </div>
        <ul class="text-sm space-y-1 text-emerald-400/90">
          ${health.strengths.length ? health.strengths.map((s) => `<li class="flex items-start gap-2"><i class="fa-solid fa-check text-emerald-400/90 mt-0.5 shrink-0" aria-hidden="true"></i><span>${escapeHtml(s)}</span></li>`).join('') : '<li class="text-nl-muted">Aún no hay fortalezas destacadas.</li>'}
        </ul>
      </section>
      <section class="p-4 rounded-xl border border-nl-border bg-nl-surface space-y-3">
        <h3 class="text-sm font-medium text-slate-200">Resumen</h3>
        <details><summary>Progreso del manuscrito · ${progress.total.toLocaleString()} palabras · Ver desglose</summary>
          <p>Progreso suma prólogo, capítulos, escenas y epílogo. Análisis incluye también los materiales de apoyo indicados abajo.</p>
          <ul>${Object.entries(totals)
            .map(([label, n]) => '<li>' + label + ' · ' + n.toLocaleString() + '</li>')
            .join('')}</ul>
        </details>
        <dl class="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
          <div><dt class="text-nl-muted">Palabras del libro y material de apoyo</dt><dd class="text-white tabular-nums">${stats.totalWords.toLocaleString()}</dd></div>
          <div><dt class="text-nl-muted">Capítulos</dt><dd class="text-white tabular-nums">${stats.chapterCount}</dd></div>
          <div><dt class="text-nl-muted">Escenas</dt><dd class="text-white tabular-nums">${stats.sceneCount}</dd></div>
          <div><dt class="text-nl-muted">Personajes</dt><dd class="text-white tabular-nums">${stats.characterCount}</dd></div>
          <div><dt class="text-nl-muted">Con vínculos</dt><dd class="text-white tabular-nums">${stats.activeCharacters}</dd></div>
          <div><dt class="text-nl-muted">Lectura (~${200} pal/min)</dt><dd class="text-white tabular-nums">~${stats.readingMinutes} min</dd></div>
        </dl>
      </section>
      <section class="p-4 rounded-xl border border-nl-border bg-nl-surface space-y-3">
        <h3 class="text-sm font-medium text-slate-200">Detalle (${narrativeOnly.length} ítems)</h3>
        <ul class="space-y-2">
          ${narrativeOnly.length ? narrativeOnly.map(issueRow).join('') : '<li class="text-sm text-nl-muted">No se detectaron problemas en capítulos, escenas o vínculos obligatorios.</li>'}
        </ul>
      </section>
      <section class="p-4 rounded-xl border border-nl-border bg-nl-surface space-y-2">
        <h3 class="text-sm font-medium text-slate-200">Línea de tiempo</h3>
        <ul class="space-y-2 text-sm">
          ${
            timelineIssues.length
              ? timelineIssues
                  .map((t) => {
                    const icon =
                      t.severity === 'warning'
                        ? '<i class="fa-solid fa-triangle-exclamation text-amber-300/90 mr-1.5" aria-hidden="true"></i>'
                        : '<i class="fa-solid fa-circle-info text-slate-500 mr-1.5" aria-hidden="true"></i>';
                    return `<li class="flex items-start gap-0 ${t.severity === 'warning' ? 'text-amber-200/90' : 'text-slate-400'}"><span class="shrink-0 mt-0.5">${icon}</span><span>${escapeHtml(t.message)}</span></li>`;
                  })
                  .join('')
              : '<li class="text-nl-muted">Sin conflictos detectados en orden o fechas.</li>'
          }
        </ul>
      </section>
    </div>
  `;
}
