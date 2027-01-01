import { sortByOrder } from '../core/utils.js';
import { draw } from './reading-content.js';
import { pickDocument } from './work-documents.js';
import { formatCharacterDisplayName } from '../domain/character-display.js';
import { characterRoleLabel } from '../domain/character-roles.js';
import { listRelationships, characterLinkPhraseForViewer } from '../narrative/relations.js';

function text(parent, tag, value) {
  const el = document.createElement(tag);
  el.textContent = value;
  parent.append(el);
  return el;
}

function characterProfile(book, doc, body) {
  const person = doc.item;
  const head = document.createElement('div');
  head.className = 'nl-portrait';
  if (/^data:image\/(jpeg|png|webp|gif);base64,/i.test(person.imageDataUrl)) {
    const img = new Image();
    img.src = person.imageDataUrl;
    img.alt = '';
    head.append(img);
  } else
    text(
      head,
      'b',
      doc
        .title()
        .split(' ')
        .slice(0, 2)
        .map((s) => s[0])
        .join('')
    );
  const heading = document.createElement('div');
  text(heading, 'h3', doc.title());
  text(heading, 'small', characterRoleLabel(person.role));
  head.append(heading);
  body.append(head);
  const links = [];
  for (const rel of listRelationships(book)) {
    if (rel.type !== 'character_character' || ![rel.from.id, rel.to.id].includes(person.id))
      continue;
    const id = person.id === rel.from.id ? rel.to.id : rel.from.id;
    const other = book.characters.find((c) => c.id === id);
    if (other)
      links.push(
        characterLinkPhraseForViewer(person.id, rel, {
          viewerName: doc.title(),
          otherName: formatCharacterDisplayName(other),
        })
      );
  }
  for (const [title, value] of [
    ['Edad', person.age],
    ['Apodos', person.nicknames],
    ['Lugar de nacimiento', person.birthPlace],
    ['Descripción', person.description],
    ['Personalidad', person.personality],
    ['Objetivos', person.goals],
    ['Conflictos', person.conflicts],
    ['Arco narrativo', person.narrativeArc],
    ['Relaciones', links.join('\n')],
  ]) {
    if (!value) continue;
    text(body, 'h4', title);
    text(body, 'p', value);
  }
  if (!body.querySelector('p'))
    text(body, 'p', 'Abre la ficha para añadir su descripción, personalidad y objetivos.');
}

function renderReference(book, doc, body) {
  body.replaceChildren();
  if (doc.kind === 'character') return characterProfile(book, doc, body);
  text(body, 'small', doc.parent?.title || doc.section);
  text(body, 'h3', doc.title());
  function fragment(source) {
    const section = document.createElement('section');
    draw({ source, body: section });
    if (section.textContent.trim()) body.append(section);
  }
  fragment(doc.source());
  if (doc.kind === 'chapter') {
    for (const scene of sortByOrder(doc.item.scenes || [])) {
      text(body, 'h4', scene.title || 'Escena sin título');
      fragment({ read: () => scene.content || '' });
    }
  }
  if (!body.querySelector('section'))
    text(body, 'p', 'Todavía no hay texto. Abre el documento para empezar a escribir.');
}

export function referencePane(app, bar) {
  const pane = bar.closest('[data-workspace]').querySelector('[data-reference]');
  const toggle = bar.querySelector('[data-split]');
  const body = pane.querySelector('article');
  const edit = pane.querySelector('[data-edit-reference]');
  let book, entries, active, reference;
  function show(doc) {
    const top = doc && doc.key === reference?.key ? body.scrollTop : 0;
    reference = doc;
    pane.hidden = !doc || bar.hidden;
    toggle.setAttribute('aria-pressed', String(!pane.hidden));
    if (pane.hidden) {
      body.replaceChildren();
      return;
    }
    edit.textContent = doc.kind === 'character' ? 'Abrir ficha' : 'Abrir documento';
    renderReference(book, doc, body);
    body.scrollTop = top;
  }
  function choose() {
    pickDocument(
      entries.filter((d) => d !== active),
      'Consultar en paralelo',
      (doc) => {
        show(doc);
        body.focus();
      }
    );
  }
  function close() {
    show(null);
    toggle.focus();
  }
  toggle.onclick = () => (pane.hidden ? choose() : close());
  pane.querySelector('[data-choose-reference]').onclick = choose;
  pane.querySelector('[data-close-reference]').onclick = close;
  pane.onkeydown = (e) => {
    if (e.key === 'Escape') close();
  };
  edit.onclick = () => reference.open(app);
  return function sync(current, docs, selected) {
    let next = book === current && reference ? docs.find((d) => d.key === reference.key) : null;
    // Al abrir la referencia en el centro, deja el texto anterior disponible al lado.
    if (next && next === selected) next = docs.find((d) => d.key === active?.key && d !== selected);
    book = current;
    entries = docs;
    active = selected;
    show(next);
  };
}
