import { uuid } from '../core/utils.js';

const lists = ['slots', 'arcs', 'reveals', 'threads', 'facts', 'exceptions', 'readerEntries'];
export const predicates = {
  age: 'Edad',
  state: 'Estado de personaje',
  heldBy: 'Posesión exclusiva',
  learn: 'Aprendizaje',
  use: 'Uso de conocimiento',
  location: 'Ubicación',
  relation: 'Relación',
  rule: 'Regla vigente',
  action: 'Acción observada',
};
export const subjectKinds = {
  age: 'character',
  state: 'character',
  heldBy: 'object',
  learn: 'character',
  use: 'character',
  location: 'character',
  relation: 'relationship',
  rule: 'rule',
  action: 'rule',
};
export const threadKinds = {
  clue: 'Pista',
  secret: 'Secreto',
  prophecy: 'Profecía',
  promise: 'Promesa',
};
export const statuses = { open: 'Abierto', active: 'En curso', resolved: 'Resuelto' };
export const workKey = (w) => w.kind + ':' + w.id;
export const sourceKinds = {
  chapter: 'chapters',
  scene: 'scenes',
  character: 'characters',
  place: 'places',
  object: 'storyObjects',
  relationship: 'relationships',
  event: 'events',
  rule: 'rules',
  note: 'notes',
};

function check(ok, detail = 'Revisa los datos y las referencias de la saga.') {
  if (!ok) throw new Error(detail);
}
const text = (x) => typeof x === 'string' && !!x.trim();
function unique(rows) {
  check(Array.isArray(rows) && rows.every((x) => text(x.id)));
  const ids = new Set(rows.map((x) => x.id));
  check(ids.size === rows.length, 'Identificadores repetidos en la saga.');
  return ids;
}
export function sourceItem(book, ref) {
  if (!book || book.id !== ref.bookId || !Object.hasOwn(sourceKinds, ref.kind)) return;
  const owner = ref.kind === 'scene' ? book.chapters.find((c) => c.id === ref.chapterId) : book;
  return owner?.[sourceKinds[ref.kind]]?.find((i) => i.id === ref.id);
}
// Esta proyección no modifica la serie al abrirla. Los nuevos lugares se guardan al confirmar.
export function draftPlan(s) {
  const plan = structuredClone(s.saga || { premise: '' });
  for (const k of lists) plan[k] ??= [];
  for (const bookId of s.orders.publication)
    if (!plan.slots.some((v) => v.bookId === bookId))
      plan.slots.push({ id: uuid(), bookId, objective: '' });
  return plan;
}
export function orderedSlots(s, plan) {
  const byBook = new Map(plan.slots.map((v) => [v.bookId, v]));
  const result = s.orders.publication.map((id) => byBook.get(id)).filter(Boolean);
  const pending = plan.slots.filter((v) => v.bookId === null);
  const after = new Map();
  for (const v of pending) {
    const key = v.afterSlotId || '';
    if (!after.has(key)) after.set(key, []);
    after.get(key).push(v);
  }
  const stack = [...result, ...(after.get('') || [])].reverse(),
    out = [];
  while (stack.length) {
    const v = stack.pop();
    out.push(v);
    stack.push(...[...(after.get(v.id) || [])].reverse());
  }
  check(
    out.length === plan.slots.length,
    'Hay una entrega repetida, ausente o circular en el plan.'
  );
  return out;
}
export function points(plan) {
  return [
    ...plan.arcs.flatMap((a) => a.beats),
    ...plan.reveals.map((r) => r.at),
    ...plan.threads.flatMap((t) => [
      t.origin,
      t.intended,
      t.resolution?.at,
      ...(t.history || []).map((r) => r.at),
    ]),
    ...plan.facts.map((f) => f.at),
  ].filter(Boolean);
}
export function validatePlan(s, books) {
  if (s.saga === undefined) return;
  const p = s.saga;
  check(p && typeof p === 'object' && !Array.isArray(p));
  for (const k of lists) {
    if (p[k] === undefined) p[k] = [];
    unique(p[k]);
  }
  const slots = new Map(p.slots.map((v) => [v.id, v])),
    entries = new Map(s.catalog.map((e) => [e.id, e.kind])),
    members = new Set(s.orders.publication);
  const bookMap = new Map(books.map((b) => [b.id, b]));
  for (const v of p.slots) check(v.bookId === null ? text(v.workingTitle) : members.has(v.bookId));
  orderedSlots(s, p);
  const checkEntries = (x) =>
    check(Array.isArray(x.entryIds ?? []) && (x.entryIds || []).every((id) => entries.has(id)));
  for (const a of p.arcs) {
    check(text(a.title));
    unique(a.beats);
    checkEntries(a);
  }
  for (const t of p.threads) {
    check(
      text(t.title) &&
        Object.hasOwn(threadKinds, t.kind) &&
        Object.hasOwn(statuses, t.status) &&
        t.origin
    );
    checkEntries(t);
    check(!t.history || (Array.isArray(t.history) && t.history.every((h) => h.at)));
    if (t.status === 'resolved')
      check(
        slots.get(t.resolution?.at?.slotId)?.bookId && text(t.resolution.text),
        'Indica el libro real y el desenlace del cabo.'
      );
  }
  for (const r of p.reveals)
    check(
      text(r.title) &&
        r.at &&
        (!r.arcId || p.arcs.some((a) => a.id === r.arcId)) &&
        (!r.threadId || p.threads.some((t) => t.id === r.threadId))
    );
  for (const f of p.facts) {
    check(
      f.at &&
        Object.hasOwn(predicates, f.predicate) &&
        entries.get(f.subjectEntryId) === subjectKinds[f.predicate] &&
        text(f.value)
    );
    if (['learn', 'use'].includes(f.predicate)) check(p.reveals.some((r) => r.id === f.value));
    if (f.predicate === 'heldBy') check(entries.get(f.value) === 'character');
    if (f.predicate === 'location') check(entries.get(f.value) === 'place');
  }
  for (const x of points(p)) {
    const slot = slots.get(x.slotId);
    check(slot);
    if (x.source && !x.source.detached)
      check(
        x.source.bookId === slot.bookId && sourceItem(bookMap.get(slot.bookId), x.source),
        'El origen no corresponde a la entrega.'
      );
  }
  for (const e of p.exceptions)
    check(
      text(e.reason) && text(e.ruleId) && Array.isArray(e.evidenceRefs) && text(e.evidenceRevision)
    );
  for (const r of p.readerEntries) {
    const { target: t } = r;
    check(text(r.title) && text(r.text) && text(r.sourceRevision) && text(r.field) && t);
    check(!r.through || Array.isArray(r.through));
    if (r.detached) continue;
    check(members.has(r.visibleFromBookId));
    if (t.kind === 'entry') check(entries.has(t.id));
    else if (t.kind === 'slot') check(slots.has(t.id));
    else if (t.kind === 'thread') check(p.threads.some((x) => x.id === t.id));
    else if (t.kind !== 'premise')
      check(members.has(t.bookId) && sourceItem(bookMap.get(t.bookId), t));
  }
}
export function detachSources(s, books, id) {
  const p = s.saga;
  if (!p) return;
  const map = new Map(books.map((b) => [b.id, b]));
  const gone = (r) => (id ? r.bookId === id : !sourceItem(map.get(r.bookId), r));
  for (const at of points(p)) if (at.source && gone(at.source)) at.source.detached = true;
  for (const r of p.readerEntries)
    if ((id && r.visibleFromBookId === id) || (r.target.bookId && gone(r.target)))
      r.detached = true;
  if (!id) return;
  const slot = p.slots.find((v) => v.bookId === id);
  if (!slot) return;
  slot.bookId = null;
  slot.workingTitle = map.get(id)?.name || 'Entrega separada';
  for (const t of p.threads)
    if (t.resolution?.at.slotId === slot.id) {
      (t.history ??= []).push(t.resolution);
      delete t.resolution;
      t.status = 'active';
    }
}
export function remapPlan(p, replace) {
  if (!p) return;
  for (const v of p.slots) if (v.bookId) v.bookId = replace(v.bookId);
  for (const x of points(p)) if (x.source) x.source.bookId = replace(x.source.bookId);
  for (const r of p.readerEntries) {
    r.visibleFromBookId = replace(r.visibleFromBookId);
    if (r.through) r.through = r.through.map(replace);
    if (r.target.bookId) r.target.bookId = replace(r.target.bookId);
  }
}
export function linkEntries(s, from, to, universes = []) {
  const p = s.saga;
  if (p) {
    for (const r of [...p.arcs, ...p.threads])
      if (r.entryIds) r.entryIds = [...new Set(r.entryIds.map((id) => (id === from ? to : id)))];
    for (const f of p.facts) {
      if (f.subjectEntryId === from) f.subjectEntryId = to;
      if (['heldBy', 'location'].includes(f.predicate) && f.value === from) f.value = to;
    }
    for (const r of p.readerEntries)
      if (r.target.kind === 'entry' && r.target.id === from) {
        r.target.id = to;
        r.detached = true;
      }
  }
  for (const u of universes)
    for (const i of u.identities)
      for (const r of i.refs) if (r.work === 'series:' + s.id && r.entryId === from) r.entryId = to;
}
export function validateUniverses(list, series, books) {
  unique(list);
  const available = new Map(series.map((s) => ['series:' + s.id, s]));
  const used = new Set(series.flatMap((s) => s.orders.publication));
  for (const b of books) if (!used.has(b.id)) available.set('book:' + b.id, b);
  for (const u of list) {
    check(text(u.name) && Array.isArray(u.works));
    unique(u.connections);
    unique(u.identities);
    const works = new Set(u.works.map((w) => workKey(w)));
    check(
      works.size === u.works.length &&
        u.works.every(
          (w) => ['book', 'series'].includes(w.kind) && text(w.id) && available.has(workKey(w))
        ),
      'Revisa las obras independientes y series del universo.'
    );
    const edges = new Set(),
      parent = new Map();
    for (const c of u.connections) {
      check(
        works.has(c.from) &&
          works.has(c.to) &&
          c.from !== c.to &&
          ['spinOffOf', 'sharedWorld'].includes(c.kind)
      );
      const pair = JSON.stringify([c.from, c.to].sort());
      check(!edges.has(pair), 'Estas obras ya están conectadas.');
      edges.add(pair);
      if (c.kind === 'spinOffOf') {
        check(!parent.has(c.from), 'La obra ya tiene un origen.');
        parent.set(c.from, c.to);
      }
    }
    for (const start of parent.keys()) {
      let x = start;
      const seen = new Set();
      while (parent.has(x)) {
        check(!seen.has(x), 'Una obra no puede derivar de sí misma.');
        seen.add(x);
        x = parent.get(x);
      }
    }
    for (const i of u.identities) {
      check(
        text(i.label) &&
          Object.hasOwn(sourceKinds, i.kind) &&
          Array.isArray(i.refs) &&
          new Set(i.refs.map((r) => r.work)).size >= 2
      );
      for (const r of i.refs) {
        check(works.has(r.work));
        const w = available.get(r.work);
        if (r.detached === true) continue;
        check(
          r.work.startsWith('series:')
            ? w.catalog.some((e) => e.id === r.entryId && e.kind === i.kind)
            : w[sourceKinds[i.kind]]?.some((e) => e.id === r.entryId)
        );
      }
    }
  }
  return list;
}
export function unlinkWork(u, key) {
  u.works = u.works.filter((w) => workKey(w) !== key);
  u.connections = u.connections.filter((c) => c.from !== key && c.to !== key);
  for (const i of u.identities) i.refs = i.refs.filter((r) => r.work !== key);
  u.identities = u.identities.filter((i) => new Set(i.refs.map((r) => r.work)).size >= 2);
}
export function remapUniverse(u, books, series) {
  const keys = new Map();
  for (const w of u.works) {
    const old = workKey(w);
    w.id = (w.kind === 'book' ? books : series).get(w.id) ?? w.id;
    keys.set(old, workKey(w));
  }
  for (const c of u.connections) {
    c.from = keys.get(c.from);
    c.to = keys.get(c.to);
  }
  for (const i of u.identities) for (const r of i.refs) r.work = keys.get(r.work);
}

// Conservar la referencia histórica si desaparece una ficha independiente.
export function snapshotUniverses(ws) {
  const list = structuredClone(ws.universes || []);
  if (!list.length) return list;
  const books = new Map(ws.books.map((b) => ['book:' + b.id, b]));
  for (const u of list)
    for (const identity of u.identities)
      for (const r of identity.refs) {
        const book = books.get(r.work);
        if (book && !book[sourceKinds[identity.kind]]?.some((item) => item.id === r.entryId))
          r.detached = true;
      }
  return list;
}
