import { removePlanItem } from '../../domain/series-removal.js';
import { uuid } from '../../core/utils.js';
import { threadKinds, statuses } from '../../domain/saga.js';
import { art } from './coast.js';
import { addVolume } from './library.js';
import {
  esc,
  btn,
  ic,
  icon,
  tag,
  title,
  seg,
  cover,
  dialog,
  field,
  bind,
  select,
} from './shared.js';
import { choice, hint, bookLabel, num, pointInput, sourceText } from './saga-controls.js';
const options = (items) => ({
  '': 'Sin asociar',
  ...Object.fromEntries(items.map((a) => [a.id, a.title])),
});
const upsert = (list, row, data) =>
  row ? Object.assign(row, data) : list.push({ id: uuid(), ...data });
function entries(ctx, row) {
  return `<details><summary>Fichas relacionadas</summary>${ctx.index.list.map((e, i) => `<label class="flex gap-2"><input type="checkbox" name="ref${i}" ${row?.entryIds?.includes(e.id) ? 'checked' : ''}>${esc(e.common.name || e.common.title || e.common.description || e.kind)} · ${esc(e.origin.label)}</label>`).join('') || 'Añade fichas en Catálogo común.'}</details>`;
}
const refs = (ctx, v) => ctx.index.list.filter((e, i) => v['ref' + i]).map((e) => e.id);
function confirmRemoval(ctx, key, row, title) {
  return dialog(
    title,
    '<p>Se eliminará esta entrada y su contenido del plan. Los libros y sus textos se conservan.</p>',
    'Eliminar',
    () => {
      removePlanItem(ctx.plan, key, row);
      ctx.commit({ tab: ctx.state.tab });
    }
  );
}
export function planView(ctx) {
  const { s, app, slots, bookOf, name, commit, plan: p, state, go, locked } = ctx;
  const tab = state.tab || 'arcs',
    arcs = tab === 'arcs';
  const cards = slots
    .map((v, i) => {
      const b = bookOf(v);
      return `<button class="volume ${b ? '' : 'planned'}" data-sg="goal:${i}"><div class="flex">${cover(b || { name: name(v), author: s.author }, i, 'mini')}<div class="grow">${bookLabel(i)}<h3>${esc(name(v))}</h3></div></div><p>${esc(v.objective || 'Definir objetivo')}</p><div class="between">${tag(b?.status || 'En el plan', b ? (locked(b) ? 'lock' : '') : 'feather')}${ic('chevron-right')}</div></button>`;
    })
    .join('');
  const rows = arcs
    ? p.arcs
        .map(
          (a, i) =>
            `<button class="path p${i % 3}" data-sg="arc:${i}"><strong>${esc(a.title)}</strong><span class="stations">${slots
              .map(
                (v, j) =>
                  `<span><b>${num(j)}</b>${esc(
                    a.beats
                      .filter((b) => b.slotId === v.id)
                      .map((b) => b.text)
                      .join(' · ') || '—'
                  )}</span>`
              )
              .join('')}</span>${ic('chevron-right')}</button>`
        )
        .join('')
    : p.reveals
        .map(
          (r, i) =>
            `<div class="line">${ic('lightbulb')}<div class="grow"><small>${esc(sourceText(ctx, r.at))}</small><h3>${esc(r.title)}</h3><p>${esc(r.detail)}</p></div>${icon('pen', 'reveal:' + i, 'Editar revelación') + icon('trash', 'dropReveal:' + i, 'Eliminar revelación')}</div>`
        )
        .join('');
  const html =
    title('Plan global', '', btn('Planear entrega', 'future', 'plus', 'main')) +
    `<section class="hero">${art(0, true)}<div class="eyebrow">Trama principal</div><h2>${esc(p.title || s.name)}</h2><p>${esc(p.premise || 'Pulsa el lápiz para resumir el conflicto que une tus libros.')}</p>${icon('pen', 'premise', 'Editar trama')}</section>
 <div class="between top mb"><h2>Objetivos por entrega</h2><small>Orden de publicación</small></div>
 ${cards ? `<div class="vols">${cards}</div>` : hint('Usa Planear entrega para anotar una idea sin crear todavía el libro.')}
 <div class="between top mb">${seg({ arcs: 'Arcos narrativos', reveals: 'Revelaciones' }, tab, 'tab', 'tabs')}${btn(arcs ? 'Añadir arco' : 'Añadir revelación', arcs ? 'arc' : 'reveal', 'plus', 'link')}</div>
 <section class="panel arcs">${rows || `<p class="py-4">${arcs ? 'Traza un cambio a lo largo de las entregas. Por ejemplo, Clara pasa de desconfiar de Ivo a confiarle el mapa.' : 'Anota cuándo descubre el lector un secreto, aunque haya ocurrido años antes.'}</p>`}</section>`;
  function action(a, x) {
    if (a === 'tab') return go('plan', { tab: x });
    if (a === 'dropReveal')
      return confirmRemoval(ctx, 'reveals', p.reveals[x], 'Eliminar revelación');
    if (a === 'premise')
      return dialog(
        'Editar trama',
        field('title', 'Título', p.title || s.name, true) +
          field('premise', 'Trama principal', p.premise, false, true),
        'Guardar',
        (v) => {
          Object.assign(p, v);
          commit();
        }
      );
    if (a === 'future' || a === 'goal') {
      const slot = slots[x],
        idea = !slot?.bookId;
      const opts = Object.fromEntries(slots.filter((y) => y.bookId).map((y) => [y.id, name(y)]));
      const d = dialog(
        !slot ? 'Planear entrega' : name(slot),
        (idea
          ? field('workingTitle', 'Título provisional', slot?.workingTitle, true) +
            choice(
              'afterSlotId',
              'Mostrar después de',
              { '': 'Al final del plan', ...opts },
              slot?.afterSlotId
            )
          : '') +
          field('objective', 'Objetivo de la entrega', slot?.objective, false, true) +
          (idea
            ? hint(
                'Esta idea no crea un libro. Guarda y abre la tarjeta para convertirla en entrega.'
              )
            : '') +
          (slot && idea
            ? btn('Convertir en entrega', 'convert', 'book-open') +
              btn('Eliminar idea', 'dropIdea', 'trash')
            : ''),
        'Guardar',
        (v) => {
          upsert(p.slots, slot, { ...v, bookId: slot?.bookId || null });
          commit();
        }
      );
      bind(d, (op) => {
        d.close();
        if (op === 'dropIdea') return confirmRemoval(ctx, 'slots', slot, 'Eliminar idea');
        addVolume(app, s, null, slot);
      });
      return;
    }
    if (!slots.length) return action('future');
    if (a === 'arc') {
      const row = p.arcs[x];
      const d = dialog(
        row ? 'Editar arco' : 'Añadir arco',
        field('title', 'Nombre del arco', row?.title, true) +
          field('summary', 'Resumen', row?.summary, false, true) +
          entries(ctx, row) +
          '<h3>Hitos por entrega</h3>' +
          slots
            .map((v, i) =>
              field('beat' + i, name(v), row?.beats.find((b) => b.slotId === v.id)?.text)
            )
            .join('') +
          (row ? btn('Eliminar arco', 'dropArc', 'trash') : ''),
        'Guardar',
        (v) => {
          const beats = slots.flatMap((slot, i) => {
            const existing = row?.beats.filter((b) => b.slotId === slot.id) || [];
            return [
              ...(v['beat' + i]
                ? [{ id: uuid(), ...existing[0], slotId: slot.id, text: v['beat' + i] }]
                : []),
              ...existing.slice(1),
            ];
          });
          upsert(p.arcs, row, {
            title: v.title,
            summary: v.summary,
            beats,
            entryIds: refs(ctx, v),
          });
          commit({ tab });
        }
      );
      bind(d, (op) => {
        if (op === 'dropArc') {
          d.close();
          confirmRemoval(ctx, 'arcs', row, 'Eliminar arco');
        }
      });
    }
    if (a === 'reveal') {
      const row = p.reveals[x],
        at = pointInput(ctx, 'at', 'Dónde se revela', row?.at);
      dialog(
        row ? 'Editar revelación' : 'Añadir revelación',
        field('title', 'Título', row?.title, true) +
          field('detail', 'Qué descubre el lector', row?.detail, true, true) +
          at.html +
          choice('arcId', 'Arco', options(p.arcs), row?.arcId) +
          choice('threadId', 'Cabo', options(p.threads), row?.threadId),
        'Guardar',
        (v) => {
          upsert(p.reveals, row, { ...v, at: at.get(v) });
          commit({ tab });
        }
      );
    }
  }
  return { html, action };
}

const symbols = {
  clue: 'magnifying-glass',
  promise: 'handshake',
  secret: 'lock',
  prophecy: 'moon',
};
export function threadsView(ctx) {
  const { plan: p, state, commit, go, slots } = ctx;
  const filter = state.filter || 'all',
    list = p.threads.filter((t) => filter === 'all' || filter === t.status);
  const t = list[state.pick] || list[0];
  const item = (caption, at, text) =>
    `<div><div class="eyebrow">${caption}</div><h3>${esc(sourceText(ctx, at))}</h3><p>${esc(text)}</p></div>`;
  const html =
    title(
      'Cabos sueltos',
      'Sigue cada pista desde su primera aparición hasta su desenlace.',
      btn('Nuevo cabo', 'newThread', 'plus', 'main')
    ) +
    `<div class="between mb">${seg({ all: 'Todos', open: 'Abiertos', active: 'En curso', resolved: 'Resueltos' }, filter, 'filter')}<small>${list.length} en esta vista</small></div>` +
    (!t
      ? hint(
          p.threads.length
            ? 'Prueba otro estado.'
            : 'Pulsa Nuevo cabo para registrar una pista. Por ejemplo, una brújula sin aguja.'
        )
      : `<div class="grid split"><div class="stack choices">${list.map((r, i) => `<button class="${t === r ? 'active' : ''}" data-sg="pick:${i}">${ic(symbols[r.kind])}<div class="grow"><small>${threadKinds[r.kind]} · ${esc(sourceText(ctx, r.origin))}</small><h3>${esc(r.title)}</h3><p>${statuses[r.status]}</p></div>${ic('chevron-right')}</button>`).join('')}</div>
 <section class="panel"><div class="between">${tag(threadKinds[t.kind], symbols[t.kind])}${select('status', statuses, t.status, 'Estado del cabo')}</div><h2 class="top">${esc(t.title)}</h2>
 <div class="track top">${item('Origen', t.origin, t.setup)}${item('Resolución prevista', t.intended, t.payoff)}${t.resolution ? item('Resolución', t.resolution.at, t.resolution.text) : ''}</div>
 ${(t.history || []).map((h) => `<p>Resolución anterior · ${esc(sourceText(ctx, h.at))} · ${esc(h.text)}</p>`).join('')}
 ${btn('Editar cabo', 'editThread', 'pen') + btn('Eliminar cabo', 'dropThread', 'trash')}${t.resolution ? btn('Editar resolución', 'resolve', 'pen') : ''}</section></div>`);
  const done = (row) => commit({ pick: p.threads.indexOf(row) });
  function action(a, x) {
    if (a === 'filter') return go('threads', { filter: x });
    if (a === 'dropThread') return confirmRemoval(ctx, 'threads', t, 'Eliminar cabo');
    if (a === 'pick') return go('threads', { filter, pick: x });
    if (!slots.length)
      return dialog(
        'Planifica una entrega',
        '<p>El origen necesita un libro o una idea.</p>',
        'Ir al plan',
        () => go('plan')
      );
    if (a === 'resolve') {
      if (!ctx.books.length)
        return dialog(
          'Falta un libro',
          '<p>Convierte primero una idea en una entrega real.</p>',
          'Ir al plan',
          () => go('plan')
        );
      const at = pointInput(
        ctx,
        'at',
        'Entrega real y origen',
        t.resolution?.at || t.intended,
        false,
        true
      );
      return dialog(
        'Resolver cabo',
        at.html + field('text', 'Desenlace', t.resolution?.text || t.payoff, true, true),
        'Confirmar resolución',
        (v) => {
          t.resolution = { at: at.get(v), text: v.text };
          t.status = 'resolved';
          done(t);
        }
      );
    }
    const row = a === 'editThread' ? t : null,
      origin = pointInput(ctx, 'origin', 'Origen', row?.origin),
      intended = pointInput(ctx, 'intended', 'Resolución prevista', row?.intended, true);
    dialog(
      row ? 'Editar cabo' : 'Nuevo cabo',
      choice('kind', 'Tipo', threadKinds, row?.kind) +
        field('title', 'Título', row?.title, true) +
        origin.html +
        field('setup', 'Qué se plantea', row?.setup, true, true) +
        intended.html +
        field('payoff', 'Desenlace previsto', row?.payoff, false, true) +
        entries(ctx, row),
      'Guardar',
      (v) => {
        const next = row || { id: uuid(), status: 'open' };
        Object.assign(next, {
          kind: v.kind,
          title: v.title,
          setup: v.setup,
          payoff: v.payoff,
          origin: origin.get(v),
          intended: intended.get(v),
          entryIds: refs(ctx, v),
        });
        if (!row) p.threads.push(next);
        done(next);
      }
    );
  }
  return {
    html,
    action,
    mount(root) {
      if (!t) return;
      root.querySelector('[name=status]').onchange = (e) => {
        const status = e.target.value;
        e.target.value = t.status;
        if (status === 'resolved') return action('resolve');
        if (t.resolution) {
          (t.history ??= []).push(t.resolution);
          delete t.resolution;
        }
        t.status = status;
        done(t);
      };
    },
  };
}
