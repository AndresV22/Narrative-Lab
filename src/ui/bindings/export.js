import { profile } from '../../domain/publication.js';
import { logExport, manuscriptRecord } from './export-history.js';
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

export function bindExportView({ app, book, main, chapter, owner = book, scope }) {
  const select = profileSelector(app, book, main);
  function bindButtons(attribute, formats) {
    main.querySelectorAll(`[${attribute}]`).forEach((button) => {
      button.addEventListener('click', async () => {
        const format = button.getAttribute(attribute);
        const run = formats.get(format);
        try {
          if (formats === reference) {
            await run?.(book);
            return;
          }
          const selected = select.value ? book.publication.profiles[+select.value] : null;
          const record = manuscriptRecord(book, format, selected, chapter, scope);
          const showSceneTitles = !!main.querySelector('[data-scene-titles]')?.checked;
          const showChapterGoals = !!main.querySelector('[data-chapter-goals]')?.checked;
          if (selected || format === 'direct') {
            const { prepare, exportEdition } = await import('../publication-export.js');
            const defaults = {
              ...profile(book),
              sceneTitles: showSceneTitles,
              goals: showChapterGoals,
            };
            const p = { ...(selected || defaults), format };
            const layout = await prepare(book, p, chapter?.id);
            await exportEdition(book, p, layout);
          } else {
            await run(book, { chapterId: chapter?.id, showSceneTitles, showChapterGoals });
          }
          logExport(app, owner, record);
        } catch (error) {
          alert(error instanceof Error ? error.message : 'Error al exportar');
        }
      });
    });
  }
  bindButtons('data-exp', manuscript);
  bindButtons('data-exp-ref', reference);
}
