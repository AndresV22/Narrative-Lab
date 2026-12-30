import { sortByOrder, stripHtml } from '../core/utils.js';
import { resolveFragment } from '../domain/fragments.js';

export function fragments(book) {
  const items = [];
  function add(kind, id, title, chapterId) {
    const source = resolveFragment(book, kind, id, chapterId);
    items.push({ kind, id, title, chapterId, source });
  }
  if (stripHtml(book.prologue)) add('prologue', 'prologue', 'Prólogo');
  for (const ch of sortByOrder(book.chapters)) {
    if (ch.excluded) continue;
    add('chapter', ch.id, ch.title);
    for (const sc of sortByOrder(ch.scenes)) if (!sc.excluded) add('scene', sc.id, sc.title, ch.id);
  }
  if (stripHtml(book.epilogue)) add('epilogue', 'epilogue', 'Epílogo');
  return items;
}

export function textNodes(root) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  return nodes;
}

export function point(root, offset) {
  const range = document.createRange();
  for (const node of textNodes(root)) {
    if (offset < node.length) {
      range.setStart(node, offset);
      range.setEnd(node, offset + 1);
      return range;
    }
    offset -= node.length;
  }
  return root;
}

// Reconstruir solo etiquetas de lectura. El contenido del respaldo nunca se inserta como HTML activo.
export function draw(item) {
  const template = document.createElement('template');
  template.innerHTML = item.source.read();
  function copy(node, parent) {
    if (node.nodeType === 3) {
      parent.append(node.data);
      return;
    }
    if (node.nodeType !== 1) return;
    const el = document.createElement(
      node.matches('p,div,br,ul,ol,li,blockquote,b,strong,i,em,u,s,sub,sup,h1,h2,h3,hr')
        ? node.localName
        : 'span'
    );
    for (const key of ['nlCommentId', 'nlHighlightId'])
      if (node.dataset[key]) el.dataset[key] = node.dataset[key];
    for (const child of node.childNodes) copy(child, el);
    parent.append(el);
  }
  item.body.replaceChildren();
  for (const child of template.content.childNodes) copy(child, item.body);
}

// Evitar seleccionar otras palabras si el manuscrito cambió desde que se marcó.
export function bookmarkRange(root, { offset, quote }) {
  if (typeof quote !== 'string' || !quote) return null;
  const text = root.textContent;
  if (!text.startsWith(quote, offset)) {
    offset = text.indexOf(quote);
    if (offset < 0 || offset !== text.lastIndexOf(quote)) return null;
  }
  const range = point(root, offset);
  const last = point(root, offset + quote.length - 1);
  range.setEnd(last.endContainer, last.endOffset);
  return { range, offset };
}
