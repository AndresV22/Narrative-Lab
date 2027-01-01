/**
 * Dashboard de biblioteca — Narrative Lab
 */

import { escapeHtml } from '../../core/utils.js';
import { getDashboardBookFilter, lastWritingPosition } from '../../infrastructure/prefs.js';
import { aggregateWorkspaceStats } from '../../narrative/workspace-stats.js';

/** @param {number} cx @param {number} cy @param {number} r @param {number} angleRad */
function polar(cx, cy, r, angleRad) {
  return { x: cx + r * Math.cos(angleRad), y: cy + r * Math.sin(angleRad) };
}

/**
 * Anillo SVG: rebanadas por fracción de palabras (máx. 6 segmentos).
 * @param {{ label: string, words: number, fraction: number }[]} segments
 */
function donutSvg(segments) {
  const cx = 72;
  const cy = 72;
  const rOuter = 56;
  const rInner = 34;
  const colors = ['accent','success','danger','muted','warning','control'].map(role=>`rgb(var(--nl-${role}))`);
  let angle = -Math.PI / 2;
  const paths = segments.map((seg, i) => {
    const sweep = seg.fraction * Math.PI * 2;
    if (sweep <= 0) return '';
    const a0 = angle;
    const a1 = angle + sweep;
    angle = a1;
    const p1 = polar(cx, cy, rOuter, a0);
    const p2 = polar(cx, cy, rOuter, a1);
    const p3 = polar(cx, cy, rInner, a1);
    const p4 = polar(cx, cy, rInner, a0);
    const large = sweep > Math.PI ? 1 : 0;
    return `<path d="M ${p1.x} ${p1.y} A ${rOuter} ${rOuter} 0 ${large} 1 ${p2.x} ${p2.y} L ${p3.x} ${p3.y} A ${rInner} ${rInner} 0 ${large} 0 ${p4.x} ${p4.y} Z" fill="${colors[i % colors.length]}" opacity="0.92"/>`;
  });
  return `<svg viewBox="0 0 144 144" class="w-40 h-40 shrink-0" aria-hidden="true">${paths.join('')}</svg>`;
}

/**
 * @param {import('../../app.js').App} app
 */
export function renderLibraryDashboard(app) {
  const ws = app.workspace;
  if (!ws) return '<div class="p-8 text-nl-muted">Sin datos.</div>';
  const last = lastWritingPosition(ws);
  const dash = getDashboardBookFilter();
  /** @type {Set<string>|null} */
  const bookFilter =
    dash.mode === 'subset' ? new Set(dash.bookIds) : null;
  const agg = aggregateWorkspaceStats(ws, { bookIds: bookFilter });
  const summaryHint =
    dash.mode === 'all'
      ? 'Estadísticas combinadas de todos los libros.'
      : 'Solo se incluyen los libros marcados abajo.';
  const bookList = ws.books || [];
  const subsetChecked = (id) => dash.mode === 'subset' && dash.bookIds.includes(id);
  const filterBlock =
    bookList.length === 0
      ? ''
      : `
    <div class="rounded-xl border border-nl-border bg-nl-surface/80 p-4 mb-6">
      <p class="text-xs font-medium text-slate-300 mb-3">Libros incluidos en el resumen</p>
      <div class="flex flex-wrap gap-4 items-start">
        <label class="flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
          <input type="radio" name="nl-dash-books" value="all" class="accent-indigo-500" data-dash-mode="all" ${dash.mode === 'all' ? 'checked' : ''} />
          Todos los libros
        </label>
        <label class="flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
          <input type="radio" name="nl-dash-books" value="subset" class="accent-indigo-500" data-dash-mode="subset" ${dash.mode === 'subset' ? 'checked' : ''} />
          Solo algunos…
        </label>
      </div>
      <div data-dash-subset-wrap class="mt-4 space-y-2 ${dash.mode === 'subset' ? '' : 'hidden'}">
        <p class="text-[11px] text-nl-muted">Marca los libros que quieras sumar en las cifras y gráficos.</p>
        <ul class="flex flex-col gap-2 max-h-48 overflow-y-auto nl-scroll pr-1">
          ${bookList
            .map(
              (b) => `
            <li class="flex items-center gap-2">
              <input name="nl-dash-book" type="checkbox" data-dash-book="${escapeHtml(b.id)}" class="accent-indigo-500 shrink-0" ${subsetChecked(b.id) ? 'checked' : ''} />
              <span class="text-sm text-slate-300 truncate">${escapeHtml(b.name)}</span>
            </li>`
            )
            .join('')}
        </ul>
        ${dash.mode === 'subset' && dash.bookIds.length === 0 ? '<p class="text-xs text-amber-400/90">Ningún libro seleccionado: el resumen muestra ceros.</p>' : ''}
      </div>
    </div>`;
  const maxWords = agg.perBook.length ? Math.max(...agg.perBook.map((p) => p.words), 1) : 1;
  const bars =
    agg.perBook.length > 0
      ? agg.perBook
          .map((r) => {
            const pct = maxWords > 0 ? Math.round((r.words / maxWords) * 100) : 0;
            const label = escapeHtml(r.bookName);
            return `
            <div class="space-y-1">
              <div class="flex justify-between text-[11px] text-nl-muted gap-2">
                <span class="truncate">${label}</span>
                <span class="shrink-0 tabular-nums text-slate-400">${r.words.toLocaleString('es-ES')}</span>
              </div>
              <div class="h-2 rounded-full bg-nl-raised overflow-hidden">
                <div class="h-full bg-indigo-500/90 rounded-full transition-all" style="width:${pct}%"></div>
              </div>
            </div>`;
          })
          .join('')
      : '<p class="text-sm text-nl-muted">Añade libros para ver el reparto de palabras.</p>';

  const totalW = agg.totalWords;
  /** @type {{ label: string, words: number, fraction: number }[]} */
  let donutSegments = [];
  if (totalW > 0 && agg.perBook.length > 0) {
    const maxSeg = 5;
    const top = agg.perBook.slice(0, maxSeg);
    const used = top.reduce((s, x) => s + x.words, 0);
    const rest = totalW - used;
    for (const r of top) {
      donutSegments.push({ label: r.bookName, words: r.words, fraction: r.words / totalW });
    }
    if (rest > 0) {
      donutSegments.push({ label: 'Otros', words: rest, fraction: rest / totalW });
    }
  }

  const donutBlock =
    totalW > 0 && donutSegments.length > 0
      ? `
        <div class="flex flex-col sm:flex-row gap-6 items-center">
          ${donutSvg(donutSegments)}
          <ul class="text-xs space-y-2 text-slate-400 flex-1 min-w-0">
            ${donutSegments
              .map(
                (s) => `
              <li class="flex justify-between gap-2">
                <span class="truncate">${escapeHtml(s.label)}</span>
                <span class="shrink-0 tabular-nums">${s.words.toLocaleString('es-ES')} (${Math.round(s.fraction * 100)}%)</span>
              </li>`
              )
              .join('')}
          </ul>
        </div>`
      : '<p class="text-sm text-nl-muted">Sin datos para el gráfico circular.</p>';

  const statusBars = agg.statusKeys
    .map((st) => {
      const n = agg.byStatus[st] || 0;
      const pct = agg.bookCount > 0 ? Math.round((n / agg.bookCount) * 100) : 0;
      return `
        <div class="space-y-1">
          <div class="flex justify-between text-[11px] text-nl-muted gap-2">
            <span>${escapeHtml(st)}</span>
            <span class="tabular-nums text-slate-400">${n}</span>
          </div>
          <div class="h-2 rounded-full bg-nl-raised overflow-hidden">
            <div class="h-full bg-slate-500/80 rounded-full" style="width:${pct}%"></div>
          </div>
        </div>`;
    })
    .join('');

  const catEntries = Object.entries(agg.byCategory).sort((a, b) => b[1] - a[1]);
  const maxCat = catEntries.length ? Math.max(...catEntries.map(([, c]) => c), 1) : 1;
  const categoryBars =
    catEntries.length > 0
      ? catEntries
          .slice(0, 10)
          .map(([label, n]) => {
            const pct = Math.round((n / maxCat) * 100);
            return `
            <div class="space-y-1">
              <div class="flex justify-between text-[11px] text-nl-muted gap-2">
                <span class="truncate">${escapeHtml(label)}</span>
                <span class="shrink-0 tabular-nums text-slate-400">${n}</span>
              </div>
              <div class="h-1.5 rounded-full bg-nl-raised overflow-hidden">
                <div class="h-full bg-indigo-400/70 rounded-full" style="width:${pct}%"></div>
              </div>
            </div>`;
          })
          .join('')
      : '<p class="text-xs text-nl-muted">Sin categorías asignadas.</p>';

  const cards = ws.books.map((book,i) => {
    const title=escapeHtml(book.name || 'Sin título');
    const cover=book.coverImageDataUrl
      ? `<img src="${escapeHtml(book.coverImageDataUrl)}" alt="" />`
      : `<span class="nl-cover-type"><small>${escapeHtml(book.author || 'Manuscrito')}</small><strong>${title}</strong><span aria-hidden="true">✦</span></span>`;
    return `<button type="button" data-lib-open="${escapeHtml(book.id)}" class="nl-book">
      <span class="nl-cover" data-tint="${i%4}">${cover}</span>
      <strong class="block truncate">${title}</strong>
      <span class="text-xs text-nl-muted">${escapeHtml(book.status || 'Borrador')} · ${book.chapters.length} ${book.chapters.length===1?'capítulo':'capítulos'}</span>
    </button>`;
  }).join('');

  return `
    <div class="nl-view-wide space-y-10 pb-16">
      <section class="nl-library">
        <div class="flex flex-wrap items-center justify-between gap-3 mb-6">
          <h1 class="font-serif text-4xl text-white">Mi biblioteca</h1>
          <button class="nl-chip ml-auto" data-background><i class="fa-regular fa-image"></i> Fondo</button><button data-create-book class="rounded-lg px-4 py-2 text-sm bg-indigo-600 text-white hover:bg-indigo-500">+ Nuevo libro</button>
        </div>
        ${last ? `<button data-resume class="block text-left rounded-lg border border-nl-border bg-nl-surface hover:bg-nl-raised w-full p-4 mb-6">
          <span class="text-xs uppercase tracking-widest text-amber-200">Continuar escribiendo →</span>
          <span class="block font-serif text-xl mt-1 truncate">${[last.book.name,last.chapter.title,last.scene?.title].filter(Boolean).map(escapeHtml).join(' · ')}</span>
        </button>` : ''}
        <div class="nl-shelf">${cards || '<p class="text-slate-300 col-span-full">Crea tu primer libro o importa un respaldo desde la barra lateral.</p>'}</div>
      </section>
      <div>
        <h2 class="text-2xl font-serif text-white mb-2">Actividad de la biblioteca</h2>
        <p class="text-sm text-nl-muted mb-4">${escapeHtml(summaryHint)}</p>
        ${filterBlock}
        <dl class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          <div class="rounded-xl border border-nl-border bg-nl-surface p-4">
            <dt class="text-[10px] uppercase tracking-wider text-nl-muted">Libros</dt>
            <dd class="text-2xl font-semibold text-white tabular-nums mt-1">${agg.bookCount}</dd>
          </div>
          <div class="rounded-xl border border-nl-border bg-nl-surface p-4">
            <dt class="text-[10px] uppercase tracking-wider text-nl-muted">Palabras</dt>
            <dd class="text-2xl font-semibold text-white tabular-nums mt-1">${agg.totalWords.toLocaleString('es-ES')}</dd>
          </div>
          <div class="rounded-xl border border-nl-border bg-nl-surface p-4">
            <dt class="text-[10px] uppercase tracking-wider text-nl-muted">Páginas est. (~300 pal.)</dt>
            <dd class="text-2xl font-semibold text-white tabular-nums mt-1">${agg.totalPagesEstimate > 0 ? agg.totalPagesEstimate.toLocaleString('es-ES') : '—'}</dd>
          </div>
          <div class="rounded-xl border border-nl-border bg-nl-surface p-4">
            <dt class="text-[10px] uppercase tracking-wider text-nl-muted">Media palabras/libro</dt>
            <dd class="text-2xl font-semibold text-white tabular-nums mt-1">${agg.bookCount > 0 ? agg.avgWordsPerBook.toLocaleString('es-ES') : '—'}</dd>
          </div>
          <div class="rounded-xl border border-nl-border bg-nl-surface p-4">
            <dt class="text-[10px] uppercase tracking-wider text-nl-muted">Capítulos</dt>
            <dd class="text-2xl font-semibold text-white tabular-nums mt-1">${agg.chapterCount}</dd>
          </div>
          <div class="rounded-xl border border-nl-border bg-nl-surface p-4">
            <dt class="text-[10px] uppercase tracking-wider text-nl-muted">Escenas</dt>
            <dd class="text-2xl font-semibold text-white tabular-nums mt-1">${agg.sceneCount}</dd>
          </div>
          <div class="rounded-xl border border-nl-border bg-nl-surface p-4">
            <dt class="text-[10px] uppercase tracking-wider text-nl-muted">Personajes</dt>
            <dd class="text-2xl font-semibold text-white tabular-nums mt-1">${agg.characterCount}</dd>
          </div>
          <div class="rounded-xl border border-nl-border bg-nl-surface p-4">
            <dt class="text-[10px] uppercase tracking-wider text-nl-muted">Eventos (línea)</dt>
            <dd class="text-2xl font-semibold text-white tabular-nums mt-1">${agg.eventCount}</dd>
          </div>
        </dl>
      </div>
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div class="rounded-xl border border-nl-border bg-nl-surface p-4">
          <h3 class="text-sm font-medium text-slate-200 mb-3">Reparto de palabras (donut)</h3>
          ${donutBlock}
        </div>
        <div class="rounded-xl border border-nl-border bg-nl-surface p-4">
          <h3 class="text-sm font-medium text-slate-200 mb-3">Libros por estado</h3>
          <div class="space-y-3 max-w-md">${statusBars}</div>
        </div>
      </div>
      <div class="rounded-xl border border-nl-border bg-nl-surface p-4">
        <h3 class="text-sm font-medium text-slate-200 mb-3">Libros por categoría (top 10)</h3>
        <div class="max-w-xl space-y-2">${categoryBars}</div>
      </div>
      <div>
        <h3 class="text-sm font-medium text-slate-200 mb-3">Palabras por libro</h3>
        <div class="max-w-xl space-y-3">${bars}</div>
      </div>
    </div>
  `;
}
