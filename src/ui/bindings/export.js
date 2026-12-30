import { profileSelector } from './publication.js';
import {
  exportMarkdown,
  exportTxt,
  exportPdfPrint,
  exportDocx,
  exportEpub,
  exportReferenceBundlePdf,
  exportReferenceBundleTxt,
  exportReferenceBundleDocx,
  exportReferenceBundleEpub,
} from '../../narrative/export.js';

const manuscript = new Map([
  ['md', exportMarkdown],
  ['txt', exportTxt],
  ['pdf', exportPdfPrint],
  ['docx', exportDocx],
  ['epub', exportEpub],
]);

const reference = new Map([
  ['pdf', exportReferenceBundlePdf],
  ['txt', exportReferenceBundleTxt],
  ['docx', exportReferenceBundleDocx],
  ['epub', exportReferenceBundleEpub],
]);

export function bindExportView({ app, book, main, chapter }) {
  const select = profileSelector(app, book, main);
  function bindButtons(attribute, formats) {
    main.querySelectorAll(`[${attribute}]`).forEach((button) => {
      button.addEventListener('click', async () => {
        const run = formats.get(button.getAttribute(attribute));
        try {
          if (formats === reference) {
            await run?.(book);
          } else if (select.value) {
            const { prepare, exportEdition } = await import('../publication-export.js');
            const p = {
              ...book.publication.profiles[+select.value],
              format: button.getAttribute(attribute),
            };
            const layout = await prepare(book, p, chapter?.id);
            await exportEdition(book, p, layout);
          } else {
            await run?.(book, {
              chapterId: chapter?.id,
              showSceneTitles: !!main.querySelector('[data-scene-titles]')?.checked,
              showChapterGoals: !!main.querySelector('[data-chapter-goals]')?.checked,
            });
          }
        } catch (error) {
          alert(error instanceof Error ? error.message : 'Error al exportar');
        }
      });
    });
  }
  bindButtons('data-exp', manuscript);
  bindButtons('data-exp-ref', reference);
}
