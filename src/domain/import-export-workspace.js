/**
 * Importar / exportar workspace JSON completo — Narrative Lab
 */

import { validateWorkspace, createEmptyAuthorProfile } from './models.js';
import { membership, schemaFor, syncCatalog, validateSeries } from './series.js';
import { deepClone, uuid } from '../core/utils.js';

/** Nombre de la aplicación en metadatos de exportación */
export const APP_EXPORT_NAME = 'Rinconcito narrativo';

/** Versión del sobre JSON de exportación (independiente de schemaVersion de libros) */
export const EXPORT_FORMAT_VERSION = 1;

/**
 * Objeto listo para serializar (incluye metadatos de exportación).
 * @param {import('../core/types.js').Workspace} workspace
 */
export function buildExportPayload(workspace) {
  return {
    schemaVersion: schemaFor(workspace.books, workspace.series),
    ...(workspace.series?.length
      ? {
          series: workspace.series.map((s) => {
            const snapshot = deepClone(s);
            syncCatalog(snapshot, workspace.books);
            return snapshot;
          }),
        }
      : {}),
    authorProfile: workspace.authorProfile || createEmptyAuthorProfile(),
    books: workspace.books,
    exportedAt: new Date().toISOString(),
    appName: APP_EXPORT_NAME,
    exportFormatVersion: EXPORT_FORMAT_VERSION,
  };
}

/**
 * @param {import('../core/types.js').Workspace} workspace
 * @returns {string}
 */
export function serializeWorkspace(workspace) {
  return JSON.stringify(buildExportPayload(workspace), null, 2);
}

/**
 * @param {import('../core/types.js').Workspace} workspace
 * @param {string} [filename]
 */
export function downloadWorkspaceJson(workspace, filename = 'narrative-lab-workspace.json') {
  const blob = new Blob([serializeWorkspace(workspace)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/**
 * @param {File} file
 * @returns {Promise<unknown>}
 */
export function readJsonFile(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => {
      try {
        resolve(JSON.parse(String(r.result)));
      } catch {
        reject(new Error('El archivo no es JSON válido'));
      }
    };
    r.onerror = () => reject(r.error);
    r.readAsText(file, 'utf-8');
  });
}

/**
 * Fusiona workspaces: mantiene libros existentes por id, añade nuevos, actualiza por id coincidente.
 * @param {import('../core/types.js').Workspace} base
 * @param {import('../core/types.js').Workspace} incoming
 * @returns {import('../core/types.js').Workspace}
 */
export function mergeWorkspaces(base, incoming) {
  const books = new Map(base.books.map((b) => [b.id, b]));
  const series = new Map((base.series || []).map((s) => [s.id, s]));
  for (const b of incoming.books) {
    if (membership(base, b.id))
      throw new Error(
        'Este libro pertenece a una serie. Conserva ambas copias para proteger sus vínculos.'
      );
    books.set(b.id, deepClone(b));
  }
  for (const s of incoming.series || []) {
    if (series.has(s.id))
      throw new Error('Ya existe esa serie. Usa la opción de nuevos identificadores.');
    series.set(s.id, deepClone(s));
  }
  return merged(base, incoming, [...books.values()], [...series.values()]);
}
function merged(base, incoming, books, series) {
  validateSeries(series, books);
  const local = base.authorProfile;
  const profile = local && Object.values(local).some(Boolean) ? local : incoming.authorProfile;
  return {
    schemaVersion: schemaFor(books, series),
    authorProfile: deepClone(profile || createEmptyAuthorProfile()),
    books,
    series,
  };
}

function remapBook(book, oldId, newId) {
  book.id = newId;
  for (const h of [...(book.highlights || []), ...(book.editorComments || [])])
    if (h.bookId === oldId) h.bookId = newId;
  for (const snapshot of book.snapshots || []) remapBook(snapshot.payload, oldId, newId);
}

export function mergeWorkspacesKeepBoth(base, incoming) {
  const books = [...base.books],
    used = new Set(books.map((b) => b.id)),
    ids = new Map();
  for (const book of incoming.books) {
    const copy = deepClone(book);
    if (used.has(copy.id)) remapBook(copy, book.id, uuid());
    ids.set(book.id, copy.id);
    used.add(copy.id);
    books.push(copy);
  }
  const series = [...(base.series || [])];
  for (const s of deepClone(incoming.series || [])) {
    if (series.some((other) => other.id === s.id)) s.id = uuid();
    const replace = (id) => ids.get(id) ?? id;
    const history = [...s.catalog];
    for (const entry of history) {
      if (entry.origin?.bookId) entry.origin.bookId = replace(entry.origin.bookId);
      if (Array.isArray(entry.sources)) history.push(...entry.sources);
    }
    for (const r of [...s.members, ...s.excludedRefs, ...s.links.map((l) => l.local)])
      if (r.bookId) r.bookId = replace(r.bookId);
    for (const [k, list] of Object.entries(s.orders)) s.orders[k] = list.map(replace);
    series.push(s);
  }
  return merged(base, incoming, books, series);
}
export function parseAndValidate(raw) {
  return validateWorkspace(raw);
}
