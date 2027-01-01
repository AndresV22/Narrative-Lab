import { revealEditorCaret } from './editor-paginate.js';

export function bindWritingModes(host, toolbar) {
  const card = host.closest('.nl-editor-card');
  if (!card) return () => {};
  const desk = card.querySelector('[data-nl-editor-desk]');
  const controls = card.querySelector('[data-writing-controls]');
  const abort = new AbortController();
  const options = { signal: abort.signal };
  const choices = toolbar.querySelectorAll('[data-tools-show]');
  for (const button of choices) {
    button.addEventListener('mousedown', (event) => event.preventDefault(), options);
    button.addEventListener('click', () => {
      toolbar.dataset.activeTools = button.dataset.toolsShow;
      for (const item of choices) item.setAttribute('aria-pressed', String(item === button));
    }, options);
  }
  let frame;
  function center() {
    if (!desk.classList.contains('nl-typewriter') || frame) return;
    frame = requestAnimationFrame(() => {
      frame = null;
      if (desk.classList.contains('nl-typewriter')) revealEditorCaret(host);
    });
  }
  function apply(mode, enabled) {
    controls
      .querySelector('[data-writing-mode="' + mode + '"]')
      .setAttribute('aria-pressed', String(enabled));
    if (mode === 'focus') {
      card.classList.toggle('nl-focus', enabled);
      toolbar.hidden = enabled;
    } else {
      desk.classList.toggle('nl-' + mode, enabled);
    }
    center();
  }
  for (const button of controls.querySelectorAll('[data-writing-mode]')) {
    const mode = button.dataset.writingMode;
    apply(mode, mode !== 'focus' && localStorage.getItem('nl_mode_' + mode) === '1');
    button.addEventListener('mousedown', (e) => e.preventDefault(), options);
    button.addEventListener(
      'click',
      () => {
        const enabled = button.getAttribute('aria-pressed') !== 'true';
        apply(mode, enabled);
        if (mode !== 'focus') localStorage.setItem('nl_mode_' + mode, enabled ? '1' : '0');
        host.focus({ preventScroll: true });
      },
      options
    );
  }
  document.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Escape' && !document.querySelector('dialog[open]')) apply('focus', false);
    },
    options
  );
  host.addEventListener('input', center, options);
  host.addEventListener('keyup', center, options);
  host.addEventListener('mouseup', center, options);
  return () => {
    abort.abort();
    cancelAnimationFrame(frame);
  };
}
