import { createEmptyWorkspace, migrateWorkspace } from '../domain/models.js';

const DB_NAME = 'narrative_lab_db';
const DB_VERSION = 1;
const STORE = 'workspace';

/** @param {IDBFactory} indexedDB */
export function createWorkspaceRepository(indexedDB) {
  /** @type {IDBDatabase|null} */
  let connection = null;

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
        const row = g.result;
        if (!row || !row.data) {
          resolve(migrateWorkspace(createEmptyWorkspace()));
          return;
        }
        resolve(migrateWorkspace(row.data));
      };
    });
  }

  /**
   * @param {import('../core/types.js').Workspace} workspace
   * @returns {Promise<void>}
   */
  async function saveWorkspace(workspace) {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      const st = tx.objectStore(STORE);
      const put = st.put({ id: DOC_ID, data: workspace, updatedAt: Date.now() });
      put.onerror = () => reject(put.error);
      put.onsuccess = () => resolve();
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
      req.onsuccess = () => resolve();
    });
  }
  return { load: loadWorkspace, save: saveWorkspace, clear: deleteWorkspaceDatabase };
}
