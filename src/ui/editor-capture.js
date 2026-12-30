import { escapeHtml } from '../core/utils.js';
import { createNote } from '../domain/models.js';
import { localDay, planOf } from '../domain/writing-plan.js';
import { panel } from './manuscript-tools.js';
import { journal } from './writing-journal.js';
import { showToast } from './toast.js';

export function captureEntry(app, book, host, action) {
  const diary = action === 'journal';
  const dialog = panel(
    diary ? 'Diario de escritura' : 'Nueva nota',
    '<div class="nl-writing"></div>',
    host
  );
  const root = dialog.querySelector('.nl-writing');
  const close = () => dialog.dispatchEvent(new Event('return-to-editor'));
  if (diary) {
    const plan = planOf(book);
    journal(
      root,
      plan,
      localDay(),
      () => {
        book.writingPlan = plan;
        app.persist();
      },
      close
    );
    root.querySelector('textarea').focus();
    return;
  }
  root.innerHTML = `<form class="nl-fields">
 <p class="wide">Encontrarás esta nota en Notas del autor → Notas.</p>
 <label class="wide">Título<input name="title" placeholder="Idea para el desenlace"></label>
 <label class="wide">Contenido<textarea name="content" rows="6" required></textarea></label>
 <button class="wide">Guardar nota</button></form>`;
  const form = root.querySelector('form');
  const { title, content } = form.elements;
  content.focus();
  content.oninput = () => content.setCustomValidity('');
  form.onsubmit = (event) => {
    event.preventDefault();
    if (!content.value.trim()) {
      content.setCustomValidity('Escribe el contenido de la nota.');
      content.reportValidity();
      return;
    }
    const html = content.value
      .trim()
      .split('\n')
      .map((line) => '<p>' + (escapeHtml(line) || '<br>') + '</p>')
      .join('');
    book.notes.push(createNote({ title: title.value.trim() || 'Nueva nota', content: html }));
    app.persist();
    close();
    showToast('Nota guardada en Notas del autor.');
  };
}
