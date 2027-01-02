import { mapRefs, walkAtlas } from './atlas.js';
import { uuid } from '../../core/utils.js';
import { blank, draft, ref, version, validateWorld, key, targets, worldText } from './model.js';

// La revisión se prepara sin tocar el catálogo ni las entregas originales.
export function prepareShare(series, books, entryId, selected, replace = []) {
  const world = draft(series),
    entries = new Map(world.entries.map((e) => [e.id, e]));
  const updates = new Map(),
    report = [];
  for (const m of series.members) {
    const book = books.find((b) => b.id === m.bookId);
    if (!book || m.protected) continue;
    const bound = world.bindings.filter((b) => b.bookId === book.id);
    const current = bound.find((b) => b.entryId === entryId);
    if (!selected.includes(book.id)) {
      if (current) {
        world.bindings.splice(world.bindings.indexOf(current), 1);
        report.push({ book, text: 'Desvincular y conservar la copia local.' });
      }
      continue;
    }
    if (current && !replace.includes(book.id)) {
      report.push({ book, text: 'Conservar la versión local.', current });
      continue;
    }
    const w = draft(book),
      copies = new Map(),
      names = [];
    const local = (r) => {
      if (r.kind === 'entry') return ref(copy(r.id));
      const link = series.links.find((l) => l.entryId === r.id && l.local.bookId === book.id);
      if (!link)
        throw Error(
          'En ' +
            book.name +
            ' falta la ficha «' +
            (series.catalog.find((e) => e.id === r.id)?.common.name || 'del catálogo') +
            '». Vincúlala en Catálogo común antes de compartir.'
        );
      return ref(link.local.id, link.local.kind);
    };
    // Los marcadores también pueden apuntar a lugares del catálogo común.
    function withGeography(r) {
      const place = local(r);
      const geo = world.geography?.find((g) => key(g.place) === key(r));
      if (geo) {
        w.geography ??= [];
        if (!w.geography.some((g) => key(g.place) === key(place))) {
          const parent = geo.parent ? withGeography(geo.parent) : null;
          w.geography.push({ id: uuid(), place, parent });
        }
      }
      return place;
    }
    function copy(id) {
      if (copies.has(id)) return copies.get(id);
      const e = entries.get(id);
      let binding = bound.find((b) => b.entryId === id);
      if (binding && id !== entryId) return binding.localId;
      if (!binding) {
        binding = { id: uuid(), entryId: id, localId: uuid(), bookId: book.id };
        world.bindings.push(binding);
      }
      copies.set(id, binding.localId);
      const c = structuredClone(e);
      c.id = binding.localId;
      const old = w.entries.find((row) => row.id === c.id);
      names.push((old ? 'Sustituir la versión local de ' : 'Añadir ') + e.title);
      c.revision = old ? old.revision + 1 : 1;
      binding.acceptedRevision = e.revision;
      const t = version(world, e),
        existing = version(w, e);
      if (existing && JSON.stringify(existing) !== JSON.stringify(t)) {
        c.templateId = uuid();
        w.templates.push({ ...structuredClone(t), id: c.templateId });
      } else if (!existing) w.templates.push(structuredClone(t));
      for (const f of t.fields)
        if (f.type === 'ref' && c.values[f.id]) c.values[f.id] = local(c.values[f.id]);
      if (c.details) {
        mapRefs(c.details, withGeography);
        if (c.kind === 'atlasMap')
          names.push(
            'Mapa de ' + Math.ceil((c.details.imageDataUrl.length * 0.75) / 1024) + ' KiB'
          );
        if (c.details.calendarId) {
          const cal = series.calendars.find((v) => v.id === c.details.calendarId);
          if (
            !cal ||
            cal.name !== book.storyCalendar?.name ||
            JSON.stringify(cal.months) !== JSON.stringify(book.storyCalendar.months)
          )
            throw Error('La entrega necesita el mismo calendario para compartir esta ficha.');
          delete c.details.calendarId;
        }
        const geo = world.geography?.find((g) => g.place.kind === 'entry' && g.place.id === id);
        if (geo) withGeography(geo.place);
        const h = world.history?.find((h) => h.event.kind === 'entry' && h.event.id === id);
        if (h) {
          w.history ??= [];
          const row = mapRefs(structuredClone(h), withGeography);
          const previous = w.history.find((x) => key(x.event) === key(row.event));
          if (previous) Object.assign(previous, { ...row, id: previous.id });
          else w.history.push({ ...row, id: uuid() });
        }
      }
      if (c.measure) c.measure.baseId = copy(c.measure.baseId);
      if (old) w.entries.splice(w.entries.indexOf(old), 1, c);
      else w.entries.push(c);
      return c.id;
    }
    copy(entryId);
    validateWorld({ ...book, world: w });
    updates.set(book.id, w);
    report.push({ book, text: names.join(' · ') });
  }
  const projected = books.map((b) => (updates.has(b.id) ? { ...b, world: updates.get(b.id) } : b));
  validateWorld({ ...series, world }, projected);
  return {
    report,
    apply() {
      if (series.members.some((m) => m.protected && updates.has(m.bookId)))
        throw Error('La entrega ahora está protegida.');
      for (const b of books) if (updates.has(b.id)) b.world = updates.get(b.id);
      series.world = world;
    },
  };
}

// Si cambia una ficha nativa, conservar el texto y el identificador histórico.
export function reconcileWorlds(ws) {
  for (const b of ws.books) {
    if (!b.world) continue;
    const w = { ...blank(false), ...b.world },
      index = targets(b, w);
    const remember = (r) => {
      if (!index.has(key(r))) {
        const e = w.extensions.find((e) => key(e.target) === key(r));
        if (e) e.detached = true;
        else w.extensions.push({ target: r, tags: [], aliases: [], detached: true });
        index.set(key(r), 'detached');
      }
    };
    walkAtlas(w, (r) => {
      if (r.kind !== 'entry') remember(r);
      return r;
    });
    for (const e of w.extensions) remember(e.target);
    for (const l of w.links) {
      remember(l.from);
      remember(l.to);
    }
    for (const e of [...w.entries, ...w.extensions])
      for (const v of Object.values(e.values || {})) if (v?.kind) remember(v);
    const texts = new Map();
    for (const m of w.mentions) {
      if (!index.has(key(m.target)) || index.get(key(m.target)) === 'detached')
        m.state = 'detached';
      const ch = b.chapters.find((c) =>
        m.source.kind === 'chapter'
          ? c.id === m.source.id
          : c.scenes.some((e) => e.id === m.source.id)
      );
      if (ch && m.source.kind === 'scene') m.source.chapterId = ch.id;
      const item =
        m.source.kind === 'chapter'
          ? ch
          : ch?.scenes.find((x) => x.id === m.source.id) ||
            b.sceneBank?.find((x) => x.scene.id === m.source.id)?.scene;
      if (m.state === 'active') {
        if (!item) {
          m.state = 'review';
          continue;
        }
        if (!texts.has(item)) texts.set(item, worldText(item.content));
        if (texts.get(item).slice(m.start, m.end) !== m.text) m.state = 'review';
      }
    }
    if (w.extensions.length) b.world.extensions = w.extensions;
  }
  for (const s of ws.series || [])
    if (s.world?.bindings) {
      s.world.bindings = s.world.bindings.filter((link) =>
        ws.books
          .find((b) => b.id === link.bookId)
          ?.world?.entries?.some((e) => e.id === link.localId)
      );
    }
}

// Resolver la fusión antes de modificar las identidades del catálogo.
export function remapCatalog(series, from, to) {
  const w = draft(series);
  const remap = (r) => {
    if (r?.kind === 'catalog' && r.id === from) r.id = to;
  };
  for (const l of w.links) {
    remap(l.from);
    remap(l.to);
  }
  for (const row of [...w.entries, ...w.extensions]) {
    remap(row.target);
    Object.values(row.values || {}).forEach(remap);
  }
  walkAtlas(w, (r) => {
    remap(r);
    return r;
  });
  const merged = w.extensions.filter((x) => x.target.kind === 'catalog' && x.target.id === to);
  if (merged.length > 1) {
    const [a, b] = merged;
    if (a.templateId && b.templateId)
      throw Error(
        'Ambas fichas tienen campos personalizados. Mantén las dos fichas para conservar sus datos.'
      );
    const target = a.templateId ? a : b;
    for (const prop of ['tags', 'aliases'])
      target[prop] = [...new Set(merged.flatMap((e) => e[prop] || []))];
    w.extensions = w.extensions.filter((x) => !merged.includes(x) || x === target);
  }
  try {
    validateWorld({
      ...series,
      world: { ...w, bindings: [] },
      catalog: series.catalog.filter((e) => e.id !== from),
    });
  } catch {
    throw Error(
      'Esta unión dejaría vínculos en conflicto. Revisa las dos fichas en Enciclopedia antes de vincularlas.'
    );
  }
  return w;
}
