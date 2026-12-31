import { isolateRun, rememberSelection, selectedRuns } from './selection.js';
import { layoutEditorPages, normalizeEditorHostContent } from './editor-paginate.js';

const blocks = 'p,div,h1,h2,h3,h4,h5,h6,pre,blockquote,li,ul,ol';
const annotations = '[data-nl-comment-id],[data-nl-highlight-id],[data-dictionary]';

// Separar el tramo seleccionado de sus hermanos manteniendo el estilo a ambos lados.
function clearInline(text, host) {
  let current = text;
  while (current.parentElement !== host && !current.parentElement.matches(blocks)) {
    const parent = current.parentElement;
    if (current.nextSibling) {
      const tail = parent.cloneNode(false);
      while (current.nextSibling) tail.append(current.nextSibling);
      parent.after(tail);
    }
    // Separar solo el tramo elegido sin quitar el vínculo con la anotación.
    if (parent.matches(annotations)) {
      const mark = parent.cloneNode(false);
      mark.removeAttribute('style');
      mark.append(current);
      current = mark;
    }
    parent.after(current);
    if (!parent.firstChild) parent.remove();
  }
}

// Una lista puede quedar dividida en dos. Conservar la numeración de los ítems posteriores.
function splitList(list) {
  const output = document.createDocumentFragment();
  let group;
  let number = list.start || 1;
  for (const child of [...list.childNodes]) {
    if (child.nodeName === 'LI') {
      if (child.hasAttribute('value')) number = child.value;
      if (!group) {
        group = list.cloneNode(false);
        if (group.tagName === 'OL' && number !== 1) group.start = number;
        output.append(group);
      }
      group.append(child);
      number++;
    } else if (child.nodeType === Node.ELEMENT_NODE || child.textContent.trim()) {
      group = null;
      output.append(child);
      if (child.nodeName === 'P') number++;
    }
  }
  list.replaceWith(output);
}

function toParagraphs(block) {
  const output = document.createDocumentFragment();
  let paragraph;
  for (const child of [...block.childNodes]) {
    if (child.nodeType === Node.ELEMENT_NODE && child.matches(blocks)) {
      output.append(child);
      paragraph = null;
    } else {
      if (!paragraph) {
        paragraph = document.createElement('p');
        output.append(paragraph);
      }
      paragraph.append(child);
    }
  }
  if (!output.firstChild) {
    const empty = document.createElement('p');
    empty.append(document.createElement('br'));
    output.append(empty);
  }
  block.replaceWith(output);
}

export function clearSelectionFormattingToDefaults(host, rangeOpt) {
  const selection = window.getSelection();
  const range = rangeOpt || (selection?.rangeCount && selection.getRangeAt(0));
  if (!range || !host.contains(range.commonAncestorContainer)) return false;
  selection.removeAllRanges();
  selection.addRange(range);
  const restore = rememberSelection(host);
  const caret = range.collapsed ? document.createComment('cursor') : null;
  if (caret) range.insertNode(caret);

  // Operar sobre el párrafo lógico completo aunque esté repartido en varias hojas.
  const paged = host.classList.contains('nl-editor-page-layout');
  if (paged) {
    normalizeEditorHostContent(host);
    restore?.();
  }
  const active = selection.getRangeAt(0).cloneRange();
  if (caret) {
    const current = caret.parentElement.closest(blocks);
    if (current && current !== host && host.contains(current)) active.selectNodeContents(current);
    else active.selectNode(caret);
  }
  const runs = selectedRuns(active);
  const touched = new Set();
  function includeAncestors(node) {
    for (let el = node.parentElement; el && el !== host; el = el.parentElement) {
      if (el.matches(blocks)) touched.add(el);
    }
  }
  if (caret) includeAncestors(caret);
  for (const { node } of runs) includeAncestors(node);
  const breaks = [...host.querySelectorAll('br')].filter((br) => active.intersectsNode(br));
  for (const br of breaks) includeAncestors(br);
  for (const run of runs) clearInline(isolateRun(run), host);
  for (const br of breaks) clearInline(br, host);
  if (caret) clearInline(caret, host);
  // Resolver primero los hijos para no anidar párrafos ni perder sublistas.
  for (const el of [...host.querySelectorAll(blocks)].reverse()) {
    if (!touched.has(el)) continue;
    if (el.matches('ul,ol')) splitList(el);
    else toParagraphs(el);
  }
  if (caret) {
    selection.collapse(caret.parentNode, [...caret.parentNode.childNodes].indexOf(caret));
    caret.remove();
  } else restore?.();
  if (paged) layoutEditorPages(host);
  return true;
}
