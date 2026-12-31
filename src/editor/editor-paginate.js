import { rememberSelection } from './selection.js';
/**
 * Paginación visual en modo página (hojas de altura fija).
 */

/**
 * Offset en el flujo solo de nodos de texto (igual que {@link restoreCaretTextOffset}).
 * No usa Range.toString(): incluye saltos implícitos entre bloques y no coincide con el walker.
 * Si el caret está en un elemento (p. ej. &lt;p&gt; con solo &lt;br&gt; tras Enter), devuelve null;
 * ahí se usa {@link insertCaretMarker}.
 * @param {HTMLElement} host
 * @returns {number|null}
 */
function saveCaretTextOffset(host) {
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0) return null;
  const r = sel.getRangeAt(0);
  if (!host.contains(r.commonAncestorContainer)) return null;
  if (r.startContainer.nodeType !== Node.TEXT_NODE) return null;

  const textNode = r.startContainer;
  const offset = r.startOffset;
  let total = 0;
  const walker = document.createTreeWalker(host, NodeFilter.SHOW_TEXT, null);
  let n;
  while ((n = walker.nextNode())) {
    if (n === textNode) {
      return total + Math.min(offset, n.length);
    }
    total += n.length;
  }
  return null;
}

/**
 * Inserta un span vacío en el caret (sin nodo de texto) para localizarlo tras rehacer el DOM.
 * @param {HTMLElement} host
 * @returns {boolean}
 */
function insertCaretMarker(host) {
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0) return false;
  const r = sel.getRangeAt(0);
  if (!r.collapsed) return false;
  if (!host.contains(r.commonAncestorContainer)) return false;

  const span = document.createElement('span');
  span.setAttribute('data-nl-caret-marker', '');
  span.style.display = 'none';
  span.setAttribute('aria-hidden', 'true');
  try {
    r.insertNode(span);
    const nr = document.createRange();
    nr.setStartAfter(span);
    nr.collapse(true);
    sel.removeAllRanges();
    sel.addRange(nr);
  } catch {
    return false;
  }
  return true;
}

/**
 * @param {HTMLElement} host
 * @returns {boolean}
 */
function removeCaretMarker(host) {
  const m = host.querySelector('[data-nl-caret-marker]');
  if (!m?.parentNode) return false;
  const r = document.createRange();
  // Entre nodos Chrome puede devolver un rectángulo vacío para el cursor.
  // Anclarlo al texto conserva la línea exacta incluso en párrafos largos.
  const before = m.previousSibling;
  const after = m.nextSibling;
  if (before?.nodeType === Node.TEXT_NODE && before.length) {
    r.setStart(before, before.length);
  } else if (after?.nodeType === Node.TEXT_NODE && after.length) {
    r.setStart(after, 0);
  } else {
    r.setStartAfter(m);
  }
  r.collapse(true);
  const sel = window.getSelection();
  sel.removeAllRanges();
  sel.addRange(r);
  m.parentNode.removeChild(m);
  return true;
}

/**
 * @param {HTMLElement} host
 * @param {number} offset
 */
function restoreCaretTextOffset(host, offset) {
  if (offset < 0) return;
  const walker = document.createTreeWalker(host, NodeFilter.SHOW_TEXT, null);
  let total = 0;
  let n;
  while ((n = walker.nextNode())) {
    const len = n.length;
    if (total + len >= offset) {
      const r = document.createRange();
      r.setStart(n, Math.min(offset - total, len));
      r.collapse(true);
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(r);
      return;
    }
    total += len;
  }
}

/**
 * @param {Node} n
 * @returns {HTMLElement}
 */
function normalizeTopLevelNode(n) {
  if (n.nodeType === Node.ELEMENT_NODE) return /** @type {HTMLElement} */ (n);
  if (n.nodeType === Node.TEXT_NODE && n.textContent?.trim()) {
    const p = document.createElement('p');
    p.appendChild(n);
    return p;
  }
  return document.createElement('p');
}

/**
 * @param {HTMLElement} host
 * @returns {HTMLElement[]}
 */
function collectTopLevelBlocks(host, pages = host.querySelectorAll(':scope > .nl-page')) {
  /** @type {HTMLElement[]} */
  const out = [];
  if (pages.length) {
    pages.forEach((p) => {
      Array.from(p.childNodes).forEach((n) => {
        if (n.nodeType === Node.ELEMENT_NODE) out.push(/** @type {HTMLElement} */ (n));
        else if (n.nodeType === Node.TEXT_NODE && n.textContent?.trim()) out.push(normalizeTopLevelNode(n));
      });
    });
  } else {
    Array.from(host.childNodes).forEach((n) => {
      if (n.nodeType === Node.ELEMENT_NODE) out.push(/** @type {HTMLElement} */ (n));
      else if (n.nodeType === Node.TEXT_NODE && n.textContent?.trim()) out.push(normalizeTopLevelNode(n));
    });
  }
  return out;
}

/**
 * @returns {HTMLDivElement}
 */
function createPageElement() {
  const page = document.createElement('div');
  page.className = 'nl-page';
  page.setAttribute('data-nl-page', '');
  return page;
}

/**
 * Asegura al menos un contenedor .nl-page con el contenido actual.
 * @param {HTMLElement} host
 */
export function wrapContentInFirstPage(host) {
  if (host.querySelector(':scope > .nl-page')) return;
  const page = createPageElement();
  if (!host.firstChild) {
    const p = document.createElement('p');
    p.appendChild(document.createElement('br'));
    page.appendChild(p);
  } else {
    while (host.firstChild) page.appendChild(host.firstChild);
  }
  host.appendChild(page);
}

/**
 * Quita .nl-page y deja bloques directamente en el host (modo fluido).
 * @param {HTMLElement} host
 */
export function flattenPageLayout(host) {
  const pages = host.querySelectorAll(':scope > .nl-page');
  if (!pages.length) return;
  const frag = document.createDocumentFragment();
  pages.forEach((p) => {
    while (p.firstChild) frag.appendChild(p.firstChild);
  });
  host.innerHTML = '';
  while (frag.firstChild) host.appendChild(frag.firstChild);
}

/**
 * @param {HTMLElement} root
 * @returns {Text | null}
 */
function findFirstTextNode(root) {
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
  return /** @type {Text | null} */ (w.nextNode());
}

/**
 * @param {HTMLElement} el
 * @returns {number}
 */
function countTextChars(el) {
  let n = 0;
  const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
  let t;
  while ((t = w.nextNode())) n += t.textContent.length;
  return n;
}

/**
 * Quita elementos vacíos (p. ej. strong sin texto) de abajo arriba.
 * No toca el marcador de cursor ni sus ancestros: si no, el caret se pierde al partir un párrafo.
 * @param {HTMLElement} root
 */
function pruneEmptyElements(root) {
  const list = root.querySelectorAll('*');
  for (let i = list.length - 1; i >= 0; i--) {
    const el = list[i];
    if (!el.isConnected) continue;
    if (el.tagName === 'BR') continue;
    if (el.hasAttribute('data-nl-caret-marker')) continue;
    if (el.querySelector('[data-nl-caret-marker]')) continue;
    if (!el.textContent?.trim()) el.remove();
  }
}

/**
 * Rango desde el primer carácter de texto hasta el carácter endOffset (exclusivo del bloque completo).
 * @param {HTMLElement} root
 * @param {number} charCount
 * @returns {Range}
 */
function rangeCoveringFirstCharCount(root, charCount) {
  const range = document.createRange();
  if (charCount <= 0) {
    const first = findFirstTextNode(root);
    if (first) {
      range.setStart(first, 0);
      range.setEnd(first, 0);
    }
    return range;
  }
  let remaining = charCount;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
  let n;
  let started = false;
  while ((n = walker.nextNode())) {
    const len = n.textContent.length;
    if (!started) {
      range.setStart(root, 0);
      started = true;
    }
    if (remaining <= len) {
      range.setEnd(n, remaining);
      return range;
    }
    remaining -= len;
  }
  range.selectNodeContents(root);
  return range;
}

/**
 * @param {HTMLElement} block
 * @returns {boolean}
 */
function isSplittableBlock(block) {
  const tag = block.tagName.toLowerCase();
  if (tag !== 'p' && tag !== 'blockquote' && tag !== 'h2' && tag !== 'h3' && tag !== 'li') return false;
  return countTextChars(block) >= 2;
}

/**
 * Prefijo de texto que cabe en la página (búsqueda binaria sobre un clon).
 * @param {HTMLElement} block
 * @param {HTMLElement} page
 * @returns {number | null}
 */
function maxCharsFitInPage(block, page) {
  const total = countTextChars(block);
  if (total < 2) return null;
  // Medir el mismo fragmento que se extraerá, incluso en límites de etiquetas y saltos.
  function fits(length) {
    const range = rangeCoveringFirstCharCount(block, length);
    const head = wrapFragmentInBlockLike(block, range.cloneContents());
    page.appendChild(head);
    const ok = page.scrollHeight <= page.clientHeight;
    head.remove();
    return ok;
  }
  let lo = 1;
  let hi = total - 1;
  let best = 0;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (fits(mid)) {
      best = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  if (best < 1) return null;
  const raw = block.textContent || '';
  if (/\s/.test(raw[best])) return best;
  const boundary = Math.max(raw.lastIndexOf(' ', best - 1), raw.lastIndexOf('\n', best - 1)) + 1;
  return boundary && boundary < best && fits(boundary) ? boundary : best;
}

/**
 * @param {HTMLElement} original
 * @param {DocumentFragment} frag
 * @returns {HTMLElement}
 */
function wrapFragmentInBlockLike(original, frag) {
  const el = document.createElement(original.tagName.toLowerCase());
  for (const a of original.attributes) {
    if (a.name === 'id') continue;
    el.setAttribute(a.name, a.value);
  }
  while (frag.firstChild) el.appendChild(frag.firstChild);
  return el;
}

/**
 * Asegura un párrafo vacío editable (&lt;br&gt;).
 * @param {HTMLElement} el
 */
function ensureBlockEditable(el) {
  const tag = el.tagName.toLowerCase();
  if (tag !== 'p' && tag !== 'li') return;
  if (!el.textContent?.trim()) {
    const marker = el.querySelector('[data-nl-caret-marker]');
    el.innerHTML = '';
    if (marker) el.appendChild(marker);
    el.appendChild(document.createElement('br'));
  }
}

/**
 * @param {Element} a
 * @param {Element} b
 */
function sameElementSignature(a, b) {
  if (a.tagName !== b.tagName) return false;
  if (a.attributes.length !== b.attributes.length) return false;
  for (const attr of a.attributes) {
    if (b.getAttribute(attr.name) !== attr.value) return false;
  }
  return true;
}

/**
 * Une inline partidos por la paginación. No pega comentarios o destacados distintos.
 * @param {Element} a
 * @param {Element} b
 */
function canMergeSplitInlines(a, b) {
  if (a.tagName === 'BR' || b.tagName === 'BR') return false;
  const aComment = a.getAttribute('data-nl-comment-id');
  const bComment = b.getAttribute('data-nl-comment-id');
  if ((aComment || bComment) && aComment !== bComment) return false;
  const aHighlight = a.getAttribute('data-nl-highlight-id');
  const bHighlight = b.getAttribute('data-nl-highlight-id');
  if ((aHighlight || bHighlight) && aHighlight !== bHighlight) return false;
  return sameElementSignature(a, b);
}

/**
 * Une textos contiguos e inline idénticos que quedaron partidos al cruzar una página.
 * @param {Node} parent
 */
function mergeAdjacentInlines(parent) {
  let child = parent.firstChild;
  while (child) {
    if (child.nodeType === Node.ELEMENT_NODE) mergeAdjacentInlines(child);
    const next = child.nextSibling;
    if (!next) break;
    if (child.nodeType === Node.TEXT_NODE && next.nodeType === Node.TEXT_NODE) {
      child.textContent = (child.textContent || '') + (next.textContent || '');
      next.remove();
      continue;
    }
    if (
      child.nodeType === Node.ELEMENT_NODE &&
      next.nodeType === Node.ELEMENT_NODE &&
      canMergeSplitInlines(/** @type {Element} */ (child), /** @type {Element} */ (next))
    ) {
      while (next.firstChild) child.appendChild(next.firstChild);
      next.remove();
      continue;
    }
    child = next;
  }
}

/**
 * Junta colas marcadas con `data-nl-page-cont` al bloque anterior del mismo tipo.
 * La paginación visual no debe quedar guardada como párrafos distintos.
 * @param {HTMLElement[]} blocks
 * @returns {HTMLElement[]}
 */
function mergeContinuationBlockList(blocks) {
  /** @type {HTMLElement[]} */
  const out = [];
  for (const block of blocks) {
    const prev = out[out.length - 1];
    const cont = block.getAttribute('data-nl-page-cont') === '1';
    if (cont && prev && prev.tagName === block.tagName) {
      while (block.firstChild) prev.appendChild(block.firstChild);
      block.remove();
      mergeAdjacentInlines(prev);
    } else {
      block.removeAttribute('data-nl-page-cont');
      out.push(block);
    }
  }
  return out;
}

/**
 * Quita hojas y cortes visuales y deja el HTML narrativo.
 * @param {HTMLElement} host
 * @param {{preserveCaret?: boolean}} [options]
 */
export function normalizeEditorHostContent(host, { preserveCaret = false } = {}) {
  host.querySelectorAll('[data-nl-caret-marker]').forEach((marker) => marker.remove());
  // Al sacar los párrafos de la hoja, Chrome desplaza el cursor al inicio del editor.
  const marked = preserveCaret && insertCaretMarker(host);
  flattenPageLayout(host);
  const blocks = [...host.children].filter((node) => node.nodeType === Node.ELEMENT_NODE);
  mergeContinuationBlockList(/** @type {HTMLElement[]} */ (blocks));
  if (marked && removeCaretMarker(host)) revealEditorCaret(host);
}

/**
 * HTML que debe persistirse: sin `.nl-page` y con los párrafos partidos vueltos a unir.
 * @param {HTMLElement} host
 * @returns {string}
 */
export function editorContentHtml(host) {
  // En cada pulsación basta con clonar los párrafos partidos entre hojas.
  if (!host.querySelector('[data-dictionary],[data-nl-caret-marker]') && !host.textContent.includes('\u200b')) {
    const pages = host.querySelectorAll(':scope > .nl-page');
    if (!pages.length && !host.querySelector('[data-nl-page-cont]'))
      return host.innerHTML;
    if (pages.length && pages.length === host.childNodes.length &&
        [...pages].every((page) => page.childElementCount === page.childNodes.length)) {
      const blocks = collectTopLevelBlocks(host, pages);
      const parts = [];
      for (let i = 0; i < blocks.length; i++) {
        const start = i;
        while (blocks[i + 1]?.hasAttribute('data-nl-page-cont')) i++;
        if (start === i && !blocks[i].hasAttribute('data-nl-page-cont')) {
          parts.push(blocks[i].outerHTML);
        } else {
          const copies = blocks.slice(start, i + 1).map((block) => block.cloneNode(true));
          for (const block of mergeContinuationBlockList(copies)) parts.push(block.outerHTML);
        }
      }
      return parts.join('');
    }
  }
  const clone = /** @type {HTMLElement} */ (host.cloneNode(true));
  clone.querySelectorAll("[data-dictionary]").forEach(span=>span.replaceWith(...span.childNodes));
  normalizeEditorHostContent(clone);
  stripCaretPlaceholders(clone);
  return clone.innerHTML;
}

/**
 * Quita el ancho cero que solo sirve para pintar el cursor tras un salto.
 * @param {HTMLElement} root
 */
function stripCaretPlaceholders(root) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
  /** @type {Text[]} */
  const texts = [];
  let n;
  while ((n = walker.nextNode())) texts.push(/** @type {Text} */ (n));
  for (const text of texts) {
    if (!text.nodeValue || !text.nodeValue.includes('\u200b')) continue;
    text.nodeValue = text.nodeValue.replace(/\u200b/g, '');
    if (!text.nodeValue) text.remove();
  }
}

/**
 * No roba el foco si el usuario ya pasó a otro control (barra, panel, etc.).
 * @param {HTMLElement} host
 */
function focusHostIfEditing(host) {
  const active = document.activeElement;
  if (
    !active ||
    active === document.body ||
    active === document.documentElement ||
    active === host ||
    host.contains(active)
  ) {
    host.focus();
  }
}

/** Tras mover los bloques, desplaza únicamente el escritorio, nunca la barra. */
export function revealEditorCaret(host) {
  const desk = host.closest('[data-nl-editor-desk]');
  const selection = window.getSelection();
  if (!desk || document.activeElement !== host || !selection?.isCollapsed ||
      !selection.rangeCount || !host.contains(selection.anchorNode)) return;
  const range = selection.getRangeAt(0);
  let rect = range.getBoundingClientRect?.();
  if (!rect?.height) {
    const node = range.startContainer;
    const next = node.childNodes[range.startOffset];
    const element = next?.nodeName === 'BR' ? next :
      node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement;
    rect = element?.getBoundingClientRect();
    // Un cursor entre bloques está en el borde del bloque, no al pie de toda la hoja.
    if (element === host || element?.classList.contains('nl-page')) {
      const adjacent = next || node.lastChild;
      const bounds = adjacent?.getBoundingClientRect?.() || rect;
      if (!bounds) return;
      const top = next ? bounds.top : bounds.bottom - 1;
      rect = { top, bottom: top + 1, height: 1 };
    }
  }
  if (!rect?.height) return;
  const viewport = desk.getBoundingClientRect();
  if (desk.classList.contains('nl-typewriter')) {
    desk.scrollTop += (rect.top + rect.bottom - viewport.top - viewport.bottom) / 2;
    return;
  }
  const bottom = viewport.bottom - 16;
  const top = viewport.top + 16;
  if (rect.bottom > bottom) desk.scrollTop += rect.bottom - bottom;
  else if (rect.top < top) desk.scrollTop -= top - rect.top;
}

/**
 * Redistribuye bloques en páginas de altura fija (overflow oculto).
 * Los párrafos largos se parten entre páginas en lugar de mover el bloque entero.
 * @param {HTMLElement} host
 */
export function layoutEditorPages(host, fromPage = null) {
  if (!host.classList.contains('nl-editor-page-layout')) return;

  const restoreSelection = rememberSelection(host);
  const savedOffset = saveCaretTextOffset(host);
  const markerPlaced = insertCaretMarker(host);

  // Las hojas anteriores conservan sus nodos, incluso si el primer bloque
  // recalculado continúa un párrafo que empieza en la hoja anterior.
  const pages = [...host.querySelectorAll(':scope > .nl-page')];
  const start = pages.length === host.childNodes.length ? pages.indexOf(fromPage) : -1;
  const affected = start > 0 ? pages.slice(start) : pages;
  const source = collectTopLevelBlocks(host, affected);
  const continued = start > 0 && source[0]?.dataset.nlPageCont === '1';
  const blocks = mergeContinuationBlockList(source);
  if (continued) blocks[0].dataset.nlPageCont = '1';
  /** @type {HTMLElement[]} */
  const detached = [];
  for (const b of blocks) {
    b.parentNode?.removeChild(b);
    detached.push(b);
  }

  if (start > 0) affected.forEach((page) => page.remove());
  else host.replaceChildren();

  if (detached.length === 0) {
    const page = createPageElement();
    const p = document.createElement('p');
    p.appendChild(document.createElement('br'));
    page.appendChild(p);
    host.appendChild(page);
  } else {
    let page = createPageElement();
    host.appendChild(page);
    for (const block of detached) {
      /** @type {HTMLElement | null} */
      let remaining = block;
      while (remaining) {
        page.appendChild(remaining);
        if (page.scrollHeight <= page.clientHeight) {
          remaining = null;
          break;
        }
        page.removeChild(remaining);

        const splitAt = isSplittableBlock(remaining) ? maxCharsFitInPage(remaining, page) : null;
        if (splitAt && splitAt >= 1) {
          const range = rangeCoveringFirstCharCount(remaining, splitAt);
          const frag = range.extractContents();
          const head = wrapFragmentInBlockLike(remaining, frag);
          pruneEmptyElements(head);
          page.appendChild(head);
          pruneEmptyElements(remaining);
          ensureBlockEditable(remaining);
          if (!(remaining.textContent || '').trim()) {
            remaining = null;
            break;
          }
          remaining.setAttribute('data-nl-page-cont', '1');
          page = createPageElement();
          host.appendChild(page);
          continue;
        }

        if (page.childNodes.length === 0) {
          page.appendChild(remaining);
          remaining = null;
        } else {
          page = createPageElement();
          host.appendChild(page);
        }
      }
    }
  }

  queueMicrotask(() => {
    if (restoreSelection) return restoreSelection();
    if (markerPlaced) {
      if (!removeCaretMarker(host) && savedOffset !== null) {
        restoreCaretTextOffset(host, savedOffset);
      }
    } else if (savedOffset !== null) {
      restoreCaretTextOffset(host, savedOffset);
    }
    focusHostIfEditing(host);
    if (markerPlaced) revealEditorCaret(host);
  });
}
