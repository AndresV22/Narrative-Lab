export const defaultStates = [
  ['pending', 'Pendiente', '#89919d'],
  ['planned', 'Planificado', '#5796dc'],
  ['writing', 'En escritura', '#dfa13e'],
  ['draft', 'Borrador terminado', '#ac87de'],
  ['review', 'En revisión', '#e27943'],
  ['done', 'Terminado', '#49976b'],
  ['discarded', 'Descartado', '#d36161'],
].map(([id, name, color]) => ({ id, name, color, complete: id === 'done' }));

export const statesOf = (book) => (book.writingStates?.length ? book.writingStates : defaultStates);
export const stateOf = (book, item) =>
  statesOf(book).find((s) => s.id === item.stateId) || statesOf(book)[0];

export function normalizeStates(states) {
  if (!Array.isArray(states)) return {};
  const valid = states
    .filter(
      (s) =>
        typeof s?.id === 'string' &&
        s.id &&
        typeof s.name === 'string' &&
        s.name.trim() &&
        /^#[\da-f]{6}$/i.test(s.color)
    )
    .map(({ id, name, color, complete }) => ({ id, name, color, complete: complete === true }));
  return valid.length ? { writingStates: valid } : {};
}

export function planFields(raw) {
  const fields = {};
  for (const key of [
    'stateId',
    'summary',
    'objective',
    'conflict',
    'outcome',
    'povId',
    'placeId',
    'storyDate',
    'storyTime',
    'endDate',
    'endTime',
    'temporalType',
    'emotion',
    'tags',
    'privateNotes',
  ]) {
    if (typeof raw[key] === 'string') fields[key] = raw[key];
  }
  if (raw.excluded === true) fields.excluded = true;
  if (Number.isInteger(raw.tension) && raw.tension >= 1 && raw.tension <= 10)
    fields.tension = raw.tension;
  if (Array.isArray(raw.eventIds))
    fields.eventIds = raw.eventIds.filter((id) => typeof id === 'string');
  if (Array.isArray(raw.plotIds))
    fields.plotIds = raw.plotIds.filter((id) => typeof id === 'string');
  if (Array.isArray(raw.bookmarks))
    fields.bookmarks = raw.bookmarks.filter(
      (mark) =>
        typeof mark?.label === 'string' && Number.isSafeInteger(mark.offset) && mark.offset >= 0
    );
  return fields;
}

export function progress(book, chapters) {
  const items = chapters.flatMap((ch) => (ch.scenes.length ? ch.scenes : [ch]));
  const done = items.filter((item) => stateOf(book, item).complete).length;
  return {
    done,
    total: items.length,
    percent: items.length ? Math.round((100 * done) / items.length) : 0,
  };
}
