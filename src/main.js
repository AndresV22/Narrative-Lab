import './styles/app.css';
import { App } from './app.js';
import { createWorkspaceRepository } from './infrastructure/workspace-repository.js';

const app = new App(createWorkspaceRepository(indexedDB));
app.init();
