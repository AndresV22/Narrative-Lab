import { esc, select, ic } from './shared.js';
import { label } from '../../domain/series.js';
import { sourceKinds } from '../../domain/saga.js';
export const num = (i) => String(i + 1).padStart(2, '0');
export const bookLabel = (i) => `<span class="eyebrow">Libro ${num(i)}</span>`;
export const hint = (t) => `<div class="info">${ic('circle-info')}<span>${esc(t)}</span></div>`;
export const choice = (k, t, opts, val = '') =>
  `<label class="field">${esc(t)}${select(k, opts, val, t)}</label>`;
export const line = (t, p) =>
  `<div class="line"><div class="grow"><h3>${esc(t)}</h3><p>${esc(p)}</p></div></div>`;
export function sources(b) {
  const items = [];
  for (const [kind, key] of Object.entries(sourceKinds)) {
    if (kind === 'scene') continue;
    for (const item of b[key] || []) {
      const ref = { kind, bookId: b.id, id: item.id };
      items.push({ ref, item, label: label(kind, item) });
      if (kind === 'chapter')
        for (const sc of item.scenes || [])
          items.push({
            item: sc,
            ref: { kind: 'scene', bookId: b.id, id: sc.id, chapterId: item.id },
            label: item.title + ' · ' + sc.title,
          });
    }
  }
  return items;
}
export function pointInput(ctx, key, title, at, optional = false, real = false) {
  const list = [];
  for (const slot of ctx.slots) {
    const b = ctx.bookOf(slot);
    if (real && !b) continue;
    const base = { slotId: slot.id };
    list.push({ point: base, title: ctx.name(slot) });
    if (b)
      for (const x of sources(b))
        list.push({
          point: { ...base, source: { ...x.ref, label: x.label } },
          title: ctx.name(slot) + ' · ' + x.label,
        });
  }
  if (at?.source?.detached)
    list.push({ point: at, title: 'Referencia anterior · ' + at.source.label });
  const selected = at
    ? list.findIndex(
        ({ point: p }) =>
          at.slotId === p.slotId &&
          at.source?.kind === p.source?.kind &&
          at.source?.id === p.source?.id &&
          at.source?.chapterId === p.source?.chapterId
      )
    : -1;
  const options = Object.fromEntries(list.map((o, i) => ['p' + i, o.title]));
  const html = choice(
    key,
    title,
    optional ? { '': 'Sin asignar', ...options } : options,
    selected < 0 ? '' : 'p' + selected
  );
  return {
    html,
    get: (v) => list[Number(v[key]?.slice(1) || (v[key] === 'p0' ? '0' : '-1'))]?.point,
  };
}
export function sourceText(ctx, point) {
  if (!point) return 'Sin asignar';
  const slot = ctx.slots.find((v) => v.id === point.slotId);
  return [ctx.name(slot), point.source?.label, point.source?.detached ? 'Origen separado' : '']
    .filter(Boolean)
    .join(' · ');
}
