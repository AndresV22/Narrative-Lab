import { writingStreak } from '../domain/writing-activity.js';
import { activity } from './writing-activity.js';
import { milestones, upcoming } from './writing-milestones.js';
import { journal, nextStep } from './writing-journal.js';
import { weekSummary, showWeek } from './writing-week.js';
import { dayLabel, numberInput, chooseDays } from './writing-controls.js';
import { sessions } from './writing-sessions.js';
import { planOf, progress, localDay, saveTargets } from '../domain/writing-plan.js';
import { forecast } from '../domain/writing-schedule.js';
import { computeProgressWordStats } from '../narrative/export.js';
import { showToast } from './toast.js';

const n = (value) => value.toLocaleString('es-CL');
function meter(label, value, goal) {
  return `<section><h3>${label}</h3><strong>${n(value)}</strong> <span>${goal ? '/ ' + n(goal) : 'palabras'}</span>
 ${goal ? `<progress aria-label="${label}" max="${goal}" value="${Math.min(goal, value)}"></progress><small>${value >= goal ? 'Meta alcanzada' : 'Faltan ' + n(goal - value)}</small>` : ''}</section>`;
}
function streakSummary(plan) {
  const { current, best } = writingStreak(plan);
  return `<article><h3>Racha de escritura</h3><p>${current} días de escritura consecutivos · Mejor racha de ${best} días</p><p>Cuenta los días previstos con palabras para la meta. Los descansos se saltan y hoy tienes hasta el final del día.</p></article>`;
}
function summary(book, p) {
  const { total, goal } = computeProgressWordStats(book);
  const [day, week, month] = progress(p);
  const f = forecast(p, goal, total);
  let tip = 'Elige una meta diaria o semanal para estimar cuándo terminarás.';
  if (!goal) tip = 'Elige una extensión para el libro en Configuración.';
  else if (f.complete) tip = 'Alcanzaste la extensión prevista del libro.';
  else if (p.mode === 'deadline' && !f.workdays)
    tip = 'No quedan días disponibles. Revisa la fecha y los descansos.';
  else if (!f.scheduled) tip = 'Hoy es día de descanso.';
  else if (f.planned)
    tip = f.pending
      ? `Hoy quedan ${n(Math.min(f.pending, f.remaining))} palabras para seguir el plan.`
      : 'Ya cumpliste el ritmo de hoy.';
  return `<article class="nl-plan-summary"><h3>Tu manuscrito</h3>
 <strong>${n(total)}</strong> ${goal ? 'de ' + n(goal) : ''} palabras
 ${goal ? `<progress aria-label="Libro" value="${Math.min(total, goal)}" max="${goal}"></progress>` : ''}
 <h3>${tip}</h3>
 ${f.planned ? `<p>${p.mode === 'deadline' ? 'Fecha objetivo' : 'Final al ritmo elegido'} · ${dayLabel(f.planned)} ${f.workdays ? ' · ' + n(f.workdays) + ' días de escritura disponibles' : ''}</p>` : ''}
 ${f.remaining ? `<p>${f.estimated ? `Al ritmo reciente terminarías el ${dayLabel(f.estimated)} (${n(Math.round(f.pace))} palabras netas al día).` : 'La previsión aparecerá cuando haya avance neto positivo.'} Se consideran hasta 28 días, incluidos los descansos.</p>` : ''}
 <button data-open="Configuración">Ajustar metas</button></article>
 ${p.streaks ? streakSummary(p) : ''}
 ${upcoming(p, total)}
 <h3>Actividad de escritura</h3>
 <p>${p.includePaste ? 'Incluye las palabras pegadas.' : 'Solo cuentan las palabras escritas para las metas.'} Borrar texto reduce la extensión del libro, sin restar trabajo a tus metas.</p>
 <div class="nl-plan-grid">${meter('Hoy', day.credit, p.daily)}${meter('Esta semana', week.credit, p.weekly)}${meter('Este mes', month.credit, p.monthly)}</div>
 <article><h3>Balance de hoy</h3><p>${day.typed} escritas · ${day.pasted} pegadas · ${day.deleted} eliminadas · ${day.net} netas · ${Math.floor(day.ms / 60000)} min</p>
 </article>`;
}
function vacation(r = {}) {
  return `<div class="nl-actions"><label>Desde<input type="date" name="from" required value="${r.from || ''}"></label><label>Hasta<input type="date" name="to" required value="${r.to || ''}"></label><button type="button" data-remove>Quitar descanso</button></div>`;
}
function settings(root, book, p, save) {
  root.innerHTML = `<form><article class="nl-fields">
 <h3 class="wide">Metas de palabras</h3><p class="wide">La extensión se comparte con la ficha del libro. Usa 0 para dejar una meta sin definir.</p>
 ${numberInput('Extensión del libro', 'goal', book.wordGoal)}
 ${numberInput('Meta diaria', 'daily', p.daily)}
 ${numberInput('Meta semanal', 'weekly', p.weekly)}
 ${numberInput('Meta mensual', 'monthly', p.monthly)}
 </article><article class="nl-fields"><h3 class="wide">Cómo organizar tu tiempo</h3>
 <label>Plan<select name="mode"><option value="pace">A mi ritmo</option><option value="deadline">Con fecha objetivo</option></select></label>
 <label data-deadline>Fecha objetivo<input name="deadline" type="date" value="${p.deadline}"></label>
 <p class="wide" data-hint></p>
 ${chooseDays(p.days)}
 <div class="wide"><h3>Descansos y vacaciones</h3><div data-breaks>${p.breaks.map(vacation).join('')}</div>
 <button type="button" data-add-break>Añadir descanso</button></div></article>
 <article><h3>Registro local</h3>
 <label><input name="streaks" type="checkbox" ${p.streaks ? 'checked' : ''}> Mostrar rachas de escritura en el resumen</label>
 <label><input name="auto" type="checkbox" ${p.auto ? 'checked' : ''}> Registrar sesiones automáticamente</label>
 <p>Comienza al escribir en el manuscrito. Se pausa tras 5 minutos sin escribir o al ocultar la pestaña y termina tras 30 minutos de inactividad o al cerrar el libro.</p>
 <label><input name="includePaste" type="checkbox" ${p.includePaste ? 'checked' : ''}> Contar también las palabras pegadas para las metas</label></article>
 <p role="alert"></p><button class="nl-primary">Guardar planificación</button></form>
 ${
   p.history.length
     ? `<details><summary>Historial de metas</summary>${p.history
         .slice()
         .reverse()
         .map(
           (h) =>
             `<p>${dayLabel(h.date)} · Día ${h.daily} · Semana ${h.weekly} · Mes ${h.monthly} · ${h.includePaste ? 'Con' : 'Sin'} pegado</p>`
         )
         .join('')}</details>`
     : ''
 }`;
  const form = root.querySelector('form'),
    fields = form.elements;
  fields.mode.value = p.mode;
  function update() {
    const dated = fields.mode.value === 'deadline';
    fields.deadline.required = dated;
    root.querySelector('[data-deadline]').hidden = !dated;
    root.querySelector('[data-hint]').textContent = dated
      ? 'Repartimos las palabras que faltan entre los días disponibles, incluido hoy. Tus metas de actividad siguen siendo independientes.'
      : 'Usamos tu meta diaria o, si es 0, dividimos la semanal entre los días habituales.';
  }
  update();
  fields.mode.onchange = update;
  root.querySelector('[data-add-break]').onclick = () =>
    root.querySelector('[data-breaks]').insertAdjacentHTML('beforeend', vacation());
  root.querySelector('[data-breaks]').onclick = (e) => {
    if (e.target.matches('[data-remove]')) e.target.parentElement.remove();
  };
  form.onsubmit = (e) => {
    e.preventDefault();
    const data = new FormData(form);
    const days = data.getAll('days').map(Number);
    const breaks = data.getAll('from').map((from, i) => ({ from, to: data.getAll('to')[i] }));
    const error = root.querySelector('[role=alert]');
    if (!days.length) return (error.textContent = 'Elige al menos un día habitual.');
    if (breaks.some((r) => r.to < r.from))
      return (error.textContent = 'El descanso debe terminar el mismo día o después de comenzar.');
    if (
      fields.mode.value === 'deadline' &&
      (!Number(data.get('goal')) || data.get('deadline') < localDay())
    )
      return (error.textContent = 'Indica una extensión y elige hoy o una fecha futura.');
    book.wordGoal = Number(data.get('goal'));
    Object.assign(p, {
      daily: +data.get('daily'),
      weekly: +data.get('weekly'),
      monthly: +data.get('monthly'),
      mode: data.get('mode'),
      deadline: data.get('deadline'),
      auto: data.has('auto'),
      streaks: data.has('streaks'),
      includePaste: data.has('includePaste'),
      days,
      breaks,
    });
    saveTargets(p);
    save();
  };
}
export function showPlan(app, book, root) {
  const tracker = app.writingTracker;
  const go = (tab = 'Resumen', date = localDay()) => {
    const p = planOf(book);
    const save = () => {
      book.writingPlan = p;
      if (!p.auto && tracker.active()?.source === 'auto') tracker.stop();
      app.persist();
      showToast('Planificación guardada.');
      go();
    };
    root.innerHTML = `<h2>Planificación</h2><p>Organiza tu escritura y consulta el avance de este libro. Puedes empezar a escribir sin definir metas.</p>
 <nav class="nl-actions nl-tabs" aria-label="Planificación">${['Resumen', 'Semana', 'Sesiones', 'Actividad', 'Diario', 'Hitos', 'Configuración'].map((label) => `<button data-open="${label}" aria-pressed="${tab === label}">${label}</button>`).join('')}</nav>
 <div data-content></div>`;
    const body = root.querySelector('[data-content]');
    if (tab === 'Resumen') {
      body.innerHTML = summary(book, p) + nextStep(p) + weekSummary(book, p);
      body.querySelectorAll('[data-focus-chapter]').forEach(
        (button) =>
          (button.onclick = () => {
            app.state.chapterId = button.dataset.focusChapter;
            app.setView('chapter');
          })
      );
    }
    function persist() {
      book.writingPlan = p;
      app.persist();
    }
    if (tab === 'Actividad') activity(body, p, go);
    if (tab === 'Diario') journal(body, p, date, persist);
    if (tab === 'Hitos') milestones(body, p, computeProgressWordStats(book).total, persist);
    if (tab === 'Semana') showWeek(body, book, p, save);
    if (tab === 'Sesiones') sessions(body, app, book);
    if (tab === 'Configuración') settings(body, book, p, save);
    root
      .querySelectorAll('[data-open]')
      .forEach((b) => (b.onclick = () => go(b.dataset.open, b.dataset.date)));
  };
  go();
}
