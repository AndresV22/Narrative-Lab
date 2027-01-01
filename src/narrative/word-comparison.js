// Un cierre de párrafo al final del HTML no equivale a añadir una línea.
// En un bloque vacío, Chrome usa un único <br> para poder colocar el cursor.
export function comparisonText(html) {
  const template = document.createElement('template');
  template.innerHTML = html || '';
  const root = template.content;
  const blocks = 'p,div,li,h1,h2,h3,h4,h5,h6,blockquote,pre,ul,ol';
  // La sangría del HTML entre bloques no representa párrafos del manuscrito.
  const elements = root.querySelectorAll(blocks);
  for (const block of elements) {
    for (const node of [block.previousSibling, block.nextSibling]) {
      if (node?.nodeType === Node.TEXT_NODE && /^[ \t\r\n]+$/.test(node.data)) node.remove();
    }
  }
  for (const br of root.querySelectorAll('br')) {
    const filler = br.parentElement?.matches(blocks) && !br.previousSibling && !br.nextSibling;
    br.replaceWith(filler ? '' : '\n');
  }
  for (const block of elements) {
    if (block.previousSibling) block.before('\n');
    if (block.nextSibling && !block.nextSibling.matches?.(blocks)) block.after('\n');
  }
  return root.textContent.replace(/\u200b/g, '').replace(/\u00a0/g, ' ');
}

// Alinear palabras en ventanas acotadas. Los espacios ayudan a separar cambios,
// pero nunca compensan perder una palabra común en la misma ventana.
const WINDOW = 256;

function* commonTokens(a, b) {
  let i = 0,
    j = 0;
  let endA = a.length,
    endB = b.length;
  while (endA && endB && a[endA - 1] === b[endB - 1]) {
    endA--;
    endB--;
  }
  while (i < endA && j < endB) {
    if (a[i] === b[j]) {
      yield [i++, j++];
      continue;
    }
    const rows = Math.min(WINDOW, endA - i);
    const cols = Math.min(WINDOW, endB - j);
    const stride = cols + 1;
    const scores = new Uint32Array((rows + 1) * stride);
    for (let x = rows - 1; x >= 0; x--) {
      const weight = a[i + x].trim() ? WINDOW + 1 : 1;
      for (let y = cols - 1; y >= 0; y--) {
        const k = x * stride + y;
        scores[k] =
          a[i + x] === b[j + y]
            ? weight + scores[k + stride + 1]
            : Math.max(scores[k + stride], scores[k + 1]);
      }
    }
    // Solapar ventanas para no forzar una coincidencia en el borde.
    let x = 0,
      y = 0;
    while (x < rows && y < cols && Math.max(x, y) < WINDOW / 2) {
      const k = x * stride + y;
      if (a[i + x] === b[j + y]) yield [i + x++, j + y++];
      else if (scores[k + stride] >= scores[k + 1]) x++;
      else y++;
    }
    i += x;
    j += y;
  }
  while (endA < a.length) yield [endA++, endB++];
}

export function* compareWords(old, current) {
  const tokens = (text) => text.match(/\S+|\s+/gu) || [];
  const a = tokens(old),
    b = tokens(current);
  let i = 0,
    j = 0,
    start = 0;
  for (const [x, y] of commonTokens(a, b)) {
    if (x !== i || y !== j) {
      if (start < i) {
        const same = a.slice(start, i).join('');
        yield [same, same];
      }
      yield [a.slice(i, x).join(''), b.slice(j, y).join('')];
      start = x;
    }
    i = x + 1;
    j = y + 1;
  }
  if (start < i) {
    const same = a.slice(start, i).join('');
    yield [same, same];
  }
  if (i < a.length || j < b.length) yield [a.slice(i).join(''), b.slice(j).join('')];
}
