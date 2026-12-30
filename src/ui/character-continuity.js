import { sceneRows } from '../narrative/continuity.js';
import { lifeAt } from '../narrative/story-time.js';
import { sortByOrder } from '../core/utils.js';
import { chaptersForCharacter } from '../narrative/relations.js';
import { esc } from './planning.js';
import { describeScene } from './continuity.js';

export function characterHistory(book, person) {
  const rows = sceneRows(book).filter((r) => r.people.includes(person.id));
  const linked = new Set(chaptersForCharacter(book, person.id).map((c) => c.chapterId));
  const chapters = sortByOrder(book.chapters);
  const appearances = chapters.filter((c) => linked.has(c.id) || rows.some((r) => r.chapter === c));
  if (!appearances.length)
    return '<p>Vincula el personaje a un capítulo o márcalo como presente en una ficha de escena para iniciar el seguimiento.</p>';
  const places = new Set(rows.map((r) => r.place).filter(Boolean));
  const gaps = [];
  let absent = 0;
  for (const chapter of chapters) {
    if (!appearances.includes(chapter)) {
      absent++;
      continue;
    }
    if (absent && chapter !== appearances[0])
      gaps.push(absent + ' antes de «' + chapter.title + '»');
    absent = 0;
  }
  if (absent) gaps.push(absent + ' al final');
  function label(chapter, last) {
    const candidates = rows.filter((r) => r.chapter === chapter);
    const title = candidates.at(last ? -1 : 0)?.scene.title;
    return esc(chapter.title + (title ? ' › ' + title : ''));
  }
  return `<h2>Recorrido de ${esc(person.name)}</h2>
 <p>En orden de manuscrito · ${appearances.length} capítulos · ${rows.length} escenas</p>
 <article>
 <p>Primera aparición</p><h3>${label(appearances[0])}</h3>
 <p>Última aparición</p><h3>${label(appearances.at(-1), true)}</h3>
 <p>Lugares</p><h3>${esc([...places].join(', ') || 'Sin definir')}</h3>
 <p>Capítulos consecutivos sin aparecer desde su presentación</p><h3>${esc(gaps.join(' · ') || 'Ninguno')}</h3>
 </article>
 ${rows
   .map((r) => {
     const { status, age } = lifeAt(person, r.start, book.storyCalendar);
     return `<article><small>${esc(r.chapter.title)}</small><h3>${esc(r.scene.title)}</h3>
   <p>${esc(describeScene(r))}</p><p>${status}${age === undefined ? '' : ' · ' + age + ' años'}</p></article>`;
   })
   .join('')}`;
}
