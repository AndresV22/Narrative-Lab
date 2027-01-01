import '../../styles/saga.css';
import { esc, ic, btn, bind } from './shared.js';
import { draftPlan, orderedSlots, validatePlan } from '../../domain/saga.js';
import { planView, threadsView } from './plan.js';
import { reviewView } from './review.js';
import { readerProjection } from '../../domain/saga-reader.js';
import { limitedView, readerView } from './reader.js';
import { searchView, statsView } from './insights.js';
import { documentView } from './documents.js';
import { universeView } from './universe.js';
export const sagaPages = {
  plan: ['Plan global', 'route', planView],
  threads: ['Cabos sueltos', 'bookmark', threadsView],
  review: ['Continuidad', 'shield-halved', reviewView],
  spoilers: ['Control de spoilers', 'eye-slash', readerView],
  stats: ['Estadísticas', 'chart-simple', statsView],
  search: ['Buscar en la serie', 'magnifying-glass', searchView],
  documents: ['Exportar', 'file-arrow-down', documentView],
  universe: ['Universo', 'globe', universeView],
};
export function renderSaga(ctx, main) {
  const { s, app, state, books, save, go } = ctx;
  const page = state.page,
    plan = draftPlan(s),
    slots = orderedSlots(s, plan);
  const commit = (extra = {}) => {
    validatePlan({ ...s, saga: plan }, books);
    s.saga = plan;
    save(page, extra);
  };
  const bookOf = (v) => books.find((b) => b.id === v.bookId);
  const name = (v) => bookOf(v)?.name || v.workingTitle;
  const cut = state.cut,
    reader = cut ? readerProjection({ ...ctx, plan }, cut) : null;
  const audience = reader ? 'Hasta el libro ' + reader.books.length : 'Vista de autor';
  const show =
    reader && !['spoilers', 'stats', 'search', 'documents'].includes(page)
      ? limitedView
      : sagaPages[page][2];
  const view = show({ ...ctx, plan, slots, bookOf, name, commit, cut, reader, audience });
  main.innerHTML = `<div class="rn-series rn-page sg-saga"><div class="trail">${btn('Biblioteca', 'library', '', 'link')}${ic('chevron-right')}${btn(s.name, 'home', '', 'link')}${ic('chevron-right')}${esc(sagaPages[page]?.[0] || 'Vista de lectura')}<span class="grow"></span>${btn(audience, 'scope', reader ? 'eye-slash' : 'eye')}</div>${view.html}</div>`;
  const root = main.firstElementChild;
  bind(root, (action, x) => {
    if (action === 'library') return app.closeBook();
    if (action === 'scope') return go('spoilers');
    if (action === 'home') return go('home');
    view.action?.(action, x);
  });
  view.mount?.(root);
}
