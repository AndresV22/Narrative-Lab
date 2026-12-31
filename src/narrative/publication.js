import { cleanExportHtml } from './export.js';
import { escapeHtml, sortByOrder } from '../core/utils.js';
import { extras, metadata } from '../domain/publication.js';
const esc = (s) => escapeHtml(String(s || ''));
const paragraphs = (s) =>
  s
    .trim()
    .split('\n')
    .map((line) => '<p>' + esc(line) + '</p>')
    .join('');
export function roman(n) {
  let out = '';
  for (const [v, s] of [
    [1000, 'M'],
    [900, 'CM'],
    [500, 'D'],
    [400, 'CD'],
    [100, 'C'],
    [90, 'XC'],
    [50, 'L'],
    [40, 'XL'],
    [10, 'X'],
    [9, 'IX'],
    [5, 'V'],
    [4, 'IV'],
    [1, 'I'],
  ]) {
    while (n >= v) {
      out += s;
      n -= v;
    }
  }
  return out;
}
// Se conserva el énfasis del editor y la maquetación se toma del perfil.
function content(html) {
  const template = document.createElement('template');
  template.innerHTML = html || '';
  const root = template.content;
  root
    .querySelectorAll('script,style,iframe,object,svg,math,template')
    .forEach((el) => el.remove());
  for (const el of [...root.querySelectorAll('*')]) {
    if (
      !el.matches(
        'h1,h2,h3,h4,h5,h6,p,div,blockquote,ul,ol,li,pre,br,hr,b,i,u,em,strong,s,sub,sup,span,img'
      )
    ) {
      el.replaceWith(...el.childNodes);
      continue;
    }
    const src = el.getAttribute('src');
    const style = el.style;
    const bold = style.fontWeight === 'bold' || +style.fontWeight >= 600;
    const italic = style.fontStyle === 'italic',
      underline = style.textDecoration.includes('underline');
    for (const attr of [...el.attributes]) el.removeAttribute(attr.name);
    if (el.tagName === 'IMG' && /^data:image\/(png|jpeg|webp|gif);base64,/i.test(src)) el.src = src;
    if (bold) el.style.fontWeight = 'bold';
    if (italic) el.style.fontStyle = 'italic';
    if (underline) el.style.textDecoration = 'underline';
  }
  const text = root.textContent.trim();
  return {
    text,
    html: text || root.querySelector('img') ? cleanExportHtml(template.innerHTML) : '',
  };
}
export function chaptersOf(book) {
  return sortByOrder(book.chapters || [], 'order');
}
export function buildEdition(book, p, chapterId) {
  const sections = [],
    issues = [];
  let count = 0,
    hasText = false,
    skipped = 0;
  function add(title, html, kind = 'extra') {
    const section = { title, kind, html, id: 'pub-' + sections.length };
    sections.push(section);
    return section;
  }
  function issue(message, target, blocking = false) {
    issues.push({ message, target, blocking });
  }
  if (!chapterId) {
    if (p.titlePage) add(p.title, `<h1>${esc(p.title)}</h1><p>${esc(p.author)}</p>`, 'title');
    for (const k of ['legal', 'dedication', 'epigraph'])
      if (p[k].trim()) add(extras[k], paragraphs(p[k]));
    if (p.toc) add('Índice', '', 'toc');
  }
  function inspect(raw, label, section) {
    const c = content(raw);
    if (!c.html) issue(label + ' sin texto.', section.id);
    if (/\b(?:TODO|XXX)\b|\[PENDIENTE\]/.test(c.text))
      issue('Texto provisional en ' + label, section.id);
    if (c.text) hasText = true;
    return c.html;
  }
  function endPiece(key, name) {
    if (chapterId || !p[key] || !book[key]) return;
    const c = content(book[key]);
    if (!c.html) return;
    const s = add(name, '', 'part');
    s.html = inspect(book[key], name, s);
  }
  endPiece('prologue', 'Prólogo');
  const printed = new Set();
  const omitted = new Set(p.omit);
  for (const ch of chaptersOf(book)) {
    if (chapterId ? ch.id !== chapterId : ch.excluded || omitted.has(ch.id)) {
      skipped++;
      continue;
    }
    if (!chapterId && p.acts)
      for (const act of book.acts || []) {
        if (act.chapterIds.includes(ch.id) && !printed.has(act.id)) {
          printed.add(act.id);
          add(act.title, '', 'act');
        }
      }
    count++;
    const prefix =
      p.numbers === 'none' ? '' : (p.numbers === 'roman' ? roman(count) : count) + ' · ';
    const s = add(prefix + ch.title, '', 'chapter');
    if (!ch.title.trim()) issue('Capítulo sin título en posición ' + count, s.id);
    if (p.goals && ch.chapterGoal)
      s.html += '<p><b>Objetivo del capítulo</b> ' + esc(ch.chapterGoal) + '</p>';
    let written = false;
    if (ch.content && content(ch.content).html) {
      s.html += inspect(ch.content, ch.title, s);
      written = true;
    }
    for (const scene of sortByOrder(ch.scenes || [], 'order')) {
      if (scene.excluded || omitted.has(scene.id)) {
        skipped++;
        continue;
      }
      const html = inspect(scene.content, 'Escena «' + scene.title + '»', s);
      if (!html) continue;
      if (written && p.separator) s.html += '<p class="divider">' + esc(p.separator) + '</p>';
      if (p.sceneTitles) s.html += '<h3>' + esc(scene.title) + '</h3>';
      s.html += html;
      written = true;
    }
    if (!written) issue('Capítulo vacío · ' + ch.title, s.id);
  }
  endPiece('epilogue', 'Epílogo');
  if (!chapterId)
    for (const k of ['thanks', 'bio'])
      if (p[k].trim()) add(extras[k], paragraphs(p[k]), k === 'thanks' ? 'part' : 'extra');
  if (!chapterId && skipped)
    issue(skipped + ' capítulos o escenas fuera de la edición.', 'content');
  if (!hasText) issue('Falta texto del manuscrito. Revisa la selección.', 'content', true);
  if (!p.title.trim()) issue('Falta el título del libro.', 'metadata');
  if (p.isbn && !/^(\d{13}|\d{9}[0-9X])$/.test(p.isbn.replace(/[- ]/g, '')))
    issue('Revisa la longitud del ISBN.', 'metadata');
  if (book.editorComments?.some((c) => !c.resolved))
    issue('Quedan comentarios pendientes en el libro.', 'comments');
  const entries = sections.filter((s) => ['chapter', 'part', 'act'].includes(s.kind));
  const toc = sections.find((s) => s.kind === 'toc');
  if (toc) {
    if (!entries.length) issue('El índice está vacío.', 'content');
    toc.html = entries
      .map((s) => `<p class="toc-row"><a href="#${s.id}">${esc(s.title)}</a></p>`)
      .join('');
  }
  for (const s of sections) {
    if (s.kind !== 'title') s.html = `<h2>${esc(s.title)}</h2>` + s.html;
  }
  return { sections, issues, count };
}
export function editionHtml(edition) {
  return (
    '<article class="nl-book-export">' +
    edition.sections.map((s) => s.html.replace(/^<(h[12])>/, `<$1 id="${s.id}">`)).join('') +
    '</article>'
  );
}
export function metadataText(p) {
  return Object.keys(metadata)
    .filter((k) => p[k])
    .map((k) => metadata[k] + ' · ' + p[k])
    .join('\n');
}
