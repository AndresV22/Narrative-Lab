export function renderManuscriptOptions() {
  return `
    <fieldset class="my-4 flex flex-wrap gap-4 text-sm text-slate-200">
      <legend class="sr-only">Contenido de la exportación</legend>
      <label class="flex items-center gap-2"><input type="checkbox" name="showSceneTitles" data-scene-titles /> Mostrar títulos de escenas</label>
      <label class="flex items-center gap-2"><input type="checkbox" name="showChapterGoals" data-chapter-goals /> Mostrar objetivos del capítulo</label>
    </fieldset>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <button type="button" data-exp="md" class="py-3 rounded-lg border border-nl-border hover:bg-nl-raised text-sm">Markdown (.md)</button>
        <button type="button" data-exp="txt" class="py-3 rounded-lg border border-nl-border hover:bg-nl-raised text-sm">Texto (.txt)</button>
        <button type="button" data-exp="direct" class="py-3 rounded-lg border border-nl-border hover:bg-nl-raised text-sm">PDF directo (.pdf)</button>
        <button type="button" data-exp="pdf" class="py-3 rounded-lg border border-nl-border hover:bg-nl-raised text-sm">PDF (imprimir)</button>
        <button type="button" data-exp="docx" class="py-3 rounded-lg border border-nl-border hover:bg-nl-raised text-sm">Word (.docx)</button>
        <button type="button" data-exp="epub" class="py-3 rounded-lg border border-nl-border hover:bg-nl-raised text-sm">EPUB</button>
      </div>
  `;
}
