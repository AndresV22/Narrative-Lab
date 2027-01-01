import { showToast } from './toast.js';

const key = 'nl_ambiente';
const defaults = {
  library: 'theme',
  editor: 'none',
  blur: 1,
  light: 90,
  opacity: 85,
  focus: true,
};
const themed = { grafito: 'library', lino: 'patio', brasas: 'hearth', salvia: 'forest' };
const names = {
  theme: 'Según el tema',
  patio: 'Patio de luz',
  hearth: 'Chimenea',
  library: 'Biblioteca',
  desk: 'Escritorio',
  forest: 'Bosque',
  custom: 'Imagen propia',
  none: 'Sin fondo',
};

export function readPreference(name, fallback) {
  try {
    return JSON.parse(localStorage.getItem(name)) ?? fallback;
  } catch {
    return fallback;
  }
}
export function savePreference(name, value) {
  try {
    localStorage.setItem(name, JSON.stringify(value));
    return true;
  } catch {
    showToast('Sin espacio para guardar la preferencia en este navegador.', 'error');
    return false;
  }
}

function paint(p) {
  const root = document.documentElement;
  // Al compilar, el CSS se sirve desde assets/ y las fotos desde la raíz de la aplicación.
  const base = new URL(import.meta.env.BASE_URL, document.baseURI);
  for (const area of ['library', 'editor']) {
    const mode = p[area] === 'theme' ? themed[root.dataset.theme] : p[area];
    const src =
      mode === 'custom' && /^data:image\/jpeg;base64,[\w+/=]+$/.test(p.image)
        ? 'url("' + p.image + '")'
        : ['library', 'desk', 'forest', 'patio', 'hearth'].includes(mode)
          ? `url("${new URL(`backgrounds/${mode}.jpg`, base).href}")`
          : 'none';
    root.style.setProperty('--scene-' + area, src);
  }
  root.style.setProperty('--scene-alpha', p.opacity / 100);
  root.style.setProperty('--scene-filter', 'blur(' + p.blur + 'px) brightness(' + p.light + '%)');
  root.toggleAttribute('data-plain-focus', p.focus);
}

async function shrink(file) {
  if (!file || file.size > 12000000 || !/^image\/(jpeg|png|webp)$/.test(file.type)) throw Error();
  const image = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(image.width, image.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  return canvas.toDataURL('image/jpeg', 0.8);
}

export function bindAppearance() {
  const settings = () => ({ ...defaults, ...readPreference(key, {}) });
  paint(settings());
  document.addEventListener('nl-theme-change', () => paint(settings()));
  document.addEventListener('click', (e) => {
    if (!e.target.closest('[data-background]')) return;
    const draft = settings();
    const dialog = document.createElement('dialog');
    dialog.className = 'nl-ambience';
    dialog.innerHTML = `<form method="dialog"><h2>Fondo del espacio de trabajo</h2>
    <p>«Según el tema» cambia de fondo con la paleta. Ahora corresponde a ${names[themed[document.documentElement.dataset.theme]]}.</p>
    <div class="nl-sample"></div>
    ${[
      ['library', 'Biblioteca e inicio'],
      ['editor', 'Escritura'],
    ]
      .map(
        ([k, label]) =>
          `<label>${label}<select name="${k}">${Object.entries(names)
            .map(
              ([v, l]) => `<option value="${v}" ${draft[k] === v ? 'selected' : ''}>${l}</option>`
            )
            .join('')}</select></label>`
      )
      .join('')}
    <label>Imagen propia · JPG, PNG o WebP (máx. 12 MB)<input type="file" name="photo" accept="image/jpeg,image/png,image/webp"></label>
    ${[
      ['blur', 'Desenfoque', 12],
      ['light', 'Luminosidad', 130],
      ['opacity', 'Opacidad', 100],
    ]
      .map(
        ([k, l, max]) => `<label>${l}<input type="range" name="${k}" min="0" max="${max}"></label>`
      )
      .join('')}
    <label><input type="checkbox" name="focus"> Ocultar fondo en concentración</label>
    <p role="alert"></p><footer><button type="button" data-reset>Restablecer</button><button value="cancel">Cancelar</button><button class="nl-gold" value="save">Aplicar</button></footer></form>`;
    document.body.append(dialog);
    const form = dialog.querySelector('form'),
      fields = form.elements,
      save = form.querySelector('[value=save]'),
      error = form.querySelector('[role=alert]');
    const preview = (area = 'library') => {
      paint(draft);
      dialog.style.setProperty('--sample', 'var(--scene-' + area + ')');
      const missing = !draft.image && [draft.library, draft.editor].includes('custom');
      error.textContent = missing ? 'Selecciona una imagen propia.' : '';
      save.disabled = missing;
    };
    function sync() {
      for (const k of Object.keys(defaults)) if (k !== 'focus') fields[k].value = draft[k];
      fields.namedItem('focus').checked = draft.focus;
      preview();
    }
    sync();
    let area = 'library';
    form.oninput = (e) => {
      const input = e.target;
      if (input.type === 'file') return;
      if (input.tagName === 'SELECT') area = input.name;
      draft[input.name] =
        input.type === 'checkbox'
          ? input.checked
          : input.type === 'range'
            ? input.valueAsNumber
            : input.value;
      preview(area);
    };
    fields.photo.onchange = async () => {
      const file = fields.photo.files[0];
      if (!file) return;
      save.disabled = true;
      try {
        const image = await shrink(file);
        if (!dialog.open || fields.photo.files[0] !== file) return;
        draft.image = image;
        fields[area].value = draft[area] = 'custom';
        preview(area);
      } catch {
        error.textContent = 'No se pudo leer la imagen. Prueba otra de hasta 12 MB.';
        save.disabled = true;
      }
    };
    form.querySelector('[data-reset]').onclick = () => {
      fields.photo.value = '';
      delete draft.image;
      Object.assign(draft, defaults);
      area = 'library';
      sync();
    };
    dialog.onclose = () => {
      if (dialog.returnValue === 'save') savePreference(key, draft);
      paint(settings());
      dialog.remove();
    };
    dialog.showModal();
  });
}
