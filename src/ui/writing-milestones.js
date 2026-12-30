import { localDay } from '../domain/writing-plan.js';
import { dayLabel, numberInput } from './writing-controls.js';
import { esc } from './planning.js';
import { panel } from './manuscript-tools.js';

const reached = (item, total) => (item.words ? total >= item.words : item.done);
function ordered(plan, total) {
  return [...plan.milestones].sort(
    (a, b) =>
      Number(reached(a, total)) - Number(reached(b, total)) ||
      (a.date || '9999').localeCompare(b.date || '9999')
  );
}
function status(item, total) {
  const done = reached(item, total);
  const timing = item.date
    ? ` · ${item.date < localDay() && !done ? 'Plazo vencido · ' : ''}${dayLabel(item.date)}`
    : '';
  return `<h3>${esc(item.title)}</h3><p>${done ? 'Completado' : 'Pendiente'}${timing}</p>
 ${item.words ? `<progress aria-label="Avance del hito" max="${item.words}" value="${Math.min(total, item.words)}"></progress><small>${total} de ${item.words} palabras del manuscrito</small>` : ''}`;
}
export function upcoming(plan, total) {
  const first = ordered(plan, total)[0];
  return first && !reached(first, total)
    ? `<article><small>Próximo hito</small>${status(first, total)}<button data-open="Hitos">Ver hitos</button></article>`
    : '';
}
export function milestones(body, plan, total, persist) {
  const items = ordered(plan, total);
  function refresh() {
    persist();
    milestones(body, plan, total, persist);
  }
  function edit(item) {
    const dlg = panel(
      item ? 'Editar hito' : 'Nuevo hito',
      `<form class="nl-fields">
 <label class="wide">Nombre del hito<input name="title" required pattern=".*\\S.*" placeholder="Terminar el primer borrador" value="${esc(item?.title)}"></label>
 <label>Fecha opcional<input type="date" name="date" value="${item?.date || ''}"></label>
 ${numberInput('Palabras del manuscrito', 'words', item?.words)}
 <p class="wide">Con 0 podrás marcarlo a mano. Con otra cifra se completará mientras el libro alcance esa extensión.</p>
 <button class="wide">Guardar hito</button></form>`
    );
    const form = dlg.querySelector('.nl-fields');
    form.onsubmit = (e) => {
      e.preventDefault();
      const data = new FormData(form);
      const words = +data.get('words');
      const fields = {
        title: data.get('title').trim(),
        date: data.get('date'),
        words,
        done: !words && !!item?.done,
      };
      if (item) Object.assign(item, fields);
      else plan.milestones.push(fields);
      dlg.dispatchEvent(new Event('return-to-editor'));
      refresh();
    };
  }
  body.innerHTML = `<h3>Hitos del libro</h3><p>Divide el proyecto en pasos como revisar el primer acto o llegar a 10.000 palabras. El próximo hito pendiente aparecerá en el resumen.</p>
 <div class="nl-actions"><button class="nl-primary" data-new-milestone>Nuevo hito</button></div>
 ${items
   .map(
     (item, i) => `<article data-milestone="${i}">${status(item, total)}
 <div class="nl-actions">${item.words ? '' : `<button data-complete>${item.done ? 'Reabrir' : 'Completar'}</button>`}<button data-edit>Editar</button><button data-remove>Eliminar</button></div></article>`
   )
   .join('')}`;
  body.querySelector('[data-new-milestone]').onclick = () => edit();
  body.querySelectorAll('[data-milestone]').forEach((el, i) => {
    const item = items[i];
    el.querySelector('[data-edit]').onclick = () => edit(item);
    el.querySelector('[data-remove]').onclick = () => {
      if (!confirm('¿Eliminar el hito «' + item.title + '»?')) return;
      plan.milestones = plan.milestones.filter((m) => m !== item);
      refresh();
    };
    const toggle = el.querySelector('[data-complete]');
    if (toggle)
      toggle.onclick = () => {
        item.done = !item.done;
        refresh();
      };
  });
}
