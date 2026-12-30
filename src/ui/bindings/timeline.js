import { createEvent } from '../../domain/models.js';
import { sortByOrder } from '../../core/utils.js';
import { linkCharacterToEvent, removeRelationship } from '../../narrative/relations.js';
import { isoDateToDisplay, displayDateToIso } from '../../core/date-format.js';
import { rerenderRightPanelChrome } from './shared.js';

export function bindTimelineView({ app, book, main, redraw }) {
  const chronology = main.querySelector('[data-chronology]');
  chronology.onclick = async () => {
    const { showChronology } = await import('../chronology.js');
    if (chronology.isConnected) showChronology(app, book, main, redraw);
  };
  if (!book.events) book.events = [];
  main.querySelector('[data-add-ev]')?.addEventListener('click', () => {
    const last = book.events.reduce((max, event) => Math.max(max, event.sortKey), -1);
    const ev = createEvent({ title: 'Nuevo evento', sortKey: last + 1 });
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
      const label = ev.dateLabel || '';
      dateIn.value = displayDateToIso(label) || (/^\d{4}-\d{2}-\d{2}$/.test(label) ? label : '');
      const legacy = main.querySelector('[data-ev-label]');
      const freeDate = main.querySelector('[data-story-label]');
      freeDate.value = dateIn.value ? '' : label;
      freeDate.oninput = () => {
        ev.dateLabel = freeDate.value.trim();
        dateIn.value = '';
        legacy.hidden = true;
        app.persist();
      };
      if (label && !dateIn.value) {
        legacy.hidden = false;
        legacy.querySelector('span').textContent = label;
        legacy.querySelector('button').onclick = () => {
          ev.dateLabel = '';
          freeDate.value = '';
          legacy.hidden = true;
          app.persist();
        };
      }
      const fields = [
        ['title', 'title'],
        ['body', 'content'],
        ['sort', 'sortKey'],
        ['date', 'dateLabel'],
      ];
      for (const [key, property] of fields) {
        const field = main.querySelector(`[data-ev-${key}]`);
        field.addEventListener('input', () => {
          if (key === 'sort') {
            const order = parseInt(field.value, 10);
            if (!Number.isNaN(order)) ev.sortKey = order;
          } else if (key === 'date') {
            ev.dateLabel = isoDateToDisplay(field.value);
            freeDate.value = '';
            legacy.hidden = true;
          } else {
            ev[property] = field.value;
          }
          app.persist();
        });
      }
      main.querySelector('[data-save-ev]')?.addEventListener('click', () => {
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
