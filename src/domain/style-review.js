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
  window: ['Distancia en palabras', 100, 2],
  count: ['Repeticiones mínimas', 3, 2],
  length: ['Letras mínimas', 4, 1],
  sentence: ['Máximo por oración', 35, 1],
  paragraph: ['Máximo por párrafo', 150, 1],
  adverb: ['Adverbios en 100 palabras', 3, 2],
  opening: ['Inicios seguidos', 3, 2],
  filler: ['Usos de una muletilla por fragmento', 2, 1],
};
export const exclusions = {
  names: 'Personajes y lugares',
  dictionary: 'Diccionario personal',
  common: 'Artículos y preposiciones',
};
const str = (v) => (typeof v === 'string' ? v : '');
export function profile(raw = {}) {
  const p = {
    name: str(raw?.name).trim() || 'General',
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
export function reviewSettings(raw) {
  const profiles =
    Array.isArray(raw?.profiles) && raw.profiles.length ? raw.profiles.map(profile) : [profile()];
  return {
    profiles,
    active: Number.isInteger(raw?.active) && profiles[raw.active] ? raw.active : 0,
    decisions: Array.isArray(raw?.decisions)
      ? raw.decisions.filter(
          (d) => typeof d?.key === 'string' && ['ignore', 'intent'].includes(d.action)
        )
      : [],
  };
}
