// Keyboard and pointer input. Held keys and the pointer give a steering vector;
// one-shot presses (dash, start, pause, mute) are queued as bit flags and taken
// once by the loop, so a press between two frames is never lost or counted twice.

export const ACTION_DASH = 1;
export const ACTION_CONFIRM = 2;
export const ACTION_PAUSE = 4;
export const ACTION_MUTE = 8;

const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const DASH = new Set(['Space']);
const CONFIRM = new Set(['Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const MUTE = new Set(['KeyM']);

export function createInput(canvas) {
  const keys = { up: false, down: false, left: false, right: false };
  let actions = 0;
  let pointerX = 0;
  let pointerY = 0;
  let pointerActive = false;
  let pointerDown = false;

  function markKey(code, held) {
    if (UP.has(code)) keys.up = held;
    else if (DOWN.has(code)) keys.down = held;
    else if (LEFT.has(code)) keys.left = held;
    else if (RIGHT.has(code)) keys.right = held;
    else return false;
    return true;
  }

  window.addEventListener('keydown', (event) => {
    if (markKey(event.code, true)) {
      pointerActive = false;
      event.preventDefault();
      return;
    }
    if (DASH.has(event.code)) {
      if (!event.repeat) actions |= ACTION_DASH;
      event.preventDefault();
    } else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
      event.preventDefault();
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
      event.preventDefault();
    } else if (MUTE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_MUTE;
    }
  });
  window.addEventListener('keyup', (event) => {
    markKey(event.code, false);
  });
  // A key released while the tab is hidden never sends keyup: let go on blur.
  window.addEventListener('blur', () => {
    keys.up = false;
    keys.down = false;
    keys.left = false;
    keys.right = false;
    pointerDown = false;
  });
  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    pointerX = event.clientX - rect.left;
    pointerY = event.clientY - rect.top;
    pointerActive = true;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    pointerX = event.clientX - rect.left;
    pointerY = event.clientY - rect.top;
    pointerActive = true;
    pointerDown = true;
    actions |= ACTION_DASH;
    event.preventDefault();
  });
  canvas.addEventListener('pointerup', () => {
    pointerDown = false;
  });

  return {
    /**
     * The steering vector for this frame, in canvas pixels: the keys when any
     * are held, else toward the pointer when it steered last, else zero.
     * `toField` converts a canvas point to field coordinates.
     */
    steer(toField) {
      const x = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
      const y = (keys.down ? 1 : 0) - (keys.up ? 1 : 0);
      if (x !== 0 || y !== 0) {
        const len = Math.hypot(x, y);
        return { x: x / len, y: y / len };
      }
      if (pointerActive) {
        const p = toField(pointerX, pointerY);
        return { x: p.x, y: p.y, pointer: true };
      }
      return { x: 0, y: 0 };
    },
    pointerHeld() {
      return pointerDown;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
