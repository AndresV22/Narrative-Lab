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

export function bindExportView({ book, main, chapter }) {
  function bindButtons(attribute, formats) {
    main.querySelectorAll(`[${attribute}]`).forEach((button) => {
      button.addEventListener('click', async () => {
        const run = formats.get(button.getAttribute(attribute));
        try {
          if (formats === reference) {
            await run?.(book);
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
