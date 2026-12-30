import { uuid } from '../core/utils.js';

export const knowledgeActions = { learn: 'Descubre', use: 'Usa la información' };
const text = (value) => (typeof value === 'string' ? value : '');

function normalizeRecords(items, actions) {
  return items
    .filter((r) => typeof r?.title === 'string')
    .map((r) => ({
      id: text(r.id) || uuid(),
      title: r.title,
      description: text(r.description),
      entries: (Array.isArray(r.entries) ? r.entries : [])
        .filter((e) => e && typeof e.sceneId === 'string' && Object.hasOwn(actions, e.action))
        .map((e) => ({
          id: text(e.id) || uuid(),
          sceneId: e.sceneId,
          action: e.action,
          personId: text(e.personId),
        })),
    }));
}

export function storyRecords(raw) {
  return Array.isArray(raw.knowledgeFacts)
    ? { knowledgeFacts: normalizeRecords(raw.knowledgeFacts, knowledgeActions) }
    : {};
}
