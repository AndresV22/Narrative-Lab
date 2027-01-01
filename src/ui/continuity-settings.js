import { checks, continuitySettings } from '../domain/continuity-settings.js';
import { panel } from './manuscript-tools.js';

export function editRules(app, book) {
  const settings = continuitySettings(book.continuityRules);
  const dialog = panel(
    'Reglas de continuidad',
    `
    <p class="text-sm text-nl-muted">Elige qué posibles contradicciones quieres que Continuidad te señale en este libro. Desmarcar una regla oculta sus avisos y conserva los datos de las fichas.</p>
    <p class="text-sm mt-2">Por ejemplo, si tus personajes pueden teletransportarse, desmarca «Trayectos rápidos entre lugares».</p>
    <fieldset class="space-y-2 my-4"><legend class="mb-2">Comprobaciones activas</legend>
    ${Object.entries(checks)
      .map(
        ([code, label]) =>
          `<label class="block"><input name="nl-enabled-checks" type="checkbox" value="${code}" ${settings.disabled.includes(code) ? '' : 'checked'}> ${label}</label>`
      )
      .join('')}
    </fieldset>
    <label>Minutos mínimos entre lugares <input name="nl-minutes" data-minutes type="number" required min="1" step="1" value="${settings.minutes}" class="w-24"></label>
    <p class="text-sm text-nl-muted mt-2">Con la regla de trayectos activa, si eliges 15 minutos y un personaje llega a otro lugar en 10, recibirás un aviso.</p>
    <div class="nl-actions"><button data-default>Restablecer</button><button data-apply>Guardar reglas</button></div>`
  );
  const boxes = [...dialog.querySelectorAll('input[type=checkbox]')];
  const minutes = dialog.querySelector('[data-minutes]');
  dialog.querySelector('[data-default]').onclick = () => {
    boxes.forEach((box) => (box.checked = true));
    minutes.value = continuitySettings().minutes;
  };
  dialog.querySelector('[data-apply]').onclick = () => {
    if (!minutes.reportValidity()) return;
    book.continuityRules = continuitySettings({
      disabled: boxes.filter((box) => !box.checked).map((box) => box.value),
      minutes: minutes.valueAsNumber,
    });
    dialog.close();
    app.persist();
    app.refresh();
  };
}
