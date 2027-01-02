import { it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { populateTemplate } from './book-template.js';
import { createEmptyBook } from './models.js';
const { templates } = JSON.parse(readFileSync('public/data/templates.json','utf8'));
it.each(templates)('$id asigna los capítulos una vez y crea tareas independientes', tpl=>{
 const b=createEmptyBook(), other=createEmptyBook();
 for(const book of [b,other])populateTemplate(book,tpl);
 expect(b.acts.map(a=>a.chapterIds).flat()).toEqual(b.chapters.map(c=>c.id));
 expect(b.acts.every(a=>a.chapterIds.length>=2)).toBe(true);
 expect(b.kanbanBoards[0].columns[0].tasks).toHaveLength(b.chapters.length);
 expect(other.chapters[0].id).not.toBe(b.chapters[0].id);
});
