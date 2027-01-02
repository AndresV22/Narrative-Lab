import { relationshipCards } from './relationships.js';
import { relTypeLabel } from '../relationship-labels.js';
import { normalizeSearch } from '../../core/utils.js';
import { native, kinds, key, ref, version, worldText } from './model.js';

export const labels = {
  ...kinds,
  character: 'Personaje',
  place: 'Lugar',
  rule: 'Regla',
  event: 'Suceso',
  object: 'Objeto',
  relationship: 'Relación',
  note: 'Nota',
};
export function directory(owner, w, books = []) {
  const cards = relationshipCards(owner, books);
  const extras = new Map(w.extensions.map((e) => [key(e.target), e]));
  const rows = w.entries.map((e) => ({
    ...e,
    r: ref(e.id),
    category: version(w, e)?.name || labels[e.kind],
  }));
  function add(kind, r, x) {
    if (kind === 'relationship' && !x.title) {
      const items = cards.get(r.id) || [];
      const first = items[0];
      const title = first?.title || 'Relación sin origen disponible';
      const category = first?.type || relTypeLabel(x.type, 'Relación');
      const summary = [first?.book, x.description || first?.description]
        .filter(Boolean)
        .join(' · ');
      rows.push({ tags: [], ...extras.get(key(r)), kind, r, title, category, summary, items });
      return;
    }
    const name = [x.name, x.paternalSurname, x.maternalSurname].filter(Boolean).join(' ');
    const title = name || x.title || x.label || x.type || labels[kind];
    const summary = worldText(x.description || x.summary || x.content || x.notes || '').slice(
      0,
      220
    );
    rows.push({ tags: [], ...extras.get(key(r)), kind, r, title, summary, category: labels[kind] });
  }
  if (owner.members) for (const e of owner.catalog) add(e.kind, ref(e.id, 'catalog'), e.common);
  else
    for (const [kind, prop] of Object.entries(native))
      for (const x of owner[prop] || []) add(kind, ref(x.id, kind), x);
  for (const ext of w.extensions)
    if (ext.detached && !rows.some((x) => key(x.r) === key(ext.target)))
      add(ext.target.kind, ext.target, { title: 'Ficha retirada' });
  return rows.map((e, i) => ({ ...e, i }));
}
export function matches(e, q, full = false) {
  return (
    !q ||
    normalizeSearch(
      [
        e.title,
        ...(e.aliases || []),
        ...(e.kind === 'term' ? e.details.variants : []),
        ...(full
          ? [
              e.summary,
              e.category,
              ...(e.items || []).flatMap((item) => [
                item.title,
                item.book,
                item.description,
                item.type,
              ]),
              ...e.tags,
              ...Object.values(e.values || {}).filter((v) => typeof v === 'string'),
            ]
          : []),
      ].join(' ')
    ).includes(normalizeSearch(q.trim()))
  );
}
export function connections(w, rows) {
  const all = [...w.links];
  const targets = new Set(rows.map((row) => key(row.r)));
  for (const e of rows) {
    const seen = new Set();
    for (const item of e.items || []) {
      for (const [to, label] of [
        [item.source, 'Origen'],
        [item.destination, 'Destino'],
      ]) {
        if (!to || !targets.has(key(to)) || seen.has(key(to))) continue;
        seen.add(key(to));
        all.push({ type: 'endpoint', from: e.r, to, label });
      }
    }
    for (const f of version(w, e)?.fields || []) {
      if (f.type === 'ref' && e.values[f.id])
        all.push({ type: 'field', from: e.r, to: e.values[f.id], label: f.label });
    }
  }
  return all;
}
export function occurrences(owner, w, books) {
  const links = new Map();
  if (owner.members) {
    for (const l of owner.links)
      links.set(
        JSON.stringify([l.local.bookId, key(ref(l.local.id, l.local.kind))]),
        ref(l.entryId, 'catalog')
      );
    for (const l of w.bindings)
      links.set(JSON.stringify([l.bookId, key(ref(l.localId))]), ref(l.entryId));
  }
  const result = [];
  for (const book of owner.members ? books : [owner]) {
    for (const mark of book.world?.mentions || []) {
      const target = owner.members
        ? links.get(JSON.stringify([book.id, key(mark.target)]))
        : mark.target;
      if (!target) continue;
      const ch = book.chapters.find(
        (c) => c.id === (mark.source.kind === 'scene' ? mark.source.chapterId : mark.source.id)
      );
      const item =
        mark.source.kind === 'chapter' ? ch : ch?.scenes.find((sc) => sc.id === mark.source.id);
      result.push({ mark, book, target, item, ch });
    }
  }
  return result;
}

// Solo se invoca en vista de autor. Se excluyen imágenes, ids y campos técnicos.
export function worldSearchRows(owner, books) {
  if (!owner.world) return [];
  const w = { entries: [], extensions: [], templates: [], ...owner.world };
  return directory(owner, w, books)
    .filter((e) => e.r.kind === 'entry' || e.aliases?.length)
    .map((e) => {
      const d = e.details || {};
      return {
        target: e.r,
        title: e.title,
        text: [
          e.category,
          e.summary,
          ...e.tags,
          ...(e.aliases || []),
          ...(d.variants || []),
          d.example,
          d.translation,
          d.pronunciation,
          d.grammar,
          d.traits,
          d.behavior,
          ...(d.rules || []).map((r) => r.name),
        ]
          .filter(Boolean)
          .join(' · '),
      };
    });
}
