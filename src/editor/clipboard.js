import { editorContentHtml } from './editor-paginate.js';
import { LINE_HEIGHT_CLASSES } from './editor-helpers.js';

const blocks = 'p,h1,h2,h3,h4,h5,h6,blockquote,ol,ul,pre,div';
const tags = new Set((blocks + ',li,b,strong,i,em,u,s,strike,sub,sup,span,br,font').split(','));
const styles = [
  'font-family',
  'font-size',
  'font-style',
  'font-weight',
  'color',
  'background-color',
  'text-decoration-line',
  'text-align',
  'text-indent',
  'margin-left',
  'margin-inline-start',
  'padding-left',
  'line-height',
  'list-style-type',
  'vertical-align',
  'letter-spacing',
];

// Reconstruir en una plantilla inerte. Los identificadores de anotación pertenecen al origen.
export function cleanClipboard(html) {
  const template = document.createElement('template');
  template.innerHTML = html;
  const fragment = document.createDocumentFragment();
  function append(parent, node) {
    if (node.nodeType === Node.TEXT_NODE) {
      parent.append(node.data.replaceAll('\u200b', ''));
      return;
    }
    if (
      node.nodeType !== Node.ELEMENT_NODE ||
      node.matches('script,style,iframe,object,svg,math,template,head,title,noscript')
    )
      return;
    let target = parent;
    if (tags.has(node.localName)) {
      target = document.createElement(node.localName);
      for (const key of styles) {
        const value = node.style.getPropertyValue(key);
        if (value && !/url\(|var\(|expression\(/i.test(value)) target.style.setProperty(key, value);
      }
      for (const cls of LINE_HEIGHT_CLASSES)
        if (node.classList.contains(cls)) target.classList.add(cls);
      if (node.matches('ol[start]') && /^-?\d+$/.test(node.getAttribute('start')))
        target.start = node.start;
      if (node.matches('font'))
        for (const key of ['face', 'color', 'size'])
          if (node.hasAttribute(key)) target.setAttribute(key, node.getAttribute(key));
      parent.append(target);
    }
    for (const child of node.childNodes) append(target, child);
    if (target !== parent && target.matches('span') && !target.attributes.length)
      target.replaceWith(...target.childNodes);
  }
  for (const node of template.content.childNodes) append(fragment, node);
  return fragment;
}

export function copySelection(event, host) {
  const sel = window.getSelection();
  if (!event.clipboardData || !sel?.rangeCount || sel.isCollapsed) return;
  const range = sel.getRangeAt(0);
  if (!host.contains(range.commonAncestorContainer)) return;
  const root = document.createElement('div');
  root.append(range.cloneContents());
  // cloneContents omite la cita, lista o estilos comunes a toda la selección.
  let el = range.commonAncestorContainer;
  if (el.nodeType === Node.TEXT_NODE) el = el.parentElement;
  while (el && el !== host && !el.matches('.nl-page')) {
    const wrapper = el.cloneNode(false);
    wrapper.append(...root.childNodes);
    root.append(wrapper);
    el = el.parentElement;
  }
  const output = document.createElement('div');
  output.append(cleanClipboard(editorContentHtml(root)));
  if (!output.textContent && !output.querySelector('br')) return;
  event.clipboardData.setData('text/plain', sel.toString());
  event.clipboardData.setData('text/html', output.innerHTML);
  event.preventDefault();
}

function hasContent(node) {
  return !!node.textContent.replaceAll('\u200b', '') || !!node.querySelector('br + br');
}

export function pasteFormatted(host, html) {
  const selection = window.getSelection();
  if (!html || !selection?.rangeCount) return false;
  const range = selection.getRangeAt(0);
  if (!host.contains(range.commonAncestorContainer)) return false;
  const fragment = cleanClipboard(html);
  if (!fragment.textContent.trim() && !fragment.querySelector('br')) return false;
  const isBlock = !!fragment.querySelector(blocks);
  range.deleteContents();
  let block = range.startContainer;
  if (block.nodeType === Node.TEXT_NODE) block = block.parentElement;
  while (
    block !== host &&
    !block.matches('.nl-page') &&
    block.parentElement !== host &&
    !block.parentElement.matches('.nl-page')
  )
    block = block.parentElement;
  const container = block === host || block.matches('.nl-page');
  const only = fragment.childNodes.length === 1 && fragment.firstElementChild;
  if (
    !container &&
    only &&
    only.matches('p') &&
    hasContent(block) &&
    block.matches('p') &&
    !only.attributes.length
  ) {
    fragment.replaceChildren(...only.childNodes);
  } else if (isBlock && !container) {
    const tail = range.cloneRange();
    tail.setEnd(block, block.childNodes.length);
    const after = block.cloneNode(false);
    after.removeAttribute('data-nl-page-cont');
    after.append(tail.extractContents());
    if (hasContent(after)) block.after(after);
    range.setStartAfter(block);
    range.collapse(true);
    if (!hasContent(block)) block.remove();
  }
  if (range.startContainer === host && host.querySelector(':scope > .nl-page')) {
    const page = host.children[range.startOffset] || host.lastElementChild;
    range.setStart(page, range.startOffset === host.children.length ? page.childNodes.length : 0);
    range.collapse(true);
  }
  // En un editor vacío Chrome puede colocar el cursor en la hoja en vez del párrafo.
  const target = range.startContainer;
  if (
    isBlock &&
    (target === host || (target.nodeType === Node.ELEMENT_NODE && target.matches('.nl-page'))) &&
    target.children.length === 1 &&
    target.firstElementChild.matches('p') &&
    !hasContent(target.firstElementChild)
  ) {
    target.firstElementChild.remove();
    range.setStart(target, 0);
    range.collapse(true);
  }
  const last = fragment.lastChild;
  range.insertNode(fragment);
  if (last.nodeType === Node.TEXT_NODE) range.setStartAfter(last);
  else range.selectNodeContents(last);
  range.collapse(false);
  selection.removeAllRanges();
  selection.addRange(range);
  return true;
}
