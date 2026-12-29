import { IDBFactory } from 'fake-indexeddb';
import { expect, it } from 'vitest';
import { createEmptyBook, createEmptyWorkspace } from '../domain/models.js';
import { createWorkspaceRepository } from './workspace-repository.js';

it('guarda y recupera una copia independiente desde otra conexión', async () => {
  const db = new IDBFactory();
  const repository = createWorkspaceRepository(db);
  const workspace = await repository.load();
  expect(workspace).toEqual(createEmptyWorkspace());
  workspace.books.push(createEmptyBook({ name: 'Mar' }));
  await repository.save(workspace);
  workspace.books[0].name = 'Cambio local';
  const reopened = await createWorkspaceRepository(db).load();
  expect(reopened.books[0].name).toBe('Mar');
  expect(reopened.books[0].id).toBe(workspace.books[0].id);
});

it('mantiene la base, almacén y clave compatibles con los datos existentes', async () => {
  const db = new IDBFactory();
  const workspace = createEmptyWorkspace();
  workspace.books.push(createEmptyBook({ name: 'Anterior' }));
  await new Promise((resolve, reject) => {
    const request = db.open('narrative_lab_db', 1);
    request.onupgradeneeded = () => {
      const store = request.result.createObjectStore('workspace', { keyPath: 'id' });
      store.put({ id: 'main', data: workspace });
    };
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      request.result.close();
      resolve();
    };
  });
  const repository = createWorkspaceRepository(db);
  expect((await repository.load()).books[0].name).toBe('Anterior');
  await repository.clear();
  expect(await repository.load()).toEqual(createEmptyWorkspace());
});

it('conserva la versión anterior y evita sobrescribir desde una pestaña desactualizada', async () => {
  const db = new IDBFactory();
  const a = createWorkspaceRepository(db);
  const b = createWorkspaceRepository(db);
  const ws = await a.load();
  ws.books.push(createEmptyBook({ name: 'Uno' }));
  await a.save(ws);
  const stale = await b.load();
  ws.books[0].name = 'Dos';
  await a.save(ws);
  await expect(b.save(stale)).rejects.toMatchObject({ name: 'VersionError' });
  expect((await a.previous()).data.books[0].name).toBe('Uno');
  expect((await a.load()).books[0].name).toBe('Dos');
  await a.clear();
  expect(await a.previous()).toBeNull();
});
