import { calendarNight } from './data/calendar.js';
import { COLS } from './game/config.js';
import { ellipse, rect } from './sprites/shapes.js';
import { formatResult } from './ui/result.js';
export { calendarWords } from './i18n/en.js';

// Loaded for date-specific nights and the optional daily challenge.
export function showResult(view, announcer, date, state, crossings, translate, formatTime) {
  const text = formatResult(date, state, crossings, translate, formatTime);
  if (!view.result) {
    const result = document.createElement('p');
    result.style.whiteSpace = 'pre-line';
    result.dataset.el = 'result';
    const copy = document.createElement('button');
    copy.type = 'button';
    copy.className = 'btn';
    copy.dataset.el = 'copy';
    view.overlayButton.before(result, copy);
    Object.assign(view, { result, copy, resetResult() {
      copy.onclick = null;
      copy.hidden = result.hidden = true;
    } });
  }
  const { result, copy, write } = view;
  result.hidden = copy.hidden = false;
  result.textContent = text;
  write('copy', { id: 'copy' });
  copy.onclick = async function send() {
    let copied = false;
    try {
      await navigator.clipboard.writeText(text);
      copied = true;
    } catch {
      // Insecure contexts and denied permission both need manual copy.
    }
    if (copy.onclick !== send) return;
    if (!copied) window.getSelection()?.selectAllChildren(result);
    const message = [{ id: copied ? 'copied' : 'copyFailed' }];
    write('overlay-text', message);
    announcer.handle('toast', message);
  };
}

export function calendarEvent(date) {
  const id = calendarNight(date);
  if (!id) return null;
  return {
    id,
    // The renderer paints the decorations separately, behind moving hazards.
    adjust(lanes, rng, diff, placeCrowd) {
      if (id === 'diwali') for (const lane of lanes) if (lane.nap) lane.speed *= 1.2;
      if (id === 'endsem') {
        const lane = lanes.find((l) => l.type === 'path' && l.area === 'mgcl');
        placeCrowd(rng, lanes, diff, lane);
        lane.hitId = 'endsem';
      }
      if (id === 'winter') for (const lane of lanes) {
        if (lane.kind === 'jogger') lane.ents = lane.ents.filter((_, i) => i % 2 === 0);
      }
    },
    paint(ctx, T, level, rows) {
      if (level.night !== id) return; // a breakfast run is always clear
      for (const r of rows) {
        const lane = level.lanes[r];
        if (id === 'winter' && lane.type === 'grass') rect(ctx, 0, r * T, COLS * T, T, 'rgba(160,190,205,0.12)');
        if (id === 'diwali' && lane.type === 'mess') for (let x = T * 0.25; x < COLS * T; x += T * 0.5) {
          ellipse(ctx, x, T * 0.90, T * 0.13, T * 0.045, '#b76432');
          ellipse(ctx, x, T * 0.82, T * 0.035, T * 0.075, '#ffe38b');
        }
        for (const b of lane.blocks || []) {
          if (id !== 'diwali' && !(id === 'endsem' && b.id === 'mgcl')) continue;
          for (let x = b.col + 0.25; x < b.col + b.w; x += 0.5) {
            rect(ctx, x * T, (r + 0.12) * T, T * 0.12, T * 0.06, '#ffe18a');
          }
        }
      }
    },
  };
}
