// audio.js — small WebAudio sound effects, all synthesized, no audio files.

let ctx = null;
let muted = false;

export function ensureAudio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function tone(freq, dur, type = 'sine', gain = 0.12, when = 0) {
  if (muted || !ctx) return;
  const at = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, at);
  amp.gain.setValueAtTime(gain, at);
  amp.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(at);
  osc.stop(at + dur + 0.02);
}

export function sfx(name) {
  ensureAudio();
  if (!ctx || muted) return;
  switch (name) {
    case 'click': tone(660, 0.06, 'triangle', 0.08); break;
    case 'pickup': tone(523, 0.09, 'triangle', 0.1); tone(784, 0.12, 'triangle', 0.1, 0.07); break;
    case 'clue': tone(440, 0.1, 'sine', 0.09); tone(554, 0.14, 'sine', 0.09, 0.08); break;
    case 'dial': tone(320, 0.05, 'square', 0.05); break;
    case 'key': tone(240, 0.08, 'square', 0.07); tone(180, 0.1, 'square', 0.06, 0.06); break;
    case 'unlock':
      tone(392, 0.12, 'triangle', 0.12);
      tone(523, 0.12, 'triangle', 0.12, 0.1);
      tone(659, 0.2, 'triangle', 0.12, 0.2);
      break;
    case 'wrong': tone(160, 0.16, 'sawtooth', 0.07); break;
    case 'door':
      tone(196, 0.3, 'triangle', 0.12);
      tone(262, 0.3, 'triangle', 0.12, 0.16);
      tone(392, 0.45, 'triangle', 0.12, 0.32);
      break;
    case 'win':
      [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.28, 'triangle', 0.12, i * 0.14));
      break;
    default: tone(440, 0.06, 'sine', 0.06);
  }
}
