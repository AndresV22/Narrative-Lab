import { showToast } from './toast.js';

export const timerFields = `<label class="wide">Temporizador
 <select name="timer"><option value="free">Sin límite</option><option value="countdown">Cuenta atrás</option><option value="pomodoro">Pomodoro</option></select></label>
 <label hidden>Trabajo (min)<input name="focusMinutes" type="number" value="25" min="1" max="720" required disabled></label>
 <label hidden>Descanso (min)<input name="restMinutes" type="number" value="5" min="1" max="120" required disabled></label>
 <p class="wide" data-timer-hint></p>`;
export function bindTimerFields(form) {
  const { timer, focusMinutes, restMinutes } = form.elements;
  timer.onchange = () => {
    focusMinutes.disabled = timer.value === 'free';
    restMinutes.disabled = timer.value !== 'pomodoro';
    for (const input of [focusMinutes, restMinutes]) input.parentElement.hidden = input.disabled;
    form.querySelector('[data-timer-hint]').textContent = {
      free: '',
      countdown: 'La sesión termina al llegar a cero.',
      pomodoro:
        'Cada bloque da paso a un descanso. Pulsa Siguiente bloque para volver a trabajar. Solo se registran los bloques de trabajo.',
    }[timer.value];
  };
}

export function timerText(tracker) {
  const clock = tracker.countdown;
  if (!clock) return '';
  if (clock.phase === 'ready') return 'Descanso terminado';
  const seconds = Math.ceil(clock.remaining / 1000);
  const digits = (n) => String(n).padStart(2, '0');
  return `${clock.phase === 'rest' ? 'Descanso' : 'Trabajo'} · ${digits(Math.floor(seconds / 60))}:${digits(seconds % 60)}${tracker.paused ? ' · En pausa' : ''}`;
}

// El panel lateral se vuelve a crear al cambiar de vista dentro del libro.
export function followTimer(app) {
  const tracker = app.writingTracker;
  app.stopTimerDisplay?.();
  let lastPhase = 'focus';
  const interval = setInterval(update, 500);
  app.stopTimerDisplay = () => {
    clearInterval(interval);
    const slot = app.els.sidebar.querySelector('[data-session-timer]');
    if (slot) slot.replaceChildren();
  };
  function update() {
    const slot = app.els.sidebar.querySelector('[data-session-timer]');
    const clock = tracker.countdown;
    if (!slot || !clock) {
      app.stopTimerDisplay();
      if (slot && !clock && !tracker.active()) showToast('Sesión terminada.');
      return;
    }
    if (lastPhase !== clock.phase) {
      lastPhase = clock.phase;
      if (lastPhase !== 'focus')
        showToast(
          lastPhase === 'rest' ? 'Es hora de descansar.' : 'Puedes empezar el siguiente bloque.'
        );
    }
    if (!slot.firstChild) {
      slot.innerHTML =
        '<output></output><div><button data-pause-clock></button><button data-next-clock>Siguiente bloque</button><button data-end-clock>Finalizar</button></div>';
      slot.querySelector('[data-pause-clock]').onclick = () => {
        if (tracker.paused) tracker.resume();
        else tracker.pause();
        update();
      };
      slot.querySelector('[data-next-clock]').onclick = () => {
        tracker.nextBlock();
        update();
      };
      slot.querySelector('[data-end-clock]').onclick = () => {
        tracker.stop();
        update();
      };
    }
    const output = slot.querySelector('output');
    const text = timerText(tracker);
    if (output.textContent !== text) output.textContent = text;
    const pause = slot.querySelector('[data-pause-clock]');
    pause.hidden = clock.phase === 'ready';
    pause.textContent = tracker.paused ? 'Reanudar' : 'Pausar';
    slot.querySelector('[data-next-clock]').hidden = clock.phase === 'focus';
  }
  update();
}
