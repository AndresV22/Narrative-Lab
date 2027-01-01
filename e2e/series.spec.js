import { test, expect } from '@playwright/test';
import { importBooks } from './import-books.js';
const books = ['La señal del faro', 'Cartas a la deriva', 'Antes de la niebla'].map((name, i) => ({
  id: 'b' + i,
  name,
  author: 'Eva Isla',
  status: ['Publicado', 'En revisión', 'Borrador'][i],
  characters: [
    {
      id: 'c',
      name: 'Clara',
      paternalSurname: 'Vidal',
      age: ['24', '27', '16'][i],
      birthDate: '1962-03-08',
      birthPlace: 'Puerto Gris',
    },
    { id: 'p', name: ['Tomás', 'Ivo', 'Mara'][i] },
  ],
  places: [{ id: 'l', name: ['Faro del Estrecho', 'Isla Sur', 'Puerto Gris'][i] }],
  events: [
    {
      id: 'e',
      title: ['La luz se apaga', 'Llega la primera carta', 'Tomás entrega la brújula'][i],
      dateLabel: ['12/10/1986', '03/05/1989', '12/10/1978'][i],
      startTime: '21:00',
    },
  ],
  chapters: [
    {
      id: 'a',
      title: 'El puerto',
      content: '<p>En el puerto.</p>',
      scenes: [{ id: 's', title: 'Inicio', content: '<p>El faro se encendió.</p>' }],
    },
  ],
}));
const click = (p, a) => p.locator(`[data-sg="${a}"]`).first().click();
const nav = (p, k) => p.click(`[data-nav="series-${k}"]`);
const submit = (p) => p.click('dialog[open] button[type=submit]');
async function setup(p) {
  await p.setViewportSize({ width: 1440, height: 960 });
  await p.addInitScript(() => localStorage.setItem('nl_theme', 'salvia'));
  await importBooks(p, books);
  await p.click('[data-main] [data-start-series]');
  await p.fill('dialog [name=name]', 'Las islas del eco');
  await p.fill('dialog [name=author]', 'Eva Isla');
  await p.fill('dialog [name=category]', 'Misterio marítimo');
  await p.fill(
    'dialog [name=description]',
    'Una señal que se repite cada noche. Tres islas y una cartógrafa que intenta encontrar a su padre antes de que la luz se apague.'
  );
  await p.selectOption('dialog [name=first]', 'b0');
  await submit(p);
  await nav(p, 'books');
  for (const id of ['b1', 'b2']) {
    await click(p, 'add');
    await p.selectOption('dialog[open] [name=source]', id);
    if (id === 'b2') await p.selectOption('dialog[open] [name=kind]', 'prequel');
    await submit(p);
  }
}
async function download(p) {
  const file = p.waitForEvent('download');
  await submit(p);
  const stream = await (await file).createReadStream();
  let data = '';
  for await (const part of stream) data += part;
  return JSON.parse(data);
}
test('órdenes, protección, lectura, respaldo y separación', async ({ page: p }, info) => {
  await setup(p);
  await click(p, 'order:chronological');
  await click(p, 'up:2');
  await click(p, 'up:1');
  await expect(p.locator('tbody h3').first()).toHaveText(books[2].name);
  await click(p, 'order:publication');
  await expect(p.locator('tbody h3').first()).toHaveText(books[0].name);
  await click(p, 'lock:0');
  await submit(p);
  await nav(p, 'home');
  await p.screenshot({ path: info.outputPath('inicio.png') });
  await click(p, 'book:0');
  await expect(p.locator('[data-body]')).toContainText('En el puerto');
  await nav(p, 'notes');
  await click(p, 'note');
  await p.fill('dialog textarea', 'Una historia de mar.');
  await submit(p);
  await nav(p, 'backup');
  await click(p, 'export');
  const ws = await download(p);
  expect(ws.schemaVersion).toBe(8);
  expect(ws.series[0].synopsis).toBe('Una historia de mar.');
  expect(ws.series[0].orders.chronological).toEqual(['b2', 'b0', 'b1']);
  await p.check('[name=scope][value="1"]');
  await click(p, 'export');
  const single = await download(p);
  expect(single.schemaVersion).toBe(7);
  expect(single.books).toHaveLength(1);
  await p.reload();
  await click(p, 'series:0');
  await nav(p, 'books');
  await click(p, 'more:1');
  await click(p, 'detach');
  await submit(p);
  await expect(p.locator('tbody tr')).toHaveCount(2);
  await nav(p, 'settings');
  await click(p, 'delete');
  await submit(p);
  await expect(p.locator('[data-volume]')).toHaveCount(3);
});
