import { createEvent } from '../../domain/models.js';
import { normalizeSearch, sortByOrder } from '../../core/utils.js';
import { linkCharacterToEvent, removeRelationship } from '../../narrative/relations.js';
import { isoDateToDisplay, displayDateToIso } from '../../core/date-format.js';
import { rerenderRightPanelChrome } from './shared.js';

import { showToast } from '../toast.js';

export function bindTimelineView({ app, book, main, redraw }) {
  function focusEvent() {
    const title = main.querySelector('[data-ev-title]');
    title?.focus({ preventScroll: true });
    title?.select();
    title?.scrollIntoView({ block: 'center' });
  }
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
    focusEvent();
    rerenderRightPanelChrome(app);
  });
  main.querySelectorAll('[data-timeline-ev]').forEach((el) => {
    const id = el.getAttribute('data-timeline-ev');
    if (!id) return;
    el.tabIndex = 0;
    el.setAttribute('role', 'button');
    el.onkeydown = event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        el.click();
      }
    };
    el.addEventListener('click', () => {
      app.state.timelineEventId = id;
      redraw();
      focusEvent();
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
      const card = [...main.querySelectorAll('[data-timeline-ev]')].find(el => el.dataset.timelineEv === ev.id);
      const form = main.querySelector('[data-event-form]');
      if (card && form) card.after(form);
      const hour = main.querySelector('[data-hour]');
      const until = main.querySelector('[data-until]');
      const stop = main.querySelector('[data-stop]');
      for (const input of [hour, until, stop]) input.oninput = saveInterval;
      const dateIn = /** @type {HTMLInputElement|null} */ (
        main.querySelector(`[data-ev-date="${ev.id}"]`)
      );
      function checkInterval() {
        const sameDay = !until.value || until.value === dateIn.value;
        const invalid = (until.value && dateIn.value && until.value < dateIn.value) ||
          (sameDay && hour.value && stop.value && stop.value < hour.value);
        main.querySelector('[data-invalid-period]').hidden = !invalid;
        return !invalid;
      }
      // Conservar el último intervalo válido mientras se corrigen ambos extremos.
      function saveInterval() {
        if (!checkInterval()) return;
        // Los respaldos anteriores guardan la única fecha disponible en dateLabel.
        const civil = isoDateToDisplay(dateIn.value);
        ev.dateLabel = civil || freeDate.value.trim();
        ev.narrativeDate = civil ? freeDate.value.trim() : '';
        ev.startTime = hour.value;
        ev.endDate = until.value;
        ev.endTime = stop.value;
        app.persist();
      }
      const label = ev.dateLabel || '';
      dateIn.value = displayDateToIso(label) || (/^\d{4}-\d{2}-\d{2}$/.test(label) ? label : '');
      const freeDate = main.querySelector('[data-story-label]');
      const clearDate = main.querySelector('[data-clear-story-label]');
      freeDate.value = ev.narrativeDate || (dateIn.value ? '' : label);
      clearDate.hidden = !freeDate.value;
      checkInterval();
      freeDate.oninput = () => {
        clearDate.hidden = !freeDate.value;
        saveInterval();
      };
      clearDate.onclick = () => {
        freeDate.value = '';
        freeDate.oninput();
        freeDate.focus();
      };
      dateIn.oninput = saveInterval;
      const fields = [
        ['title', 'title'],
        ['body', 'content'],
        ['sort', 'sortKey'],
      ];
      for (const [key, property] of fields) {
        const field = main.querySelector(`[data-ev-${key}]`);
        field.addEventListener('input', () => {
          if (key === 'sort') {
            const order = parseInt(field.value, 10);
            if (!Number.isNaN(order)) ev.sortKey = order;
          } else {
            ev[property] = field.value;
          }
          app.persist();
        });
      }
      main.querySelector('[data-save-ev]')?.addEventListener('click', () => {
        if (!checkInterval()) return;
        app.state.timelineEventId = null;
        app.persist();
        app.refresh();
        const saved = [...main.querySelectorAll('[data-timeline-ev]')].find(el => el.dataset.timelineEv === ev.id);
        if (saved) {
          saved.focus({ preventScroll: true });
          saved.scrollIntoView({ block: 'nearest' });
        }
        showToast('Evento guardado');
      });
      main.querySelector(`[data-del-ev="${ev.id}"]`)?.addEventListener('click', () => {
        app.deleteEventById(ev.id);
      });
      const filter = main.querySelector('[data-filter-person]');
      const choices = [...main.querySelectorAll('[data-person]')];
      const update = () => {
        const q = normalizeSearch(filter.value.trim());
        const outside = [];
        let count = 0;
        let visible = 0;
        for (const box of choices) {
          const label = box.parentElement;
          const name = label.textContent.trim();
          label.hidden = !normalizeSearch(name).includes(q);
          if (!label.hidden) visible++;
          if (box.checked) {
            count++;
            if (label.hidden) outside.push(name);
          }
        }
        main.querySelector('[data-person-count]').textContent =
          (choices.length && !visible ? 'Sin coincidencias. ' : '') +
          (count === 1 ? '1 seleccionado' : count + ' seleccionados') +
          (outside.length ? ' · Fuera del filtro: ' + outside.join(', ') : '');
        main.querySelector('[data-ev-link-char]').disabled = !count;
      };
      filter.oninput = update;
      choices.forEach(box => box.onchange = update);
      update();
      main.querySelector(`[data-ev-link-char="${ev.id}"]`)?.addEventListener('click', () => {
        const checked = main.querySelectorAll('[data-person]:checked');
        if (!checked.length || !checkInterval()) return;
        for (const input of checked) linkCharacterToEvent(book, input.value, ev.id);
        app.persist();
        redraw();
      });
      main.querySelectorAll('[data-ev-unlink-char]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (!checkInterval()) return;
          const rid = btn.getAttribute('data-ev-unlink-char');
          if (rid) removeRelationship(book, rid);
          app.persist();
          redraw();
        });
      });
    }
  }
}
