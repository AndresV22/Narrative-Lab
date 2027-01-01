import { logExport } from './bindings/export-history.js';
import { wordCountFromHtml } from '../core/utils.js';
import { renderManuscriptOptions } from './views/manuscript-options.js';
import { bindExportView } from './bindings/export.js';
import { exportEditorFragmentPdfPrint } from '../narrative/export.js';
import { resolveFragment } from '../domain/fragments.js';

export function openEditorExport({ app, book, kind, id, chapterId, html }) {
  const isScene = kind === 'scene';
  const chapter =
    isScene || kind === 'chapter'
      ? book.chapters.find((ch) => ch.id === (isScene ? chapterId : id))
      : null;
  const dialog = document.createElement('dialog');
  dialog.className =
    'm-auto w-[min(30rem,94vw)] rounded-xl border border-nl-border bg-nl-surface p-5 text-white backdrop:bg-black/60';
  dialog.setAttribute('aria-label', 'Exportar');
  dialog.innerHTML = `
    <form method="dialog" class="flex items-center justify-between mb-4">
      <h2 class="text-lg font-semibold">Exportar</h2>
      <button aria-label="Cerrar" class="px-2 text-slate-300">✕</button>
    </form>
    <label class="text-sm">Contenido
      <select name="exportScope" data-export-scope class="block w-full mt-2 p-2 bg-nl-raised border border-nl-border rounded">
        <option value="fragment">${isScene ? 'Solo esta escena' : chapter ? 'Solo el texto del capítulo' : 'Solo este fragmento'}</option>
        ${chapter ? '<option value="chapter">Capítulo completo con sus escenas</option>' : ''}
        <option value="book">Libro completo</option>
      </select>
    </label>
    <div data-formats></div>`;
  const scope = dialog.querySelector('select');
  const main = dialog.querySelector('[data-formats]');
  function render() {
    const fragment = scope.value === 'fragment';
    if (fragment && !chapter) {
      main.innerHTML =
        '<button class="mt-4 w-full py-3 rounded-lg border border-nl-border text-sm">PDF (imprimir)</button>';
      main.querySelector('button').onclick = () => {
        dialog.close();
        const { title } = resolveFragment(book, kind, id, chapterId);
        exportEditorFragmentPdfPrint(book, title, html);
        logExport(app, book, {
          format: 'pdf',
          scope: title,
          profile: 'Sin perfil',
          words: wordCountFromHtml(html),
        });
      };
      return;
    }
    main.innerHTML = renderManuscriptOptions();
    let source = book;
    if (fragment) {
      // La selección se aplica a una copia, sin modificar el libro ni su respaldo.
      const scenes = isScene
        ? chapter.scenes
            .filter((scene) => scene.id === id)
            .map((scene) => ({ ...scene, content: html }))
        : [];
      source = { ...book, chapters: [{ ...chapter, content: isScene ? '' : html, scenes }] };
      if (!isScene) main.querySelector('[data-scene-titles]').closest('label').remove();
    }
    bindExportView({
      app,
      main,
      book: source,
      owner: book,
      chapter: scope.value === 'book' ? null : chapter,
      scope: fragment
        ? isScene
          ? 'Escena · ' + source.chapters[0].scenes[0]?.title
          : 'Texto · ' + chapter.title
        : undefined,
    });
  }
  scope.onchange = render;
  dialog.addEventListener(
    'click',
    (event) => {
      if (event.target.closest('[data-exp]')) dialog.close();
    },
    true
  );
  dialog.onclose = () => dialog.remove();
  render();
  (document.fullscreenElement || document.body).append(dialog);
  dialog.showModal();
}
