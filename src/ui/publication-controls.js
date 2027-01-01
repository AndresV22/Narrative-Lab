import {
  fonts,
  formats,
  extras,
  metadata,
  running,
  templates,
  limits,
} from '../domain/publication.js';
import { trims, papers, hardcovers } from '../domain/kdp.js';
import { chaptersOf } from '../narrative/publication.js';
import { esc } from './planning.js';

function list(items, current) {
  return Object.entries(items)
    .map(
      ([key, label]) =>
        `<option value="${esc(key)}" ${String(current) === key ? 'selected' : ''}>${esc(label)}</option>`
    )
    .join('');
}
export function controls(book, p, profiles, active) {
  const field = (key, label, values) => {
    const data = `name="publication-${key}" data-field="${key}"`;
    const value = p[key];
    if (typeof value === 'boolean')
      return `<label class="pub-check"><input type="checkbox" ${data} ${value ? 'checked' : ''}> ${label}</label>`;
    let control;
    if (values === 'area') control = `<textarea rows="3" ${data}>${esc(value)}</textarea>`;
    else if (values && values !== 'color')
      control = `<select ${data}>${list(values, value)}</select>`;
    else {
      const limit = limits[key];
      const attrs = limit
        ? `type="number" step="${key === 'start' ? 1 : 'any'}" min="${limit[0]}" max="${limit[1]}" required`
        : `type="${values || 'text'}"`;
      control = `<input ${data} ${attrs} value="${esc(value)}">`;
    }
    return `<label>${label}${control}</label>`;
  };
  const group = (key, label, body) =>
    `<details data-group="${key}"><summary>${label}</summary><div>${body}</div></details>`;
  const sizes =
    p.binding === 'free'
      ? { A4: 'A4 · 210 × 297 mm', A5: 'A5 · 148 × 210 mm', custom: 'Personalizado' }
      : {};
  for (const key of Object.keys(trims)) {
    if (
      (p.binding === 'hard' && !hardcovers.includes(key)) ||
      (p.binding === 'soft' && key === '8.25x11')
    )
      continue;
    sizes[key] = key.replace('x', ' × ') + ' pulgadas';
  }
  const chapters = chaptersOf(book);
  const included = (row, disabled = false) =>
    `<label class="pub-check"><input name="nl-include" type="checkbox" data-include="${esc(row.id)}" ${row.excluded || disabled ? 'disabled' : ''} ${!row.excluded && !p.omit.includes(row.id) ? 'checked' : ''}> ${esc(row.title)}${row.excluded ? ' (excluido)' : ''}</label>`;
  const selection = chapters
    .map(
      (ch) =>
        `<div class="pub-chapter">${included(ch)}<div>${ch.scenes.map((s) => included(s, ch.excluded || p.omit.includes(ch.id))).join('')}</div></div>`
    )
    .join('');
  const acts = (book.acts || [])
    .map(
      (act, i) =>
        `<label class="pub-check"><input name="nl-act-pick" data-act-pick="${i}" type="checkbox"> ${esc(act.title)}</label>`
    )
    .join('');
  const fields = Object.fromEntries(Object.entries(templates).map(([key, [name]]) => [key, name]));
  return `<label>Perfil de este libro<select name="nl-profile" data-profile>${list(
    profiles.map((x) => x.name),
    active
  )}</select></label>
 <div class="pub-actions"><button data-copy>Duplicar</button><button data-rename>Renombrar</button><button data-delete-profile ${profiles.length < 2 ? 'disabled' : ''}>Eliminar</button></div>
 <small>Los ajustes se guardan en el perfil. Duplícalo antes de preparar otra edición.</small>
 ${field('template', 'Plantilla de maquetación', fields)}
 ${field('format', 'Formato', formats)}
 <small data-format-hint></small>
 <nav class="pub-steps" aria-label="Preparar edición">
 <button data-step="content">1. Contenido</button>
 <button data-step="paper">2. Interior</button>
 <button data-step="cover">3. Portada</button>
 <button data-step="metadata">4. Datos</button>
 <button data-step="review">5. Revisar</button></nav>
 ${group(
   'content',
   'Contenido e índice',
   field('titlePage', 'Portadilla') +
     field('toc', 'Índice enlazado') +
     field('acts', 'Incluir títulos de actos') +
     field('sceneTitles', 'Mostrar títulos de escenas') +
     field('goals', 'Mostrar objetivos del capítulo') +
     field('prologue', 'Prólogo') +
     field('epilogue', 'Epílogo') +
     `<p>Selecciona capítulos completos o ajusta sus escenas. Los elementos excluidos se recuperan desde Capítulos y escenas.</p><div class="pub-actions"><button data-all="1">Todos</button><button data-all="0">Ninguno</button></div>${acts}${selection || '<p>Crea tu primer capítulo para incluirlo aquí.</p>'}`
 )}
 ${group(
   'paper',
   'Papel y encuadernación',
   field('binding', 'Destino', {
     free: 'Impresión general',
     soft: 'Amazon KDP · tapa blanda',
     hard: 'Amazon KDP · tapa dura',
   }) +
     field('size', 'Tamaño de corte', sizes) +
     (p.size === 'custom' ? field('width', 'Ancho (mm)') + field('height', 'Alto (mm)') : '') +
     (p.binding === 'free'
       ? ''
       : field(
           'paper',
           'Papel y tinta',
           p.binding === 'hard'
             ? { white: papers.white, cream: papers.cream, premium: papers.premium }
             : papers
         ) +
         field('bleed', 'Interior con sangrado') +
         field('autoGutter', 'Aumentar el margen interior según las páginas') +
         '<small>Con sangrado, mide los márgenes desde el borde del archivo.</small>') +
     '<div class="pub-pair">' +
     field('inner', 'Interior (mm)') +
     field('outer', 'Exterior (mm)') +
     field('top', 'Superior (mm)') +
     field('bottom', 'Inferior (mm)') +
     '</div><p data-dimensions></p><a href="https://kdp.amazon.com/es_ES/help/topic/GVBQ3CMEQW3W2VL6" target="_blank" rel="noopener">Medidas oficiales de KDP ↗</a>'
 )}
 ${group('type', 'Tipografía', field('font', 'Fuente', Object.fromEntries(fonts.map((f) => [f, f]))) + field('align', 'Alineación', { justify: 'Justificada', left: 'Izquierda', center: 'Centrada', right: 'Derecha' }) + '<div class="pub-pair">' + field('points', 'Tamaño (pt)') + field('leading', 'Interlineado') + field('indent', 'Sangría (mm)') + field('space', 'Espacio (pt)') + '</div>')}
 ${group('chapters', 'Capítulos y escenas', field('numbers', 'Numeración', { none: 'Usar el título', arabic: '1, 2, 3', roman: 'I, II, III' }) + field('style', 'Título', { center: 'Centrado', left: 'Izquierda', caps: 'Mayúsculas' }) + field('gap', 'Espacio superior (mm)') + field('right', 'Comenzar en página derecha') + field('separator', 'Separador de escenas') + '<small>Prueba con * * *, — o deja vacío para omitir el símbolo.</small>')}
 ${group('running', 'Encabezado y pie', field('header', 'Encabezado', running) + field('footer', 'Pie de página', running) + field('start', 'Número inicial'))}
 ${group(
   'cover',
   'Portada',
   field('cover', 'Diseño', {
     none: 'Sin portada',
     image: 'Imagen completa',
     design: 'Fondo, título y autor',
   }) +
     (p.cover === 'none'
       ? '<p>Elige un diseño o reutiliza la imagen del libro.</p>'
       : `<label>Imagen de fondo<input name="nl-cover-file" data-cover-file type="file" accept="image/jpeg,image/png,image/webp"></label><button data-clear-image>Usar fondo liso</button>${field('fit', 'Ajuste', { cover: 'Rellenar y recortar', contain: 'Imagen completa' })}${field('background', 'Fondo', 'color')}${p.cover === 'design' ? field('ink', 'Texto', 'color') + field('coverSize', 'Tamaño del título') + field('position', 'Posición vertical (%)') : ''}<button data-jpg>Descargar frontal JPG</button>`) +
     '<p data-wrap></p><a href="https://kdp.amazon.com/cover-calculator" target="_blank" rel="noopener">Calculadora oficial de cubiertas KDP ↗</a>'
 )}
 ${group(
   'extra',
   'Páginas iniciales y finales',
   '<small>Solo se incluyen las páginas que completes. Los agradecimientos van después del relato y antes de la biografía. Busca su página en el índice del libro completo.</small>' +
     Object.entries(extras)
       .map(([k, label]) => field(k, label, 'area'))
       .join('')
 )}
 ${group(
   'metadata',
   'Datos de publicación',
   field('title', 'Título') +
     field('author', 'Autor') +
     Object.entries(metadata)
       .map(([k, label]) => field(k, label, k === 'description' ? 'area' : null))
       .join('') +
     '<button data-legal>Componer página legal con estos datos</button>'
 )}
 `;
}
