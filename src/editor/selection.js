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
  const range = selection.getRangeAt(0);
  if (!host.contains(range.commonAncestorContainer)) return;
  const prefix = range.cloneRange();
  prefix.selectNodeContents(host);
  prefix.setEnd(range.startContainer, range.startOffset);
  const start = prefix.toString().length;
  const end = start + range.toString().length;
  if (start === end) return;
  return () => {
    const walker = document.createTreeWalker(host, NodeFilter.SHOW_TEXT);
    const next = document.createRange();
    let offset = 0;
    while (walker.nextNode()) {
      const text = walker.currentNode;
      const limit = offset + text.length;
      if (start >= offset && start < limit) next.setStart(text, start - offset);
      if (end <= limit) {
        next.setEnd(text, end - offset);
        selection.removeAllRanges();
        selection.addRange(next);
        return;
      }
      offset = limit;
    }
  };
}
