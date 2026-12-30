import { it, expect, afterEach } from 'vitest';
import { cleanClipboard, copySelection, pasteFormatted } from './clipboard.js';
import { applyFontSizePxToSelection } from './editor-font.js';

afterEach(() => document.body.replaceChildren());

function editor(html) {
  const host = document.createElement('div');
  host.contentEditable = 'true';
  host.innerHTML = html;
  document.body.append(host);
  return host;
}

it('descarta elementos activos, atributos ajenos y vínculos de anotaciones', () => {
  const root = editor('');
  root.append(
    cleanClipboard(
      '<style>b{display:none}</style><script>bad()</script><blockquote class="nl-lh-compact x" onclick="bad()"><img src="x"><span data-nl-comment-id="7" class="nl-comment-mark"><b style="color:red;position:fixed;background-image:url(x)">Mar</b></span></blockquote>'
    )
  );
  expect(root.innerHTML).toBe(
    '<blockquote class="nl-lh-compact"><b style="color: red;">Mar</b></blockquote>'
  );
});

it('copia una selección parcial con sus ancestros y la pega entre dos frases', () => {
  const host = editor('<blockquote><i>Mi voz</i></blockquote>');
  const text = host.querySelector('i').firstChild;
  const selection = window.getSelection();
  selection.setBaseAndExtent(text, 3, text, 6);
  const data = new Map();
  copySelection(
    { clipboardData: { setData: (k, v) => data.set(k, v) }, preventDefault() {} },
    host
  );
  expect(data.get('text/plain')).toBe('voz');
  expect(data.get('text/html')).toBe('<blockquote><i>voz</i></blockquote>');
  host.innerHTML = '<p>UnoDos</p>';
  selection.collapse(host.querySelector('p').firstChild, 3);
  expect(pasteFormatted(host, data.get('text/html'))).toBe(true);
  expect(host.innerHTML).toBe('<p>Uno</p><blockquote><i>voz</i></blockquote><p>Dos</p>');
});

it('mantiene los estilos de un respaldo anterior fuera de la selección', () => {
  const host = editor('<p><span style="font-size:28px">Antes <b>una</b></span><i> voz más</i></p>');
  const sel = window.getSelection();
  sel.setBaseAndExtent(
    host.querySelector('b').firstChild,
    0,
    host.querySelector('i').firstChild,
    4
  );
  applyFontSizePxToSelection(14);
  applyFontSizePxToSelection(19);
  expect(sel.toString()).toBe('una voz');
  expect(host.querySelector('p > span').style.fontSize).toBe('28px');
  expect(host.querySelector('b span').style.fontSize).toBe('19px');
  expect(host.querySelector('i span').style.fontSize).toBe('19px');
  expect(host.querySelector('i').lastChild.data).toBe(' más');
});
