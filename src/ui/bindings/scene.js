export function bindSceneView({ app, book, main }) {
  const ch = book.chapters.find((c) => c.id === app.state.chapterId);
  const sc = ch?.scenes.find((s) => s.id === app.state.sceneId);
  main.querySelector('[data-back-sc]')?.addEventListener('click', () => {
    app.state.sceneId = null;
    app.setView('chapter');
  });
  main.querySelector('[data-sc-title]')?.addEventListener('change', (e) => {
    if (sc) sc.title = /** @type {HTMLInputElement} */ (e.target).value;
    app.persist();
  });
}
