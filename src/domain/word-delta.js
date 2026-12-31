import { manuscriptWords } from '../core/utils.js';

// Recorta el contexto intacto. Al alargar o acortar una palabra no se genera otra.
export function wordDelta(before, after, origin = '') {
  // Correcciones de formato y sangría no aportan actividad de escritura.
  if (origin.startsWith('format')) return { typed: 0, pasted: 0, deleted: 0 };
  // Un párrafo cerrado separa palabras. Saltar los párrafos idénticos
  // anteriores evita volver a tokenizar todo el capítulo con cada letra.
  if (before?.length > 4096 && after) {
    let offset = 0;
    while (before[offset] === after[offset] && offset < before.length) offset++;
    const boundary = before.lastIndexOf('</p>', offset - 4);
    if (boundary >= 0 && boundary + 4 <= offset) {
      before = before.slice(boundary + 4);
      after = after.slice(boundary + 4);
    }
  }
  const a = manuscriptWords(before),
    b = manuscriptWords(after);
  let start = 0,
    endA = a.length,
    endB = b.length;
  while (start < endA && a[start] === b[start]) start++;
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) {
    endA--;
    endB--;
  }
  let removed = endA - start,
    added = endB - start;
  if (removed === 1 && added === 1) {
    const x = a[start],
      y = b[start];
    let i = 0;
    while (i < x.length && x[i] === y[i]) i++;
    if (x.endsWith(y.slice(i)) || y.endsWith(x.slice(i))) removed = added = 0;
  }
  if (
    removed &&
    added &&
    (origin.startsWith('delete') ||
      (removed !== added &&
        (a[start].startsWith(b[start]) ||
          b[start].startsWith(a[start]) ||
          a[endA - 1].endsWith(b[endB - 1]) ||
          b[endB - 1].endsWith(a[endA - 1]))))
  ) {
    const common = Math.min(removed, added);
    removed -= common;
    added -= common;
  }
  const paste = origin === 'insertFromPaste' || origin === 'insertFromDrop';
  return { typed: paste ? 0 : added, pasted: paste ? added : 0, deleted: removed };
}
