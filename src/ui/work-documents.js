import { formatCharacterDisplayName } from '../domain/character-display.js';
import { resolveFragment } from '../domain/fragments.js';
import { normalizeSearch, sortByOrder } from '../core/utils.js';

const collections = [
  ['character', 'characters', 'Personajes', 'user'],
  ['note', 'notes', 'Notas', 'note-sticky'],
  ['place', 'places', 'Lugares', 'location-dot'],
  ['plot', 'plots', 'Tramas', 'route'],
  ['extra', 'extraBlocks', 'Extras', 'puzzle-piece'],
  ['worldRule', 'rules', 'Reglas', 'gavel'],
];

// Las pestañas guardan identificadores. El texto se consulta siempre en el libro actual.
export function documents(book) {
  const entries = [];
  function add(kind, item, section, icon, parent) {
    const id = item?.id;
    const key = JSON.stringify([kind, id]);
    const title = () =>
      kind === 'character'
        ? formatCharacterDisplayName(item)
        : item?.title?.trim() || resolveFragment(book, kind, id, parent?.id).title;
    const view = { chapter: 'chapterText', extra: 'extras', worldRule: 'worldRules' }[kind] || kind;
    const field = kind + 'Id';
    entries.push({
      key,
      kind,
      item,
      parent,
      section,
      icon,
      title,
      matches: (state) => state.view === view && (!item || state[field] === id),
      open(app) {
        if (kind === 'extra') return app.openExtraEditor(id);
        if (kind === 'worldRule') return app.openWorldRuleEditor(id);
        if (parent) app.state.chapterId = parent.id;
        if (item) app.state[field] = id;
        app.setView(view);
      },
      source: () => resolveFragment(book, kind, id, parent?.id),
    });
  }
  for (const chapter of sortByOrder(book.chapters)) {
    add('chapter', chapter, 'Capítulos', 'book-open');
    for (const scene of sortByOrder(chapter.scenes || []))
      add('scene', scene, 'Escenas', 'clapperboard', chapter);
  }
  for (const [kind, field, section, icon] of collections) {
    for (const item of book[field] || []) add(kind, item, section, icon);
  }
  for (const kind of ['prologue', 'epilogue', 'synopsis', 'historicalContext'])
    add(kind, null, 'Otros textos', 'file-lines');
  return entries;
}

export function pickDocument(entries, title, select) {
  const dialog = document.createElement('dialog');
  dialog.className = 'nl-paper-dialog';
  dialog.setAttribute('aria-label', title);
  dialog.innerHTML = `<form method="dialog"><h2>${title}</h2><button aria-label="Cerrar">×</button></form>
    <input type="search" name="find-document" placeholder="Buscar por título o nombre…" aria-label="Buscar documento" autofocus>
    <select name="document-section" aria-label="Tipo de documento"><option value="">Todos los documentos</option></select>
    <div class="nl-doc-list nl-scroll"></div>`;
  const input = dialog.querySelector('input'),
    group = dialog.querySelector('select'),
    list = dialog.querySelector('.nl-doc-list');
  for (const name of new Set(entries.map((e) => e.section))) group.add(new Option(name, name));
  function filter() {
    const query = normalizeSearch(input.value.trim());
    list.replaceChildren();
    for (const doc of entries) {
      if (group.value && group.value !== doc.section) continue;
      const label = doc.title(),
        context = doc.parent?.title || doc.section;
      if (query && !normalizeSearch(label + ' ' + context).includes(query)) continue;
      const button = document.createElement('button');
      button.innerHTML = `<i aria-hidden="true" class="fa-solid fa-${doc.icon}"></i><span></span><small></small>`;
      button.querySelector('span').textContent = label;
      button.querySelector('small').textContent = context;
      button.onclick = () => {
        dialog.close();
        select(doc);
      };
      list.append(button);
    }
    if (!list.childElementCount)
      list.textContent = 'Sin coincidencias. Prueba otro nombre o elige Todos los documentos.';
  }
  input.oninput = group.onchange = filter;
  input.onkeydown = (e) => {
    if (e.key === 'Enter' && !e.isComposing) {
      e.preventDefault();
      list.querySelector('button')?.click();
    }
  };
  filter();
  dialog.onclose = () => dialog.remove();
  document.body.append(dialog);
  dialog.showModal();
}
