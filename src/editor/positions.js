import { editorContentHtml, revealEditorCaret } from './editor-paginate.js';

function currentRange(host) {
  const selection = window.getSelection();
  if (!selection?.rangeCount) return;
  const range = selection.getRangeAt(0);
  if (host.contains(range.commonAncestorContainer)) return range;
}

function prefix(host, range) {
  const before = document.createRange();
  before.selectNodeContents(host);
  before.setEnd(range.startContainer, range.startOffset);
  return before;
}

export function splitAtCursor(host) {
  const range = currentRange(host);
  if (!range?.collapsed) throw new Error('Coloca el cursor donde quieres dividir el texto.');
  const before = prefix(host, range);
  const after = range.cloneRange();
  after.setEnd(host, host.childNodes.length);
  const html = [before, after].map((part) => {
    const wrapper = document.createElement('div');
    wrapper.append(part.cloneContents());
    return editorContentHtml(wrapper);
  });
  return [...html, before.toString().replaceAll('\u200b', '').length];
}

export function jump(host, offset) {
  host.focus({ preventScroll: true });
  const walker = document.createTreeWalker(host, NodeFilter.SHOW_TEXT);
  let last;
  while (walker.nextNode()) {
    last = walker.currentNode;
    if (offset <= last.length) {
      window.getSelection().collapse(last, offset);
      revealEditorCaret(host);
      return;
    }
    offset -= last.length;
  }
  if (last) window.getSelection().collapse(last, last.length);
  revealEditorCaret(host);
}

export function trackPosition(host, book, item) {
  const key = 'nl_caret_' + book.id + '_' + item.id;
  let offset = Number(localStorage.getItem(key)) || 0;
  function record() {
    const range = currentRange(host);
    if (range) offset = prefix(host, range).toString().replaceAll('\u200b', '').length;
  }
  host.addEventListener('keyup', record);
  host.addEventListener('mouseup', record);
  host.addEventListener('blur', record);
  host.addEventListener('input', record);
  function save() {
    if (host.isConnected) record();
    localStorage.setItem(key, String(offset));
  }
  window.addEventListener('pagehide', save);
  if (offset)
    requestAnimationFrame(() => {
      if (host.isConnected && !currentRange(host)) jump(host, offset);
    });
  return {
    position() {
      record();
      return offset;
    },
    dispose() {
      save();
      window.removeEventListener('pagehide', save);
      for (const event of ['keyup', 'mouseup', 'blur', 'input'])
        host.removeEventListener(event, record);
    },
  };
}
