export const fonts = ['Crimson Pro', 'Georgia', 'Times New Roman', 'Inter', 'Arial'];
export const formats = {
  pdf: 'Imprimir / PDF',
  direct: 'PDF directo (.pdf)',
  docx: 'Word',
  epub: 'EPUB',
  txt: 'Texto',
  md: 'Markdown',
};
export const running = {
  none: 'Sin texto',
  title: 'Título',
  author: 'Autor',
  chapter: 'Capítulo',
  number: 'Número de página',
  both: 'Título y número',
};
export const extras = {
  legal: 'Página legal',
  dedication: 'Dedicatoria',
  epigraph: 'Epígrafe',
  thanks: 'Agradecimientos',
  bio: 'Biografía del autor',
};
export const metadata = {
  isbn: 'ISBN',
  language: 'Idioma (código)',
  publisher: 'Editorial',
  rights: 'Derechos',
  edition: 'Edición',
  series: 'Colección',
  description: 'Descripción',
};
const layout = {
  binding: 'free',
  size: 'A5',
  width: 148,
  height: 210,
  bleed: false,
  autoGutter: true,
  paper: 'white',
  inner: 18,
  outer: 15,
  top: 18,
  bottom: 18,
  font: fonts[0],
  points: 12,
  leading: 1.4,
  indent: 5,
  space: 2,
  align: 'justify',
  header: 'none',
  footer: 'number',
  start: 1,
  numbers: 'none',
  style: 'center',
  right: false,
  gap: 10,
  separator: '⁂',
  format: 'pdf',
};
export const templates = {
  classic: ['Novela clásica', { numbers: 'roman', header: 'title', right: true }],
  modern: [
    'Novela contemporánea',
    { font: 'Inter', points: 11, style: 'left', indent: 0, space: 7 },
  ],
  editorial: [
    'Manuscrito editorial',
    {
      size: 'A4',
      width: 210,
      height: 297,
      font: 'Times New Roman',
      leading: 2,
      align: 'left',
      inner: 25.4,
      outer: 25.4,
      top: 25.4,
      bottom: 25.4,
      header: 'both',
      footer: 'none',
      format: 'docx',
    },
  ],
  beta: [
    'Lectores beta',
    { font: 'Georgia', leading: 1.7, outer: 30, header: 'chapter', numbers: 'arabic' },
  ],
  pocket: ['Libro de bolsillo', { size: '5x8', points: 10.5, inner: 15, outer: 12 }],
  ebook: ['Libro electrónico', { format: 'epub', font: 'Georgia', header: 'none', footer: 'none' }],
  kdp: ['Amazon KDP · tapa blanda', { size: '6x9', binding: 'soft', right: true }],
  hard: ['Amazon KDP · tapa dura', { size: '6x9', binding: 'hard', right: true }],
  custom: ['Personalizada', { size: 'custom' }],
};
export function preset(key) {
  return { ...layout, template: key, ...templates[key][1] };
}
export function profile(book) {
  return {
    ...preset('classic'),
    name: 'Mi edición',
    title: book.name,
    author: book.author || '',
    language: 'es',
    isbn: '',
    publisher: '',
    rights: '',
    edition: '',
    series: '',
    description: '',
    cover: 'none',
    image: '',
    solid: false,
    background: '#263b3a',
    ink: '#fff4da',
    coverSize: 48,
    position: 45,
    fit: 'cover',
    titlePage: true,
    toc: true,
    acts: false,
    prologue: true,
    epilogue: true,
    sceneTitles: false,
    goals: false,
    omit: [],
    legal: '',
    dedication: '',
    epigraph: '',
    thanks: '',
    bio: '',
  };
}
export const limits = {
  width: [80, 400],
  height: [100, 500],
  inner: [0, 100],
  outer: [0, 100],
  top: [0, 100],
  bottom: [0, 100],
  points: [8, 28],
  leading: [1, 3],
  indent: [0, 25],
  space: [0, 40],
  gap: [0, 60],
  start: [0, 9999],
  coverSize: [14, 100],
  position: [15, 85],
};
const choices = {
  template: Object.keys(templates),
  binding: ['free', 'soft', 'hard'],
  paper: ['white', 'cream', 'standard', 'premium'],
  font: fonts,
  align: ['left', 'center', 'justify', 'right'],
  header: Object.keys(running),
  footer: Object.keys(running),
  style: ['left', 'center', 'caps'],
  numbers: ['none', 'roman', 'arabic'],
  format: Object.keys(formats),
  cover: ['none', 'image', 'design'],
  fit: ['cover', 'contain'],
};
export function normalizePublication(data, book) {
  const base = profile(book);
  const profiles = (Array.isArray(data.profiles) ? data.profiles : [])
    .filter((x) => x && typeof x === 'object')
    .map((raw) => {
      const p = { ...base };
      for (const [key, value] of Object.entries(base)) {
        const v = raw[key];
        if (typeof v !== typeof value || (choices[key] && !choices[key].includes(v))) continue;
        if (key === 'omit') p.omit = Array.isArray(v) ? v.filter((s) => typeof s === 'string') : [];
        else if (typeof value === 'number') {
          const [min, max] = limits[key];
          if (Number.isFinite(v)) p[key] = Math.min(max, Math.max(min, v));
        } else if (['background', 'ink'].includes(key)) {
          if (/^#[a-f0-9]{6}$/i.test(v)) p[key] = v;
        } else p[key] = v;
      }
      return p;
    });
  return {
    profiles,
    active: Number.isInteger(data.active) && profiles[data.active] ? data.active : 0,
  };
}

export function normalizeExportHistory(entries) {
  if (!Array.isArray(entries)) return [];
  return entries
    .filter(
      (entry) =>
        entry &&
        typeof entry.date === 'string' &&
        Number.isFinite(Date.parse(entry.date)) &&
        typeof entry.format === 'string' &&
        typeof entry.profile === 'string' &&
        typeof entry.scope === 'string' &&
        Number.isSafeInteger(entry.words) &&
        entry.words >= 0
    )
    .map(({ date, format, profile, scope, words }) => ({ date, format, profile, scope, words }));
}
