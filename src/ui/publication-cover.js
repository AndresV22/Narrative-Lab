import { sanitizeFilename } from '../narrative/export.js';

function lines(ctx, text, width) {
  const result = [];
  for (const word of text.trim().split(/\s+/)) {
    const last = result.at(-1);
    if (!last || ctx.measureText(last + ' ' + word).width > width) result.push(word);
    else result[result.length - 1] += ' ' + word;
  }
  return result;
}
export async function designCover(p, book, d) {
  const issues = [];
  const warn = (message, blocking = false) => issues.push({ message, blocking, target: 'cover' });
  if (p.cover === 'none') return { issues };
  const digital = p.format === 'epub';
  const w = digital ? 1600 : Math.round((d.trimWidth / 25.4) * 300);
  const h = digital ? 2560 : Math.round((d.trimHeight / 25.4) * 300);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = p.background;
  ctx.fillRect(0, 0, w, h);
  const src = p.solid ? '' : p.image || book.coverImageDataUrl;
  if (src) {
    const img = new Image();
    if (!/^data:image\/(jpeg|png|webp|gif);base64,/i.test(src)) {
      warn('Usa una imagen JPEG, PNG o WebP.', true);
      return { issues };
    }
    img.src = src;
    try {
      await img.decode();
    } catch {
      warn('La imagen de portada está dañada.', true);
      return { issues };
    }
    const scale = (p.fit === 'contain' ? Math.min : Math.max)(w / img.width, h / img.height);
    ctx.drawImage(
      img,
      (w - img.width * scale) / 2,
      (h - img.height * scale) / 2,
      img.width * scale,
      img.height * scale
    );
    if (scale > 1.01)
      warn(`Imagen de ${img.width} × ${img.height} px. Conviene usar ${w} × ${h} px o más.`);
    if (Math.abs(img.width / img.height - w / h) > 0.02)
      warn(
        p.fit === 'cover'
          ? 'Se recortan los bordes para llenar la portada.'
          : 'La proporción deja bandas de fondo.'
      );
  } else if (p.cover === 'image') warn('Elige una imagen para la portada.', true);
  if (p.cover === 'design') {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = p.ink;
    ctx.shadowColor = 'rgba(0,0,0,.4)';
    ctx.shadowBlur = w * 0.005;
    const size = (p.coverSize * w) / 600;
    ctx.font = `bold ${size}px "${p.font}",serif`;
    const title = lines(ctx, p.title, w * 0.82);
    const first = (h * p.position) / 100 - (title.length - 1) * size * 0.6;
    if (first < size || first + (title.length - 1) * size * 1.2 > h * 0.8)
      warn('Ajusta el tamaño o posición del título para dejar espacio al autor.');
    title.forEach((line, i) => ctx.fillText(line, w / 2, first + i * size * 1.2, w * 0.84));
    ctx.font = `${w * 0.045}px "${p.font}",serif`;
    ctx.fillText(p.author, w / 2, h * 0.88, w * 0.84);
  }
  return { canvas, issues };
}
export function downloadCover(canvas, p) {
  const link = document.createElement('a');
  link.download = sanitizeFilename(p.title) + '-portada.jpg';
  link.href = canvas.toDataURL('image/jpeg', 0.96);
  link.click();
}
