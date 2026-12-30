import { test, expect } from '@playwright/test';
async function open(page) {
  const book = {
    id: 'b',
    name: 'Las dos orillas',
    characters: [{ id: 'p', name: 'Ana', birthDate: '01/01/2000' }],
    places: [
      { id: 'x', name: 'Isla' },
      { id: 'y', name: 'Puerto' },
    ],
    plots: [{ id: 'z', title: 'Huida' }],
    events: [{ id: 'e', title: 'La señal', dateLabel: '01/01/2026' }],
    chapters: [
      {
        id: 'c',
        title: 'El viaje',
        scenes: [
          {
            id: 's',
            title: 'El faro',
            storyDate: '01/01/2026',
            storyTime: '09:00',
            endTime: '11:00',
            placeId: 'x',
            plotIds: ['z'],
          },
          {
            id: 't',
            title: 'Los barcos',
            storyDate: '01/01/2026',
            storyTime: '10:00',
            placeId: 'y',
          },
        ],
      },
    ],
    relationships: ['s', 't'].map((id) => ({
      type: 'character_scene',
      id: 'r' + id,
      from: { kind: 'character', id: 'p' },
      to: { kind: 'scene', id },
    })),
  };
  await page.goto('/');
  const files = page.waitForEvent('filechooser');
  await page.click('[data-act=import-ws]');
  await (
    await files
  ).setFiles({
    name: 'libro.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ schemaVersion: 7, books: [book] })),
  });
  await page.click('[data-imp=replace]');
  await page.click('[data-cf-ok]');
  await page.click('[data-open-book=b]');
  await page.click('[data-nav=continuity]');
}
test('compara ambas escenas y corrige la ficha sin salir de Continuidad', async ({ page: p }) => {
  await open(p);
  await expect(p.locator('[data-issue]')).toContainText('Ana figura');
  await p.click('[data-jump="1"]');
  await expect(p.locator('[data-sc-title]')).toHaveValue('Los barcos');
  await p.click('[data-nav=continuity]');
  await p.click('[data-edit-card="0"]');
  await p.fill('[name=endTime]', '09:20');
  await p.check('[name=events]');
  await p.selectOption('[name=temporalType]', 'flashback');
  await p.click('[data-save-card]');
  await expect(p.locator('[data-issue]')).toHaveCount(0);
});
test('justifica, conserva y restaura una excepción', async ({ page: p }) => {
  await open(p);
  await p.click('[data-issue] summary');
  await p.fill('[data-reason]', 'Dos versiones');
  await p.click('[data-decision=intent]');
  await p.click('[data-nav=chapters]');
  await p.click('[data-nav=continuity]');
  await expect(p.locator('[data-issue]')).toHaveCount(0);
  await p.click('[data-history] summary');
  await expect(p.locator('[data-history]')).toContainText('Dos versiones');
  await p.click('[data-restore]');
  await expect(p.locator('[data-issue]')).toHaveCount(1);
});
