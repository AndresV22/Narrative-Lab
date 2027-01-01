import { readFileAsDataUrl } from '../../core/utils.js';
import { exportCharacterPdfPrint, exportAllCharactersPdfPrint } from '../../narrative/export.js';
import { createCharacter } from '../../domain/models.js';
import { linkCharacterToCharacter, removeRelationship } from '../../narrative/relations.js';
import { showToast } from '../toast.js';
import { renderImageLightbox, showCharacterRenameModal, showConfirmModal } from '../ui-modals.js';
import {
  parseCommaSeparatedTokens,
  computeCharacterRenamePairs,
} from '../../domain/character-rename-pairs.js';
import { applyReplacementsToBook } from '../../narrative/book-html-replace.js';
import { formatCharacterDisplayName } from '../../domain/character-display.js';
import { gv } from './shared.js';

/**
 * @param {HTMLElement} main
 * @returns {import('../../domain/character-rename-pairs.js').CharacterIdentitySlice & Record<string, string>}
 */
function readCharacterFormValues(main) {
  const nickRaw = gv(main, 'nicknames');
  const nick = parseCommaSeparatedTokens(nickRaw).join(', ');
  return {
    name: gv(main, 'name').trim(),
    paternalSurname: gv(main, 'paternalSurname').trim(),
    maternalSurname: gv(main, 'maternalSurname').trim(),
    nicknames: nick,
    likes: gv(main, 'likes'),
    dislikes: gv(main, 'dislikes'),
    birthPlace: gv(main, 'birthPlace').trim(),
    birthDate: gv(main, 'birthDate').trim(),
    deathDate: gv(main, 'deathDate').trim(),
    role: gv(main, 'role'),
    age: gv(main, 'age'),
    description: gv(main, 'description'),
    personality: gv(main, 'personality'),
    goals: gv(main, 'goals'),
    conflicts: gv(main, 'conflicts'),
    narrativeArc: gv(main, 'narrativeArc'),
  };
}

/**
 * @param {import('../../core/types.js').Character} ch
 * @param {ReturnType<typeof readCharacterFormValues>} v
 */
function applyCharacterFormValues(ch, v) {
  ch.name = v.name;
  ch.paternalSurname = v.paternalSurname;
  ch.maternalSurname = v.maternalSurname;
  ch.nicknames = v.nicknames;
  ch.likes = v.likes;
  ch.dislikes = v.dislikes;
  ch.birthPlace = v.birthPlace;
  ch.birthDate = v.birthDate;
  ch.deathDate = v.deathDate;
  ch.role = /** @type {import('../../core/types.js').Character['role']} */ (v.role);
  ch.age = v.age;
  ch.description = v.description;
  ch.personality = v.personality;
  ch.goals = v.goals;
  ch.conflicts = v.conflicts;
  ch.narrativeArc = v.narrativeArc;
}

/**
 * Aplica al modelo los campos del formulario de personaje (evita perder texto al subir imagen o re-renderizar).
 * @param {HTMLElement} main
 * @param {import('../../core/types.js').Character} ch
 */
function syncCharacterFormToModel(main, ch) {
  applyCharacterFormValues(ch, readCharacterFormValues(main));
}

/**
 * @param {HTMLElement} main
 */
function bindCharacterTextareaAutosize(main) {
  main.querySelectorAll('textarea.nl-textarea-autosize').forEach((el) => {
    const ta = /** @type {HTMLTextAreaElement} */ (el);
    const resize = () => {
      ta.style.height = 'auto';
      ta.style.height = `${Math.min(ta.scrollHeight, 384)}px`;
    };
    resize();
    ta.addEventListener('input', resize);
  });
}

export function bindCharactersView({ app, book, main, redraw }) {
  if (app.state.view === 'characters') {
    main.querySelector('[data-add-char]')?.addEventListener('click', () => {
      const c = createCharacter({ name: 'Nuevo personaje' });
      book.characters.push(c);
      app.persist();
      app.state.characterId = c.id;
      app.setView('character');
    });
    main.querySelectorAll('[data-open-char]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-open-char');
        if (id) {
          app.state.characterId = id;
          app.setView('character');
        }
      });
    });
    main.querySelectorAll('[data-del-char]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.getAttribute('data-del-char');
        if (id) app.deleteCharacterById(id);
      });
    });
    main.querySelector('[data-all-chars-pdf]')?.addEventListener('click', async () => {
      exportAllCharactersPdfPrint(book);
    });
  }

  if (app.state.view === 'character' && app.state.characterId) {
    const ch = book.characters.find((c) => c.id === app.state.characterId);
    if (!ch) return;
    app.state.characterIdentitySnapshot = {
      characterId: ch.id,
      name: ch.name || '',
      paternalSurname: ch.paternalSurname || '',
      maternalSurname: ch.maternalSurname || '',
      nicknames: ch.nicknames || '',
    };
    const save = main.querySelector('[data-save-char]');
    save?.insertAdjacentHTML('beforebegin', '<span class="text-xs text-nl-muted">Guardado automático · Guarda para revisar reemplazos de nombres</span>');
    const fields = main.querySelector('[data-bio-fields]');
    main.querySelectorAll('[data-f]').forEach(field => field.addEventListener('input', () => {
      syncCharacterFormToModel(main, ch);
      app.persist();
    }));
    const history = main.querySelector('[data-trajectory]');
    const bio = main.querySelector('[data-bio]');
    const trajectory = main.querySelector('[data-history-tab]');
    function switchTab(showHistory) {
      fields.hidden = showHistory;
      history.hidden = !showHistory;
      bio.setAttribute('aria-pressed', String(!showHistory));
      trajectory.setAttribute('aria-pressed', String(showHistory));
      if (!showHistory) return;
      import('../character-continuity.js').then(({ characterHistory }) => {
        if (history.isConnected && !history.hidden)
          history.innerHTML = characterHistory(book, { ...ch, ...readCharacterFormValues(main) });
      });
    }
    trajectory.onclick = () => switchTab(true);
    bio.onclick = () => switchTab(false);
    bindCharacterTextareaAutosize(main);
    const displayName = formatCharacterDisplayName(ch);
    main.querySelector('[data-char-img]')?.addEventListener('click', () => {
      if (!ch.imageDataUrl) return;
      renderImageLightbox(app, ch.imageDataUrl, displayName);
    });
    main.querySelector('[data-char-img-zoom]')?.addEventListener('click', () => {
      if (!ch.imageDataUrl) return;
      renderImageLightbox(app, ch.imageDataUrl, displayName);
    });
    main.querySelector('[data-cc-add]')?.addEventListener('click', () => {
      syncCharacterFormToModel(main, ch);
      const other = /** @type {HTMLSelectElement|null} */ (main.querySelector('[data-cc-other]'))
        ?.value;
      const role = /** @type {HTMLSelectElement|null} */ (main.querySelector('[data-cc-role]'))
        ?.value;
      const desc =
        /** @type {HTMLTextAreaElement|null} */ (main.querySelector('[data-cc-desc]'))?.value || '';
      if (!other || other === ch.id) return;
      if (!role) {
        showToast('Elige un tipo de vínculo', 'warning');
        return;
      }
      linkCharacterToCharacter(book, ch.id, other, { role, description: desc });
      app.persist();
      redraw();
    });
    main.querySelectorAll('[data-cc-del-rel]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const rid = btn.getAttribute('data-cc-del-rel');
        if (!rid) return;
        const ok = await showConfirmModal(app, {
          title: 'Eliminar relación',
          message: '¿Eliminar esta relación del mapa?',
          confirmLabel: 'Eliminar',
          danger: true,
        });
        if (!ok) return;
        removeRelationship(book, rid);
        app.persist();
        redraw();
      });
    });
    main.querySelector('[data-back-char]')?.addEventListener('click', () => {
      app.setView('characters');
    });
    main.querySelector('[data-char-file]')?.addEventListener('change', async (e) => {
      const f = /** @type {HTMLInputElement} */ (e.target).files?.[0];
      if (!f) return;
      try {
        syncCharacterFormToModel(main, ch);
        ch.imageDataUrl = await readFileAsDataUrl(f);
        app.persist();
        redraw();
      } catch (err) {
        alert(err instanceof Error ? err.message : 'Error');
      }
    });
    main.querySelector('[data-save-char]')?.addEventListener('click', async () => {
      const pending = readCharacterFormValues(main);
      const snap = app.state.characterIdentitySnapshot;
      const identityPairs =
        snap && snap.characterId === ch.id
          ? computeCharacterRenamePairs(
              {
                name: snap.name,
                paternalSurname: snap.paternalSurname,
                maternalSurname: snap.maternalSurname,
                nicknames: snap.nicknames,
              },
              {
                name: pending.name,
                paternalSurname: pending.paternalSurname,
                maternalSurname: pending.maternalSurname,
                nicknames: pending.nicknames,
              }
            )
          : [];
      if (identityPairs.length > 0) {
        const res = await showCharacterRenameModal(app, identityPairs);
        if (res === 'cancel') return;
        if (typeof res === 'object' && res.applyPairs?.length) {
          applyReplacementsToBook(book, res.applyPairs);
        }
      }
      applyCharacterFormValues(ch, pending);
      app.persist();
      app.setView('characters');
    });
    main.querySelector('[data-char-pdf]')?.addEventListener('click', async () => {
      exportCharacterPdfPrint(book, ch.id);
    });
  }
}
