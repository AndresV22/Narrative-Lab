import { catalog } from '../narrative/style-catalog.js';
import { limits, presets, profile, rules, exclusions } from '../domain/style-review.js';
import { esc } from './planning.js';

export function configure(container, settings, save, reset = false) {
  const { profiles, active } = settings;
  const p = reset
    ? presets.find((base) => base.name === profiles[active].name) ||
      profile({ name: profiles[active].name })
    : profiles[active];
  container.innerHTML = `<h2>Configuración</h2>
<p>Guarda criterios distintos para cada revisión de este libro. Selecciona un perfil para activarlo. Guarda los cambios antes de cambiar de perfil.</p>
<form class="nl-fields">
<label>Perfil activo<select id="nl-style-profile" data-profile>${profiles.map((item, i) => `<option value="${i}" ${active === i ? 'selected' : ''}>${esc(item.name)}</option>`).join('')}</select></label>
<label>Nombre del perfil<input name="name" required pattern=".*\\S.*" value="${esc(p.name)}"></label>
<fieldset class="wide"><legend>Qué revisar</legend>${Object.entries(rules)
    .map(
      ([k, v]) =>
        `<label><input type="checkbox" value="${k}" name="enabled" ${p.disabled.includes(k) ? '' : 'checked'}> ${v}</label>`
    )
    .join('')}</fieldset>
<p class="wide">Los máximos se miden en palabras. Las ventanas cuentan palabras consecutivas, incluso al cambiar de escena o capítulo.</p>
${Object.entries(limits)
  .map(
    ([k, [label, , min]]) =>
      `<label>${label}<input type="number" name="${k}" required min="${min}" value="${p[k]}"></label>`
  )
  .join('')}
<fieldset class="wide"><legend>Muletillas por categoría</legend>${Object.entries(catalog)
    .map(
      ([key, [title, example]]) =>
        `<label><input name="categories" value="${key}" type="checkbox" ${p.categories.includes(key) ? 'checked' : ''}> ${title} · «${example}»</label>`
    )
    .join('')}</fieldset>
<label class="wide"><input name="families" type="checkbox" ${p.families ? 'checked' : ''}> Agrupar familias léxicas (aproximado, por ejemplo mirar y miraba)</label>
<fieldset class="wide"><legend>Excluir de repeticiones</legend>${Object.entries(exclusions)
    .map(
      ([k, v]) => `<label><input name="${k}" type="checkbox" ${p[k] ? 'checked' : ''}> ${v}</label>`
    )
    .join('')}</fieldset>
<label>Palabras ignoradas, una por línea<textarea name="ignored">${esc(p.ignored)}</textarea></label>
<label>Expresiones personales, una por línea<textarea placeholder="sin previo aviso" name="custom">${esc(p.custom)}</textarea></label>
<div class="wide nl-actions"><button>Guardar perfil</button><button value="copy">Guardar como nuevo</button><button type="button" data-reset>Restablecer valores</button></div>
</form>`;
  const form = container.querySelector('form');
  form.querySelector('select').onchange = (e) =>
    save({ ...settings, active: Number(e.target.value) });
  form.querySelector('[data-reset]').onclick = () => configure(container, settings, save, true);
  form.onsubmit = (e) => {
    e.preventDefault();
    const data = new FormData(form);
    const raw = Object.fromEntries(data);
    for (const key in limits) raw[key] = Number(data.get(key));
    for (const key in exclusions) raw[key] = data.has(key);
    raw.categories = data.getAll('categories');
    raw.families = data.has('families');
    raw.disabled = Object.keys(rules).filter((key) => !data.getAll('enabled').includes(key));
    const list = [...profiles];
    const next = e.submitter?.value === 'copy' ? list.length : active;
    if (next === list.length && raw.name === p.name) raw.name += ' (copia)';
    list[next] = profile(raw);
    save({ ...settings, active: next, profiles: list });
  };
}
