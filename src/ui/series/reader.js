import { readerSource } from '../../domain/saga-reader.js';
import { htmlToPlainText } from '../../narrative/export.js';
import { uuid } from '../../core/utils.js';
import { display } from '../../domain/catalog.js';
import { approval, currentApproval, targetKey } from '../../domain/saga-reader.js';
import { btn, ic, esc, icon, tag, cover, title, dialog, bind, field } from './shared.js';
import { sources, choice, hint, line, bookLabel } from './saga-controls.js';
import { art } from './coast.js';

export function limitedView({ state, reader }) {
  const { entries } = reader;
  const change = btn('Cambiar límite', 'scope', 'eye');
  const note = hint('Solo ves textos revisados para lectores. El plan privado permanece oculto.');
  if (state.page === 'plan') {
    const story = entries.find((e) => e.kind === 'premise');
    return {
      html:
        title('Plan global', '', change) +
        `<section class="hero">${art(0, true)}<div class="eyebrow">Lo que sabe el lector</div><h2>${esc(story?.title || 'Trama principal')}</h2><p>${esc(story?.text || 'Sin resumen aprobado.')}</p></section><h2 class="mb">Objetivos por entrega</h2><div class="vols">${entries
          .filter((e) => e.kind === 'slot')
          .map(
            (e) =>
              `<article class="panel">${bookLabel(e.book)}<h3>${esc(e.title)}</h3><p>${esc(e.text)}</p></article>`
          )
          .join('')}</div>` +
        note,
    };
  }
  if (state.page === 'threads')
    return {
      html:
        title('Cabos sueltos', '', change) +
        `<div class="panel">${
          entries
            .filter((e) => e.kind === 'thread')
            .map((e) => line(e.title, e.text))
            .join('') || 'Sin cabos aprobados.'
        }</div>` +
        note,
    };
  return {
    html: `<section class="panel quiet">${ic('eye-slash')}<h2>Solo en vista de autor</h2><p>Esta herramienta puede revelar información posterior.</p>${change}</section>`,
  };
}
function edit(ctx, r) {
  const { s, plan, slots, bookOf, name, books, commit } = ctx;
  const pairs = [
    ['Trama principal', { kind: 'premise' }],
    ...slots.filter(bookOf).map((v) => ['Objetivo · ' + name(v), { kind: 'slot', id: v.id }]),
    ...s.catalog.map((e) => [
      'Ficha · ' + display(e) + ' · ' + e.origin.label,
      { kind: 'entry', id: e.id },
    ]),
    ...plan.threads.map((t) => ['Cabo · ' + t.title, { kind: 'thread', id: t.id }]),
    ...books.flatMap((b) =>
      sources(b)
        .filter((x) => ['chapter', 'scene'].includes(x.ref.kind))
        .map((x) => ['Texto · ' + b.name + ' · ' + x.label, x.ref])
    ),
  ];
  const opts = pairs.map(([name]) => name);
  const current = r ? pairs.findIndex(([, t]) => targetKey(t) === targetKey(r.target)) : 0;
  const visible = Object.fromEntries(books.map((b) => [b.id, b.name]));
  const d = dialog(
    r ? 'Revisar versión' : 'Aprobar texto para lectores',
    hint(
      'Escribe únicamente lo que se puede compartir. Para una ficha, cada campo puede tener varias versiones. Una nueva versión sustituye a la anterior desde el libro indicado.'
    ) +
      choice('target', 'Origen', opts, String(current)) +
      '<details data-origin><summary>Consultar el original privado</summary><p class="whitespace-pre-wrap" style="max-height:10rem;overflow:auto"></p></details>' +
      choice('from', 'Visible desde', visible, r?.visibleFromBookId) +
      field('field', 'Campo', r?.field || 'Resumen', true) +
      field('title', 'Título para lectores', r?.title, true) +
      field('text', 'Texto para lectores', r?.text, true, true) +
      field('date', 'Fecha pública del suceso (opcional)', r?.date) +
      (r ? btn('Retirar versión', 'revoke', 'trash', 'danger') : ''),
    'Aprobar',
    (v) => {
      const target = pairs[v.target][1],
        visibleFromBookId = v.from;
      const stamp = approval(ctx, target, v.from);
      if (!stamp) throw new Error('Selecciona una entrega igual o posterior al origen real.');
      if (
        plan.readerEntries.some(
          (x) =>
            x !== r &&
            !x.detached &&
            targetKey(x.target) === targetKey(target) &&
            x.field === v.field &&
            x.visibleFromBookId === v.from
        )
      )
        throw new Error('Ya hay una versión de ese campo para esa entrega. Edita la existente.');
      const next = {
        id: r?.id || uuid(),
        target,
        visibleFromBookId,
        ...stamp,
        title: v.title,
        text: v.text,
        field: v.field,
        date: v.date,
      };
      if (r) plan.readerEntries[plan.readerEntries.indexOf(r)] = next;
      else plan.readerEntries.push(next);
      commit();
    }
  );
  const origin = d.querySelector('[name=target]');
  const update = () => {
    const t = pairs[origin.value][1];
    const source = readerSource(s, plan, books, t);
    const lines = source && typeof source === 'object' ? Object.values(source) : [source];
    d.querySelector('[data-origin] p').textContent =
      lines
        .filter(Boolean)
        .map((v) => htmlToPlainText(String(v)))
        .join('\n') || 'Aún sin texto.';
    const from = d.querySelector('[name=from]');
    const earliest = books.findIndex(
      (b) => b.id === (t.bookId || slots.find((v) => t.kind === 'slot' && v.id === t.id)?.bookId)
    );
    for (const option of from.options) option.disabled = option.index < earliest;
    if (from.selectedIndex < earliest) from.selectedIndex = earliest;
    d.querySelector('[name=date]').parentElement.hidden = !s.catalog.some(
      (e) => e.id === t.id && t.kind === 'entry' && e.kind === 'event'
    );
  };
  origin.onchange = update;
  update();
  bind(d, () =>
    dialog(
      'Retirar versión',
      '<p>Se quitará esta redacción de las vistas de lectura. La versión anterior podrá volver a verse.</p>',
      'Retirar',
      () => {
        d.close();
        plan.readerEntries.splice(plan.readerEntries.indexOf(r), 1);
        commit();
      }
    )
  );
}
export function readerView(ctx) {
  const { books, reader, plan, go, cut } = ctx;
  const visible = reader ? reader.books.length : books.length;
  const cards = [
    `<button class="${reader ? '' : 'active'}" data-sg="cut"><span class="badge">${ic('feather-pointed')}</span><h3>Vista de autor</h3></button>`,
    ...books.map(
      (b, i) =>
        `<button data-sg="cut:${i}" class="${cut === b.id ? 'active' : ''}">${i >= visible ? ic('lock') + bookLabel(i) : cover(b, i, 'mini') + '<div>' + bookLabel(i) + '<h3>' + esc(b.name) + '</h3></div>'}</button>`
    ),
  ];
  const entries = reader ? reader.entries : plan.readerEntries;
  const html =
    title(
      'Control de spoilers',
      'Elige qué puede ver alguien que lee la serie por primera vez.',
      reader || !books.length ? '' : btn('Aprobar texto', 'approve', 'plus', 'main')
    ) +
    `<div class="panel"><div class="eyebrow">Orden de publicación</div><div class="cuts">${cards.join('')}</div><p>El corte incluye la entrega elegida. Las precuelas se muestran cuando se publican, aunque ocurran antes.</p></div>
 <div class="grid top" style="align-items:start"><section class="panel"><div class="eyebrow">${reader ? 'Vista previa' : 'Versiones para lectores'}</div>
 ${entries.map((e, i) => `<div class="line"><div class="grow">${reader ? bookLabel(e.index) : tag(currentApproval(ctx, e) ? books.find((b) => b.id === e.visibleFromBookId).name + ' · ' + e.field : 'Requiere revisión')}<h3>${esc(e.title)}</h3><p>${esc(e.text)}</p></div>${reader ? '' : icon('pen', 'approve:' + i, 'Editar versión')}</div>`).join('') || '<p>' + (!books.length ? 'Añade una entrega para empezar.' : reader ? 'Sin material aprobado para este límite.' : 'Pulsa Aprobar texto para preparar una ficha, un objetivo o un fragmento.') + '</p>'}</section>
 <section class="panel"><h2>${esc(ctx.audience)}</h2><p>El límite se aplica a las vistas de planificación, las búsquedas de la serie, las estadísticas y los documentos. Al salir de la serie vuelves a tu biblioteca privada.</p><hr>
 ${hint('El JSON conserva secretos, notas e historial. Compártelo solo con personas de confianza.')}<div class="row mt">${btn('Preparar documento', 'documents', 'file-arrow-down', 'main')}</div></section></div>`;
  return {
    html,
    action(a, x) {
      if (a === 'documents') go('documents');
      if (a === 'cut') go('spoilers', { cut: books[x]?.id });
      if (a === 'approve' && !reader) edit(ctx, entries[x]);
    },
  };
}
