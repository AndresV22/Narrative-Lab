import { indexLabels, relTypeLabel } from '../relationship-labels.js';
import { characterLinkCanonicalPhrase } from '../../narrative/relations.js';
import { ref } from './model.js';

// En una serie, los extremos y el rol viven en la entrega, no en los campos comunes.
export function relationshipCards(owner, books) {
  const cards = new Map();
  const links = new Map();
  const localKey = (bookId, target) => JSON.stringify([bookId, target.kind, target.id]);
  for (const { local, entryId } of owner.members ? owner.links || [] : [])
    links.set(localKey(local.bookId, local), ref(entryId, 'catalog'));
  const members = owner.members && new Set(owner.members.map((m) => m.bookId));
  for (const book of members ? books.filter((b) => members.has(b.id)) : [owner]) {
    if (!book.relationships?.length) continue;
    const lookup = (target) =>
      members ? links.get(localKey(book.id, target)) : ref(target.id, target.kind);
    const label = indexLabels(book);
    for (const r of book.relationships) {
      const card = lookup(ref(r.id, 'relationship'));
      if (!card || !r.from || !r.to) continue;
      const from = label(r.from),
        to = label(r.to);
      const type = relTypeLabel(r.type, 'Relación');
      const title = characterLinkCanonicalPhrase(r, from, to);
      const items = cards.get(card.id) || [];
      items.push({
        title,
        type,
        from,
        to,
        source: lookup(r.from),
        destination: lookup(r.to),
        book: members ? book.name : '',
        description: r.description,
        disabled: r.disabled,
      });
      cards.set(card.id, items);
    }
  }
  return cards;
}
