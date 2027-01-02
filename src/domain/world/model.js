import { uuid } from '../../core/utils.js';
import {atlasKinds,validateAtlas} from './atlas.js'
export const kinds = {
 ...atlasKinds,
  organization: 'Organización',
  faction: 'Facción',
  civilization: 'Civilización',
  culture: 'Cultura',
  religion: 'Religión',
  government: 'Gobierno',
  economy: 'Economía',
  currency: 'Moneda',
  unit: 'Unidad',
  custom: 'Personalizada',
};
export const native = {
  character: 'characters',
  place: 'places',
  rule: 'rules',
  event: 'events',
  object: 'storyObjects',
  relationship: 'relationships',
  note: 'notes',
};
export const relations = {
  member: 'Miembro',
  partOf: 'Depende de',
  ally: 'Alianza',
  rival: 'Rivalidad',
  governs: 'Gobierna',
  uses: 'Utiliza',
  trades: 'Comercio',
  related: 'Vínculo',
};
export const fieldTypes = {
  text: 'Texto',
  number: 'Número',
  boolean: 'Sí o no',
  choice: 'Lista de opciones',
  ref: 'Otra ficha',
};
export const dimensions = { money: 'Monedas', length: 'Longitud', mass: 'Masa' };
export const group = (k) => k === 'organization' || k === 'faction';
export const key = (r) => JSON.stringify([r.kind, r.id]);
export const ref = (id, kind = 'entry') => ({ id, kind });
// Leer prosa importada sin activar recursos ni estilos del fragmento.
export function worldText(html) {
  if (!html) return '';
  const template = document.createElement('template');
  template.innerHTML = html;
  return template.content.textContent.replaceAll('\u200b', '');
}
export const populated = (w) => !!w && Object.values(w).some((v) => v?.length);
export const hasWorld = (b) =>
  populated(b.world) || b.snapshots?.some((s) => s.payload && hasWorld(s.payload));
export const blank = (series) => ({
  templates: [],
  entries: [],
  links: [],
  extensions: [],
  ...(series ? { bindings: [] } : { mentions: [] }),
});
export function draft(owner) {
  return { ...blank(!!owner.members), ...structuredClone(owner.world) };
}
const defaults = {
  organization: ['Lema', 'Fundación', 'Misión'],
  faction: ['Principio', 'Recurso', 'Interés'],
  civilization: ['Territorio', 'Historia', 'Legado'],
  culture: ['Lengua', 'Celebración', 'Costumbre'],
  religion: ['Símbolo', 'Rito', 'Santuario'],
  government: ['Sistema', 'Mandato', 'Decisiones'],
  economy: ['Exporta', 'Importa', 'Tributo'],
  currency: ['Símbolo', 'Emisor'],
  unit: ['Símbolo', 'Uso'],
};
export function templates(w, includeRemoved = false) {
  const current = new Map();
  for (const [kind, names] of Object.entries(defaults)) {
    const fields = names.map((label, i) => ({ label, id: 'f' + i, type: 'text', required: false }));
    if (kind === 'organization')
      fields.push(
        { id: 'site', label: 'Sede', type: 'ref', required: false },
        {
          id: 'access',
          label: 'Acceso',
          type: 'choice',
          required: false,
          options: [
            { id: 'byVote', label: 'Por votación' },
            { id: 'byInvite', label: 'Por invitación' },
          ],
        }
      );
    current.set(kind, { id: 'tpl-' + kind, revision: 1, kind, name: kinds[kind], fields });
  }
  for (const t of w.templates) {
    const id = t.kind === 'custom' ? 'custom:' + t.id : t.kind;
    if ((current.get(id)?.revision || 0) <= t.revision) current.set(id, t);
  }
  return [...current.values()].filter(t=>includeRemoved || !t.retired);
}
export const version = (w, e) =>
  w.templates.find((t) => t.id === e.templateId && t.revision === e.templateRevision);
export function revise(w, t, fields) {
  const revision =
    Math.max(t.revision, ...w.templates.filter((v) => v.id === t.id).map((v) => v.revision)) + 1;
  const next = { ...t, revision, fields };
  w.templates.push(next);
  return next;
}
export function targets(owner, w) {
  const refs = new Map();
  const add = (r, k) => refs.set(key(r), k);
  if (owner.members) for (const e of owner.catalog) add(ref(e.id, 'catalog'), e.kind);
  else
    for (const [k, prop] of Object.entries(native))
      for (const e of owner[prop] || []) add(ref(e.id, k), k);
  for (const e of w.extensions)
    if (e.detached && Object.hasOwn(native, e.target.kind)) add(e.target, e.target.kind);
  for (const e of w.entries) add(ref(e.id), e.kind);
  return refs;
}
const text = (x) => typeof x === 'string' && x.trim().length > 0;
const check = (v, msg = 'Revisa las fichas de la enciclopedia.') => {
  if (!v) throw Error(msg);
};
const unique = (items, k = (x) => x.id) => {
  check(Array.isArray(items));
  const ids = items.map(k);
  check(
    ids.every(text) && new Set(ids).size === ids.length,
    'Hay identificadores vacíos o repetidos en la enciclopedia.'
  );
};
function validateLinks(w, resolve) {
  const pairs = new Set(),
    parents = new Map();
  for (const l of w.links) {
    const a = key(l.from),
      b = key(l.to),
      x = resolve(l.from),
      y = resolve(l.to);
    check(
      a !== b && Object.hasOwn(relations, l.type) && typeof l.label === 'string',
      'Elige dos fichas distintas.'
    );
    let pair = [a, b],
      type = l.type;
    if (['ally', 'rival', 'partOf'].includes(type))
      check(group(x) && group(y), 'Elige dos organizaciones o facciones.');
    if (type === 'partOf') {
      check(!parents.has(a), 'El grupo ya tiene un superior.');
      parents.set(a, b);
    }
    if (type === 'member')
      check(
        x === 'character' && group(y) && text(l.role),
        'Elige un personaje, su grupo y un cargo.'
      );
    if (type === 'governs')
      check(x === 'government' && y === 'civilization', 'Un gobierno administra una civilización.');
    if (type === 'uses')
      check(
        x === 'economy' && ['unit', 'currency'].includes(y),
        'Una economía utiliza monedas o unidades.'
      );
    if (type === 'trades')
      check(
        x === 'economy' &&
          ['place', 'organization', 'faction', 'civilization', 'culture', 'economy'].includes(y),
        'Elige una economía y su socio comercial.'
      );
    if (['ally', 'rival'].includes(type)) type = 'pact';
    if (['related', 'pact'].includes(type)) pair.sort();
    const id = JSON.stringify([type, ...pair]);
    check(!pairs.has(id), 'Ya hay un vínculo de este tipo o un pacto entre estas fichas.');
    pairs.add(id);
  }
  const done = new Set();
  for (const a of parents.keys()) {
    const path = new Set();
    for (let id = a; id && !done.has(id); id = parents.get(id)) {
      check(!path.has(id), 'La jerarquía formaría un círculo.');
      path.add(id);
    }
    for (const k of path) done.add(k);
  }
}
export function mentionSource(owner, source) {
  const chapter = owner.chapters.find(
    (c) => c.id === (source.kind === 'chapter' ? source.id : source.chapterId)
  );
  const item =
    source.kind === 'chapter'
      ? chapter
      : chapter?.scenes.find((x) => x.id === source.id) ||
        owner.sceneBank?.find((x) => x.scene.id === source.id)?.scene;
  return { chapter, item };
}
export function validateWorld(owner, books = []) {
  if (owner.world === undefined) return;
  const w = draft(owner);
  check(
    owner.world &&
      typeof owner.world === 'object' &&
      !Array.isArray(owner.world) &&
      Object.keys(w).every((k) => Object.hasOwn(blank(!!owner.members), k)||['geography','history'].includes(k)),
    'Bloque de mundo inválido.'
  );
  for (const [k, rows] of Object.entries(w))
    if (k !== 'extensions' && k !== 'templates') unique(rows);
  unique(w.templates, (t) => JSON.stringify([t.id, t.revision]));
  unique(w.extensions, (e) => key(e.target));
  const index = targets(owner, w),
    entries = new Map(w.entries.map((e) => [e.id, e]));
  const resolve = (r) => {
    const k = index.get(key(r));
    check(k, 'Hay una referencia de enciclopedia sin destino.');
    return k;
  };
  for (const t of w.templates) {
    check(
      text(t.name) &&
        text(t.id) &&
        Object.hasOwn(kinds, t.kind) &&
        Number.isSafeInteger(t.revision) &&
        t.revision > 0
    );
    if(t.picture!==undefined)check(typeof t.picture==='string' && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/.test(t.picture),'Imagen de plantilla inválida.');
    unique(t.fields);
    for (const f of t.fields) {
      check(text(f.label) && Object.hasOwn(fieldTypes, f.type) && typeof f.required === 'boolean');
      if (f.type === 'choice') {
        unique(f.options);
        check(
          f.options.length && f.options.every((o) => text(o.label)),
          'Indica al menos una opción.'
        );
      }
    }
  }
  for (const e of w.entries) check(!e.target);
  for (const e of [...w.entries, ...w.extensions]) {
    check(Array.isArray(e.tags) && e.tags.every(text));
    if (e.target) {
      check(e.target.kind !== 'entry');
      resolve(e.target);
      check((e.aliases || []).every(text));
      if (!e.templateId) continue;
    } else
      check(
        text(e.title) &&
          Object.hasOwn(kinds, e.kind) &&
          Number.isSafeInteger(e.revision) &&
          e.revision > 0 &&
          typeof e.summary === 'string'
      );
    const t = version(w, e);
    check(
      t &&
        (e.target || t.kind === e.kind) &&
        e.values &&
        Object.keys(e.values).every((k) => t.fields.some((f) => f.id === k)),
      'Falta la plantilla original o hay campos desconocidos.'
    );
    for (const f of t.fields) {
      const v = e.values[f.id];
      if (!Object.hasOwn(e.values, f.id) && !f.required) continue;
      if (f.type === 'ref') resolve(v);
      else
        check(
          f.type === 'choice'
            ? f.options.some((o) => o.id === v)
            : f.type === 'number'
              ? Number.isFinite(v)
              : f.type === 'boolean'
                ? typeof v === 'boolean'
                : typeof v === 'string' && (!f.required || text(v)),
          'Revisa el campo «' + f.label + '».'
        );
    }
    if (['currency', 'unit'].includes(e.kind)) {
      const { baseId, dimension, n, d } = e.measure || {},
        base = entries.get(baseId);
      check(
        Object.hasOwn(dimensions, dimension) &&
          (dimension === 'money') === (e.kind === 'currency') &&
          base?.kind === e.kind &&
          base.measure?.dimension === dimension &&
          base.measure.baseId === baseId &&
          base.measure.n === 1 &&
          base.measure.d === 1 &&
          [n, d].every((i) => Number.isSafeInteger(i) && i > 0),
        'Elige una base de la misma magnitud y dos enteros positivos. La base siempre vale 1/1.'
      );
    }
  }
  validateAtlas(w,owner,resolve);
  validateLinks(w, resolve);
  const taken = new Set();
  for (const b of w.bindings || []) {
    const book = books.find((v) => v.id === b.bookId),
      common = entries.get(b.entryId);
    check(
      owner.members.some((m) => m.bookId === b.bookId) &&
        common &&
        book?.world?.entries?.some((e) => e.id === b.localId && e.kind === common.kind) &&
        Number.isSafeInteger(b.acceptedRevision) &&
        b.acceptedRevision >= 1 &&
        b.acceptedRevision <= common.revision,
      'Participación de mundo inválida.'
    );
    for (const k of ['entryId', 'localId']) {
      const id = JSON.stringify([b.bookId, k, b[k]]);
      check(!taken.has(id), 'Copia de ficha repetida.');
      taken.add(id);
    }
  }
  for (const m of w.mentions || []) {
    check(
      ['active', 'review', 'detached'].includes(m.state) &&
        text(m.text) &&
        ['scene', 'chapter'].includes(m.source.kind) &&
        text(m.source.id) &&
        text(m.target.id) &&
        text(m.target.kind) &&
        Number.isSafeInteger(m.start) &&
        Number.isSafeInteger(m.end) &&
        m.start >= 0 &&
        m.end - m.start === m.text.length &&
        typeof m.before === 'string' &&
        typeof m.after === 'string',
      'Mención inválida.'
    );
    if (m.state === 'detached') continue;
    resolve(m.target);
    const { item } = mentionSource(owner, m.source);
    check(item || m.state === 'review', 'Falta la escena de una mención activa.');
  }
}
export function validateWorlds(books, series) {
  const visit = (b) => {
    validateWorld(b);
    const texts = new Map();
    for (const m of b.world?.mentions || []) {
      if (m.state !== 'active') continue;
      const { item } = mentionSource(b, m.source);
      if (!texts.has(item)) texts.set(item, worldText(item.content));
      check(
        texts.get(item).slice(m.start, m.end) === m.text,
        'Mención activa sin texto coincidente en ' + b.name + ' · ' + item.title + '.'
      );
    }
    for (const s of b.snapshots || []) visit(s.payload);
  };
  books.forEach(visit);
  for (const s of series) validateWorld(s, books);
}
export function convert(value, from, to) {
  check(
    from.dimension === to.dimension && from.baseId === to.baseId,
    'Las unidades no comparten base.'
  );
  const raw = String(value).trim().replace(',', '.');
  check(/^\d{1,30}(\.\d{0,15})?$/.test(raw), 'Usa una cantidad positiva o cero.');
  const [a, b = ''] = raw.split('.');
  const n = BigInt(a + b) * BigInt(from.n) * BigInt(to.d),
    d = 10n ** BigInt(b.length) * BigInt(from.d) * BigInt(to.n);
  const q = (n * 1000000n + d / 2n) / d;
  return (
    (q / 1000000n).toString() +
    ('.' + (q % 1000000n).toString().padStart(6, '0'))
      .replace(/0+$/, '')
      .replace(/\.$/, '')
      .replace('.', ',')
  );
}
export function addEntry(w, t, values) {
  if (!version(w, { templateId: t.id, templateRevision: t.revision }))
    w.templates.push(structuredClone(t));
  const e = {
    id: uuid(),
    kind: t.kind,
    templateId: t.id,
    templateRevision: t.revision,
    revision: 1,
    ...values,
  };
  w.entries.push(e);
  return e;
}
