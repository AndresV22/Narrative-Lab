import { buildEdition, editionHtml } from '../narrative/publication.js';
import {
  exportEpubFromHtml,
  htmlToMarkdown,
  htmlToPlainText,
  sanitizeFilename,
  downloadText,
  downloadBlob,
} from '../narrative/export.js';
import { escapeHtml } from '../core/utils.js';
import { paginate, printPages } from './publication-layout.js';
import { designCover } from './publication-cover.js';

export async function prepare(book, p, chapterId) {
  const edition = buildEdition(book, p, chapterId);
  const layout = await paginate(edition, p);
  const cover = await designCover(chapterId ? { ...p, cover: 'none' } : p, book, layout.d);
  layout.issues.push(...cover.issues);
  return { ...layout, edition, cover: cover.canvas };
}
function digital(p, edition) {
  const nav = edition.sections
    .filter((s) => ['act', 'part', 'chapter'].includes(s.kind))
    .map((s) => `<li><a href="chapter.xhtml#${s.id}">${escapeHtml(s.title)}</a></li>`)
    .join('');
  const xml = Object.entries({
    creator: p.author,
    publisher: p.publisher,
    rights: p.rights,
    description: p.description,
    identifier: p.isbn,
    relation: p.series,
    source: p.edition,
  })
    .filter(([, value]) => value)
    .map(([key, value]) => `<dc:${key}>${escapeHtml(value)}</dc:${key}>`)
    .join('');
  const css = `body{font-family:"${p.font}",serif;line-height:${p.leading};text-align:${p.align}}p{text-indent:${p.indent}mm;margin:0 0 ${p.space}pt}h2{break-before:page;text-align:${p.style === 'left' ? 'left' : 'center'}}.divider{text-align:center}`;
  return { xml, nav, language: p.language, css };
}
export async function exportEdition(book, p, layout) {
  const error = layout.issues.find((i) => i.blocking);
  if (error) throw new Error(error.message);
  const name = sanitizeFilename(p.title || book.name);
  const html = editionHtml(layout.edition);
  switch (p.format) {
    case 'direct': {
      const { pdfBytes } = await import('./publication-pdf.js');
      const bytes = await pdfBytes(layout, p);
      return downloadBlob(name + '.pdf', new Blob([bytes], { type: 'application/pdf' }));
    }
    case 'pdf':
      return printPages(layout, p);
    case 'docx': {
      const { wordDocument } = await import('../narrative/publication-docx.js');
      return downloadBlob(name + '.docx', await wordDocument(layout.edition, p, layout.d));
    }
    case 'epub':
      return exportEpubFromHtml(html, p.title, book.id, name + '.epub', digital(p, layout.edition));
    case 'md':
      return downloadText(name + '.md', htmlToMarkdown(html), 'text/markdown;charset=utf-8');
    case 'txt':
      return downloadText(name + '.txt', htmlToPlainText(html), 'text/plain;charset=utf-8');
  }
}
