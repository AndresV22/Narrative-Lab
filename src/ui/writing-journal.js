import { localDay } from '../domain/writing-plan.js';
import { esc } from './planning.js';
import { dayLabel } from './writing-controls.js';
import { showToast } from './toast.js';

function recent(plan) {
  return [...plan.journal].sort((a, b) => b.date.localeCompare(a.date));
}
export function nextStep(plan) {
  const latest = recent(plan)[0];
  return latest?.next
    ? `<article><h3>Para retomar</h3><p class="whitespace-pre-wrap">${esc(latest.next)}</p><button data-open="Diario" data-date="${latest.date}">Ver entrada del ${dayLabel(latest.date)}</button></article>`
    : '';
}
export function journal(body, plan, date, persist, close) {
  const entry = plan.journal.find((e) => e.date === date);
  body.innerHTML = `<article><h3>Diario de escritura</h3>
 <p>Deja una nota por día. El siguiente paso de tu última entrada aparecerá en el resumen.</p>
 <form class="nl-fields">
 <label>Fecha de la entrada<input name="nl-journal-date" type="date" required max="${localDay()}" value="${date}"></label>
 <label class="wide">¿Cómo fue la sesión?<textarea name="note" rows="4" placeholder="Encontré la voz del narrador en la escena del puerto.">${esc(entry?.note)}</textarea></label>
 <label class="wide">Siguiente paso<textarea name="next" rows="2" placeholder="Retomar la conversación con Clara.">${esc(entry?.next)}</textarea></label>
 <div class="wide nl-actions"><button class="nl-primary">Guardar entrada</button>${entry ? '<button type="button" data-remove-entry>Eliminar entrada</button>' : ''}</div>
 <p class="wide" role="alert"></p></form></article>
 <h3>Entradas anteriores</h3>
 ${
   recent(plan)
     .map(
       (e) =>
         `<article><button data-entry="${e.date}">${dayLabel(e.date)}</button><p class="whitespace-pre-wrap">${esc(e.note)}</p>${e.next ? `<p><b>Siguiente paso</b> · ${esc(e.next)}</p>` : ''}</article>`
     )
     .join('') || '<p>Guarda tu primera entrada para verla aquí.</p>'
 }`;
  if (close) body.replaceChildren(body.firstElementChild);
  const form = body.querySelector('form');
  const picker = form.querySelector('input');
  function open(day) {
    journal(body, plan, day, persist, close);
    body.querySelector('textarea').focus();
  }
  picker.onchange = () => {
    if (picker.validity.valid) open(picker.value);
  };
  body.querySelectorAll('[data-entry]').forEach((b) => (b.onclick = () => open(b.dataset.entry)));
  function update(item) {
    plan.journal = plan.journal.filter((e) => e.date !== date);
    if (item) plan.journal.push(item);
    persist();
    if (close) close();
    else journal(body, plan, date, persist);
    showToast(item ? 'Entrada guardada.' : 'Entrada eliminada.');
  }
  form.onsubmit = (e) => {
    e.preventDefault();
    const data = new FormData(form);
    const note = data.get('note').trim(),
      next = data.get('next').trim();
    if (!note && !next)
      return (form.querySelector('[role=alert]').textContent =
        'Escribe una nota o el siguiente paso.');
    update({ date, note, next });
  };
  const remove = form.querySelector('[data-remove-entry]');
  if (remove)
    remove.onclick = () => {
      if (confirm('¿Eliminar la entrada del ' + dayLabel(date) + '?')) update();
    };
}
