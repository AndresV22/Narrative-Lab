import {
  renderRightPanel,
  applyRightPanelLayout,
  updateHeaderBookToolsVisibility,
} from '../ui-shell.js';

/**
 * @param {HTMLElement} main
 * @param {string} field
 */
export function gv(main, field) {
  const el = main.querySelector(`[data-f="${field}"]`);
  return el && 'value' in el ? String(/** @type {HTMLInputElement} */ (el).value) : '';
}

/**
 * Repinta el panel derecho y sincroniza ancho / visibilidad del header con el libro y la vista.
 * @param {import('../../app.js').App} app
 */
export function rerenderRightPanelChrome(app) {
  renderRightPanel(app);
  applyRightPanelLayout(app);
  updateHeaderBookToolsVisibility(app);
}
