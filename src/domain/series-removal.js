import { points } from './saga.js';
import { validateSeries } from './series.js';

export function removePlanItem(plan, key, row) {
  const inUse = () => {
    throw Error(
      'Reasigna primero los hitos, cabos, revelaciones o hechos que dependen de esta entrada.'
    );
  };
  if (!row || !plan[key].includes(row)) throw Error('La entrada ya no está disponible.');
  const id = row.id;
  if (key === 'slots' && (row.bookId || points(plan).some((p) => p.slotId === id))) inUse();
  if (
    key === 'reveals' &&
    plan.facts.some((f) => ['learn', 'use'].includes(f.predicate) && f.value === id)
  )
    inUse();
  if (key === 'slots')
    for (const slot of plan.slots)
      if (slot.afterSlotId === id) slot.afterSlotId = row.afterSlotId || '';
  for (const reveal of plan.reveals) {
    if (key === 'arcs' && reveal.arcId === id) reveal.arcId = '';
    if (key === 'threads' && reveal.threadId === id) reveal.threadId = '';
  }
  const kind = { threads: 'thread', slots: 'slot' }[key];
  if (kind)
    for (const entry of plan.readerEntries)
      if (entry.target.kind === kind && entry.target.id === id) entry.detached = true;
  plan[key].splice(plan[key].indexOf(row), 1);
}

// Se valida una copia antes de retirar la ficha. Los libros no se modifican.
export function removeCatalogItem({ s, books, universes }, id) {
  const next = structuredClone(s);
  const links = next.links.filter((l) => l.entryId === id);
  if (links.some((l) => s.members.some((m) => m.bookId === l.local.bookId && m.protected)))
    throw Error('Hay una participación protegida.');
  if (
    universes?.some((u) =>
      u.identities.some((i) => i.refs.some((r) => r.work === 'series:' + s.id && r.entryId === id))
    )
  )
    throw Error('Desvincula antes esta ficha del universo.');
  next.catalog = next.catalog.filter((e) => e.id !== id);
  next.links = next.links.filter((l) => l.entryId !== id);
  next.excludedRefs.push(...links.map((l) => l.local));
  for (const r of next.excludedRefs) if (r.entryId === id) delete r.entryId;
  next.distinct = next.distinct?.filter((pair) => !pair.includes(id)) || [];
  next.narrativeOrder = next.narrativeOrder.filter((x) => x !== id);
  for (const r of next.saga?.readerEntries || [])
    if (r.target.kind === 'entry' && r.target.id === id) r.detached = true;
  try {
    validateSeries([next], books);
  } catch {
    throw Error(
      'La ficha está en uso. Revisa sus vínculos en la enciclopedia, el plan, los hechos y la línea de tiempo.'
    );
  }
  Object.assign(s, next);
}
