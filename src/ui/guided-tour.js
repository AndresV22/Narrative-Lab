const library = [
  [
    '[data-create-book]',
    'Empieza un libro',
    'Elige Nuevo libro, escribe su título y guarda los cambios. Podrás escribir el capítulo completo o dividirlo en escenas.',
  ],
  [
    '[data-act=import-ws]',
    '¿Ya tienes un respaldo?',
    'Importar workspace abre una copia JSON para revisarla. Comprueba los libros antes de elegir si quieres fusionarlos o sustituir la biblioteca.',
  ],
  [
    '[data-background]',
    'Prepara tu rincón',
    'En Fondo puedes elegir un ambiente para la biblioteca y otro para escribir. Prueba Según el tema para que la imagen acompañe a la paleta.',
  ],
  [
    '[data-star]',
    'Ten tus favoritos a mano',
    'Pulsa la estrella de la portada y usa el filtro Favoritos para encontrar este libro rápidamente.',
  ],
  [
    '[data-act=export-ws]',
    'Guarda una copia',
    'Tu biblioteca está en este navegador. Usa Exportar workspace (JSON) y guarda el archivo en otro lugar para poder recuperarla.',
  ],
  [
    '[data-nav=userManual]',
    'Encuentra ayuda',
    'Abre el Manual de usuario y busca «Tu primer libro». Para conocer las herramientas de escritura, abre un libro y elige Primeros pasos en Inicio.',
  ],
];
const book = [
  [
    '[data-continue]',
    'Retoma la escritura',
    'Desde Inicio puedes volver al texto más reciente. Si aún no hay capítulos, elige Ir a capítulos y después + Capítulo.',
  ],
  [
    '[data-nav=chapters]',
    'Tu manuscrito',
    'Abre un capítulo para ver sus escenas. Puedes empezar con una escena o escribir directamente en el capítulo.',
  ],
  [
    '[data-open-document]',
    'Alterna entre documentos',
    'Busca una escena o una ficha por nombre. Cada documento se abre en una pestaña. Cerrar la pestaña conserva el texto.',
  ],
  [
    '[data-split]',
    'Consulta mientras escribes',
    'En Vista dividida, elige una ficha o nota para verla junto al texto. Por ejemplo, consulta los objetivos de Ana mientras escribes su diálogo.',
  ],
  [
    '[data-layout]',
    'Distribuye el espacio',
    'Elige en qué lado prefieres la navegación u ocúltala. Para recuperarla, usa el botón de tres líneas.',
  ],
  [
    '[data-save-status]',
    'Comprueba el guardado',
    'Al día indica que se guardaron los cambios locales. Para llevarte una copia de tus libros, vuelve a Biblioteca y exporta el JSON.',
  ],
];

function tour(app) {
  const dialog = document.createElement('dialog');
  const workspace = app.getCurrentBook() ? book : library;
  const target = (step) => document.querySelector(step[0]);
  const steps = workspace.filter((step) => target(step)?.getClientRects().length);
  const containers = [
    app.els.main,
    app.els.sidebar,
    app.els.sidebar.querySelector('[data-sidebar-nav]'),
  ].filter(Boolean);
  const saved = containers.map((el) => el.scrollTop);
  dialog.className = 'nl-tour';
  dialog.setAttribute('aria-label', 'Primeros pasos');
  dialog.innerHTML = `<div data-spot></div><section><div aria-live="polite" aria-atomic="true">
    <small></small><h2></h2><p></p></div>
    <footer><button data-stop-tour>Salir</button><button data-prev-tour>Anterior</button><button class="nl-gold" data-next-tour autofocus>Siguiente</button></footer></section>`;
  const q = (selector) => dialog.querySelector(selector);
  const card = q('section'),
    spot = q('[data-spot]'),
    next = q('[data-next-tour]'),
    prev = q('[data-prev-tour]');
  let index = 0;
  function position() {
    const el = target(steps[index]);
    if (!el?.getClientRects().length) {
      spot.hidden = true;
      return;
    }
    el.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
    const r = el.getBoundingClientRect();
    spot.hidden = false;
    Object.assign(spot.style, {
      top: r.top - 5 + 'px',
      left: r.left - 5 + 'px',
      width: r.width + 10 + 'px',
      height: r.height + 10 + 'px',
    });
    const left = Math.max(
      16,
      Math.min(innerWidth - card.offsetWidth - 16, r.left + r.width / 2 - card.offsetWidth / 2)
    );
    const top =
      r.bottom + card.offsetHeight + 36 < innerHeight
        ? r.bottom + 20
        : r.top - 20 - card.offsetHeight;
    card.style.left = left + 'px';
    card.style.top = Math.max(16, top) + 'px';
  }
  function show() {
    const [, title, description] = steps[index];
    q('small').textContent = 'Primeros pasos · ' + (index + 1) + ' de ' + steps.length;
    q('h2').textContent = title;
    q('p').textContent = description;
    prev.disabled = !index;
    next.textContent = index === steps.length - 1 ? 'Terminar' : 'Siguiente';
    if (!index) next.focus();
    position();
  }
  next.onclick = () => {
    if (index + 1 === steps.length) return dialog.close();
    index++;
    show();
  };
  prev.onclick = () => {
    if (index) {
      index--;
      show();
    }
  };
  q('[data-stop-tour]').onclick = () => dialog.close();
  dialog.onkeydown = (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      (e.key === 'ArrowLeft' ? prev : next).click();
    }
  };
  window.addEventListener('resize', position);
  dialog.onclose = () => {
    window.removeEventListener('resize', position);
    dialog.remove();
    containers.forEach((el, i) => {
      el.scrollTop = saved[i];
    });
  };
  document.body.append(dialog);
  dialog.showModal();
  show();
}

export function bindTour(root, app) {
  root.addEventListener('click', (event) => {
    if (event.target.closest('[data-tour]')) tour(app);
  });
}
