const segmenter = new Intl.Segmenter('es', { granularity: 'sentence' });
const words = (text) =>
  text
    .toLowerCase()
    .normalize('NFC')
    .match(/[\p{L}\p{M}]+/gu) || [];
const ratio = (a, b) => (b ? Math.round((100 * a) / b) : 0);
const mean = (a, b) => (b ? Math.round((10 * a) / b) / 10 : 0);
function bucket(title) {
  return {
    title,
    words: 0,
    dialogue: 0,
    sentences: 0,
    paragraphs: 0,
    frequency: new Map(),
    comments: [],
    alerts: 0,
  };
}
export function summarize(b) {
  const unique = b.frequency.size;
  return {
    title: b.title,
    words: b.words,
    unique,
    diversity: ratio(unique, b.words),
    dialogue: ratio(b.dialogue, b.words),
    sentence: mean(b.words, b.sentences),
    paragraph: mean(b.words, b.paragraphs),
    minutes: Math.ceil(b.words / 200),
    alerts: b.alerts,
  };
}

export function manuscriptStats(items, comments) {
  const total = bucket('Manuscrito'),
    groups = new Map(),
    byItem = new Map();
  for (const item of items) {
    const key = item.kind === 'scene' ? 'chapter:' + item.chapterId : item.kind + ':' + item.id;
    if (!groups.has(key)) groups.set(key, { ...bucket(item.title), source: item });
    byItem.set(item, groups.get(key));
  }
  for (const comment of comments) {
    const item = items.find(
      (i) =>
        i.kind === comment.sourceKind &&
        (i.id === comment.sourceId || ['prologue', 'epilogue'].includes(i.kind))
    );
    if (item) byItem.get(item).comments.push({ item, comment });
  }
  function collect(item, rows, hits) {
    const group = byItem.get(item);
    for (const b of [group, total]) b.alerts += hits.length;
    for (const { text } of rows) {
      const tokens = words(text);
      if (!tokens.length) continue;
      const sentences = Array.from(segmenter.segment(text)).filter((s) =>
        /\p{L}/u.test(s.segment)
      ).length;
      // En diálogo con raya se omiten los incisos alternos del narrador.
      const dialogue = /^\s*[—»]/.test(text)
        ? text.replace(/^\s*»\s*/, '—').split('—').reduce((n, t, i) => n + (i % 2 ? words(t).length : 0), 0)
        : 0;
      for (const b of [group, total]) {
        b.paragraphs++;
        b.words += tokens.length;
        b.dialogue += dialogue;
        b.sentences += sentences;
        for (const w of tokens) b.frequency.set(w, (b.frequency.get(w) || 0) + 1);
      }
    }
  }
  return { total, groups: [...groups.values()], collect, byItem };
}
export const frequent = (b) => [...b.frequency].sort((a, b) => b[1] - a[1]).slice(0, 10);
