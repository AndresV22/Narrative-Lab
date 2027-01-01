import { sortByOrder } from '../core/utils.js';
import { sourceItem } from './saga.js';

export function targetKey(t) {
  return JSON.stringify([t.kind, t.id, t.bookId, t.chapterId]);
}
// Las versiones son redacciones independientes. La huella solo detecta cambios de la fuente.
function revision(value) {
  const text = JSON.stringify(value);
  let hash = 0;
  for (let i = 0; i < text.length; i++) hash = (Math.imul(hash, 31) + text.charCodeAt(i)) | 0;
  return text.length + '-' + hash;
}
export function readerSource(s, plan, books, t) {
  if (t.kind === 'premise') return [plan.title, plan.premise];
  if (t.kind === 'entry') return s.catalog.find((e) => e.id === t.id)?.common;
  if (t.kind === 'slot') return plan.slots.find((v) => v.id === t.id)?.objective;
  if (t.kind === 'thread') {
    const row = plan.threads.find((v) => v.id === t.id);
    if (row) return [row.title, row.setup, row.payoff, row.resolution?.text];
    return;
  }
  const book = books.find((b) => b.id === t.bookId);
  const item = sourceItem(book, t);
  if (item) return [item.title, item.content];
}
export function approval(ctx, target, visibleFromBookId) {
  const { s, plan, books } = ctx;
  const order = s.orders.publication;
  const pos = order.indexOf(visibleFromBookId);
  const slot =
    target.kind === 'slot'
      ? plan.slots.find((v) => v.id === target.id)
      : target.kind === 'thread'
        ? plan.slots.find(
            (v) => v.id === plan.threads.find((t) => t.id === target.id)?.origin.slotId
          )
        : null;
  const bookId = slot ? slot.bookId : target.bookId;
  const value = readerSource(s, plan, books, target);
  if (
    pos < 0 ||
    value === undefined ||
    (slot && !bookId) ||
    (bookId && (!order.includes(bookId) || order.indexOf(bookId) > pos))
  )
    return null;
  return { sourceRevision: revision(value), through: order.slice(0, pos + 1) };
}
export function currentApproval(ctx, r) {
  if (r.detached) return false;
  const current = approval(ctx, r.target, r.visibleFromBookId);
  return (
    !!current &&
    current.sourceRevision === r.sourceRevision &&
    JSON.stringify(current.through) === JSON.stringify(r.through)
  );
}
// Solo se entrega a los consumidores una lista de campos permitidos.
export function readerProjection(ctx, cut) {
  const order = ctx.s.orders.publication;
  const n = order.indexOf(cut) + 1;
  if (!n) return { books: [], entries: [] };
  const versions = new Map();
  for (const r of ctx.plan.readerEntries) {
    const index = order.indexOf(r.visibleFromBookId);
    if (index < 0 || index >= n || r.detached) continue;
    const key = JSON.stringify([targetKey(r.target), r.field]);
    if (!versions.has(key) || versions.get(key).index <= index) versions.set(key, { r, index });
  }
  const entries = [];
  const positions = new Map();
  for (const b of ctx.books || [])
    for (const ch of sortByOrder(b.chapters, 'order')) {
      positions.set(targetKey({ bookId: b.id, id: ch.id, kind: 'chapter' }), positions.size);
      for (const sc of sortByOrder(ch.scenes, 'order'))
        positions.set(
          targetKey({ bookId: b.id, chapterId: ch.id, id: sc.id, kind: 'scene' }),
          positions.size
        );
    }
  for (const { r, index } of versions.values()) {
    if (!currentApproval(ctx, r)) continue;
    const t = r.target,
      slot = t.kind === 'slot' && ctx.plan.slots.find((v) => v.id === t.id);
    const kind = t.kind === 'entry' ? ctx.s.catalog.find((e) => e.id === t.id)?.kind : t.kind;
    const sourceIndex = order.indexOf(t.bookId || slot?.bookId);
    entries.push({
      kind,
      order: positions.get(targetKey(t)) ?? 0,
      title: r.title,
      text: r.text,
      index,
      book: sourceIndex >= 0 ? sourceIndex : index,
      date: kind === 'event' ? r.date || '' : '',
    });
  }
  const books = order.slice(0, n).map((id, i) => ({ name: 'Libro ' + (i + 1), index: i }));
  return { entries: entries.sort((a, b) => a.index - b.index), books };
}
