import { documents, sagaDocument } from '../../narrative/saga-documents.js';
import { esc, btn, title, seg, dialog } from './shared.js';
import { hint, choice } from './saga-controls.js';
export function documentView(ctx) {
  const { state, reader, books, go, cut } = ctx;
  const opts = { ...documents };
  if (reader) delete opts.report;
  const type = state.doc || 'one',
    volume = Number(state.volume || 0),
    format = state.format || 'direct';
  const list = reader?.books || books;
  const limits = [
    'Vista de autor',
    ...books.map(
      (b, i) => 'Hasta el libro ' + (i + 1) + (reader && i >= list.length ? '' : ' · ' + b.name)
    ),
  ];
  const change = (extra) => go('documents', { doc: type, volume, format, ...extra });
  const { p, edition } = sagaDocument(ctx, type, volume, format);
  const content = edition.sections.map((x) => x.html).join('');
  const privacy = reader
    ? 'Solo se incluirán las versiones aprobadas para este límite.'
    : 'Vista de autor. El documento puede revelar secretos. Elige un límite para compartir.';
  const html =
    title('Exportar', 'Prepara un documento de lectura o un informe de trabajo.') +
    `<div class="grid"><section class="panel stack"><h2>Contenido</h2>${choice('doc', 'Documento', opts, type)}
 ${
   type === 'one'
     ? choice(
         'volume',
         'Entrega',
         list.map((b) => b.name),
         String(volume)
       )
     : type === 'all'
       ? hint('Entregas con texto en orden de publicación.')
       : ''
 }
 ${choice('limit', 'Mostrar información hasta', limits, String(cut ? list.length : 0))}
 <div><small>Formato</small>${seg({ direct: 'PDF', docx: 'Word' }, format, 'format')}</div>
 ${hint(privacy)}
 ${content ? btn('Revisar documento', 'preview', 'file-lines', 'main') : btn('Control de spoilers', 'scope', 'eye')}
 </section><div class="paper"><article class="sheet"><div class="eyebrow">${esc(p.title)}</div>${content || '<p>No hay material en esta selección. Revisa las entregas o aprueba textos para lectores.</p>'}</article></div></div>`;
  return {
    html,
    mount(root) {
      for (const input of root.querySelectorAll('select'))
        input.onchange = () => {
          if (input.name === 'limit')
            change({
              cut: books[Number(input.value) - 1]?.id,
              volume: 0,
              doc: type === 'report' ? 'one' : type,
            });
          else change({ [input.name]: input.value });
        };
    },
    action(a, x) {
      if (a === 'format') change({ format: x });
      if (a === 'preview') {
        const d = dialog(
          'Revisar documento',
          hint(privacy) +
            `<h3>${esc(p.title)}</h3><div class="note" style="max-height:42vh;overflow:auto">${content}</div><p role="status"></p>`,
          'Descargar ' + (format === 'docx' ? 'Word' : 'PDF'),
          async () => {
            const check = () => {
              if (!d.open || state !== ctx.app.state.series)
                throw new Error('La vista cambió. Vuelve a preparar el documento.');
            };
            d.querySelector('[role=status]').textContent = 'Preparando el documento…';
            const [{ paginate }, { exportEdition }] = await Promise.all([
              import('../publication-layout.js'),
              import('../publication-export.js'),
            ]);
            check();
            const layout = await paginate(edition, p, check);
            check();
            await exportEdition({}, p, { ...layout, edition });
          }
        );
      }
    },
  };
}
