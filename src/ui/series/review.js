import { htmlToPlainText } from '../../narrative/export.js';
import { uuid } from '../../core/utils.js';
import { display } from '../../domain/catalog.js';
import { predicates, subjectKinds } from '../../domain/saga.js';
import { reviewSaga } from '../../domain/saga-continuity.js';
import { btn, ic, tag, cover, esc, seg, dialog, field, bind, title, icon } from './shared.js';
import { hint, choice, pointInput, sourceText } from './saga-controls.js';

function fact(ctx, row) {
  const { plan, index, commit } = ctx;
  if (!ctx.books.length)
    return dialog(
      'Falta una entrega',
      '<p>Añade un libro antes de registrar un hecho.</p>',
      'Ir a Entregas',
      () => ctx.go('books')
    );
  const at = pointInput(ctx, 'at', 'Fuente en una entrega real', row?.at, false, true);
  const d = dialog(
    row ? 'Editar hecho' : 'Registrar hecho',
    choice('predicate', 'Comprobación', predicates, row?.predicate) +
      at.html +
      '<div class="stack" data-details></div>' +
      hint(
        'Si la escena o suceso ya tiene fecha y hora, déjalas vacías. Para comparar estados excluyentes indica también la hora.'
      ) +
      `<div class="grid">${field('date', 'Fecha · DD/MM/AAAA', row?.date)}${field('time', 'Hora · HH:MM', row?.time)}${field('endDate', 'Fin · fecha opcional', row?.endDate)}${field('endTime', 'Fin · hora opcional', row?.endTime)}</div>` +
      choice(
        'precision',
        'Precisión',
        {
          '': 'Usar la fuente',
          exact: 'Exacta',
          approximate: 'Aproximada',
          unknown: 'Desconocida',
        },
        row?.precision
      ) +
      field('note', 'Evidencia o contexto', row?.note, false, true) +
      (row ? btn('Eliminar hecho', 'remove', 'trash', 'danger') : ''),
    'Guardar',
    (v) => {
      if (!v.value || !v.subjectEntryId)
        throw new Error('Crea primero las fichas o la revelación indicadas.');
      for (const k of ['time', 'endTime'])
        if (v[k] && !/^([01]\d|2[0-3]):[0-5]\d$/.test(v[k]))
          throw new Error('Usa horas como 21:30.');
      if ((v.predicate === 'age' && !/^\d+$/.test(v.value)) || (v.min && !(Number(v.min) >= 0)))
        throw new Error('Usa un número positivo o cero.');
      const next = { id: row?.id || uuid(), ...v, at: at.get(v) };
      if (row) plan.facts[plan.facts.indexOf(row)] = next;
      else plan.facts.push(next);
      commit({ tab: 'facts' });
    }
  );
  const select = d.querySelector('[name=predicate]');
  function update() {
    const k = select.value;
    const opts = (kind) =>
      Object.fromEntries(
        index.list
          .filter((e) => e.kind === kind)
          .map((e) => [e.id, display(e) + ' · ' + e.origin.label])
      );
    const subjects = opts(subjectKinds[k]),
      values =
        k === 'heldBy'
          ? opts('character')
          : k === 'location'
            ? opts('place')
            : ['learn', 'use'].includes(k)
              ? Object.fromEntries(plan.reveals.map((r) => [r.id, r.title]))
              : null;
    const title =
      {
        age: 'Edad en esta fecha',
        heldBy: 'Poseedor exclusivo',
        location: 'Lugar',
        learn: 'Revelación aprendida',
        use: 'Revelación utilizada',
        rule: 'Valor permitido',
        action: 'Valor observado',
      }[k] || 'Estado exclusivo';
    d.querySelector('[data-details]').innerHTML =
      (!Object.keys(subjects).length || (values && !Object.keys(values).length)
        ? hint(
            'Necesitas fichas en Catálogo común y, para conocimientos, una revelación en Plan global.'
          )
        : '') +
      choice('subjectEntryId', 'Ficha del catálogo', subjects, row?.subjectEntryId) +
      (values
        ? choice('value', title, values, row?.value)
        : field('value', title, row?.value, true)) +
      (k === 'location'
        ? field('min', 'Minutos mínimos desde la ubicación anterior', row?.min || '0', true)
        : '');
  }
  select.onchange = update;
  update();
  bind(d, () =>
    dialog(
      'Eliminar hecho',
      '<p>Se retirará de la revisión. El manuscrito se conserva.</p>',
      'Eliminar',
      () => {
        d.close();
        plan.facts.splice(plan.facts.indexOf(row), 1);
        commit({ tab: 'facts' });
      }
    )
  );
}
export function reviewView(ctx) {
  const { plan, state, go, commit, index, books } = ctx;
  const { issues, unknown } = reviewSaga(ctx),
    tab = state.tab || 'open',
    list = issues.filter((a) => !!a.exception === (tab === 'except'));
  const r = list[state.pick] || list[0],
    n = issues.filter((a) => a.exception).length;
  const html =
    title(
      'Continuidad',
      'Contrasta las fuentes antes de cambiar el manuscrito.',
      btn('Registrar hecho', 'fact', 'plus', 'main')
    ) +
    `<div class="between mb">${seg({ open: 'Por revisar · ' + (issues.length - n), except: 'Excepciones · ' + n, facts: 'Hechos · ' + plan.facts.length }, tab, 'tab')}${btn('Preparar informe', 'report', 'file-lines', 'link')}${btn('Qué se revisa', 'rules', 'circle-question', 'link')}</div>` +
    (tab === 'facts'
      ? `<section class="panel">${plan.facts.map((f, i) => `<div class="line"><div class="grow"><small>${predicates[f.predicate]} · ${esc(sourceText(ctx, f.at))}</small><h3>${esc(display(index.byId.get(f.subjectEntryId)))}</h3><p>${esc([f.date, f.time, f.note].filter(Boolean).join(' · '))}</p>${unknown.includes(f) ? tag('Faltan datos comparables') : ''}</div>${icon('pen', 'fact:' + i, 'Editar hecho')}</div>`).join('') || 'Registra un hecho para comparar edades, lugares o conocimientos.'}</section>`
      : !r
        ? hint(
            tab === 'except'
              ? 'Aquí aparecerán los avisos justificados.'
              : 'Sin avisos pendientes. Registra hechos del mismo personaje para contrastarlos.'
          )
        : `<div class="grid split"><div class="stack choices">${list.map((a, i) => `<button data-sg="pick:${i}" class="${a === r ? 'active' : ''}">${ic('triangle-exclamation')}<div class="grow"><small>${predicates[a.ruleId] || (a.ruleId === 'simultaneous' ? 'Ubicación' : 'Fecha')}</small><h3>${esc(a.title)}</h3><p>${esc([...new Set(a.pair.map((x) => x.book.name))].join(' · '))}</p></div>${ic('chevron-right')}</button>`).join('')}</div>
 <section class="panel"><div class="eyebrow">${r.exception ? 'Excepción intencionada' : 'Posible contradicción'}</div><h2 class="mt">${esc(r.title)}</h2><p>${r.message}</p>
 ${r.pair.map((x) => `<article class="excerpt"><div class="flex">${cover(x.book, books.indexOf(x.book), 'mini')}<div><h3>${esc(x.book.name)}</h3><small>${esc(x.detail)}</small></div></div><div class="note">${esc(x.value)}${x.note ? ' · ' + esc(x.note) : ''}</div></article>`).join('')}
 ${r.exception ? hint(r.exception.reason) : ''}<div class="row mt">${btn(r.exception ? 'Volver a revisar' : 'Marcar como intencionado', 'except', 'check', 'main') + btn('Ver contexto', 'context', 'book-open')}</div></section></div>`) +
    (unknown.length
      ? `<p class="mt">Hechos con datos insuficientes · ${unknown.length}. Consulta Hechos.</p>`
      : '');
  return {
    html,
    action(a, x) {
      if (a === 'report') go('documents', { doc: 'report' });
      if (a === 'tab') go('review', { tab: x });
      if (a === 'pick') go('review', { tab, pick: x });
      if (a === 'fact') fact(ctx, plan.facts[x]);
      if (a === 'rules')
        dialog(
          'Qué se revisa',
          '<p>Se contrastan fechas del mismo suceso y ubicaciones simultáneas de un personaje vinculado o con punto de vista en dos libros. Para otras comprobaciones registra hechos con la misma ficha y fechas comparables.</p><p>Por ejemplo, registra cuándo Clara usa una clave y cuándo la aprende. Las edades usan la fecha de nacimiento. Para estados, objetos, relaciones o reglas se comparan valores excluyentes a la misma hora. Para viajes, indica la duración mínima al llegar.</p><p>Los calendarios necesitan una equivalencia para cruzarse. Una frase aislada no acredita una contradicción.</p>'
        );
      if (a === 'context')
        dialog(
          'Ver contexto',
          r.pair
            .map(
              (x) =>
                `<h3>${esc(x.book.name)}</h3><p>${esc(x.detail)} · ${esc(x.value)}</p><p>${esc(x.note)}</p><p class="note whitespace-pre-wrap">${esc(htmlToPlainText(x.context || ''))}</p>`
            )
            .join('')
        );
      if (a === 'except') {
        if (r.exception) {
          plan.exceptions.splice(plan.exceptions.indexOf(r.exception), 1);
          return commit();
        }
        dialog(
          'Excepción intencionada',
          field('reason', 'Motivo de la excepción', '', true, true) +
            hint('Si cambia la evidencia se volverá a revisar.'),
          'Guardar excepción',
          (v) => {
            const { ruleId, evidenceRefs, evidenceRevision } = r;
            plan.exceptions.push({
              id: uuid(),
              ruleId,
              evidenceRefs,
              evidenceRevision,
              reason: v.reason,
              createdAt: new Date().toISOString(),
            });
            commit({ tab: 'except' });
          }
        );
      }
    },
  };
}
