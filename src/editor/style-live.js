import { reviewSettings, rules } from '../domain/style-review.js';
import { analyze, exceptions, paragraphs } from '../narrative/style-review.js';
import { dictionary } from './dictionary.js';
import { revealEditorCaret } from './editor-paginate.js';
import { escapeHtml } from '../core/utils.js';
import { guidance } from '../ui/style-guidance.js';

const levels = { 'Posible error': 'nl-error', Recomendación: 'nl-advice', Informativa: 'nl-info' };

// Indexar una sola vez los nodos visibles, también al repartir el texto en hojas.
function rangesFor(host) {
  const walker = document.createTreeWalker(host, NodeFilter.SHOW_TEXT);
  const nodes = [];
  let end = 0;
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (!node.length) continue;
    nodes.push({ node, start: end, end: end + node.length });
    end += node.length;
  }
  function locate(pos) {
    let lo = 0,
      hi = nodes.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (nodes[mid].end <= pos) lo = mid + 1;
      else hi = mid;
    }
    return nodes[lo];
  }
  return ({ start, size }) => {
    const first = locate(start),
      last = locate(start + size - 1);
    if (!first || !last) return;
    const r = document.createRange();
    r.setStart(first.node, start - first.start);
    r.setEnd(last.node, start + size - last.start);
    return r;
  };
}

export function bindLive(app, book, controls, kind, id, panel) {
  const editor = app.editor,
    host = editor.host;
  const settings = reviewSettings(book.styleReview),
    p = settings.profiles[settings.active];
  const decisions = new Set(settings.decisions.map((d) => d.key));
  const key = 'nl_live_style_' + book.id;
  const supported = !!globalThis.CSS?.highlights && !!globalThis.Highlight;
  let enabled = supported && localStorage.getItem(key) === 'on';
  let timer,
    hits = [];
  const button = document.createElement('button');
  button.dataset.styleLive = '';
  button.onmousedown = (e) => e.preventDefault();
  controls.prepend(button);
  const observer = new MutationObserver(() => {
    clearTimeout(timer);
    timer = setTimeout(update, 350);
  });
  function clear() {
    clearTimeout(timer);
    observer.disconnect();
    if (supported) for (const name of Object.values(levels)) CSS.highlights.delete(name);
  }
  function update() {
    clear();
    if (!host.isConnected) return;
    button.textContent = 'Estilo';
    button.setAttribute('aria-pressed', String(enabled));
    if (!enabled) return;
    const template = document.createElement('template');
    template.innerHTML = editor.getHtml();
    const ranges = rangesFor(host);
    const groups = new Map(Object.values(levels).map((name) => [name, new Highlight()]));
    hits = analyze(paragraphs(template.content), p, exceptions(book, p, dictionary())).filter(
      (h) => !decisions.has(JSON.stringify([kind, id || kind, h.key]))
    );
    for (const h of hits) {
      const highlight = groups.get(levels[guidance[h.rule][0]]);
      for (const m of h.matches || [h]) {
        const r = ranges(m);
        if (r) highlight.add(r);
      }
    }
    for (const [name, group] of groups) CSS.highlights.set(name, group);
    button.textContent = 'Estilo · ' + hits.length;
    observer.observe(host, { subtree: true, childList: true, characterData: true });
  }
  button.onclick = () => {
    update();
    const dialog = panel(
      'Estilo del fragmento',
      `
<p>Revisa el texto abierto mientras escribes. Los subrayados solo se ven aquí. Para comparar escenas abre Revisión de estilo.</p>
<label><input name="nl-live-toggle" data-live-toggle type="checkbox" ${enabled ? 'checked' : ''} ${supported ? '' : 'disabled'}> Subrayar en tiempo real</label>
${supported ? '' : '<p>Este navegador no admite los subrayados.</p>'}
<div data-live-panel></div><button data-full-review>Revisión de estilo</button>`,
      host
    );
    const box = dialog.querySelector('[data-live-panel]');
    function draw() {
      box.hidden = !enabled;
      if (!enabled) return;
      box.innerHTML = `<p>Rojo · posible error. Ámbar · recomendación. Azul · informativa.</p>
<fieldset><legend>Comprobaciones del perfil ${escapeHtml(p.name)}</legend>${Object.entries(rules)
        .map(
          ([rule, title]) =>
            `<label class="block"><input name="nl-rule" type="checkbox" data-rule="${rule}" ${p.disabled.includes(rule) ? '' : 'checked'}> ${title}</label>`
        )
        .join('')}</fieldset>
<h3>${hits.length} avisos · selecciona uno para editarlo</h3><div class="nl-live-list"></div>`;
      box.querySelectorAll('[data-rule]').forEach(
        (input) =>
          (input.onchange = () => {
            p.disabled = [...box.querySelectorAll('[data-rule]:not(:checked)')].map(
              (el) => el.dataset.rule
            );
            book.styleReview = settings;
            app.persist();
            update();
            draw();
            box.querySelector('[data-rule="' + input.dataset.rule + '"]').focus();
          })
      );
      const list = box.querySelector('.nl-live-list');
      let n = 0;
      const more = document.createElement('button');
      more.textContent = 'Mostrar más';
      function append() {
        const end = Math.min(n + 30, hits.length);
        while (n < end) {
          const hit = hits[n++];
          const link = document.createElement('button');
          link.textContent = rules[hit.rule] + ' · ' + hit.sample + ' · ' + hit.detail;
          link.onclick = () => {
            dialog.dispatchEvent(new Event('return-to-editor'));
            const range = rangesFor(host)(hit);
            if (!range) return;
            const sel = window.getSelection();
            sel.collapse(range.startContainer, range.startOffset);
            revealEditorCaret(host);
            sel.extend(range.endContainer, range.endOffset);
          };
          list.append(link);
        }
        if (n < hits.length) list.append(more);
        else more.remove();
      }
      more.onclick = append;
      append();
    }
    draw();
    dialog.querySelector('[data-live-toggle]').onchange = (e) => {
      enabled = e.target.checked;
      localStorage.setItem(key, enabled ? 'on' : 'off');
      update();
      draw();
    };
    dialog.querySelector('[data-full-review]').onclick = () => {
      dialog.dispatchEvent(new Event('return-to-editor'));
      app.setView('styleReview');
    };
  };
  update();
  return () => {
    clear();
    button.remove();
  };
}
