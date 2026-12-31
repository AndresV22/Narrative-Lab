import { describe, it, expect, vi } from 'vitest';
import { bindToolbar, computeEditorRealtimeMetrics, RichEditor, toolbarHtml } from './editor.js';

describe('computeEditorRealtimeMetrics', () => {
  it('cuenta varios párrafos HTML (&lt;p&gt;), no solo uno', () => {
    const html =
      '<p>Primer bloque de texto.</p><p>Segundo bloque distinto.</p><p>Tercero.</p>';
    const m = computeEditorRealtimeMetrics(html);
    expect(m.skipped).toBeUndefined();
    expect(m.paragraphCount).toBe(3);
    expect(m.maxParagraphWords).toBeGreaterThanOrEqual(2);
  });

  it('cuenta encabezados como bloques separados', () => {
    const html = '<h2>Título</h2><p>Cuerpo del párrafo aquí.</p>';
    const m = computeEditorRealtimeMetrics(html);
    expect(m.paragraphCount).toBe(2);
  });

  it('estima el diálogo por párrafo y por salto br, no por el texto plano junto', () => {
    const html = '<p>— Hola, dijo.</p><p>Ella no contestó.</p><p>Luego añadió:<br>— Está bien.</p>';
    const m = computeEditorRealtimeMetrics(html);
    expect(m.paragraphCount).toBe(3);
    expect(m.dialogueRatio).toBeGreaterThan(0.4);
    expect(m.dialogueRatio).toBeLessThan(1);
  });
});

describe('RichEditor', () => {
  it('no guarda el cromo de paginación y limpia hojas al montar', () => {
    const host = document.createElement('div');
    document.body.appendChild(host);
    const editor = new RichEditor(host);
    editor.mount('<div class="nl-page" data-nl-page=""><p>Hola</p></div>');
    expect(editor.getHtml()).not.toContain('nl-page');
    expect(editor.getHtml()).toContain('Hola');
    expect(host.classList.contains('nl-editor-empty')).toBe(false);
    editor.destroy();
    host.remove();
  });

  it('marca vacío cuando solo queda un párrafo con br', () => {
    const host = document.createElement('div');
    document.body.appendChild(host);
    const editor = new RichEditor(host);
    editor.mount('<p><br></p>');
    expect(host.classList.contains('nl-editor-empty')).toBe(true);
    host.innerHTML = '<p>Texto</p>';
    host.dispatchEvent(new Event('input'));
    expect(host.classList.contains('nl-editor-empty')).toBe(false);
    editor.destroy();
    host.remove();
  });

  it('Ctrl+Shift+- inserta raya y no aleja el zoom', () => {
    const host = document.createElement('div');
    document.body.appendChild(host);
    const editor = new RichEditor(host);
    editor.mount('<p>Hola</p>');
    const text = host.querySelector('p')?.firstChild;
    const range = document.createRange();
    range.setStart(/** @type {Text} */ (text), 4);
    range.collapse(true);
    const sel = window.getSelection();
    sel?.removeAllRanges();
    sel?.addRange(range);

    const zoom = vi.fn();
    host.addEventListener('nl-editor-zoom-out', zoom);
    const em = new KeyboardEvent('keydown', {
      key: '_',
      code: 'Minus',
      ctrlKey: true,
      shiftKey: true,
      bubbles: true,
      cancelable: true,
    });
    host.dispatchEvent(em);
    expect(em.defaultPrevented).toBe(true);
    expect(zoom).not.toHaveBeenCalled();
    expect(host.textContent).toContain('—');

    const out = new KeyboardEvent('keydown', {
      key: '-',
      code: 'Minus',
      ctrlKey: true,
      bubbles: true,
      cancelable: true,
    });
    host.dispatchEvent(out);
    expect(zoom).toHaveBeenCalledTimes(1);

    editor.destroy();
    host.remove();
  });

  it('deshacer y rehacer no se pisan entre sí', () => {
    const host = document.createElement('div');
    document.body.appendChild(host);
    const editor = new RichEditor(host);
    editor.mount('<p>uno</p>');
    host.innerHTML = '<p>uno dos</p>';
    host.dispatchEvent(new Event('input'));
    host.innerHTML = '<p>uno dos tres</p>';
    host.dispatchEvent(new Event('input'));

    host.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'z', ctrlKey: true, bubbles: true, cancelable: true })
    );
    expect(editor.getHtml()).toContain('uno dos');
    expect(editor.getHtml()).not.toContain('tres');

    host.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'y', ctrlKey: true, bubbles: true, cancelable: true })
    );
    expect(editor.getHtml()).toContain('tres');

    editor.destroy();
    host.remove();
  });
});

describe('salto de línea', () => {
  it('Enter conserva la posición nativa en el párrafo nuevo sin insertar caracteres', () => {
    const host = document.createElement('div');
    document.body.appendChild(host);
    const editor = new RichEditor(host);
    editor.mount('<p>Hola mundo</p><p><br></p>');
    const blank = host.querySelectorAll('p')[1];
    const range = document.createRange();
    range.setStart(blank, 0);
    range.collapse(true);
    const sel = window.getSelection();
    sel?.removeAllRanges();
    sel?.addRange(range);

    host.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertParagraph' }));

    const caret = sel?.getRangeAt(0);
    expect(caret?.startContainer).toBe(blank);
    expect(blank.innerHTML).toBe('<br>');
    expect(editor.getHtml()).not.toContain('\u200b');
    expect(editor.getHtml()).toContain('Hola mundo');

    editor.destroy();
    host.remove();
  });
});

describe('tamaño de fuente', () => {
  /**
   * @returns {{ wrap: HTMLElement, host: HTMLElement, editor: RichEditor, input: HTMLInputElement, cleanup: () => void }}
   */
  function mount() {
    const wrap = document.createElement('div');
    wrap.innerHTML = `${toolbarHtml()}<div id="nl-host"></div>`;
    document.body.appendChild(wrap);
    const host = /** @type {HTMLElement} */ (wrap.querySelector('#nl-host'));
    const editor = new RichEditor(host);
    editor.mount('<p>Hola mundo</p>');
    const cleanup = bindToolbar(/** @type {HTMLElement} */ (wrap.querySelector('[data-nl-toolbar]')), editor);
    const input = /** @type {HTMLInputElement} */ (wrap.querySelector('[data-font-size-px]'));
    return { wrap, host, editor, input, cleanup };
  }

  function selectWord(host) {
    const text = host.querySelector('p')?.firstChild;
    const range = document.createRange();
    range.setStart(/** @type {Text} */ (text), 0);
    range.setEnd(/** @type {Text} */ (text), 4);
    const sel = window.getSelection();
    sel?.removeAllRanges();
    sel?.addRange(range);
  }

  it('el botón de subir tamaño cambia la selección y conserva el texto', () => {
    const { wrap, host, editor, cleanup } = mount();
    selectWord(host);
    const up = /** @type {HTMLButtonElement} */ (wrap.querySelector('[data-font-size-step="1"]'));
    up.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
    up.click();
    expect(host.textContent).toContain('Hola');
    expect(host.innerHTML).toContain('font-size: 18px');
    cleanup();
    editor.destroy();
    wrap.remove();
  });

  it('escribir 20 no borra la selección y aplica 20px al confirmar', () => {
    const { wrap, host, editor, input, cleanup } = mount();
    selectWord(host);
    input.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
    input.focus();
    input.value = '2';
    input.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: '2' }));
    input.value = '20';
    input.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: '0' }));
    expect(host.textContent).toContain('Hola mundo');
    expect(host.innerHTML).not.toContain('font-size: 8px');
    input.dispatchEvent(new Event('change', { bubbles: true }));
    expect(host.textContent).toContain('Hola mundo');
    expect(host.innerHTML).toContain('font-size: 20px');
    cleanup();
    editor.destroy();
    wrap.remove();
  });
});

it('Enter separa el párrafo aunque el navegador clone el atributo de continuación', () => {
  const host = document.createElement('div');
  document.body.append(host);
  const editor = new RichEditor(host);
  editor.mount();
  host.innerHTML = '<div class="nl-page"><p>Pri</p></div><div class="nl-page"><p data-nl-page-cont="1">mero</p><p data-nl-page-cont="1"><br></p></div>';
  const blank = host.querySelector('.nl-page:last-child p:last-child');
  window.getSelection().collapse(blank,0);
  host.dispatchEvent(new InputEvent('input',{inputType:'insertParagraph'}));
  expect(editor.getHtml()).toBe('<p>Primero</p><p><br></p>');
  editor.destroy();
  host.remove();
});

it('copia una sola vez y libera el portapapeles al desmontar el editor', () => {
  const host = document.createElement('div');
  document.body.append(host);
  const editor = new RichEditor(host);
  editor.mount('<blockquote>Una voz</blockquote>');
  const range = document.createRange();
  range.selectNodeContents(host.querySelector('blockquote'));
  const selection = window.getSelection();
  selection.removeAllRanges();
  selection.addRange(range);
  const setData = vi.fn();
  const copy = new Event('copy', { cancelable: true });
  Object.defineProperty(copy, 'clipboardData', { value: { setData } });
  host.dispatchEvent(copy);
  expect(setData.mock.calls).toEqual([
    ['text/plain', 'Una voz'],
    ['text/html', '<blockquote>Una voz</blockquote>'],
  ]);
  editor.destroy();
  host.dispatchEvent(copy);
  expect(setData).toHaveBeenCalledTimes(2);
  host.remove();
});

it('ajusta la actividad de la palabra completa al deshacer y rehacer', () => {
  const host = document.createElement('div');
  document.body.append(host);
  const changes = [];
  const editor = new RichEditor(host, {
    onEdit: (_, after) => (sign) => changes.push([after, sign]),
  });
  try {
    editor.mount('<p>M</p>');
    const node = host.querySelector('p').firstChild;
    window.getSelection().collapse(node, 1);
    for (const data of ['a', 'r']) {
      const init = { data, inputType: 'insertText' };
      host.dispatchEvent(new InputEvent('beforeinput', init));
      node.appendData(data);
      window.getSelection().collapse(node, node.length);
      host.dispatchEvent(new InputEvent('input', init));
    }
    editor._editorUndo();
    expect(host.textContent).toBe('M');
    editor._editorRedo();
    expect(changes).toEqual([
      ['<p>Mar</p>', -1], ['<p>Ma</p>', -1],
      ['<p>Ma</p>', 1], ['<p>Mar</p>', 1],
    ]);
  } finally {
    editor.destroy();
    host.remove();
  }
});
