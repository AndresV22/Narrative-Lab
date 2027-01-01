import { frequent, summarize } from '../narrative/style-stats.js';
import { esc } from './planning.js';
export function statistics(root, stats, open) {
  const total = summarize(stats.total);
  const rows = stats.groups.map(summarize);
  const bar = (name, value, max, unit = '') =>
    `<label>${esc(name)} <strong>${value}${unit}</strong><progress max="${max || 1}" value="${value}"></progress></label>`;
  const metrics = [
    ['dialogue', 'Diálogo estimado (%)'],
    ['sentence', 'Palabras por oración'],
    ['paragraph', 'Palabras por párrafo'],
    ['diversity', 'Diversidad (%)'],
    ['alerts', 'Avisos detectados'],
    ['words', 'Palabras'],
    ['minutes', 'Minutos de lectura'],
  ];
  root.innerHTML = `<h3>Riqueza léxica y ritmo</h3>
<p>${total.words} palabras · ${total.unique} formas distintas · ${total.minutes} min a 200 palabras por minuto</p>
<p>La diversidad es el porcentaje de formas distintas. Compara textos de extensión similar. Las mayúsculas no cuentan como variantes.</p>
<div class="nl-style-grid">${metrics
    .slice(0, 4)
    .map(([key, label]) => `<div>${label}<strong>${total[key]}</strong></div>`)
    .join('')}</div>
<h3>Ritmo por capítulo</h3>
<p>Se estima el diálogo por las intervenciones con raya y las continuaciones con ». Se cuentan palabras con letras en los fragmentos incluidos. Los capítulos sin texto quedan fuera de las comparaciones. El resto cuenta como narración. Las longitudes son medias y los avisos incluyen decisiones anteriores.</p>
<div class="nl-actions"><select name="nl-compare-by" aria-label="Comparar por">${metrics.map(([key, label]) => `<option value="${key}">${label}</option>`).join('')}</select></div>
<div class="nl-bars" data-rhythm></div>
<h3>Palabras más frecuentes</h3>
<p>Las diez formas más usadas, incluidos artículos y preposiciones. Elige un capítulo para consultar su vocabulario.</p>
<div class="nl-actions"><select name="nl-vocabulary" aria-label="Vocabulario de">${[stats.total, ...stats.groups].map((b) => `<option>${esc(b.title)}</option>`).join('')}</select></div><div class="nl-bars" data-frequency></div>`;
  const [metric, scope] = root.querySelectorAll('select');
  metric.onchange = () => {
    const key = metric.value;
    const percent = ['dialogue', 'diversity'].includes(key);
    const populated = rows.filter((r) => r.words);
    const max = percent ? 100 : populated.reduce((m, r) => Math.max(m, r[key]), 1);
    root.querySelector('[data-rhythm]').innerHTML =
      populated
        .map((r) =>
          bar(
            r.title,
            r[key],
            max,
            key === 'dialogue' && r.words
              ? '% diálogo · ' + (100 - r.dialogue) + '% narración'
              : percent
                ? '%'
                : ''
          )
        )
        .join('') || 'Sin capítulos con texto.';
    const graph = root.querySelector('[data-rhythm]');
    stats.groups.forEach((group) => {
      if (group.words) return;
      const entry = document.createElement('button');
      entry.textContent = group.title + ' · Sin texto · Abrir';
      entry.onclick = () => open(group.source);
      graph.append(entry);
    });
  };
  scope.onchange = () => {
    const terms = frequent([stats.total, ...stats.groups][scope.selectedIndex]);
    root.querySelector('[data-frequency]').innerHTML =
      terms.map(([name, count]) => bar(name, count, terms[0][1])).join('') || 'Sin palabras.';
  };
  metric.onchange();
  scope.onchange();
}

export function commentsPanel(root, stats, open, save, resolved = false) {
  root.innerHTML = `<h3>Comentarios por capítulo</h3><p>Abre el pasaje para revisarlo. Resolver mantiene la observación en el libro y en Modo lectura.</p><div class="nl-actions"><button>${resolved ? 'Ver pendientes' : 'Ver resueltos'}</button></div>`;
  root.querySelector('button').onclick = () => commentsPanel(root, stats, open, save, !resolved);
  for (const group of stats.groups) {
    const entries = group.comments.filter(({ comment }) => !!comment.resolved === resolved);
    if (!entries.length) continue;
    const article = document.createElement('article');
    article.innerHTML = `<h3>${esc(group.title)} · ${entries.length}</h3>`;
    for (const { item, comment } of entries) {
      const row = document.createElement('div');
      row.innerHTML = `<p>${esc(comment.body)}</p><div class="nl-actions"><button>Ir al texto · ${esc(item.title)}</button><button>${resolved ? 'Reabrir' : 'Resolver'}</button></div>`;
      const [jump, toggle] = row.querySelectorAll('button');
      jump.onclick = () => open({ item, comment });
      toggle.onclick = () => {
        comment.resolved = !resolved;
        save();
        commentsPanel(root, stats, open, save, resolved);
      };
      article.append(row);
    }
    root.append(article);
  }
  if (!root.querySelector('article'))
    root.insertAdjacentHTML(
      'beforeend',
      '<p>Sin comentarios ' + (resolved ? 'resueltos' : 'pendientes') + '.</p>'
    );
}
