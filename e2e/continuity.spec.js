import { readFile } from 'node:fs/promises';
import JSZip from 'jszip';
import { test, expect } from '@playwright/test';
async function open(page, prepare) {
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
  prepare?.(book);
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
test('crea un calendario y contrasta fechas ficticias y eventos', async ({ page: p }) => {
  await open(p);
  await p.click('[data-calendar]');
  await p.fill('[data-calendar-name]', 'Mareas');
  await p.fill('[data-month]', 'Bruma');
  await p.fill('[data-days]', '40');
  await p.click('[data-calendar-save]');
  await p.click('[data-nav=timeline]');
  await p.click('[data-timeline-ev=e]');
  await p.fill('[data-story-label]', '40 Bruma 10');
  await p.click('[data-save-ev]');
  await p.click('[data-nav=continuity]');
  await p.click('[data-edit-card="0"]');
  await p.fill('[name=storyDate]', '39 Bruma 10');
  await p.check('[name=events]');
  await p.click('[data-save-card]');
  await expect(p.locator('[data-issue]')).toContainText('40 Bruma 10');
});
test('cronología agrupa escenas simultáneas y filtra, cambia el zoom y abre el editor', async ({
  page: p,
}) => {
  await open(p);
  await p.click('[data-nav=timeline]');
  await p.click('[data-chronology]');
  const grid = p.locator('.nl-chronology');
  await expect(grid.locator('button')).toHaveCount(3);
  await expect(grid.getByText('↔ Escena simultánea')).toHaveCount(2);
  await expect(grid.locator('div').filter({ hasText: 'El faro' })).toContainText('Los barcos');
  await p.getByLabel('Zoom temporal').selectOption('hour');
  await expect(grid).toContainText('10:00');
  await p.getByLabel('Orden', { exact: true }).selectOption('story');
  await p.getByLabel('Personaje', { exact: true }).selectOption('p');
  await expect(grid.locator('button')).toHaveCount(2);
  await p.getByLabel('Lugar', { exact: true }).selectOption('x');
  await p.getByLabel('Trama', { exact: true }).selectOption('z');
  await expect(grid.locator('button')).toHaveCount(1);
  await grid.locator('button').click();
  await expect(p.locator('[data-sc-title]')).toHaveValue('El faro');
});
test('seguimiento de personaje calcula edad y conserva el borrador de la ficha', async ({
  page: p,
}) => {
  await open(p);
  await p.click('[data-nav=characters]');
  await p.click('[data-open-char=p]');
  await p.fill('[data-f=birthDate]', '02/01/2000');
  await p.click('[data-history-tab]');
  const history = p.locator('[data-trajectory]');
  for (const text of ['El viaje › El faro', 'El viaje › Los barcos', '25 años', 'Isla, Puerto'])
    await expect(history).toContainText(text);
  await p.click('[data-bio]');
  await expect(p.locator('[data-f=birthDate]')).toHaveValue('02/01/2000');
});
test('avisos de escena se recalculan sin desmontar el editor y se pueden desactivar', async ({
  page: p,
}) => {
  await open(p);
  await p.click('[data-jump="0"]');
  await p.click('[data-alerts]');
  await expect(p.locator('.nl-alerts')).toContainText('Ana figura');
  await p.click('[data-card]');
  await p.fill('[name=endTime]', '09:05');
  await p.click('[data-save-card]');
  await expect(p.locator('[data-alerts]')).toHaveText('Continuidad · 0');
  await p.getByText('Desactivar avisos').click();
  await expect(p.locator('[data-alerts]')).toHaveCount(0);
  await p.click('[data-nav=continuity]');
  await expect(p.locator('[data-enable-alerts]')).not.toBeChecked();
  await p.check('[data-enable-alerts]');
});
test('limita la primera carga y mantiene los filtros al mostrar más avisos', async ({
  page: p,
}) => {
  await open(p, (book) => {
    for (let n = 0; n < 30; n++)
      book.chapters[0].scenes.push({
        id: 'i' + n,
        title: 'Viaje ' + n,
        storyDate: 'Día 2',
        endDate: 'Día 1',
      });
  });
  await expect(p.locator('[data-issue]')).toHaveCount(25);
  await p.click('[data-load]');
  await expect(p.locator('[data-issue]')).toHaveCount(31);
  await p.locator('.nl-continuity select').first().selectOption('p');
  await expect(p.locator('[data-issue]')).toHaveCount(1);
  await expect(p.locator('.nl-continuity select').first()).toHaveCSS('padding-right', '32px');
});
test('eliminar un evento desvincula su ficha y retira su aviso', async ({ page: p }) => {
  await open(p, (b) => {
    b.chapters[0].scenes[0].eventIds = ['e'];
    b.events[0].dateLabel = '06/01/2026';
  });
  await p.click('[data-event]');
  await p.click('[data-del-ev]');
  await p.click('[data-cf-ok]');
  await p.click('[data-nav=continuity]');
  await expect(p.locator('[data-issue]')).toHaveCount(1);
  await p.click('[data-edit-card="0"]');
  await expect(p.locator('dialog [name=events]')).toHaveCount(0);
});

test('configura y restablece reglas de continuidad', async ({ page: p }) => {
  await open(p);
  await p.click('[data-rules]');
  await expect(p.getByText(/Desmarcar una regla/)).toBeVisible();
  await expect(p.getByText(/si eliges 15 minutos/)).toBeVisible();
  await p.uncheck('dialog input[value=overlap]');
  await p.click('dialog [data-apply]');
  await expect(p.locator('[data-rules]')).toContainText('1 inactiv');
  await expect(p.locator('[data-issue]')).toHaveCount(0);
  await p.click('[data-rules]');
  await p.click('dialog [data-default]');
  await p.click('dialog [data-apply]');
  await expect(p.locator('[data-issue]')).toHaveCount(1);
});

async function addEntry(p, scene, action, person = 'p') {
  await p.click('[data-add-entry]');
  const row = p.locator('.nl-record-row').last();
  await row.locator('[data-scene-ref]').selectOption(scene);
  await row.locator('[data-action-ref]').selectOption(action);
  await row.locator('[data-person-ref]').selectOption(person);
}

test('conocimiento desde continuidad y edición desde la ficha sin perder el borrador', async ({
  page: p,
}) => {
  await open(p);
  await p.getByRole('button', { name: /Qué sabe cada personaje/ }).click();
  await expect(p.getByText(/si Ana abre la caja/)).toBeVisible();
  await p.fill('[data-record-title]', 'El mapa');
  await addEntry(p, 's', 'use');
  await addEntry(p, 't', 'learn');
  await p.click('[data-save-record]');
  await expect(p.locator('[data-issue]').filter({ hasText: 'El mapa' })).toHaveCount(1);
  await p.locator('[data-edit-card]').first().click();
  await p.fill('[name=summary]', 'Pista');
  await p.click('dialog [data-records=knowledgeFacts]');
  await p.click('[data-record]');
  await p.locator('[data-action-ref]').first().selectOption('learn');
  await p.click('[data-save-record]');
  await expect(p.locator('[name=summary]')).toHaveValue('Pista');
  await p.click('[data-save-card]');
  await expect(p.locator('[data-records=knowledgeFacts]')).toContainText('1');
  await expect(p.locator('[data-issue]').filter({ hasText: 'El mapa' })).toHaveCount(0);
});

test('objeto con imagen e historial advierte del uso tras su destrucción y acepta reparación', async ({
  page: p,
}) => {
  await open(p);
  await p.click('[data-records=storyObjects]');
  await p.fill('[data-record-title]', 'Brújula de cobre');
  await p.locator('[data-picture]').setInputFiles({
    name: 'foto.png',
    mimeType: 'image/png',
    buffer: Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=',
      'base64'
    ),
  });
  await expect(p.locator('[data-preview]')).toBeVisible();
  await addEntry(p, 's', 'destroyed');
  await addEntry(p, 't', 'use');
  await p.click('[data-save-record]');
  await expect(p.locator('[data-issue]').filter({ hasText: 'destruido' })).toHaveCount(1);
  await p.click('[data-records=storyObjects]');
  await expect(p.locator('[data-record]')).toContainText('Destruido');
  await p.click('[data-record]');
  await expect(p.locator('[data-preview]')).toBeVisible();
  await addEntry(p, 's', 'repair');
  await p.click('[data-save-record]');
  await expect(p.locator('[data-issue]').filter({ hasText: 'destruido' })).toHaveCount(0);
  await p.click('[data-records=storyObjects]');
  await expect(p.locator('[data-record]')).toContainText('Intacto · Ana');
});

test('el informe conserva decisiones y contexto en CSV, DOCX e impresión', async ({ page: p }) => {
  await open(p);
  await p.click('[data-issue] summary');
  await p.fill('[data-reason]', 'Dos testimonios');
  await p.click('[data-decision=intent]');
  await p.getByText('Exportar informe', { exact: true }).click();
  const download = async (format) => {
    const pending = p.waitForEvent('download');
    await p.click('[data-report=' + format + ']');
    return readFile(await (await pending).path());
  };
  const csv = (await download('csv')).toString();
  expect(csv).toContain('Dos testimonios');
  expect(csv).toContain('El faro');
  const zip = await JSZip.loadAsync(await download('docx'));
  expect(await zip.file('word/document.xml').async('string')).toContain('Dos testimonios');
  await p.evaluate(() => {
    window.print = () => {
      window.report = document.querySelector('#nl-print-root article').textContent;
    };
  });
  await p.click('[data-report=pdf]');
  expect(await p.evaluate(() => window.report)).toContain('Dos testimonios');
});

test('la ficha no añade usos implícitos ni guarda cambios de objetos al cancelar', async ({
  page: p,
}) => {
  await open(p, (b) => {
    b.storyObjects = [{ id: 'i', title: 'La carta', entries: [] }];
  });
  await p.locator('[data-edit-card]').first().click();
  await p.click('dialog [data-records=storyObjects]');
  await p.click('[data-record]');
  await expect(p.locator('[data-scene-ref]')).toHaveCount(0);
  await p.click('[data-add-entry]');
  await expect(p.locator('[data-scene-ref]')).toHaveValue('s');
  await p.selectOption('[data-action-ref]', 'lost');
  await p.click('[data-save-record]');
  await p.getByRole('dialog', { name: 'Ficha de escena' }).getByLabel('Cerrar').click();
  await p.click('[data-records=storyObjects]');
  await expect(p.locator('[data-record]')).toContainText('0 registros');
});

test('las fichas de objetos y conocimiento caben en una pantalla estrecha', async ({ page: p }) => {
  await open(p);
  await p.setViewportSize({ width: 390, height: 750 });
  for (const key of ['storyObjects', 'knowledgeFacts']) {
    await p.click('[data-records=' + key + ']');
    await p.click('[data-add-entry]');
    const dialog = p.locator('dialog[open]');
    expect(await dialog.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
    await dialog.locator('[aria-label=Cerrar]').click();
  }
});

test('Objetos del autor comparte las fichas con Continuidad', async ({ page: p }) => {
  await open(p);
  await p.click('[data-nav=objects]');
  await expect(p.getByText(/Sigue cada objeto/)).toBeVisible();
  await p.click('[data-create-record]');
  await expect(p.getByRole('dialog').getByText(/Ana pierde la llave/)).toBeVisible();
  await p.fill('[data-record-title]', 'Reloj de arena');
  await p.click('[data-save-record]');
  await p.click('[data-record]');
  await p.fill('[data-record-title]', 'Borrador');
  await p.click('[data-cancel]');
  await expect(p.locator('[data-record]')).toContainText('Reloj de arena');
  await p.click('[data-nav=continuity]');
  await p.click('[data-records=storyObjects]');
  await expect(p.locator('[data-record]')).toContainText('Reloj de arena');
});
