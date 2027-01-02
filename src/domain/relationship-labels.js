import { formatCharacterDisplayName } from './character-display.js';

export function relTypeLabel(t, fallback = String(t)) {
  if (t === 'character_chapter') return 'Personaje → Capítulo';
  if (t === 'character_scene') return 'Personaje → Escena';
  if (t === 'event_event') return 'Evento ↔ Evento';
  if (t === 'character_character') return 'Personaje ↔ Personaje';
  if (t === 'character_event') return 'Personaje → Evento';
  if (t === 'plot_character') return 'Trama → Personaje';
  if (t === 'plot_event') return 'Trama → Evento';
  if (t === 'plot_chapter') return 'Trama → Capítulo';
  if (t === 'place_character') return 'Lugar → Personaje';
  if (t === 'place_plot') return 'Lugar → Trama';
  if (t === 'place_event') return 'Lugar → Evento';
  return fallback;
}

export function indexLabels(book) {
  const labels = new Map();
  const add = (kind, item, title) => labels.set(kind + ':' + item.id, title || 'Sin título');
  for (const person of book.characters || [])
    add('character', person, formatCharacterDisplayName(person));
  for (const chapter of book.chapters || []) {
    add('chapter', chapter, chapter.title);
    for (const scene of chapter.scenes || [])
      add('scene', scene, chapter.title + ' · ' + scene.title);
  }
  for (const plot of book.plots || []) add('plot', plot, plot.title);
  for (const place of book.places || []) add('place', place, place.name);
  for (const event of book.events || []) add('event', event, event.title);
  return ({ kind, id }) => labels.get(kind + ':' + id) || 'Ficha no disponible';
}
