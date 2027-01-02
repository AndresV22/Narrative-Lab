import { uuid } from '../../core/utils.js';
import { field, dialog, esc, select } from '../series/shared.js';
import {
  draft,
  templates,
  version,
  revise,
  fieldTypes,
  dimensions,
  relations,
  key,
  addEntry,
  ref,
  group,
} from '../../domain/world/model.js';
import { specialized } from '../../domain/world/atlas.js';
import { directory } from '../../domain/world/directory.js';
import { prepareShare } from '../../domain/world/share.js';

const list = (s) => [
  ...new Set(
    s
      .split(',')
      .map((x) => x.trim())
      .filter(Boolean)
  ),
];
const pick = (name, label, o, current = '') =>
  `<label class="field">${esc(label)}${select(name, o, String(current), label)}</label>`;
const options = (rows) => Object.fromEntries(rows.map((e) => [e.i, e.title + ' · ' + e.category]));
const check = (name, label, checked = false, disabled = false) =>
  `<label class="row"><input type="checkbox" name="${name}" ${checked ? 'checked' : ''} ${disabled ? 'disabled' : ''}> ${esc(label)}</label>`;
function fields(t, e, rows) {
  return (t?.fields || [])
    .map((f, i) => {
      const v = e?.values?.[f.id],
        name = 'value' + i,
        label = f.label + (f.required ? ' *' : '');
      if (f.type === 'text') return field(name, label, v, f.required);
      if (f.type === 'number')
        return `<label class="field">${esc(label)}<input name="${name}" type="number" step="any" value="${esc(v)}" ${f.required ? 'required' : ''}></label>`;
      let o = { true: 'Sí', false: 'No' },
        selected = v;
      if (f.type === 'choice') o = Object.fromEntries(f.options.map((x) => [x.id, x.label]));
      if (f.type === 'ref') {
        o = Object.fromEntries(
          rows
            .filter(
              (x) =>
                !x.detached && (t.kind !== 'organization' || f.id !== 'site' || x.kind === 'place')
            )

            .map((x) => ['r' + x.i, x.title + ' · ' + x.category])
        );
        selected = v ? 'r' + rows.find((x) => key(x.r) === key(v))?.i : '';
        if (v && !o[selected])
          o[selected] =
            'Conservar dato anterior · ' + (rows[selected.slice(1)]?.title || 'Ficha retirada');
      }
      return pick(name, label, { '': 'Sin definir', ...o }, selected ?? '');
    })
    .join('');
}
function read(t, v, rows) {
  const values = new Map();
  for (const [i, f] of t.fields.entries()) {
    const raw = v['value' + i];
    if (!raw) {
      if (f.required) throw Error('Completa «' + f.label + '».');
      continue;
    }
    values.set(
      f.id,
      f.type === 'number'
        ? Number(raw)
        : f.type === 'boolean'
          ? raw === 'true'
          : f.type === 'ref'
            ? rows[raw.slice(1)].r
            : raw
    );
  }
  return Object.fromEntries(values);
}
function factors(t, e, rows, dimension) {
  if (!['currency', 'unit'].includes(t.kind)) return '';
  const m = e?.measure;
  const bases = rows.filter(
    (x) => x.kind === t.kind && x.measure.baseId === x.id && x.id !== e?.id
  );
  return `<p>Una unidad equivale a una fracción de la base. Por ejemplo, un cobre vale 1/12 de una corona. Para crear una base usa 1/1.</p>${t.kind === 'unit' ? pick('dimension', 'Magnitud', { length: dimensions.length, mass: dimensions.mass }, m?.dimension || dimension) : ''}
 ${pick('base', 'Base', { '': 'Crear base propia', ...Object.fromEntries(bases.map((x) => ['b' + x.i, x.title + ' · ' + dimensions[x.measure.dimension]])) }, 'b' + bases.find((x) => x.id === m?.baseId)?.i)}
 <div class="row">${field('n', 'Numerador', m?.n ?? 1, true)}${field('d', 'Denominador', m?.d ?? 1, true)}</div>`;
}
function measure(v, id, rows) {
  let n = Number(v.n),
    d = Number(v.d);
  if (![n, d].every((x) => Number.isSafeInteger(x) && x > 0))
    throw Error('Usa dos enteros positivos.');
  let a = n,
    b = d;
  while (b) [a, b] = [b, a % b];
  return {
    dimension: v.dimension || 'money',
    baseId: rows[v.base.slice(1)]?.id || id,
    n: n / a,
    d: d / a,
  };
}
export function entryForm({ w, rows, save, dimension }, e, initial) {
  const native = e && e.r.kind !== 'entry',
    old = e && version(w, e);
  const ts = templates(w).filter(
    (t) => (!native || t.kind === 'custom') && (!specialized(t.kind) || t.id === old?.id)
  );
  if (old && !ts.some((t) => t.id === old.id && t.revision === old.revision)) ts.unshift(old);
  if (!ts.length && !native)
    return dialog('Sin plantillas', '<p>Restaura una plantilla o crea una en Plantillas.</p>');
  const chosen = old || (!native && (initial || ts[0]));
  const names = Object.fromEntries(
    ts.map((t, i) => [
      't' + i,
      t.name +
        (old && ts.some((x) => x.id === old.id && x.revision !== old.revision) && t.id === old.id
          ? t === old
            ? ' · Conservar campos'
            : ' · Usar campos actuales'
          : ''),
    ])
  );
  const body = `${native ? '<p>La ficha original conserva sus datos. Añade información para la enciclopedia.</p>' + field('aliases', 'Otros nombres, separados por comas', e.aliases?.join(', ')) : field('title', 'Nombre', e?.title, true) + field('summary', 'Descripción', e?.summary, false, true)}
 ${field('tags', 'Etiquetas separadas por comas', e?.tags.join(', '))}
 ${native && !ts.length ? '<p>Crea una plantilla personalizada para añadir campos.</p>' : pick('template', 'Plantilla', native && !old ? { '': 'Sin plantilla', ...names } : names, 't' + ts.findIndex((t) => t.id === chosen?.id && t.revision === chosen?.revision))}
 <div class="stack" data-values></div>`;
  const d = dialog(e ? 'Editar · ' + e.title : 'Nueva ficha', body, 'Guardar ficha', (v) => {
    const t = ts[v.template?.slice(1)],
      tags = list(v.tags),
      data = t ? { templateId: t.id, templateRevision: t.revision, values: read(t, v, rows) } : {};
    if (
      old &&
      t &&
      old.revision !== t.revision &&
      Object.keys(e.values || {}).some((id) => !t.fields.some((f) => f.id === id)) &&
      !confirm(
        'Los campos retirados perderán sus valores en esta ficha. ¿Usar los campos actuales?'
      )
    )
      return false;
    if (native) {
      const extra = w.extensions.find((x) => key(x.target) === key(e.r)) || { target: e.r };
      if (!w.extensions.includes(extra)) w.extensions.push(extra);
      Object.assign(extra, { ...data, tags, aliases: list(v.aliases) });
      if (t && !version(w, extra)) w.templates.push(t);
      return save(e.r);
    }
    const val = { title: v.title, summary: v.summary, tags, ...data };
    const item = e ? w.entries.find((x) => x.id === e.id) : { id: uuid() };
    if (v.n !== undefined) val.measure = measure(v, item.id, rows);
    if (e) Object.assign(item, val, { revision: item.revision + 1 });
    else addEntry(w, t, { ...val, id: item.id });
    return save(ref(item.id));
  });
  const sel = d.querySelector('[name=template]');
  if (!sel) return;
  if (e && old) for (const o of sel.options) o.disabled = ts[o.value.slice(1)].id !== old.id;
  sel.onchange = () => {
    const t = ts[sel.value.slice(1)];
    d.querySelector('[data-values]').innerHTML = t
      ? fields(t, e, rows) + factors(t, e, rows, dimension)
      : '';
    const dim = d.querySelector('[name=dimension]'),
      base = d.querySelector('[name=base]');
    if (dim) {
      dim.onchange = () => {
        for (const option of base.options) {
          option.hidden = option.disabled =
            !!option.value && rows[option.value.slice(1)].measure.dimension !== dim.value;
          if (option.disabled && option.selected) base.value = '';
        }
      };
      dim.onchange();
    }
  };
  sel.onchange();
}
export function newTemplate({ w, save }, existing) {
  dialog(
    existing ? 'Editar plantilla' : 'Nueva plantilla',
    field('name', 'Nombre de la plantilla', existing?.name || '', true) +
      '<label class="field">Imagen de la plantilla<input name="picture" type="file" accept="image/png,image/jpeg,image/webp"></label><small>PNG, JPEG o WebP de hasta 1 MB. Se mostrará en sus fichas.</small>' +
      (existing?.picture ? check('clear', 'Quitar imagen') : ''),
    existing ? 'Guardar plantilla' : 'Crear plantilla',
    async (v, form) => {
      const file = form.elements.picture.files[0];
      let picture = existing?.picture;
      if (v.clear) picture = null;
      else if (file) {
        if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 1048576)
          throw Error('Elige PNG, JPEG o WebP de hasta 1 MB.');
        const img = await createImageBitmap(file).catch(() => null);
        if (!img) throw Error('La imagen no se puede abrir.');
        img.close();
        picture = await new Promise((resolve, reject) => {
          const f = new FileReader();
          f.onload = () => resolve(f.result);
          f.onerror = () => reject(Error('No se pudo leer la imagen.'));
          f.readAsDataURL(file);
        });
      }
      const t = existing || { id: uuid(), kind: 'custom', revision: 1, fields: [] };
      t.name = v.name;
      if (picture) t.picture = picture;
      else delete t.picture;
      if (!w.templates.includes(t)) w.templates.push(t);
      save(null, t.id);
    }
  );
}
export function fieldForm({ w, save }, t, f) {
  const d = dialog(
    f ? 'Editar campo' : 'Añadir campo',
    field('label', 'Nombre del campo', f?.label, true) +
      pick('type', 'Tipo de dato', fieldTypes, f?.type) +
      '<div data-options>' +
      field('choices', 'Opciones separadas por comas', f?.options?.map((o) => o.label).join(', ')) +
      '</div>' +
      check('required', 'Obligatorio', f?.required) +
      '<p>Los cambios se aplican a nuevas fichas. Las anteriores mantienen sus datos.</p>',
    'Guardar campo',
    (v) => {
      if (t.fields.some((x) => x !== f && x.label.toLowerCase() === v.label.toLowerCase()))
        throw Error('Ya existe un campo con ese nombre.');
      const row = {
        id: f?.id || uuid(),
        label: v.label,
        type: f?.type || v.type,
        required: !!v.required,
      };
      if (row.type === 'choice') {
        row.options = list(v.choices).map((label) => ({
          id: f?.options.find((o) => o.label === label)?.id || uuid(),
          label,
        }));
        if (!row.options.length || f?.options.some((o) => !row.options.some((a) => a.id === o.id)))
          throw Error('Indica opciones y conserva las que ya existen.');
      }
      revise(w, t, f ? t.fields.map((x) => (x === f ? row : x)) : [...t.fields, row]);
      save(null, t.id);
    }
  );
  const type = d.querySelector('select');
  type.disabled = !!f;
  type.onchange = () => (d.querySelector('[data-options]').hidden = type.value !== 'choice');
  type.onchange();
}
export function relationForm({ w, rows, save }, e, initial = 'related', link) {
  const valid = rows.filter((x) => !x.detached);
  if (valid.length < 2)
    return dialog('Conectar fichas', '<p>Crea dos fichas para poder enlazarlas.</p>');
  const type = link?.type || initial;
  const d = dialog(
    link ? 'Editar vínculo' : 'Nuevo vínculo',
    pick('type', 'Relación', relations, type) +
      '<div class="stack" data-pair></div><div data-role>' +
      field('role', 'Cargo', link?.role) +
      '</div>' +
      field('label', 'Detalle del vínculo', link?.label, false, true) +
      '<p>Por ejemplo, Clara es cartógrafa de la Orden del Faro.</p>',
    'Guardar vínculo',
    (v) => {
      if (!rows[v.from] || !rows[v.to]) throw Error('Faltan fichas de estas categorías.');
      const l = {
        id: link?.id || uuid(),
        from: rows[v.from].r,
        to: rows[v.to].r,
        label: v.label,
        type: v.type,
      };
      if (v.type === 'member') l.role = v.role;
      if (link) w.links[w.links.findIndex((x) => x.id === link.id)] = l;
      else w.links.push(l);
      save(e?.r);
    }
  );
  const sel = d.querySelector('select');
  sel.onchange = () => {
    const type = sel.value,
      groups = valid.filter((x) => group(x.kind));
    const only = (...ks) => valid.filter((x) => ks.includes(x.kind));
    const [from, to] =
      type === 'member'
        ? [only('character'), groups]
        : ['partOf', 'ally', 'rival'].includes(type)
          ? [groups, groups]
          : type === 'governs'
            ? [only('government'), only('civilization')]
            : type === 'uses'
              ? [only('economy'), only('currency', 'unit')]
              : type === 'trades'
                ? [
                    only('economy'),
                    only('place', 'organization', 'faction', 'civilization', 'culture', 'economy'),
                  ]
                : [valid, valid];
    const a = link
      ? from.find((x) => key(x.r) === key(link.from))
      : type === 'partOf' && e
        ? from.find((x) => x !== e)
        : from.includes(e)
          ? e
          : from[0];
    const b = link
      ? to.find((x) => key(x.r) === key(link.to))
      : to.includes(e) && e !== a
        ? e
        : to.find((x) => x !== a);
    d.querySelector('[data-pair]').innerHTML =
      pick('from', type === 'member' ? 'Personaje' : 'Desde', options(from), a?.i) +
      pick('to', type === 'partOf' ? 'Grupo superior' : 'Hacia', options(to), b?.i) +
      (!from.length || !to.length
        ? '<p>Primero crea fichas compatibles con este vínculo.</p>'
        : '');
    d.querySelector('[data-role]').hidden = type !== 'member';
  };
  sel.onchange();
}
function compareFields(book, binding, e, w, rows) {
  const local = draft(book),
    x = local.entries.find((x) => x.id === binding.localId);
  function describe(world, item, list) {
    const parts = [
      ['Nombre', item.title],
      ['Descripción', item.summary],
      ['Etiquetas', item.tags.join(', ')],
    ];
    for (const f of version(world, item).fields) {
      const v = item.values[f.id];
      if (v == null) continue;
      parts.push([
        f.label,
        f.type === 'ref'
          ? list.find((x) => key(x.r) === key(v))?.title
          : f.type === 'choice'
            ? f.options.find((o) => o.id === v)?.label
            : f.type === 'boolean'
              ? v
                ? 'Sí'
                : 'No'
              : v,
      ]);
    }
    if (item.measure) {
      const m = item.measure;
      parts.push([
        'Equivalencia',
        m.n + '/' + m.d + ' · ' + world.entries.find((y) => y.id === m.baseId)?.title,
      ]);
    }
    return parts
      .map(([name, value]) => `<p><strong>${esc(name)}</strong> · ${esc(value || '—')}</p>`)
      .join('');
  }
  return `<details><summary>Comparar las dos versiones</summary><div class="panel"><h3>En el libro</h3>${describe(local, x, directory(book, local))}</div><div class="panel"><h3>En la serie</h3>${describe(w, e, rows)}</div></details>`;
}
export function shareForm({ app, owner, w, save, rows }, e) {
  const books = app.workspace.books;
  const options = owner.members.map((m, i) => {
    const b = books.find((b) => b.id === m.bookId);
    const binding = w.bindings.find((l) => l.bookId === m.bookId && l.entryId === e.id);
    return check(
      'book' + i,
      b.name +
        (m.protected
          ? ' · Protegido'
          : binding
            ? binding.acceptedRevision === e.revision
              ? ' · Vinculado'
              : ' · Nueva versión disponible'
            : ''),
      !!binding,
      m.protected
    );
  });
  dialog(
    'Compartir · ' + e.title,
    options.join('') +
      '<p>Las entregas nuevas recibirán la ficha y sus campos. Para actualizar una copia existente, confirma la sustitución al revisar. Desmarcar desvincula y conserva la copia local. Los vínculos de la serie se quedan aquí.</p>',
    'Revisar cambios',
    (v) => {
      const selected = owner.members.filter((m, i) => v['book' + i]).map((m) => m.bookId);
      const plan = prepareShare(owner, books, e.id, selected);
      if (!plan.report.length) throw Error('Selecciona al menos una entrega editable.');
      dialog(
        'Revisar cambios',
        plan.report
          .map(
            (x, i) =>
              `<p><strong>${esc(x.book.name)}</strong> · ${esc(x.text)}</p>${x.current ? compareFields(x.book, x.current, e, w, rows) + check('replace' + i, 'Sustituir la ficha local de ' + x.book.name + ' por la versión de la serie') : ''}`
          )
          .join(''),
        'Aplicar cambios',
        (choices) => {
          const replace = plan.report
            .filter((x, i) => x.current && choices['replace' + i])
            .map((x) => x.book.id);
          prepareShare(owner, books, e.id, selected, replace).apply();
          save(e.r, null, owner.world);
        }
      );
    }
  );
}
