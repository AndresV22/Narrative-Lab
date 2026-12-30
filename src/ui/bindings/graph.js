export function bindGraphView({ app, book, main }) {
  app.graphHandle?.destroy();
  app.graphHandle = null;
  const host = main.querySelector('[data-graph-host]');
  if (host) {
    import('../../narrative/graph.js').then(({ mountGraph }) => {
      // La selección o la vista pueden cambiar durante la carga del módulo.
      if (!main.contains(host)) return;
      app.graphHandle?.destroy();
      app.graphHandle = mountGraph(host, book, {
        mode: app.state.graphMode || 'characters',
        rootCharacterId: app.state.graphRootCharacterId ?? null,
      });
    });
  }
  main.querySelectorAll('[data-graph-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const m = btn.getAttribute('data-graph-mode');
      if (!m || m === app.state.graphMode) return;
      app.state.graphMode = /** @type {'characters'|'chars_chapters'|'all'} */ (m);
      app.refreshMain();
    });
  });
  const graphRootSel = main.querySelector('[data-graph-root]');
  if (graphRootSel && 'value' in graphRootSel) {
    graphRootSel.addEventListener('change', () => {
      const v = String(/** @type {HTMLSelectElement} */ (graphRootSel).value).trim();
      app.state.graphRootCharacterId = v || null;
      app.refreshMain();
    });
  }
}
