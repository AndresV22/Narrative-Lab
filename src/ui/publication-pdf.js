import { PDFDocument, PDFName, rgb } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import { running } from './publication-layout.js';

const files = import.meta.glob(
  '/node_modules/@fontsource/{crimson-pro,inter}/files/*-latin-{400,700}-{normal,italic}.woff',
  { query: '?url', import: 'default', eager: true }
);
const pt = 72 / 96;
const mm = 72 / 25.4;

async function embeddedFonts(pdf, p) {
  pdf.registerFontkit(fontkit);
  const family = ['Inter', 'Arial'].includes(p.font) ? 'inter' : 'crimson-pro';
  const result = {};
  await Promise.all(
    Object.entries(files)
      .filter(([name]) => name.includes('/' + family + '/'))
      .map(async ([name, url]) => {
        const response = await fetch(url);
        if (!response.ok) throw new Error('No se pudo cargar la fuente del PDF.');
        const font = await pdf.embedFont(await response.arrayBuffer(), {
          subset: true,
          features: { liga: false, clig: false },
        });
        result[
          (name.includes('700') ? 'bold' : 'normal') + (name.includes('italic') ? 'italic' : '')
        ] = { font, chars: new Set(font.getCharacterSet()) };
      })
  );
  if (!result.normal) throw new Error('Faltan fuentes locales para el PDF.');
  return result;
}

// Para símbolos ajenos a las fuentes latinas usamos el glifo que muestra el navegador.
async function glyph(pdf, text, style, size) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const font = `${style.fontStyle} ${style.fontWeight} ${size * 5}px ${style.fontFamily}`;
  ctx.font = font;
  canvas.width = Math.ceil(ctx.measureText(text).width) + 4;
  canvas.height = Math.ceil(size * 7);
  ctx.font = font;
  ctx.fillText(text, 2, size * 5);
  return pdf.embedPng(canvas.toDataURL());
}

export async function pdfBytes(layout, p) {
  const pdf = await PDFDocument.create();
  pdf.setTitle(p.title);
  pdf.setAuthor(p.author);
  pdf.setLanguage(p.language || 'es');
  pdf.setSubject(p.description);
  pdf.setCreator('Rinconcito narrativo');
  const fonts = await embeddedFonts(pdf, p);
  const { d, width, index } = layout;
  const w = d.width * mm,
    h = d.height * mm;
  const pages = layout.pages.map(() => pdf.addPage([w, h]));
  const symbols = new Map();
  const left = (i) => (i % 2 ? p.outer : d.inner) * mm;
  const ink = rgb(0.13, 0.11, 0.1);
  async function draw(page, text, x, y, style, span, align = 'left') {
    if (!text) return;
    const size = parseFloat(style.fontSize) * pt;
    const key =
      (+style.fontWeight >= 600 ? 'bold' : 'normal') +
      (style.fontStyle === 'italic' ? 'italic' : '');
    const { font, chars } = fonts[key] || fonts.normal;
    if (!Array.from(text).every((c) => chars.has(c.codePointAt(0)))) {
      const id = key + size + ':' + text;
      if (!symbols.has(id)) symbols.set(id, await glyph(pdf, text, style, size));
      const img = symbols.get(id);
      const length = Math.min(img.width / 5, span);
      page.drawImage(img, {
        x: x + (align === 'center' ? (span - length) / 2 : 0),
        y: y - size * 0.4,
        width: length,
        height: size * 1.4,
      });
      return;
    }
    const length = font.widthOfTextAtSize(text, size);
    if (!length) return;
    const actual = Math.min(size, (size * span) / length);
    if (align === 'center') x += Math.max(0, (span - length) / 2);
    if (align === 'right') x += Math.max(0, span - length);
    page.drawText(text, { x, y, size: actual, font, color: ink });
    if (style.textDecorationLine?.includes('underline'))
      page.drawLine({
        start: { x, y: y - 1 },
        end: { x: x + Math.min(length, span), y: y - 1 },
        thickness: 0.5,
      });
  }
  const probe = document.createElement('div');
  probe.style.cssText =
    'position:fixed;left:0;top:0;visibility:hidden;width:1px;height:1px;overflow:hidden';
  document.body.append(probe);
  try {
    for (const [i, row] of layout.pages.entries()) {
      if (row.blank) continue;
      if (row.section.kind !== 'title') {
        const style = {
          fontSize: '12px',
          fontWeight: '400',
          fontStyle: 'normal',
          fontFamily: p.font,
        };
        for (const side of ['top', 'bottom']) {
          const label = running(side === 'top' ? p.header : p.footer, p, row.section, i + p.start);
          const y =
            side === 'top'
              ? h - Math.max(0, p.top - 5) * mm - 8
              : Math.max(0, p.bottom - 5) * mm + 2;
          await draw(pages[i], label, left(i), y, style, width * pt, 'center');
        }
      }
      // Las columnas de una sección se miden una sola vez, incluso en capítulos largos.
      if (row.col) continue;
      const flow = row.flow;
      probe.replaceChildren(flow);
      await Promise.all([...flow.querySelectorAll('img')].map((img) => img.decode()));
      const origin = flow.getBoundingClientRect();
      function position(rect) {
        const col = Math.max(0, Math.floor((rect.left - origin.left + 0.1) / width));
        const n = i + col;
        return {
          page: pages[n],
          x: left(n) + (rect.left - origin.left - col * width) * pt,
          y: h - p.top * mm - (rect.top - origin.top) * pt,
        };
      }
      const walker = document.createTreeWalker(flow, NodeFilter.SHOW_TEXT);
      const range = document.createRange();
      let node;
      while ((node = walker.nextNode())) {
        const style = getComputedStyle(node.parentElement);
        for (const match of node.data.matchAll(/\S+/gu)) {
          const start = match.index;
          range.setStart(node, start);
          range.setEnd(node, start + match[0].length);
          const rects = [...range.getClientRects()].filter((r) => r.width);
          if (!rects.length) continue;
          const parts = [];
          if (rects.length === 1) parts.push([match[0], rects[0]]);
          else {
            // Conserva palabras largas partidas por el navegador entre líneas.
            let offset = start;
            for (const c of match[0]) {
              range.setStart(node, offset);
              offset += c.length;
              range.setEnd(node, offset);
              parts.push([c, range.getBoundingClientRect()]);
            }
          }
          for (const [word, rect] of parts) {
            const { page, x, y } = position(rect);
            const baseline = y - (rect.height / 2 + parseFloat(style.fontSize) * 0.34) * pt;
            await draw(
              page,
              style.textTransform === 'uppercase' ? word.toUpperCase() : word,
              x,
              baseline,
              style,
              rect.width * pt
            );
          }
        }
      }
      for (const link of flow.querySelectorAll('[data-folio]')) {
        const rect = link.getBoundingClientRect();
        const { page, x, y } = position(rect);
        const target = pages[index.get(link.hash.slice(1))];
        if (!target) continue;
        await draw(
          page,
          link.dataset.folio,
          x,
          y - parseFloat(getComputedStyle(link).fontSize) * pt,
          getComputedStyle(link),
          rect.width * pt,
          'right'
        );
        const annotation = pdf.context.obj({
          Type: 'Annot',
          Subtype: 'Link',
          Rect: [x, y - rect.height * pt, x + rect.width * pt, y],
          Border: [0, 0, 0],
          Dest: [target.ref, PDFName.of('Fit')],
        });
        page.node.addAnnot(pdf.context.register(annotation));
      }
      for (const item of flow.querySelectorAll('li')) {
        const { page, x, y } = position(item.getClientRects()[0]);
        const label =
          item.parentElement.tagName === 'OL'
            ? Array.from(item.parentElement.children).indexOf(item) + 1 + '.'
            : '•';
        await draw(page, label, x - 20, y - p.points, getComputedStyle(item), 16, 'right');
      }
      for (const quote of flow.querySelectorAll('blockquote,hr')) {
        for (const rect of quote.getClientRects()) {
          const { page, x, y } = position(rect);
          page.drawLine({
            start: { x, y },
            end:
              quote.tagName === 'HR'
                ? { x: x + rect.width * pt, y }
                : { x, y: y - rect.height * pt },
            color: rgb(0.65, 0.65, 0.65),
            thickness: 1,
          });
        }
      }
      for (const img of flow.querySelectorAll('img')) {
        const rect = img.getBoundingClientRect(),
          { page, x, y } = position(rect);
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        canvas.getContext('2d').drawImage(img, 0, 0);
        page.drawImage(await pdf.embedPng(canvas.toDataURL()), {
          x,
          y: y - rect.height * pt,
          width: rect.width * pt,
          height: rect.height * pt,
        });
      }
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
  } finally {
    probe.remove();
  }
  return pdf.save();
}
