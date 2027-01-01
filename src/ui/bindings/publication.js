export function profileSelector(app, book, main) {
  const first = main.querySelector('[data-scene-titles]')?.closest('fieldset');
  const select = document.createElement('select');
  if (first && app) {
    select.name = 'publicationProfile';
    select.className = 'p-2 bg-nl-raised rounded text-sm max-w-full';
    select.setAttribute('aria-label', 'Perfil de publicación');
    select.add(new Option('Sin perfil', ''));
    book.publication?.profiles.forEach((p, i) => select.add(new Option(p.name, String(i))));
    const advanced = document.createElement('button');
    advanced.type = 'button';
    advanced.textContent = 'Abrir Publicación';
    advanced.className = 'p-2 text-sm underline';
    advanced.onclick = () => {
      main.closest('dialog')?.close();
      app.setView('publication');
    };
    first.before(select, advanced);
    select.onchange = () => {
      first.hidden = select.value !== '';
      first.style.display = first.hidden ? 'none' : '';
    };
  }
  return select;
}
