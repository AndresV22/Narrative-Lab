import * as word from 'docx';
import { inlineRunsFromElement } from './export.js';
const twips = (mm) => Math.round((mm * 1440) / 25.4);
const { TextRun, Paragraph, HeadingLevel, AlignmentType, PageNumber } = word;

function running(value, p, title, Container) {
  if (value === 'none') return undefined;
  const text = {
    title: p.title,
    author: p.author,
    chapter: title,
    both: p.title + ' · ',
    number: '',
  }[value];
  const children = [text];
  if (['number', 'both'].includes(value)) children.push(PageNumber.CURRENT);
  const run = new TextRun({ children, font: p.font, size: 18 });
  return {
    default: new Container({
      children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [run] })],
    }),
  };
}

async function paragraphs(section, p, d) {
  const doc = new DOMParser().parseFromString(section.html, 'text/html');
  const images = new Map();
  for (const img of doc.images) {
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    canvas.getContext('2d').drawImage(img, 0, 0);
    const scale = Math.min(
      1,
      ((d.width - d.inner - p.outer) * 96) / 25.4 / canvas.width,
      ((d.height - p.top - p.bottom) * 96) / 25.4 / canvas.height
    );
    images.set(
      img,
      new word.ImageRun({
        data: canvas.toDataURL(),
        transformation: { width: canvas.width * scale, height: canvas.height * scale },
      })
    );
  }
  const result = [];
  const font = { font: p.font, size: Math.round(p.points * 2) };
  const center = AlignmentType.CENTER;
  function block(el, quote = false) {
    const tag = el.localName;
    if (['blockquote', 'div', 'li'].includes(tag) && el.querySelector(':scope > p,:scope > div')) {
      for (const child of el.childNodes) {
        if (child.nodeType === 1) block(child, quote || tag === 'blockquote');
        else if (child.textContent.trim()) result.push(new Paragraph({ text: child.textContent }));
      }
      return;
    }
    if (tag === 'ol' || tag === 'ul') {
      for (const [i, item] of Array.from(el.children).entries()) {
        const runs = inlineRunsFromElement(item, word, font, images);
        const marker = tag === 'ol' ? String(i + 1) + '. ' : '• ';
        result.push(
          new Paragraph({
            indent: { left: 540, hanging: 300 },
            children: [new TextRun({ ...font, text: marker }), ...runs],
          })
        );
      }
      return;
    }
    if (/^h[1-6]$/.test(tag)) {
      const first = !result.length;
      const level = first
        ? HeadingLevel.HEADING_1
        : tag === 'h3'
          ? HeadingLevel.HEADING_2
          : HeadingLevel.HEADING_3;
      const title = tag === 'h1';
      const run = new TextRun({
        text: el.textContent,
        font: p.font,
        bold: true,
        size: Math.round(font.size * (title ? 2 : first ? 1.55 : 1.15)),
        allCaps: p.style === 'caps',
      });
      const heading = first
        ? new word.Bookmark({ id: section.id.replace('-', '_'), children: [run] })
        : run;
      result.push(
        new Paragraph({
          heading: level,
          alignment: p.style === 'left' && !title ? AlignmentType.LEFT : center,
          keepNext: true,
          spacing: { before: twips(p.gap), after: 240 },
          children: [heading],
        })
      );
      return;
    }
    const link = el.querySelector('a[href^="#"]');
    if (link) {
      result.push(
        new Paragraph({
          children: [
            new word.InternalHyperlink({
              anchor: link.hash.slice(1).replace('-', '_'),
              children: [new TextRun({ ...font, text: link.textContent })],
            }),
          ],
        })
      );
      return;
    }
    const divider = el.classList.contains('divider') || section.kind === 'title';
    const alignment = divider ? center : p.align === 'justify' ? AlignmentType.BOTH : p.align;
    const runs = inlineRunsFromElement(el, word, font, images);
    result.push(
      new Paragraph({
        alignment,
        style: quote || tag === 'blockquote' ? 'Cita' : 'Cuerpo',
        widowControl: true,
        indent: { firstLine: divider ? 0 : twips(p.indent) },
        children: runs,
      })
    );
  }
  for (const el of doc.body.children) block(el);
  return result;
}

export async function wordDocument(edition, p, d) {
  const { width, height, inner } = d;
  const paragraph = {
    spacing: { line: Math.round(p.leading * 240), after: Math.round(p.space * 20) },
    widowControl: true,
  };
  const sections = await Promise.all(
    edition.sections.map(async (section, i) => {
      const title = section.kind === 'title';
      const margins = {
        top: twips(p.top),
        bottom: twips(p.bottom),
        left: twips(inner),
        right: twips(p.outer),
        header: twips(Math.max(0, p.top - 5)),
        footer: twips(Math.max(0, p.bottom - 5)),
      };
      return {
        properties: {
          type:
            p.right && section.kind === 'chapter'
              ? word.SectionType.ODD_PAGE
              : word.SectionType.NEXT_PAGE,
          page: {
            size: { width: twips(width), height: twips(height) },
            margin: margins,
            pageNumbers: i ? undefined : { start: p.start },
          },
        },
        headers: title ? undefined : running(p.header, p, section.title, word.Header),
        footers: title ? undefined : running(p.footer, p, section.title, word.Footer),
        children: await paragraphs(section, p, d),
      };
    })
  );
  const doc = new word.Document({
    title: p.title,
    creator: p.author,
    description: p.description,
    subject: p.series,
    styles: {
      default: { document: { run: { font: p.font, size: Math.round(p.points * 2) } } },
      paragraphStyles: [
        { id: 'Cuerpo', name: 'Cuerpo del libro', basedOn: 'Normal', paragraph },
        {
          id: 'Cita',
          name: 'Cita del libro',
          basedOn: 'Cuerpo',
          paragraph: { indent: { left: 540, right: 360 } },
          run: { italics: true },
        },
      ],
    },
    sections,
  });
  doc.Settings.addChildElement(new word.XmlComponent('w:mirrorMargins'));
  return word.Packer.toBlob(doc);
}
