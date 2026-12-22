// state.js — the escape logic: inventory, three locks per room, guardian
// behaviours, the stall-gated hint system, timer and scoring.

import { ROOMS, DIAL_SYMBOLS, itemById, guardiansInRoom } from './content.js';

export const DAWN_SECONDS = 720;

export function createGameState() {
  return {
    screen: 'title', // title | play | win | lose
    room: 0,
    timeLeft: DAWN_SECONDS,
    elapsed: 0,
    score: 0,
    inventory: ['hint-token', 'hint-token', 'hint-token'],
    selected: null,
    journal: [],
    dawnNumbers: [],
    message: 'Click an object to inspect it. Click an item, then an object, to use it.',
    overlay: null, // keypad | dial | journal | inspect
    keypadEntry: '',
    keypadIdle: 0,
    keypadWrong: 0,
    keypadLockout: 0,
    dials: [0, 0, 0],
    locks: freshLocks(),
    solvedRooms: [],
    keyTurns: 0,
    looted: {},
    stall: 0,
    hintsUsed: 0,
    cluesFound: 0,
    locksOpened: 0,
    mothCover: 0,
    mothTimer: 18,
    owlTimer: 25,
    vineTimer: -1,
    canFilledAt: -1,
    ticker: 0,
    started: false,
  };
}

function freshLocks() {
  return { keypad: false, dial: false, key: false };
}

export function currentRoom(state) {
  return ROOMS[state.room];
}

export function hasItem(state, id) {
  return state.inventory.includes(id);
}

export function addItem(state, id) {
  if (!id) return;
  state.inventory.push(id);
  const item = itemById(id);
  say(state, `Picked up: ${item ? item.name : id}.`);
}

export function removeItem(state, id) {
  const at = state.inventory.indexOf(id);
  if (at >= 0) state.inventory.splice(at, 1);
  if (state.selected === id) state.selected = null;
}

export function say(state, text) {
  state.message = text;
  state.stall = 0;
}

export function recordClue(state, text) {
  if (!state.journal.includes(text)) {
    state.journal.push(text);
    state.cluesFound += 1;
    state.score += 25;
  }
}

export function inspectProp(state, prop) {
  const room = currentRoom(state);
  state.stall = 0;
  if (prop.id === 'chart' && state.mothCover > 0) {
    state.mothCover = 0;
    say(state, 'You shoo the Moth of Veils. The star chart is readable again.');
    return 'moth';
  }
  if (prop.requires && !hasItem(state, prop.requires)) {
    say(state, prop.needsText || `It needs the ${itemById(prop.requires)?.name || prop.requires}.`);
    return 'needs';
  }
  if (prop.id === 'moonflower' && state.canFilledAt < 0) {
    say(state, 'The watering can is empty. The Rain Sprite giggles somewhere.');
    return 'needs';
  }
  if (prop.fill) {
    if (!hasItem(state, prop.fill)) {
      say(state, 'Clear water, nothing to carry it in yet.');
      return 'needs';
    }
    state.canFilledAt = state.elapsed;
    say(state, prop.text);
    return 'fill';
  }
  const lootKey = `${state.room}:${prop.id}`;
  if ((prop.gives || prop.alsoGives) && !state.looted[lootKey]) {
    state.looted[lootKey] = true;
    if (prop.gives) addItem(state, prop.gives);
    if (prop.alsoGives) addItem(state, prop.alsoGives);
    if (prop.text) say(state, prop.text);
    if (prop.clue) recordClue(state, prop.clue);
    if (prop.id === 'moonflower') state.canFilledAt = -1;
    if (prop.id === 'vines') state.vineTimer = 40;
    return 'loot';
  }
  if (prop.clue) {
    recordClue(state, prop.clue);
    if (prop.dawn && !state.dawnNumbers.includes(room.dawnNumber)) {
      state.dawnNumbers.push(room.dawnNumber);
      say(state, `${prop.clue} (Journal dawn numbers: ${state.dawnNumbers.join(' · ') || 'none yet'})`);
      return 'dawn';
    }
    say(state, prop.clue);
    return 'clue';
  }
  say(state, prop.text || `The ${prop.name} offers nothing more.`);
  return 'plain';
}

export function useSelectedOnProp(state, prop) {
  if (!state.selected) return inspectProp(state, prop);
  if (prop.requires === state.selected || prop.fill === state.selected) {
    return inspectProp(state, prop);
  }
  const item = itemById(state.selected);
  say(state, `The ${item ? item.name : state.selected} does nothing to the ${prop.name}.`);
  state.stall = 0;
  return 'noeffect';
}

export function combineSelected(state, otherId) {
  const pair = [state.selected, otherId].sort().join('+');
  if (pair === 'oil-can+rusty-crank') {
    removeItem(state, 'rusty-crank');
    state.selected = null;
    addItem(state, 'oiled-crank');
    say(state, 'Oil meets rust. The crank turns sweetly now: an Oiled Crank.');
    return true;
  }
  say(state, 'Those two refuse to become anything together.');
  return false;
}

export function openKeypad(state) {
  const room = currentRoom(state);
  if (state.locks.keypad) {
    say(state, 'The keypad lock is already open. It hums a small, satisfied hum.');
    return;
  }
  if (room.keypad.poweredBy && !hasItem(state, room.keypad.poweredBy) && !state.looted['fuse-used']) {
    say(state, 'The keypad is dark. The Spark Imp keeps it that way until a fuse feeds it.');
    return;
  }
  state.overlay = 'keypad';
  state.keypadEntry = '';
  state.keypadIdle = 0;
}

export function pressKeypadDigit(state, digit) {
  if (state.keypadLockout > 0) return;
  if (state.keypadEntry.length >= 4) return;
  state.keypadEntry += digit;
  state.keypadIdle = 0;
  if (state.keypadEntry.length === 4) submitKeypad(state);
}

export function submitKeypad(state) {
  const room = currentRoom(state);
  if (state.keypadEntry === room.keypad.code) {
    state.locks.keypad = true;
    state.locksOpened += 1;
    state.score += 100;
    state.overlay = null;
    state.keypadWrong = 0;
    say(state, room.keypad.final
      ? 'The Dawn Herald bows. Every dawn you counted, spoken in order — the final keypad opens!'
      : 'A deep clunk. The keypad lock opens!');
    checkDoor(state);
    return true;
  }
  state.keypadWrong += 1;
  state.keypadEntry = '';
  const echo = guardiansInRoom(state.room).some((g) => g.id === 'echo-warden');
  if (echo && state.keypadWrong >= 3) {
    state.keypadLockout = 10;
    state.keypadWrong = 0;
    say(state, 'Wrong again. The Echo Warden puts the keypad to sleep for 10 seconds.');
  } else if (room.keypad.final) {
    say(state, `Wrong. The Dawn Herald reads your journal: dawn numbers held — ${state.dawnNumbers.join(' · ') || 'none'}. Speak them in room order.`);
  } else {
    say(state, 'Wrong code. The keypad buzzes, unimpressed.');
  }
  return false;
}

export function openDial(state) {
  if (state.locks.dial) {
    say(state, 'The dial lock is already open, rings resting at their answer.');
    return;
  }
  state.overlay = 'dial';
}

export function turnDial(state, index, dir) {
  const n = DIAL_SYMBOLS.length;
  state.dials[index] = (state.dials[index] + dir + n) % n;
  state.stall = 0;
}

export function submitDial(state) {
  const room = currentRoom(state);
  const shown = state.dials.map((d) => DIAL_SYMBOLS[d]);
  if (shown.join('') === room.dial.combo.join('')) {
    state.locks.dial = true;
    state.locksOpened += 1;
    state.score += 100;
    state.overlay = null;
    say(state, 'The rings settle with a chord of small bells. The dial lock opens!');
    checkDoor(state);
    return true;
  }
  const gremlin = guardiansInRoom(state.room).some((g) => g.id === 'gear-gremlin');
  const warden = guardiansInRoom(state.room).some((g) => g.id === 'prism-warden');
  if (gremlin) {
    const at = Math.floor(Math.abs(Math.sin(state.elapsed * 7.3)) * 3) % 3;
    state.dials[at] = (state.dials[at] + 3) % DIAL_SYMBOLS.length;
    say(state, 'Wrong order — and the Gear Gremlin spins one dial for spite!');
  } else if (warden) {
    state.dials = [0, 0, 0];
    say(state, 'Wrong order. The Prism Warden resets the rings to zero.');
  } else {
    say(state, 'Wrong order. The rings click back, waiting for the room\'s own answer.');
  }
  return false;
}

export function tryKeyLock(state) {
  const room = currentRoom(state);
  if (state.locks.key) {
    say(state, 'The key lock is open. The key rests in it, retired with honours.');
    return;
  }
  if (!hasItem(state, room.key.item)) {
    say(state, `The keyhole wants a ${itemById(room.key.item)?.name || 'key'}. ${room.key.clue}`);
    return;
  }
  const turnsNeeded = room.key.turns || 1;
  state.keyTurns += 1;
  if (state.keyTurns < turnsNeeded) {
    say(state, 'The Iron Tortoise insists on ceremony: turn the key once more.');
    return;
  }
  state.locks.key = true;
  state.locksOpened += 1;
  state.score += 100;
  state.keyTurns = 0;
  say(state, 'The key turns like it was always meant to. The key lock opens!');
  checkDoor(state);
}

export function locksOpenCount(state) {
  return (state.locks.keypad ? 1 : 0) + (state.locks.dial ? 1 : 0) + (state.locks.key ? 1 : 0);
}

export function checkDoor(state) {
  if (locksOpenCount(state) < 3) return false;
  state.solvedRooms.push(state.room);
  state.score += 250;
  if (state.room >= ROOMS.length - 1) {
    state.screen = 'win';
    state.score += Math.max(0, Math.floor(state.timeLeft)) * 2;
    say(state, 'Dawn breaks over the observatory. You are out!');
    return true;
  }
  state.room += 1;
  state.locks = freshLocks();
  state.dials = [0, 0, 0];
  state.keypadEntry = '';
  state.keypadWrong = 0;
  state.keypadLockout = 0;
  state.keyTurns = 0;
  state.overlay = null;
  state.mothTimer = 18;
  state.owlTimer = 25;
  say(state, `The door swings wide. Room ${state.room + 1}: ${currentRoom(state).name}. ${currentRoom(state).intro}`);
  return true;
}

export function useHint(state) {
  if (state.stall < 45) {
    say(state, 'The room has not stalled you yet. A hint only comes once it truly has (45s).');
    return false;
  }
  if (!hasItem(state, 'hint-token')) {
    say(state, 'No hint tokens left. The room believes in you anyway.');
    return false;
  }
  removeItem(state, 'hint-token');
  state.hintsUsed += 1;
  state.score = Math.max(0, state.score - 50);
  const room = currentRoom(state);
  if (!state.locks.keypad) say(state, `Hint: ${room.keypad.clue}`);
  else if (!state.locks.dial) say(state, `Hint: ${room.dial.clue}`);
  else if (!state.locks.key) say(state, `Hint: ${room.key.clue}`);
  state.stall = 0;
  return true;
}

export function tickState(state, dt) {
  if (state.screen !== 'play') return;
  state.elapsed += dt;
  state.timeLeft -= dt;
  state.stall += dt;
  state.ticker += dt;
  if (state.timeLeft <= 0) {
    state.timeLeft = 0;
    state.screen = 'lose';
    say(state, 'Dawn arrived and the tower kept its keeper. Try again — the rooms remember nothing.');
    return;
  }
  if (state.keypadLockout > 0) state.keypadLockout -= dt;
  // Tick Sentinel: clears a half-typed entry after 12 idle seconds.
  if (state.overlay === 'keypad' && state.keypadEntry.length > 0) {
    state.keypadIdle += dt;
    if (state.keypadIdle > 12 && guardiansInRoom(state.room).some((g) => g.id === 'tick-sentinel')) {
      state.keypadEntry = '';
      state.keypadIdle = 0;
      say(state, 'The Tick Sentinel sweeps the half-typed code away.');
    }
  }
  // Moth of Veils: covers the star chart now and then.
  if (guardiansInRoom(state.room).some((g) => g.id === 'moth-of-veils')) {
    if (state.mothCover > 0) state.mothCover -= dt;
    else {
      state.mothTimer -= dt;
      if (state.mothTimer <= 0) {
        state.mothCover = 5;
        state.mothTimer = 30;
      }
    }
  }
  // Counterweight Owl: nudges dial 1 until some dial is right.
  if (guardiansInRoom(state.room).some((g) => g.id === 'counterweight-owl') && !state.locks.dial) {
    const room = currentRoom(state);
    const anyRight = state.dials.some((d, i) => DIAL_SYMBOLS[d] === room.dial.combo[i]);
    if (!anyRight) {
      state.owlTimer -= dt;
      if (state.owlTimer <= 0) {
        state.dials[0] = (state.dials[0] + DIAL_SYMBOLS.length - 1) % DIAL_SYMBOLS.length;
        state.owlTimer = 25;
        if (state.overlay === 'dial') say(state, 'The Counterweight Owl nudges the first dial back a step.');
      }
    }
  }
  // Vine Keeper: vines regrow over the carving.
  if (state.vineTimer > 0) {
    state.vineTimer -= dt;
    if (state.vineTimer <= 0) {
      state.looted[`${state.room}:vines`] = false;
      say(state, 'The Vine Keeper regrows the vines over the carving. Trim again if you need it.');
    }
  }
  // Rain Sprite: empties a filled can after 20 seconds.
  if (state.canFilledAt >= 0 && state.elapsed - state.canFilledAt > 20) {
    state.canFilledAt = -1;
    say(state, 'The Rain Sprite empties your watering can, giggling. Fill it again.');
  }
}

export function stageForScreenshot(state, n) {
  state.screen = 'play';
  state.started = true;
  if (n === 1) {
    // The cover is the game's real title screen: the observatory at dawn,
    // the three-lock door, and the quantified census — exactly what a
    // player sees before clicking BEGIN ESCAPE.
    state.screen = 'title';
    state.started = false;
    state.room = 0;
    state.inventory = ['hint-token', 'hint-token', 'hint-token'];
    state.locks = { keypad: false, dial: false, key: false };
    state.locksOpened = 0;
    state.dawnNumbers = [];
    state.journal = [];
    state.cluesFound = 0;
    state.score = 0;
    state.timeLeft = DAWN_SECONDS;
    state.overlay = null;
    state.keypadEntry = '';
    state.mothCover = 0;
    state.selected = null;
    state.ticker = 0;
  } else if (n === 2) {
    state.room = 2;
    state.inventory = ['hint-token', 'oiled-crank', 'fuse', 'copper-key', 'gear-token'];
    state.locks = { keypad: true, dial: false, key: false };
    state.locksOpened = 7;
    state.solvedRooms = [0, 1];
    state.dawnNumbers = [4, 1];
    state.journal = [ROOMS[2].props[0].clue, ROOMS[2].props[5].clue];
    state.cluesFound = 9;
    state.score = 1425;
    state.timeLeft = 438;
    state.dials = [3, 4, 0];
    state.overlay = 'dial';
    say(state, 'The wound orrery settles: Neptune, gear, sun. The Gear Gremlin is watching.');
  } else if (n === 3) {
    state.room = 4;
    state.inventory = ['hint-token', 'dawn-prism', 'captain-key'];
    state.locks = { keypad: false, dial: true, key: false };
    state.locksOpened = 13;
    state.solvedRooms = [0, 1, 2, 3];
    state.dawnNumbers = [4, 1, 7, 2];
    state.journal = [
      ROOMS[0].props[0].clue,
      ROOMS[1].props[1].clue,
      ROOMS[2].props[0].clue,
      ROOMS[3].props[1].clue,
      'Dawn numbers, in room order: 4 · 1 · 7 · 2',
      ROOMS[4].props[3].clue,
      ROOMS[4].props[2].clue,
    ];
    state.cluesFound = 24;
    state.score = 2875;
    state.timeLeft = 201;
    state.overlay = 'journal';
    say(state, 'The Dawn Herald waits. Your journal holds every dawn: 4 · 1 · 7 · 2.');
  } else if (n === 4) {
    state.room = 4;
    state.inventory = ['hint-token', 'dawn-prism', 'captain-key'];
    state.locks = { keypad: true, dial: true, key: true };
    state.locksOpened = 15;
    state.solvedRooms = [0, 1, 2, 3, 4];
    state.dawnNumbers = [4, 1, 7, 2];
    state.journal = ['Dawn numbers, in room order: 4 · 1 · 7 · 2'];
    state.cluesFound = 31;
    state.score = 3650;
    state.timeLeft = 164;
    state.screen = 'win';
    say(state, 'Dawn breaks over the observatory. You are out!');
  }
  return state;
}
