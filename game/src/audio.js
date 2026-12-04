// audio.js — all sound is synthesised with WebAudio: no audio files, no network.

/** Create the sound board. Nothing plays until the player first interacts. */
export function createAudio() {
  const board = {
    ctx: null,
    enabled: true,
    unlocked: false, // set on the first key press or click (a user gesture)
    thrustNodes: null,
  };
  return board;
}

/**
 * Build (or rebuild) the AudioContext on first user gesture. Before any
 * gesture the browser refuses to start audio, so return null and stay silent
 * instead of spamming autoplay warnings every frame.
 */
export function ensureAudio(board) {
  if (!board.enabled || !board.unlocked) return null;
  if (!board.ctx) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      board.ctx = new AC();
    } catch {
      board.ctx = null;
    }
  }
  if (board.ctx && board.ctx.state === 'suspended') board.ctx.resume();
  return board.ctx;
}

/** A short tone: frequency, seconds, wave shape, gain. */
export function playTone(board, freq, dur, type = 'sine', gain = 0.12, slideTo = null) {
  const ctx = ensureAudio(board);
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
  amp.gain.setValueAtTime(gain, ctx.currentTime);
  amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
  osc.connect(amp);
  amp.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + dur);
}

/** A scan tick, rising as the ring fills. */
export function playScanTick(board, frac) {
  playTone(board, 520 + frac * 480, 0.07, 'square', 0.05);
}

/** The discovery chime: three notes climbing. */
export function playDiscovery(board) {
  playTone(board, 523, 0.16, 'sine', 0.14);
  setTimeout(() => playTone(board, 659, 0.16, 'sine', 0.14), 110);
  setTimeout(() => playTone(board, 784, 0.3, 'sine', 0.16), 220);
}

/** A dull thud for an asteroid hit. */
export function playThud(board) {
  playTone(board, 90, 0.25, 'triangle', 0.2, 45);
}

/** The refuel hum at the station. */
export function playRefuel(board) {
  playTone(board, 220, 0.4, 'sine', 0.1, 440);
}

/** A two-note alarm for low fuel. */
export function playAlarm(board) {
  playTone(board, 440, 0.14, 'square', 0.07);
  setTimeout(() => playTone(board, 330, 0.14, 'square', 0.07), 160);
}

/** Start/stop the soft engine hum while thrusting. */
export function setThrustHum(board, on) {
  const ctx = ensureAudio(board);
  if (!ctx) return;
  if (on && !board.thrustNodes) {
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.value = 55;
    amp.gain.value = 0.035;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 240;
    osc.connect(filter);
    filter.connect(amp);
    amp.connect(ctx.destination);
    osc.start();
    board.thrustNodes = { osc, amp };
  } else if (!on && board.thrustNodes) {
    try { board.thrustNodes.osc.stop(); } catch { /* already stopped */ }
    board.thrustNodes.amp.disconnect();
    board.thrustNodes = null;
  }
}
