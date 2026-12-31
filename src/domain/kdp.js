// Medidas en pulgadas de https://kdp.amazon.com/es_ES/help/topic/GVBQ3CMEQW3W2VL6
export const trims = {
  '5x8': [5, 8],
  '5.06x7.81': [5.06, 7.81],
  '5.25x8': [5.25, 8],
  '5.5x8.5': [5.5, 8.5],
  '6x9': [6, 9],
  '6.14x9.21': [6.14, 9.21],
  '6.69x9.61': [6.69, 9.61],
  '7x10': [7, 10],
  '7.44x9.69': [7.44, 9.69],
  '7.5x9.25': [7.5, 9.25],
  '8x10': [8, 10],
  '8.5x11': [8.5, 11],
  '8.25x11': [8.25, 11],
};
export const hardcovers = ['5.5x8.5', '6x9', '6.14x9.21', '7x10', '8.25x11'];
export const papers = {
  white: 'Tinta negra · blanco',
  cream: 'Tinta negra · crema',
  standard: 'Color estándar',
  premium: 'Color prémium',
};
const mm = (n) => Number((n * 25.4).toFixed(4));
export function dimensions(p, pages = 0) {
  const hard = p.binding === 'hard';
  const kdp = p.binding !== 'free';
  const [w, h] = trims[p.size] || [p.width / 25.4, p.height / 25.4];
  const bleed = kdp && p.bleed ? 0.125 : 0;
  const count = pages + (pages % 2);
  const gutter =
    count <= 150 ? 9.6 : count <= 300 ? 12.7 : count <= 500 ? 15.9 : count <= 700 ? 19.1 : 22.3;
  const large = p.size === '8.5x11';
  const cream = p.paper === 'cream';
  const standard = p.paper === 'standard';
  const min = hard ? 75 : standard ? 72 : 24;
  const max = hard ? 550 : standard ? 600 : large ? (cream ? 550 : 590) : cream ? 776 : 828;
  const spine = count * (cream ? 0.0025 : p.paper === 'premium' ? 0.002347 : 0.002252);
  return {
    kdp,
    hard,
    width: mm(w + bleed),
    height: mm(h + 2 * bleed),
    trimWidth: mm(w),
    trimHeight: mm(h),
    inner: kdp && p.autoGutter ? Math.max(p.inner, gutter) : p.inner,
    gutter,
    outer: bleed ? 9.6 : 6.4,
    min,
    max,
    count,
    spine: mm(spine),
    coverWidth: mm(2 * w + spine + 0.25),
    coverHeight: mm(h + 0.25),
  };
}
export function paperErrors(p, d) {
  const errors = [];
  if (d.kdp) {
    if (
      d.hard
        ? !hardcovers.includes(p.size) || p.paper === 'standard'
        : !Object.hasOwn(trims, p.size) || p.size === '8.25x11'
    )
      errors.push('Elige un formato y papel compatibles con la encuadernación KDP.');
    if (d.inner < d.gutter)
      errors.push('Margen interior mínimo de ' + d.gutter + ' mm para esta extensión.');
    if (Math.min(p.outer, p.top, p.bottom) < d.outer)
      errors.push('KDP requiere al menos ' + d.outer + ' mm en los tres márgenes exteriores.');
  }
  if (d.width - d.inner - p.outer < 35 || d.height - p.top - p.bottom < 45)
    errors.push('Reduce los márgenes o aumenta el papel para dejar espacio al texto.');
  return errors;
}
