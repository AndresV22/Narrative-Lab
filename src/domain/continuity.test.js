import { expect, it } from 'vitest';
import { buildExportPayload, parseAndValidate } from './import-export-workspace.js';

export function roundTrip(book) {
  const result = parseAndValidate({ schemaVersion: 7, books: [book] });
  expect(result.ok).toBe(true);
  return buildExportPayload(result.workspace).books[0];
}

it('conserva fechas libres, texto y relaciones anteriores junto con los nuevos campos opcionales', () => {
  const scene = {
    id: 's',
    storyDate: 'Primer invierno',
    content: '<p>El puente</p>',
    placeId: 'l',
    povId: 'c',
  };
  const book = roundTrip({
    chapters: [{ scenes: [scene] }],
    relationships: [
      {
        id: 'r',
        type: 'character_scene',
        from: { kind: 'character', id: 'c' },
        to: { kind: 'scene', id: 's' },
      },
    ],
  });
  expect(book.chapters[0].scenes[0]).toMatchObject(scene);
  const fields = {
    storyTime: '23:00',
    endTime: '01:00',
    endDate: 'Día 2',
    eventIds: ['e'],
    temporalType: 'flashback',
  };
  Object.assign(book.chapters[0].scenes[0], fields);
  const copy = roundTrip(book);
  expect(copy.chapters[0].scenes[0]).toMatchObject({ ...scene, ...fields });
  expect(copy.relationships).toEqual(book.relationships);
});

it('conserva el calendario ficticio y descarta meses inválidos sin tocar la fecha original', () => {
  const storyCalendar = { name: 'Era', months: [{ name: 'Bruma', days: 40 }] };
  expect(roundTrip({ storyCalendar }).storyCalendar).toEqual(storyCalendar);
  expect(
    roundTrip({ storyCalendar: { name: 'Era', months: [null] } }).storyCalendar
  ).toBeUndefined();
});

it('las reglas son opcionales y se conservan por libro', () => {
  expect(roundTrip({}).continuityRules).toBeUndefined();
  const continuityRules = { disabled: ['death', 'travel'], minutes: 30 };
  expect(roundTrip({ continuityRules }).continuityRules).toEqual(continuityRules);
});

it('conserva el historial de conocimiento al reexportar el esquema 7', () => {
  const b = roundTrip({ name: 'Antes', chapters: [{ title: 'Isla' }] });
  expect(b.knowledgeFacts).toBeUndefined();
  const knowledgeFacts = [
    {
      id: 'k',
      title: 'El mapa',
      description: 'Norte',
      entries: [{ id: 'e', action: 'learn', personId: 'p', sceneId: 's' }],
    },
  ];
  expect(roundTrip({ ...b, knowledgeFacts })).toMatchObject({ name: 'Antes', knowledgeFacts });
});

it('conserva objetos y transferencias sin traer imágenes remotas del respaldo', () => {
  const item = {
    id: 'i',
    title: 'Llave',
    description: 'Hierro',
    state: 'intact',
    ownerId: 'a',
    placeId: 'l',
    imageDataUrl: 'data:image/png;base64,AAAA',
    entries: [{ id: 'r', sceneId: 's', action: 'transfer', personId: 'p', placeId: 'x' }],
  };
  const b = roundTrip({
    storyObjects: [item, { ...item, id: 'j', imageDataUrl: 'https://example.org/img.png' }],
  });
  expect(b.storyObjects[0]).toEqual(item);
  expect(b.storyObjects[1].imageDataUrl).toBe('');
  expect(roundTrip({}).storyObjects).toBeUndefined();
});
