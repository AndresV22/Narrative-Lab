import './styles/app.css';
import './styles/themes.css';
import { restoreTheme, bindThemes } from './ui/themes.js';
import { bindWorkspaceControls } from './ui/workspace-controls.js';
import { App } from './app.js';
import { createWorkspaceRepository } from './infrastructure/workspace-repository.js';

import './styles/editorial.css';
import './styles/editor-space.css';
import './styles/workspace.css';
import { bindAppearance } from './ui/appearance.js';

restoreTheme();
bindAppearance();
bindThemes();
const app = new App(createWorkspaceRepository(indexedDB));
app
  .init()
  .then(() => bindWorkspaceControls(app))
  .catch((error) => {
    console.error(error);
    document.querySelector('#app-root').textContent =
      'No se pudo abrir la biblioteca local. Comprueba el almacenamiento del navegador y vuelve a cargar. No borres los datos del sitio.';
  });
