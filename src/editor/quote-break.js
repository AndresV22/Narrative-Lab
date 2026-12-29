/** Enter conserva la cita. Una línea vacía al final vuelve al texto normal. */
export function handleQuoteBreak(event, host) {
  if (!event.cancelable || event.isComposing || event.inputType !== 'insertParagraph') return;
  const selection = window.getSelection();
  if (!selection?.rangeCount) return;
  const range = selection.getRangeAt(0);
  const node = range.startContainer;
  const element = node.nodeType === Node.TEXT_NODE ? node.parentElement : node;
  const quote = element.closest('blockquote');
  if (
    !quote ||
    !host.contains(quote) ||
    !quote.contains(range.endContainer) ||
    element.closest('li')
  )
    return;

  event.preventDefault();
  range.deleteContents();
  quote.normalize();
  const tail = range.cloneRange();
  tail.setEnd(quote, quote.childNodes.length);
  const nextPage = quote.closest('.nl-page')?.nextElementSibling;
  const continues =
    !quote.nextElementSibling &&
    nextPage?.firstElementChild?.matches('blockquote[data-nl-page-cont]');
  const atEnd = tail.toString() === '' && !continues;
  const last = quote.lastChild;
  const empty = !quote.textContent.trim();
  // Chrome deja un segundo br para poder colocar el cursor en la última línea.
  const blankLine = last?.nodeName === 'BR' && last.previousSibling?.nodeName === 'BR';
  if (atEnd && (empty || blankLine)) {
    const paragraph = document.createElement('p');
    paragraph.append(document.createElement('br'));
    quote.after(paragraph);
    if (empty) quote.remove();
    else {
      last.previousSibling.remove();
      last.remove();
    }
    selection.collapse(paragraph, 0);
  } else {
    if (atEnd) {
      tail.deleteContents();
      range.selectNodeContents(quote);
      range.collapse(false);
    }
    const br = document.createElement('br');
    range.insertNode(br);
    if (atEnd) br.after(document.createElement('br'));
    range.setStartAfter(br);
    range.collapse(true);
    selection.removeAllRanges();
    selection.addRange(range);
  }
  host.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertLineBreak' }));
}
