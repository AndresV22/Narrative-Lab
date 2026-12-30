import { continuity } from '../narrative/continuity.js';
const key = 'nl-continuity-alerts';
export function alertsEnabled() {
  return localStorage.getItem(key) !== 'off';
}
export function toggleAlerts(enabled) {
  localStorage.setItem(key, enabled ? 'on' : 'off');
}

// Recalcular al guardar la ficha, nunca por cada tecla del manuscrito.
export function bindAlerts(bar, host, app, book, chapter, scene) {
  if (!alertsEnabled()) return;
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.dataset.alerts = '';
  const list = document.createElement('div');
  list.className = 'nl-alerts';
  list.hidden = true;
  bar.append(toggle, list);
  const expand = (enabled) => {
    list.hidden = !enabled;
    toggle.setAttribute('aria-expanded', String(enabled));
  };
  toggle.onclick = () => expand(list.hidden);
  function refresh() {
    const pending = continuity(book).filter(
      (i) => !i.decision && i.refs.some((r) => (scene ? r.scene === scene : r.chapter === chapter))
    );
    toggle.textContent = 'Continuidad · ' + pending.length;
    list.replaceChildren();
    for (const issue of pending) {
      const line = document.createElement('p');
      line.textContent =
        issue.level +
        ' · ' +
        issue.message +
        ' ' +
        issue.refs.map((r) => r.scene.title).join(' / ');
      list.append(line);
    }
    if (!pending.length) list.append('Sin avisos pendientes en este fragmento. ');
    const open = document.createElement('button');
    open.textContent = 'Revisar continuidad';
    open.onclick = () => app.setView('continuity');
    const hide = document.createElement('button');
    hide.textContent = 'Desactivar avisos';
    hide.onclick = () => {
      toggleAlerts(false);
      list.remove();
      toggle.remove();
    };
    list.append(open, hide);
  }
  expand(false);
  refresh();
  host.addEventListener('scene-card-saved', refresh);
}
