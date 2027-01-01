import { escapeHtml } from '../core/utils.js';
import { profile } from '../domain/publication.js';
import { display, kindNames } from '../domain/catalog.js';
import { timeline } from '../domain/series-time.js';
import { reviewSaga } from '../domain/saga-continuity.js';
import { storyDay } from './story-time.js';
import { buildEdition } from './publication.js';
import { htmlToPlainText } from './export.js';

export const documents = {
  one: 'Libro individual',
  all: 'Volumen conjunto',
  bible: 'Biblia de la serie',
  timeline: 'Cronología',
  report: 'Informe de continuidad',
};
const text = (v) => escapeHtml(String(v || ''));
const paragraphs = (v) =>
  String(v || '')
    .split('\n')
    .map((line) => '<p>' + text(line) + '</p>')
    .join('');
export function sagaDocument(ctx, type, volume, format) {
  const { reader, books, s, plan, index } = ctx;
  if (reader && type === 'report') throw new Error('El informe es privado.');
  const title =
    documents[type] +
    ' · ' +
    (reader ? ctx.audience : type === 'one' ? books[volume]?.name || s.name : s.name);
  const p = {
    ...profile({ name: title, author: reader ? '' : s.author }),
    format,
    titlePage: false,
    toc: false,
    // Las secciones de la saga no necesitan empezar siempre en página impar.
    right: false,
    numbers: 'none',
    sceneTitles: true,
  };
  const sections = [];
  function add(name, content) {
    sections.push({
      title: name,
      html: '<h2>' + text(name) + '</h2>' + paragraphs(content),
      kind: 'chapter',
    });
  }
  if (reader) {
    const entries = reader.entries.filter((e) => {
      const prose = ['scene', 'chapter'].includes(e.kind);
      if (type === 'one') return prose && e.book === volume;
      if (type === 'all') return prose;
      return type === 'timeline' ? e.kind === 'event' : !prose;
    });
    if (type === 'timeline')
      entries.sort(
        (a, b) => (storyDay(a.date)?.day ?? Infinity) - (storyDay(b.date)?.day ?? Infinity)
      );
    else entries.sort((a, b) => a.book - b.book || a.order - b.order);
    for (const e of entries)
      add(
        [type === 'timeline' ? e.date : reader.books[e.book].name, e.title]
          .filter(Boolean)
          .join(' · '),
        e.text
      );
  } else if (type === 'one' || type === 'all') {
    for (const [i, b] of books.entries()) {
      if (type === 'one' && i !== volume) continue;
      const edition = buildEdition(b, p);
      if (edition.issues.some((x) => x.blocking)) continue;
      if (type === 'all')
        sections.push({ kind: 'part', title: b.name, html: '<h2>' + text(b.name) + '</h2>' });
      sections.push(...edition.sections);
    }
  } else if (type === 'bible') {
    if (s.synopsis || plan.premise)
      add('Trama principal', htmlToPlainText(s.synopsis) + '\n' + (plan.premise || ''));
    for (const r of s.rules) add(r.title, htmlToPlainText(r.content));
    for (const e of index.list) {
      const values = Object.values(e.common)
        .filter(Boolean)
        .map((v) => htmlToPlainText(String(v)));
      const links = index.edges
        .filter((x) => x.a === e || x.b === e)
        .map((x) => x.name + ' · ' + display(x.a === e ? x.b : x.a));
      add(kindNames[e.kind] + ' · ' + display(e), [...values, ...links].join('\n'));
    }
  } else if (type === 'timeline') {
    for (const r of timeline(s, index, books))
      add(
        [r.ev.dateLabel, r.ev.startTime, r.ev.title].filter(Boolean).join(' · '),
        [
          r.group.startsWith('fiction') ? 'Sin equivalencia · ' + r.calendar.name : '',
          r.source?.book.name,
          htmlToPlainText(r.ev.content),
        ]
          .filter(Boolean)
          .join('\n')
      );
  } else {
    const { issues, unknown } = reviewSaga(ctx);
    add('Resumen', issues.length + ' avisos · ' + unknown.length + ' hechos sin datos suficientes');
    for (const r of issues)
      add(
        r.title,
        [
          r.message,
          ...r.pair.map((x) =>
            [x.book.name, x.detail, x.value, x.note].filter(Boolean).join(' · ')
          ),
          r.exception ? 'Excepción · ' + r.exception.reason : 'Por revisar',
        ].join('\n')
      );
  }
  sections.forEach((x, i) => (x.id = 'pub-' + i));
  return { p, edition: { sections, issues: [], count: sections.length } };
}
