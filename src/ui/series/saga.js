import '../../styles/saga.css';
import { esc, ic, btn, bind } from './shared.js';
import { draftPlan, orderedSlots, validatePlan } from '../../domain/saga.js';
import { planView, threadsView } from './plan.js';
import { reviewView } from './review.js';
export const sagaPages = {
  plan: ['Plan global', 'route', planView],
  threads: ['Cabos sueltos', 'bookmark', threadsView],
  review: ['Continuidad', 'shield-halved', reviewView],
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
  const view = sagaPages[page][2]({ ...ctx, plan, slots, bookOf, name, commit });
  main.innerHTML = `<div class="rn-series rn-page sg-saga"><div class="trail">${btn('Biblioteca', 'library', '', 'link')}${ic('chevron-right')}${btn(s.name, 'home', '', 'link')}${ic('chevron-right')}${esc(sagaPages[page][0])}</div>${view.html}</div>`;
  const root = main.firstElementChild;
  bind(root, (action, x) => {
    if (action === 'library') return app.closeBook();
    if (action === 'home') return go('home');
    view.action?.(action, x);
  });
  view.mount?.(root);
}
