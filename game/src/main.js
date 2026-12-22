// main.js — boots The Brass Observatory: canvas loop, screenshot staging
// (?shot=1..4 renders real game states for the dossier), and a small
// test API so the maker can prove every room is solvable.

import { createGameState, tickState, stageForScreenshot, inspectProp, openKeypad, pressKeypadDigit, openDial, turnDial, submitDial, tryKeyLock, combineSelected } from './state.js';
import { drawGame, W, H } from './render.js';
import { handleClick, handleKey, hoverProp } from './input.js';
import { ensureAudio } from './audio.js';
import { CENSUS, ROOMS } from './content.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = W;
canvas.height = H;

let state = createGameState();
let mouse = { x: -1, y: -1 };

const params = new URLSearchParams(window.location.search);
const shot = Number(params.get('shot') || 0);
if (shot >= 1 && shot <= 4) stageForScreenshot(state, shot);

function restart() {
  state = createGameState();
  state.screen = 'play';
  state.started = true;
}

function canvasPoint(ev) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((ev.clientX - rect.left) / rect.width) * W,
    y: ((ev.clientY - rect.top) / rect.height) * H,
  };
}

canvas.addEventListener('mousemove', (ev) => {
  mouse = canvasPoint(ev);
  state.keyboardHover = false;
});
canvas.addEventListener('click', (ev) => {
  ensureAudio();
  const p = canvasPoint(ev);
  handleClick(state, p.x, p.y, restart);
});
window.addEventListener('keydown', (ev) => {
  if (ev.key === 'Tab') {
    ev.preventDefault();
    state.keyboardHover = true;
  }
  ensureAudio();
  handleKey(state, ev.key, restart);
});

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  tickState(state, dt);
  const hover = hoverProp(state, mouse.x, mouse.y);
  drawGame(ctx, state, hover, now / 1000);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Test API: lets the maker's headless play-test solve every room through
// the same functions the clicks call, proving the chain is completable.
window.__game = {
  get state() { return state; },
  census: CENSUS,
  rooms: ROOMS,
  stage: (n) => stageForScreenshot(state, n),
  start: () => { state.screen = 'play'; state.started = true; },
  inspect: (propId) => {
    const prop = ROOMS[state.room].props.find((p) => p.id === propId);
    return prop ? inspectProp(state, prop) : 'missing';
  },
  select: (itemId) => { state.selected = itemId; },
  combine: (otherId) => combineSelected(state, otherId),
  keypad: (code) => {
    openKeypad(state);
    for (const digit of code) pressKeypadDigit(state, digit);
    return state.locks.keypad;
  },
  dial: (combo) => {
    openDial(state);
    const symbols = ['☀', '☾', '★', '♆', '⚙', '✿', '♒', '◆'];
    combo.forEach((symbol, i) => {
      const target = symbols.indexOf(symbol);
      while (state.dials[i] !== target) turnDial(state, i, 1);
    });
    return submitDial(state);
  },
  key: () => {
    const before = state.locksOpened;
    tryKeyLock(state);
    return state.locksOpened > before;
  },
  tick: (seconds) => tickState(state, seconds),
};
