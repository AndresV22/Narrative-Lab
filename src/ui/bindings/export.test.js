import { afterEach, expect, it, vi } from 'vitest';
import * as exporters from '../../narrative/export.js';
import { manuscriptRecord } from './export-history.js';
import { bindExportView } from './export.js';

vi.mock('../../narrative/export.js', () => ({
  exportMarkdown: vi.fn(),
  exportTxt: vi.fn(),
  exportPdfPrint: vi.fn(),
  exportDocx: vi.fn(),
  exportEpub: vi.fn(),
  exportReferenceBundlePdf: vi.fn(),
  exportReferenceBundleTxt: vi.fn(),
  exportReferenceBundleDocx: vi.fn(),
  exportReferenceBundleEpub: vi.fn(),
}));

afterEach(() => {
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

it.each([
  ['data-exp', 'md', 'exportMarkdown'],
  ['data-exp', 'txt', 'exportTxt'],
  ['data-exp', 'pdf', 'exportPdfPrint'],
  ['data-exp', 'docx', 'exportDocx'],
  ['data-exp', 'epub', 'exportEpub'],
  ['data-exp-ref', 'txt', 'exportReferenceBundleTxt'],
  ['data-exp-ref', 'pdf', 'exportReferenceBundlePdf'],
  ['data-exp-ref', 'docx', 'exportReferenceBundleDocx'],
  ['data-exp-ref', 'epub', 'exportReferenceBundleEpub'],
])('dirige %s="%s" al exportador correcto', (attribute, format, handler) => {
  const main = document.createElement('main');
  main.innerHTML = `<button ${attribute}="${format}"></button>`;
  const book = { name: 'Mar' };
  bindExportView({ main, book });
  main.querySelector('button').click();
  expect(exporters[handler].mock.calls[0][0]).toBe(book);
  expect(Object.values(exporters).filter((fn) => fn.mock.calls.length)).toHaveLength(1);
});

it('informa de un fallo asíncrono al exportar', async () => {
  vi.stubGlobal('alert', vi.fn());
  exporters.exportDocx.mockRejectedValueOnce(new Error('No se pudo generar el archivo'));
  const main = document.createElement('main');
  main.innerHTML = '<button data-exp="docx"></button>';
  const book = {};
  const app = { persist: vi.fn() };
  bindExportView({ main, book, app });
  main.querySelector('button').click();
  await vi.waitFor(() => expect(alert).toHaveBeenCalledWith('No se pudo generar el archivo'));
  expect(book).not.toHaveProperty('exportHistory');
  expect(app.persist).not.toHaveBeenCalled();
});

it('cuenta solo el texto narrativo seleccionado en cada exportación', () => {
  const chapter = {
    id: 'a',
    title: 'Sol',
    content: '<p>Al despertar</p>',
    scenes: [
      { id: 's', content: 'La mañana' },
      { id: 'oculta', excluded: true, content: 'Borrador' },
    ],
  };
  const book = {
    prologue: 'Antes',
    epilogue: 'Después',
    chapters: [chapter, { excluded: true, content: 'Fin' }],
  };
  expect(manuscriptRecord(book, 'txt').words).toBe(6);
  expect(manuscriptRecord(book, 'docx', { omit: ['s'], prologue: false }).words).toBe(3);
  expect(manuscriptRecord(book, 'direct', null, chapter)).toMatchObject({
    scope: 'Capítulo · Sol',
    words: 4,
  });
});
