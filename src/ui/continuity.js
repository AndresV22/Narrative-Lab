import { editRules } from './continuity-settings.js';
import { alertsEnabled, toggleAlerts } from './continuity-alerts.js';
import { editCalendar } from './calendar.js';
import { esc, options, people, sceneCard } from './planning.js';
import { exportReport } from '../narrative/continuity-report.js';
import { showToast } from './toast.js';
import { continuity, sceneRows, describeScene } from '../narrative/continuity.js';

export function openScene(app, { chapter, scene }) {
  app.state.chapterId = chapter.id;
  app.state.sceneId = scene.id;
  app.setView('scene');
}
const levels = ['Alta', 'Media', 'Informativa'];
function card(issue, n) {
  const { message, refs, event, level } = issue;
  return `<article data-issue="${n}" data-level="${level}">
 <small>Prioridad ${level.toLowerCase()}</small>
 <h3>${esc(message)}</h3>
 ${refs
   .map(
     (r, j) => `<div class="nl-evidence">
 <button data-jump="${j}"><strong>${esc(r.chapter.title)} › ${esc(r.scene.title)}</strong>
 <span>${esc(describeScene(r))}</span></button>
 <button data-edit-card="${j}">Ficha</button></div>`
   )
   .join('')}
 <div class="nl-actions">${event ? '<button data-event>Ver evento</button>' : ''}
 <details><summary>Descartar o marcar como intencional</summary>
 <label>Justificación opcional<input name="nl-reason" data-reason></label>
 <div class="nl-actions"><button data-decision="ignore">Descartar</button><button data-decision="intent">Es intencional</button></div>
 </details></div></article>`;
}
export function showContinuity(app, book, main) {
  const rows = sceneRows(book);
  const issues = continuity(book, rows).sort(
    (a, b) => levels.indexOf(a.level) - levels.indexOf(b.level)
  );
  main.innerHTML = `<div class="nl-view nl-organize nl-continuity">
 <h2>Continuidad narrativa</h2>
 <p>Contrasta las fichas de escena con los personajes y los eventos del libro.</p>
 <div class="nl-actions">
 <button data-records="knowledgeFacts">Qué sabe cada personaje · ${book.knowledgeFacts?.length || 0}</button>
 <button data-records="storyObjects">Objetos · ${book.storyObjects?.length || 0}</button>
 <button data-rules>Reglas de continuidad${book.continuityRules?.disabled.length ? ' · ' + book.continuityRules.disabled.length + (book.continuityRules.disabled.length === 1 ? ' inactiva' : ' inactivas') : ''}</button>
 <button data-calendar>Calendario ficticio${book.storyCalendar ? ' · ' + esc(book.storyCalendar.name) : ''}</button>
 <details><summary>Exportar informe</summary>
 <p>Incluye todos los avisos del libro y las decisiones anteriores, independientemente de los filtros.</p>
 <div class="nl-actions"><button data-report="pdf">Imprimir / PDF</button><button data-report="docx">Word (DOCX)</button><button data-report="csv">CSV</button></div></details>
 </div>
 <label class="text-sm"><input name="nl-enable-alerts" type="checkbox" data-enable-alerts ${alertsEnabled() ? 'checked' : ''}> Mostrar avisos en el editor</label>
 <div class="nl-actions nl-tabs" data-counts></div>
 <div class="nl-actions">
 <select name="nl-continuity-person" aria-label="Personaje">${options(people(book), '', 'Todos los personajes')}</select>
 <select name="nl-continuity-chapter" aria-label="Capítulo">${options(book.chapters, '', 'Todos los capítulos')}</select>
 </div>
 <p role="status" class="mt-3"></p><div data-results></div><button hidden data-load>Mostrar más avisos</button>
 <details data-history></details>
 </div>`;
  const root = main.querySelector('.nl-continuity');
  root.querySelectorAll('[data-report]').forEach(
    (button) =>
      (button.onclick = async () => {
        button.disabled = true;
        try {
          await exportReport(book, issues, button.dataset.report);
        } catch {
          showToast('No se pudo exportar el informe. Vuelve a intentarlo.', 'warning');
        } finally {
          button.disabled = false;
        }
      })
  );
  const [person, chapter] = root.querySelectorAll('select');
  root.querySelectorAll('[data-records]').forEach(
    (button) =>
      (button.onclick = async () => {
        const { manageRecords } = await import('./story-records.js');
        if (button.isConnected)
          manageRecords(book, button.dataset.records, (key, items) => {
            book[key] = items;
            app.persist();
            app.refresh();
          });
      })
  );
  root.querySelector('[data-rules]').onclick = () => editRules(app, book);
  root.querySelector('[data-calendar]').onclick = () => editCalendar(app, book);
  root.querySelector('[data-enable-alerts]').onchange = (e) => toggleAlerts(e.target.checked);
  const list = root.querySelector('[data-results]');
  let level = '';
  const more = root.querySelector('[data-load]');
  const index = new Map(issues.map((issue, n) => [issue, n]));
  function refresh() {
    const history = root.querySelector('[data-history]');
    const saved = book.continuityDecisions || [];
    history.hidden = !saved.length;
    const active = new Set(issues.map((i) => i.decision));
    history.innerHTML =
      `<summary>Decisiones anteriores · ${saved.length}</summary>` +
      saved
        .map(
          (d, n) => `<article>
    <small>${d.intentional ? 'Intencional' : 'Descartado'}${active.has(d) ? '' : ' · Ya no se aplica'}</small>
    <h3>${esc(d.message)}</h3><p>${esc(d.context)}</p><p>${esc(d.reason)}</p>
    <button data-restore="${n}">Restaurar aviso</button></article>`
        )
        .join('');
    const matches = issues.filter(
      (i) =>
        !i.decision &&
        (!person.value ||
          (i.person
            ? i.person.id === person.value
            : i.refs.some((r) => r.people.includes(person.value)))) &&
        (!chapter.value || i.refs.some((r) => r.chapter.id === chapter.value))
    );
    root.querySelector('[data-counts]').innerHTML = ['', ...levels]
      .map(
        (l) =>
          `<button data-filter="${l}" aria-pressed="${level === l}">${l || 'Todas'} · ${matches.filter((i) => !l || i.level === l).length}</button>`
      )
      .join('');
    const filtered = matches.filter((i) => !level || i.level === level);
    root.querySelector('[role=status]').textContent =
      rows.filter((r) => r.start).length + ' de ' + rows.length + ' escenas con fecha comparable';
    let shown = 0;
    function nextPage() {
      const page = filtered.slice(shown, shown + 25);
      list.insertAdjacentHTML('beforeend', page.map((i) => card(i, index.get(i))).join(''));
      shown += page.length;
      more.hidden = shown >= filtered.length;
    }
    more.onclick = nextPage;
    list.innerHTML = filtered.length
      ? ''
      : '<p class="py-4">Sin avisos para esta selección. Completa las fichas con fechas, horarios, lugares y personajes presentes para comprobar coincidencias.</p>';
    nextPage();
  }
  person.onchange = chapter.onchange = refresh;
  root.onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.hasAttribute('data-filter')) {
      level = b.dataset.filter;
      refresh();
      return;
    }
    if (b.hasAttribute('data-restore')) {
      const [removed] = book.continuityDecisions.splice(Number(b.dataset.restore), 1);
      for (const i of issues) if (i.decision === removed) i.decision = null;
      app.persist();
      refresh();
      return;
    }
    const issue = issues[b.closest('[data-issue]')?.dataset.issue];
    if (!issue) return;
    if (b.hasAttribute('data-decision')) {
      const { key, signature, message, refs } = issue;
      issue.decision = {
        key,
        signature,
        message,
        context: refs.map((r) => r.chapter.title + ' › ' + r.scene.title).join(' / '),
        intentional: b.dataset.decision === 'intent',
        reason: b.closest('details').querySelector('input').value.trim(),
      };
      book.continuityDecisions = (book.continuityDecisions || []).filter((d) => d.key !== key);
      book.continuityDecisions.push(issue.decision);
      app.persist();
      refresh();
      return;
    }
    if (b.hasAttribute('data-jump')) openScene(app, issue.refs[b.dataset.jump]);
    if (b.hasAttribute('data-edit-card')) {
      const { chapter, scene } = issue.refs[b.dataset.editCard];
      sceneCard(app, book, chapter, scene);
    }
    if (b.hasAttribute('data-event')) {
      app.state.timelineEventId = issue.event.id;
      app.setView('timeline');
    }
  };
  refresh();
}
