import { yieldToBrowser } from '../core/utils.js';
import { dimensions, paperErrors } from '../domain/kdp.js';
import paper from '../styles/publication-paper.css?inline';
import '../styles/publication-paper.css';

function face(p) {
  return `font-family:"${p.font}",serif;font-size:${p.points}pt;line-height:${p.leading};text-align:${p.align};--head-align:${p.style === 'left' ? 'left' : 'center'};--caps:${p.style === 'caps' ? 'uppercase' : 'none'};--indent:${p.indent}mm;--space:${p.space}pt;--gap:${p.gap}mm;`;
}
function box(d, p) {
  const width = Math.floor(((d.width - d.inner - p.outer) * 96) / 25.4);
  const height = Math.floor(((d.height - p.top - p.bottom) * 96) / 25.4);
  return { width, height };
}
export function running(key, p, section, n) {
  return {
    none: '',
    title: p.title,
    author: p.author,
    chapter: section.title,
    number: String(n),
    both: p.title + ' · ' + n,
  }[key];
}
async function measure(probe, sections, p, d, check, reuse = false) {
  const { width, height } = box(d, p);
  // Si solo se actualizaron los folios o las imágenes, los flujos siguen medidos.
  const flows = reuse ? [...probe.children] : sections.map((section) => {
    const flow = document.createElement('div');
    flow.className = 'pub-flow';
    flow.dataset.kind = section.kind;
    flow.style.cssText = face(p) + `width:${width}px;height:${height}px;--height:${height}px;`;
    flow.innerHTML = section.html;
    return flow;
  });
  if (!reuse) probe.replaceChildren();
  // Medir por lotes acotados para dejar que Chrome procese navegación y cambios de perfil.
  let end = 0;
  const pages = [],
    index = new Map();
  for (const [i, section] of sections.entries()) {
    if (!reuse && i === end) {
      if (i) await yieldToBrowser();
      check();
      let size = 0;
      while (end < sections.length && size < 65000) size += sections[end++].html.length;
      probe.append(...flows.slice(i, end));
    }
    if (p.right && section.kind === 'chapter' && pages.length % 2) pages.push({ blank: true });
    const flow = flows[i];
    const count = Math.max(1, Math.round(flow.scrollWidth / width));
    index.set(section.id, pages.length);
    for (let col = 0; col < count; col++) pages.push({ section, flow, col });
  }
  for (const a of probe.querySelectorAll('.toc-row a')) {
    const page = index.get(a.hash.slice(1));
    if (page != null) a.dataset.folio = page + p.start;
  }
  return { pages, index, width, height };
}

export async function paginate(edition, p, check = () => {}) {
  const issues = [...edition.issues];
  const probe = document.createElement('div');
  probe.style.cssText =
    'position:fixed;top:0;left:0;width:1px;height:1px;overflow:hidden;visibility:hidden;pointer-events:none';
  document.body.append(probe);
  try {
    let d = dimensions(p),
      result;
    const errors = () =>
      paperErrors(p, d).map((message) => ({ message, target: 'paper', blocking: true }));
    if (errors().length) return { issues: issues.concat(errors()), pages: [], d };
    probe.style.cssText += ';' + face(p);
    await document.fonts.load('12pt "' + p.font + '"');
    await yieldToBrowser();
    check();
    result = await measure(probe, edition.sections, p, d, check);
    const images = [...probe.querySelectorAll('img')];
    if (images.length) {
      await Promise.all(
        images.map((img) =>
          img.decode().catch(() =>
            issues.push({
              message: 'Imagen dañada en el manuscrito.',
              blocking: true,
              target: 'content',
            })
          )
        )
      );
    }
    // El medianil puede aumentar el número de páginas al cruzar un umbral.
    for (let i = 0; i < 6; i++) {
      const next = dimensions(p, result.pages.length);
      const stable = next.inner === d.inner;
      d = next;
      if (errors().length) return { issues: issues.concat(errors()), pages: [], d };
      if (
        stable &&
        !images.length &&
        !result.index.has(edition.sections.find((s) => s.kind === 'toc')?.id)
      )
        break;
      const previous = result;
      result = await measure(probe, edition.sections, p, d, check, stable);
      if (stable && previous.pages.length === result.pages.length) break;
    }
    for (const link of probe.querySelectorAll('.toc-row a')) {
      if (!result.index.has(link.hash.slice(1))) {
        issues.push({
          message: 'El índice apunta a una sección inexistente.',
          target: 'content',
          blocking: true,
        });
      }
    }
    issues.push(...errors());
    if (d.kdp && (d.count < d.min || d.count > d.max))
      issues.push({
        target: 'paper',
        message: `KDP admite de ${d.min} a ${d.max} páginas con este papel. El interior suma ${d.count} al redondear a par.`,
      });
    let lastPause = performance.now();
    for (const [i, page] of result.pages.entries()) {
      if (performance.now() - lastPause > 16) {
        await yieldToBrowser();
        check();
        lastPause = performance.now();
      }
      if (page.blank) continue;
      const { flow, section, col } = page;
      if (col === 0) {
        const occupied = new Set();
        const range = document.createRange();
        range.selectNodeContents(flow);
        const origin = flow.getBoundingClientRect().left;
        for (const rect of range.getClientRects()) {
          if (rect.width && rect.height < result.height)
            occupied.add(Math.floor((rect.left - origin + 1) / result.width));
        }
        const count = Math.round(flow.scrollWidth / result.width);
        for (let j = 1; j < count; j++) {
          if (!occupied.has(j))
            issues.push({
              message: 'Revisa la página posiblemente vacía ' + (i + j + 1),
              page: i + j,
            });
        }
        const lines = flow.querySelectorAll('p,li,blockquote');
        for (const line of lines) {
          const rects = [...line.getClientRects()];
          if (rects.length > 1 && rects.some((r) => r.height < p.points * p.leading * 2)) {
            issues.push({
              message: 'Posible línea viuda o huérfana en ' + section.title,
              target: section.id,
              page: i,
            });
            break;
          }
        }
        if (flow.scrollHeight > result.height + 2)
          issues.push({
            message: 'Contenido demasiado alto en ' + section.title,
            target: section.id,
            blocking: true,
          });
      }
    }
    if (d.kdp && result.pages.length % 2) result.pages.push({ blank: true });
    return { ...result, d, issues };
  } finally {
    probe.remove();
  }
}
export function sheet(layout, p, i) {
  const { d, pages, width, height } = layout;
  const page = pages[i];
  const el = document.createElement('div');
  el.className = 'pub-sheet';
  el.style.cssText = face(p) + `width:${d.width}mm;height:${d.height}mm;`;
  if (!page || page.blank) return el;
  const left = i % 2 ? p.outer : d.inner;
  const area = document.createElement('div');
  area.className = 'pub-window';
  area.style.cssText = `left:${left}mm;top:${p.top}mm;width:${width}px;height:${height}px;`;
  const flow = page.flow.cloneNode(true);
  flow.style.transform = `translateX(-${page.col * width}px)`;
  if (!page.col) el.id = page.section.id;
  area.append(flow);
  el.append(area);
  if (page.section.kind !== 'title')
    for (const side of ['top', 'bottom']) {
      const text = running(side === 'top' ? p.header : p.footer, p, page.section, i + p.start);
      if (!text) continue;
      const line = document.createElement('div');
      line.className = 'pub-running';
      line.textContent = text;
      line.style.cssText = `left:${left}mm;width:${width}px;${side}:${Math.max(0, p[side] - 5)}mm;`;
      el.append(line);
    }
  return el;
}

export async function printPages(layout, p) {
  const frame = document.createElement('iframe');
  frame.style.cssText = 'position:fixed;width:1px;height:1px;bottom:0;right:0;border:0';
  document.body.append(frame);
  const doc = frame.contentDocument;
  doc.title = p.title;
  const style = doc.createElement('style');
  const { width, height } = layout.d;
  style.textContent =
    paper + `@page{size:${width}mm ${height}mm;margin:0} body{margin:0;print-color-adjust:exact}`;
  doc.head.append(style);
  for (const font of document.fonts) doc.fonts.add(font);
  layout.pages.forEach((_, i) => doc.body.append(sheet(layout, p, i)));
  // Esperar a que el navegador calcule todas las hojas antes de abrir la impresión.
  await new Promise((resolve) => frame.contentWindow.requestAnimationFrame(resolve));
  await doc.fonts.ready;
  frame.contentWindow.onafterprint = () => frame.remove();
  frame.contentWindow.focus();
  frame.contentWindow.print();
  setTimeout(() => frame.remove(), 60000);
}
