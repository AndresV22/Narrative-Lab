import { uuid, stripHtml } from '../../core/utils.js';
import { blank, populated } from './model.js';

export const clean = (text) => text.replaceAll('\u200b', '');
export const sameSource = (m, s) => m.source.kind === s.kind && m.source.id === s.id;
export function mentionQuery(prefix) {
  return /(?:^|[\s(¿¡«“"'—])@([\p{L}\p{M}\p{N}_-]+)$/u.exec(prefix)?.[1];
}
function context(m, text) {
  m.before = text.slice(Math.max(0, m.start - 16), m.start);
  m.after = text.slice(m.end, m.end + 16);
}
// Solo se desplazan referencias inequívocas. Una edición dentro del nombre exige revisión.
export function reanchor(mark, before, after, cut) {
  const m = { ...mark };
  if (m.state !== 'active') return m;
  if (before.slice(m.start, m.end) !== m.text) return { ...m, state: 'review' };
  const { start, end, delta } = cut;
  if (end <= m.start) {
    m.start += delta;
    m.end += delta;
  } else if (start < m.end) return { ...m, state: 'review' };
  if (after.slice(m.start, m.end) !== m.text) return { ...m, state: 'review' };
  context(m, after);
  return m;
}
function diff(a, b, at) {
  let start = 0,
    suffix = 0;
  const n = Math.min(a.length, b.length);
  while (start < n && a[start] === b[start] && start !== at) start++;
  while (suffix < n - start && a[a.length - suffix - 1] === b[b.length - suffix - 1]) suffix++;
  return { start, end: a.length - suffix, delta: b.length - a.length };
}
export function adjustMentions(book, source, oldHtml, html, pending, at) {
  const prior = book.world?.mentions?.filter((m) => sameSource(m, source)) || [];
  if (!prior.length && !pending) return;
  const before = clean(stripHtml(oldHtml)),
    after = clean(stripHtml(html));
  if (before === after && !pending) return;
  const cut = diff(before, after, at);
  const next = prior.map((m) => reanchor(m, before, after, cut));
  if (pending) {
    const m = { ...pending, source, id: uuid(), state: 'active' };
    if (after.slice(m.start, m.end) === m.text) {
      context(m, after);
      next.push(m);
    }
  }
  function set(marks) {
    book.world ??= blank(false);
    book.world.mentions = [
      ...(book.world.mentions || []).filter((m) => !sameSource(m, source)),
      ...marks,
    ];
    if (!populated(book.world)) delete book.world;
  }
  set(next);
  return (direction) => set(direction < 0 ? prior : next);
}
export function transferMentions(book, from, to, mode, left, right) {
  const list = book.world?.mentions;
  if (!list?.length) return;
  const split = mode === 'split';
  const shift = split ? -left.length : mode === 'move' ? right.length - left.length : 0;
  for (const mark of [...list]) {
    if (!sameSource(mark, { kind: from.scenes ? 'chapter' : 'scene', id: from.id })) continue;
    if (split && mark.start < left.length) {
      if (mark.end > left.length) mark.state = 'review';
      else context(mark, left);
      continue;
    }
    const m = mode === 'copy' ? { ...mark, id: uuid() } : mark;
    if (mode === 'copy') list.push(m);
    m.source = to.scenes
      ? { kind: 'chapter', id: to.id }
      : { kind: 'scene', id: to.id, chapterId: mark.source.chapterId || from.id };
    m.start = Math.max(0, m.start + shift);
    m.end = m.start + m.text.length;
    if (right.slice(m.start, m.end) !== m.text) m.state = 'review';
    else context(m, right);
  }
}
