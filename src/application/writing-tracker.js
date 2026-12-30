import { uuid, wordCountFromHtml } from '../core/utils.js';
import { localDay, planOf } from '../domain/writing-plan.js';
import { wordDelta } from '../domain/word-delta.js';

const minute = 60000;
export function createWritingTracker(persist, now = Date.now) {
  let book,
    key,
    last,
    tickAt,
    timer,
    paused = false;
  let cycle;
  const active = () =>
    key ? book?.writingPlan?.sessions.findLast((s) => s.id === key) : undefined;
  function finish() {
    clearInterval(timer);
    if (cycle) clearTimeout(cycle.timeout);
    cycle = null;
    key = null;
    paused = false;
  }
  function begin(type = 'Escritura', chapter = '', source = 'clock', time = now()) {
    const row = {
      id: uuid(),
      date: localDay(new Date(time)),
      ms: 0,
      started: time,
      type,
      chapter,
      source,
      typed: 0,
      pasted: 0,
      deleted: 0,
    };
    book.writingPlan = planOf(book);
    book.writingPlan.sessions.push(row);
    key = row.id;
    last = tickAt = time;
    clearInterval(timer);
    timer = setInterval(() => tick(), 15000);
    persist();
  }
  // La hora límite evita contar tiempo de descanso si el navegador retrasa un evento.
  function schedule(phase, duration, start) {
    clearTimeout(cycle.timeout);
    cycle.phase = phase;
    cycle.ends = start + duration;
    cycle.timeout = setTimeout(() => tick(), Math.max(0, cycle.ends - now()));
  }
  function advance(time) {
    if (!cycle || paused || time < cycle.ends) return;
    if (!cycle.rest) {
      finish();
      return;
    }
    if (cycle.phase === 'focus' && time < cycle.ends + cycle.rest) {
      schedule('rest', cycle.rest, cycle.ends);
    } else {
      clearTimeout(cycle.timeout);
      cycle.phase = 'ready';
      cycle.remaining = 0;
      paused = true;
    }
  }
  function tick(time = now(), save = true) {
    let row = active();
    if (!row) {
      finish();
      return;
    }
    if (cycle && cycle.phase !== 'focus') {
      advance(time);
      return;
    }
    const auto = row.source === 'auto';
    const end = auto ? Math.min(last + 5 * minute, time) : Math.min(time, cycle?.ends ?? time);
    if (!paused && end > tickAt) {
      while (row.date !== localDay(new Date(end))) {
        const midnight = new Date(tickAt);
        midnight.setHours(24, 0, 0, 0);
        if (midnight.getTime() > end) break;
        row.ms += midnight.getTime() - tickAt;
        const previous = last;
        begin(row.type, row.chapter, row.source, midnight.getTime());
        last = previous;
        row = active();
      }
      row.ms += end - tickAt;
      tickAt = end;
      if (save) persist();
    }
    advance(time);
    if (auto && time - last >= 30 * minute) finish();
    else if (auto && time - last >= 5 * minute) paused = true;
  }
  function stop() {
    tick();
    finish();
  }
  function sync(next) {
    if (book === next) return;
    stop();
    book = next;
  }
  function pause() {
    const time = now();
    tick(time);
    if (!active() || paused) return;
    if (cycle) {
      clearTimeout(cycle.timeout);
      cycle.remaining = Math.max(0, cycle.ends - time);
    }
    paused = true;
  }
  function resume() {
    tick();
    const row = active();
    if (!row || !paused) return;
    paused = false;
    const time = now();
    if (cycle) {
      if (cycle.phase === 'ready') schedule('focus', cycle.focus, time);
      else schedule(cycle.phase, cycle.remaining, time);
      if (cycle.phase === 'rest') return;
    }
    if (row.date !== localDay(new Date(time))) begin(row.type, row.chapter, row.source, time);
    last = tickAt = time;
  }
  function record(delta, chapter) {
    if (!book || (!active() && book.writingPlan?.auto === false)) return;
    const time = now();
    tick(time, false);
    if (cycle && cycle.phase !== 'focus') return;
    if (active()?.source === 'auto' && active().chapter !== chapter) finish();
    if (!active()) {
      if (book.writingPlan?.auto === false) return;
      begin('Escritura', chapter, 'auto', time);
    }
    if (paused) {
      if (active().source === 'clock') return;
      resume();
    }
    last = time;
    const id = key,
      owner = book;
    // El editor persiste el ajuste junto al texto, también al deshacer o rehacer.
    function adjust(sign) {
      const row = owner.writingPlan.sessions.findLast((s) => s.id === id);
      if (row)
        for (const field of ['typed', 'pasted', 'deleted'])
          row[field] = Math.max(0, row[field] + delta[field] * sign);
    }
    adjust(1);
    return adjust;
  }
  return {
    sync,
    active,
    pause,
    resume,
    stop,
    tick,
    elapsed() {
      const row = active();
      if (!row || paused || (cycle && cycle.phase !== 'focus')) return row?.ms || 0;
      const end =
        row.source === 'auto'
          ? Math.min(last + 5 * minute, now())
          : Math.min(now(), cycle?.ends ?? Infinity);
      return row.ms + Math.max(0, end - tickAt);
    },
    get paused() {
      return paused;
    },
    get countdown() {
      if (!cycle) return null;
      const remaining = paused ? cycle.remaining : Math.max(0, cycle.ends - now());
      return { phase: cycle.phase, remaining };
    },
    nextBlock() {
      if (!cycle || cycle.phase === 'focus') return;
      cycle.phase = 'ready';
      paused = true;
      resume();
    },
    start(type, chapter, minutes = 0, rest = 0) {
      stop();
      begin(type, chapter);
      if (minutes > 0) {
        cycle = { focus: minutes * minute, rest: rest * minute };
        schedule('focus', cycle.focus, last);
      }
    },
    edit(kind, id, chapterId, before, after, origin) {
      if (!['chapter', 'scene', 'prologue', 'epilogue'].includes(kind)) return;
      if (!active() && book?.writingPlan?.auto === false) return;
      const delta = wordDelta(before, after, origin);
      if (
        !delta.typed &&
        !delta.pasted &&
        !delta.deleted &&
        !origin?.match(/^(insertText|delete|insertComposition)/)
      )
        return;
      return record(delta, kind === 'chapter' ? id : chapterId || '');
    },
    remove(chapter, scene) {
      const rows = scene ? [scene] : [chapter, ...(chapter.scenes || [])];
      const deleted = rows.reduce((n, row) => n + wordCountFromHtml(row.content), 0);
      if (deleted) record({ typed: 0, pasted: 0, deleted }, chapter.id);
    },
  };
}
