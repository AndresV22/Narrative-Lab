import '../../styles/atlas.css';
import { ic, esc, tag, enter } from '../series/shared.js';
import { sky, seal, heron, glyph } from './art.js';
import { uuid } from '../../core/utils.js';
import { addEntry, draft, templates, validateWorld, key, ref } from '../../domain/world/model.js';
import {
  mapRefs,
  checkImage,
  atlasKinds,
  usage,
  walkAtlas,
  atlasPosition,
  checkRange,
} from '../../domain/world/atlas.js';
import { directory } from '../../domain/world/directory.js';
import { protectedBook } from '../../domain/series.js';
import { atlasPages } from './pages.js';
const pages = Object.keys(atlasPages),
  sections = Object.values(atlasPages);
const btn = (title, a, i = '', c = '', pressed) =>
  `<button type="button" data-a="${esc(a)}" class="${c}"${pressed === undefined ? '' : ` aria-pressed="${pressed}"`}>${ic(i)}${esc(title)}</button>`;
const ico = (a, i, t) =>
  `<button type="button" class="icon" data-a="${esc(a)}" title="${t}" aria-label="${t}">${ic(i)}</button>`;
const opt = (obj, val) =>
  Object.entries(obj)
    .map(([k, t]) => `<option value="${esc(k)}" ${val == k ? 'selected' : ''}>${esc(t)}</option>`)
    .join('');
const sel = (id, label, obj, v) =>
  `<select id="${id}" name="${id}" aria-label="${label}">${opt(obj, v)}</select>`;
const field = (label, k, v = '', req = false, type = 'text') =>
  `<label>${esc(label)}<input type="${type}" name="${k}" value="${esc(v)}" ${req ? 'required' : ''} maxlength="95"></label>`;
const box = (x, c = '') => `<section class="box ${c}">${x}</section>`;
const block = (label, value) =>
  `<div class="textblock"><b class="kicker">${label}</b><p>${value}</p></div>`;
const badge = (i) => `<span class="badge">${typeof i === 'number' ? i : ic(i)}</span>`;
const info = (t) => `<div class="caption gap">${ic('circle-info')}${t}</div>`;
const link = (t, a, i = 'arrow-up-right-from-square') => btn(t, a, i, 'link');
const search = (id, t, v = '') =>
  `<div class="search">${ic('magnifying-glass')}<input type="search" placeholder="${t}" aria-label="${t}" id="${id}" value="${esc(v)}"></div>`;
const item = (label, sub, i, a, active = false, extra = '') =>
  `<button data-a="${esc(a)}" class="item ${active ? 'active' : ''} ${extra}" aria-pressed="${active}">${badge(i)}<span class="grow">${label}<small>${sub}</small></span>${ic('chevron-right')}</button>`;
const tabs = (entries, sel, act) =>
  `<div class="tabs">${entries.map(([id, t, i]) => btn(t, act + ':' + id, i, sel === id ? 'chosen' : '', sel === id)).join('')}</div>`;
const many = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const choice = (t, k, obj, v) => `<label>${t}${sel(k, t, obj, v)}</label>`;
const long = (t, k, v = '') =>
  `<label>${t}<textarea name="${k}" rows="2" maxlength="360">${esc(v)}</textarea></label>`;
const labelField = (t = 'Nombre', v = '') => field(t, 'title', v, true);
const categories = {
  Sustantivo: 'Sustantivo',
  Verbo: 'Verbo',
  Adjetivo: 'Adjetivo',
  Saludo: 'Saludo',
  Otro: 'Otro',
};
const unitLabel = (x, n) => esc(n === 1 ? { cristales: 'cristal', litros: 'litro' }[x] || x : x);

export function renderAtlas(app, owner, view) {
  const page = pages.indexOf(view),
    series = esc(owner.name);
  const top = (desc, buttons) =>
    `<div class="row crumb">${ic('layer-group')} ${series} ${ic('chevron-right')} ${sections[page][0]}</div><div class="spread top"><div class="grow"><h1>${sections[page][0]}</h1><p class="lead">${desc}</p></div><div class="row">${buttons}</div></div>`;
  const host = app.els.main;
  host.innerHTML =
    '<div class="nl-world nl-atlas"><div data-content></div><dialog aria-labelledby="caption"></dialog></div>';
  const root = host.firstElementChild,
    $ = (s) => root.querySelector(s),
    all = (s) => [...root.querySelectorAll(s)],
    main = $('[data-content]'),
    dlg = $('dialog');
  const w = draft(owner);
  w.geography ??= [];
  w.history ??= [];
  const incoming = app.state.atlasSelection || {};
  delete app.state.atlasSelection;
  // Los índices de la vista distinguen fichas nativas de entradas con el mismo id.
  const refs = new Map(),
    reverse = new Map();
  const catalog = directory(owner, w)
    .filter((row) => row.r.kind !== 'entry')
    .map((row) => {
      let id = 'native-' + row.i;
      while (w.entries.some((e) => e.id === id)) id += '-';
      refs.set(id, row.r);
      reverse.set(key(row.r), id);
      const original = owner.catalog?.find((c) => c.id === row.r.id);
      const event = owner.events?.find((c) => c.id === row.r.id);
      const book = app.workspace.books.find((b) => b.id === original?.origin?.bookId);
      return {
        id,
        kind: row.kind,
        origin: { label: book?.name || original?.origin?.label || owner.name },
        calendarId:
          original?.calendarId ||
          owner.calendars?.find((c) => c.name === book?.storyCalendar?.name)?.id,
        common: { ...(original?.common || event), name: row.title, description: row.summary },
      };
    });
  walkAtlas(w, (r) => (r.kind === 'entry' ? r : { ...r, id: reverse.get(key(r)) }));
  const nativeRef = (id) => ({ kind: refs.get(id).kind, id });
  let last = owner.world;
  function commit() {
    if (!root.isConnected || owner.world !== last)
      throw Error('La ficha ha cambiado. Vuelve a abrirla.');
    if (!owner.members && protectedBook(app.workspace, owner.id))
      throw Error('Esta entrega está protegida.');
    const next = structuredClone(w);
    walkAtlas(next, (r) => (r.kind === 'entry' ? r : refs.get(r.id)));
    for (const k of ['geography', 'history'])
      if (!next[k].length && !owner.world?.[k]) delete next[k];
    validateWorld({ ...owner, world: next }, app.workspace.books);
    owner.world = next;
    last = next;
    owner.updatedAt = new Date().toISOString();
    app.persist();
  }
  const byId = (id) => w.entries.find((e) => e.id === id) || catalog.find((e) => e.id === id),
    get = (r) => byId(r?.id),
    title = (t) => esc(t?.title || t?.common?.name || t?.common?.title),
    nameOf = (r) => title(get(r)),
    textOf = (e) => esc(e?.summary || e?.common?.content || e?.common?.description || ''),
    of = (k) => w.entries.filter((e) => e.kind === k);
  const list = (a) =>
    Object.fromEntries(a.map((e) => [e.id, e.title || e.common?.name || e.common?.title]));
  const places = () => w.geography.map((g) => get(g.place)),
    port = w.geography.find((g) => g.place.kind !== 'entry')?.place || w.geography[0]?.place,
    parent = (r) => w.geography.find((g) => g.place.id === r.id)?.parent;
  const placeRef = (id) => w.geography.find((g) => g.place.id === id)?.place,
    placeType = (r) => esc(get(r)?.details?.type || 'Lugar vinculado');
  const norm = (s) =>
      s
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, ''),
    count = (n, s, p) => n + ' ' + (n === 1 ? s : p);

  const dateOf = (r) => get(r)?.details || get(r)?.common || {};
  const time = (r) => atlasPosition(dateOf(r), owner, get(r)?.calendarId);
  const byDate = (a, b) => {
    const l = time(a.event),
      r = time(b.event);
    return (
      l.group.localeCompare(r.group) ||
      l.day - r.day ||
      (l.from != null && r.from != null ? l.from - r.from : 0)
    );
  };
  const first = (k) => of(k)[0]?.id;
  let lang = incoming.lang || first('language'),
    word = incoming.word,
    animal = incoming.animal || first('species'),
    mode = incoming.mode || first('system'),
    ability = byId(mode)?.details.rules[0].id,
    uses = 2,
    place = placeRef(incoming.place) || port,
    mapId = incoming.mapId || first('atlasMap'),
    pin = incoming.pin || byId(mapId)?.details.pins[0]?.id,
    zoom = 100,
    placing = '',
    era = incoming.era ?? of('era')[Math.floor(of('era').length / 2)]?.id,
    hist = incoming.hist,
    q = '',
    part = '',
    submit,
    historyPlace = incoming.historyPlace || '';
  function go(n, extra = {}) {
    app.state.atlasSelection = {
      animal,
      place: place?.id,
      mapId,
      pin,
      era,
      hist,
      historyPlace,
      ...extra,
    };
    if (owner.members) enter(app, owner, pages[n]);
    else app.setView(pages[n]);
  }
  function empty() {
    const starts = [
      [
        lang,
        'Crea un idioma para empezar su diccionario. Por ejemplo, Talés, la lengua de los fareros.',
        'Nuevo idioma',
        'newLang',
      ],
      [
        animal,
        'Describe una especie y después registra sus ejemplares, como Alba, la garza de bruma.',
        'Nueva especie',
        'newSpecies',
      ],
      [
        mode,
        'Crea un sistema con su primera regla. Por ejemplo, encender una baliza cuesta dos cristales.',
        'Nuevo sistema',
        'newSystem',
      ],
      [
        place,
        'Crea un territorio o vincula un lugar existente para comenzar el árbol.',
        'Añadir territorio',
        'newRegion',
      ],
      [
        mapId,
        place
          ? 'Sube una imagen de tu mundo y sitúa los lugares con marcadores.'
          : 'Primero crea o vincula un lugar en Geografía para situar tu mapa.',
        place ? 'Subir mapa' : 'Ir a Geografía',
        place ? 'upload' : 'page:3',
      ],
      [
        of('era').length || w.history.length,
        'Define la primera era y añade hitos o sucesos existentes.',
        'Nueva era',
        'newEra',
      ],
    ][page];
    if (!starts[0])
      return (
        top('', '') +
        box(
          '<h2>' +
            starts[1] +
            '</h2><div class="row gap">' +
            btn(starts[2], starts[3], 'plus', 'primary') +
            (page === 3 ? btn('Vincular lugar', 'attach', 'link') : '') +
            '</div>'
        )
      );
  }
  const calendarField = () =>
    owner.members
      ? choice('Calendario', 'calendar', {
          '': 'Civil',
          ...Object.fromEntries(owner.calendars.map((c) => [c.id, c.name])),
        })
      : '';
  const timeFields = (d = {}) =>
    '<div class="formgrid">' +
    field('Hora de inicio', 'startTime', d.startTime, false, 'time') +
    field('Fecha de fin', 'endDate', d.endDate) +
    field('Hora de fin', 'endTime', d.endTime, false, 'time') +
    '</div>';
  const timeValues = (f) =>
    Object.fromEntries(
      ['startTime', 'endDate', 'endTime'].map((k) => [
        k,
        f.precision === 'unknown' ? '' : f[k] || '',
      ])
    );
  const dateHelp = () => info('Fecha civil como 05/04/1912 o de tu calendario como 3 Bruma 12.');
  function newHistory(existing = false) {
    const available = catalog.filter(
      (e) => e.kind === 'event' && !w.history.some((h) => h.event.id === e.id)
    );
    if (existing && !available.length)
      return modal(
        'Vincular suceso',
        '<p>No hay sucesos disponibles. Crea un suceso en Línea de tiempo o añade un hito.</p>' +
          btn('Volver', 'close')
      );
    const origin = existing
      ? choice(
          'Suceso de la línea de tiempo',
          'event',
          Object.fromEntries(available.map((e) => [e.id, e.common.name + ' · ' + e.origin.label]))
        )
      : labelField('Acontecimiento') +
        calendarField() +
        field('Fecha', 'date') +
        dateHelp() +
        timeFields() +
        choice('Precisión', 'precision', {
          exact: 'Exacta',
          approximate: 'Aproximada',
          unknown: 'Sin fecha',
        }) +
        long('Qué ocurrió', 'summary');
    modal(
      existing ? 'Vincular suceso' : 'Nuevo hito',
      origin +
        choice('Era', 'era', { '': 'Sin era', ...list(of('era')) }, era) +
        choice('Lugar', 'place', { '': 'Sin lugar', ...opts() }, page === 3 ? place.id : port?.id) +
        info('El orden del relato se conserva.'),
      'Guardar',
      (f) => {
        const d = existing
          ? dateOf(nativeRef(f.event))
          : {
              ...timeValues(f),
              dateLabel: f.precision === 'unknown' ? '' : f.date,
              precision: f.precision,
              ...(f.calendar ? { calendarId: f.calendar } : {}),
            };
        if (f.era)
          checkRange(
            byId(f.era).details,
            { ...d, calendarId: d.calendarId || byId(f.event)?.calendarId },
            owner
          );
        const event = existing ? nativeRef(f.event) : ref(make('milestone', f, d));
        hist = uuid();
        era = f.era;
        historyPlace = '';
        w.history.push({
          id: hist,
          event,
          era: f.era ? ref(f.era) : null,
          place: placeRef(f.place) || null,
        });
      }
    );
  }
  function newEra() {
    modal(
      'Nueva era',
      labelField() +
        long('Descripción', 'summary') +
        calendarField() +
        field('Desde', 'start', '', true) +
        field('Hasta · deja vacío si continúa', 'end') +
        dateHelp(),
      'Crear era',
      (f) => {
        const id = make('era', f, {
          dateLabel: f.start,
          endDate: f.end || null,
          ...(f.calendar ? { calendarId: f.calendar } : {}),
        });
        validateWorldForEra(id);
        era = id;
        historyPlace = '';
      }
    );
  }
  function validateWorldForEra(id) {
    const d = byId(id).details,
      a = atlasPosition(d, owner),
      b = d.endDate ? atlasPosition({ ...d, dateLabel: d.endDate }, owner) : a;
    if (!Number.isFinite(a.day) || !Number.isFinite(b.day) || a.group !== b.group || a.day > b.day)
      throw Error('Comprueba las fechas. El final debe ser posterior o igual al inicio.');
  }
  function editAssociation() {
    const h = w.history
      .filter((h) => (!era || h.era?.id === era) && (!historyPlace || h.place?.id === historyPlace))
      .sort(byDate);
    const original = h.find((x) => x.id === hist) || h[0];
    let selected = original;
    modal(
      'Editar vínculo histórico',
      choice('Era', 'era', { '': 'Sin era', ...list(of('era')) }, selected.era?.id) +
        choice('Lugar', 'place', { '': 'Sin lugar', ...opts() }, selected.place?.id) +
        (selected.event.kind !== 'entry'
          ? '<label><input type="checkbox" name="remove"> Retirar de Historia y conservar el suceso en Línea de tiempo</label>'
          : ''),
      'Aplicar',
      (f) => {
        selected = w.history.find((x) => x.id === original.id);
        if (f.remove) w.history.splice(w.history.indexOf(selected), 1);
        else {
          const d = dateOf(selected.event);
          if (f.era)
            checkRange(
              byId(f.era).details,
              { ...d, calendarId: d.calendarId || get(selected.event).calendarId },
              owner
            );
          selected.era = f.era ? ref(f.era) : null;
          selected.place = placeRef(f.place) || null;
        }
        hist = selected.id;
        era = f.remove ? '' : f.era;
        historyPlace = '';
      }
    );
  }

  function render(focus = '') {
    const scroll = $('.chart'),
      coords = scroll && [scroll.scrollLeft, scroll.scrollTop];
    const intro = empty();
    main.innerHTML =
      intro || [dictionary, bestiary, systems, geography, atlas, historyView][page]();
    if (intro) return;
    if (page === 0) lexicon();
    if (page === 2) calculate();
    if (page === 4)
      all('.pin').forEach((el) => {
        const b = el.querySelector('b'),
          x = parseFloat(el.style.left),
          y = parseFloat(el.style.top);
        if (y < 15) {
          el.classList.add('below');
        }
        if (y > 88) {
          b.style.top = 'auto';
          b.style.bottom = '100%';
        }
        if (x < 22) b.style.left = '16px';
        if (x > 78) b.style.right = '16px';
      });
    if (coords && $('.chart')) $('.chart').scrollTo(...coords);
    if (focus)
      root.querySelector('[data-a="' + CSS.escape(focus) + '"]')?.focus({ preventScroll: true });
  }
  function dictionary() {
    const language = byId(lang),
      words = of('term').filter((e) => e.details.language.id === lang);
    return (
      top(
        'Reúne palabras, pronunciaciones y ejemplos de uso.',
        btn('Nuevo idioma', 'newLang', 'plus') + btn('Nueva palabra', 'newWord', 'plus', 'primary')
      ) +
      tabs(
        of('language').map((e) => [e.id, e.title]),
        lang,
        'lang'
      ) +
      `<section class="band spread"><div class="row">${glyph(of('language').indexOf(byId(lang)) % 2)}<div><b class="kicker">${language.details.script ? esc(language.details.script) : 'Idioma'} · ${count(words.length, 'palabra', 'palabras')}</b><h2>${title(language)}</h2></div></div><div class="grow" style="min-width:160px;padding:0 14px"><p>${textOf(language)}</p></div>${btn('Ver idioma', 'language', 'book-open')}${modify(language)}</section>
<div class="strip">${search('word', 'Buscar palabra, variante o significado…', q)}${sel('part', 'Filtrar por categoría', { '': 'Todas las categorías', ...Object.fromEntries(words.map((e) => [e.details.part, e.details.part])) }, part)}</div>
<div class="grid"><section class="box noPad" id="words"></section><div id="definition"></div></div>`
    );
  }
  function lexicon() {
    const terms = of('term')
      .filter(
        (e) =>
          e.details.language.id === lang &&
          (!part || e.details.part === part) &&
          norm([e.title, e.summary, ...e.details.variants].join(' ')).includes(norm(q.trim()))
      )
      .sort((a, b) => a.title.localeCompare(b.title, 'es'));
    const pick = terms.find((e) => e.id === word) || terms[0];
    $('#words').innerHTML =
      `<div class="lex hd"><div>Palabra</div><div>Significado</div><small>Categoría</small></div>` +
      terms
        .map(
          (e) =>
            `<button class="lex ${e === pick ? 'active' : ''}" data-a="word:${esc(e.id)}" aria-pressed="${e === pick}"><strong>${title(e)}</strong><span>${textOf(e)}</span><small>${esc(e.details.part)}</small>${ic('chevron-right')}</button>`
        )
        .join('') +
      (pick
        ? ''
        : '<p class="emptytext">Sin coincidencias. Prueba otro significado o añade una palabra.</p>');
    const d = pick?.details;
    $('#definition').innerHTML = pick
      ? box(
          `<div class="spread"><b class="kicker">${title(byId(lang))} · ${esc(d.part)}</b>${ico('editWord:' + pick.id, 'pen', 'Editar palabra')}</div><h2 class="bigword">${title(pick)}</h2><p>/${esc(d.pronunciation)}/</p><div class="line"></div><div class="story">${textOf(pick)}</div>${d.variants.length ? block('Variantes', d.variants.map(esc).join(', ')) : ''}${d.example ? `<div class="example"><div class="story">«${esc(d.example)}»</div><p>${esc(d.translation)}</p></div>` : ''}${d.related.length ? block('Palabras relacionadas', d.related.map((r) => link(get(r).title, 'word:' + r.id, 'link')).join(' ')) : ''}`
        )
      : box(
          '<h2>Amplía el idioma</h2><p>Escribe una palabra y explica qué significa.</p>' +
            btn('Nueva palabra', 'newWord', 'plus', 'primary')
        );
  }
  function bestiary() {
    const e = byId(animal),
      d = e.details,
      isOne = e.kind === 'creature',
      species = isOne ? get(d.species) : e;
    const related = of('creature').filter((x) => x.details.species.id === species.id);
    return (
      top(
        'Distingue los rasgos de una especie de los de cada ejemplar.',
        btn('Nueva especie', 'newSpecies', 'plus') +
          btn('Nueva criatura', 'newCreature', 'plus', 'primary')
      ) +
      tabs(
        [
          ['species', 'Especies', 'leaf'],
          ['creature', 'Criaturas', 'paw'],
        ],
        e.kind,
        'fauna'
      ) +
      `<div class="grid"><div>${box(`${/garza/i.test(species.title) ? `<div class="plate">${heron(isOne)}<small>BESTIARIO &nbsp; / &nbsp; LÁMINA 01</small></div>` : ''}<div class="pad"><div class="spread"><h2 class="artTitle">${title(e)}</h2>${modify(e)}<div class="row">${e.tags.map((t) => tag(t)).join('')}</div></div><p class="gap">${textOf(e)}</p><div class="detailGrid">${block('Señas distintivas', esc(d.traits))}${block('Comportamiento', esc(d.behavior || 'Por documentar'))}</div>${d.weakness ? block('Vulnerabilidad', esc(d.weakness)) : ''}</div>`, 'noPad')}</div>
<div class="stack">${box(`<h2>${isOne ? 'Especie' : 'Ejemplares conocidos'}</h2>${isOne ? item(title(species), 'Ver rasgos compartidos', 'leaf', 'animal:' + species.id) : related.map((x) => item(title(x), nameOf(x.details.location), 'crow', 'animal:' + x.id)).join('') || '<p>Añade la primera criatura de esta especie.</p>'}${isOne ? '' : link('Añadir ejemplar', 'newCreature', 'plus')}`)}
${box(`<h2>${isOne ? 'Última ubicación' : 'Hábitat'}</h2>${(isOne ? [d.location].filter(Boolean) : d.habitats).map((r) => item(nameOf(r), nameOf(parent(r)), 'location-dot', 'place:' + r.id)).join('')}${(isOne ? d.location : d.habitats[0]) ? link('Ver en el mapa', 'locate:' + (isOne ? d.location : d.habitats[0]).id, 'map') : link('Explorar geografía', 'page:3', 'map')}`)}
${box(
  `<h3>${isOne ? 'Vínculos' : 'Índice de especies'}</h3>${
    isOne
      ? d.connections
          .map((r) => item(nameOf(r), 'Personaje del catálogo', 'user', 'detail:' + r.id))
          .join('') || info('Sin vínculos todavía.')
      : of('species')
          .map((x) =>
            item(
              title(x),
              count(
                of('creature').filter((y) => y.details.species.id === x.id).length,
                'ejemplar',
                'ejemplares'
              ),
              'leaf',
              'animal:' + x.id,
              x === e
            )
          )
          .join('')
  }`
)}
${
  isOne
    ? box(
        '<h3>Otras criaturas</h3>' +
          of('creature')
            .map((x) => item(title(x), nameOf(x.details.species), 'paw', 'animal:' + x.id, x === e))
            .join('')
      )
    : ''
}</div></div>`
    );
  }
  const rule = () => byId(mode).details.rules.find((r) => r.id === ability);
  function systems() {
    const e = byId(mode),
      d = e.details,
      r = rule();
    return (
      top(
        'Documenta qué permite cada sistema y comprueba el coste de usarlo.',
        btn('Nuevo sistema', 'newSystem', 'plus', 'primary')
      ) +
      tabs(
        [
          ['magic', 'Magia', 'wand-magic-sparkles'],
          ['technology', 'Tecnología', 'tower-broadcast'],
        ],
        d.mode,
        'mode'
      ) +
      `<section class="band spread"><div class="row grow">${seal(d.mode === 'magic' ? 'faith' : 'guild')}<div class="grow"><b class="kicker">${esc(d.source)}</b><h2>${title(e)}</h2><p class="lead">${textOf(e)}</p></div></div>${modify(e)}${sel('system', 'Sistema', list(of('system').filter((x) => x.details.mode === d.mode)), mode)}</section>
<div class="grid"><div class="stack">${box(`<div class="spread"><h2>Reglas de uso</h2>${link('Editar regla', 'editRule', 'pen')}${d.rules.length>1 ? link('Eliminar regla','dropRule','trash') : '<small>El sistema necesita al menos una regla.</small>'}${link('Añadir regla', 'newRule', 'plus')}</div>${d.rules.map((x) => item(esc(x.name), x.cost + ' ' + unitLabel(x.resource, x.cost) + ' por uso', 'bolt', 'ability:' + x.id, x === r)).join('')}<hr>${block('Condiciones', esc(r.condition))}${block('Si se supera el límite', esc(r.consequence))}${d.users.length ? block('Quién lo usa', d.users.map((x) => link(get(x).title, 'detail:' + x.id, 'shield-halved')).join('')) : ''}`)}</div>
${box(`<h2>Probar una escena</h2><p>${esc(r.name)}</p><div class="split gap"><div><b class="kicker">Coste por uso</b><div class="story">${r.cost} ${unitLabel(r.resource, r.cost)}</div></div><div><b class="kicker">Límite</b><div class="story">${r.limit} ${esc(r.period)}</div></div></div><label class="gap">Número de usos<input id="uses" type="number" min="1" max="9999" step="1" value="${uses}"></label><div id="cost" aria-live="polite"></div>${info('Es una simulación. El manuscrito se conserva intacto.')}`)}</div>`
    );
  }
  function calculate() {
    const r = rule(),
      n = $('#uses').valueAsNumber,
      calc = usage(r, n),
      ok = calc?.allowed;
    if (!calc) {
      $('#cost').innerHTML = info('Escribe un entero entre 1 y 9999.');
      return;
    }
    uses = n;
    $('#cost').innerHTML =
      `<div class="result ${ok ? '' : 'warn'}"><small>Coste total previsto</small><div class="stat">${calc.cost.toLocaleString('es')} ${unitLabel(r.resource, n * r.cost)}</div><div class="meter">${many(Math.min(10, r.limit), (i) => '<i class="' + (i < (n / r.limit) * Math.min(10, r.limit) ? 'on' : '') + '"></i>')}</div><b>${ic(ok ? 'circle-check' : 'triangle-exclamation')} ${ok ? 'Dentro del límite' : 'Límite superado'} · ${n} de ${r.limit}</b><p>${ok ? 'Comprueba también las condiciones de la regla.' : esc(r.consequence)}</p></div>`;
  }
  const displayPlace = (r) =>
    !r
      ? 'Sin lugar'
      : nameOf(r) +
        (places().filter((e) => title(e) === nameOf(r)).length > 1 && get(r).origin
          ? ' · ' + esc(get(r).origin.label)
          : '');
  const chain = (r) => (r ? [...chain(parent(r)), r] : []);
  const hitAt = (r) => w.history.filter((h) => h.place?.id === r.id).sort(byDate);
  const mapAt = (r) =>
    of('atlasMap').filter((e) => e.details.pins.some((p) => p.place.id === r.id));
  function detachPlace() {
    const dependencies = new Set();
    for (const e of w.entries) {
      if (!e.details) continue;
      mapRefs(structuredClone(e.details), (r) => {
        if (r.id === place.id) dependencies.add(e.title);
        return r;
      });
    }
    for (const h of hitAt(place)) dependencies.add(get(h.event).title || get(h.event).common.name);
    if (dependencies.size)
      return modal(
        'Lugar en uso',
        '<p>Reasigna primero este lugar en las fichas o marcadores siguientes.</p><p>' +
          [...dependencies].map(esc).join(' · ') +
          '</p>' +
          btn('Volver', 'close')
      );
    const children = w.geography.filter((g) => g.parent?.id === place.id);
    const alternatives = Object.fromEntries(
      Object.entries(opts()).filter(([id]) => !chain(placeRef(id)).some((r) => r.id === place.id))
    );
    return modal(
      'Retirar del árbol',
      '<p>Se conservará la ficha original de «' +
        nameOf(place) +
        '».</p>' +
        (children.length
          ? choice(
              'Mover sus ubicaciones a',
              'parent',
              { '': 'Nivel superior', ...alternatives },
              parent(place)?.id
            )
          : ''),
      'Retirar',
      (f) => {
        for (const node of children) node.parent = placeRef(f.parent) || null;
        w.geography = w.geography.filter((g) => g.place.id !== place.id);
      },
      true
    );
  }
  function geography() {
    const e = get(place),
      path = chain(place),
      events = hitAt(place);
    function branch(r, depth = 0) {
      return (
        item(
          nameOf(r),
          esc(get(r).origin?.label || placeType(r)),
          ['globe', 'mountain-sun', 'location-dot', 'location-dot'][Math.min(3, depth)],
          'place:' + r.id,
          place.id === r.id,
          'ind' + Math.min(3, depth)
        ) +
        w.geography
          .filter((g) => g.parent?.id === r.id)
          .map((g) => branch(g.place, depth + 1))
          .join('')
      );
    }
    return (
      top(
        'Explora cada territorio, desde el archipiélago hasta sus puertos.',
        btn('Vincular lugar', 'attach', 'link') +
          btn('Añadir territorio', 'newRegion', 'plus', 'primary')
      ) +
      `<div class="grid reverse"><div>${box(
        `<div class="spread"><h2>Territorios</h2>${tag(String(places().length))}</div><div class="tree gap">${w.geography
          .filter((g) => !g.parent)
          .map((g) => branch(g.place))
          .join('')}</div>`,
        'smallbox'
      )}</div><div class="stack">${box(
        `${e.origin ? `<div class="landscape">${sky()}</div>` : ''}<div class="pad"><div class="row caption">${path.map((r) => nameOf(r)).join(ic('chevron-right'))}</div><div class="spread gap"><h2 class="big">${nameOf(place)}</h2>${e.kind === 'region' ? modify(e) : ''}${btn('Cambiar ubicación', 'move', 'sitemap')}</div><p class="gap">${textOf(e) || 'Sin descripción.'}</p>${e.origin ? info('Ficha de «' + esc(e.origin.label) + '» · Catálogo de la serie') : ''}
<div class="row gap">${mapAt(place).length ? btn('Ver en el mapa', 'locate:' + place.id, 'map', 'primary') : btn('Localizar en mapa', 'locate:' + place.id, 'location-dot')}${btn('Añadir dentro', 'newRegion', 'plus')}${e.origin ? link('Retirar del árbol', 'detachPlace', 'link-slash') : ''}</div></div>`,
        'noPad'
      )}
<div class="split">${box(`<h2>Historia del lugar</h2>${events.map((h) => item(nameOf(h.event), esc(dateOf(h.event).dateLabel || 'Sin fecha'), 'calendar-days', 'event:' + h.id)).join('') || info('Aún no hay acontecimientos vinculados.')}${link('Nuevo hito', 'newHist', 'plus')}`)}
${box(
  `<h2>En este lugar</h2>${of('species')
    .filter((x) => x.details.habitats.some((r) => r.id === place.id))
    .map((x) => item(title(x), 'Especie', 'paw', 'animal:' + x.id))
    .join('')}${of('creature')
    .filter((x) => x.details.location?.id === place.id)
    .map((x) => item(title(x), 'Criatura', 'crow', 'animal:' + x.id))
    .join('')}${w.geography
    .filter((g) => g.parent?.id === place.id)
    .map((g) => item(nameOf(g.place), placeType(g.place), 'location-dot', 'place:' + g.place.id))
    .join('')}${link('Explorar territorios', 'page:4', 'map')}`
)}</div></div></div>`
    );
  }
  const chart = () => byId(mapId).details;
  function atlas() {
    const m = chart(),
      pins = m.pins,
      selected = pins.find((p) => p.id === pin),
      r = selected?.place,
      e = get(r),
      hits = r ? hitAt(r) : [];
    return (
      top(
        'Elige un marcador para ver el lugar y los sucesos de su historia.',
        btn('Subir mapa', 'upload', 'image') + btn('Añadir marcador', 'placePin', 'plus', 'primary')
      ) +
      `<div class="grid atlas">${box(
        `<div class="spread maphead">${ic('map')}${modify(byId(mapId))}${sel('mapId', 'Mapa', list(of('atlasMap')), mapId)}<div class="row">${ico('minus', 'minus', 'Alejar')}<button data-a="fit" title="Ajustar al marco">${zoom}%</button>${ico('plus', 'plus', 'Acercar')}</div></div>${placing ? `<div class="inset spread"><b>Señala en el mapa dónde está ${title(byId(placing))}.</b>${btn('Cancelar', 'cancelPin')}</div>` : ''}
<div class="chart"><div class="mapframe ${placing ? 'put' : ''}" style="width:${zoom}%"><img src="${m.imageDataUrl}" width="${m.width}" style="aspect-ratio:${m.width}/${m.height}" alt="${title(byId(mapId))}" draggable="false">${pins.map((p, i) => `<button class="pin ${p.id === pin ? 'active' : ''}" style="left:${p.x * 100}%;top:${p.y * 100}%" data-a="pin:${esc(p.id)}" aria-pressed="${p.id === pin}" aria-label="${i + 1}. ${nameOf(p.place)}"><span><i>${i + 1}</i></span><b>${nameOf(p.place)}</b></button>`).join('')}</div></div>
<div class="spread mapfoot"><span class="caption">${ic('compass')} ${nameOf(m.area)} · ${m.width} × ${m.height} px</span>${link('Ver geografía', 'place:' + m.area.id, 'sitemap')}</div>`,
        'noPad mapbox'
      )}
${box(`<div class="spread"><h2>Lugares</h2>${tag(String(pins.length))}</div><section>${pins.map((p, i) => item(displayPlace(p.place), nameOf(parent(p.place)) || placeType(p.place), i + 1, 'pin:' + p.id, p === selected)).join('') || '<p>Usa «Añadir marcador» para situar tu primer lugar.</p>'}</section>${r ? `<hr><div class="mapDetail"><b class="kicker">${placeType(r)}</b><h3>${nameOf(r)}</h3><p style="margin:7px 0 12px">${textOf(e) || 'Ficha de «' + esc(e.origin.label) + '».'}</p>${btn('Abrir lugar', 'place:' + r.id, 'location-dot', 'primary full')}${hits.length ? link(count(hits.length, 'acontecimiento', 'acontecimientos'), 'eventsAt:' + r.id, 'calendar-days') : ''}<div class="spread">${link('Mover', 'movePin', 'arrows-up-down-left-right')}${ico('removePin', 'trash', 'Retirar marcador')}</div></div>` : ''}`, 'pinlist')}</div>${info('Cada marcador enlaza una ficha. Retirarlo conserva el lugar y su historia.')}`
    );
  }
  const year = (r) => {
    const d = dateOf(r),
      slot = time(r);
    if (slot.group === '~') return 'Sin fecha';
    if (slot.group.startsWith('fiction:')) return 'Sin equivalencia';
    return esc(d.dateLabel?.split('/').at(-1) || '');
  };
  function historyView() {
    const eras = of('era').sort((a, b) => byDate({ event: ref(a.id) }, { event: ref(b.id) }));
    const shown = w.history
      .filter((h) => (!era || h.era?.id === era) && (!historyPlace || h.place?.id === historyPlace))
      .sort(byDate);
    const current = shown.find((h) => h.id === hist) || shown[0],
      d = current && dateOf(current.event),
      ev = current && get(current.event);
    return (
      top(
        'Sitúa los hechos del mundo en el tiempo sin cambiar el orden del relato.',
        btn('Vincular suceso', 'nativeHistory', 'link') +
          btn('Nueva era', 'newEra', 'plus') +
          btn('Nuevo hito', 'newHist', 'plus', 'primary')
      ) +
      `<div class="eras">${eras.map((e) => `<button data-a="era:${esc(e.id)}" class="${e.id === era ? 'chosen' : ''}" aria-pressed="${e.id === era}">${ic(e.id === 'velas' ? 'sailboat' : e.id === 'luces' ? 'tower-observation' : 'moon')}<small>${esc(e.details.dateLabel.split('/').at(-1))} – ${esc(e.details.endDate?.split('/').at(-1) || 'presente')}</small><b>${title(e)}</b></button>`).join('')}</div>
<div class="strip">${btn('Todas las eras', 'allEras', 'layer-group', !era ? 'chosen' : '')}${sel('historyPlace', 'Filtrar por lugar', { '': 'Todos los lugares', ...Object.fromEntries(places().map((e) => [e.id, (e.title || e.common.name) + (e.origin ? ' · ' + e.origin.label : '')])) }, historyPlace)}<small>${count(shown.length, 'acontecimiento', 'acontecimientos')}</small></div>
<div class="grid"><div>${box(`<div class="eraTitle"><h2>${era ? title(byId(era)) : 'Historia del mundo'}</h2>${era ? modify(byId(era)) : ''}<p class="lead">${era ? textOf(byId(era)) : 'Fechas del mundo por orden cronológico.'}</p></div><div class="timeline">${shown.map((h) => `<button class="event ${current === h ? 'chosen' : ''}" data-a="event:${esc(h.id)}"><span class="date">${year(h.event)}<small>${dateOf(h.event).precision === 'approximate' ? 'Aprox.' : esc(dateOf(h.event).dateLabel?.slice(0, 5))}</small></span><i class="dot"></i><span><b>${nameOf(h.event)}</b><small>${ic('location-dot')} ${displayPlace(h.place)}</small></span>${ic('chevron-right')}</button>`).join('') || '<p class="emptytext">No hay sucesos para este filtro. Elige otro lugar o añade un hito.</p>'}</div>`)}</div>
<div>${ev ? box(`<div class="landscape">${sky(true)}</div><div class="pad"><b class="kicker">${ev.origin ? 'Suceso de «' + esc(ev.origin.label) + '»' : 'Hito histórico'}</b><h2 style="margin-top:7px">${title(ev)}</h2><p class="lead">${ic('calendar-days')} ${esc(d.dateLabel || 'Sin fecha')} ${esc(d.startTime)} ${d.endDate || d.endTime ? ' – ' + esc(d.endDate || '') + ' ' + esc(d.endTime || '') : ''} ${d.precision === 'approximate' ? '· Fecha aproximada' : ''}</p><p class="gap">${textOf(ev)}</p><hr>${tag(get(current.era)?.title || 'Sin era', 'hourglass-half')}${ev.kind === 'milestone' ? modify(ev) : ''}${link('Editar vínculo', 'editHistory', 'pen')}${current.place ? item(nameOf(current.place), 'Abrir lugar', 'location-dot', 'place:' + current.place.id) : ''}${current.place && mapAt(current.place).length ? btn('Ver en el mapa', 'locate:' + current.place.id, 'map', 'full') : ''}</div>`, 'noPad') : btn('Quitar filtros', 'resetEra', 'filter')}</div></div>`
    );
  }
  let refresh, aFocus;
  function linked(label, items, values = []) {
    if (!items.length) return '';
    return `<details class="inset"><summary>${esc(label)} · ${values.length}</summary>${items.map((e) => `<label class="row"><input type="checkbox" name="related" value="${esc(e.id)}" ${values.some((r) => r.id === e.id) ? 'checked' : ''}>${title(e)} ${e.origin ? ' · ' + esc(e.origin.label) : ''}</label>`).join('')}</details>`;
  }
  function selectedRefs() {
    return all('dialog [name=related]:checked').map((el) =>
      refs.has(el.value) ? nativeRef(el.value) : ref(el.value)
    );
  }
  const modify = (e) =>
    e ? ico('edit:' + e.id, 'pen', 'Editar ' + atlasKinds[e.kind].toLowerCase()) : '';
  function edit(id) {
    const e = byId(id),
      d = e.details;
    const groups = w.entries.filter((x) =>
      ['culture', 'organization', 'faction', 'civilization'].includes(x.kind)
    );
    const fields = {
      language: () =>
        field('Escritura', 'script', d.script, true) +
        long('Gramática', 'grammar', d.grammar) +
        linked('Hablantes', groups, d.speakers),
      species: () =>
        field('Señas distintivas', 'traits', d.traits, true) +
        long('Comportamiento', 'behavior', d.behavior) +
        long('Vulnerabilidad', 'weakness', d.weakness) +
        linked('Hábitats', places(), d.habitats),
      creature: () =>
        choice('Especie', 'species', list(of('species')), d.species.id) +
        choice('Última ubicación', 'where', { '': 'Sin ubicación', ...opts() }, d.location?.id) +
        field('Señas distintivas', 'traits', d.traits, true) +
        long('Comportamiento', 'behavior', d.behavior) +
        linked(
          'Personajes',
          catalog.filter((x) => x.kind === 'character'),
          d.connections
        ),
      system: () =>
        field('Fuente', 'source', d.source, true) +
        linked(
          'Quién lo usa',
          [...groups, ...catalog.filter((x) => x.kind === 'character')],
          d.users
        ),
      region: () => field('Tipo de territorio', 'type', d.type, true),
      atlasMap: () =>
        choice('Territorio representado', 'area', opts(), d.area.id) +
        '<label>Reemplazar imagen (opcional)<input type="file" name="img" accept="image/png,image/jpeg,image/webp"></label><p>Los marcadores conservarán sus porcentajes. Revisa su ubicación antes de confirmar.</p><div data-preview></div>',
      era: () =>
        field('Desde', 'dateLabel', d.dateLabel, true) +
        field('Hasta', 'endDate', d.endDate) +
        dateHelp(),
      milestone: () =>
        field('Fecha', 'dateLabel', d.dateLabel) +
        timeFields(d) +
        choice(
          'Precisión',
          'precision',
          { exact: 'Exacta', approximate: 'Aproximada', unknown: 'Sin fecha' },
          d.precision
        ) +
        dateHelp(),
    };
    modal(
      'Editar ' + atlasKinds[e.kind].toLowerCase(),
      labelField('Nombre', e.title) +
        long('Descripción', 'summary', e.summary) +
        fields[e.kind]() +
        link('Eliminar ficha', 'remove:' + id, 'trash'),
      'Guardar cambios',
      async (f) => {
        const changes = {};
        for (const name of [
          'script',
          'grammar',
          'traits',
          'behavior',
          'weakness',
          'source',
          'type',
          'dateLabel',
          'precision',
        ])
          if (name in f) changes[name] = f[name];
        switch (e.kind) {
          case 'language':
            changes.speakers = selectedRefs();
            break;
          case 'species':
            changes.habitats = selectedRefs();
            break;
          case 'creature':
            Object.assign(changes, {
              species: ref(f.species),
              location: placeRef(f.where) || null,
              connections: selectedRefs(),
            });
            break;
          case 'system':
            changes.users = selectedRefs();
            break;
          case 'atlasMap': {
            changes.area = placeRef(f.area);
            if (f.img?.size) {
              const newImage = await readImage(f.img);
              if (!newImage) return;
              if (!confirm('¿Reemplazar la imagen y conservar los puntos mostrados?'))
                return 'Se mantiene la imagen original.';
              Object.assign(changes, newImage);
            }
            break;
          }
          case 'milestone':
            Object.assign(changes, timeValues(f));
            if (f.precision === 'unknown') changes.dateLabel = '';
            break;
          case 'era':
            changes.endDate = f.endDate || null;
            break;
        }
        const current = byId(id);
        Object.assign(current.details, changes);
        if (current.kind === 'era') {
          validateWorldForEra(id);
          for (const h of w.history.filter((h) => h.era?.id === id)) {
            const d = dateOf(h.event);
            checkRange(
              current.details,
              { ...d, calendarId: d.calendarId || get(h.event).calendarId },
              owner
            );
          }
        }
        Object.assign(current, {
          title: f.title,
          summary: f.summary,
          revision: current.revision + 1,
        });
      }
    );
    if (e.kind === 'atlasMap')
      $('dialog [name=img]').onchange = async (ev) => {
        const preview = $('[data-preview]');
        preview.textContent = '';
        try {
          const image = await readImage(ev.target.files[0]);
          if (!image) return;
          preview.innerHTML = `<div class="mapframe"><img src="${image.imageDataUrl}" alt="Vista previa">${d.pins.map((p, i) => `<span class="pin" style="left:${100 * p.x}%;top:${100 * p.y}%"><span><i>${i + 1}</i></span></span>`).join('')}</div>`;
        } catch (err) {
          preview.textContent = err.message;
        }
      };
  }
  async function readImage(file) {
    if (
      !file ||
      !['image/png', 'image/jpeg', 'image/webp'].includes(file.type) ||
      file.size > 5242880
    )
      throw Error('Selecciona PNG, JPEG o WebP de hasta 5 MiB.');
    const token = $('dialog form'),
      image = new Image();
    image.src = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(Error('Error de lectura.'));
      reader.readAsDataURL(file);
    });
    await image.decode();
    if (!dlg.open || !token.isConnected) return;
    const data = {
      width: image.naturalWidth,
      height: image.naturalHeight,
      imageDataUrl: image.src,
    };
    checkImage(data);
    const estimate = await navigator.storage?.estimate?.().catch(() => null);
    if (estimate?.quota && estimate.usage + data.imageDataUrl.length > estimate.quota)
      throw Error('No queda espacio suficiente en este dispositivo para guardar el mapa.');
    return data;
  }
  function remove(id) {
    const e = byId(id);
    const blocked = new Set();
    for (const other of w.entries) {
      if (other === e) continue;
      mapRefs(structuredClone([other.details, other.values]), (r) => {
        if (r.kind === 'entry' && r.id === id) blocked.add(other.title);
        return r;
      });
    }
    if (
      w.bindings?.some((b) => b.entryId === id) ||
      app.workspace.series?.some((s) =>
        s.world?.bindings?.some((b) => b.bookId === owner.id && b.localId === id)
      )
    )
      blocked.add('Compartir fichas');
    if (blocked.size)
      return modal(
        'Ficha en uso',
        '<p>Reasigna o desvincula primero estas dependencias.</p><p>' +
          [...blocked].map(esc).join(' · ') +
          '</p>' +
          btn('Volver', 'close')
      );
    const matches = (r) => r?.kind === 'entry' && r.id === id;
    const affected =
      w.history.filter((h) => matches(h.era) || matches(h.place) || matches(h.event)).length +
      w.geography.filter((g) => matches(g.parent)).length +
      w.links.filter((l) => matches(l.from) || matches(l.to)).length +
      (w.mentions || []).filter((m) => matches(m.target)).length;
    modal(
      'Eliminar ficha',
      '<p>¿Eliminar «' +
        title(e) +
        '»? Se retirarán sus vínculos (' +
        affected +
        '). Los hijos pasarán al nivel superior. Se conservarán los lugares de los mapas, los hechos de las eras y el texto de las menciones.</p>',
      'Eliminar',
      () => {
        w.entries = w.entries.filter((x) => x !== e);
        w.links = w.links.filter((l) => !matches(l.from) && !matches(l.to));
        w.geography = w.geography.filter((g) => !matches(g.place));
        for (const g of w.geography) if (matches(g.parent)) g.parent = null;
        w.history = w.history.filter((h) => !matches(h.event));
        for (const h of w.history) {
          if (matches(h.place)) h.place = null;
          if (matches(h.era)) h.era = null;
        }
        for (const m of w.mentions || []) if (matches(m.target)) m.state = 'detached';
      },
      true
    );
  }

  function modal(t, body, ok = '', fn, reset = false) {
    refresh = reset;
    aFocus = document.activeElement?.dataset.a;
    submit = fn;
    dlg.innerHTML = `<form><div class="spread"><h2 id="caption">${esc(t)}</h2>${ico('close', 'xmark', 'Cerrar')}</div>${body}<p id="warning" role="alert" hidden></p>${ok ? `<div class="actions">${btn('Cancelar', 'close')}<button type="submit" class="primary">${esc(ok)}</button></div>` : ''}</form>`;
    if (!dlg.open) dlg.showModal();
    dlg.scrollTop = 0;
  }
  dlg.addEventListener('input', (ev) => {
    const out = $('dialog [data-matches]');
    if (!out || ev.target.name !== 'title') return;
    const q = norm(ev.target.value.trim());
    const matches = q
      ? [...catalog.filter((x) => x.kind === 'place'), ...of('region')].filter(
          (x) => norm(x.title || x.common.name) === q
        )
      : [];
    out.textContent = matches.length
      ? 'Ya figura en ' +
        matches.map((x) => x.origin?.label || owner.name).join(', ') +
        '. Puedes cancelar y usar Vincular lugar si es la misma ficha.'
      : '';
  });
  dlg.addEventListener('change', (ev) => {
    if (ev.target.name !== 'img') return;
    const size = $('dialog [data-size]'),
      file = ev.target.files[0];
    if (size)
      size.textContent = file
        ? 'Imagen en el respaldo · ' + Math.ceil((file.size * 4) / 3 / 1024) + ' KiB aprox.'
        : '';
  });
  dlg.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    if (!submit) return;
    const before = structuredClone(w);
    const prior = {
      lang,
      word,
      animal,
      mode,
      ability,
      place,
      mapId,
      pin,
      era,
      hist,
      historyPlace,
      placing,
    };
    const rollback = () => {
      Object.assign(w, before);
      ({ lang, word, animal, mode, ability, place, mapId, pin, era, hist, historyPlace, placing } =
        prior);
    };
    const inputs = Object.fromEntries(new FormData(ev.target)),
      save = $('dialog [type=submit]');
    save.disabled = true;
    try {
      if ([...ev.target.querySelectorAll('input[required]')].some((x) => !x.value.trim())) {
        $('#warning').textContent = 'Completa los campos obligatorios.';
        $('#warning').hidden = false;
        return;
      }
      const result = await submit(inputs);
      if (!dlg.open || !save.isConnected) return;
      if (result) {
        rollback();
        $('#warning').textContent = result;
        $('#warning').hidden = false;
        $('#warning').scrollIntoView({ block: 'nearest' });
        return;
      }
      if (!placing || placing === prior.placing) commit();
      dlg.close();
      if (refresh) return renderAtlas(app, owner, view);
      render(aFocus);
    } catch (err) {
      rollback();
      $('#warning').hidden = false;
      $('#warning').textContent = err.message;
    } finally {
      save.disabled = false;
    }
  });
  dlg.addEventListener('click', (ev) => {
    if (ev.target === dlg) dlg.close();
  });

  function make(kind, data, details) {
    const t = templates(w).find((t) => t.kind === kind) || {
      id: uuid(),
      name: atlasKinds[kind],
      kind,
      revision: 1,
      fields: [],
    };
    return addEntry(w, t, {
      title: data.title.trim(),
      summary: data.summary || '',
      tags: [],
      values: {},
      details,
    }).id;
  }
  const opts = () =>
    Object.fromEntries(
      w.geography.map((g) => [
        g.place.id,
        chain(g.place)
          .map((r) => get(r).title || get(r).common.name)
          .join(' › ') + (get(g.place).origin ? ' · ' + get(g.place).origin.label : ''),
      ])
    );
  const wordsClear = () => {
    part = '';
    q = '';
  };
  function editWord(id) {
    const e = byId(id),
      d = e?.details;
    modal(
      e ? 'Editar palabra' : 'Nueva palabra',
      `<p>Diccionario de ${title(byId(lang))}. Puedes guardar dos palabras iguales con sentidos distintos.</p>${labelField('Palabra', e?.title)}<div class="formgrid">${field('Pronunciación', 'pronunciation', d?.pronunciation, true)}${choice('Categoría', 'part', categories, d?.part)}</div>${field('Significado', 'summary', e?.summary, true)}${field('Variantes separadas por comas', 'variants', d?.variants.join(', '))}${field('Ejemplo de uso', 'example', d?.example)}${field('Traducción', 'translation', d?.translation)}${linked(
        'Palabras relacionadas',
        of('term').filter((x) => x !== e && x.details.language.id === lang),
        d?.related
      )}${e ? link('Eliminar ficha', 'remove:' + id, 'trash') : ''}`,
      'Guardar palabra',
      (f) => {
        const data = {
          language: ref(lang),
          part: f.part,
          pronunciation: f.pronunciation,
          example: f.example,
          translation: f.translation,
          variants: f.variants
            .split(',')
            .map((a) => a.trim())
            .filter(Boolean),
          related: selectedRefs(),
        };
        if (e) {
          const current = byId(id);
          current.revision++;
          Object.assign(current, { title: f.title, summary: f.summary, details: data });
          word = id;
        } else word = make('term', f, data);
        wordsClear();
      }
    );
  }
  const ruleFields =
    field('Acción', 'action', '', true) +
    `<div class="formgrid">${field('Coste por uso', 'cost', 2, true, 'number')}${field('Recurso', 'resource', 'cristales', true)}${field('Límite de usos', 'limit', 3, true, 'number')}${field('Periodo', 'period', 'por noche', true)}</div>` +
    field('Condiciones', 'condition', '', true) +
    long('Consecuencia si se supera', 'consequence');
  function createRule(f, newSys, old) {
    if (+f.cost < 0 || +f.limit < 1 || +f.cost > 999999 || +f.limit > 9999)
      return 'Revisa el coste y el límite de usos.';
    const next = {
      id: uuid(),
      name: f.action,
      cost: +f.cost,
      resource: f.resource,
      limit: +f.limit,
      period: f.period,
      condition: f.condition,
      consequence: f.consequence,
    };
    if (newSys)
      mode = make('system', f, { mode: f.mode, source: f.resource, users: [], rules: [next] });
    else {
      if (old) {
        next.id = old.id;
        Object.assign(old, next);
      } else byId(mode).details.rules.push(next);
      byId(mode).revision++;
    }
    ability = next.id;
    uses = 1;
  }
  function pickSystem(id) {
    mode = id;
    ability = byId(id).details.rules[0].id;
    uses = 1;
  }
  function locate(id) {
    const r = placeRef(id);
    if (!r) return go(3);
    const m = mapAt(r)[0] || of('atlasMap')[0];
    if (!m) return go(4);
    mapId = m.id;
    zoom = 100;
    pin = m.details.pins.find((p) => p.place.id === id)?.id || '';
    go(4, { pending: pin ? '' : id });
  }
  function setPin(id, x, y) {
    byId(mapId).revision++;
    const m = chart(),
      old = m.pins.find((p) => p.place.id === id);
    if (old) Object.assign(old, { x, y });
    else m.pins.push({ id: uuid(), place: placeRef(id), x, y });
    pin = (old || m.pins.at(-1)).id;
    placing = '';
  }
  function placePin(id) {
    const options = Object.fromEntries(
      Object.entries(opts()).filter(([k]) =>
        id ? k === id : !chart().pins.some((p) => p.place.id === k)
      )
    );
    if (!Object.keys(options).length)
      return modal('Todos los lugares están en el mapa', btn('Ver geografía', 'page:3', 'sitemap'));
    modal(
      id && chart().pins.some((p) => p.place.id === id) ? 'Mover marcador' : 'Añadir marcador',
      choice('Lugar vinculado', 'location', options, id) +
        '<p>Elige una ficha y después señala su posición en la imagen. También puedes escribir ambas coordenadas en porcentaje y confirmar.</p><div class="formgrid"><label>Desde la izquierda (%)<input name="x" type="number" min="0" max="100" step="any"></label><label>Desde arriba (%)<input name="y" type="number" min="0" max="100" step="any"></label></div>',
      'Continuar',
      (f) => {
        if (f.x === '' && f.y === '') {
          placing = f.location;
          return;
        }
        if (!f.x || !f.y) return 'Completa las dos coordenadas o deja ambas en blanco.';
        setPin(f.location, +f.x / 100, +f.y / 100);
      }
    );
  }
  root.addEventListener('input', (e) => {
    const { id, value } = e.target;
    if (id === 'word') {
      q = value;
      lexicon();
    }
    if (id === 'uses') calculate();
  });
  root.addEventListener('change', (e) => {
    const { id, value } = e.target;
    if (id === 'part') {
      part = value;
      lexicon();
    }
    if (id === 'historyPlace') {
      historyPlace = value;
      render();
      $('#historyPlace').focus();
    }
    if (id === 'mapId') {
      mapId = value;
      zoom = 100;
      placing = '';
      pin = chart().pins[0]?.id;
      render();
      $('#mapId').focus();
    }
    if (id === 'system') {
      pickSystem(value);
      render();
      $('#system').focus();
    }
  });
  root.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !dlg.open && placing) {
      placing = '';
      render();
    }
  });
  root.addEventListener('click', (ev) => {
    if (ev.target.matches('.put img')) {
      const r = ev.target.getBoundingClientRect();
      setPin(placing, (ev.clientX - r.left) / r.width, (ev.clientY - r.top) / r.height);
      commit();
      render();
      return;
    }
    const button = ev.target.closest('[data-a]');
    if (!button) return;
    const a = button.dataset.a,
      [act, ...rest] = a.split(':'),
      id = rest.join(':');
    if (dlg.open) dlg.close();
    switch (act) {
      case 'close':
        return;
      case 'edit':
        return edit(id);
      case 'remove':
        return remove(id);
      case 'dropRule':
        return modal('Eliminar regla','<p>Se quitará esta regla del sistema. Se conservarán las demás.</p>','Eliminar',()=>{
          const sys=byId(mode);
          if(sys.details.rules.length<2)throw Error('El sistema necesita una regla.');
          sys.details.rules=sys.details.rules.filter(r=>r.id!==ability);
          ability=sys.details.rules[0].id;
          sys.revision++;
        });
      case 'editRule': {
        const r = rule();
        modal('Editar regla', ruleFields, 'Guardar cambios', (f) => createRule(f, false, rule()));
        for (const [k, v] of Object.entries({ ...r, action: r.name })) {
          const input = dlg.querySelector('[name="' + CSS.escape(k) + '"]');
          if (input) input.value = v;
        }
        return;
      }
      case 'page':
        return go(+id);

      case 'detail':
        app.state.worldTarget = refs.get(id) || ref(id);
        return owner.members ? enter(app, owner, 'world') : app.setView('world');
      case 'lang':
        lang = id;
        word = '';
        wordsClear();
        break;
      case 'word':
        word = id;
        wordsClear();
        break;
      case 'newWord':
        return editWord();
      case 'editWord':
        return editWord(id);
      case 'language': {
        const e = byId(lang);
        return modal(
          e.title,
          glyph(of('language').indexOf(byId(lang)) % 2) +
            '<p>' +
            textOf(e) +
            '</p>' +
            block('Escritura', esc(e.details.script)) +
            block('Gramática', esc(e.details.grammar || 'Por documentar')) +
            block(
              'Hablantes',
              e.details.speakers
                .map((x) => link(get(x).title, 'detail:' + x.id, 'users'))
                .join('') || 'Por documentar'
            ) +
            btn('Volver al diccionario', 'close', 'book-open')
        );
      }
      case 'newLang':
        return modal(
          'Nuevo idioma',
          labelField() +
            field('Escritura', 'script', '', true) +
            long('Descripción', 'summary') +
            long('Gramática', 'grammar'),
          'Crear idioma',
          (f) => {
            lang = make('language', f, { script: f.script, grammar: f.grammar, speakers: [] });
            word = '';
            wordsClear();
          }
        );
      case 'animal':
        animal = id;
        if (page !== 1) return go(1);
        break;
      case 'fauna':
        if (!of(id).length) return root.querySelector('[data-a=newCreature]').click();
        animal = of(id)[0].id;
        break;
      case 'newSpecies':
      case 'newCreature': {
        const one = act === 'newCreature';
        return modal(
          one ? 'Nueva criatura' : 'Nueva especie',
          labelField() +
            (one
              ? choice(
                  'Especie',
                  'species',
                  list(of('species')),
                  byId(animal)?.details.species?.id || animal
                )
              : '') +
            choice(
              one ? 'Última ubicación' : 'Hábitat',
              'where',
              { '': 'Sin ubicación', ...opts() },
              port?.id
            ) +
            long('Descripción', 'summary') +
            field('Señas distintivas', 'traits', '', true) +
            long('Comportamiento', 'behavior'),
          one ? 'Crear criatura' : 'Crear especie',
          (f) => {
            animal = make(one ? 'creature' : 'species', f, {
              traits: f.traits,
              behavior: f.behavior,
              ...(one
                ? { species: ref(f.species), location: placeRef(f.where) || null, connections: [] }
                : { habitats: f.where ? [placeRef(f.where)] : [] }),
            });
          }
        );
      }
      case 'mode':
        {
          const chosen = of('system').find((x) => x.details.mode === id);
          if (!chosen) {
            root.querySelector('[data-a=newSystem]').click();
            $('#mode').value = id;
            return;
          }
          pickSystem(chosen.id);
        }
        break;
      case 'ability':
        ability = id;
        uses = 1;
        break;
      case 'newRule':
        return modal('Añadir regla', ruleFields, 'Guardar regla', (f) => createRule(f, false));
      case 'newSystem':
        return modal(
          'Nuevo sistema',
          labelField() +
            choice(
              'Tipo',
              'mode',
              { magic: 'Magia', technology: 'Tecnología' },
              byId(mode)?.details.mode
            ) +
            long('Descripción', 'summary') +
            '<h3>Primera regla</h3>' +
            ruleFields,
          'Crear sistema',
          (f) => createRule(f, true)
        );
      case 'place':
        place = placeRef(id);
        if (page !== 3) return go(3);
        break;
      case 'detachPlace':
        return detachPlace();
      case 'attach': {
        const available = catalog.filter((e) => e.kind === 'place' && !placeRef(e.id));
        if (!available.length)
          return modal(
            'Lugares vinculados',
            '<p>Todos los lugares del catálogo están en el árbol.</p>' + btn('Volver', 'close')
          );
        const existing = Object.fromEntries(
          available.map((e) => [e.id, e.common.name + ' · ' + e.origin.label])
        );
        return modal(
          'Vincular lugar',
          choice('Ficha del catálogo y entrega de origen', 'existing', existing) +
            choice('Dentro de', 'parent', { '': 'Nivel superior', ...opts() }, place?.id) +
            info(
              'La ficha original se mantiene en su libro. Puedes distinguir los nombres iguales por la entrega.'
            ),
          'Vincular',
          (f) => {
            const p = placeRef(f.parent) || null;
            place = nativeRef(f.existing);
            w.geography.push({ id: uuid(), place, parent: p });
          }
        );
      }
      case 'newRegion':
      case 'move': {
        const move = act === 'move',
          options = Object.fromEntries(
            Object.entries(opts()).filter(
              ([id]) => !move || !chain(placeRef(id)).some((r) => r.id === place.id)
            )
          );
        return modal(
          move ? 'Cambiar ubicación' : 'Añadir territorio',
          (move
            ? '<p>' + nameOf(place) + '</p>'
            : labelField() +
              field('Tipo de territorio', 'type', 'Isla', true) +
              long('Descripción', 'summary') +
              '<p data-matches></p>') +
            choice(
              'Dentro de',
              'parent',
              { '': 'Nivel superior', ...options },
              move ? parent(place)?.id || '' : place?.id
            ) +
            info('El cambio afecta al árbol geográfico. Los marcadores conservan sus coordenadas.'),
          move ? 'Mover' : 'Añadir',
          (f) => {
            const p = placeRef(f.parent) || null;
            if (move) w.geography.find((g) => g.place.id === place.id).parent = p;
            else {
              place = ref(make('region', f, { type: f.type }));
              w.geography.push({ id: uuid(), place, parent: p });
            }
          }
        );
      }
      case 'locate':
        return locate(id);
      case 'pin':
        pin = id;
        break;
      case 'plus':
        zoom = Math.min(250, zoom + 25);
        break;
      case 'minus':
        zoom = Math.max(100, zoom - 25);
        break;
      case 'fit':
        zoom = 100;
        break;
      case 'cancelPin':
        placing = '';
        break;
      case 'placePin':
        return placePin();
      case 'movePin':
        return placePin(chart().pins.find((p) => p.id === pin).place.id);
      case 'removePin':
        return modal(
          'Retirar marcador',
          '<p>Se retirará «' +
            nameOf(chart().pins.find((p) => p.id === pin).place) +
            '» de esta imagen. Su ficha y su historia se conservan.</p>',
          'Retirar',
          () => {
            byId(mapId).revision++;
            const m = chart();
            m.pins = m.pins.filter((p) => p.id !== pin);
            pin = m.pins[0]?.id;
          }
        );
      case 'upload':
        return modal(
          'Subir mapa',
          labelField('Nombre del mapa') +
            choice('Territorio representado', 'area', opts(), place?.id) +
            '<label class="file">Imagen del mapa<input required name="img" type="file" accept="image/png,image/jpeg,image/webp"><small>PNG, JPEG o WebP · hasta 5 MiB. La imagen se incluirá en el respaldo completo.</small></label><output data-size></output><p>Después podrás añadir marcadores para enlazar lugares.</p>',
          'Abrir mapa',
          async (f) => {
            const image = await readImage(f.img);
            if (!image) return;
            mapId = make('atlasMap', f, { area: placeRef(f.area), pins: [], ...image });
            pin = '';
            zoom = 100;
            placing = '';
          }
        );
      case 'era':
        era = id;
        hist = '';
        historyPlace = '';
        break;
      case 'allEras':
        era = '';
        hist = '';
        break;
      case 'resetEra':
        era = '';
        historyPlace = '';
        break;
      case 'event':
        hist = id;
        if (page !== 5) {
          era = w.history.find((h) => h.id === id).era?.id || '';
          historyPlace = '';
          return go(5);
        }
        break;
      case 'eventsAt':
        historyPlace = id;
        era = '';
        hist = '';
        return go(5);
      case 'newHist':
        return newHistory();
      case 'newEra':
        return newEra();
      case 'nativeHistory':
        return newHistory(true);
      case 'editHistory':
        return editAssociation();
    }
    const fromMap = button.classList.contains('pin');
    render(a);
    if (act === 'pin') {
      const target = all('[data-a]').filter((el) => el.dataset.a === a)[fromMap ? 0 : 1];
      target?.focus({ preventScroll: true });
      if (!fromMap && zoom > 100)
        $('.pin.active')?.scrollIntoView({ block: 'nearest', inline: 'center' });
    }
  });

  const focused = byId(incoming.entry);
  if (focused) {
    switch (page) {
      case 0:
        lang = focused.details.language?.id || focused.id;
        word = focused.id;
        break;
      case 1:
        animal = focused.id;
        break;
      case 2:
        pickSystem(focused.id);
        break;
      case 3:
        place = placeRef(focused.id) || place;
        break;
      case 4:
        mapId = focused.id;
        pin = chart().pins[0]?.id;
        break;
      case 5: {
        const h = w.history.find((h) => h.event.id === focused.id);
        era = h?.era?.id || (focused.kind === 'era' ? focused.id : '');
        hist = h?.id;
        break;
      }
    }
  }
  render();
  if (page === 4 && incoming.pending && mapId) placePin(incoming.pending);
}
