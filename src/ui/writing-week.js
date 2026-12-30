import { dayLabel, numberInput, chooseDays } from './writing-controls.js';
import { localDay, shift, totals, weekdays } from '../domain/writing-plan.js';
import { weeklyPlan, setWeek, isWorkday } from '../domain/writing-schedule.js';
import { esc } from './planning.js';

export function weekSummary(book, p) {
  const week = weeklyPlan(p, localDay());
  const active = week.days.filter((d) => isWorkday(p, shift(week.date, d)));
  const chapters = book.chapters.filter((ch) => week.chapters.includes(ch.id));
  const minutes = totals(p.sessions, week.date, shift(week.date, 6)).ms / 60000;
  return `<article><h3>Tu semana</h3>
 <p>${active.map((i) => weekdays[i]).join(' · ') || 'Semana de descanso'}</p>
 ${week.minutes ? `<p>${Math.floor(minutes)} de ${week.minutes * active.length} minutos previstos</p>` : ''}
 <div class="nl-actions">${chapters.map((ch) => `<button data-focus-chapter="${esc(ch.id)}">Abrir ${esc(ch.title)}</button>`).join('')}<button data-open="Semana">Planificar semana</button></div></article>`;
}
export function showWeek(body, book, p, save, date = localDay()) {
  const week = weeklyPlan(p, date);
  const custom = p.weeks.includes(week);
  body.innerHTML = `<article><h3>${dayLabel(week.date)} – ${dayLabel(shift(week.date, 6))}</h3>
 <div class="nl-actions"><button data-offset="-7">← Anterior</button><button data-offset="0">Esta semana</button><button data-offset="7">Siguiente →</button></div></article>
 <form><article class="nl-fields">
 <p class="wide">Elige los días y el tiempo que quieras dedicar al libro solo esta semana. Las vacaciones tienen prioridad. Deja todos los días sin marcar para descansar.</p>
 ${chooseDays(week.days)}
 ${numberInput('Minutos por día de escritura', 'minutes', week.minutes, 1440)}
 <p class="wide" role="status"></p>
 <fieldset class="wide"><legend>Capítulos prioritarios</legend>
 <p>Los tendrás a mano en el resumen durante esta semana.</p>
 ${book.chapters.map((ch) => `<label><input type="checkbox" name="chapter" value="${esc(ch.id)}" ${week.chapters.includes(ch.id) ? 'checked' : ''}> ${esc(ch.title)}</label>`).join('') || '<p>Crea un capítulo para poder elegirlo aquí.</p>'}
 </fieldset></article>
 <div class="nl-actions"><button class="nl-primary">Guardar semana</button>${custom ? '<button type="button" data-reset-week>Volver al horario habitual</button>' : ''}</div></form>`;
  const form = body.querySelector('form');
  function read() {
    const data = new FormData(form);
    return {
      date: week.date,
      minutes: +data.get('minutes'),
      days: data.getAll('days').map(Number),
      chapters: data.getAll('chapter'),
    };
  }
  form.oninput = () => {
    const next = read();
    const draft = { ...p };
    setWeek(draft, next);
    const count = next.days.filter((i) => isWorkday(draft, shift(next.date, i))).length;
    body.querySelector('[role=status]').textContent =
      count +
      ' días disponibles · ' +
      (next.minutes ? count * next.minutes + ' minutos previstos' : 'Sin meta de tiempo');
  };
  form.oninput();
  form.onsubmit = (e) => {
    e.preventDefault();
    setWeek(p, read());
    save();
  };
  const reset = form.querySelector('[data-reset-week]');
  if (reset)
    reset.onclick = () => {
      p.weeks = p.weeks.filter((w) => w !== week);
      save();
    };
  body.querySelectorAll('[data-offset]').forEach(
    (button) =>
      (button.onclick = () => {
        const offset = +button.dataset.offset;
        showWeek(body, book, p, save, offset ? shift(week.date, offset) : localDay());
      })
  );
}
