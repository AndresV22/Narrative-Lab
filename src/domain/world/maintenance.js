import { mapRefs } from './atlas.js';

// Las fichas existentes conservan el diseño con que se guardaron.
export function retireTemplate(w, t) {
  const used = [...w.entries, ...w.extensions].some((x) => x.templateId === t.id);
  if (!used && t.kind === 'custom') {
    w.templates = w.templates.filter((x) => x.id !== t.id);
  } else {
    if (!w.templates.includes(t)) w.templates.push(t);
    t.retired = true;
  }
}
export function removeCard(w, id, owner, series = []) {
  const match = (r) => r?.kind === 'entry' && r.id === id;
  const blocked = new Set();
  for (const x of [...w.entries, ...w.extensions]) {
    if (x.id === id) continue;
    if (x.measure?.baseId === id) blocked.add(x.title);
    mapRefs(structuredClone([x.details, x.values]), (r) => {
      if (match(r)) blocked.add(x.title || 'Campos de otra ficha');
      return r;
    });
  }
  if (
    w.bindings?.some((b) => b.entryId === id) ||
    series.some((s) => s.world?.bindings?.some((b) => b.bookId === owner.id && b.localId === id))
  )
    blocked.add('Compartir fichas');
  if (blocked.size) throw Error('Reasigna o desvincula antes: ' + [...blocked].join(' · '));
  w.entries = w.entries.filter((x) => x.id !== id);
  w.links = w.links.filter((l) => !match(l.from) && !match(l.to));
  for (const m of w.mentions || []) if (match(m.target)) m.state = 'detached';
}
export function templatePicture(w, row) {
  const current = w.templates
    .filter((x) => x.id === row.templateId)
    .sort((x, y) => y.revision - x.revision)[0];
  return current?.picture;
}
