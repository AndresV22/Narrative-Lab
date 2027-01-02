import { readPreference, savePreference } from '../ui/appearance.js';
import { esc, btn, dialog, ic } from '../ui/series/shared.js';
import { seal } from '../ui/world/art.js';
import { draft, key, version } from '../domain/world/model.js';
import { directory, matches } from '../domain/world/directory.js';
import { adjustMentions, clean, mentionQuery, sameSource } from '../domain/world/mentions.js';
import '../styles/mentions.css';

function caret(host) {
  const sel = window.getSelection();
  if (!sel.rangeCount || !host.contains(sel.anchorNode)) return;
  const range = sel.getRangeAt(0);
  const before = document.createRange();
  before.selectNodeContents(host);
  before.setEnd(range.startContainer, range.startOffset);
  const block = range.startContainer.parentElement?.closest('p,li,h1,h2,h3,blockquote');
  const line = before.cloneRange();
  if (block && host.contains(block)) line.setStart(block, 0);
  return { range, pos: clean(before.toString()).length, line: clean(line.toString()) };
}
// Coordenadas de la prosa, independientemente de negritas y hojas del editor.
function locate(host, start, end) {
  const walker = document.createTreeWalker(host, NodeFilter.SHOW_TEXT);
  let offset = 0,
    found = false;
  const range = document.createRange();
  while (walker.nextNode()) {
    const node = walker.currentNode,
      len = clean(node.data).length;
    function raw(n) {
      let i = 0;
      while (n > 0 && i < node.length) if (node.data[i++] !== '\u200b') n--;
      return i;
    }
    if (!found && start < offset + len) {
      range.setStart(node, raw(start - offset));
      found = true;
    }
    if (found && end <= offset + len) {
      range.setEnd(node, raw(end - offset));
      return range;
    }
    offset += len;
  }
}
export function bindMentions(app, host, book, source) {
  const controller = new AbortController(),
    { signal } = controller;
  const on = (el, event, action, capture = false) =>
    el.addEventListener(event, action, { signal, capture });
  // No cargar las fichas al abrir cada escena. Se consultan al usar una mención.
  let w, rows;
  function options() {
    if (!rows) {
      w = draft(book);
      rows = directory(book, w).filter((x) => !x.detached);
    }
    return rows;
  }
  const lookup = (r) => options().find((x) => key(x.r) === key(r));
  const marks = () =>
    book.world?.mentions?.filter((m) => m.state === 'active' && sameSource(m, source)) || [];
  const menu = document.createElement('div');
  menu.id = 'rn-mention-options';
  menu.className = 'rn-mentions nl-world';
  menu.setAttribute('role', 'listbox');
  menu.setAttribute('aria-label', 'Fichas del libro');
  menu.hidden = true;
  document.body.append(menu);
  let choices = [],
    selected = -1,
    pending,
    at,
    dismissed,
    token,
    frame,
    typing = false;
  const controls = host.closest('.nl-editor-card')?.querySelector('[data-writing-controls]');
  const tool = document.createElement('button');
  tool.type = 'button';
  tool.innerHTML = ic('at') + ' Menciones';
  tool.title = 'Consultar las menciones de este texto';
  controls?.prepend(tool);
  const close = () => {
    menu.hidden = true;
    choices = [];
    selected = -1;
    host.removeAttribute('aria-activedescendant');
    host.removeAttribute('aria-controls');
  };
  function paint() {
    if (!globalThis.CSS?.highlights || !globalThis.Highlight) return;
    const ranges = marks()
      .map((m) => ({ m, r: locate(host, m.start, m.end) }))
      .filter(({ m, r }) => r && clean(r.toString()) === m.text);
    CSS.highlights.set('rn-mention', new Highlight(...ranges.map((x) => x.r)));
  }
  const observer = new MutationObserver(() => {
    if (!book.world?.mentions?.length && !globalThis.CSS?.highlights?.get('rn-mention')?.size)
      return;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(paint);
  });
  observer.observe(host, { childList: true, subtree: true, characterData: true });
  paint();
  const preference = 'nl_mention_suggestions';
  let enabled = readPreference(preference, true);
  function preview(e) {
    close();
    if (!e) return;
    const info = (version(w, e)?.fields || [])
      .map((f) => {
        const v = e.values[f.id];
        if (v == null) return '';
        const text =
          f.type === 'ref'
            ? lookup(v)?.title
            : f.type === 'choice'
              ? f.options.find((o) => o.id === v)?.label
              : f.type === 'boolean'
                ? v
                  ? 'Sí'
                  : 'No'
                : v;
        return `<div><dt>${esc(f.label)}</dt><dd>${esc(text)}</dd></div>`;
      })
      .join('');
    const d = dialog(
      'Consulta rápida',
      `<div class="nl-world"><div class="headcard">${seal(e.kind)}<div><div class="kicker">${esc(e.category)}</div><h2>${esc(e.title)}</h2></div></div><p>${esc(e.summary)}</p><dl>${info}</dl>${btn('Ver ficha completa', 'full', 'arrow-right', 'text')}</div>`
    );
    d.classList.add('rn-mention-preview');
    d.querySelector('[data-sg=full]').onclick = () => {
      d.close();
      app.state.worldTarget = e.r;
      app.setView('world');
    };
  }
  on(tool, 'click', () => {
    const active = marks()
      .map((m) => lookup(m.target))
      .filter(Boolean);
    const d = dialog(
      'Menciones en este texto',
      '<p>Escribe @Cla para buscar a Clara. Usa las flechas y Enter o pulsa una sugerencia. Esc conserva lo escrito. Una @ sola y los correos se escriben normalmente.</p>' +
        `<label class="row"><input type="checkbox" name="suggest" ${enabled ? 'checked' : ''}> Mostrar sugerencias al escribir @ en este navegador</label>` +
        active.map((e, i) => btn(e.title, i, 'at')).join('') +
        btn('Ir a Enciclopedia', 'world', 'book-open')
    );
    d.querySelector('[name=suggest]').onchange = (event) => {
      enabled = event.target.checked;
      savePreference(preference, enabled);
    };
    for (const b of d.querySelectorAll('[data-sg]'))
      b.onclick = () => {
        d.close();
        if (b.dataset.sg === 'world') app.setView('world');
        else preview(active[b.dataset.sg]);
      };
  });
  function accept(i) {
    const e = choices[i],
      c = caret(host);
    if (!e || !c?.range.collapsed || c.pos !== token.end || !c.line.endsWith(token.raw))
      return close();
    const range = locate(host, token.start, token.end);
    if (!range || clean(range.toString()) !== token.raw) return close();
    close();
    const text = e.title;
    pending = { start: token.start, end: token.start + text.length, text, target: e.r };
    at = token.start;
    range.deleteContents();
    const node = document.createTextNode(text);
    range.insertNode(node);
    window.getSelection().collapse(node, node.length);
    host.dispatchEvent(
      new InputEvent('input', { bubbles: true, inputType: 'insertReplacementText' })
    );
    pending = undefined;
  }
  function suggest(event) {
    close();
    if (!enabled) return;
    if (
      event.isComposing ||
      !['insertText', 'insertCompositionText', 'deleteContentBackward'].includes(event.inputType)
    ) {
      dismissed = null;
      return;
    }
    if (event.data?.includes('@')) typing = true;
    if (!typing && event.inputType === 'insertText') return;
    const c = caret(host),
      q = c?.range.collapsed && mentionQuery(c.line);
    if (!q) {
      typing = c?.line.endsWith('@');
      dismissed = null;
      return;
    }
    token = { start: c.pos - 1 - q.length, end: c.pos, raw: '@' + q };
    if (dismissed === token.start) return;
    choices = options()
      .filter((x) => matches(x, q))
      .slice(0, 8);
    if (!choices.length) return;
    const rect = c.range.getBoundingClientRect();
    menu.innerHTML = `<small>Fichas del libro · ↑ ↓ y Enter · Esc para omitir</small>${choices.map((e, i) => `<button type="button" tabindex="-1" class="entity" role="option" id="rn-option-${i}" aria-selected="false">${seal(e.kind)}<span class="grow"><strong>${esc(e.title)}</strong><small>${esc(e.category)}</small></span>${ic('arrow-turn-down')}</button>`).join('')}`;
    menu.hidden = false;
    host.setAttribute('aria-controls', menu.id);
    menu.style.left =
      Math.max(8, Math.min(rect.left, window.innerWidth - menu.offsetWidth - 10)) + 'px';
    const up =
      window.innerHeight - rect.bottom < Math.min(330, menu.offsetHeight) + 15 &&
      rect.top > window.innerHeight - rect.bottom;
    menu.style.maxHeight =
      Math.min(330, Math.max(100, (up ? rect.top : window.innerHeight - rect.bottom) - 14)) + 'px';
    menu.style.top = (up ? rect.top - menu.offsetHeight - 5 : rect.bottom + 5) + 'px';
    menu.querySelectorAll('button').forEach((b, i) => {
      b.onclick = () => accept(i);
    });
  }
  on(menu, 'pointerdown', (ev) => ev.preventDefault());
  on(host, 'beforeinput', (ev) => {
    at = ev.inputType === 'insertText' && marks().length ? caret(host)?.pos : undefined;
  });
  on(host, 'input', suggest);
  on(host, 'blur', () => {
    dismissed = null;
    close();
  });
  on(window, 'resize', close);
  on(
    document,
    'scroll',
    (ev) => {
      if (ev.target !== menu && !menu.hidden) close();
    },
    true
  );
  on(host, 'click', (ev) => {
    close();
    const c = caret(host);
    if (!c?.range.collapsed) return;
    const m = marks().find(
      (x) =>
        c.pos >= x.start &&
        c.pos <= x.end &&
        [...(locate(host, x.start, x.end)?.getClientRects() || [])].some(
          (r) =>
            ev.clientX >= r.left &&
            ev.clientX < r.right &&
            ev.clientY >= r.top &&
            ev.clientY <= r.bottom
        )
    );
    if (m) preview(lookup(m.target));
  });
  on(
    window,
    'keydown',
    (ev) => {
      if (menu.hidden || ev.target !== host || ev.isComposing) return;
      const name = ev.key;
      if (
        name === 'Escape' ||
        name === 'ArrowUp' ||
        name === 'ArrowDown' ||
        (name === 'Enter' && selected >= 0)
      ) {
        ev.preventDefault();
        ev.stopImmediatePropagation();
        if (name === 'Escape') {
          dismissed = token.start;
          return close();
        }
        if (name === 'Enter') return accept(selected);
        selected =
          name === 'ArrowDown'
            ? (selected + 1) % choices.length
            : selected <= 0
              ? choices.length - 1
              : selected - 1;
        const items = menu.querySelectorAll('button');
        items.forEach((el, i) => el.setAttribute('aria-selected', String(i === selected)));
        host.setAttribute('aria-activedescendant', items[selected].id);
        items[selected].scrollIntoView({ block: 'nearest' });
      } else if (name.length > 1 && name !== 'Shift') close();
    },
    true
  );
  return {
    edit(before, after) {
      const result = adjustMentions(book, source, before, after, pending, at);
      at = undefined;
      return result;
    },
    dispose() {
      observer.disconnect();
      cancelAnimationFrame(frame);
      controller.abort();
      close();
      menu.remove();
      tool.remove();
      globalThis.CSS?.highlights?.delete('rn-mention');
    },
  };
}
