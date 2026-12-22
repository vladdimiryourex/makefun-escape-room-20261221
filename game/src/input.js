// input.js — mouse and keyboard: click objects, items and locks; Tab cycles
// hotspots, digits feed the keypad, arrows turn the dials.

import { currentRoom, inspectProp, useSelectedOnProp, combineSelected, openKeypad, openDial, tryKeyLock, pressKeypadDigit, turnDial, submitDial, useHint, say } from './state.js';
import { propRect, lockRects, inventorySlots, keypadButtons, dialButtons, overlayCloseRect, startButtonRect } from './render.js';
import { sfx, toggleMute } from './audio.js';

function inside(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

export function propAt(state, x, y) {
  const room = currentRoom(state);
  for (let i = room.props.length - 1; i >= 0; i--) {
    if (inside(x, y, propRect(room.props[i]))) return room.props[i];
  }
  return null;
}

export function handleClick(state, x, y, restart) {
  if (state.screen === 'title') {
    if (inside(x, y, startButtonRect())) {
      state.screen = 'play';
      state.started = true;
      sfx('door');
      say(state, 'Room 1: Observatory. Three locks. Clues hide in plain sight.');
    }
    return;
  }
  if (state.screen === 'win' || state.screen === 'lose') {
    restart();
    return;
  }
  if (state.overlay) {
    if (inside(x, y, overlayCloseRect())) {
      state.overlay = null;
      sfx('click');
      return;
    }
    if (state.overlay === 'keypad') {
      for (const b of keypadButtons()) {
        if (!inside(x, y, b)) continue;
        if (b.label === 'C') state.keypadEntry = '';
        else if (b.label === '⌫') state.keypadEntry = state.keypadEntry.slice(0, -1);
        else {
          const before = state.locks.keypad;
          pressKeypadDigit(state, b.label);
          sfx(state.locks.keypad && !before ? 'unlock' : 'key');
        }
        return;
      }
      return;
    }
    if (state.overlay === 'dial') {
      for (const b of dialButtons()) {
        if (!inside(x, y, b)) continue;
        if (b.submit) {
          const before = state.locks.dial;
          submitDial(state);
          sfx(state.locks.dial && !before ? 'unlock' : 'wrong');
        } else {
          turnDial(state, b.index, b.dir);
          sfx('dial');
        }
        return;
      }
      return;
    }
    state.overlay = null;
    return;
  }
  // inventory first
  for (const slot of inventorySlots(state)) {
    if (!inside(x, y, slot)) continue;
    if (state.selected && state.selected !== slot.id) {
      if (combineSelected(state, slot.id)) sfx('pickup');
      else sfx('wrong');
    } else {
      state.selected = state.selected === slot.id ? null : slot.id;
      sfx('click');
      if (state.selected) say(state, `Holding the ${slot.id.replace(/-/g, ' ')}. Click an object to use it.`);
    }
    return;
  }
  // locks on the door
  const locks = lockRects();
  if (inside(x, y, locks.keypad)) {
    const before = state.locks.keypad;
    openKeypad(state);
    if (!before && state.overlay === 'keypad') sfx('click');
    return;
  }
  if (inside(x, y, locks.dial)) {
    openDial(state);
    sfx('click');
    return;
  }
  if (inside(x, y, locks.key)) {
    const before = state.locks.key;
    tryKeyLock(state);
    sfx(state.locks.key && !before ? 'unlock' : 'key');
    return;
  }
  // room objects
  const prop = propAt(state, x, y);
  if (prop) {
    const beforeInv = state.inventory.length;
    const beforeLocks = state.locksOpened;
    useSelectedOnProp(state, prop);
    if (state.locksOpened > beforeLocks) sfx('door');
    else if (state.inventory.length > beforeInv) sfx('pickup');
    else sfx('clue');
    return;
  }
  sfx('click');
}

export function handleKey(state, key, restart) {
  if (key === 'm' || key === 'M') {
    say(state, toggleMute() ? 'Sound muted.' : 'Sound on.');
    return;
  }
  if (state.screen === 'title') {
    if (key === 'Enter' || key === ' ') {
      state.screen = 'play';
      state.started = true;
      sfx('door');
    }
    return;
  }
  if (state.screen === 'win' || state.screen === 'lose') {
    if (key === 'r' || key === 'R' || key === 'Enter') restart();
    return;
  }
  if (key === 'Escape') {
    state.overlay = null;
    state.selected = null;
    return;
  }
  if (state.overlay === 'keypad') {
    if (/^[0-9]$/.test(key)) {
      const before = state.locks.keypad;
      pressKeypadDigit(state, key);
      sfx(state.locks.keypad && !before ? 'unlock' : 'key');
    } else if (key === 'Backspace') state.keypadEntry = state.keypadEntry.slice(0, -1);
    return;
  }
  if (state.overlay === 'dial') {
    if (key === 'ArrowLeft') state.dialFocus = ((state.dialFocus || 0) + 2) % 3;
    else if (key === 'ArrowRight') state.dialFocus = ((state.dialFocus || 0) + 1) % 3;
    else if (key === 'ArrowUp') { turnDial(state, state.dialFocus || 0, 1); sfx('dial'); }
    else if (key === 'ArrowDown') { turnDial(state, state.dialFocus || 0, -1); sfx('dial'); }
    else if (key === 'Enter') {
      const before = state.locks.dial;
      submitDial(state);
      sfx(state.locks.dial && !before ? 'unlock' : 'wrong');
    }
    return;
  }
  if (key === 'j' || key === 'J') {
    state.overlay = state.overlay === 'journal' ? null : 'journal';
    sfx('click');
    return;
  }
  if (key === 'h' || key === 'H') {
    useHint(state);
    sfx('clue');
    return;
  }
  if (key === 'Tab') {
    const room = currentRoom(state);
    state.focusIndex = ((state.focusIndex ?? -1) + 1) % room.props.length;
    const prop = room.props[state.focusIndex];
    say(state, `Focused: ${prop.name}. Press Enter to inspect.`);
    return;
  }
  if (key === 'Enter') {
    const room = currentRoom(state);
    const prop = room.props[state.focusIndex ?? 0];
    if (prop) {
      useSelectedOnProp(state, prop);
      sfx('clue');
    }
  }
}

export function hoverProp(state, x, y) {
  if (state.screen !== 'play' || state.overlay) return null;
  if (state.focusIndex !== undefined && state.focusIndex !== null && state.keyboardHover) {
    return currentRoom(state).props[state.focusIndex] || null;
  }
  return propAt(state, x, y);
}
