const key = 'nl-reading-preferences';
const options = [
  [
    'font-family',
    'Fuente',
    { "'Crimson Pro', serif": 'Crimson Pro', Georgia: 'Georgia', 'system-ui': 'Sistema' },
  ],
  [
    'font-size',
    'Tamaño',
    {
      '1rem': '16',
      '1.125rem': '18',
      '1.25rem': '20',
      '1.5rem': '24',
      '1.75rem': '28',
      '2rem': '32',
    },
    '1.25rem',
  ],
  ['line-height', 'Interlineado', { 1.4: 'Compacto', 1.7: 'Normal', '2.0': 'Amplio' }, '1.7'],
  [
    'max-width',
    'Ancho de columna',
    { '32rem': 'Estrecho', '44rem': 'Medio', '60rem': 'Amplio' },
    '44rem',
  ],
];

export function readingControls(dialog) {
  dialog.classList.add('nl-reader');
  const outside = (event) => {
    if (event.target !== dialog || dialog.classList.contains('nl-expanded')) return false;
    const { left, top, right, bottom } = dialog.getBoundingClientRect();
    return (
      event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom
    );
  };
  let startedOutside = false;
  dialog.addEventListener('pointerdown', (event) => {
    startedOutside = event.button === 0 && outside(event);
  });
  dialog.addEventListener('click', (event) => {
    if (startedOutside && outside(event)) dialog.close();
    startedOutside = false;
  });
  const form = dialog.querySelector('form');
  const article = dialog.querySelector('article');
  form.querySelector('button').insertAdjacentHTML(
    'beforebegin',
    `
    <details><summary aria-label="Opciones de lectura">Aa</summary>
      <div class="nl-reader-options"><button type="button">Restablecer</button></div>
    </details>
    <button type="button" data-expand>Pantalla completa</button>`
  );
  form.insertAdjacentHTML(
    'afterend',
    '<progress aria-label="Progreso de lectura" max="1"></progress>'
  );
  const progress = dialog.querySelector('progress');
  const section = dialog.querySelector('section');
  function update() {
    if (section.classList.contains('paged')) return;
    const distance = section.scrollHeight - section.clientHeight;
    progress.value = distance ? section.scrollTop / distance : 1;
  }
  section.onscroll = update;
  const observer = new ResizeObserver(update);
  observer.observe(section);
  observer.observe(article);

  const details = form.querySelector('details');
  const reset = details.querySelector('button');
  let saved;
  try {
    saved = JSON.parse(localStorage.getItem(key));
  } catch {
    /* Almacenamiento opcional. */
  }
  const controls = options.map(([property, title, values, initial = Object.keys(values)[0]]) => {
    const label = document.createElement('label');
    label.textContent = title;
    const select = document.createElement('select');
    for (const [value, name] of Object.entries(values)) {
      select.add(new Option(name, value, value === initial));
    }
    select.name = property;
    select.value = Object.hasOwn(values, saved?.[property]) ? saved[property] : initial;
    label.append(select);
    reset.before(label);
    return select;
  });
  function apply(save) {
    const preferences = {};
    for (const { name, value } of controls) {
      article.style.setProperty(name, value);
      preferences[name] = value;
    }
    if (save) {
      try {
        localStorage.setItem(key, JSON.stringify(preferences));
      } catch {
        /* Solo esta sesión. */
      }
    }
  }
  apply(false);
  details.onchange = () => apply(true);
  reset.onclick = () => {
    form.reset();
    apply(true);
  };
  dialog.addEventListener('click', (e) => {
    if (!details.contains(e.target)) details.open = false;
  });

  const expand = form.querySelector('[data-expand]');
  const root = document.documentElement;
  let ownsScreen = false;
  function expanded(active) {
    dialog.classList.toggle('nl-expanded', active);
    expand.textContent = active ? 'Salir de pantalla completa' : 'Pantalla completa';
  }
  function leave() {
    expanded(false);
    if (ownsScreen && document.fullscreenElement === root)
      document.exitFullscreen().catch(() => {});
    ownsScreen = false;
  }
  expand.onclick = async () => {
    if (dialog.classList.contains('nl-expanded')) return leave();
    expanded(true);
    // Un diálogo modal no puede solicitar pantalla completa directamente.
    if (!document.fullscreenElement && root.requestFullscreen) {
      try {
        await root.requestFullscreen();
        ownsScreen = true;
        if (!dialog.open || !dialog.classList.contains('nl-expanded')) leave();
      } catch {
        /* Mantener la vista ampliada dentro de la ventana. */
      }
    }
  };
  function sync() {
    if (ownsScreen && !document.fullscreenElement) leave();
  }
  document.addEventListener('fullscreenchange', sync);
  dialog.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (details.open) {
      details.open = false;
      details.querySelector('summary').focus();
    } else if (dialog.classList.contains('nl-expanded')) leave();
    else return;
    e.preventDefault();
  });
  dialog.addEventListener(
    'close',
    () => {
      observer.disconnect();
      document.removeEventListener('fullscreenchange', sync);
      leave();
    },
    { once: true }
  );
}
