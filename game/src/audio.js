// Small synthesised sounds, made with the Web Audio API and no audio files:
// a scan ping, a harvest chime, a docking clunk and a warning buzz. The
// context is created lazily on the first gesture, and every call is guarded,
// so a headless run without audio never throws.
let ctx = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

function audio() {
  if (muted) return null;
  try {
    if (ctx === null) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq, dur, type, gain, when = 0) {
  const ac = audio();
  if (ac === null) return;
  try {
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    g.gain.setValueAtTime(gain, ac.currentTime + when);
    g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + when + dur);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start(ac.currentTime + when);
    osc.stop(ac.currentTime + when + dur + 0.02);
  } catch {
    // A sound is never worth crashing the game over.
  }
}

/** Play the named game event. Unknown names are silent. */
export function playSound(name) {
  if (name === 'scan') tone(880, 0.12, 'sine', 0.08);
  else if (name === 'scanDone') { tone(660, 0.12, 'sine', 0.09); tone(990, 0.2, 'sine', 0.09, 0.1); }
  else if (name === 'harvest') { tone(523, 0.12, 'triangle', 0.1); tone(784, 0.18, 'triangle', 0.1, 0.09); }
  else if (name === 'dock') { tone(220, 0.15, 'square', 0.05); tone(330, 0.2, 'square', 0.05, 0.08); }
  else if (name === 'scoop') tone(440, 0.1, 'sawtooth', 0.04);
  else if (name === 'alarm') tone(196, 0.3, 'sawtooth', 0.07);
  else if (name === 'win') { tone(523, 0.15, 'triangle', 0.1); tone(659, 0.15, 'triangle', 0.1, 0.12); tone(784, 0.3, 'triangle', 0.1, 0.24); }
}
