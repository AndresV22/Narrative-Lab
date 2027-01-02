import { worldSearchRows } from '../domain/world/directory.js';
import { normalizeSearch, wordCountFromHtml, escapeHtml } from '../core/utils.js';
import { computeProgressWordStats, htmlToPlainText } from './export.js';
import { getCharacterUsage, READING_WPM } from './stats.js';
import { kinds, label } from '../domain/series.js';

export function metrics({ reader, books, index }, person) {
  const rows = (reader?.books || books).map((book, i) => {
    if (reader) {
      const entries = reader.entries.filter(
        (e) => e.book === i && ['chapter', 'scene'].includes(e.kind)
      );
      return {
        book,
        total: entries.reduce((n, e) => n + wordCountFromHtml(escapeHtml(e.text)), 0),
      };
    }
    const { total, goal } = computeProgressWordStats(book);
    const scenes = book.chapters.flatMap((c) => c.scenes);
    const sessions = new Map((book.writingPlan?.sessions || []).map((x) => [x.id, x.ms]));
    const ms = sessions.size ? [...sessions.values()].reduce((x, y) => x + y, 0) : null;
    const match = (id) => index.find(book.id, { kind: 'character', id })?.id === person;
    const appearances = new Set(
      [...getCharacterUsage(book).values()]
        .filter((row) => match(row.characterId))
        .flatMap((row) => row.sceneIds)
    );
    const valid = scenes.filter((sc) => appearances.has(sc.id));
    const pov = scenes.filter((sc) => present(sc.povId)).length;
    function present(id) {
      return person ? match(id) : !id;
    }
    const length = scenes.reduce((n, sc) => n + wordCountFromHtml(sc.content), 0);
    return {
      book,
      total,
      goal,
      ms,
      appearances: valid.length,
      pov,
      count: scenes.length,
      pace: scenes.length ? Math.round(length / scenes.length) : null,
    };
  });
  const sum = (k, filter = () => true) => rows.filter(filter).reduce((n, r) => n + (r[k] || 0), 0);
  const total = sum('total'),
    goal = sum('goal');
  return {
    rows,
    total,
    progress: goal ? Math.round((100 * sum('total', (r) => r.goal > 0)) / goal) : null,
    ms: rows.some((r) => r.ms != null) ? sum('ms') : null,
    reading: total ? Math.max(1, Math.round(total / READING_WPM)) : 0,
  };
}

export function recordsForSearch({ reader, books, s }) {
  const rows = [];
  const add = (book, kind, title, body, ref) => {
    const text = htmlToPlainText(body || '');
    rows.push({ book, kind, title, text, ref });
  };
  if (reader)
    return reader.entries.map((e) => ({
      book: reader.books[e.book],
      kind: ['chapter', 'scene'].includes(e.kind) ? 'text' : 'card',
      title: e.title,
      text: e.text,
    }));
  for (const b of books) {
    for (const [key, name] of [
      ['prologue', 'Prólogo'],
      ['epilogue', 'Epílogo'],
      ['synopsis', 'Sinopsis'],
    ])
      if (b[key]) add(b, 'text', name, b[key]);
    for (const c of b.chapters) {
      add(b, 'text', c.title, c.content, { chapter: c.id });
      for (const sc of c.scenes)
        add(b, 'text', c.title + ' · ' + sc.title, sc.content, { chapter: c.id, scene: sc.id });
    }
    for (const n of [...b.notes, ...(b.extraBlocks || [])]) add(b, 'note', n.title, n.content);
    for (const [kind, key] of Object.entries(kinds))
      for (const item of b[key] || []) add(b, 'card', label(kind, item), recordText(item));
  }
  for (const owner of [s, ...books])
    for (const card of worldSearchRows(owner, books)) {
      rows.push({ ...card, book: owner === s ? null : owner, kind: 'card' });
    }
  for (const n of [...s.notes, ...s.rules]) add(null, 'note', n.title, n.content);
  if (s.synopsis) add(null, 'note', 'Sinopsis de la serie', s.synopsis);
  for (const e of s.catalog) add(null, 'card', label(e.kind, e.common), recordText(e.common));
  return rows;
}
export function recordText(item) {
  return Object.entries(item)
    .filter(
      ([k, v]) => typeof v === 'string' && v && !/(id$|url$|image|createdAt|updatedAt)/i.test(k)
    )
    .map(([, v]) => v)
    .join(' · ');
}
export function searchIndex(ctx) {
  const rows = recordsForSearch(ctx).map((r) => ({
    ...r,
    query: normalizeSearch(r.title + ' ' + r.text),
  }));
  return (query, kind, book) => {
    const q = normalizeSearch(query.trim());
    return rows.filter(
      (r) => (!kind || r.kind === kind) && (!book || book === r.book) && r.query.includes(q)
    );
  };
}
