export async function loadManual(main) {
  main.innerHTML = '<p class="nl-view" role="status">Abriendo el manual…</p>';
  const loading = main.firstElementChild;
  try {
    const { showManual } = await import('./views/user-manual.js');
    if (main.contains(loading)) showManual(main);
  } catch {
    if (main.contains(loading))
      loading.textContent = 'No se pudo abrir el manual. Recarga la aplicación e inténtalo de nuevo.';
  }
}

// Consultar la ayuda no debe reconstruir la vista de la serie ni cambiar el límite de lectura.
export async function openSeriesManual() {
  const dialog = document.createElement('dialog');
  dialog.className = 'nl-paper-dialog nl-series-manual';
  dialog.setAttribute('aria-label', 'Manual de usuario');
  dialog.innerHTML = `<form method="dialog">
    <button type="submit"><i class="fa-solid fa-arrow-left" aria-hidden="true"></i> Volver a la serie</button>
    <kbd class="text-xs text-nl-muted">Esc</kbd>
  </form>
  <div class="nl-scroll overflow-y-auto"></div>`;
  const body = dialog.lastElementChild;
  dialog.onclose = () => dialog.remove();
  document.body.append(dialog);
  dialog.showModal();
  await loadManual(body);
  const search = body.querySelector('input[type=search]');
  if (!dialog.open || !search) return;
  // Chrome consume Esc para vaciar el buscador antes de que llegue al diálogo.
  search.onkeydown = (event) => {
    if (event.key !== 'Escape' || event.isComposing) return;
    event.preventDefault();
    dialog.close();
  };
  search.focus();
}
