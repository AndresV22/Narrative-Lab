import { checkpoint } from '../domain/recovery.js';
import { createSnapshot } from '../domain/models.js';

const fields = new Set(
  'name title synopsis historicalContext worldRules prologue epilogue extras content chapterGoal description narrativeGoal mainConflict body excerpt personality likes dislikes goals conflicts narrativeArc birthPlace dateLabel narrativeDate paternalSurname maternalSurname'.split(
    ' '
  )
);

/** Una propuesta por campo. Se conservan etiquetas, atributos e identificadores. */
export function replacementPlan(book, query, replacement) {
  const changes = [];
  if (!query.trim() || query === replacement) return changes;
  function visit(item, label, scene) {
    if (!item || typeof item !== 'object') return;
    const location = [label, item.title || item.name].filter(Boolean).join(' / ');
    for (const [key, value] of Object.entries(item)) {
      if (['snapshots', 'versions', 'trash', 'writingPlan', 'publication', 'exportHistory'].includes(key)) continue;
      if (Array.isArray(value)) {
        for (const child of value) visit(child, location, key === 'scenes' ? child : null);
        continue;
      }
      if (!fields.has(key) || typeof value !== 'string' || !value.includes(query)) continue;
      const template = document.createElement('template');
      const rich = /<[a-z][^>]*>/i.test(value);
      if (rich) template.innerHTML = value;
      else template.content.append(document.createTextNode(value));
      const walker = document.createTreeWalker(template.content, NodeFilter.SHOW_TEXT);
      let count = 0,
        preview = '';
      while (walker.nextNode()) {
        const node = walker.currentNode;
        if (node.parentElement?.closest('script,style')) continue;
        const index = node.data.indexOf(query);
        if (index < 0) continue;
        preview ||= node.data.slice(Math.max(0, index - 42), index + query.length + 42);
        const pieces = node.data.split(query);
        count += pieces.length - 1;
        node.data = pieces.join(replacement);
      }
      if (count)
        changes.push({
          item,
          key,
          scene,
          location,
          count,
          preview,
          before: value,
          after: rich ? template.innerHTML : template.content.textContent,
        });
    }
  }
  visit(book, '');
  return changes;
}

export function applyPlan(book, changes) {
  if (!changes.length || changes.some((c) => c.item[c.key] !== c.before)) return false;
  book.snapshots.unshift(createSnapshot('Antes de reemplazar', { ...book, snapshots: [] }));
  for (const scene of new Set(changes.map((c) => c.scene).filter(Boolean))) checkpoint(scene);
  for (const change of changes) change.item[change.key] = change.after;
  return true;
}
