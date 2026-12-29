export function dictionary() {
  return (localStorage.getItem('nl_dictionary') || '').split(/\s+/).filter(Boolean);
}

export function applyDictionary(host) {
  const words = new Set(dictionary().map((w) => w.toLowerCase()));
  if (!words.size) return;
  const sel = window.getSelection();
  if (sel?.rangeCount && !sel.isCollapsed) return;
  const walker = document.createTreeWalker(host, NodeFilter.SHOW_TEXT);
  const texts = [];
  while (walker.nextNode())
    if (!walker.currentNode.parentElement.closest('[data-dictionary]'))
      texts.push(walker.currentNode);
  for (const text of texts) {
    for (const match of [...text.data.matchAll(/[\p{L}\p{M}’-]+/gu)].reverse()) {
      if (!words.has(match[0].toLowerCase())) continue;
      const end = match.index + match[0].length;
      if (sel?.anchorNode === text && sel.anchorOffset >= match.index && sel.anchorOffset <= end)
        continue;
      text.splitText(end);
      const word = text.splitText(match.index);
      const span = document.createElement('span');
      span.dataset.dictionary = '';
      span.setAttribute('spellcheck', 'false');
      word.replaceWith(span);
      span.append(word);
    }
  }
}
