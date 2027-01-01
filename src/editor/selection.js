// Trabajar por tramos de texto evita envolver párrafos, listas y hojas en un span.
export function selectedRuns(range) {
  if (range.collapsed) return [];
  const root = range.commonAncestorContainer;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const runs = [];
  let node = root.nodeType === Node.TEXT_NODE ? root : walker.nextNode();
  while (node) {
    if (range.intersectsNode(node)) {
      const start = node === range.startContainer ? range.startOffset : 0;
      const end = node === range.endContainer ? range.endOffset : node.length;
      if (end > start) runs.push({ node, start, end });
    }
    node = walker.nextNode();
  }
  return runs;
}

export function isolateRun({ node, start, end }) {
  if (end < node.length) node.splitText(end);
  return start ? node.splitText(start) : node;
}

export function wrapText(node) {
  const span = document.createElement('span');
  node.replaceWith(span);
  span.append(node);
  return span;
}

// La paginación puede partir o reunir nodos sin cambiar el texto lógico.
export function rememberSelection(host) {
  const selection = window.getSelection();
  if (!selection?.rangeCount || selection.isCollapsed) return;
  const recover = rememberTextRange(host, selection.getRangeAt(0));
  if (!recover) return;
  return () => {
    const range = recover();
    if (!range) return;
    selection.removeAllRanges();
    selection.addRange(range);
  };
}

// Recuperar el rango sin mover el foco de los controles de la barra.
export function rememberTextRange(host, range) {
  if (!range || !host.contains(range.commonAncestorContainer)) return;
  const prefix = range.cloneRange();
  prefix.selectNodeContents(host);
  prefix.setEnd(range.startContainer, range.startOffset);
  const start = prefix.toString().length;
  const end = start + range.toString().length;
  if (start === end && !range.collapsed) return;
  // El principio de un párrafo y el final del anterior comparten índice.
  // Un párrafo vacío tampoco tiene caracteres que pueda recorrer el walker.
  const atStart = range.collapsed && range.startOffset === 0;
  const empty = atStart && !range.startContainer.textContent ? range.startContainer : null;
  return () => {
    const walker = document.createTreeWalker(host, NodeFilter.SHOW_TEXT);
    const next = document.createRange();
    if (empty && host.contains(empty)) {
      next.setStart(empty, 0);
      next.collapse(true);
      return next;
    }
    let offset = 0;
    while (walker.nextNode()) {
      const text = walker.currentNode;
      const limit = offset + text.length;
      if (start >= offset && start < limit) next.setStart(text, start - offset);
      if (end < limit || (end === limit && !atStart)) {
        next.setEnd(text, end - offset);
        if (start === end) next.collapse(false);
        return next;
      }
      offset = limit;
    }
  };
}

// El historial restaura el HTML lógico antes de volver a distribuirlo en hojas.
// Guardar índices y texto permite recuperar también el inicio de un párrafo vacío.
export function historyPosition(host) {
  const selection = window.getSelection();
  if (!selection?.rangeCount || !host.contains(selection.anchorNode)) return;
  if (!selection.isCollapsed) return rememberSelection(host);
  const range = selection.getRangeAt(0);
  let block = range.startContainer;
  while (block && block.parentNode !== host && !block.parentElement?.matches('.nl-page'))
    block = block.parentNode;
  if (!block || block.nodeType !== Node.ELEMENT_NODE) return;
  const blocks = host.querySelectorAll(':scope > :not(.nl-page),:scope > .nl-page > *');
  let index = -1;
  let offset = 0;
  for (const item of blocks) {
    if (!item.hasAttribute('data-nl-page-cont')) {
      index++;
      offset = 0;
    }
    if (item === block) break;
    offset += item.textContent.length;
  }
  const prefix = range.cloneRange();
  prefix.selectNodeContents(block);
  prefix.setEnd(range.startContainer, range.startOffset);
  offset += prefix.toString().length;
  return () => {
    const target = host.children[index];
    if (!target) return;
    const walker = document.createTreeWalker(target, NodeFilter.SHOW_TEXT);
    let pos = offset;
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (pos <= node.length) return selection.collapse(node, pos);
      pos -= node.length;
    }
    selection.collapse(target, 0);
  };
}
