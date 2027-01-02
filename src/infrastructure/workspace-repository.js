import {reconcileWorlds} from '../domain/world/share.js'
import { syncCatalog } from '../domain/series.js';
import { uuid } from '../core/utils.js';
import { createEmptyWorkspace, migrateWorkspace } from '../domain/models.js';

const DB_NAME = 'narrative_lab_db';
const DB_VERSION = 1;
const STORE = 'workspace';

/** @param {IDBFactory} indexedDB */
export function createWorkspaceRepository(indexedDB) {
  /** @type {IDBDatabase|null} */
  let connection = null;
  let revision;

  /**
   * @returns {Promise<IDBDatabase>}
   */
  function openDatabase() {
    if (connection) return Promise.resolve(connection);
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onerror = () => reject(req.error);
      req.onsuccess = () => {
        connection = req.result;
        connection.onversionchange = () => {
          connection.close();
          connection = null;
        };
        resolve(connection);
      };
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE)) {
          db.createObjectStore(STORE, { keyPath: 'id' });
        }
      };
    });
  }

  const DOC_ID = 'main';

  /**
   * @returns {Promise<import('../core/types.js').Workspace>}
   */
  async function loadWorkspace() {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readonly');
      const st = tx.objectStore(STORE);
      const g = st.get(DOC_ID);
      g.onerror = () => reject(g.error);
      g.onsuccess = () => {
        try {
        const row = g.result;
        revision = row?.revision ?? row?.updatedAt;
        if (!row || !row.data) {
          resolve(migrateWorkspace(createEmptyWorkspace()));
          return;
        }
        resolve(migrateWorkspace(row.data));
        }catch(err){reject(err)}
      };
    });
  }

  /**
   * @param {import('../core/types.js').Workspace} workspace
   * @returns {Promise<void>}
   */
  async function saveWorkspace(workspace) {
    reconcileWorlds(workspace)
    for(const s of workspace.series||[])syncCatalog(s,workspace.books);
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      const st = tx.objectStore(STORE);
      const read = st.get(DOC_ID);
      const next = uuid();
      let failure;
      tx.oncomplete = () => {
        revision = next;
        resolve();
      };
      tx.onabort = () => reject(failure || tx.error);
      read.onsuccess = () => {
        const previous = read.result;
        if ((previous?.revision ?? previous?.updatedAt) !== revision) {
          failure = new DOMException(
            'Otra pestaña modificó la biblioteca. Descarga tu copia antes de recargar.',
            'VersionError'
          );
          tx.abort();
          return;
        }
        try {
          // Ambas versiones se confirman juntas. El esquema del JSON permanece intacto.
          if (previous?.data) st.put({ ...previous, id: 'previous' });
          st.put({ id: DOC_ID, data: workspace, updatedAt: Date.now(), revision: next });
        } catch (error) {
          failure = error;
          tx.abort();
        }
      };
    });
  }

  async function previous() {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const request = db.transaction(STORE).objectStore(STORE).get('previous');
      request.onsuccess = () => resolve(request.result ?? null);
      request.onerror = () => reject(request.error);
    });
  }

  async function deleteWorkspaceDatabase() {
    if (connection) {
      try {
        connection.close();
      } catch {
        /* ignore */
      }
      connection = null;
    }
    return new Promise((resolve, reject) => {
      const req = indexedDB.deleteDatabase(DB_NAME);
      req.onerror = () => reject(req.error);
      req.onsuccess = () => {
        revision = undefined;
        resolve();
      };
    });
  }
  return { previous, load: loadWorkspace, save: saveWorkspace, clear: deleteWorkspaceDatabase };
}
