import { readPreference, savePreference } from './appearance.js';

const key = 'nl_panel_layout';

export function bindPanelLayout(bar) {
  const row = bar.closest('[data-workspace]');
  const button = bar.querySelector('[data-layout]');
  const saved = readPreference(key, {});
  let reversed = saved?.reversed === true,
    hidden = saved?.hidden === true;
  const restore = bar.querySelector('[data-show-nav]');
  restore.onclick = () => {
    hidden = false;
    apply();
    savePreference(key, { hidden, reversed });
    row.querySelector('[data-sidebar] [data-back]')?.focus();
  };
  function apply() {
    restore.hidden = !hidden;
    row.toggleAttribute('data-reversed', !bar.hidden && reversed);
    row.toggleAttribute('data-hide-navigation', !bar.hidden && hidden);
  }
  button.onclick = () => {
    const dialog = document.createElement('dialog');
    dialog.className = 'nl-paper-dialog nl-layout';
    dialog.setAttribute('aria-label', 'Paneles del libro');
    dialog.innerHTML = `<form method="dialog"><h2>Paneles del libro</h2><button aria-label="Cerrar">×</button></form>
     <p>Elige el lado de la navegación. Consulta, progreso y comentarios se colocan al lado opuesto.</p>
     <fieldset><legend class="sr-only">Navegación</legend>
     ${['Izquierda', 'Derecha'].map((name, i) => `<label><span aria-hidden="true"><i></i><b></b><i></i></span><input type="radio" name="side" value="${i}" ${i === Number(reversed) ? 'checked' : ''}> ${name}</label>`).join('')}
     </fieldset>
     <label><input name="navigation" type="checkbox" ${hidden ? '' : 'checked'}> Mostrar navegación</label>
     <p>Si la ocultas, vuelve a Paneles para recuperarla. En escritorio, arrastra los separadores para cambiar el ancho.</p>
     <footer><button data-reset-layout>Restablecer</button><button data-apply-layout>Aplicar</button></footer>`;
    const nav = dialog.querySelector('[name=navigation]');
    let reset = false;
    dialog.querySelector('[data-reset-layout]').onclick = () => {
      nav.checked = true;
      dialog.querySelector('[value="0"]').checked = true;
      reset = true;
    };
    dialog.querySelector('[data-apply-layout]').onclick = () => {
      hidden = !nav.checked;
      reversed = dialog.querySelector('[name=side]:checked').value === '1';
      if (reset)
        row
          .querySelectorAll('.nl-divider')
          .forEach((handle) => handle.dispatchEvent(new Event('dblclick')));
      apply();
      savePreference(key, { hidden, reversed });
      dialog.close();
    };
    dialog.onclose = () => dialog.remove();
    document.body.append(dialog);
    dialog.showModal();
  };
  return apply;
}
