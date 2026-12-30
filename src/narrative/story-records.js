import { formatCharacterDisplayName } from '../domain/character-display.js';

export function sceneIndex(rows) {
  return new Map(rows.map((row, n) => [row.scene.id, { row, n }]));
}

// Si las fechas coinciden, la hora solo deshace el empate cuando se conocen ambas.
function compare(a, b) {
  const x = a.row,
    y = b.row;
  if (x.start && x.start.scale === y.start?.scale) {
    const days = x.start.day - y.start.day;
    if (days) return { delta: days };
    if (x.from !== null && y.from !== null && x.from !== y.from) return { delta: x.from - y.from };
  }
  return { delta: a.n - b.n, estimated: a.n !== b.n };
}

export function recordIssues(book, rows, chars, report) {
  const index = sceneIndex(rows);
  for (const fact of book.knowledgeFacts || []) {
    for (const use of fact.entries) {
      const person = chars.get(use.personId),
        at = index.get(use.sceneId);
      if (!person || !at || use.action !== 'use') continue;
      const discoveries = fact.entries
        .filter((e) => e.action === 'learn' && e.personId === person.id)
        .map((e) => index.get(e.sceneId))
        .filter(Boolean);
      if (!discoveries.length) continue;
      const comparisons = discoveries.map((d) => ({ ...compare(d, at), d }));
      if (comparisons.some((c) => c.delta <= 0)) continue;
      const first = comparisons.sort((a, b) => a.delta - b.delta)[0].d;
      const estimated = comparisons.some((c) => c.estimated);
      report(
        'knowledge',
        estimated ? 'Informativa' : 'Alta',
        formatCharacterDisplayName(person) +
          ' utiliza «' +
          fact.title +
          '» antes de descubrirlo.' +
          (estimated ? ' Según el orden del manuscrito.' : ''),
        [at.row, first.row],
        person,
        null,
        [fact.id, use.id, fact.title, estimated]
      );
    }
  }
}
