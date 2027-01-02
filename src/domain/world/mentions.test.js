import { it, expect } from 'vitest';
import { mentionQuery, adjustMentions, transferMentions } from './mentions.js';
import { ref } from './model.js';
import { reconcileWorlds } from './share.js';
const source = { kind: 'scene', id: 's', chapterId: 'c' };
const mark = { start: 3, end: 8, text: 'Clara', target: ref('clara', 'character') };
it('distingue correo, arroba literal y búsqueda con tilde', () => {
  for (const s of ['@', 'ana@Cla', '@@Cla', '@Cla.', '@Cla '])
    expect(mentionQuery(s)).toBeUndefined();
  expect(mentionQuery('¿@Álv')).toBe('Álv');
});
it('conserva acentos, emoji, formato y la identidad al deshacer, rehacer y dividir', () => {
  const b = {};
  const undo = adjustMentions(b, source, '😀 @Cl', '<p>😀 <b>Cl</b>ara y Clara</p>', mark);
  const m = b.world.mentions[0];
  expect(m.before).toBe('😀 ');
  undo(-1);
  expect(b.world).toBeUndefined();
  undo(1);
  adjustMentions(b, source, '😀 Clara y Clara', 'A😀 Clara y Clara');
  expect(b.world.mentions[0].start).toBe(4);
  const restore = adjustMentions(b, source, 'A😀 Clara y Clara', 'A😀 Cora y Clara');
  expect(b.world.mentions[0].state).toBe('review');
  restore(-1);
  transferMentions(b, { id: 's' }, { id: 'dos' }, 'split', 'A😀 ', 'Clara y Clara');
  expect(b.world.mentions[0]).toMatchObject({
    id: m.id,
    start: 0,
    state: 'active',
    source: { id: 'dos' },
  });
  transferMentions(b, { id: 'dos' }, { id: 'tres' }, 'copy', 'Clara y Clara', 'Clara y Clara');
  expect(b.world.mentions[1].id).not.toBe(m.id);
  transferMentions(b, { id: 'tres' }, { id: 'otro' }, 'move', 'Clara y Clara', 'Fin.Clara y Clara');
  expect(b.world.mentions[1].start).toBe(4);
});
it('una restauración con texto distinto no reasigna una mención a otro nombre', () => {
  const b = {
    characters: [{ id: 'clara' }],
    chapters: [{ id: 'c', scenes: [{ id: 's', content: '😀 Laura' }] }],
  };
  adjustMentions(b, source, '😀 @Cl', '😀 Clara', mark);
  reconcileWorlds({ books: [b] });
  expect(b.world.mentions[0].state).toBe('review');
});
