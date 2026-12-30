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
  const hits = [];
  main.innerHTML = `<div class="nl-view nl-organize nl-continuity nl-style">
<h2>Revisión de estilo</h2>
<p>Busca patrones que podrían distraer al leer. Cada aviso es una sugerencia. Elige qué conservar y qué cambiar.</p>
<div class="nl-actions nl-tabs"><button data-tab="summary">Resumen</button><button data-tab="review">Revisar</button><button data-tab="settings">Configuración</button></div>
<p role="status"></p><section></section></div>`;
  const root = main.querySelector('.nl-style');
  const status = root.querySelector('[role=status]');
  const body = root.querySelector('section');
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
        : pending.filter((h) => !state.filter || h.rule === state.filter);
    state.position = Math.max(0, Math.min(list.length - 1, state.position));
    const hit = list[state.position];
    body.innerHTML = `<div class="nl-actions"><select aria-label="Filtrar observaciones"><option value="">Todos los pendientes</option>${categories.map(([key, label]) => `<option value="${key}">${label}</option>`).join('')}<option value="done">Decisiones</option></select></div>`;
    const filter = body.querySelector('select');
    filter.value = state.filter;
    filter.onchange = () => review(filter.value);
    if (!hit) {
      body.insertAdjacentHTML('beforeend', '<p>No hay observaciones en esta selección.</p>');
      return;
    }
    const { item, left, right, sample, rule } = hit;
    const action = decisions.get(hit.key);
    const chapter = book.chapters.find((c) => c.id === item.chapterId);
    const card = document.createElement('article');
    body.append(card);
    card.innerHTML = `<small>${state.position + 1} de ${list.length} · ${esc(chapter ? chapter.title + ' › ' : '')}${esc(item.title)}</small>
<h3>${rules[rule]}</h3><p>${esc(hit.detail)}</p>
<blockquote>${esc(left)}<mark>${esc(sample)}${hit.size > sample.length ? '…' : ''}</mark>${esc(right)}</blockquote>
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
    const click = (key, fn) =>
      card.querySelector('[data-' + key + ']')?.addEventListener('click', fn);
    click('edit', () => edit(app, book, hit, state));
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
  let n = 0;
  function scan() {
    if (!root.isConnected) return;
    const until = performance.now() + 14;
    while (n < items.length) {
      const item = items[n++];
      const template = document.createElement('template');
      template.innerHTML = item.source.read();
      for (const hit of analyze(paragraphs(template.content), p, skip)) {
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
