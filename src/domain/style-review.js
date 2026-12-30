export const rules = {
  repeat: 'Repeticiones cercanas',
  filler: 'Muletillas',
  adverb: 'Adverbios en -mente',
  sentence: 'Oraciones largas',
  paragraph: 'Párrafos extensos',
  dialogue: 'Diálogos',
  spacing: 'Tipografía',
  opening: 'Inicios similares',
  custom: 'Expresiones personales',
};
export const limits = {
  window: ['Distancia en palabras', 150, 2],
  count: ['Repeticiones mínimas', 3, 2],
  length: ['Letras mínimas', 4, 1],
  sentence: ['Máximo por oración', 40, 1],
  paragraph: ['Máximo por párrafo', 180, 1],
  phrase: ['Repeticiones de frases de 3 palabras', 2, 2],
  adverbWindow: ['Ventana de adverbios', 150, 2],
  fillerWindow: ['Ventana de muletillas', 500, 2],
  adverb: ['Adverbios por ventana', 3, 2],
  opening: ['Inicios seguidos', 3, 2],
  filler: ['Usos de una muletilla por ventana', 3, 1],
};
export const exclusions = {
  names: 'Personajes y lugares',
  dictionary: 'Diccionario personal',
  common: 'Artículos y preposiciones',
};
const str = (v) => (typeof v === 'string' ? v : '');
export function profile(raw = {}) {
  const p = {
    name: str(raw?.name).trim() || 'Narrativa general',
    families: raw?.families === true,
    categories: Array.isArray(raw?.categories)
      ? raw.categories.filter((k) => typeof k === 'string')
      : ['time', 'vague', 'intense', 'redundant'],
    custom: str(raw?.custom),
    ignored: str(raw?.ignored),
    disabled: Object.keys(rules).filter(
      (k) => Array.isArray(raw?.disabled) && raw.disabled.includes(k)
    ),
  };
  for (const [k, [, value, min]] of Object.entries(limits))
    p[k] = Number.isSafeInteger(raw?.[k]) && raw[k] >= min ? raw[k] : value;
  for (const k of Object.keys(exclusions)) p[k] = raw?.[k] !== false;
  return p;
}
export const presets = [
  profile(),
  profile({ name: 'Infantil', sentence: 20, paragraph: 80, window: 80, count: 4, opening: 4 }),
  profile({ name: 'Juvenil', sentence: 30, paragraph: 120, window: 120 }),
  profile({ name: 'Literaria', sentence: 55, paragraph: 250, window: 180, adverb: 4 }),
  profile({ name: 'Thriller', sentence: 30, paragraph: 120, window: 120 }),
];
export function reviewSettings(raw) {
  const profiles =
    Array.isArray(raw?.profiles) && raw.profiles.length
      ? raw.profiles.filter(Boolean).map(profile)
      : [];
  const active = Number.isInteger(raw?.active) && profiles[raw.active] ? raw.active : 0;
  for (const base of presets)
    if (!profiles.some((p) => p.name === base.name)) profiles.push(profile(base));
  return {
    profiles,
    active,
    decisions: Array.isArray(raw?.decisions)
      ? raw.decisions.filter(
          (d) => typeof d?.key === 'string' && ['ignore', 'intent'].includes(d.action)
        )
      : [],
  };
}
