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
  for (const item of book.storyObjects || []) {
    objectHistory(item, index, (at, previous, state) => {
      const estimated = previous && compare(previous, at).estimated;
      const reason = {
        destroyed: 'figura como destruido',
        lost: 'figura como perdido',
        holder: 'tiene otro portador registrado',
      }[state];
      const action = at.entry.action === 'use' ? 'Se usa' : 'Se entrega';
      const refs = previous && previous.row !== at.row ? [previous.row, at.row] : [at.row];
      report(
        'object',
        estimated ? 'Informativa' : state === 'holder' ? 'Media' : 'Alta',
        action +
          ' «' +
          item.title +
          '», pero ' +
          reason +
          '.' +
          (estimated ? ' Según el orden del manuscrito.' : ''),
        refs,
        chars.get(at.entry.personId),
        null,
        [
          item.id,
          at.entry.id,
          item.title,
          state,
          at.entry.action,
          previous?.entry.id,
          previous?.entry.personId || item.ownerId,
          estimated,
        ]
      );
    });
  }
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
      const comparisons = discoveries.map((d) => compare(d, at));
      if (comparisons.some((c) => c.delta <= 0)) continue;
      const first = chronological(discoveries)[0];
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

// Mantener los huecos de las escenas sin fecha. Ordenar por separado las fechas
// de cada calendario y las horas conocidas para no mezclar escalas incompatibles.
function sortSlots(items, key, compareValues) {
  const groups = new Map();
  items.forEach((item, i) => {
    const k = key(item);
    if (k === undefined) return;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(i);
  });
  for (const slots of groups.values()) {
    const sorted = slots.map((i) => items[i]).sort(compareValues);
    slots.forEach((slot, i) => (items[slot] = sorted[i]));
  }
}

function chronological(history) {
  history.sort((a, b) => a.n - b.n);
  sortSlots(
    history,
    (h) => h.row.start?.scale,
    (a, b) => a.row.start.day - b.row.start.day
  );
  sortSlots(
    history,
    (h) => (h.row.from === null ? undefined : h.row.start.scale + ':' + h.row.start.day),
    (a, b) => a.row.from - b.row.from
  );
  return history;
}

export function objectHistory(item, index, visit) {
  const history = chronological(
    item.entries
      .map((entry) => ({ entry, ...index.get(entry.sceneId) }))
      .filter((h) => h.row)
  );
  let state = item.state || 'intact',
    ownerId = item.ownerId,
    placeId = item.placeId;
  let changed, holder;
  for (const h of history) {
    const { entry: e, row } = h;
    if (e.action === 'lost' || e.action === 'destroyed') {
      if (state === 'destroyed') continue;
      state = e.action;
      changed = h;
      ownerId = '';
      holder = null;
    } else if (e.action === 'repair' || e.action === 'recover') {
      if (state === 'destroyed' && e.action !== 'repair') continue;
      state = 'intact';
      changed = null;
      if (e.personId) {
        ownerId = e.personId;
        holder = h;
      }
    } else if (e.action === 'transfer' || e.action === 'use') {
      if (state !== 'intact') {
        visit?.(h, changed, state);
        continue;
      }
      if (e.action === 'transfer') {
        ownerId = e.personId;
        holder = h;
      } else if (ownerId && e.personId && ownerId !== e.personId) visit?.(h, holder, 'holder');
    }
    if (e.placeId) placeId = e.placeId;
    else if (e.action !== 'use' && row.scene.placeId) placeId = row.scene.placeId;
  }
  return { state, ownerId, placeId, history };
}
