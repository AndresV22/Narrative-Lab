/** Separadores accesibles también desde el teclado. */
export function bindPanelWidths({ sidebar, right }) {
  for (const [panel, key, label, direction, initial, min, max] of [
    [sidebar, 'sidebar', 'Ancho de navegación', 1, 256, 208, 360],
    [right, 'right', 'Ancho de progreso', -1, 320, 256, 420],
  ]) {
    const handle = document.createElement('div');
    handle.tabIndex = 0;
    handle.className = 'nl-divider nl-divider-' + key;
    handle.setAttribute('role', 'separator');
    handle.setAttribute('aria-label', label);
    handle.setAttribute('aria-orientation', 'vertical');
    handle.setAttribute('aria-valuemin', min);
    handle.setAttribute('aria-valuemax', max);
    handle.title = label + ' · Doble clic para restablecer';
    if (direction === 1) panel.after(handle);
    else panel.before(handle);
    const pref = 'nl_width_' + key;
    let width;
    function update(value) {
      width = Math.max(min, Math.min(max, value));
      panel.style.setProperty('--panel-width', width + 'px');
      handle.setAttribute('aria-valuenow', width);
    }
    function persist() {
      try {
        localStorage.setItem(pref, String(width));
      } catch {
        /* Solo durante esta sesión. */
      }
    }
    update(Number(localStorage.getItem(pref)) || initial);
    handle.ondblclick = () => {
      update(initial);
      persist();
    };
    handle.onkeydown = (e) => {
      if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
      e.preventDefault();
      update(width + direction * (e.key === 'ArrowRight' ? 8 : -8));
      persist();
    };
    handle.onpointerdown = (e) => {
      const start = e.clientX;
      const size = width;
      handle.setPointerCapture(e.pointerId);
      panel.style.transition = 'none';
      handle.onpointermove = (event) => update(size + direction * (event.clientX - start));
    };
    handle.onlostpointercapture = () => {
      handle.onpointermove = null;
      panel.style.removeProperty('transition');
      persist();
    };
  }
}
