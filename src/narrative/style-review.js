import { catalog, family } from './style-catalog.js';
import { profile } from '../domain/style-review.js';

const words = (s) => [...s.matchAll(/[\p{L}\p{M}]+/gu)];
const lower = (s) => s.normalize('NFC').toLowerCase();
const common =
  'el la los las un una unos unas al del a ante bajo cabe con contra de desde durante en entre hacia hasta mediante para por según sin so sobre tras versus vía que como pero este esta';
export function exceptions(book, p, dictionary) {
  const names = p.names
    ? [
        ...book.characters.flatMap((c) => [
          c.name,
          c.paternalSurname,
          c.maternalSurname,
          c.nicknames,
        ]),
        ...book.places.map((l) => l.name),
      ]
    : [];
  return new Set(
    words(
      [p.ignored, p.common ? common : '', ...names, ...(p.dictionary ? dictionary : [])].join(' ')
    ).map((m) => lower(m[0]))
  );
}

// Conserva desplazamientos de texto del editor, sin contar separadores visuales entre bloques.
export function paragraphs(root) {
  const result = [];
  let start = 0,
    text = '';
  function flush() {
    if (text.trim()) result.push({ start, text });
    start += text.length;
    text = '';
  }
  function visit(node) {
    if (node.nodeType === 3) {
      text += node.data;
      return;
    }
    const block = /^(P|DIV|LI|H[1-6]|BR|BLOCKQUOTE|PRE)$/.test(node.nodeName);
    if (block) flush();
    node.childNodes.forEach(visit);
    if (block) flush();
  }
  visit(root);
  flush();
  return result;
}

const segmenter = new Intl.Segmenter('es', { granularity: 'sentence' });
export function analyze(
  rows,
  p = profile(),
  skip = exceptions({ characters: [], places: [] }, p, []),
  session = {},
  item
) {
  const findings = [],
    positions = (session.positions ??= new Map()),
    seen = new Map();
  const custom = new Set(
    p.custom
      .split(/\n/)
      .map((s) => lower(s.trim()))
      .filter(Boolean)
  );
  const fillers = p.categories.flatMap((k) =>
    Object.hasOwn(catalog, k) ? catalog[k].slice(1) : []
  );
  const expressions = new Map();
  for (const phrase of [...fillers, ...custom]) {
    const first = lower(words(phrase)[0]?.[0] || '');
    if (!first) continue;
    if (!expressions.has(first)) expressions.set(first, new Set());
    expressions.get(first).add(phrase);
  }
  let index = session.index || 0,
    previous = '',
    run = 0;
  for (const { text, start } of rows) {
    const tokens = words(text);
    function add(rule, at, size, detail, fix) {
      if (p.disabled.includes(rule)) return;
      const left = text.slice(Math.max(0, at - 32), at),
        right = text.slice(at + size, at + size + 40);
      const sample = text.slice(at, at + Math.min(size, 200));
      const signature = JSON.stringify([rule, left, text.slice(at, at + size), right, detail]);
      const occurrence = seen.get(signature) || 0;
      seen.set(signature, occurrence + 1);
      findings.push({
        rule,
        start: start + at,
        size,
        left: text.slice(Math.max(0, at - 70), at),
        sample,
        right: text.slice(at + size, at + size + 85),
        detail,
        fix,
        key: signature + ':' + occurrence,
      });
    }
    if (tokens.length > p.paragraph)
      add('paragraph', 0, text.length, tokens.length + ' palabras en este párrafo.');
    for (const { segment, index: at } of segmenter.segment(text)) {
      const parts = words(segment);
      if (!parts.length) continue;
      if (parts.length > p.sentence)
        add('sentence', at, segment.length, parts.length + ' palabras en esta oración.');
      const opening = lower(parts[0][0]);
      run = opening === previous ? run + 1 : 1;
      previous = opening;
      if (run >= p.opening)
        add(
          'opening',
          at + parts[0].index,
          opening.length,
          run + ' oraciones seguidas empiezan igual.'
        );
    }
    function record(key, rule, threshold, distance, token, size, label) {
      if (p.disabled.includes(rule)) return;
      const group = positions.get(key) || { recent: [] };
      positions.set(key, group);
      const recent = group.recent;
      while (recent.length && index - recent[0].index >= distance) recent.shift();
      if (!recent.length) group.matches = null;
      const at = token.index;
      const match = {
        index,
        item,
        start: start + at,
        size,
        left: text.slice(Math.max(0, at - 70), at),
        sample: text.slice(at, at + size),
        right: text.slice(at + size, at + size + 85),
      };
      recent.push(match);
      if (recent.length < threshold) return;
      if (group.matches && group.matches.at(-1) === recent.at(-2)) {
        group.matches.push(match);
      } else {
        add(rule, at, size, label + ' · ' + threshold + ' apariciones.');
        group.matches = recent.slice();
        findings.at(-1).matches = group.matches;
      }
      if (recent.length > 1) recent.shift();
    }
    for (let i = 0; i < tokens.length; i++, index++) {
      const token = tokens[i],
        w = lower(token[0]);
      if (w.length >= p.length && !skip.has(w)) {
        record(
          'word:' + (p.families ? family(w) : w),
          'repeat',
          p.count,
          p.window,
          token,
          token[0].length,
          'Palabra repetida'
        );
      }
      const third = tokens[i + 2];
      if (third) {
        const phrase = text.slice(token.index, third.index + third[0].length);
        if (
          /^\p{L}+\s+\p{L}+\s+\p{L}+$/u.test(phrase) &&
          tokens.slice(i, i + 3).some((t) => !skip.has(lower(t[0])))
        )
          record(
            'phrase:' + lower(phrase).replace(/\s+/g, ' '),
            'repeat',
            p.phrase,
            p.window,
            token,
            phrase.length,
            'Expresión repetida'
          );
      }
      if (
        w.length > 5 &&
        w.endsWith('mente') &&
        !['demente', 'clemente', 'vehemente', 'inclemente'].includes(w)
      )
        record(
          'mente',
          'adverb',
          p.adverb,
          p.adverbWindow,
          token,
          token[0].length,
          'Posible concentración en ' + p.adverbWindow + ' palabras'
        );
      for (const phrase of expressions.get(w) || []) {
        const end = token.index + phrase.length;
        if (lower(text.slice(token.index, end)) !== phrase || /[\p{L}\p{M}]/u.test(text[end] || ''))
          continue;
        if (custom.has(phrase))
          add('custom', token.index, phrase.length, 'Expresión de tu lista personal.');
        else
          record(
            'f:' + phrase,
            'filler',
            p.filler,
            p.fillerWindow,
            token,
            phrase.length,
            'Posible muletilla'
          );
      }
    }
    const dash = /^\s*([-–])(?=\s*\p{L})/u.exec(text);
    if (dash)
      add(
        'dialogue',
        text.indexOf(dash[1]),
        1,
        '¿Es diálogo? Comprueba si corresponde una raya (—).'
      );
    if (/^\s*—/.test(text)) {
      for (const m of text.matchAll(/\.\s+—(?:dijo|preguntó|respondió|murmuró)(?!\p{L})/gu))
        add(
          'dialogue',
          m.index,
          m[0].length,
          'Si el inciso introduce un verbo de habla, revisa el punto antes de la raya.'
        );
      for (const m of text.matchAll(
        /— +(?=\p{L})|\S—(?=(?:dijo|preguntó|respondió|murmuró)(?!\p{L}))|—(?:Dijo|Preguntó|Respondió|Murmuró)(?!\p{L})|— +[.,;:]/gu
      ))
        add(
          'dialogue',
          m.index,
          m[0].length,
          'Revisa el espacio junto a la raya y la minúscula del verbo de habla.'
        );
    }
    for (const m of text.matchAll(
      /(?<=\S)[ \u00a0]{2,}(?=\S)|(?<=\S) +(?=[,.;:!?])|[,;:]{2,}|[!?]{2,}|\.{4,}|(?<!\.)\.\.(?!\.)/gu
    )) {
      const spaces = !m[0].trim();
      add(
        'spacing',
        m.index,
        m[0].length,
        spaces ? 'Espacio sobrante.' : 'Comprueba el signo repetido.',
        spaces ? (/^[,.;:!?]/.test(text[m.index + m[0].length]) ? '' : ' ') : undefined
      );
    }
    if (
      (text.match(/"/g) || []).length % 2 ||
      (text.match(/«/g) || []).length !== (text.match(/»/g) || []).length ||
      (text.match(/“/g) || []).length !== (text.match(/”/g) || []).length
    )
      add('spacing', 0, text.length, 'Comprueba la apertura y el cierre de comillas.');
  }
  session.index = index;
  return findings.sort((a, b) => a.start - b.start);
}
