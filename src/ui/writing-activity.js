import { showTrends } from './writing-trends.js';
import { localDay, weekdays } from '../domain/writing-plan.js';
import { activityDays, monthDates, adjacentMonth } from '../domain/writing-activity.js';
import { isWorkday } from '../domain/writing-schedule.js';
import { dayLabel } from './writing-controls.js';
import { esc } from './planning.js';

function monthName(month) {
  return new Date(month + '-01').toLocaleDateString('es', { month: 'long', timeZone: 'UTC' });
}
function balance(day) {
  return `${day.typed} escritas · ${day.pasted} pegadas · ${day.deleted} eliminadas · ${day.typed + day.pasted - day.deleted} netas · ${Math.floor(day.ms / 60000)} min`;
}
function monthGrid(month, days, selected, today, yearly, max) {
  const dates = monthDates(month);
  const offset = (new Date(dates[0]).getUTCDay() + 6) % 7;
  const buttons = dates
    .map((date, i) => {
      const day = days.get(date);
      const value = day?.credit || 0;
      const shade = day ? Math.max(1, Math.ceil((4 * value) / max)) : 0;
      const label =
        dayLabel(date) + (day ? ' · ' + balance(day) : '') + (day?.met ? ' · Meta alcanzada' : '');
      return `<button data-day="${date}" data-shade="${shade}" aria-label="${label}" title="${label}" aria-pressed="${selected === date}" ${date === today ? 'aria-current="date"' : ''} ${i === 0 ? 'style="grid-column:' + (offset + 1) + '"' : ''}>${yearly ? '' : `${i + 1}<small>${day?.met ? '✓ ' : ''}${day ? value : ' '}</small>`}</button>`;
    })
    .join('');
  return `<section>${yearly ? `<h4>${monthName(month)}</h4>` : ''}<div class="nl-month">${weekdays.map((d) => `<span>${d === 'Miércoles' ? 'X' : d[0]}</span>`).join('')}${buttons}</div></section>`;
}
export function activity(body, plan, go) {
  const today = localDay(),
    days = activityDays(plan);
  let selected = today,
    yearly = false;
  body.innerHTML = `<article><h3>Calendario de actividad</h3>
 <div class="nl-actions"><button data-period="month">Mes</button><button data-period="year">Año</button>
 <button data-offset="-1" aria-label="Periodo anterior">←</button><b data-caption></b><button data-offset="1" aria-label="Periodo siguiente">→</button><button data-offset="0">Hoy</button></div>
 <p>Selecciona un día para ver las sesiones. El color indica actividad y se intensifica con las palabras que cuentan para la meta. ✓ indica una meta diaria alcanzada.</p>
 <div data-calendar></div>
 <div data-detail aria-live="polite"></div></article>`;
  showTrends(body, plan);
  const grid = body.querySelector('[data-calendar]');
  function detail() {
    const day = days.get(selected);
    const entry = plan.journal.find((e) => e.date === selected);
    const rows = day?.rows.map((s) => `<li>${s.type} · ${balance(s)}</li>`).join('');
    body.querySelector('[data-detail]').innerHTML =
      `<h3>${dayLabel(selected)} · ${isWorkday(plan, selected) ? 'Día de escritura' : 'Descanso'}</h3>
 ${day ? `<p>${balance(day)}</p><p>${day.credit} palabras para la meta${day.daily ? ' de ' + day.daily : ''}</p><details><summary>Sesiones (${day.rows.length})</summary><ul>${rows}</ul></details>` : '<p>Sin actividad registrada.</p>'}
 ${entry ? `<p>${esc(entry.note || entry.next)}</p>` : ''}
 ${selected <= today ? `<button data-diary>${entry ? 'Ver entrada' : 'Escribir en el diario'}</button>` : ''}`;
    const button = body.querySelector('[data-diary]');
    if (button) button.onclick = () => go('Diario', selected);
  }
  function draw() {
    const month = selected.slice(0, 7),
      year = selected.slice(0, 4);
    const months = yearly
      ? Array.from({ length: 12 }, (_, i) => year + '-' + String(i + 1).padStart(2, '0'))
      : [month];
    const max = Math.max(
      1,
      ...months.flatMap((m) => monthDates(m).map((d) => days.get(d)?.credit || 0))
    );
    body.querySelector('[data-caption]').textContent = yearly
      ? year
      : monthName(month) + ' ' + year;
    body
      .querySelectorAll('[data-period]')
      .forEach((b) => b.setAttribute('aria-pressed', (b.dataset.period === 'year') === yearly));
    grid.classList.toggle('nl-year', yearly);
    grid.innerHTML = months.map((m) => monthGrid(m, days, selected, today, yearly, max)).join('');
    detail();
  }
  grid.onclick = (e) => {
    const b = e.target.closest('[data-day]');
    if (!b) return;
    grid.querySelector('[aria-pressed=true]')?.setAttribute('aria-pressed', false);
    b.setAttribute('aria-pressed', true);
    selected = b.dataset.day;
    detail();
    if (yearly) body.querySelector('[data-detail]').scrollIntoView({ block: 'nearest' });
  };
  body.querySelectorAll('[data-period]').forEach(
    (b) =>
      (b.onclick = () => {
        yearly = b.dataset.period === 'year';
        draw();
      })
  );
  body.querySelectorAll('[data-offset]').forEach(
    (b) =>
      (b.onclick = () => {
        const offset = Number(b.dataset.offset);
        selected = offset
          ? adjacentMonth(selected.slice(0, 7), offset * (yearly ? 12 : 1)) + '-01'
          : today;
        draw();
      })
  );
  draw();
}
