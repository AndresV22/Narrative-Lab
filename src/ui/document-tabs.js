import { bindPanelLayout } from './panel-layout.js';
import { referencePane } from './reference-pane.js';
import { documents, pickDocument } from './work-documents.js';
import { jump } from '../editor/positions.js';

export function documentTabs(app, main, bar) {
  let book,
    entries = [],
    tabs = [],
    active,
    sessionKey;
  const positions = new Map();
  const applyLayout = bindPanelLayout(bar);
  const syncReference = referencePane(app, bar);
  const strip = bar.querySelector('[data-tabs]');
  const add = bar.querySelector('[data-open-document]');
  add.onclick = () => pickDocument(entries, 'Abrir en pestaña', open);
  function open(doc) {
    if (doc !== active) doc.open(app);
    else app.editor?.host.focus();
  }
  function save() {
    try {
      sessionStorage.setItem(sessionKey, JSON.stringify(tabs));
    } catch {
      /* Sesión privada. */
    }
  }
  function close(key) {
    const i = tabs.indexOf(key);
    tabs.splice(i, 1);
    positions.delete(key);
    save();
    const next = tabs[i] || tabs[i - 1];
    if (active?.key === key) {
      active = null;
      if (next) open(entries.find((doc) => doc.key === next));
      else app.setView('bookHome');
    } else draw();
    (strip.children[Math.min(i, tabs.length - 1)]?.firstElementChild || add).focus();
  }
  function nameTab(tab, doc) {
    const [label, remove] = tab.children;
    label.querySelector('span').textContent = doc.title();
    label.title = doc.section + ' · ' + (doc.parent ? doc.parent.title + ' / ' : '') + doc.title();
    remove.setAttribute('aria-label', 'Cerrar pestaña ' + doc.title());
  }
  function draw() {
    strip.replaceChildren();
    for (const key of tabs) {
      const doc = entries.find((d) => d.key === key);
      const tab = document.createElement('div');
      tab.innerHTML = `<button data-document><i class="fa-solid fa-${doc.icon}" aria-hidden="true"></i><span></span></button><button data-close-tab>×</button>`;
      const [label, remove] = tab.children;
      nameTab(tab, doc);
      label.setAttribute('aria-current', String(active === doc));
      label.onclick = () => open(doc);
      remove.onclick = () => close(key);
      strip.append(tab);
    }
    if (strip.scrollWidth > strip.clientWidth) {
      strip.querySelector('[aria-current=true]')?.parentElement.scrollIntoView({
        block: 'nearest',
        inline: 'nearest',
      });
    }
  }
  strip.onkeydown = (e) => {
    const buttons = [...strip.querySelectorAll('[data-document]')];
    const index = buttons.indexOf(e.target);
    if (index < 0) return;
    const target = {
      ArrowLeft: index - 1,
      ArrowRight: index + 1,
      Home: 0,
      End: buttons.length - 1,
    }[e.key];
    if (target === undefined) return;
    e.preventDefault();
    buttons[(target + buttons.length) % buttons.length].focus();
  };
  function refreshName(e) {
    if (!active || e.target.isContentEditable) return;
    const tab = strip.querySelector('[aria-current=true]')?.parentElement;
    if (tab) nameTab(tab, active);
  }
  main.addEventListener('change', refreshName);
  main.addEventListener('input', refreshName);
  function remember() {
    if (!active) return;
    const host = app.editor?.host;
    const pos = positions.get(active.key) || {};
    pos.scroll = main.scrollTop;
    pos.desk = main.querySelector('[data-nl-editor-desk]')?.scrollTop;
    pos.details = [...main.querySelectorAll('details')].map((d) => d.open);
    const selection = window.getSelection();
    if (host && selection.rangeCount && host.contains(selection.anchorNode)) {
      const before = selection.getRangeAt(0).cloneRange();
      before.selectNodeContents(host);
      before.setEnd(selection.anchorNode, selection.anchorOffset);
      pos.offset = before.toString().length;
    }
    positions.set(active.key, pos);
  }
  main.addEventListener('focusout', (e) => {
    if (e.target === app.editor?.host) remember();
  });
  function sync() {
    const current = app.getCurrentBook();
    if (current !== book) {
      positions.clear();
      book = current;
      sessionKey = 'nl_tabs_' + book?.id;
      tabs = [];
      try {
        const stored = JSON.parse(sessionStorage.getItem(sessionKey));
        if (Array.isArray(stored)) tabs = [...new Set(stored)];
      } catch {
        /* Ignora preferencias ilegibles. */
      }
    }
    entries = book ? documents(book) : [];
    const previous = active;
    active = entries.find((d) => d.matches(app.state));
    bar.hidden = !book || app.state.view === 'appSettings';
    applyLayout();
    syncReference(book, entries, active);
    if (!book) {
      strip.replaceChildren();
      return;
    }
    const valid = new Set(entries.map((doc) => doc.key));
    tabs = tabs.filter((key) => valid.has(key));
    if (active && !tabs.includes(active.key)) tabs.push(active.key);
    save();
    draw();
    const doc = active;
    const pos = positions.get(doc?.key);
    if (!pos || previous?.key === doc.key) return;
    const host = app.editor?.host;
    requestAnimationFrame(() => {
      if (doc !== active) return;
      main.querySelectorAll('details').forEach((d, i) => {
        if (i < pos.details.length) d.open = pos.details[i];
      });
      if (host && pos.offset !== undefined && !app.state.pendingSearchHighlight)
        jump(host, pos.offset);
      const desk = main.querySelector('[data-nl-editor-desk]');
      if (desk && pos.desk !== undefined) desk.scrollTop = pos.desk;
      main.scrollTop = pos.scroll;
    });
  }
  return { remember, sync };
}
