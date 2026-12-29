import { bindKanbanBoard, bindKanbanList } from '../views/kanban.js';

export function bindKanbanView({ app, book, main }) {
  if (app.state.view === 'kanban') {
    bindKanbanList(main, book, app);
  }

  if (app.state.view === 'kanbanBoard' && app.state.kanbanBoardId) {
    const kb = book.kanbanBoards?.find((b) => b.id === app.state.kanbanBoardId);
    if (kb) bindKanbanBoard(main, book, kb, app);
  }
}
