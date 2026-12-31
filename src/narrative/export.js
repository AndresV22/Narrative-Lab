/**
 * Exportación de libro y formatos — Narrative Lab
 */

import { characterRoleLabel } from '../domain/character-roles.js';
import { formatCharacterDisplayName } from '../domain/character-display.js';
import {
  EDITOR_DEFAULT_FONT_SIZE_PX,
  EDITOR_DEFAULT_FONT_STACK,
} from '../editor/editor-font.js';
import { EDITOR_PAGE_SIZE_PRESETS } from '../editor/editor-page-sizes.js';
import {
  getEditorMarginHorizontalCm,
  getEditorMarginVerticalCm,
  getEditorPageSize,
} from '../infrastructure/prefs.js';
import { stripNlCommentMarks, stripNlHighlightMarks } from '../editor/editor-helpers.js';
import { sortByOrder, stripHtml, wordCountFromHtml } from '../core/utils.js';
import {
  cssFontStackForExport,
  cmToPageTwip,
  cssFontSizeToHalfPoints,
  editorPageSizeToDocxTwips,
  firstFontFromStack,
  parseColorForDocx,
} from './export-helpers.js';

/** @returns {string} */
function buildExportPrintStylesheet() {
  const pageId = getEditorPageSize();
  const preset = EDITOR_PAGE_SIZE_PRESETS.find((p) => p.id === pageId) || EDITOR_PAGE_SIZE_PRESETS[0];
  const mx = getEditorMarginHorizontalCm();
  const my = getEditorMarginVerticalCm();
  const pageSize = `${preset.width} ${preset.minHeight}`;
  const baseFont = cssFontStackForExport(EDITOR_DEFAULT_FONT_STACK);
  const baseSizePt = (EDITOR_DEFAULT_FONT_SIZE_PX * 72) / 96;

  return `
@page {
  size: ${pageSize};
  margin: ${my}cm ${mx}cm;
}
.nl-print-export {
  box-sizing: border-box;
  background: #fff;
  color: #000;
  font-family: ${baseFont};
  font-size: ${baseSizePt}pt;
  line-height: 1.65;
  max-width: none !important;
  margin: 0;
  padding: 0;
}
.nl-print-export .nl-book-export h1 {
  font-size: 1.75rem;
  font-weight: 700;
  margin: 0 0 0.5em;
}
.nl-print-export .nl-book-export h2 {
  font-size: 1.35rem;
  font-weight: 600;
  margin: 1.1em 0 0.4em;
}
.nl-print-export .nl-book-export h3 {
  font-size: 1.15rem;
  font-weight: 600;
  margin: 0.9em 0 0.35em;
}
.nl-print-export .nl-book-export h4 {
  font-size: 1.05rem;
  font-weight: 600;
  margin: 0.75em 0 0.3em;
}
.nl-print-export .nl-book-export p {
  margin: 0 0 0.65em;
}
.nl-print-export .nl-book-export .meta {
  opacity: 0.85;
  font-size: 0.95em;
}
.nl-print-export .nl-book-export blockquote {
  margin: 0.75em 0;
  padding: 0.65em 0.85em 0.65em 1rem;
  border-left: 4px solid rgb(99 102 241 / 0.55);
  background: rgb(241 245 249 / 0.35);
  font-style: italic;
}
.nl-print-export .nl-book-export ul,
.nl-print-export .nl-book-export ol {
  margin: 0.5em 0;
  padding-left: 1.35rem;
}
@media print {
  .nl-print-export {
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
}
.nl-print-export .nl-lh-compact { line-height: 1.35; }
.nl-print-export .nl-lh-comfort { line-height: 1.75; }
.nl-print-export .nl-lh-relaxed { line-height: 2.15; }
  `.trim();
}

/**
 * @returns {Record<string, unknown>}
 */
function docxDefaultRunStyleProps() {
  return {
    font: firstFontFromStack(EDITOR_DEFAULT_FONT_STACK),
    size: Math.round(((EDITOR_DEFAULT_FONT_SIZE_PX * 72) / 96) * 2),
  };
}

/**
 * @param {HTMLElement} el
 * @param {{ AlignmentType?: Record<string, string> }} docxMod
 * @returns {string|undefined}
 */
function alignmentFromElement(el, docxMod) {
  const AlignmentType = docxMod.AlignmentType;
  if (!AlignmentType) return undefined;
  const a = el.style.textAlign;
  if (a === 'center') return AlignmentType.CENTER;
  if (a === 'right' || a === 'end') return AlignmentType.END;
  if (a === 'justify') return AlignmentType.BOTH;
  return undefined;
}

/**
 * @param {HTMLElement} el
 * @param {Record<string, unknown>} styles
 * @returns {Record<string, unknown>}
 */
function mergeInlineStylesFromElement(el, styles) {
  const next = { ...styles };
  const st = el.style;
  if (st.color) {
    const c = parseColorForDocx(st.color);
    if (c) next.color = c;
  }
  const sz = cssFontSizeToHalfPoints(st.fontSize);
  if (sz != null) next.size = sz;
  if (st.fontFamily) {
    const f = firstFontFromStack(st.fontFamily);
    if (f) next.font = f;
  }
  return next;
}

/**
 * HTML de fragmento listo para export (sin marcas de comentario del editor).
 * @param {string} [html]
 */
export function cleanExportHtml(html) {
  const root = document.createElement('div');
  root.innerHTML = stripNlHighlightMarks(stripNlCommentMarks(html || '')).replace(/\u200b/g, '');
  // El editor antiguo podía dejar texto directo antes del primer párrafo.
  let paragraph;
  for (const child of [...root.childNodes]) {
    if (child.nodeType === Node.ELEMENT_NODE && child.matches('p,div,h1,h2,h3,h4,h5,h6,ul,ol,blockquote,pre')) {
      paragraph = null;
      continue;
    }
    if (!paragraph && !child.textContent.trim() && child.nodeType === Node.TEXT_NODE) continue;
    if (!paragraph) {
      paragraph = document.createElement('p');
      child.before(paragraph);
    }
    paragraph.append(child);
  }
  return root.innerHTML;
}

/**
 * @typedef {Object} ManuscriptOptions
 * @property {string} [chapterId]
 * @property {boolean} [showSceneTitles]
 * @property {boolean} [showChapterGoals]
 * @property {boolean} [readingIndex] Identifica los títulos del índice de lectura.
 */

/**
 * Ensambla HTML del libro para «Exportar libro»: solo obra narrativa
 * (prólogo, capítulos y escenas, epílogo). Sin sinopsis, extras, notas ni frases destacadas.
 * @param {import('../core/types.js').Book} book
 * @param {ManuscriptOptions} [options]
 * @returns {string}
 */
export function assembleBookHtml(book, options = {}) {
  const { chapterId, showSceneTitles = false, showChapterGoals = false } = options;
  const parts = [];
  const section = options.readingIndex ? ' data-reading-section' : '';
  if (!chapterId) parts.push(`<h1>${escape(book.name)}</h1>`);
  if (!chapterId && book.author) parts.push(`<p class="meta"><em>${escape(book.author)}</em></p>`);

  if (!chapterId && book.prologue && stripHtml(book.prologue)) {
    parts.push(`<h2${section}>Prólogo</h2>`, cleanExportHtml(book.prologue));
  }

  const chapters = sortByOrder(book.chapters || [], 'order');
  for (const ch of chapters) {
    if (chapterId ? chapterId !== ch.id : ch.excluded) continue;
    const heading = chapterId ? 'h1' : 'h2';
    parts.push(`<${heading}${section}>${escape(ch.title)}</${heading}>`);
    if (showChapterGoals && ch.chapterGoal) {
      parts.push(`<p><strong>Objetivo del capítulo:</strong> ${escape(ch.chapterGoal)}</p>`);
    }
    if (ch.content && stripHtml(ch.content)) {
      parts.push(cleanExportHtml(ch.content));
    }
    const scenes = sortByOrder(ch.scenes || [], 'order');
    for (const sc of scenes) {
      if (sc.excluded) continue;
      if (showSceneTitles) parts.push(`<h3${section}>${escape(sc.title)}</h3>`);
      if (sc.content) parts.push(cleanExportHtml(sc.content));
    }
  }

  if (!chapterId && book.epilogue && stripHtml(book.epilogue)) {
    parts.push(`<h2${section}>Epílogo</h2>`, cleanExportHtml(book.epilogue));
  }

  return `<article class="nl-book-export">${parts.join('')}</article>`;
}

/**
 * @param {string} s
 */
function escape(s) {
  const d = document.createElement('div');
  d.textContent = s;
  return d.innerHTML;
}

/**
 * Sinopsis, contexto, reglas, personajes, extras y notas en un solo HTML.
 * @param {import('../core/types.js').Book} book
 * @returns {string}
 */
export function assembleReferenceBundleHtml(book) {
  const parts = [];
  parts.push(`<h1>${escape(book.name)} — Material de planificación</h1>`);
  if (book.author) parts.push(`<p class="meta"><em>${escape(book.author)}</em></p>`);

  if (book.synopsis && stripHtml(book.synopsis)) {
    parts.push('<h2>Sinopsis</h2>', cleanExportHtml(book.synopsis));
  }

  if (book.historicalContext && stripHtml(book.historicalContext)) {
    parts.push('<h2>Contexto</h2>', cleanExportHtml(book.historicalContext));
  }

  const rules = sortByOrder(book.rules || [], 'order');
  if (rules.length) {
    parts.push('<h2>Reglas del mundo</h2>');
    for (const r of rules) {
      parts.push(`<h3>${escape(r.title || 'Regla')}</h3>`, cleanExportHtml(r.content || ''));
    }
  }
  if (stripHtml(book.worldRules || '')) {
    parts.push('<h2>Reglas (texto heredado)</h2>', cleanExportHtml(book.worldRules || ''));
  }

  const chars = book.characters || [];
  if (chars.length) {
    parts.push('<h2>Personajes</h2>');
    for (const c of chars) {
      parts.push(
        `<h3>${escape(formatCharacterDisplayName(c))}</h3>`,
        characterPlanningFieldsHtml(c)
      );
    }
  }

  const blocks = book.extraBlocks || [];
  if (blocks.length) {
    parts.push('<h2>Extras</h2>');
    for (const eb of blocks) {
      parts.push(`<h3>${escape(eb.title)}</h3>`, cleanExportHtml(eb.content || ''));
    }
  } else if (book.extras && stripHtml(book.extras)) {
    parts.push('<h2>Extras</h2>', cleanExportHtml(book.extras));
  }

  if (book.notes && book.notes.length) {
    parts.push('<h2>Notas</h2>');
    for (const n of book.notes) {
      parts.push(`<h3>${escape(n.title)}</h3>`, cleanExportHtml(n.content || ''));
    }
  }

  return `<article class="nl-book-export nl-reference-bundle">${parts.join('\n')}</article>`;
}

/**
 * @param {import('../core/types.js').Character} ch
 */
function characterPlanningFieldsHtml(ch) {
  let html = `<p><strong>Papel:</strong> ${escape(characterRoleLabel(ch.role))}</p>`;
  if (ch.nicknames && String(ch.nicknames).trim()) {
    html += `<p><strong>Apodos:</strong> ${escape(String(ch.nicknames))}</p>`;
  }
  if (ch.age) html += `<p><strong>Edad:</strong> ${escape(ch.age)}</p>`;
  if (ch.birthPlace && stripHtml(ch.birthPlace)) {
    html += `<p><strong>Lugar de nacimiento:</strong> ${escape(ch.birthPlace)}</p>`;
  }
  if (ch.birthDate && stripHtml(ch.birthDate)) {
    html += `<p><strong>Fecha de nacimiento:</strong> ${escape(ch.birthDate)}</p>`;
  }
  if (ch.deathDate && stripHtml(ch.deathDate)) {
    html += `<p><strong>Fecha de defunción:</strong> ${escape(ch.deathDate)}</p>`;
  }
  if (ch.imageDataUrl) {
    html += `<p><img src="${ch.imageDataUrl}" alt="" style="max-width:12rem;height:auto;"/></p>`;
  }
  const blocks = [
    ['Cosas que le gustan', ch.likes],
    ['Cosas que no le gustan', ch.dislikes],
    ['Descripción', ch.description],
    ['Personalidad', ch.personality],
    ['Objetivos', ch.goals],
    ['Conflictos', ch.conflicts],
    ['Arco narrativo', ch.narrativeArc],
  ];
  for (const [label, val] of blocks) {
    if (val && stripHtml(val)) {
      html += `<h4>${escape(label)}</h4>${cleanExportHtml(val)}`;
    }
  }
  return html;
}

/**
 * @param {import('../core/types.js').Character} ch
 */
function characterPrintFieldsHtml(ch) {
  return characterPlanningFieldsHtml(ch);
}

/**
 * HTML imprimible: una ficha de personaje (título + libro).
 * @param {import('../core/types.js').Book} book
 * @param {import('../core/types.js').Character} ch
 */
export function characterToPrintableHtml(book, ch) {
  return `<article class="nl-book-export nl-char-print"><h1>${escape(formatCharacterDisplayName(ch))}</h1><p class="meta"><em>${escape(
    book.name
  )}</em></p>${characterPrintFieldsHtml(ch)}</article>`;
}

/**
 * HTML imprimible: todas las fichas.
 * @param {import('../core/types.js').Book} book
 */
export function allCharactersPrintableHtml(book) {
  const parts = [`<h1>${escape(book.name)}</h1><h2>Personajes</h2>`];
  for (const ch of book.characters || []) {
    parts.push(`<h2>${escape(formatCharacterDisplayName(ch))}</h2>`, characterPrintFieldsHtml(ch));
  }
  return `<article class="nl-book-export nl-char-print-all">${parts.join('\n')}</article>`;
}

export function injectPrintRoot(innerArticleHtml) {
  let root = document.getElementById('nl-print-root');
  if (!root) {
    root = document.createElement('div');
    root.id = 'nl-print-root';
    document.body.appendChild(root);
  }
  const css = buildExportPrintStylesheet();
  root.innerHTML = `<style>${css}</style><div class="nl-print-export">${innerArticleHtml}</div>`;
  window.print();
  setTimeout(() => {
    root.innerHTML = '';
  }, 500);
}

/**
 * PDF vía impresión: material de planificación.
 * @param {import('../core/types.js').Book} book
 */
export function exportReferenceBundlePdf(book) {
  injectPrintRoot(assembleReferenceBundleHtml(book));
}

/**
 * @param {import('../core/types.js').Book} book
 */
export function exportReferenceBundleTxt(book) {
  const html = assembleReferenceBundleHtml(book);
  const text = htmlToPlainText(html);
  downloadText(`${sanitizeFilename(book.name)}-planificacion.txt`, text, 'text/plain;charset=utf-8');
}

/**
 * @param {import('../core/types.js').Book} book
 */
export function exportCharacterPdfPrint(book, characterId) {
  const ch = book.characters?.find((c) => c.id === characterId);
  if (!ch) return;
  injectPrintRoot(characterToPrintableHtml(book, ch));
}

/**
 * PDF vía impresión: solo el contenido del editor actual (sinopsis, capítulo, nota, etc.).
 * @param {import('../core/types.js').Book} book
 * @param {string} fragmentTitle
 * @param {string} html
 */
export function exportEditorFragmentPdfPrint(book, fragmentTitle, html) {
  const article = `<article class="nl-book-export nl-editor-fragment"><h1>${escape(
    fragmentTitle
  )}</h1><p class="meta"><em>${escape(book.name)}</em></p>${cleanExportHtml(html)}</article>`;
  injectPrintRoot(article);
}

/**
 * @param {import('../core/types.js').Book} book
 */
export function exportAllCharactersPdfPrint(book) {
  injectPrintRoot(allCharactersPrintableHtml(book));
}

/**
 * HTML muy simple a Markdown (énfasis básico).
 * @param {string} html
 * @returns {string}
 */
export function htmlToMarkdown(html) {
  const d = document.createElement('div');
  d.innerHTML = html;
  function walk(node) {
    if (node.nodeType === Node.TEXT_NODE) return node.textContent || '';
    if (node.nodeType !== Node.ELEMENT_NODE) return '';
    const el = /** @type {Element} */ (node);
    const tag = el.tagName.toLowerCase();
    const inner = Array.from(el.childNodes).map(walk).join('');
    if (tag === 'strong' || tag === 'b') return `**${inner}**`;
    if (tag === 'em' || tag === 'i') return `*${inner}*`;
    if (tag === 'u') return inner;
    if (tag === 'br') return '\n';
    if (tag === 'p' || tag === 'div') return inner + '\n\n';
    if (tag === 'h1') return `# ${inner}\n\n`;
    if (tag === 'h2') return `## ${inner}\n\n`;
    if (tag === 'h3') return `### ${inner}\n\n`;
    if (tag === 'blockquote') return `> ${inner.trimEnd().replace(/\n/g, '\n> ')}\n\n`;
    if (tag === 'li') return `- ${inner}\n`;
    if (tag === 'ul' || tag === 'ol') return inner + '\n';
    return inner;
  }
  return walk(d).replace(/\n{3,}/g, '\n\n').trim();
}

function manuscriptTitle(book, options) {
  if (!options?.chapterId) return book.name;
  return book.chapters.find((chapter) => chapter.id === options.chapterId)?.title || book.name;
}

export function htmlToPlainText(html) {
  const root = document.createElement('div');
  root.innerHTML = html;
  for (const br of root.querySelectorAll('br')) br.replaceWith('\n');
  for (const block of root.querySelectorAll('p, div, h1, h2, h3, h4, h5, h6, li, blockquote, pre')) {
    block.after('\n');
  }
  return root.textContent.replace(/\u00a0/g, ' ').replace(/[ \t]*\n[ \t]*/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}

/**
 * @param {import('../core/types.js').Book} book
 * @param {ManuscriptOptions} [options]
 */
export function exportMarkdown(book, options) {
  const html = assembleBookHtml(book, options);
  const md = htmlToMarkdown(html);
  downloadText(`${sanitizeFilename(manuscriptTitle(book, options))}.md`, md, 'text/markdown;charset=utf-8');
}

/**
 * @param {import('../core/types.js').Book} book
 * @param {ManuscriptOptions} [options]
 */
export function exportTxt(book, options) {
  const html = assembleBookHtml(book, options);
  const text = htmlToPlainText(html);
  downloadText(`${sanitizeFilename(manuscriptTitle(book, options))}.txt`, text, 'text/plain;charset=utf-8');
}

/**
 * Abre diálogo de impresión (PDF vía “Guardar como PDF”).
 * @param {import('../core/types.js').Book} book
 * @param {ManuscriptOptions} [options]
 */
export function exportPdfPrint(book, options) {
  injectPrintRoot(assembleBookHtml(book, options));
}

/**
 * Convierte runs inline (negrita, cursiva, color, tamaño, fuente) para docx.
 * @param {HTMLElement} el
 * @param {any} docx — módulo docx (TextRun, UnderlineType)
 * @param {Record<string, unknown>} [baseStyles]
 */
export function inlineRunsFromElement(el, docx, baseStyles = {}, images) {
  const { TextRun, UnderlineType } = docx;
  const base = { ...docxDefaultRunStyleProps(), ...baseStyles };
  const runs = [];
  /** @param {Record<string, unknown>} s */
  function textRunOpts(s) {
    /** @type {Record<string, unknown>} */
    const o = {};
    if (s.text != null) o.text = s.text;
    if (s.bold) o.bold = true;
    if (s.italics) o.italics = true;
    if (s.underline) o.underline = s.underline;
    if (s.break) o.break = s.break;
    if (s.color) o.color = s.color;
    if (s.size != null) o.size = s.size;
    if (s.font) o.font = s.font;
    return o;
  }
  function walk(n, styles) {
    if (n.nodeType === Node.TEXT_NODE) {
      const t = n.textContent || '';
      if (t) runs.push(new TextRun(textRunOpts({ ...styles, text: t })));
    } else if (n.nodeType === Node.ELEMENT_NODE) {
      const el2 = /** @type {HTMLElement} */ (n);
      if (images?.has(el2)) return runs.push(images.get(el2));
      const tag = el2.tagName.toLowerCase();
      if (tag === 'br') {
        runs.push(new TextRun({ break: 1 }));
        return;
      }
      let next = { ...styles };
      if (tag === 'strong' || tag === 'b' || el2.style.fontWeight === 'bold') next = { ...next, bold: true };
      if (tag === 'em' || tag === 'i' || el2.style.fontStyle === 'italic') next = { ...next, italics: true };
      if ((tag === 'u' || el2.style.textDecoration.includes('underline')) && UnderlineType) next = { ...next, underline: { type: UnderlineType.SINGLE } };
      next = mergeInlineStylesFromElement(el2, next);
      el2.childNodes.forEach((c) => walk(c, next));
    }
  }
  el.childNodes.forEach((c) => walk(c, base));
  return runs.length ? runs : [new TextRun(textRunOpts({ ...base, text: '' }))];
}

/**
 * @param {ChildNode} node
 * @param {unknown[]} out
 * @param {any} docx
 */
function processBlockForDocx(node, out, docx) {
  const { Paragraph, TextRun, HeadingLevel } = docx;
  const runsFor = (/** @type {HTMLElement} */ elem) => inlineRunsFromElement(elem, docx);
  const def = docxDefaultRunStyleProps();
  if (node.nodeType === Node.TEXT_NODE) {
    const t = (node.textContent || '').replace(/\s+/g, ' ').trim();
    if (t) out.push(new Paragraph({ children: [new TextRun({ text: t, ...def })] }));
    return;
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return;
  const el = /** @type {HTMLElement} */ (node);
  const tag = el.tagName.toLowerCase();
  if (tag === 'h1') {
    const t = el.textContent.trim();
    if (!t) return;
    out.push(new Paragraph({ heading: HeadingLevel.HEADING_1, children: runsFor(el) }));
    return;
  }
  if (tag === 'h2') {
    const t = el.textContent.trim();
    if (!t) return;
    out.push(new Paragraph({ heading: HeadingLevel.HEADING_2, children: runsFor(el) }));
    return;
  }
  if (tag === 'h3') {
    const t = el.textContent.trim();
    if (!t) return;
    out.push(new Paragraph({ heading: HeadingLevel.HEADING_3, children: runsFor(el) }));
    return;
  }
  if (tag === 'h4' || tag === 'h5' || tag === 'h6') {
    const t = el.textContent.trim();
    if (!t) return;
    out.push(new Paragraph({ heading: HeadingLevel.HEADING_3, children: runsFor(el) }));
    return;
  }
  if (tag === 'p') {
    const plain = el.textContent?.trim();
    if (!plain) return;
    /** @type {Record<string, unknown>} */
    const paraOpts = { children: runsFor(el) };
    const al = alignmentFromElement(el, docx);
    if (al) paraOpts.alignment = al;
    out.push(new Paragraph(paraOpts));
    return;
  }
  if (tag === 'blockquote') {
    const plain = el.textContent?.trim();
    if (!plain) return;
    /** @type {Record<string, unknown>} */
    const bqOpts = {
      children: runsFor(el),
      indent: { left: 720 },
    };
    const al = alignmentFromElement(el, docx);
    if (al) bqOpts.alignment = al;
    out.push(new Paragraph(bqOpts));
    return;
  }
  if (tag === 'ul') {
    el.querySelectorAll(':scope > li').forEach((li) => {
      const h = /** @type {HTMLElement} */ (li);
      if (!h.textContent?.trim()) return;
      out.push(
        new Paragraph({
          children: [new TextRun({ text: '• ', ...def }), ...runsFor(h)],
        })
      );
    });
    return;
  }
  if (tag === 'ol') {
    let i = 1;
    el.querySelectorAll(':scope > li').forEach((li) => {
      const h = /** @type {HTMLElement} */ (li);
      if (!h.textContent?.trim()) return;
      out.push(
        new Paragraph({
          children: [new TextRun({ text: `${i}. `, ...def }), ...runsFor(h)],
        })
      );
      i += 1;
    });
    return;
  }
  if (tag === 'article' || tag === 'div') {
    el.childNodes.forEach((c) => processBlockForDocx(c, out, docx));
    return;
  }
  if (tag === 'li') return;
  const plain = el.textContent?.trim();
  if (!plain) return;
  out.push(new Paragraph({ children: [new TextRun({ text: plain, ...def })] }));
}

/**
 * @param {string} html
 * @param {string} filenameStem
 */
export async function exportDocxFromHtml(html, filenameStem, page) {
  let docx;
  try {
    docx = await import('docx');
  } catch {
    throw new Error('No se pudo cargar el generador DOCX. Comprueba la conexión e inténtalo de nuevo.');
  }
  const { Document, Packer, Paragraph, TextRun, PageOrientation } = docx;
  if (!Document || !Packer || !Paragraph || !TextRun || !PageOrientation) {
    throw new Error('La librería DOCX no expone la API esperada.');
  }
  const parser = new DOMParser();
  const docHtml = parser.parseFromString(`<div class="nl-docx-wrap">${html}</div>`, 'text/html');
  const wrap = docHtml.querySelector('.nl-docx-wrap');
  const article = docHtml.querySelector('article.nl-book-export');
  const root = article || wrap;
  if (!root) {
    throw new Error('No se pudo interpretar el contenido del libro.');
  }
  /** @type {unknown[]} */
  const children = [];
  root.childNodes.forEach((c) => processBlockForDocx(c, children, docx));
  if (children.length === 0) {
    children.push(new Paragraph({ children: [new TextRun({ text: '', ...docxDefaultRunStyleProps() })] }));
  }
  const pageId = getEditorPageSize();
  const dims = page ? {width:cmToPageTwip(page.width/10),height:cmToPageTwip(page.height/10)} : editorPageSizeToDocxTwips(pageId);
  const mt = cmToPageTwip(getEditorMarginVerticalCm());
  const ms = cmToPageTwip(getEditorMarginHorizontalCm());
  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: {
              width: dims.width,
              height: dims.height,
              orientation: PageOrientation.PORTRAIT,
            },
            margin: page ? {
              top:cmToPageTwip(page.top/10),bottom:cmToPageTwip(page.bottom/10),
              left:cmToPageTwip(page.inner/10),right:cmToPageTwip(page.outer/10)
            } : {
              top: mt,
              right: ms,
              bottom: mt,
              left: ms,
            },
          },
        },
        children: /** @type {any} */ (children),
      },
    ],
  });
  const blob = await Packer.toBlob(doc);
  downloadBlob(`${sanitizeFilename(filenameStem)}.docx`, blob, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
}

/**
 * Exporta DOCX con OOXML real (docx vía esm.sh). Evita html-docx-js (altChunk), que Word suele abrir vacío.
 * @param {import('../core/types.js').Book} book
 * @param {ManuscriptOptions} [options]
 */
export async function exportDocx(book, options) {
  await exportDocxFromHtml(assembleBookHtml(book, options), manuscriptTitle(book, options));
}

/**
 * @param {import('../core/types.js').Book} book
 */
export async function exportReferenceBundleDocx(book) {
  await exportDocxFromHtml(assembleReferenceBundleHtml(book), `${book.name} - planificacion`);
}

/**
 * @param {string} htmlContent
 * @param {string} title
 * @param {string} bookId
 * @param {string} downloadFilename
 */
export async function exportEpubFromHtml(htmlContent, title, bookId, downloadFilename, publication) {
  const { default: JSZip } = await import('jszip');
  const zip = new JSZip();
  const mimetype = 'application/epub+zip';
  zip.file('mimetype', mimetype, { compression: 'STORE' });

  const container = `<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
  </rootfiles>
</container>`;
  zip.folder('META-INF')?.file('container.xml', container);

  const escapedTitle = title.replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' }[c] || c));
  const opf = `<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" unique-identifier="bookid" version="3.0">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:title>${escapedTitle}</dc:title>
    <dc:language>${escape(publication?.language || "es")}</dc:language>
    ${publication?.xml || ""}
    <dc:identifier id="bookid">urn:uuid:${escape(bookId)}</dc:identifier>
  </metadata>
  <manifest>
    <item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>
    <item id="c1" href="chapter.xhtml" media-type="application/xhtml+xml"/>
  </manifest>
  <spine>
    <itemref idref="c1"/>
  </spine>
</package>`;

  const mx = getEditorMarginHorizontalCm();
  const my = getEditorMarginVerticalCm();
  const baseSizePt = (EDITOR_DEFAULT_FONT_SIZE_PX * 72) / 96;
  const epubCss = `body{font-family:${cssFontStackForExport(
    EDITOR_DEFAULT_FONT_STACK
  )};font-size:${baseSizePt}pt;line-height:1.65;margin:${my}cm ${mx}cm;}`;
  const xhtml = new DOMParser().parseFromString(htmlContent, 'text/html');
  const articleXml = new XMLSerializer().serializeToString(xhtml.body.firstElementChild);
  const chapterXhtml = `<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops">
<head><title>${escapedTitle}</title><style type="text/css">${publication?.css || epubCss}</style></head>
<body>${articleXml}</body>
</html>`;

  const navXhtml = `<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops">
<head><title>Nav</title></head>
<body>
  <nav epub:type="toc"><ol>${publication?.nav || `<li><a href="chapter.xhtml">${escapedTitle}</a></li>`}</ol></nav>
</body>
</html>`;

  const oebps = zip.folder('OEBPS');
  oebps?.file('content.opf', opf);
  oebps?.file('chapter.xhtml', chapterXhtml);
  oebps?.file('nav.xhtml', navXhtml);

  const blob = await zip.generateAsync({ type: 'blob', mimeType: mimetype });
  downloadBlob(downloadFilename, blob, mimetype);
}

/**
 * EPUB mínimo con JSZip.
 * @param {import('../core/types.js').Book} book
 * @param {ManuscriptOptions} [options]
 */
export async function exportEpub(book, options) {
  const title = manuscriptTitle(book, options) || 'Libro';
  const htmlContent = assembleBookHtml(book, options);
  await exportEpubFromHtml(htmlContent, title, book.id, `${sanitizeFilename(book.name)}.epub`);
}

/**
 * @param {import('../core/types.js').Book} book
 */
export async function exportReferenceBundleEpub(book) {
  const title = `${book.name || 'Libro'} — Planificación`;
  const htmlContent = assembleReferenceBundleHtml(book);
  await exportEpubFromHtml(htmlContent, title, book.id, `${sanitizeFilename(book.name)}-planificacion.epub`);
}

/**
 * @param {string} name
 * @param {string} text
 * @param {string} mime
 */
export function downloadText(name, text, mime) {
  const blob = new Blob([text], { type: mime });
  downloadBlob(name, blob, mime);
}

/**
 * @param {string} filename
 * @param {Blob} blob
 * @param {string} [mime]
 */
export function downloadBlob(filename, blob, _mime) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/**
 * @param {string} name
 */
export function sanitizeFilename(name) {
  return String(name || 'libro').replace(/[/\\?%*:|"<>]/g, '-').slice(0, 80);
}

/**
 * Estadísticas de palabras del libro completo (incluye planificación, notas, etc.).
 * @param {import('../core/types.js').Book} book
 */
export function computeWordStats(book) {
  let total = 0;
  total += wordCountFromHtml(book.synopsis || '');
  total += wordCountFromHtml(book.prologue || '');
  total += wordCountFromHtml(book.epilogue || '');
  for (const rule of book.rules || []) {
    total += wordCountFromHtml(rule.content || '');
  }
  if (!(book.rules || []).length) {
    total += wordCountFromHtml(book.worldRules || '');
  }
  for (const eb of book.extraBlocks || []) {
    total += wordCountFromHtml(eb.content || '');
  }
  if (!(book.extraBlocks || []).length) {
    total += wordCountFromHtml(book.extras || '');
  }
  for (const ev of book.events || []) {
    total += wordCountFromHtml(ev.content || '');
  }
  for (const n of book.notes || []) {
    total += wordCountFromHtml(n.content || '');
  }
  /** @type {{ id: string, title: string, words: number }[]} */
  const chapters = [];
  for (const ch of sortByOrder(book.chapters || [], 'order')) {
    let w = wordCountFromHtml(ch.content || '');
    for (const sc of sortByOrder(ch.scenes || [], 'order')) {
      w += wordCountFromHtml(sc.content || '');
    }
    chapters.push({ id: ch.id, title: ch.title, words: w });
    total += w;
  }
  return { total, chapters, goal: book.wordGoal || 0 };
}

/**
 * Palabras para el panel de progreso y la meta: solo manuscrito (prólogo, capítulos, escenas, epílogo).
 * No incluye sinopsis, contexto, reglas del mundo, extras, notas, eventos de línea temporal ni fichas de personajes.
 * @param {import('../core/types.js').Book} book
 */
export function computeProgressWordStats(book) {
  let total = 0;
  total += wordCountFromHtml(book.prologue || '');
  total += wordCountFromHtml(book.epilogue || '');
  /** @type {{ id: string, title: string, words: number }[]} */
  const chapters = [];
  for (const ch of sortByOrder(book.chapters || [], 'order')) {
    let w = wordCountFromHtml(ch.content || '');
    for (const sc of sortByOrder(ch.scenes || [], 'order')) {
      w += wordCountFromHtml(sc.content || '');
    }
    chapters.push({ id: ch.id, title: ch.title, words: w });
    total += w;
  }
  return { total, chapters, goal: book.wordGoal || 0 };
}
