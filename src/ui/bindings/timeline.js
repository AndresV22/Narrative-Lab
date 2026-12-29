import { createEvent } from '../../domain/models.js';
import { sortByOrder } from '../../core/utils.js';
import { linkCharacterToEvent, removeRelationship } from '../../narrative/relations.js';
import { isoDateToDisplay, displayDateToIso } from '../../core/date-format.js';
import { rerenderRightPanelChrome } from './shared.js';

export function bindTimelineView({ app, book, main, redraw }) {
  if (!book.events) book.events = [];
  main.querySelector('[data-add-ev]')?.addEventListener('click', () => {
    const ev = createEvent({ title: 'Nuevo evento', sortKey: book.events.length });
    book.events.push(ev);
    app.state.timelineEventId = ev.id;
    app.persist();
    redraw();
    rerenderRightPanelChrome(app);
  });
  main.querySelectorAll('[data-timeline-ev]').forEach((el) => {
    const id = el.getAttribute('data-timeline-ev');
    if (!id) return;
    el.addEventListener('click', () => {
      app.state.timelineEventId = id;
      redraw();
    });
    el.addEventListener('dragstart', (e) => {
      const dt = /** @type {DataTransfer} */ (e.dataTransfer);
      if (dt) {
        dt.setData('text/plain', id);
        dt.effectAllowed = 'move';
      }
    });
    el.addEventListener('dragover', (e) => {
      e.preventDefault();
      const dt = /** @type {DataTransfer} */ (e.dataTransfer);
      if (dt) dt.dropEffect = 'move';
    });
    el.addEventListener('drop', (e) => {
      e.preventDefault();
      const fromId = e.dataTransfer?.getData('text/plain');
      const toId = id;
      if (!fromId || fromId === toId) return;
      const evs = sortByOrder((book.events || []).slice(), 'sortKey');
      const fromIdx = evs.findIndex((x) => x.id === fromId);
      const toIdx = evs.findIndex((x) => x.id === toId);
      if (fromIdx < 0 || toIdx < 0) return;
      const [moved] = evs.splice(fromIdx, 1);
      evs.splice(toIdx, 0, moved);
      evs.forEach((ev, i) => {
        ev.sortKey = i;
      });
      book.events = evs;
      app.persist();
      redraw();
      rerenderRightPanelChrome(app);
    });
  });
  const selId = app.state.timelineEventId;
  if (selId) {
    const ev = book.events.find((e) => e.id === selId);
    if (ev) {
      const dateIn = /** @type {HTMLInputElement|null} */ (
        main.querySelector(`[data-ev-date="${ev.id}"]`)
      );
      if (dateIn) {
        const iso = displayDateToIso(ev.dateLabel || '');
        dateIn.value = iso || '';
      }
      main.querySelector(`[data-save-ev="${ev.id}"]`)?.addEventListener('click', () => {
        ev.title = /** @type {HTMLInputElement} */ (
          main.querySelector(`[data-ev-title="${ev.id}"]`)
        ).value;
        const dateEl = /** @type {HTMLInputElement} */ (
          main.querySelector(`[data-ev-date="${ev.id}"]`)
        );
        const raw = dateEl?.value || '';
        ev.dateLabel = raw ? isoDateToDisplay(raw) : '';
        const sk = parseInt(
          String(
            /** @type {HTMLInputElement} */ (main.querySelector(`[data-ev-sort="${ev.id}"]`)).value
          ),
          10
        );
        ev.sortKey = Number.isNaN(sk) ? ev.sortKey : sk;
        ev.content = /** @type {HTMLTextAreaElement} */ (
          main.querySelector(`[data-ev-body="${ev.id}"]`)
        ).value;
        app.state.timelineEventId = null;
        app.persist();
        app.refresh();
      });
      main.querySelector(`[data-del-ev="${ev.id}"]`)?.addEventListener('click', () => {
        app.deleteEventById(ev.id);
      });
      main.querySelector(`[data-ev-link-char="${ev.id}"]`)?.addEventListener('click', () => {
        const sel = /** @type {HTMLSelectElement|null} */ (
          main.querySelector(`[data-ev-pick-char="${ev.id}"]`)
        );
        const cid = sel?.value;
        if (!cid) return;
        linkCharacterToEvent(book, cid, ev.id);
        app.persist();
        redraw();
      });
      main.querySelectorAll('[data-ev-unlink-char]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const rid = btn.getAttribute('data-ev-unlink-char');
          if (rid) removeRelationship(book, rid);
          app.persist();
          redraw();
        });
      });
    }
  }
}
