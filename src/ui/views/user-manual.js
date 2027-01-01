import source from '../../../USER_MANUAL.md?raw';
import { escapeHtml, normalizeSearch } from '../../core/utils.js';

// Los encabezados del manual definen el índice. Se ignora el índice de enlaces de GitHub.
export const topics = source
  .replaceAll('\r\n', '\n')
  .split(/^## /m)
  .slice(1)
  .flatMap((section) => {
    const [group, ...articles] = section.trim().split(/^### /m);
    return articles.map((article) => {
      const [title, ...lines] = article.trim().split('\n');
      const body = lines.join('\n').trim();
      const search = normalizeSearch([group.trim(), title, body].join(' ').replaceAll('**', ''));
      return { group: group.trim(), title, body, search };
    });
  });

// El texto siempre se escapa antes de aplicar el subconjunto de Markdown del manual.
function content(body) {
  return body
    .split(/\n\n+/)
    .map((block) => {
      const html = escapeHtml(block).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
      const type = /^\d+\. /.test(block) ? 'ol' : block.startsWith('- ') ? 'ul' : null;
      if (!type) return '<p>' + html + '</p>';
      const items = html
        .split('\n')
        .map((line) => '<li>' + line.replace(/^(?:\d+\.|-) /, '') + '</li>');
      return '<' + type + '>' + items.join('') + '</' + type + '>';
    })
    .join('');
}

export function showManual(main) {
  main.innerHTML = `<div class="nl-view nl-manual">
    <nav aria-label="Índice del manual">
      <h1>Manual de usuario</h1>
      <p>Elige un tema o busca en todo el manual.</p>
      <input name="nl-manual-search" type="search" aria-label="Buscar en el manual" placeholder="Buscar capítulos, márgenes, respaldos…">
      <p role="status"></p>
    </nav>
    <article hidden></article>
  </div>`;
  const index = main.querySelector('nav');
  const article = main.querySelector('article');
  const search = index.querySelector('input');
  const status = index.querySelector('[role=status]');
  let savedScroll = 0;
  let origin;

  function open(n) {
    const topic = topics[n];
    if (!index.hidden) {
      savedScroll = main.scrollTop;
      origin = document.activeElement;
    }
    index.hidden = true;
    article.hidden = false;
    article.innerHTML = `<button data-index>← Volver al índice</button>
      <p class="text-nl-muted">${escapeHtml(topic.group)} · ${n + 1} / ${topics.length}</p>
      <h1 tabindex="-1">${escapeHtml(topic.title)}</h1>
      ${content(topic.body)}
      <footer>
        ${n ? '<button data-prev>← Anterior</button>' : ''}
        <button data-index>Índice</button>
        ${n < topics.length - 1 ? '<button data-next>Siguiente →</button>' : ''}
      </footer>`;
    main.scrollTop = 0;
    article.querySelector('h1').focus({ preventScroll: true });
    article.querySelector('[data-prev]')?.addEventListener('click', () => open(n - 1));
    article.querySelector('[data-next]')?.addEventListener('click', () => open(n + 1));
    article.querySelectorAll('[data-index]').forEach((button) => {
      button.onclick = () => {
        article.hidden = true;
        index.hidden = false;
        main.scrollTop = savedScroll;
        origin?.focus({ preventScroll: true });
      };
    });
  }

  let group;
  const buttons = topics.map((topic, n) => {
    if (topics[n - 1]?.group !== topic.group) {
      group = document.createElement('section');
      group.innerHTML = '<h2>' + escapeHtml(topic.group) + '</h2>';
      index.append(group);
    }
    const button = document.createElement('button');
    button.textContent = topic.title;
    button.onclick = () => open(n);
    group.append(button);
    return button;
  });

  function filterTopics() {
    const words = normalizeSearch(search.value.trim()).split(/\s+/);
    let count = 0;
    buttons.forEach((button, n) => {
      button.hidden = !words.every((word) => topics[n].search.includes(word));
      if (!button.hidden) count++;
    });
    index.querySelectorAll('section').forEach((section) => {
      section.hidden = !section.querySelector('button:not([hidden])');
    });
    status.textContent = count
      ? count === 1
        ? '1 tema'
        : count + ' temas'
      : 'Sin resultados. Prueba otra palabra.';
  }
  search.oninput = filterTopics;
  filterTopics();
  main.scrollTop = 0;
}
