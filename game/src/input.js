// Keyboard and pointer input, in garden coordinates (1280x720). Held keys are
// not needed here: clicks are one-shot (a plot or a toolbar button), and key
// presses (seed choice, tool, start, pause) are queued as bit flags and taken
// once by the loop, so a press between two frames is never lost or counted
// twice. Pointer position is converted from the canvas's on-screen box.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_WATER_TOOL = 4;
export const ACTION_SEED_1 = 8;
export const ACTION_SEED_2 = 16;
export const ACTION_SEED_3 = 32;
export const ACTION_SEED_4 = 64;

import { FIELD } from './config.js';

const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const WATER = new Set(['KeyW', 'Digit5']);
const SEEDS = new Map([
  ['Digit1', ACTION_SEED_1],
  ['Digit2', ACTION_SEED_2],
  ['Digit3', ACTION_SEED_3],
  ['Digit4', ACTION_SEED_4],
]);

export function createInput(canvas) {
  let actions = 0;
  let hover = { x: -1, y: -1 };
  const clicks = [];

  function toGarden(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * FIELD.width,
      y: ((event.clientY - rect.top) / rect.height) * FIELD.height,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (WATER.has(event.code)) {
      if (!event.repeat) actions |= ACTION_WATER_TOOL;
    } else if (SEEDS.has(event.code)) {
      if (!event.repeat) actions |= SEEDS.get(event.code);
    } else return;
    event.preventDefault();
  });
  canvas.addEventListener('pointermove', (event) => {
    hover = toGarden(event);
  });
  canvas.addEventListener('pointerdown', (event) => {
    clicks.push(toGarden(event));
  });
  canvas.addEventListener('pointerleave', () => {
    hover = { x: -1, y: -1 };
  });

  return {
    /** The pointer's garden position, or (-1, -1) when it is off the canvas. */
    hover() {
      return hover;
    },
    /** The clicks since the last call, in garden coordinates. */
    takeClicks() {
      const taken = clicks.splice(0, clicks.length);
      return taken;
    },
    /** The one-shot key presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
