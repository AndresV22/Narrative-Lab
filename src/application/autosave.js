import { debounce } from '../core/utils.js';

/**
 * Cada aplicación gestiona su propio temporizador y observador.
 * @param {{save: (workspace: import('../core/types.js').Workspace) => Promise<void>}} repository
 * @param {number} delay
 */
export function createAutosave(repository, delay) {
  let notify = () => {};
  let scheduled = debounce(saveInBackground, delay);

  async function save(workspace) {
    notify('saving');
    await repository.save(workspace);
    notify('saved');
    setTimeout(() => notify('idle'), 1500);
  }

  async function saveInBackground(workspace) {
    try {
      await save(workspace);
    } catch (error) {
      console.error(error);
      notify('error');
    }
  }

  return {
    onStatus(listener) {
      notify = listener;
    },
    schedule(workspace) {
      scheduled(workspace);
    },
    cancel() {
      scheduled.cancel();
    },
    setDelay(ms) {
      scheduled.cancel();
      scheduled = debounce(saveInBackground, ms);
    },
    flush(workspace) {
      scheduled.cancel();
      return save(workspace);
    },
  };
}
