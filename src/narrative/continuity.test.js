import { it, expect } from 'vitest';
import { normalizeBook } from '../domain/models.js';
import { linkCharacterToScene } from './relations.js';
import { continuity } from './continuity.js';
import { storyDay, lifeAt } from './story-time.js';

function story() {
  const book = normalizeBook({
    characters: [{ id: 'p', name: 'Ana', birthDate: '01/07/2000', deathDate: '01/07/2030' }],
    places: [
      { id: 'x', name: 'Isla' },
      { id: 'y', name: 'Puerto' },
    ],
    events: [{ id: 'e', dateLabel: '2026-01-02', title: 'Llegada' }],
    chapters: [
      {
        id: 'c',
        scenes: [
          { id: 's', storyDate: '01/01/2026', storyTime: '09:00', endTime: '11:00', placeId: 'x' },
          { id: 't', storyDate: '2026-01-01', storyTime: '10:00', placeId: 'y' },
        ],
      },
    ],
  });
  for (const id of ['s', 't']) linkCharacterToScene(book, 'p', 'c', id);
  return book;
}
const codes = (b) => continuity(b).map((i) => i.code);
it('identifica dos ubicaciones simultáneas, pero no inventa horarios ni presencias', () => {
  const b = story();
  expect(codes(b)).toEqual(['overlap']);
  const [, t] = b.chapters[0].scenes;
  t.storyTime = '';
  expect(codes(b)).toEqual([]);
  t.storyTime = '09:00';
  expect(codes(b)).toEqual(['overlap']);
  b.relationships.pop();
  t.povId = 'p';
  expect(codes(b)).toEqual([]);
});
it('contrasta nacimiento, muerte, orden, fechas de eventos y rangos', () => {
  const b = story();
  const [s, t] = b.chapters[0].scenes;
  s.storyDate = 'Día 1';
  s.eventIds = ['e'];
  t.storyDate = 'Invierno';
  expect(codes(b)).toEqual([]);
  s.storyDate = '02/07/2030';
  t.storyDate = '01/01/1995';
  t.endTime = '08:00';
  expect(codes(b)).toEqual(['event', 'death', 'inverted', 'order', 'birth']);
  t.temporalType = 'flashback';
  expect(codes(b)).not.toContain('order');
  t.temporalType = 'dream';
  expect(codes(b)).not.toContain('birth');
});
it('respeta los cambios de día y los intervalos sin hora final', () => {
  const b = story();
  const [s, t] = b.chapters[0].scenes;
  s.endDate = '02/01/2026';
  s.endTime = '00:20';
  s.eventIds = ['e'];
  t.storyDate = '02/01/2026';
  t.storyTime = '00:10';
  expect(codes(b)).toEqual(['overlap']);
  t.storyTime = '00:21';
  expect(codes(b)).not.toContain('overlap');
  expect(storyDay('31/02/2025')).toBeNull();
  expect(lifeAt(b.characters[0], storyDay('30/06/2025')).age).toBe(24);
});
it('recupera excepciones del JSON y reactiva el aviso si cambia una hora', () => {
  const b = story();
  const [{ key, signature, message }] = continuity(b);
  b.continuityDecisions = [{ key, signature, message, reason: 'Gemelas', intentional: true }];
  const copy = normalizeBook(JSON.parse(JSON.stringify(b)));
  expect(continuity(copy)[0].decision.reason).toBe('Gemelas');
  copy.chapters[0].scenes[1].storyTime = '10:05';
  expect(continuity(copy)[0].decision).toBeNull();
});
it('solo avisa de trayectos inferiores a 15 minutos con salida y llegada conocidas', () => {
  const b = story();
  const [s, t] = b.chapters[0].scenes;
  t.storyTime = '11:14';
  expect(codes(b)).toEqual(['travel']);
  t.storyTime = '11:15';
  expect(codes(b)).toEqual([]);
  s.endTime = '';
  expect(codes(b)).toEqual([]);
});
it('compara días y edades en años ficticios sin mezclarlos con días relativos', () => {
  const calendar = {
    name: 'Mar',
    months: [
      { name: 'Luz', days: 10 },
      { name: 'Mar alto', days: 50 },
    ],
  };
  const day = (t) => storyDay(t, calendar);
  expect(day('1 Luz 12').day - day('50 Mar alto 11').day).toBe(1);
  expect(day('11 Luz 12')).toBeNull();
  expect(lifeAt({ birthDate: '3 Luz 4' }, day('2 Luz 12'), calendar).age).toBe(7);
  expect(lifeAt({ birthDate: 'Día 5000' }, day('2 Luz 12'), calendar).code).toBeUndefined();
});

it('aplica las reglas y el umbral solo al libro configurado', () => {
  const b = story();
  b.continuityRules = { disabled: ['overlap'], minutes: 45 };
  expect(codes(b)).toEqual([]);
  b.chapters[0].scenes[1].storyTime = '11:30';
  expect(codes(b)).toEqual(['travel']);
  expect(codes(story())).toEqual(['overlap']);
});

it('contrasta el conocimiento por personaje y conserva la prioridad de las fechas', () => {
  const b = story();
  const [s, t] = b.chapters[0].scenes;
  const entries = [
    { id: 'a', action: 'use', personId: 'p', sceneId: 's' },
    { id: 'b', action: 'learn', personId: 'p', sceneId: 't' },
  ];
  b.knowledgeFacts = [{ id: 'k', title: 'El mapa', entries }];
  const warning = () => continuity(b).find((i) => i.code === 'knowledge');
  expect(warning().level).toBe('Alta');
  t.storyDate = '30/12/2025';
  expect(warning()).toBeUndefined();
  s.storyDate = '';
  expect(warning().level).toBe('Informativa');
  entries[1].personId = 'other';
  expect(warning()).toBeUndefined();
});

it('enlaza el primer descubrimiento aunque haya otro al día siguiente', () => {
  const b = story();
  const scenes = b.chapters[0].scenes;
  scenes.push({ ...scenes[1], id: 'u', storyDate: '2026-01-02' });
  const entries = [
    { action: 'use', personId: 'p', sceneId: 's' },
    { action: 'learn', personId: 'p', sceneId: 'u' },
    { action: 'learn', personId: 'p', sceneId: 't' },
  ];
  b.knowledgeFacts = [{ id: 'k', title: 'El mapa', entries }];
  const issue = continuity(b).find((i) => i.code === 'knowledge');
  expect(issue.refs.map((r) => r.scene.id)).toEqual(['s', 't']);
});

it('un objeto perdido o destruido necesita recuperarse o repararse antes del uso', () => {
  const b = story();
  const entries = [
    { action: 'use', sceneId: 't', personId: 'p' },
    { action: 'destroyed', sceneId: 's' },
  ];
  b.storyObjects = [{ id: 'key', title: 'Llave', entries }];
  expect(codes(b)).toContain('object');
  entries.splice(1, 0, { action: 'repair', sceneId: 't' });
  expect(codes(b)).toContain('object');
  entries[1].sceneId = 's';
  entries.reverse();
  expect(codes(b)).not.toContain('object');
  entries[0].action = 'lost';
  entries[1].action = 'recover';
  expect(codes(b)).not.toContain('object');
  entries.splice(1, 1);
  b.chapters[0].scenes[0].storyDate = '';
  expect(continuity(b).find((i) => i.code === 'object').level).toBe('Informativa');
});
it('una transferencia cambia el portador y las reglas pueden silenciar el aviso', () => {
  const b = story();
  b.storyObjects = [
    {
      id: 'i',
      title: 'Mapa',
      entries: [
        { action: 'transfer', personId: 'otro', sceneId: 's' },
        { action: 'use', sceneId: 't', personId: 'p' },
      ],
    },
  ];
  expect(codes(b)).toContain('object');
  b.continuityRules = { disabled: ['object'] };
  expect(codes(b)).not.toContain('object');
});
