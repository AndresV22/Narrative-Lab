import { afterEach, expect, it } from 'vitest';
import { clearSelectionFormattingToDefaults } from './clear-format.js';

function setup(html) {
  const host = document.createElement('div');
  host.innerHTML = html;
  document.body.append(host);
  return host;
}

afterEach(() => document.body.replaceChildren());

it('conserva los estilos fuera del tramo y las anotaciones del texto', () => {
  const host = setup(
    '<blockquote class="nl-lh-compact" style="margin-left:32px"><b>Antes <span data-nl-comment-id="c"><i>voz</i></span> después</b></blockquote>'
  );
  const range = document.createRange();
  range.selectNodeContents(host.querySelector('i'));
  clearSelectionFormattingToDefaults(host, range);
  expect(host.innerHTML).toBe(
    '<p><b>Antes </b><span data-nl-comment-id="c">voz</span><b> después</b></p>'
  );
  expect(window.getSelection().toString()).toBe('voz');
});

it('limpia listas anidadas y títulos sin unir sus párrafos', () => {
  const host = setup('<h3>Título</h3><ol><li>Uno<ul><li>Dos</li></ul></li><li>Tres</li></ol>');
  const range = document.createRange();
  range.selectNodeContents(host);
  clearSelectionFormattingToDefaults(host, range);
  expect(host.innerHTML).toBe('<p>Título</p><p>Uno</p><p>Dos</p><p>Tres</p>');
});

it('permite quitar una cita vacía y seguir escribiendo en el párrafo', () => {
  const host = setup('<blockquote><br></blockquote>');
  window.getSelection().collapse(host.firstChild, 0);
  clearSelectionFormattingToDefaults(host);
  expect(host.innerHTML).toBe('<p><br></p>');
  expect(window.getSelection().anchorNode).toBe(host.firstChild);
});

it('limpia solo la selección dentro de marcas superpuestas', () => {
  const host = setup(
    '<p><span data-nl-highlight-id="h" style="color:red"><span data-nl-comment-id="c" style="font-weight:bold">Mar y sol</span></span></p>'
  );
  const node = host.querySelector('[data-nl-comment-id]').firstChild;
  const range = new Range();
  range.setStart(node, 4);
  range.setEnd(node, 5);
  clearSelectionFormattingToDefaults(host, range);
  const marks = [...host.querySelectorAll('[data-nl-highlight-id=h] [data-nl-comment-id=c]')];
  expect(marks.map((el) => el.textContent)).toEqual(['Mar ', 'y', ' sol']);
  expect(marks.map((el) => el.style.fontWeight)).toEqual(['bold', '', 'bold']);
  expect(marks.map((el) => el.parentElement.style.color)).toEqual(['red', '', 'red']);
});
