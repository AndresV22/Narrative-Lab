import { validCalendar } from '../domain/story-calendar.js';
import { panel } from './manuscript-tools.js';
import { esc } from './planning.js';

export function editCalendar(app, book) {
  const current = book.storyCalendar;
  const dialog = panel(
    'Calendario ficticio',
    `
 <p class="text-sm text-nl-muted">Los meses se cuentan de arriba abajo. Usa el nombre del mes en las fechas de escenas, personajes y eventos, por ejemplo «3 Bruma 12». Si cambias un nombre, las fechas anteriores conservan su texto.</p>
 <label>Nombre del calendario<input name="nl-calendar-name" class="nl-entry" data-calendar-name value="${esc(current?.name)}" required></label>
 <div data-months></div>
 <button data-month-add>+ Mes</button>
 <p role="alert"></p>
 <footer><button data-calendar-save>Guardar calendario</button></footer>`
  );
  const rows = dialog.querySelector('[data-months]');
  function add(month) {
    const row = document.createElement('div');
    row.className = 'nl-actions';
    row.innerHTML = `<label>Mes <input name="nl-month" required data-month value="${esc(month?.name)}" placeholder="Bruma"></label>
  <label>Días <input name="nl-days" required data-days type="number" min="1" max="9999" value="${month?.days ?? 30}"></label>
  <button>Quitar</button>`;
    row.querySelector('button').onclick = () => row.remove();
    rows.append(row);
  }
  (current?.months || [null]).forEach(add);
  dialog.querySelector('[data-month-add]').onclick = () => {
    add();
    rows.lastChild.querySelector('input').focus();
  };
  dialog.querySelector('[data-calendar-save]').onclick = () => {
    for (const field of dialog.querySelectorAll('section input'))
      if (!field.reportValidity()) return;
    const name = dialog.querySelector('[data-calendar-name]').value.trim();
    const months = [...rows.children].map((r) => ({
      name: r.querySelector('[data-month]').value.trim(),
      days: r.querySelector('[data-days]').valueAsNumber,
    }));
    if (!validCalendar({ name, months })) {
      dialog.querySelector('[role=alert]').textContent =
        'Indica un nombre y al menos un mes. Cada mes debe tener un nombre distinto.';
      return;
    }
    book.storyCalendar = { name, months };
    dialog.close();
    app.persist();
    app.refresh();
  };
}
