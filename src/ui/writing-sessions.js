import { timerFields, bindTimerFields, followTimer, timerText } from './writing-timer.js';
import { uuid } from '../core/utils.js';
import { activities, localDay, planOf } from '../domain/writing-plan.js';
import { panel } from './manuscript-tools.js';
import { esc, options } from './planning.js';
import { dayLabel, numberInput } from './writing-controls.js';
const duration = (ms) => Math.floor(ms / 60000) + ' min ' + Math.floor((ms / 1000) % 60) + ' s';
const source = { manual: 'Anotada', clock: 'Iniciada a mano', auto: 'Automática' };

function editSession(book, commit, session, start) {
  const title = start ? 'Iniciar sesión' : session ? 'Editar sesión' : 'Anotar sesión';
  const s = session || {};
  const dialog = panel(
    title,
    `<form class="nl-fields">
 <p class="wide">${start ? 'El tiempo se registra mientras la pestaña está visible. Puedes volver aquí para pausar o finalizar.' : 'Anota trabajo realizado fuera de la aplicación o corrige el registro. Solo se modifican las estadísticas.'}</p>
 <label>Actividad<select name="type">${options(
   activities.map((name) => ({ name, id: name })),
   s.type
 )}</select></label>
 <label>Capítulo<select name="chapter">${options(book.chapters, s.chapter, 'Todo el libro')}</select></label>
 ${
   start
     ? timerFields
     : `<label>Fecha<input name="date" type="date" required max="${localDay()}" value="${s.date || localDay()}"></label>
 ${numberInput('Minutos', 'minutes', Math.floor((s.ms || 0) / 60000), 1440)}
 ${numberInput('Escritas', 'typed', s.typed)}
 ${numberInput('Pegadas', 'pasted', s.pasted)}
 ${numberInput('Eliminadas', 'deleted', s.deleted)}<p class="wide" role="alert"></p>`
 }
 <button class="wide">${start ? title : 'Guardar sesión'}</button></form>`
  );
  const form = dialog.querySelector('.nl-fields');
  if (start) bindTimerFields(form);
  form.onsubmit = (e) => {
    e.preventDefault();
    const data = new FormData(form);
    const info = { type: data.get('type'), chapter: data.get('chapter') };
    if (start) {
      info.minutes = Number(data.get('focusMinutes'));
      info.rest = Number(data.get('restMinutes'));
    } else {
      const minutes = +data.get('minutes');
      const ms = session && minutes === Math.floor(s.ms / 60000) ? s.ms : minutes * 60000;
      Object.assign(info, {
        date: data.get('date'),
        ms,
        typed: +data.get('typed'),
        deleted: +data.get('deleted'),
        pasted: +data.get('pasted'),
      });
      if (!ms && !info.typed && !info.pasted && !info.deleted)
        return (form.querySelector('[role=alert]').textContent = 'Indica tiempo o palabras.');
    }
    dialog.dispatchEvent(new Event('return-to-editor'));
    commit(info);
  };
}
export function sessions(body, app, book) {
  const tracker = app.writingTracker;
  tracker.tick();
  const current = tracker.active();
  const phase = tracker.countdown?.phase;
  const rows = planOf(book)
    .sessions.slice()
    .reverse()
    .sort((a, b) => b.date.localeCompare(a.date));
  const refresh = () => {
    app.persist();
    sessions(body, app, book);
  };
  body.innerHTML = `<article><h3>${current ? `${current.type} · ${tracker.paused ? 'En pausa' : 'En curso'}` : 'Registrar actividad'}</h3>
 <p>${current ? `${source[current.source]} · <span data-duration>${duration(current.ms)}</span>` : planOf(book).auto ? 'Al escribir en el manuscrito se inicia una sesión automática.' : 'El registro automático está desactivado.'} También puedes anotar lo que hiciste fuera del editor.</p>
 ${phase ? `<strong data-clock>${timerText(tracker)}</strong>` : ''}
 <div class="nl-actions">${phase === 'rest' || phase === 'ready' ? '<button data-next-block>Siguiente bloque</button>' : ''}${current ? `<button data-toggle>${tracker.paused ? 'Reanudar' : 'Pausar'}</button><button data-stop>Finalizar</button>` : '<button data-start>Iniciar sesión</button>'}
 <button data-log>Anotar sesión</button></div></article>
 <h3>Historial de sesiones</h3><p>Finaliza una sesión para editarla. Cambiar o eliminar registros afecta a las metas y previsiones. El manuscrito queda intacto.</p>
 <div data-records></div>`;
  const on = (key, fn) => {
    const b = body.querySelector('[data-' + key + ']');
    if (b) b.onclick = fn;
  };
  on('next-block', () => {
    tracker.nextBlock();
    refresh();
  });
  if (phase === 'ready') body.querySelector('[data-toggle]').hidden = true;
  on('toggle', () => {
    if (tracker.paused) tracker.resume();
    else tracker.pause();
    refresh();
  });
  on('stop', () => {
    tracker.stop();
    refresh();
  });
  on('start', () =>
    editSession(
      book,
      (info) => {
        tracker.start(info.type, info.chapter, info.minutes, info.rest);
        if (info.minutes) followTimer(app);
        refresh();
      },
      null,
      true
    )
  );
  on('log', () =>
    editSession(book, (info) => {
      book.writingPlan = planOf(book);
      book.writingPlan.sessions.push({ id: uuid(), source: 'manual', started: 0, ...info });
      refresh();
    })
  );
  const records = body.querySelector('[data-records]');
  const history = rows.filter((s) => s !== current);
  if (!history.length) records.innerHTML = '<p>Aún no hay sesiones terminadas.</p>';
  function list(limit) {
    records.innerHTML =
      history
        .slice(0, limit)
        .map((s, i) => {
          const chapter = book.chapters.find((c) => c.id === s.chapter);
          return `<article><h3>${dayLabel(s.date)} · ${s.type} · ${duration(s.ms)}</h3>
 <p>${source[s.source]} · ${esc(chapter?.title || (s.chapter ? 'Capítulo eliminado' : 'Todo el libro'))}</p>
 <p>${s.typed} escritas · ${s.pasted} pegadas · ${s.deleted} eliminadas · ${s.typed + s.pasted - s.deleted} netas</p>
 <div class="nl-actions"><button data-edit="${i}">Editar</button><button data-delete="${i}">Eliminar</button></div></article>`;
        })
        .join('') +
      (limit < history.length ? '<button data-more-sessions>Mostrar más</button>' : '');
    on('more-sessions', () => list(limit + 20));
  }
  if (history.length) list(20);
  records.onclick = (e) => {
    const { edit, delete: remove } = e.target.dataset;
    if (edit !== undefined)
      editSession(
        book,
        (info) => {
          Object.assign(history[edit], info);
          refresh();
        },
        history[edit]
      );
    if (
      remove !== undefined &&
      confirm('¿Eliminar esta sesión del historial? El texto del libro se conserva.')
    ) {
      book.writingPlan.sessions = book.writingPlan.sessions.filter((s) => s !== history[remove]);
      refresh();
    }
  };
  if (current) {
    const wasPaused = tracker.paused;
    const output = body.querySelector('[data-duration]');
    const timer = setInterval(() => {
      if (!output.isConnected) {
        clearInterval(timer);
        return;
      }
      if (
        phase !== tracker.countdown?.phase ||
        current !== tracker.active() ||
        tracker.paused !== wasPaused
      ) {
        clearInterval(timer);
        sessions(body, app, book);
        return;
      }
      if (phase) body.querySelector('[data-clock]').textContent = timerText(tracker);
      output.textContent = duration(tracker.elapsed());
    }, 1000);
  }
}
