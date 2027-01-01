import { manuscriptStats } from '../narrative/style-stats.js';
import { statistics, commentsPanel } from './style-insights.js';
import { exportStyle } from '../narrative/style-report.js';
import { showToast } from './toast.js';
import { guidance } from './style-guidance.js';
import { reviewSettings, rules } from '../domain/style-review.js';
import { createSnapshot } from '../domain/models.js';
import { dictionary } from '../editor/dictionary.js';
import { jump } from '../editor/positions.js';
import { analyze, exceptions, paragraphs } from '../narrative/style-review.js';
import { fragments, point } from './reading-content.js';
import { esc } from './planning.js';
import { configure } from './style-settings.js';

const resume = new WeakMap();

function rangeAt(root, hit) {
  const range = point(root, hit.start);
  const end = point(root, hit.start + hit.size - 1);
  if (range === root || end === root) return;
  range.setEnd(end.endContainer, end.endOffset);
  return range;
}

function edit(app, book, hit, state) {
  resume.set(book, state);
  const { item } = hit;
  app.openHighlightSource({
    bookId: book.id,
    sourceKind: item.kind,
    sourceId: item.id,
    chapterId: item.chapterId,
  });
  const host = app.editor?.host;
  if (!host) return;
  const back = document.createElement('button');
  back.textContent = '← Volver a revisión de estilo';
  back.className = 'text-sm text-indigo-400 mb-2';
  app.els.main.prepend(back);
  back.onclick = () => app.setView('styleReview');
  requestAnimationFrame(() => {
    if (!host.isConnected) return;
    if (hit.comment) return app.scrollToEditorComment(hit.comment.id);
    jump(host, hit.start);
    const range = rangeAt(host, hit);
    if (range) {
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
    }
  });
}

export function showStyleReview(app, book, main) {
  const state = resume.get(book) || { tab: 'summary', filter: '', position: 0 };
  resume.delete(book);
  const settings = reviewSettings(book.styleReview);
  const p = settings.profiles[settings.active];
  const decisions = new Map(settings.decisions.map((d) => [d.key, d.action]));
  const items = fragments(book);
  const stats = manuscriptStats(items, book.editorComments);
  const hits = [];
  main.innerHTML = `<div class="nl-view nl-organize nl-continuity nl-style">
<h2>Revisión de estilo</h2>
<p>Busca patrones que podrían distraer al leer. Cada aviso es una sugerencia. Si cambian las palabras de un aviso o su contexto inmediato, su decisión se vuelve a revisar. Elige qué conservar y qué cambiar.</p>
<div class="nl-actions nl-tabs"><button data-tab="summary">Resumen</button><button data-tab="review">Revisar</button><button data-tab="stats">Estadísticas</button><button data-tab="comments">Comentarios</button><button data-tab="settings">Configuración</button></div>
<details hidden data-export-style><summary>Exportar informe</summary><p>Incluye estadísticas, avisos, decisiones y comentarios pendientes del manuscrito. Revisa el contenido antes de compartirlo.</p><div class="nl-actions"><button data-format="pdf">Imprimir / PDF</button><button data-format="docx">Word (DOCX)</button><button data-format="csv">CSV</button></div></details>
<p role="status"></p><section></section></div>`;
  const root = main.querySelector('.nl-style');
  root.addEventListener('reader-closed', () => {
    const fresh = manuscriptStats(items, book.editorComments);
    stats.groups.forEach((group, i) => {
      group.comments = fresh.groups[i].comments;
    });
    if (state.tab === 'comments') render();
  });
  const status = root.querySelector('[role=status]');
  const body = root.querySelector('section');
  root.querySelectorAll('[data-format]').forEach(
    (btn) =>
      (btn.onclick = async () => {
        btn.disabled = true;
        try {
          await exportStyle(book, p, stats, hits, decisions, btn.dataset.format);
        } catch {
          showToast('No se pudo exportar el informe de estilo.', 'warning');
        } finally {
          btn.disabled = false;
        }
      })
  );
  function save(next) {
    book.styleReview = next;
    app.persist();
    showStyleReview(app, book, main);
  }
  function mark(hit, action) {
    if (action) decisions.set(hit.key, action);
    else decisions.delete(hit.key);
    settings.decisions = Array.from(decisions, ([key, action]) => ({ key, action }));
    book.styleReview = settings;
    app.persist();
    render();
  }
  function review(filter = '') {
    if (state.tab === 'summary') state.priority = '';
    state.filter = filter;
    state.position = 0;
    state.tab = 'review';
    render();
  }
  function render() {
    root.querySelectorAll('[data-tab]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.tab === state.tab));
      btn.onclick = () => {
        state.tab = btn.dataset.tab;
        render();
      };
    });
    const pending = hits.filter((h) => !decisions.has(h.key));
    const done = hits.filter((h) => decisions.has(h.key));
    status.textContent =
      'Perfil · ' +
      p.name +
      ' · ' +
      pending.length +
      ' pendientes · ' +
      done.length +
      ' decisiones';
    root.querySelector('[data-export-style]').hidden = false;
    if (state.tab === 'stats')
      return statistics(body, stats, (item) =>
        app.openHighlightSource({
          bookId: book.id,
          sourceKind: item.kind,
          sourceId: item.id,
          chapterId: item.chapterId,
        })
      );
    if (state.tab === 'comments')
      return commentsPanel(
        body,
        stats,
        (hit) => edit(app, book, hit, state),
        () => app.persist()
      );
    if (state.tab === 'settings') return configure(body, settings, save);
    const categories = Object.entries(rules).filter(([key]) => !p.disabled.includes(key));
    const counts = new Map();
    for (const h of pending) counts.set(h.rule, (counts.get(h.rule) || 0) + 1);
    if (state.tab === 'summary') {
      body.innerHTML = `<p>Se revisan prólogo, capítulos, escenas y epílogo incluidos en la obra. En Configuración puedes ajustar los límites y las palabras que quieres evitar.</p>
<div class="nl-style-grid">${categories.map(([key, label]) => `<button data-category="${key}">${label}<strong>${counts.get(key) || 0}</strong></button>`).join('')}</div>
<div class="nl-actions"><button data-all>Revisar pendientes</button><button data-decisions>Ver decisiones</button></div>`;
      body
        .querySelectorAll('[data-category]')
        .forEach((btn) => (btn.onclick = () => review(btn.dataset.category)));
      body.querySelector('[data-all]').onclick = () => review();
      body.querySelector('[data-decisions]').onclick = () => review('done');
      return;
    }
    const list =
      state.filter === 'done'
        ? done
        : pending.filter(
            (h) =>
              (!state.filter || h.rule === state.filter) &&
              (!state.priority || guidance[h.rule][0] === state.priority)
          );
    state.position = Math.max(0, Math.min(list.length - 1, state.position));
    const hit = list[state.position];
    body.innerHTML = `<div class="nl-actions"><select name="nl-review-filter" aria-label="Filtrar observaciones"><option value="">Todos los pendientes</option>${categories.map(([key, label]) => `<option value="${key}">${label}</option>`).join('')}<option value="done">Decisiones</option></select></div>`;
    const filter = body.querySelector('select');
    filter.value = state.filter;
    filter.onchange = () => review(filter.value);
    if (state.filter !== 'done') {
      const priorityFilter = document.createElement('select');
      priorityFilter.name = 'review-priority';
      priorityFilter.setAttribute('aria-label', 'Prioridad');
      priorityFilter.add(new Option('Todas las prioridades', ''));
      for (const level of ['Posible error', 'Recomendación', 'Informativa'])
        priorityFilter.add(new Option(level, level));
      priorityFilter.value = state.priority || '';
      priorityFilter.onchange = () => {
        state.priority = priorityFilter.value;
        review(state.filter);
      };
      filter.after(priorityFilter);
    }
    if (!hit) {
      body.insertAdjacentHTML('beforeend', '<p>No hay observaciones en esta selección.</p>');
      return;
    }
    const { matches, rule } = hit;
    const [priority, reason, example, exception] = guidance[rule];
    const selected = state.selected?.key === hit.key ? matches?.[state.selected.index] : null;
    const { item, left, right, sample, size } = selected || hit;
    const active = selected || hit;
    const candidates = state.filter === 'done' ? done : pending;
    const related = [];
    candidates.forEach((other, i) => {
      if (other === hit) return;
      const overlaps = (m) => m.item === item &&
        m.start < active.start + size && active.start < m.start + m.size;
      const index = other.matches?.findIndex(overlaps) ?? -1;
      if (index >= 0 || overlaps(other)) related.push({ other, i, index });
    });
    const description = matches
      ? hit.detail.split(' · ')[0] +
        ' · ' +
        matches.length +
        ' apariciones en ' +
        (matches.at(-1).index - matches[0].index + matches.at(-1).sample.split(/\s+/).length) +
        ' palabras.'
      : hit.detail;
    const action = decisions.get(hit.key);
    const chapter = book.chapters.find((c) => c.id === item.chapterId);
    const card = document.createElement('article');
    body.append(card);
    card.innerHTML = `<small>${state.position + 1} de ${list.length} · ${esc(chapter ? chapter.title + ' › ' : '')}${esc(item.title)}</small>
<strong class="nl-priority">${priority}</strong>
<h3>${rules[rule]}</h3>
${
  related.length
    ? '<details><summary>Otros avisos en el mismo pasaje (' +
      related.length +
      ')</summary>' +
      related
        .map(
          ({ other, i }) =>
            '<button data-related="' +
            i +
            '">' +
            esc(rules[other.rule]) +
            ' · ' +
            esc(other.sample) +
            '</button>'
        )
        .join('') +
      '</details>'
    : ''
}<p>${esc(description)}</p>
${matches ? `<div class="nl-actions"><label>Aparición <select name="nl-occurrence" data-occurrence>${matches.map((m, i) => `<option value="${i}" ${m === selected || (!selected && m.start === hit.start && m.item === hit.item) ? 'selected' : ''}>${i + 1} · ${esc(m.sample)} · ${esc(m.item.title)}</option>`).join('')}</select></label></div>` : ''}
<blockquote>${esc(left)}<mark>${esc(sample)}${size > sample.length ? '…' : ''}</mark>${esc(right)}</blockquote>
${matches?.length > 1 ? `<details><summary>Ver todas las apariciones</summary><ol>${matches.map((m, i) => `<li><button data-match="${i}">${i + 1}. ${esc(m.left)}<mark>${esc(m.sample)}</mark>${esc(m.right)}</button></li>`).join('')}</ol></details>` : ''}
<p>${reason} ${example} ${exception}</p>
<button data-criteria>Ajustar criterio</button>
<div class="nl-actions"><button data-edit>Ir al texto</button>
${
  action
    ? `<p>${action === 'intent' ? 'Intencional' : 'Ignorado'}</p><button data-restore>Restaurar aviso</button>`
    : `
<button data-ignore>Ignorar</button><button data-intent>Es intencional</button>
${rule === 'repeat' && !/\s/.test(sample) ? '<button data-word>Ignorar palabra</button>' : ''}
${hit.fix !== undefined ? '<button data-preview>Vista previa</button>' : ''}`
}</div>
<div data-change></div>
<div class="nl-actions"><button data-prev ${state.position ? '' : 'disabled'}>Anterior</button><button data-next ${state.position + 1 < list.length ? '' : 'disabled'}>Siguiente</button></div>`;
    card.querySelectorAll('[data-related]').forEach((btn) => {
      btn.onclick = () => {
        const target = related.find(({ i }) => i === Number(btn.dataset.related));
        if (state.filter !== 'done') {
          state.filter = '';
          state.priority = '';
        }
        state.position = target.i;
        state.selected = target.index < 0 ? null : { key: target.other.key, index: target.index };
        render();
      };
    });
    const click = (key, fn) =>
      card.querySelector('[data-' + key + ']')?.addEventListener('click', fn);
    card.querySelector('[data-occurrence]')?.addEventListener('change', (e) => {
      state.selected = { key: hit.key, index: Number(e.target.value) };
      render();
      body.querySelector('[data-occurrence]').focus();
    });
    card.querySelectorAll('[data-match]').forEach(
      (button) =>
        (button.onclick = () => {
          const select = card.querySelector('[data-occurrence]');
          select.value = button.dataset.match;
          select.dispatchEvent(new Event('change'));
        })
    );
    click('criteria', () => {
      state.tab = 'settings';
      render();
      const target =
        body.querySelector(
          '[name="' + ({ repeat: 'window', custom: 'custom' }[rule] || rule) + '"]'
        ) || body.querySelector('[value="' + rule + '"]');
      target?.focus();
    });
    click('edit', () => edit(app, book, selected || hit, state));
    click('prev', () => {
      state.position--;
      render();
    });
    click('next', () => {
      state.position++;
      render();
    });
    click('ignore', () => mark(hit, 'ignore'));
    click('intent', () => mark(hit, 'intent'));
    click('restore', () => mark(hit, null));
    click('word', () => {
      p.ignored = (p.ignored + '\n' + sample).trim();
      save(settings);
    });
    click('preview', () => {
      card.querySelector('[data-change]').innerHTML =
        `<p>Después del cambio</p><blockquote>${esc(left + hit.fix + right)}</blockquote><p>Se guardará una versión previa del libro.</p><button data-apply>Aplicar corrección</button> <button data-cancel>Cancelar</button>`;
      click('cancel', render);
      click('apply', () => {
        const template = document.createElement('template');
        template.innerHTML = item.source.read();
        const range = rangeAt(template.content, hit);
        if (!range || range.toString() !== sample || range.startContainer !== range.endContainer) {
          card.querySelector('[data-change]').textContent =
            'El texto cambió o contiene varios estilos. Revisa el pasaje en el editor.';
          return;
        }
        book.snapshots.unshift(
          createSnapshot('Antes de corregir estilo', { ...book, snapshots: [] })
        );
        range.startContainer.replaceData(range.startOffset, hit.size, hit.fix);
        item.source.write(template.innerHTML);
        resume.set(book, state);
        app.persist();
        app.refresh();
      });
    });
  }
  const skip = exceptions(book, p, dictionary());
  const session = {};
  let n = 0;
  function scan() {
    if (!root.isConnected) return;
    const until = performance.now() + 14;
    while (n < items.length) {
      const item = items[n++];
      const template = document.createElement('template');
      template.innerHTML = item.source.read();
      const rows = paragraphs(template.content);
      const found = analyze(rows, p, skip, session, item);
      stats.collect(item, rows, found);
      for (const hit of found) {
        hit.key = JSON.stringify([item.kind, item.id, hit.key]);
        hits.push({ ...hit, item });
      }
      if (performance.now() > until && n < items.length) {
        status.textContent = 'Revisando fragmento ' + n + ' de ' + items.length;
        requestAnimationFrame(scan);
        return;
      }
    }
    render();
  }
  scan();
}
