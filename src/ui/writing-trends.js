import { trends } from '../domain/writing-activity.js';
import { dayLabel } from './writing-controls.js';

function bars(rows) {
  const max = Math.max(1, ...rows.map((row) => Math.abs(row.value)));
  return rows
    .map(
      ({ label, value }) =>
        `<div class="nl-bar"><span>${label}</span><i aria-hidden="true" style="width:${(100 * Math.abs(value)) / max}%" class="${value < 0 ? 'negative' : ''}"></i><b>${value}</b></div>`
    )
    .join('');
}
export function showTrends(body, plan) {
  const article = document.createElement('article');
  body.append(article);
  article.innerHTML = `<h3>Tendencias de escritura</h3>
 <div class="nl-actions">
 <label>Periodo <select name="nl-period-days" data-period-days><option value="7">Últimos 7 días</option><option value="30">Últimos 30 días</option><option value="90">Últimos 90 días</option></select></label>
 <label>Medida <select name="nl-measure" data-measure><option value="typed">Escritas</option><option value="net">Netas</option><option value="pasted">Pegadas</option><option value="deleted">Eliminadas</option><option value="ms">Minutos</option></select></label>
 </div><div data-trends aria-live="polite"></div>`;
  const period = article.querySelector('[data-period-days]'),
    metric = article.querySelector('[data-measure]');
  function draw() {
    const { total, previous, series, active, byType } = trends(plan, +period.value);
    const field = metric.value;
    const value = (row) => (field === 'ms' ? Math.floor(row.ms / 60000) : row[field]);
    const change = value(total) - value(previous);
    const time = [...byType]
      .filter(([, ms]) => ms > 0)
      .map(([label, ms]) => ({ label, value: Math.floor(ms / 60000) }));
    const labels = series.map((s) => ({
      label:
        s.start === s.end
          ? dayLabel(s.start)
          : dayLabel(s.start).slice(0, -5) + ' – ' + dayLabel(s.end).slice(0, -5),
      value: value(s),
    }));
    article.querySelector('[data-trends]').innerHTML =
      `<p>${metric.selectedOptions[0].textContent} · <strong>${value(total)}</strong> · ${change > 0 ? '+' : ''}${change} frente a los ${period.value} días anteriores</p>
 <p>${active} días con actividad · ${active ? Math.round(total.typed / active) : 0} palabras escritas por día activo</p>
 ${active ? bars(labels) : '<p>Escribe en tu libro o anota una sesión para ver el gráfico.</p>'}
 ${time.length ? '<h3>Minutos por actividad</h3>' + bars(time) : ''}`;
  }
  period.onchange = metric.onchange = draw;
  draw();
}
