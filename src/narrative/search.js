/**
 * Búsqueda global en capítulos, escenas, notas, prólogo, eventos y extras — Narrative Lab
 */

import { normalizeSearch, stripHtml } from '../core/utils.js';

/**
 * @typedef {Object} SearchHit
 * @property {'chapter'|'scene'|'note'|'synopsis'|'prologue'|'event'|'extra'|'historicalContext'|'worldRules'|'worldRule'|'plot'|'place'} kind
 * @property {string} bookId
 * @property {string} bookName
 * @property {string} id
 * @property {string} label
 * @property {string} excerpt
 * @property {string} [chapterId]
 */

/**
 * @param {import('../core/types.js').Book} book
 * @param {string} query
 * @returns {SearchHit[]}
 */
export function searchInBook(book, query) {
  const q = normalizeSearch(query).trim().replace(/\s+/g, ' ');
  if (!q) return [];
  /** @type {SearchHit[]} */
  const hits = [];

  // Conservar el contexto del campo que coincidió, incluso si fue una fecha o un título.
  let excerpt;
  function match(html) {
    if (!html) return false;
    const text = stripHtml(html).normalize('NFC').replace(/\s+/g, ' ').trim();
    const pos = normalizeSearch(text).indexOf(q);
    if (pos < 0) return false;
    const size = Math.max(120, q.length + 40);
    const start = Math.max(0, Math.min(pos - 45, text.length - size));
    excerpt = (start ? '…' : '') + text.slice(start, start + size) +
      (start + size < text.length ? '…' : '');
    return true;
  }

  if (match(book.synopsis)) {
    hits.push({
      kind: 'synopsis',
      bookId: book.id,
      bookName: book.name,
      id: 'synopsis',
      label: 'Sinopsis',
      excerpt,
    });
  }

  if (match(book.prologue)) {
    hits.push({
      kind: 'prologue',
      bookId: book.id,
      bookName: book.name,
      id: 'prologue',
      label: 'Prólogo',
      excerpt,
    });
  }

  if (match(book.historicalContext)) {
    hits.push({
      kind: 'historicalContext',
      bookId: book.id,
      bookName: book.name,
      id: 'historicalContext',
      label: 'Contexto',
      excerpt,
    });
  }

  if (match(book.worldRules)) {
    hits.push({
      kind: 'worldRules',
      bookId: book.id,
      bookName: book.name,
      id: 'worldRules',
      label: 'Reglas del mundo (legacy)',
      excerpt,
    });
  }

  for (const wr of book.rules || []) {
    if (match(wr.title) || match(wr.content)) {
      hits.push({
        kind: 'worldRule',
        bookId: book.id,
        bookName: book.name,
        id: wr.id,
        label: `Regla: ${wr.title || '(sin título)'}`,
        excerpt,
      });
    }
  }

  for (const eb of book.extraBlocks || []) {
    if (match(eb.title) || match(eb.content)) {
      hits.push({
        kind: 'extra',
        bookId: book.id,
        bookName: book.name,
        id: eb.id,
        label: `Extra: ${eb.title}`,
        excerpt,
      });
    }
  }

  for (const ev of book.events || []) {
    if (match(ev.title) || match(ev.dateLabel) || match(ev.narrativeDate || '') || match(ev.content)) {
      hits.push({
        kind: 'event',
        bookId: book.id,
        bookName: book.name,
        id: ev.id,
        label: `Evento: ${ev.title || '(sin título)'}`,
        excerpt,
      });
    }
  }

  for (const note of book.notes || []) {
    if (match(note.title) || match(note.content)) {
      hits.push({
        kind: 'note',
        bookId: book.id,
        bookName: book.name,
        id: note.id,
        label: `Nota: ${note.title}`,
        excerpt,
      });
    }
  }

  for (const p of book.plots || []) {
    const blob = `${p.title || ''} ${p.narrativeGoal || ''} ${p.mainConflict || ''} ${p.description || ''}`;
    if (match(blob)) {
      hits.push({
        kind: 'plot',
        bookId: book.id,
        bookName: book.name,
        id: p.id,
        label: `Trama: ${p.title || '(sin título)'}`,
        excerpt,
      });
    }
  }

  for (const pl of book.places || []) {
    const blob = `${pl.name || ''} ${pl.description || ''}`;
    if (match(blob)) {
      hits.push({
        kind: 'place',
        bookId: book.id,
        bookName: book.name,
        id: pl.id,
        label: `Lugar: ${pl.name || '(sin nombre)'}`,
        excerpt,
      });
    }
  }

  for (const ch of book.chapters || []) {
    if (match(ch.title) || match(ch.content)) {
      hits.push({
        kind: 'chapter',
        bookId: book.id,
        bookName: book.name,
        id: ch.id,
        label: `Capítulo: ${ch.title}`,
        chapterId: ch.id,
        excerpt,
      });
    }
    for (const sc of ch.scenes || []) {
      if (match(sc.title) || match(sc.content)) {
        hits.push({
          kind: 'scene',
          bookId: book.id,
          bookName: book.name,
          id: sc.id,
          label: `Escena: ${sc.title} (${ch.title})`,
          chapterId: ch.id,
          excerpt,
        });
      }
    }
  }

  return hits;
}

/**
 * @param {import('../core/types.js').Workspace} ws
 * @param {string} query
 * @returns {SearchHit[]}
 */
export function searchWorkspace(ws, query) {
  /** @type {SearchHit[]} */
  const all = [];
  for (const b of ws.books || []) {
    all.push(...searchInBook(b, query));
  }
  return all;
}
