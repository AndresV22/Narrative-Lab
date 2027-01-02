import { createAct, createChapter, createScene, createKanbanBoard, createKanbanTask } from './models.js';

export function populateTemplate(book, template) {
  const board = createKanbanBoard({ name: 'Escritura' });
  book.kanbanBoards.push(board);
  const acts = ['I · Presentación', 'II · Desarrollo', 'III · Resolución'].map(
    (title, order) => createAct({ title: 'Acto ' + title, order })
  );
  for (const [order, item] of template.chapters.entries()) {
    const chapter = createChapter({
      title: item.title, order, chapterGoal: item.chapterGoal || '',
      scenes: (item.scenes || []).map((s, i) => createScene({ title: s.title || 'Escena', order: i })),
    });
    const act = acts[item.act ?? Math.floor(order * 3 / template.chapters.length)];
    act.chapterIds.push(chapter.id);
    book.chapters.push(chapter);
    board.columns[0].tasks.push(createKanbanTask({
      title: (order + 1) + '. ' + chapter.title,
      description: [act.title, chapter.chapterGoal].filter(Boolean).join('\n'),
    }));
  }
  book.acts.push(...acts);
}
