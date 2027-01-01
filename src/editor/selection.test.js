import { expect, it } from 'vitest';
import { rememberTextRange } from './selection.js';

it.each([
  ['final de la cita', 0, 4],
  ['párrafo vacío', 1, 0],
  ['inicio del siguiente párrafo', 2, 0],
  ['interior del siguiente párrafo', 2, 3],
])('al redistribuir hojas conserva el cursor en el %s', (_, index, offset) => {
  const host = document.createElement('div');
  host.innerHTML = '<div><blockquote>Hola</blockquote><p><br></p><p>Clara</p></div>';
  const sheet = host.firstElementChild;
  const node = index === 1 ? sheet.children[index] : sheet.children[index].firstChild;
  const range = document.createRange();
  range.setStart(node, offset);
  range.collapse(true);
  const recover = rememberTextRange(host, range);
  const next = document.createElement('div');
  next.append(...sheet.children);
  host.replaceChildren(next);
  const restored = recover();
  expect(restored.collapsed).toBe(true);
  expect(restored.startContainer).toBe(node);
  expect(restored.startOffset).toBe(offset);
});
