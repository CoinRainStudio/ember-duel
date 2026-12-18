// Ember Duel — input: mouse clicks and keyboard, mapped onto the 1280x720 table.
// The canvas scales to the window; every coordinate is converted back to table space.
import { TABLE } from './config.js';
import { endTurnButton, handLayout } from './render.js';

/** Convert a pointer event to table coordinates. */
export function toTablePoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = TABLE.width / rect.width;
  const scaleY = TABLE.height / rect.height;
  return {
    x: (event.clientX - rect.left) * scaleX,
    y: (event.clientY - rect.top) * scaleY,
  };
}

function inside(point, rect) {
  return point.x >= rect.x && point.x <= rect.x + rect.w && point.y >= rect.y && point.y <= rect.y + rect.h;
}

/** Which hand slot, if any, sits under `point` (top card wins on overlap). */
export function handIndexAt(state, point) {
  const slots = handLayout(state.player.hand.length);
  for (let i = slots.length - 1; i >= 0; i -= 1) {
    if (inside(point, slots[i])) return i;
  }
  return -1;
}

/** True when `point` lands on the END TURN button. */
export function endTurnAt(ctx, state, strings, point) {
  return inside(point, endTurnButton(ctx, state, strings));
}

/**
 * Wire the canvas and keyboard. `handlers` gets:
 * onPlayCard(index), onEndTurn(), onStart(), onRestart(), onToggleLang(), onToggleMute().
 * Returns a function that reports the hovered hand index for the current pointer.
 */
export function bindInput(canvas, ctx, getState, getStrings, handlers) {
  let hoverIndex = -1;

  canvas.addEventListener('mousemove', (event) => {
    const state = getState();
    if (state.phase !== 'player') {
      hoverIndex = -1;
      return;
    }
    hoverIndex = handIndexAt(state, toTablePoint(canvas, event));
    canvas.style.cursor = hoverIndex >= 0 ? 'pointer' : 'default';
  });

  canvas.addEventListener('click', (event) => {
    const state = getState();
    const strings = getStrings();
    const point = toTablePoint(canvas, event);
    if (state.phase === 'title') {
      handlers.onStart();
      return;
    }
    if (state.phase === 'over') {
      handlers.onRestart();
      return;
    }
    if (state.phase !== 'player') return;
    if (endTurnAt(ctx, state, strings, point)) {
      handlers.onEndTurn();
      return;
    }
    const index = handIndexAt(state, point);
    if (index >= 0) handlers.onPlayCard(index);
  });

  window.addEventListener('keydown', (event) => {
    const state = getState();
    if (event.key === 'l' || event.key === 'L') {
      handlers.onToggleLang();
      return;
    }
    if (event.key === 'm' || event.key === 'M') {
      handlers.onToggleMute();
      return;
    }
    if (state.phase === 'title' && (event.key === 'Enter' || event.key === ' ')) {
      handlers.onStart();
      return;
    }
    if (state.phase === 'over' && (event.key === 'r' || event.key === 'R' || event.key === 'Enter')) {
      handlers.onRestart();
      return;
    }
    if (state.phase !== 'player') return;
    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      handlers.onEndTurn();
      return;
    }
    const digit = Number.parseInt(event.key, 10);
    if (digit >= 1 && digit <= state.player.hand.length) {
      handlers.onPlayCard(digit - 1);
    }
  });

  return () => hoverIndex;
}
