import { normalizePublication, normalizeExportHistory } from './publication.js';
import { normalizePlan } from './writing-plan.js';
import { reviewSettings } from './style-review.js';
import { storyRecords } from './story-records.js';
import { continuitySettings } from './continuity-settings.js';
import { validCalendar } from './story-calendar.js';
import { planFields, normalizeStates } from './planning.js';
/**
 * Esquema de datos y validación — Narrative Lab
 */

import { normalizeCharacterRole } from './character-roles.js';
import { uuid, deepClone, stripHtml, sortByOrder } from '../core/utils.js';

import { validateSeries, localCharacter, localEvent, schemaFor } from './series.js';
import {validateUniverses} from './saga.js';
import {validateWorlds,hasWorld,populated} from './world/model.js'
export const SCHEMA_VERSION = 11;

/** @typedef {{ kind: string, id: string }} EntityRef */

/**
 * @returns {import('../core/types.js').Scene}
 */
export function createScene(overrides = {}) {
  return {
    id: uuid(),
    title: 'Nueva escena',
    order: 0,
    content: '',
    ...overrides,
  };
}

/**
 * @returns {import('../core/types.js').Chapter}
 */
export function createChapter(overrides = {}) {
  return {
    id: uuid(),
    title: 'Capítulo sin título',
    order: 0,
    chapterGoal: '',
    content: '',
    scenes: [],
    ...overrides,
  };
}

/**
 * @returns {import('../core/types.js').Character}
 */
export function createCharacter(overrides = {}) {
  return {
    id: uuid(),
    name: '',
    paternalSurname: '',
    maternalSurname: '',
    nicknames: '',
    likes: '',
    dislikes: '',
    birthPlace: '',
    birthDate: '',
    deathDate: '',
    role: 'secundario',
    age: '',
    description: '',
    personality: '',
    goals: '',
    conflicts: '',
    narrativeArc: '',
    imageDataUrl: '',
    ...overrides,
  };
}

/**
 * @returns {import('../core/types.js').BookEvent}
 */
export function createEvent(overrides = {}) {
  return {
    id: uuid(),
    title: '',
    dateLabel: '',
    narrativeDate: '',
    startTime: '',
    endDate: '',
    endTime: '',
    sortKey: 0,
    content: '',
    ...overrides,
  };
}

/**
 * @returns {import('../core/types.js').NoteItem}
 */
export function createNote(overrides = {}) {
  return {
    id: uuid(),
    title: 'Nota',
    content: '',
    ...overrides,
  };
}

/**
 * Bloque de contenido extra (material adicional del libro).
 * @returns {import('../core/types.js').ExtraBlock}
 */
export function createExtraBlock(overrides = {}) {
  return {
    id: uuid(),
    title: 'Extra',
    content: '',
    ...overrides,
  };
}

/**
 * Regla de mundo (contenido enriquecido).
 * @returns {import('../core/types.js').WorldRule}
 */
export function createWorldRule(overrides = {}) {
  return {
    id: uuid(),
    title: 'Nueva regla',
    content: '',
    ...overrides,
  };
}

/**
 * Acto narrativo: agrupa capítulos por id.
 * @returns {import('../core/types.js').Act}
 */
export function createAct(overrides = {}) {
  return {
    id: uuid(),
    title: 'Nuevo acto',
    description: '',
    order: 0,
    chapterIds: [],
    ...overrides,
  };
}

/**
 * @returns {import('../core/types.js').PlotMilestone}
 */
export function createPlotMilestone(overrides = {}) {
  return {
    id: uuid(),
    title: '',
    order: 0,
    completed: false,
    ...overrides,
  };
}

/**
 * @returns {import('../core/types.js').Plot}
 */
export function createPlot(overrides = {}) {
  return {
    id: uuid(),
    title: 'Nueva trama',
    description: '',
    plotKind: 'secundaria',
    narrativeGoal: '',
    mainConflict: '',
    status: 'no_iniciada',
    progressPercent: 0,
    milestones: [],
    ...overrides,
  };
}

/**
 * @returns {import('../core/types.js').Place}
 */
export function createPlace(overrides = {}) {
  return {
    id: uuid(),
    name: '',
    description: '',
    placeKind: 'otro',
    ...overrides,
  };
}

/**
 * @returns {import('../core/types.js').Relationship}
 */
export function createRelationship(type, from, to, overrides = {}) {
  return {
    id: uuid(),
    type,
    from: { kind: from.kind, id: from.id },
    to: { kind: to.kind, id: to.id },
    ...overrides,
  };
}

/**
 * @returns {import('../core/types.js').Highlight}
 */
export function createHighlight(bookId, sourceKind, sourceId, excerpt, overrides = {}) {
  return {
    id: uuid(),
    bookId,
    sourceKind,
    sourceId,
    excerpt,
    createdAt: new Date().toISOString(),
    ...overrides,
  };
}

/**
 * Comentario en el editor (texto en HTML + metadatos).
 * @param {string} bookId
 * @param {string} sourceKind
 * @param {string} sourceId
 * @param {string} body
 * @param {Record<string, unknown>} [overrides]
 * @returns {import('../core/types.js').EditorComment}
 */
export function createEditorComment(bookId, sourceKind, sourceId, body, overrides = {}) {
  const now = new Date().toISOString();
  return {
    id: uuid(),
    bookId,
    sourceKind,
    sourceId,
    body: String(body || ''),
    createdAt: now,
    updatedAt: now,
    chapterId: '',
    ...overrides,
  };
}

/**
 * @returns {import('../core/types.js').Snapshot}
 */
export function createSnapshot(label, bookPayload, overrides = {}) {
  return {
    id: uuid(),
    label: label || 'Snapshot',
    createdAt: new Date().toISOString(),
    payload: deepClone(Object.fromEntries(Object.entries(bookPayload).filter(([key]) => key !== 'writingPlan' && key !== 'exportHistory'))),
    ...overrides,
  };
}

/**
 * @returns {import('../core/types.js').KanbanTask}
 */
export function createKanbanTask(overrides = {}) {
  return {
    id: uuid(),
    title: 'Nueva tarea',
    description: '',
    startDate: '',
    dueDate: '',
    backgroundColor: '',
    ...overrides,
  };
}

/**
 * @returns {import('../core/types.js').KanbanColumn}
 */
export function createKanbanColumn(overrides = {}) {
  return {
    id: uuid(),
    title: 'Columna',
    order: 0,
    tasks: [],
    ...overrides,
  };
}

/**
 * Tablero con columnas Por hacer / Haciendo / Terminadas.
 * @returns {import('../core/types.js').KanbanBoard}
 */
export function createKanbanBoard(overrides = {}) {
  return {
    id: uuid(),
    name: 'Nuevo tablero',
    createdAt: new Date().toISOString(),
    columns: [
      createKanbanColumn({ title: 'Por hacer', order: 0 }),
      createKanbanColumn({ title: 'Haciendo', order: 1 }),
      createKanbanColumn({ title: 'Terminadas', order: 2 }),
    ],
    ...overrides,
  };
}

/**
 * Libro vacío con estructura por defecto.
 * @returns {import('../core/types.js').Book}
 */
export function createEmptyBook(overrides = {}) {
  const createdAt = new Date().toISOString();
  return {
    id: uuid(),
    name: 'Sin título',
    author: '',
    createdAt,
    date: createdAt.slice(0, 10),
    category: '',
    narratorType: 'Tercera persona',
    status: 'Borrador',
    synopsis: '',
    historicalContext: '',
    worldRules: '',
    rules: [],
    coverImageDataUrl: '',
    prologue: '',
    epilogue: '',
    extras: '',
    extraBlocks: [],
    acts: [],
    wordGoal: 50000,
    chapters: [],
    characters: [],
    events: [],
    relationships: [],
    highlights: [],
    readingBookmarks: [],
    editorComments: [],
    snapshots: [],
    notes: [],
    kanbanBoards: [],
    plots: [],
    places: [],
    ...overrides,
  };
}

/**
 * @returns {import('../core/types.js').AuthorProfile}
 */
export function createEmptyAuthorProfile(overrides = {}) {
  return {
    name: '',
    birthDate: '',
    bio: '',
    imageDataUrl: '',
    ...overrides,
  };
}

/**
 * @returns {import('../core/types.js').Workspace}
 */
export function createEmptyWorkspace() {
  return {
    schemaVersion: SCHEMA_VERSION,
    series: [],
    authorProfile: createEmptyAuthorProfile(),
    books: [],
  };
}

/**
 * @param {unknown} raw
 * @returns {import('../core/types.js').KanbanTask}
 */
function normalizeKanbanTask(raw) {
  const t = typeof raw === 'object' && raw !== null ? /** @type {Record<string, unknown>} */ (raw) : {};
  return createKanbanTask({
    id: typeof t.id === 'string' ? t.id : uuid(),
    title: typeof t.title === 'string' ? t.title : 'Tarea',
    description: typeof t.description === 'string' ? t.description : '',
    startDate: typeof t.startDate === 'string' ? t.startDate : '',
    dueDate: typeof t.dueDate === 'string' ? t.dueDate : '',
    backgroundColor: typeof t.backgroundColor === 'string' ? t.backgroundColor : '',
  });
}

/**
 * @param {unknown} raw
 * @returns {import('../core/types.js').KanbanColumn}
 */
function normalizeKanbanColumn(raw) {
  const c = typeof raw === 'object' && raw !== null ? /** @type {Record<string, unknown>} */ (raw) : {};
  const tasks = Array.isArray(c.tasks) ? c.tasks.map(normalizeKanbanTask) : [];
  return createKanbanColumn({
    id: typeof c.id === 'string' ? c.id : uuid(),
    title: typeof c.title === 'string' ? c.title : 'Columna',
    order: typeof c.order === 'number' && !Number.isNaN(c.order) ? c.order : 0,
    tasks,
  });
}

/**
 * @param {unknown} raw
 * @returns {import('../core/types.js').KanbanBoard}
 */
function normalizeKanbanBoard(raw) {
  const kb = typeof raw === 'object' && raw !== null ? /** @type {Record<string, unknown>} */ (raw) : {};
  let columns = Array.isArray(kb.columns) ? kb.columns.map(normalizeKanbanColumn) : [];
  columns = sortByOrder(columns, 'order');
  columns.forEach((col, i) => {
    col.order = i;
  });
  return {
    id: typeof kb.id === 'string' ? kb.id : uuid(),
    name: typeof kb.name === 'string' ? kb.name : 'Tablero',
    createdAt: typeof kb.createdAt === 'string' ? kb.createdAt : new Date().toISOString(),
    columns,
  };
}

/**
 * Asegura que un objeto parcial cumple campos mínimos de libro.
 * @param {unknown} raw
 * @returns {import('../core/types.js').Book}
 */
export function normalizeBook(raw) {
  const b = typeof raw === 'object' && raw !== null ? /** @type {Record<string, unknown>} */ (raw) : {};
  const legacyDate = typeof b.date === 'string' ? b.date : new Date().toISOString().slice(0, 10);
  const createdAt =
    typeof b.createdAt === 'string' && b.createdAt.trim() ? b.createdAt : `${legacyDate}T12:00:00.000Z`;
  const book = createEmptyBook({
    id: typeof b.id === 'string' ? b.id : uuid(),
    name: typeof b.name === 'string' ? b.name : 'Sin título',
    author: typeof b.author === 'string' ? b.author : '',
    createdAt,
    date: createdAt.slice(0, 10),
    category: typeof b.category === 'string' ? b.category : '',
    narratorType: typeof b.narratorType === 'string' ? b.narratorType : 'Tercera persona',
    status: typeof b.status === 'string' ? b.status : 'Borrador',
    synopsis: typeof b.synopsis === 'string' ? b.synopsis : '',
    historicalContext: typeof b.historicalContext === 'string' ? b.historicalContext : '',
    rules: (() => {
      const wrLegacy = typeof b.worldRules === 'string' ? b.worldRules : '';
      let arr = Array.isArray(b.rules) ? b.rules.map(normalizeWorldRule) : [];
      if (arr.length === 0 && stripHtml(wrLegacy).trim()) {
        arr = [createWorldRule({ title: 'Reglas del mundo', content: wrLegacy })];
      }
      return arr;
    })(),
    worldRules: '',
    coverImageDataUrl: typeof b.coverImageDataUrl === 'string' ? b.coverImageDataUrl : '',
    prologue: typeof b.prologue === 'string' ? b.prologue : '',
    epilogue: typeof b.epilogue === 'string' ? b.epilogue : '',
    extras: typeof b.extras === 'string' ? b.extras : '',
    wordGoal: typeof b.wordGoal === 'number' && !Number.isNaN(b.wordGoal) ? b.wordGoal : 50000,
    extraBlocks: (() => {
      let blocks = Array.isArray(b.extraBlocks) ? b.extraBlocks.map(normalizeExtraBlock) : [];
      if (blocks.length === 0 && typeof b.extras === 'string' && stripHtml(b.extras).trim()) {
        blocks = [createExtraBlock({ title: 'General', content: b.extras })];
      }
      return blocks;
    })(),
    acts: Array.isArray(b.acts) ? b.acts.map(normalizeAct) : [],
    ...(b.world!==undefined?{world:deepClone(b.world)}:{}),
    ...normalizeStates(b.writingStates),
    ...storyRecords(b),
    ...(b.exportHistory ? { exportHistory: normalizeExportHistory(b.exportHistory) } : {}),
    ...(b.publication ? { publication: normalizePublication(b.publication,b) } : {}),
    ...(b.writingPlan ? { writingPlan: normalizePlan(b.writingPlan) } : {}),
    ...(b.styleReview ? { styleReview: reviewSettings(b.styleReview) } : {}),
    ...(b.continuityRules ? { continuityRules: continuitySettings(b.continuityRules) } : {}),
    ...(validCalendar(b.storyCalendar) ? { storyCalendar: b.storyCalendar } : {}),
    ...(Array.isArray(b.continuityDecisions) ? {
      continuityDecisions: b.continuityDecisions.filter(d =>
        typeof d?.key === 'string' && typeof d.signature === 'string' &&
        typeof d.reason === 'string' && typeof d.message === 'string'
      )
    } : {}),
    ...(Array.isArray(b.sceneBank) ? { sceneBank: b.sceneBank.filter(entry => entry?.scene?.id).map(entry => ({
      scene: normalizeScene(entry.scene), chapterId: String(entry.chapterId || ''),
      links: Array.isArray(entry.links) ? entry.links.map(normalizeRelationship) : [],
    })) } : {}),
    chapters: Array.isArray(b.chapters) ? b.chapters.map(normalizeChapter) : [],
    characters: Array.isArray(b.characters) ? b.characters.map(normalizeCharacter) : [],
    events: Array.isArray(b.events) ? b.events.map(normalizeEvent) : [],
    relationships: Array.isArray(b.relationships) ? b.relationships.map(normalizeRelationship) : [],
    highlights: Array.isArray(b.highlights) ? b.highlights.map(normalizeHighlight) : [],
    readingBookmarks: Array.isArray(b.readingBookmarks) ? b.readingBookmarks.filter(row => row && Number.isInteger(row.offset) && row.offset >= 0) : [],
    editorComments: Array.isArray(b.editorComments) ? b.editorComments.map(normalizeEditorComment) : [],
    snapshots: Array.isArray(b.snapshots) ? b.snapshots.map(normalizeSnapshot) : [],
    notes: Array.isArray(b.notes) ? b.notes.map(normalizeNote) : [],
    kanbanBoards: Array.isArray(b.kanbanBoards) ? b.kanbanBoards.map(normalizeKanbanBoard) : [],
    plots: Array.isArray(b.plots) ? b.plots.map(normalizePlot) : [],
    places: Array.isArray(b.places) ? b.places.map(normalizePlace) : [],
  });
  return book;
}

/**
 * @param {unknown} raw
 * @returns {import('../core/types.js').EditorComment}
 */
function normalizeEditorComment(raw) {
  const c = typeof raw === 'object' && raw !== null ? /** @type {Record<string, unknown>} */ (raw) : {};
  const now = new Date().toISOString();
  /** @type {Record<string, unknown>} */
  const o = {
    id: typeof c.id === 'string' ? c.id : uuid(),
    createdAt: typeof c.createdAt === 'string' ? c.createdAt : now,
    chapterId: typeof c.chapterId === 'string' ? c.chapterId : '',
  };
  if (c.resolved === true) o.resolved = true;
  if (typeof c.updatedAt === 'string' && c.updatedAt) o.updatedAt = c.updatedAt;
  return createEditorComment(
    String(c.bookId || ''),
    String(c.sourceKind || 'chapter'),
    String(c.sourceId || ''),
    String(c.body || ''),
    o
  );
}

/**
 * @param {unknown} raw
 */
function normalizeExtraBlock(raw) {
  const x = typeof raw === 'object' && raw !== null ? /** @type {Record<string, unknown>} */ (raw) : {};
  return createExtraBlock({
    id: typeof x.id === 'string' ? x.id : uuid(),
    title: typeof x.title === 'string' ? x.title : 'Extra',
    content: typeof x.content === 'string' ? x.content : '',
  });
}

/**
 * @param {unknown} raw
 */
function normalizeWorldRule(raw) {
  const x = typeof raw === 'object' && raw !== null ? /** @type {Record<string, unknown>} */ (raw) : {};
  return createWorldRule({
    id: typeof x.id === 'string' ? x.id : uuid(),
    title: typeof x.title === 'string' ? x.title : 'Regla',
    content: typeof x.content === 'string' ? x.content : '',
  });
}

/**
 * @param {unknown} raw
 */
function normalizeAct(raw) {
  const a = typeof raw === 'object' && raw !== null ? /** @type {Record<string, unknown>} */ (raw) : {};
  return createAct({
    id: typeof a.id === 'string' ? a.id : uuid(),
    title: typeof a.title === 'string' ? a.title : 'Acto',
    description: typeof a.description === 'string' ? a.description : '',
    order: typeof a.order === 'number' ? a.order : 0,
    chapterIds: Array.isArray(a.chapterIds) ? a.chapterIds.map(String) : [],
  });
}

/**
 * @param {unknown} raw
 */
function normalizeChapter(raw) {
  const c = typeof raw === 'object' && raw !== null ? /** @type {Record<string, unknown>} */ (raw) : {};
  return createChapter({
    ...planFields(c),
    id: typeof c.id === 'string' ? c.id : uuid(),
    title: typeof c.title === 'string' ? c.title : 'Capítulo',
    order: typeof c.order === 'number' ? c.order : 0,
    chapterGoal: typeof c.chapterGoal === 'string' ? c.chapterGoal : '',
    content: typeof c.content === 'string' ? c.content : '',
    scenes: Array.isArray(c.scenes) ? c.scenes.map(normalizeScene) : [],
  });
}

/**
 * @param {unknown} raw
 */
function normalizeScene(raw) {
  const s = typeof raw === 'object' && raw !== null ? /** @type {Record<string, unknown>} */ (raw) : {};
  return createScene({
    ...planFields(s),
    id: typeof s.id === 'string' ? s.id : uuid(),
    title: typeof s.title === 'string' ? s.title : 'Escena',
    order: typeof s.order === 'number' ? s.order : 0,
    content: typeof s.content === 'string' ? s.content : '',
    ...(Array.isArray(s.versions) ? {versions:s.versions.filter(v=>typeof v?.title==='string' && typeof v.content==='string' && Number.isFinite(v.date)).slice(0,20)} : {}),
  });
}

/**
 * @param {unknown} raw
 */
function str(x, key) {
  const v = x[key];
  return typeof v === 'string' ? v : '';
}

function normalizeCharacter(raw) {
  const x = typeof raw === 'object' && raw !== null ? /** @type {Record<string, unknown>} */ (raw) : {};
  return createCharacter({
    id: typeof x.id === 'string' ? x.id : uuid(),
    ...Object.fromEntries(localCharacter.filter(k=>typeof x[k]==='string').map(k=>[k,x[k]])),
    name: str(x, 'name'),
    paternalSurname: str(x, 'paternalSurname'),
    maternalSurname: str(x, 'maternalSurname'),
    nicknames: str(x, 'nicknames'),
    likes: str(x, 'likes'),
    dislikes: str(x, 'dislikes'),
    birthPlace: str(x, 'birthPlace'),
    birthDate: str(x, 'birthDate'),
    deathDate: str(x, 'deathDate'),
    role: normalizeCharacterRole(typeof x.role === 'string' ? x.role : ''),
    age: typeof x.age === 'string' ? x.age : String(x.age ?? ''),
    description: str(x, 'description'),
    personality: str(x, 'personality'),
    goals: str(x, 'goals'),
    conflicts: str(x, 'conflicts'),
    narrativeArc: str(x, 'narrativeArc'),
    imageDataUrl: str(x, 'imageDataUrl'),
  });
}

/**
 * @param {unknown} raw
 */
function normalizeEvent(raw) {
  const e = typeof raw === 'object' && raw !== null ? /** @type {Record<string, unknown>} */ (raw) : {};
  return createEvent({
    id: typeof e.id === 'string' ? e.id : uuid(),
    ...Object.fromEntries(localEvent.filter(k=>k.endsWith('Ids')?Array.isArray(e[k])&&e[k].every(v=>typeof v==='string'):typeof e[k]==='string').map(k=>[k,e[k]])),
    title: typeof e.title === 'string' ? e.title : '',
    narrativeDate: typeof e.narrativeDate === 'string' ? e.narrativeDate : '',
    startTime: typeof e.startTime === 'string' ? e.startTime : '',
    endDate: typeof e.endDate === 'string' ? e.endDate : '',
    endTime: typeof e.endTime === 'string' ? e.endTime : '',
    dateLabel: typeof e.dateLabel === 'string' ? e.dateLabel : '',
    sortKey: typeof e.sortKey === 'number' ? e.sortKey : 0,
    content: typeof e.content === 'string' ? e.content : '',
  });
}

/**
 * @param {unknown} raw
 */
function normalizeRelationship(raw) {
  const r = typeof raw === 'object' && raw !== null ? /** @type {Record<string, unknown>} */ (raw) : {};
  const from = r.from && typeof r.from === 'object' ? /** @type {Record<string, unknown>} */ (r.from) : {};
  const to = r.to && typeof r.to === 'object' ? /** @type {Record<string, unknown>} */ (r.to) : {};
  const metaRaw = r.meta && typeof r.meta === 'object' && r.meta !== null ? /** @type {Record<string, unknown>} */ (r.meta) : {};
  const meta = {
    ...metaRaw,
    role: typeof metaRaw.role === 'string' ? metaRaw.role : '',
  };
  return createRelationship(
    typeof r.type === 'string' ? r.type : 'character_chapter',
    { kind: String(from.kind || 'character'), id: String(from.id || '') },
    { kind: String(to.kind || 'chapter'), id: String(to.id || '') },
    {
      id: typeof r.id === 'string' ? r.id : uuid(),
      description: typeof r.description === 'string' ? r.description : '',
      disabled: r.disabled === true,
      meta,
    }
  );
}

/**
 * @param {unknown} raw
 */
function normalizeHighlight(raw) {
  const h = typeof raw === 'object' && raw !== null ? /** @type {Record<string, unknown>} */ (raw) : {};
  return createHighlight(
    String(h.bookId || ''),
    String(h.sourceKind || 'chapter'),
    String(h.sourceId || ''),
    String(h.excerpt || ''),
    {
      id: typeof h.id === 'string' ? h.id : uuid(),
      createdAt: typeof h.createdAt === 'string' ? h.createdAt : new Date().toISOString(),
      description: typeof h.description === 'string' ? h.description : '',
      characterId: typeof h.characterId === 'string' ? h.characterId : '',
      chapterId: typeof h.chapterId === 'string' ? h.chapterId : '',
    }
  );
}

/**
 * @param {unknown} raw
 */
function normalizeSnapshot(raw) {
  const s = typeof raw === 'object' && raw !== null ? /** @type {Record<string, unknown>} */ (raw) : {};
  return createSnapshot(
    typeof s.label === 'string' ? s.label : 'Snapshot',
    s.payload ? normalizeBook(s.payload) : createEmptyBook(),
    {
      id: typeof s.id === 'string' ? s.id : uuid(),
      createdAt: typeof s.createdAt === 'string' ? s.createdAt : new Date().toISOString(),
    }
  );
}

/**
 * @param {unknown} raw
 */
function normalizeNote(raw) {
  const n = typeof raw === 'object' && raw !== null ? /** @type {Record<string, unknown>} */ (raw) : {};
  return createNote({
    id: typeof n.id === 'string' ? n.id : uuid(),
    title: typeof n.title === 'string' ? n.title : 'Nota',
    content: typeof n.content === 'string' ? n.content : '',
  });
}

/**
 * @param {unknown} raw
 * @returns {import('../core/types.js').PlotMilestone}
 */
function normalizePlotMilestone(raw) {
  const m = typeof raw === 'object' && raw !== null ? /** @type {Record<string, unknown>} */ (raw) : {};
  return createPlotMilestone({
    id: typeof m.id === 'string' ? m.id : uuid(),
    title: typeof m.title === 'string' ? m.title : '',
    order: typeof m.order === 'number' && !Number.isNaN(m.order) ? m.order : 0,
    completed: m.completed === true,
  });
}

const PLOT_KINDS = new Set(['principal', 'secundaria', 'subtrama']);
const PLOT_STATUSES = new Set(['no_iniciada', 'en_desarrollo', 'resuelta']);
const PLACE_KINDS = new Set(['ciudad', 'pueblo', 'pais', 'region', 'otro']);

/**
 * @param {unknown} raw
 * @returns {import('../core/types.js').Plot}
 */
function normalizePlot(raw) {
  const p = typeof raw === 'object' && raw !== null ? /** @type {Record<string, unknown>} */ (raw) : {};
  const plotKind =
    typeof p.plotKind === 'string' && PLOT_KINDS.has(p.plotKind)
      ? /** @type {'principal'|'secundaria'|'subtrama'} */ (p.plotKind)
      : 'secundaria';
  const status =
    typeof p.status === 'string' && PLOT_STATUSES.has(p.status)
      ? /** @type {'no_iniciada'|'en_desarrollo'|'resuelta'} */ (p.status)
      : 'no_iniciada';
  let progressPercent = typeof p.progressPercent === 'number' && !Number.isNaN(p.progressPercent) ? p.progressPercent : 0;
  progressPercent = Math.max(0, Math.min(100, Math.round(progressPercent)));
  const milestones = Array.isArray(p.milestones) ? p.milestones.map(normalizePlotMilestone) : [];
  milestones.sort((a, b) => a.order - b.order);
  return createPlot({
    id: typeof p.id === 'string' ? p.id : uuid(),
    title: typeof p.title === 'string' ? p.title : 'Nueva trama',
    description: typeof p.description === 'string' ? p.description : '',
    plotKind,
    narrativeGoal: typeof p.narrativeGoal === 'string' ? p.narrativeGoal : '',
    mainConflict: typeof p.mainConflict === 'string' ? p.mainConflict : '',
    status,
    progressPercent,
    milestones,
  });
}

/**
 * @param {unknown} raw
 * @returns {import('../core/types.js').Place}
 */
function normalizePlace(raw) {
  const pl = typeof raw === 'object' && raw !== null ? /** @type {Record<string, unknown>} */ (raw) : {};
  const placeKind =
    typeof pl.placeKind === 'string' && PLACE_KINDS.has(pl.placeKind)
      ? /** @type {'ciudad'|'pueblo'|'pais'|'region'|'otro'} */ (pl.placeKind)
      : 'otro';
  return createPlace({
    id: typeof pl.id === 'string' ? pl.id : uuid(),
    name: typeof pl.name === 'string' ? pl.name : '',
    description: typeof pl.description === 'string' ? pl.description : '',
    placeKind,
  });
}

/**
 * Valida y normaliza workspace importado.
 * @param {unknown} raw
 * @returns {{ ok: true, workspace: import('../core/types.js').Workspace } | { ok: false, error: string }}
 */
export function validateWorkspace(raw) {
  try {
    const o = typeof raw === 'object' && raw !== null ? /** @type {Record<string, unknown>} */ (raw) : null;
    if (!o) return { ok: false, error: 'JSON inválido: no es un objeto' };
    if (!('books' in o)) {
      return { ok: false, error: 'El archivo no contiene «books». ¿Es un export de Rinconcito narrativo?' };
    }
    if (!Array.isArray(o.books)) {
      return { ok: false, error: '«books» debe ser un array de libros.' };
    }
    if (o.books.length > 500) {
      return { ok: false, error: 'Demasiados libros en un solo archivo (máx. 500). Divide el archivo o revisa el JSON.' };
    }
    const ver = typeof o.schemaVersion === 'number' ? o.schemaVersion : SCHEMA_VERSION;
    if (ver > SCHEMA_VERSION) {
      return { ok: false, error: `Versión de esquema no soportada (${ver}). Actualiza Rinconcito narrativo.` };
    }
    const books = o.books.map(normalizeBook);
    if (ver<8 && o.series?.length) throw new Error('Las series requieren el esquema 8.');
    if((o.universes!==undefined||o.series?.some(s=>s.saga!==undefined))&&![9,10,11].includes(o.schemaVersion))throw new Error('La planificación y los universos requieren el esquema 9.');
    const series=validateSeries(o.series??[],books);
    if ((books.some(hasWorld)||series.some(s=>populated(s.world)))&&![10,11].includes(o.schemaVersion))throw Error('La enciclopedia requiere el esquema 10.')
    if(schemaFor(books,series)===11&&o.schemaVersion!==11)throw Error('El atlas requiere el esquema 11.')
    validateWorlds(books,series);
    const universes=validateUniverses(o.universes??[],series,books);
    const apRaw = o.authorProfile && typeof o.authorProfile === 'object' ? o.authorProfile : null;
    const authorProfile = normalizeAuthorProfile(apRaw);
    return {
      ok: true,
      workspace: {
        schemaVersion: books.length || ver < 8 || series.length ? schemaFor(books, series,universes) : SCHEMA_VERSION,
        ...(universes.length?{universes}:{}),
        series,
        authorProfile,
        books,
      },
    };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Error al validar' };
  }
}

/**
 * Migra workspace antiguo si hiciera falta (placeholder).
 * @param {import('../core/types.js').Workspace} ws
 * @returns {import('../core/types.js').Workspace}
 */
/**
 * @param {unknown} raw
 * @returns {import('../core/types.js').AuthorProfile}
 */
function normalizeAuthorProfile(raw) {
  const p = raw && typeof raw === 'object' ? /** @type {Record<string, unknown>} */ (raw) : {};
  return createEmptyAuthorProfile({
    name: typeof p.name === 'string' ? p.name : '',
    birthDate: typeof p.birthDate === 'string' ? p.birthDate : '',
    bio: typeof p.bio === 'string' ? p.bio : '',
    imageDataUrl: typeof p.imageDataUrl === 'string' ? p.imageDataUrl : '',
  });
}

/**
 * Migra workspace antiguo si hiciera falta.
 * @param {import('../core/types.js').Workspace} ws
 * @returns {import('../core/types.js').Workspace}
 */
export function migrateWorkspace(ws) {
  if(ws.schemaVersion>SCHEMA_VERSION)throw Error('Esta biblioteca requiere una versión más reciente de Rinconcito.');
  const books = (ws.books || []).map((bk) => normalizeBook(bk));
  const authorProfile = normalizeAuthorProfile(ws.authorProfile);
  validateWorlds(books,ws.series||[])
  return { ...ws, schemaVersion: SCHEMA_VERSION, authorProfile, books, series: ws.series??[] };
}
