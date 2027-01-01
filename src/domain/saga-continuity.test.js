import { it, expect } from 'vitest';
import { reviewSaga } from './saga-continuity.js';
function sample() {
  const books = [{ id: 'b' }, { id: 'c' }],
    entry = {
      id: 'x',
      kind: 'character',
      common: { name: 'Clara', birthDate: '1962-03-08' },
      rows: [],
    };
  const index = {
    list: [entry],
    byId: new Map([
      ['x', entry],
      ...['a', 'b'].map((id) => [id, { common: { name: id }, kind: 'place' }]),
    ]),
  };
  const plan = {
    slots: books.map((b) => ({ id: b.id, bookId: b.id })),
    reveals: [{ id: 'r', title: 'La clave' }],
    facts: [],
    exceptions: [],
  };
  const review = () => reviewSaga({ s: { equivalences: [] }, books, plan, index });
  function add(predicate, value, time = '21:00') {
    plan.facts.push({
      id: String(plan.facts.length),
      subjectEntryId: 'x',
      at: { slotId: books[plan.facts.length].id },
      predicate,
      date: '12/10/1986',
      time,
      value,
    });
  }
  return { review, add, plan, entry, books };
}
it.each([
  ['state', 'state'],
  ['rule', 'action'],
  ['heldBy', 'heldBy'],
  ['relation', 'relation'],
  ['location', 'location'],
])('contrasta %s solo con hora comparable', (a, b) => {
  const { review, add, plan } = sample();
  add(a, 'a');
  add(b, 'b');
  plan.facts[1].min = '10';
  expect(review().issues).toHaveLength(1);
  plan.facts[0].time = '';
  expect(review().issues).toHaveLength(0);
});
it('reactiva la excepción si cambia la edad declarada', () => {
  const { review, add, plan } = sample();
  add('age', '24');
  expect(review().issues).toHaveLength(0);
  plan.facts[0].value = '26';
  plan.exceptions.push(review().issues[0]);
  expect(review().issues[0].exception).toBeTruthy();
  plan.facts[0].value = '28';
  expect(review().issues[0].exception).toBeUndefined();
});
it('compara conocimiento con el primer aprendizaje y excluye aproximaciones', () => {
  const { review, add, plan } = sample();
  add('learn', 'r');
  add('use', 'r', '20:00');
  expect(review().issues).toHaveLength(1);
  plan.facts[0].precision = 'approximate';
  expect(review().issues).toHaveLength(0);
});
it('señala fechas distintas de un suceso común', () => {
  const { entry, books, review } = sample();
  entry.kind = 'event';
  entry.rows = books.map((book, i) => ({
    book,
    item: { id: 'e', dateLabel: '1' + i + '/03/1986' },
  }));
  expect(review().issues[0].ruleId).toBe('date');
});
it('detecta una presencia simultánea entre libros sin confundir recuerdos', () => {
  const { books, entry } = sample();
  entry.rows = books.map((book, i) => {
    book.chapters = [
      {
        id: 'a',
        title: 'Capítulo',
        scenes: [
          {
            id: 's',
            title: 'Luz',
            povId: 'p',
            placeId: 'l',
            storyDate: '12/10/1986',
            storyTime: '21:00',
            temporalType: i ? 'present' : '',
          },
        ],
      },
    ];
    return { book, item: { id: 'p' } };
  });
  const index = { list: [entry], find: (id) => ({ id, kind: 'place', common: { name: id } }) };
  const ctx = {
    books,
    index,
    s: { equivalences: [] },
    plan: { facts: [], exceptions: [], slots: books.map((b) => ({ bookId: b.id, id: b.id })) },
  };
  expect(reviewSaga(ctx).issues[0].ruleId).toBe('simultaneous');
  books[1].chapters[0].scenes[0].temporalType = 'dream';
  expect(reviewSaga(ctx).issues).toHaveLength(0);
});
