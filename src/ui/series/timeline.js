import { confirmCatalog } from './catalog.js';
import { uuid } from '../../core/utils.js';
import { storyDay } from '../../narrative/story-time.js';
import { display } from '../../domain/catalog.js';
import { equivalence, timeline, overlaps } from '../../domain/series-time.js';
import { esc, ic, btn, icon, field, seg, select, title, dialog } from './shared.js';

const precisions = { exact: 'Fecha exacta', approximate: 'Fecha aproximada', unknown: 'Sin fecha' };
const origins = (e) => e.rows.map((r) => r.book.name).join(' · ') || 'Serie';
const opts = (index, kind) =>
  Object.fromEntries(
    index.list
      .filter((e) => e.kind === kind)
      .map((e) => [e.id, display(e) + ' · ' + e.origin.label])
  );
const dateText = (ev) => (ev.precision === 'unknown' ? 'Sin fecha' : ev.dateLabel || 'Sin fecha');
function calendarDialog(ctx) {
  const { s, save } = ctx;
  if (!s.calendars.length)
    return dialog(
      'Calendarios',
      '<p>Las fechas civiles se comparan directamente. Para usar un calendario ficticio, créalo en la línea de tiempo de una entrega. Después podrás indicar aquí una fecha equivalente.</p>'
    );
  const d = dialog(
    'Equivalencias de calendarios',
    `<p>Elige un día que represente el mismo momento en ambos calendarios. Un día de tu mundo debe durar un día civil. Sin equivalencia, las fechas se agrupan por separado.</p>
 ${select(
   'calendar',
   s.calendars.map((c, i) => c.name + ' · ' + (i + 1)),
   '0',
   'Calendario'
 )}
 <p data-example></p>${field('fiction', 'Día del calendario ficticio') + field('civil', 'Día civil (DD/MM/AAAA)')}
 <label><input type="checkbox" name="clear"> Retirar esta equivalencia</label>`,
    'Guardar',
    (v) => {
      const cal = s.calendars[v.calendar];
      const eq = v.clear ? null : equivalence(cal, v.fiction, v.civil);
      s.equivalences = s.equivalences.filter((x) => x.calendarId !== cal.id);
      if (eq) s.equivalences.push(eq);
      save('timeline');
    }
  );
  const picker = d.querySelector('select');
  picker.onchange = () => {
    const cal = s.calendars[picker.value],
      eq = s.equivalences.find((x) => x.calendarId === cal.id);
    d.querySelector('[data-example]').textContent = 'Ejemplo · 3 ' + cal.months[0].name + ' 12';
    for (const k of ['fiction', 'civil']) d.querySelector('[name=' + k + ']').value = eq?.[k] || '';
    d.querySelector('[name=clear]').checked = false;
  };
  picker.onchange();
}
function eventDialog(ctx, entry) {
  const { s, index, save } = ctx;
  const old = entry?.common || {};
  const refs = (kind, key) =>
    Object.entries(opts(index, kind))
      .map(
        ([id, t]) =>
          `<label class="flex"><input type="checkbox" name="${key}" value="${esc(id)}" ${entry?.[key]?.includes(id) ? 'checked' : ''}>${esc(t)}</label>`
      )
      .join('');
  const source = entry?.rows.length;
  const fields = source
    ? `<p>Este suceso procede de ${esc(origins(entry))}. Puedes asociar personajes y lugares de la serie. La fecha de cada entrega se edita en su libro.</p>`
    : field('title', 'Título', old.title, true) +
      select('precision', precisions, old.precision, 'Precisión') +
      select(
        'calendarId',
        { '': 'Civil', ...Object.fromEntries(s.calendars.map((c) => [c.id, c.name])) },
        entry?.calendarId,
        'Calendario'
      ) +
      field('dateLabel', 'Fecha · 12/10/1986 o 3 Bruma 12', old.dateLabel) +
      `<div class="grid"><label class="field">Hora<input type="time" name="startTime" value="${esc(old.startTime)}"></label><label class="field">Hora final<input type="time" name="endTime" value="${esc(old.endTime)}"></label></div>` +
      field('content', 'Descripción', old.content, false, true);
  dialog(
    source ? 'Vínculos del suceso' : entry ? 'Editar suceso' : 'Suceso de la serie',
    fields +
      `<details><summary>Personajes y lugares</summary><div class="stack mt-3">${refs('character', 'characterRefs') + refs('place', 'placeRefs') || 'Agrega fichas en los libros para vincularlas aquí.'}</div></details>`,
    'Guardar suceso',
    (v, form) => {
      const e = entry
        ? s.catalog.find((x) => x.id === entry.id)
        : { id: uuid(), kind: 'event', origin: { label: s.name }, revision: 0 };
      if (!source) {
        const { title, dateLabel, precision, startTime, endTime, content, calendarId } = v;
        const cal = s.calendars.find((c) => c.id === calendarId);
        if (precision === 'exact' && !storyDay(dateLabel, cal))
          throw new Error('Escribe una fecha válida o elige Fecha aproximada o Sin fecha.');
        if (endTime && (!startTime || endTime < startTime))
          throw new Error('Comprueba la hora de inicio y fin.');
        e.common = { ...old, title, dateLabel, precision, startTime, endTime, content };
        e.calendarId = calendarId;
      }
      for (const k of ['characterRefs', 'placeRefs']) e[k] = new FormData(form).getAll(k);
      e.revision++;
      if (!entry) s.catalog.push(e);
      save('timeline');
    }
  );
}
const line = (r) =>
  `<div class="eyebrow">${esc(origins(r.entry))}</div><h3 class="my-1">${esc(r.ev.title || 'Sin título')}</h3><small>${esc([dateText(r.ev), r.ev.startTime, r.ev.narrativeDate].filter(Boolean).join(' · '))}</small>`;
export function timeSummary(ctx) {
  const rows = timeline(ctx.s, ctx.index, ctx.books);
  return `<div class="panel"><div class="between"><h2>Línea de tiempo</h2>${icon('arrow-right', 'go:timeline', 'Ir a la cronología')}</div>${
    rows
      .slice(0, 2)
      .map(
        (r) =>
          `<div class="line"><span class="badge">${ic('calendar-days')}</span><div class="grow"><strong>${esc(r.ev.title)}</strong><br><small>${esc(dateText(r.ev))} · ${esc(origins(r.entry))}</small></div>${icon('chevron-right', 'go:timeline', 'Ver suceso')}</div>`
      )
      .join('') || '<p>Añade un suceso propio de la serie o crea uno en un libro.</p>'
  }</div>`;
}
export function timeView(ctx) {
  const { s, index, books, state } = ctx;
  const { mode = 'chrono', source = '', character = '', place = '', offset = 0 } = state;
  const rows = timeline(s, index, books, state);
  const canMove = mode === 'narrative' && !source && !character && !place;
  const header =
    title(
      'Línea de tiempo',
      'Acontecimientos de la serie y de cada entrega.',
      btn('Calendarios', 'cal', 'calendar-days')
    ) +
    `<div class="between mb">${seg({ chrono: 'Cronológico', narrative: 'Narrativo' }, mode, 'mode')}${btn('Añadir suceso', 'event', 'plus', 'main')}</div>
 <div class="row mb">${select('source', { '': 'Todos los orígenes', ...Object.fromEntries(books.map((b) => [b.id, b.name])), series: 'Serie' }, source, 'Filtrar por libro') + select('characterRef', { '': 'Todos los personajes', ...opts(index, 'character') }, character, 'Filtrar por personaje') + select('placeRef', { '': 'Todos los lugares', ...opts(index, 'place') }, place, 'Filtrar por lugar')}</div>`;
  const content =
    header +
    `<div class="timeline top">${rows
      .slice(offset, offset + 60)
      .map((r, j) => {
        const i = j + offset;
        const { ev, entry } = r;
        const parallel = rows.some((t) => overlaps(r, t));
        return `<div class="day"><strong>${esc(dateText(ev))}</strong><small>${esc([ev.precision === 'approximate' ? 'Aprox.' : '', ev.startTime, r.group.startsWith('fiction:') ? r.calendar.name + ' · Sin equivalencia' : ''].filter(Boolean).join(' · '))}</small></div><div class="event"><div class="panel between"><div class="grow"><div class="eyebrow">${esc(origins(entry))}</div><h3 class="my-1">${esc(ev.title || 'Sin título')}</h3><small>${esc([ev.narrativeDate, ...r.related.map(display)].filter(Boolean).join(' · '))}</small></div>
 ${parallel ? btn('Simultáneos', 'sim:' + i, 'clock', 'link') : ''}
 ${canMove ? icon('chevron-up', 'earlier:' + i, 'Adelantar', !i) + icon('chevron-down', 'later:' + i, 'Retrasar', i === rows.length - 1) : ''}
 ${icon(entry.rows.length ? 'link' : 'pen', 'event:' + i, entry.rows.length ? 'Vincular fichas' : 'Editar suceso')}${entry.rows.length ? '' : icon('trash', 'dropEvent:' + i, 'Eliminar suceso')}</div></div>`;
      })
      .join(
        ''
      )}</div>${!rows.length ? '<p class="panel">Sin sucesos. Revisa los filtros o pulsa Añadir suceso.</p>' : ''}
 <div class="between">${offset ? btn('Anteriores', 'prev') : ''}${rows.length > offset + 60 ? btn('Siguientes', 'next') : ''}</div>`;
  function connect(root) {
    for (const [name, k] of [
      ['characterRef', 'character'],
      ['placeRef', 'place'],
      ['source', 'source'],
    ]) {
      const el = root.querySelector('[name=' + name + ']');
      el.onchange = () => ctx.go('timeline', { ...state, [k]: el.value, offset: 0 });
    }
    return (a, x) => {
      const i = Number(x),
        r = rows[i];
      if (a === 'dropEvent') return confirmCatalog(ctx, r.entry, 'timeline');
      if (a === 'cal') calendarDialog(ctx);
      if (a === 'event') eventDialog(ctx, r?.entry);
      if (a === 'mode') ctx.go('timeline', { ...state, mode: x, offset: 0 });
      if (a === 'prev' || a === 'next')
        ctx.go('timeline', { ...state, offset: offset + (a === 'prev' ? -60 : 60) });
      if (a === 'sim')
        dialog(
          'Mientras tanto…',
          rows
            .filter((t) => t === r || overlaps(r, t))
            .map((t) => `<div class="panel">${line(t)}</div>`)
            .join('')
        );
      if (a === 'earlier' || a === 'later') {
        const ids = rows.map((t) => t.entry.id);
        ids.splice(i, 1);
        ids.splice(i + (a === 'earlier' ? -1 : 1), 0, r.entry.id);
        s.narrativeOrder = ids;
        ctx.save('timeline', state);
      }
    };
  }
  return { content, connect };
}
