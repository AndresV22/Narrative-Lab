import { uuid } from '../core/utils.js';

export const knowledgeActions = { learn: 'Descubre', use: 'Usa la información' };
export const objectStates = { intact: 'Intacto', lost: 'Perdido', destroyed: 'Destruido' };
export const objectActions = {
  use: 'Uso',
  transfer: 'Entrega a',
  move: 'Traslado',
  lost: 'Pérdida',
  destroyed: 'Destrucción',
  recover: 'Recuperación',
  repair: 'Reparación',
};
export function safePicture(value) {
  return typeof value === 'string' && /^data:image\/(png|jpe?g|webp|gif);base64,/i.test(value)
    ? value
    : '';
}
const text = (value) => (typeof value === 'string' ? value : '');

function normalizeRecords(items, actions) {
  return items
    .filter((r) => typeof r?.title === 'string')
    .map((r) => ({
      id: text(r.id) || uuid(),
      title: r.title,
      description: text(r.description),
      ...(actions === objectActions
        ? {
            state: Object.hasOwn(objectStates, r.state) ? r.state : 'intact',
            ownerId: text(r.ownerId),
            placeId: text(r.placeId),
            imageDataUrl: safePicture(r.imageDataUrl),
          }
        : {}),
      entries: (Array.isArray(r.entries) ? r.entries : [])
        .filter((e) => e && typeof e.sceneId === 'string' && Object.hasOwn(actions, e.action))
        .map((e) => ({
          id: text(e.id) || uuid(),
          sceneId: e.sceneId,
          action: e.action,
          ...(actions === objectActions ? { placeId: text(e.placeId) } : {}),
          personId: text(e.personId),
        })),
    }));
}

export function storyRecords(raw) {
  const fields = {};
  if (Array.isArray(raw.knowledgeFacts))
    fields.knowledgeFacts = normalizeRecords(raw.knowledgeFacts, knowledgeActions);
  if (Array.isArray(raw.storyObjects))
    fields.storyObjects = normalizeRecords(raw.storyObjects, objectActions);
  return fields;
}
