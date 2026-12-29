/** Agrupa pulsaciones sin posponer indefinidamente una sesión de escritura. */
export function createAutosave(repository, delay) {
  let notify = () => {};
  let pending, timer, deadline, idle;
  let generation = 0;
  let unsaved = false;
  let inFlight;

  function stopTimers() {
    clearTimeout(timer);
    clearTimeout(deadline);
    clearTimeout(idle);
    deadline = undefined;
  }

  async function flush(workspace = pending) {
    if (!workspace) return inFlight;
    stopTimers();
    pending = undefined;
    const version = ++generation;
    unsaved = true;
    notify('saving');
    try {
      inFlight = repository.save(workspace);
      await inFlight;
      if (version !== generation) return;
      unsaved = false;
      notify('saved');
      idle = setTimeout(() => notify('idle'), 1500);
    } catch (error) {
      if (version === generation) {
        pending = workspace;
        notify('error', error);
      }
      throw error;
    } finally {
      if (version === generation) inFlight = undefined;
    }
  }

  function background() {
    return flush().catch((error) => console.error(error));
  }

  return {
    onStatus(listener) {
      notify = listener;
    },
    get dirty() {
      return unsaved;
    },
    schedule(workspace) {
      generation++;
      if (!pending) notify('pending');
      pending = workspace;
      unsaved = true;
      clearTimeout(idle);
      clearTimeout(timer);
      timer = setTimeout(background, delay);
      deadline ??= setTimeout(background, Math.max(10000, delay));
    },
    cancel() {
      generation++;
      stopTimers();
      pending = undefined;
      inFlight = undefined;
      unsaved = false;
    },
    setDelay(ms) {
      delay = ms;
      if (pending) this.schedule(pending);
    },
    flush,
    background,
  };
}
