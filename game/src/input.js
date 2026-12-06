// Keyboard and mouse input. Arrows / WASD steer, Shift boosts, E scans,
// Q harvests or scoops, and a mouse click drops a nav waypoint the pilot can
// follow. The game never reads a key it did not ask for.
import { FIELD } from './config.js';

const KEYMAP = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ShiftLeft: 'boost', ShiftRight: 'boost',
  KeyE: 'scan', KeyQ: 'harvest',
  Enter: 'start', KeyR: 'restart', KeyM: 'mute',
};

export function createInput(canvas) {
  const input = {
    keys: new Set(),
    waypoint: null,
    clicked: false,
    pressed: new Set(),
    onFirstGesture: null,
  };
  const mark = (e) => {
    if (typeof input.onFirstGesture === 'function') input.onFirstGesture();
  };
  window.addEventListener('keydown', (e) => {
    const name = KEYMAP[e.code];
    if (name === undefined) return;
    if (!e.repeat) input.pressed.add(name);
    input.keys.add(name);
    if (['up', 'down', 'left', 'right'].includes(name)) e.preventDefault();
    mark(e);
  });
  window.addEventListener('keyup', (e) => {
    const name = KEYMAP[e.code];
    if (name !== undefined) input.keys.delete(name);
  });
  window.addEventListener('blur', () => input.keys.clear());
  canvas.addEventListener('pointerdown', (e) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = FIELD.width / rect.width;
    const scaleY = FIELD.height / rect.height;
    input.waypoint = {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
    input.clicked = true;
    mark(e);
  });
  return input;
}

/** The steering wish for this frame: -1..1 on each axis, from held keys. */
export function steerVector(input) {
  const k = input.keys;
  return {
    x: (k.has('right') ? 1 : 0) - (k.has('left') ? 1 : 0),
    y: (k.has('down') ? 1 : 0) - (k.has('up') ? 1 : 0),
  };
}

/** True while the boost key is held. */
export function wantsBoost(input) {
  return input.keys.has('boost');
}

/** True while the scan key is held. */
export function wantsScan(input) {
  return input.keys.has('scan');
}

/** True while the harvest / scoop key is held. */
export function wantsHarvest(input) {
  return input.keys.has('harvest');
}

/** Consume a one-shot key press (start, restart, mute). */
export function consumePress(input, name) {
  if (!input.pressed.has(name)) return false;
  input.pressed.delete(name);
  return true;
}

/** Clear one-shot presses at the end of a frame. */
export function endFrame(input) {
  input.pressed.clear();
  input.clicked = false;
}
