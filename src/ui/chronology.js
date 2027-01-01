import { sortByOrder } from '../core/utils.js';
import { compareRows, sceneRows, describeScene } from '../narrative/continuity.js';
import { storyDay } from '../narrative/story-time.js';
import { esc, options, people } from './planning.js';
import { openScene } from './continuity.js';

function entries(book) {
  const scenes = sceneRows(book);
  // El intervalo con el final más lejano cubre los posibles solapamientos siguientes.
  let last;
  for (const row of scenes
    .filter((r) => r.from !== null && !r.inverted && r.comparable)
    .sort(compareRows)) {
    if (last?.start.scale !== row.start.scale) last = null;
    if (last && (last.from === row.from || last.until > row.from))
      row.concurrent = last.concurrent = true;
    if (!last || (row.until ?? row.from) >= (last.until ?? last.from)) last = row;
  }
  const events = new Map(
    sortByOrder(book.events, 'sortKey').map((event) => [
      event.id,
      {
        event,
        start: storyDay(event.dateLabel, book.storyCalendar),
        people: [],
        plots: [],
        places: [],
        label: event.dateLabel,
      },
    ])
  );
  for (const link of book.relationships) {
    const item = events.get(link.to.id);
    if (!item) continue;
    if (link.type === 'character_event') item.people.push(link.from.id);
    if (link.type === 'place_event') item.places.push(link.from.id);
    if (link.type === 'plot_event') item.plots.push(link.from.id);
  }
  const result = [];
  for (const row of scenes) {
    const { scene } = row;
    result.push({
      ...row,
      label: scene.storyDate,
      plots: scene.plotIds || [],
      places: [scene.placeId],
    });
    for (const id of scene.eventIds || []) {
      if (events.has(id)) result.push(events.get(id));
      events.delete(id);
    }
  }
  return result.concat([...events.values()]);
}

function bucket(item, zoom) {
  const { start: d, scene: s, label } = item;
  if (!d) return label || 'Sin fecha';
  if (zoom === 'month') {
    if (d.scale === 'relative')
      return 'Días ' + (Math.floor((d.day - 1) / 30) * 30 + 1) + '–' + Math.ceil(d.day / 30) * 30;
    if (d.scale === 'civil') return d.month + '/' + d.year;
    return label.trim().replace(/^\d+\s+/, '');
  }
  const day =
    d.scale === 'civil'
      ? d.date + '/' + d.month + '/' + d.year
      : d.scale === 'relative'
        ? 'Día ' + d.day
        : label.trim();
  return zoom === 'hour'
    ? day + ' · ' + (s?.storyTime?.slice(0, 2) ? s.storyTime.slice(0, 2) + ':00' : 'Sin hora')
    : day;
}

export function showChronology(app, book, main, back) {
  const chars = people(book),
    names = new Map(chars.map((c) => [c.id, c.name]));
  const items = entries(book);
  main.innerHTML = `<div class="nl-view-wide nl-organize nl-continuity">
 <button data-events>← Eventos</button>
 <h2>Cronología visual</h2>
 <p>Elige una escena o evento para abrirlo. Cada columna reúne inicios del mismo periodo. Los calendarios se ordenan por separado.</p>
 <div class="nl-actions">
 <select name="nl-chronology-order" aria-label="Orden"><option value="time">Orden cronológico</option><option value="story">Orden narrativo</option></select>
 <select name="nl-chronology-zoom" aria-label="Zoom temporal"><option value="month">Meses</option><option value="day" selected>Días</option><option value="hour">Horas</option></select>
 <select name="nl-chronology-character" aria-label="Personaje">${options(chars, '', 'Todos los personajes')}</select>
 <select name="nl-chronology-place" aria-label="Lugar">${options(book.places, '', 'Todos los lugares')}</select>
 <select name="nl-chronology-plot" aria-label="Trama">${options(book.plots, '', 'Todas las tramas')}</select>
 </div><p data-help class="mt-3"></p>
 <div class="nl-chronology" tabindex="0" role="region" aria-label="Escenas y eventos"></div></div>`;
  main.querySelector('[data-events]').onclick = back;
  const grid = main.querySelector('.nl-chronology');
  const [order, zoom, person, place, plot] = main.querySelectorAll('.nl-actions select');
  let visible = [];
  function render() {
    visible = items.filter(
      (r) =>
        (!person.value || r.people.includes(person.value)) &&
        (!place.value || r.places.includes(place.value)) &&
        (!plot.value || r.plots.includes(plot.value))
    );
    const narrative = order.value === 'story';
    zoom.disabled = narrative;
    if (!narrative) visible.sort(compareRows);
    main.querySelector('[data-help]').textContent = narrative
      ? 'Cada evento sigue a su primera escena vinculada. Los demás aparecen al final.'
      : 'Las fechas libres sin equivalencia aparecen al final.';
    const columns = new Map(),
      lanes = new Map();
    visible.forEach((r, n) => {
      const title = narrative
        ? n + 1 + ' · ' + (r.chapter?.title || 'Evento')
        : bucket(r, zoom.value);
      const key = narrative ? n : (r.start?.scale || 'text') + ':' + title.toLowerCase();
      if (!columns.has(key)) columns.set(key, { title, index: columns.size + 2 });
      const col = columns.get(key).index;
      const ids = r.people.filter((id) => names.has(id) && (!person.value || person.value === id));
      for (const id of ids.length ? new Set(ids) : [null]) {
        if (!lanes.has(id)) lanes.set(id, new Map());
        const cells = lanes.get(id);
        if (!cells.has(col)) cells.set(col, []);
        cells.get(col).push(n);
      }
    });
    if (!visible.length) {
      grid.textContent = 'Sin escenas ni eventos para esta selección.';
      return;
    }
    grid.style.setProperty('--columns', columns.size);
    const html = ['<strong>Personaje</strong>'];
    for (const { title } of columns.values()) html.push('<strong>' + esc(title) + '</strong>');
    let line = 1;
    for (const [id, cells] of lanes) {
      line++;
      html.push(`<b style="grid-row:${line}">${esc(names.get(id) || 'Sin personaje')}</b>`);
      for (const [col, indices] of cells) {
        html.push(`<div style="grid-area:${line}/${col}">`);
        for (const n of indices) {
          const r = visible[n];
          html.push(`<button data-entry="${n}" class="${r.event ? 'nl-event' : ''}">
        <small>${esc(r.chapter?.title || 'Evento')}</small>
        <strong>${esc((r.scene || r.event).title)}</strong>
        <small>${esc(r.event ? r.label : describeScene(r))}</small>
        ${r.concurrent ? '<small>↔ Escena simultánea</small>' : ''}</button>`);
        }
        html.push('</div>');
      }
    }
    grid.innerHTML = html.join('');
    grid.scrollLeft = 0;
  }
  for (const field of [order, zoom, person, place, plot]) field.onchange = render;
  grid.onclick = (e) => {
    const r = visible[e.target.closest('button')?.dataset.entry];
    if (!r) return;
    if (r.scene) openScene(app, r);
    else {
      app.state.timelineEventId = r.event.id;
      back();
      main.querySelector('[data-ev-title]')?.focus();
    }
  };
  render();
}
