const sections = new Map([
  ['synopsis', 'Sinopsis'],
  ['historicalContext', 'Contexto'],
  ['worldRules', 'Reglas del mundo'],
  ['prologue', 'Prólogo'],
  ['epilogue', 'Epílogo'],
  ['extras', 'Extras'],
]);

const collections = new Map([
  ['worldRule', { list: 'rules', fallback: 'Regla' }],
  ['chapter', { list: 'chapters', fallback: 'Capítulo' }],
  ['note', { list: 'notes', fallback: 'Nota' }],
  ['extra', { list: 'extraBlocks', fallback: 'Extra' }],
  ['plot', { list: 'plots', fallback: 'Trama', field: 'description' }],
  ['place', { list: 'places', fallback: 'Lugar', field: 'description', label: 'name' }],
]);

function fragment(target, field, title) {
  return {
    title,
    read: () => target?.[field] || '',
    write(html) {
      if (target) target[field] = html;
    },
  };
}

function cleanTitle(value) {
  return value ? String(value).trim() : '';
}

/**
 * Localiza de nuevo el destino en cada operación por si se ha restaurado el libro.
 * @param {import('../core/types.js').Book} book
 * @param {string} kind
 * @param {string|null} id
 * @param {string|null} chapterId
 */
export function resolveFragment(book, kind, id = null, chapterId = null) {
  if (sections.has(kind)) return fragment(book, kind, sections.get(kind));
  if (kind === 'scene' && id && chapterId) {
    const chapter = book.chapters.find((item) => item.id === chapterId);
    const scene = chapter?.scenes.find((item) => item.id === id);
    const title = cleanTitle(scene?.title);
    const parent = cleanTitle(chapter?.title);
    return fragment(scene, 'content', title && parent ? `${title} — ${parent}` : title || 'Escena');
  }
  const spec = collections.get(kind);
  if (!id || !spec) return fragment(null, 'content', 'Fragmento');
  const item = book[spec.list]?.find((entry) => entry.id === id);
  const title = cleanTitle(item?.[spec.label ?? 'title']) || spec.fallback;
  return fragment(item, spec.field ?? 'content', title);
}
