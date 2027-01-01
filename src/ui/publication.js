import { panel } from './manuscript-tools.js';
import { logExport, manuscriptRecord } from './bindings/export-history.js';
import { profile, preset, formats } from '../domain/publication.js';
import { trims, hardcovers } from '../domain/kdp.js';
import { readFileAsDataUrl } from '../core/utils.js';
import { metadataText } from '../narrative/publication.js';
import { continuity } from '../narrative/continuity.js';
import { controls } from './publication-controls.js';
import { prepare, exportEdition } from './publication-export.js';
import { sheet } from './publication-layout.js';
import { downloadCover } from './publication-cover.js';
import { showToast } from './toast.js';
import { esc } from './planning.js';
import '../styles/publication.css';

const round = (n) => Number(n.toFixed(3));
function paperSize(p) {
  if (p.binding === 'hard') {
    if (!hardcovers.includes(p.size)) p.size = '6x9';
    if (p.paper === 'standard') p.paper = 'white';
  }
  if (p.binding === 'soft' && (!Object.hasOwn(trims, p.size) || p.size === '8.25x11'))
    p.size = '6x9';
  if (p.size === 'A4' || p.size === 'A5')
    [p.width, p.height] = p.size === 'A4' ? [210, 297] : [148, 210];
}

export function showPublication(app, book, main) {
  const state = book.publication?.profiles.length
    ? book.publication
    : { profiles: [profile(book)], active: 0 };
  const profiles = state.profiles;
  let p = profiles[state.active],
    page = 0,
    zoom = 0,
    layout,
    generation = 0,
    timer;
  const conflicts = continuity(book).filter((i) => !i.decision).length;
  main.innerHTML = `<div class="nl-pub nl-organize">
 <header><h2>Publicación</h2><div class="pub-actions"><button data-export-history>Historial de exportaciones</button><button class="pub-primary" data-publish disabled>Exportar edición</button></div></header>
 <div class="pub-body"><aside class="pub-settings nl-fields nl-scroll"></aside>
 <section class="pub-work"><div class="pub-actions">
 <button data-prev aria-label="Página anterior">←</button>
 <label>Página <input name="nl-page" aria-label="Ir a página" type="number" min="1" data-page></label><span data-pages></span>
 <button data-next aria-label="Página siguiente">→</button>
 <button data-zoom="-1" aria-label="Alejar">−</button><button data-fit>Ajustar</button><button data-zoom="1" aria-label="Acercar">+</button>
 <button data-full>Pantalla completa</button></div>
 <div class="pub-stage nl-scroll"><div class="pub-scale"></div></div>
 <div class="pub-status" role="status"></div><details class="pub-report"><summary>Comprobaciones</summary><div></div></details>
 </section></div></div>`;
  const root = main.firstElementChild;
  const find = (s) => root.querySelector(s);
  const side = find('.pub-settings'),
    stage = find('.pub-stage'),
    scale = find('.pub-scale'),
    status = find('.pub-status'),
    publish = find('[data-publish]');
  const start = () => (layout?.cover ? -1 : 0);
  function draw() {
    if (!layout) return;
    const { pages, d, cover } = layout;
    page = Math.max(start(), Math.min(Math.floor(page), pages.length - 1));
    const front = page === -1 && cover;
    find('[data-page]').min = start() + 1;
    find('[data-page]').max = pages.length;
    find('[data-page]').value = page + 1;
    find('[data-pages]').textContent =
      '/ ' +
      pages.length +
      (front ? ' · Portada' : pages[page]?.blank ? ' · Página en blanco' : '');
    find('[data-prev]').disabled = page <= start();
    find('[data-next]').disabled = page >= pages.length - 1;
    if (!front && !pages.length) {
      scale.replaceChildren();
      return;
    }
    const node = front ? cover : sheet(layout, p, page);
    const w = front ? cover.width : (d.width * 96) / 25.4,
      h = front ? cover.height : (d.height * 96) / 25.4;
    const fit = Math.max(
      0.05,
      Math.min((stage.clientWidth - 44) / w, (stage.clientHeight - 36) / h)
    );
    const ratio = fit * Math.pow(1.2, zoom);
    scale.style.width = w * ratio + 'px';
    scale.style.height = h * ratio + 'px';
    node.style.transform = 'scale(' + ratio + ')';
    scale.replaceChildren(node);
    stage.scrollTop = 0;
  }
  const observer = new ResizeObserver(() => {
    if (root.isConnected) draw();
    else observer.disconnect();
  });
  observer.observe(stage);
  function navigate(index) {
    page = index;
    draw();
  }
  find('[data-prev]').onclick = () => navigate(page - 1);
  find('[data-next]').onclick = () => navigate(page + 1);
  find('[data-page]').onchange = (e) => navigate(+e.target.value - 1);
  find('[data-fit]').onclick = () => {
    zoom = 0;
    draw();
  };
  root.querySelectorAll('[data-zoom]').forEach(
    (b) =>
      (b.onclick = () => {
        zoom = Math.min(8, Math.max(-3, zoom + Number(b.dataset.zoom)));
        draw();
      })
  );
  function expand(on) {
    root.classList.toggle('pub-expanded', on);
    find('[data-full]').textContent = on ? 'Salir de pantalla completa' : 'Pantalla completa';
  }
  find('[data-full]').onclick = () => expand(!root.classList.contains('pub-expanded'));
  root.onkeydown = (e) => {
    if (e.key === 'Escape') expand(false);
  };
  stage.onclick = (e) => {
    const a = e.target.closest('a');
    if (a) {
      e.preventDefault();
      navigate(layout.index.get(a.hash.slice(1)) ?? 0);
    }
  };
  function jump(target) {
    if (target === 'continuity' || target === 'comments') {
      expand(false);
      if (target === 'comments') app.els.sidebar.querySelector('[data-nav=reader]').click();
      else app.setView(target);
      return;
    }
    const details = find(`[data-group="${target}"]`);
    if (details) {
      expand(false);
      details.open = true;
      details.querySelector('summary').focus();
    } else if (layout.index?.has(target)) navigate(layout.index.get(target));
  }
  function report() {
    const { issues, d, pages, edition } = layout;
    if (conflicts)
      issues.push({
        message: conflicts + ' avisos de continuidad pendientes en el libro.',
        target: 'continuity',
      });
    const errors = issues.filter((i) => i.blocking).length;
    publish.disabled = !!errors;
    const info = `${round(d.width)} × ${round(d.height)} mm · ${edition.count} ${edition.count === 1 ? 'capítulo' : 'capítulos'} · ${pages.length} páginas interiores`;
    status.textContent = info;
    find('[data-dimensions]').textContent = info + ' · Interior efectivo ' + d.inner + ' mm';
    find('[data-wrap]').textContent =
      d.kdp && !d.hard
        ? `Cubierta completa estimada · ${round(d.coverWidth)} × ${round(d.coverHeight)} mm, lomo de ${round(d.spine)} mm para ${d.count} páginas. KDP pide un PDF con contraportada, lomo y frontal. Comprueba las medidas finales en su calculadora.`
        : 'El JPG contiene la portada frontal. Para impresión comprueba la cubierta completa en KDP.';
    const report = find('.pub-report');
    report.querySelector('summary').textContent = issues.length
      ? `${errors} errores · ${issues.length - errors} avisos · Revisar`
      : 'Comprobaciones sin incidencias';
    if (errors) report.open = true;
    report.querySelector('div').innerHTML = issues
      .map(
        (issue, i) =>
          `<button data-issue="${i}">${issue.blocking ? 'Error · ' : ''}${esc(issue.message)} ↗</button>`
      )
      .join('');
    report
      .querySelectorAll('button')
      .forEach(
        (b, i) =>
          (b.onclick = () =>
            issues[i].page != null ? navigate(issues[i].page) : jump(issues[i].target))
      );
  }
  function queue(save = true) {
    if (save) {
      book.publication = state;
      app.persist();
    }
    clearTimeout(timer);
    const token = ++generation;
    publish.disabled = true;
    status.textContent = 'Preparando páginas…';
    timer = setTimeout(async () => {
      if (!root.isConnected) return;
      const invalid = side.querySelector(':invalid');
      if (invalid) {
        status.textContent = 'Revisa el valor de ' + invalid.parentElement.textContent;
        return;
      }
      try {
        const next = await prepare(book, { ...p }, undefined, () => {
          if (token !== generation || !root.isConnected)
            throw new DOMException('Vista previa sustituida', 'AbortError');
        });
        if (token !== generation || !root.isConnected) return;
        layout = next;
        report();
        draw();
      } catch (error) {
        if (token === generation && root.isConnected) status.textContent = 'Error de maquetación · ' + error.message;
      }
    }, 150);
  }
  function render(save = true) {
    const opened = [...side.querySelectorAll('details[open]')].map((el) => el.dataset.group);
    const scroll = side.scrollTop;
    side.innerHTML = controls(book, p, profiles, state.active);
    for (const id of opened) find(`[data-group="${id}"]`).open = true;
    side.scrollTop = scroll;
    find('[data-format-hint]').textContent = {
      direct:
        'PDF interior con texto seleccionable. Se incrusta Crimson Pro para fuentes con serifas e Inter para las demás. La portada se entrega aparte.',
      pdf: 'La vista previa corresponde al interior impreso. Usa escala 100 % y desactiva los encabezados del navegador.',
      epub: 'EPUB 3 adapta el texto al lector e incluye la portada elegida, los metadatos y la navegación.',
      docx: 'Word recibe títulos, estilos, índice, márgenes y secciones editables. Los saltos pueden variar según las fuentes instaladas.',
      md: 'Markdown conserva los títulos y el énfasis.',
      txt: 'Texto plano con el contenido seleccionado.',
    }[p.format];
    side.querySelectorAll('[data-act-pick]').forEach((b) => {
      const ids = actIds(b);
      b.checked = ids.length > 0 && ids.every((id) => !p.omit.includes(id));
      b.indeterminate = !b.checked && ids.some((id) => !p.omit.includes(id));
      b.disabled = !ids.length;
    });
    queue(save);
  }
  function actIds(b) {
    return book.chapters
      .filter((ch) => !ch.excluded && book.acts[b.dataset.actPick].chapterIds.includes(ch.id))
      .map((ch) => ch.id);
  }
  function select(ids, include) {
    const omit = new Set(p.omit);
    for (const id of ids)
      if (include) omit.delete(id);
      else omit.add(id);
    p.omit = [...omit];
    page = 0;
    render();
  }
  function switchProfile(i) {
    state.active = i;
    p = profiles[i];
    page = p.cover === 'none' ? 0 : -1;
    render();
  }
  side.oninput = (e) => {
    const el = e.target,
      key = el.dataset.field;
    if (!key || el.tagName === 'SELECT' || el.type === 'checkbox') return;
    if (el.validity.valid) p[key] = el.type === 'number' ? Number(el.value) : el.value;
    if (
      ['background', 'ink', 'coverSize', 'position', 'title', 'author'].includes(key) &&
      p.cover !== 'none'
    )
      page = -1;
    queue(el.validity.valid);
  };
  side.onchange = async (e) => {
    const el = e.target,
      key = el.dataset.field;
    if (el.hasAttribute('data-profile')) return switchProfile(+el.value);
    if (el.hasAttribute('data-act-pick')) return select(actIds(el), el.checked);
    if (el.hasAttribute('data-include')) return select([el.dataset.include], el.checked);
    if (el.hasAttribute('data-cover-file') && el.files[0]) {
      const target = p;
      try {
        const image = await readFileAsDataUrl(el.files[0]);
        if (target !== p) return;
        p.solid = false;
        p.image = image;
        page = -1;
        queue();
      } catch {
        showToast('No se pudo leer la imagen.', 'error');
      }
      return;
    }
    if (!key || (el.tagName !== 'SELECT' && el.type !== 'checkbox')) return;
    p[key] = el.type === 'checkbox' ? el.checked : el.value;
    if (key === 'template') {
      Object.assign(p, preset(el.value));
      page = 0;
    }
    if (key === 'cover' || key === 'fit') page = p.cover === 'none' ? 0 : -1;
    paperSize(p);
    render();
  };
  side.onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.step) {
      for (const group of side.querySelectorAll('details[data-group]')) group.open = false;
      if (b.dataset.step === 'review') {
        const preview=find('[data-page]');
        preview.focus();
        preview.scrollIntoView({block:'nearest'});
      } else jump(b.dataset.step);
      return;
    }
    if (b.hasAttribute('data-all'))
      return select(
        [...side.querySelectorAll('[data-include]')].map((el) => el.dataset.include),
        b.dataset.all === '1'
      );
    if (b.hasAttribute('data-copy') || b.hasAttribute('data-rename')) {
      const copy = b.hasAttribute('data-copy');
      const dialog = panel(
        copy ? 'Duplicar perfil' : 'Renombrar perfil',
        `<form data-profile-form>
          <label>Nombre del perfil <input name="profileName" required></label>
          <p role="alert"></p>
          <div class="nl-actions">
            <button type="button" data-cancel>Cancelar</button>
            <button type="submit">${copy ? 'Crear copia' : 'Guardar nombre'}</button>
          </div>
        </form>`
      );
      const form = dialog.querySelector('[data-profile-form]');
      const input = form.querySelector('input');
      input.value = copy ? p.name + ' · copia' : p.name;
      input.select();
      form.querySelector('[data-cancel]').onclick = () => dialog.close();
      form.onsubmit = (event) => {
        event.preventDefault();
        const name = input.value.trim();
        if (!name || profiles.some((item) => (copy || item !== p) && item.name === name)) {
          form.querySelector('[role=alert]').textContent = name
            ? 'Elige un nombre diferente.' : 'Escribe un nombre para el perfil.';
          input.select();
          return;
        }
        dialog.close();
        if (copy) {
          profiles.push({ ...p, name, omit: [...p.omit] });
          switchProfile(profiles.length - 1);
        } else {
          p.name = name;
          render();
        }
        side.querySelector('[data-profile]').focus();
      };
      return;
    }
    if (
      b.hasAttribute('data-delete-profile') &&
      profiles.length > 1 &&
      confirm('¿Eliminar el perfil «' + p.name + '»?')
    ) {
      profiles.splice(state.active, 1);
      switchProfile(0);
    }
    if (b.hasAttribute('data-clear-image')) {
      p.image = '';
      p.solid = true;
      p.cover = 'design';
      page = -1;
      render();
    }
    if (
      b.hasAttribute('data-jpg') &&
      layout?.cover &&
      status.textContent !== 'Preparando páginas…'
    ) {
      downloadCover(layout.cover, p);
      logExport(app, book, { format: 'jpg', scope: 'Portada', profile: p.name, words: 0 });
    }
    if (
      b.hasAttribute('data-legal') &&
      (!p.legal || confirm('¿Reemplazar la página legal actual?'))
    ) {
      p.legal = [p.title, p.author, metadataText(p)].filter(Boolean).join('\n');
      render();
      jump('extra');
    }
  };
  find('[data-export-history]').onclick = () => {
    const entries = book.exportHistory || [];
    const labels = { ...formats, pdf: 'Impresión solicitada', jpg: 'JPG' };
    const rows = entries
      .map(
        ({ date, format, profile, scope, words }) =>
          `<li class="py-3 border-b border-nl-border"><strong>${esc(Object.hasOwn(labels, format) ? labels[format] : format)} · ${esc(scope)}</strong>
       <p>${esc(profile)}${format === 'jpg' ? '' : ' · ' + words.toLocaleString('es') + ' palabras'}</p>
       <time>${new Date(date).toLocaleString('es')}</time></li>`
      )
      .join('');
    panel(
      'Historial de exportaciones',
      rows
        ? `<p>De más reciente a más antigua. Se cuentan las palabras del manuscrito. Las solicitudes de impresión incluyen las canceladas. Los archivos no se guardan aquí.</p><ol>${rows}</ol>`
        : '<p>Aún no hay exportaciones. Elige un formato y pulsa <strong>Exportar edición</strong> para registrar la primera.</p>'
    );
  };
  publish.onclick = async () => {
    try {
      publish.disabled = true;
      publish.textContent = 'Generando…';
      const record = manuscriptRecord(book, p.format, p);
      await exportEdition(book, { ...p }, layout);
      logExport(app, book, record);
    } catch (error) {
      showToast(error.message, 'error');
    } finally {
      publish.disabled = layout.issues.some((i) => i.blocking);
      publish.textContent = 'Exportar edición';
    }
  };
  page = p.cover === 'none' ? 0 : -1;
  render(false);
}
