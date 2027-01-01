import { escapeHtml } from '../../core/utils.js';
import { safePicture } from '../../domain/story-records.js';
import { art } from './coast.js';
import '../../styles/series.css';

export const esc = (v) =>
  escapeHtml(String(v ?? ''))
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
export const ic = (n) => (n ? `<i aria-hidden="true" class="ic fa-solid fa-${n}"></i>` : '');
export const btn = (text, action, i = '', c = '') =>
  `<button type="button" class="${c}" data-sg="${esc(action)}">${ic(i)}${esc(text)}</button>`;
export const icon = (i, a, t, disabled = false) =>
  `<button type="button" class="icon" data-sg="${esc(a)}" title="${esc(t)}" aria-label="${esc(t)}" ${disabled ? 'disabled' : ''}>${ic(i)}</button>`;
export const tag = (t, i = '') => `<span class="tag">${ic(i)}${esc(t)}</span>`;
export const title = (t, sub = '', right = '') =>
  `<div class="between mb"><div><h1>${esc(t)}</h1><p>${esc(sub)}</p></div>${right}</div>`;
export const select = (name, options, current, caption) =>
  `<select name="${name}" aria-label="${esc(caption)}">${Object.entries(options)
    .map(
      ([k, v]) => `<option value="${esc(k)}" ${k === current ? 'selected' : ''}>${esc(v)}</option>`
    )
    .join('')}</select>`;
export const seg = (list, active, key, c = 'seg') =>
  `<div class="${c}">${Object.entries(list)
    .map(([k, t]) => btn(t, key + ':' + k, '', k === active ? 'active' : ''))
    .join('')}</div>`;
export const tbl = (head, body) =>
  `<div class="panel table"><table><thead><tr>${head.map((t) => `<th>${t}</th>`).join('')}</tr></thead><tbody>${body.map((row) => `<tr>${row.map((x) => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
export const field = (name, t, v = '', required = false, area = false) =>
  `<label class="field">${esc(t)}${area ? `<textarea name="${name}" ${required ? 'required' : ''}>${esc(v)}</textarea>` : `<input name="${name}" value="${esc(v)}" ${required ? 'required' : ''}>`}</label>`;
const cloth = ['#154448', '#643744', '#273859', '#74512f'];
export function cover(b, i = 0, c = '') {
  return `<div class="cover ${c}" style="--cloth:${cloth[i % 4]}">${safePicture(b.coverImageDataUrl) ? `<img class="custom" alt="" src="${esc(b.coverImageDataUrl)}">` : art(i) + `<div>${esc(b.name)}<span>${esc(b.author)}</span></div>`}</div>`;
}
export function hero(s, buttons, library = false) {
  return `<div class="hero">${safePicture(s.coverImageDataUrl) ? `<img class="art custom" alt="" src="${esc(s.coverImageDataUrl)}">` : art(0, true)}<div class="eyebrow">${library ? 'Serie · ' + s.members.length + (s.members.length === 1 ? ' entrega' : ' entregas') : esc([s.category || 'Serie', s.status].join(' · '))}</div><h1>${esc(s.name)}</h1><p>${esc(library ? s.author : s.description || s.author)}</p><div class="row">${buttons}</div></div>`;
}
export function dialog(t, body, cta, save) {
  const d = document.createElement('dialog');
  d.className = 'rn-series';
  d.setAttribute('aria-label', t);
  d.innerHTML = `<div class="between mb"><h2>${esc(t)}</h2><button type="button" data-close aria-label="Cerrar">${ic('xmark')}</button></div><form class="stack">${body}<p class="error" role="alert" hidden></p>${cta ? `<div class="foot"><button type="button" data-close>Cancelar</button><button type="submit" class="main">${esc(cta)}</button></div>` : ''}</form>`;
  const form = d.querySelector('form');
  d.querySelectorAll('[data-close]').forEach((b) => (b.onclick = () => d.close()));
  d.onclose = () => d.remove();
  form.onsubmit = async (e) => {
    e.preventDefault();
    if (!save) return;
    const values = Object.fromEntries(new FormData(form));
    for (const [k, v] of Object.entries(values))
      if (typeof v === 'string') {
        values[k] = v.trim();
        if (form.elements.namedItem(k)?.required && !values[k]) {
          form.elements.namedItem(k).focus();
          return;
        }
      }
    const submit = e.submitter || form.querySelector('[type=submit]');
    submit.disabled = true;
    try {
      if ((await save(values, form)) !== false) d.close();
    } catch (err) {
      const p = d.querySelector('[role=alert]');
      p.hidden = false;
      p.textContent = err.message;
    } finally {
      submit.disabled = false;
    }
  };
  document.body.append(d);
  d.showModal();
  return d;
}
export function bind(root, fn) {
  root
    .querySelectorAll('[data-sg]')
    .forEach((b) => (b.onclick = () => fn(...b.dataset.sg.split(':'))));
}
export function enter(app, s, page = 'home', extra = {}) {
  app.disposeEditor();
  app.state.bookId = null;
  const cut =
    app.state.view === 'series' && app.state.series?.id === s.id ? app.state.series.cut : undefined;
  app.state.series = { id: s.id, page, cut, ...extra };
  app.setView('series');
  app.els.main.scrollTop = 0;
}
export function saveSeries(app, s, page, extra) {
  s.updatedAt = new Date().toISOString();
  app.persist();
  enter(app, s, page, extra);
}
export function currentSeries(app) {
  return (
    app.state.view === 'series' && app.workspace.series?.find((s) => s.id === app.state.series?.id)
  );
}
