// content.js — every room, lock, clue, item and guardian of The Brass Observatory.
// The census counts below are computed from this data, so the numbers the game
// shows in its quantified strip are always the real content counts.

export const GAME_TITLE = 'THE BRASS OBSERVATORY';
export const GAME_SUBTITLE = 'Escape Protocol — five locked rooms before dawn';

export const ITEMS = [
  { id: 'screwdriver', name: 'Screwdriver', glyph: '✚', color: '#e8b34b', blurb: 'A flat-head screwdriver with a brass handle.' },
  { id: 'brass-key', name: 'Brass Key', glyph: '⚷', color: '#d9a441', blurb: 'Warm to the touch. It smells faintly of machine oil.' },
  { id: 'star-lens', name: 'Star Lens', glyph: '◎', color: '#9fd8ff', blurb: 'A polished lens that makes faint ink glow.' },
  { id: 'magnifier', name: 'Magnifier', glyph: '⌕', color: '#cfe8ff', blurb: 'Heavy glass in a walnut frame.' },
  { id: 'iron-key', name: 'Iron Key', glyph: '⚷', color: '#b8c4cc', blurb: 'Cold, black, and heavier than it looks.' },
  { id: 'wax-seal', name: 'Wax Seal', glyph: '⬢', color: '#d96a6a', blurb: 'A seal stamped with a tiny owl.' },
  { id: 'oil-can', name: 'Oil Can', glyph: '▣', color: '#7fd08a', blurb: 'Still half full of clock oil.' },
  { id: 'rusty-crank', name: 'Rusty Crank', glyph: '✜', color: '#c47b4a', blurb: 'Seized solid with orange rust.' },
  { id: 'oiled-crank', name: 'Oiled Crank', glyph: '✜', color: '#e8b34b', blurb: 'Turns sweetly now. Combine oil with the rusty crank.' },
  { id: 'fuse', name: 'Glass Fuse', glyph: 'ϟ', color: '#ffe27a', blurb: 'A fuse rated for exactly one keypad.' },
  { id: 'copper-key', name: 'Copper Key', glyph: '⚷', color: '#e08a5a', blurb: 'Green at the edges, bright at the teeth.' },
  { id: 'gear-token', name: 'Gear Token', glyph: '⚙', color: '#d9c27a', blurb: 'A token with nine teeth and a stamped arrow.' },
  { id: 'watering-can', name: 'Watering Can', glyph: '♒', color: '#7ab8d9', blurb: 'Empty, for now. The fountain looks generous.' },
  { id: 'shears', name: 'Garden Shears', glyph: '✂', color: '#a8d97a', blurb: 'Sharp enough to argue with vines.' },
  { id: 'silver-key', name: 'Silver Key', glyph: '⚷', color: '#e6edf2', blurb: 'It grew inside a flower. Do not ask how.' },
  { id: 'dawn-prism', name: 'Dawn Prism', glyph: '◆', color: '#ffb3d9', blurb: 'Splits lamplight into a small, patient rainbow.' },
  { id: 'captain-key', name: 'Captain Key', glyph: '⚷', color: '#ffd76a', blurb: 'The last key. Its bow is shaped like a rising sun.' },
  { id: 'hint-token', name: 'Hint Token', glyph: '?', color: '#b49ae0', blurb: 'Spend it after the room has truly stalled you.' },
];

export const GUARDIANS = [
  { id: 'tick-sentinel', name: 'Tick Sentinel', room: 0, lock: 'keypad', behavior: 'Clears a half-typed keypad entry after 12 idle seconds.' },
  { id: 'counterweight-owl', name: 'Counterweight Owl', room: 0, lock: 'dial', behavior: 'Nudges the first dial back one step every 25 seconds until a dial is right.' },
  { id: 'moth-of-veils', name: 'Moth of Veils', room: 0, lock: 'clue', behavior: 'Settles over the star chart for a few seconds. Click it to shoo it away.' },
  { id: 'echo-warden', name: 'Echo Warden', room: 1, lock: 'keypad', behavior: 'Three wrong codes in a row and the keypad sleeps for 10 seconds.' },
  { id: 'dust-archivist', name: 'Dust Archivist', room: 1, lock: 'clue', behavior: 'Lets fine print fade; the magnifier brings it back.' },
  { id: 'iron-tortoise', name: 'Iron Tortoise', room: 1, lock: 'key', behavior: 'The iron key must be turned twice; the tortoise insists on ceremony.' },
  { id: 'gear-gremlin', name: 'Gear Gremlin', room: 2, lock: 'dial', behavior: 'On a wrong dial submit, spins one dial to a random symbol.' },
  { id: 'spark-imp', name: 'Spark Imp', room: 2, lock: 'keypad', behavior: 'Keeps the keypad dark until a fuse feeds it.' },
  { id: 'copper-serpent', name: 'Copper Serpent', room: 2, lock: 'key', behavior: 'Coils around the copper key until the orrery turns.' },
  { id: 'vine-keeper', name: 'Vine Keeper', room: 3, lock: 'clue', behavior: 'Regrows vines over the petal clue 40 seconds after a trim.' },
  { id: 'rain-sprite', name: 'Rain Sprite', room: 3, lock: 'key', behavior: 'Empties a filled watering can after 20 seconds, giggling.' },
  { id: 'prism-warden', name: 'Prism Warden', room: 4, lock: 'dial', behavior: 'Resets the final dials when a full wrong order is submitted.' },
  { id: 'dawn-herald', name: 'Dawn Herald', room: 4, lock: 'keypad', behavior: 'Reads back which dawn numbers your journal truly holds.' },
];

export const DIAL_SYMBOLS = ['☀', '☾', '★', '♆', '⚙', '✿', '♒', '◆'];

// Each room: three locks on one door. keypad code hides in plain sight,
// the dial order is shown by a prop, and the key waits at the end of an
// item chain. dawnNumber is recorded in the journal and becomes the
// final room's keypad code, in room order.
export const ROOMS = [
  {
    name: 'Observatory',
    dawnNumber: 4,
    palette: { wall: '#2c3a5e', wallDark: '#1c2745', floor: '#4a3826', accent: '#e8b34b', glow: '#ffd98a', trim: '#8a6a34' },
    intro: 'The night keeper is locked in. Dawn is coming, and the door has opinions.',
    keypad: { code: '4217', clue: 'Star chart, in plain sight: Vega 4 · Altair 2 · Deneb 1 · Rigel 7.' },
    dial: { combo: ['☀', '☾', '★'], clue: 'The painting over the desk: sun, then moon, then star.' },
    key: { item: 'brass-key', clue: 'Something glints behind the vent screws.' },
    props: [
      { id: 'chart', name: 'Star Chart', kind: 'chart', x: 120, y: 150, w: 190, h: 150, clue: 'Four bright stars are circled: Vega 4, Altair 2, Deneb 1, Rigel 7. A code hiding in plain sight.' },
      { id: 'desk', name: 'Keeper Desk', kind: 'desk', x: 90, y: 330, w: 230, h: 120, gives: 'screwdriver', text: 'In the top drawer: a screwdriver, still warm from the lamp.' },
      { id: 'vent', name: 'Wall Vent', kind: 'vent', x: 360, y: 180, w: 110, h: 90, requires: 'screwdriver', gives: 'brass-key', text: 'Four screws later, the vent sighs open. A brass key!' },
      { id: 'painting', name: 'Sun Painting', kind: 'painting', x: 520, y: 140, w: 170, h: 120, clue: 'Painted in gold leaf, left to right: a sun, a moon, a star. The dials would like this order.' },
      { id: 'clock', name: 'Dawn Clock', kind: 'clock', x: 700, y: 150, w: 88, h: 120, clue: 'The dawn clock has only one hand, pointing at 4. Your journal notes: dawn number 4.', dawn: true },
      { id: 'telescope', name: 'Telescope', kind: 'telescope', x: 330, y: 340, w: 200, h: 130, gives: 'star-lens', text: 'The spare star lens sits in its velvet nest. Taken.' },
      { id: 'plant', name: 'Potted Fern', kind: 'plant', x: 560, y: 360, w: 110, h: 110, clue: 'Under the fern, a scratched note: "The owl only nudges the first dial."' },
    ],
  },
  {
    name: 'Library Vault',
    dawnNumber: 1,
    palette: { wall: '#4a2e3a', wallDark: '#331f28', floor: '#3d2c1e', accent: '#d96a6a', glow: '#ffc98a', trim: '#7a4a3a' },
    intro: 'Books breathe dust here. One of them is breathing a code.',
    keypad: { code: '1984', clue: 'Globe fine print, under the magnifier: "Est. 1984, the year of the first keeper."' },
    dial: { combo: ['⚙', '☀', '☾'], clue: 'Book spines on the middle shelf, gold first: gear, sun, moon.' },
    key: { item: 'iron-key', clue: 'The top shelf is too high — unless something tall helps.', turns: 2 },
    props: [
      { id: 'shelf', name: 'Book Shelf', kind: 'shelf', x: 100, y: 140, w: 240, h: 220, clue: 'Gold-banded spines, left to right: a gear, a sun, a moon. The dials approve.' },
      { id: 'globe', name: 'Old Globe', kind: 'globe', x: 390, y: 300, w: 130, h: 150, requires: 'magnifier', clue: 'Under the magnifier, tiny print circles the equator: "Est. 1984 — the year of the first keeper."', needsText: 'The print is far too small. Something with a lens would help.' },
      { id: 'reading-desk', name: 'Reading Desk', kind: 'desk', x: 560, y: 350, w: 220, h: 110, gives: 'magnifier', text: 'A magnifier rests on an open atlas. Taken.' },
      { id: 'ladder', name: 'Rolling Ladder', kind: 'ladder', x: 700, y: 160, w: 90, h: 260, gives: 'iron-key', text: 'From the top shelf, behind "Tortoise Ceremonies Vol. II": an iron key.' },
      { id: 'seal-box', name: 'Seal Box', kind: 'chest', x: 160, y: 390, w: 120, h: 80, gives: 'wax-seal', text: 'A wax seal stamped with a tiny owl. Taken.' },
      { id: 'portrait', name: 'Keeper Portrait', kind: 'painting', x: 540, y: 140, w: 150, h: 120, clue: 'The first keeper holds up one finger. Journal: dawn number 1.', dawn: true },
    ],
  },
  {
    name: 'Clockwork Lab',
    dawnNumber: 7,
    palette: { wall: '#27473c', wallDark: '#18302a', floor: '#42331f', accent: '#7fd08a', glow: '#d9ffb0', trim: '#5a7a4a' },
    intro: 'Everything ticks. Something here ticks in the wrong direction.',
    keypad: { code: '0909', clue: 'Gear teeth on the token: nine teeth, twice stamped. 09 09.', poweredBy: 'fuse' },
    dial: { combo: ['♆', '⚙', '☀'], clue: 'The wound orrery settles: Neptune, gear, sun — in that order.' },
    key: { item: 'copper-key', clue: 'A copper serpent coils around something bright. It waits for the orrery to turn.' },
    props: [
      { id: 'orrery', name: 'Brass Orrery', kind: 'orrery', x: 300, y: 260, w: 240, h: 190, requires: 'oiled-crank', clue: 'The orrery turns and settles: Neptune, then a gear, then the sun. The serpent uncoils — a copper key drops!', gives: 'copper-key', needsText: 'The orrery crank socket is empty. A crank that turns would help.' },
      { id: 'workbench', name: 'Workbench', kind: 'desk', x: 90, y: 360, w: 220, h: 110, gives: 'rusty-crank', text: 'A rusty crank and, beside it, a gear token with nine teeth. Both taken.', alsoGives: 'gear-token' },
      { id: 'oil-shelf', name: 'Oil Shelf', kind: 'shelf', x: 620, y: 150, w: 180, h: 130, gives: 'oil-can', text: 'Clock oil, half a can. Taken. Rust fears this.' },
      { id: 'fuse-box', name: 'Fuse Box', kind: 'vent', x: 120, y: 170, w: 110, h: 90, gives: 'fuse', text: 'One good glass fuse among the dead ones. Taken.' },
      { id: 'gearwall', name: 'Gear Wall', kind: 'gears', x: 560, y: 300, w: 210, h: 150, clue: 'Seven gears, each stamped with a dawn numeral. The largest reads 7. Journal: dawn number 7.', dawn: true },
      { id: 'token-note', name: 'Token Note', kind: 'chart', x: 330, y: 140, w: 170, h: 100, clue: 'Pinned note: "Nine teeth, twice stamped — the keypad counts 09 09."' },
    ],
  },
  {
    name: 'Greenhouse',
    dawnNumber: 2,
    palette: { wall: '#2e4a2e', wallDark: '#1d331f', floor: '#3a3320', accent: '#a8d97a', glow: '#e8ffb0', trim: '#5a7a3a' },
    intro: 'It rains indoors here, politely, and only on the plants that ask.',
    keypad: { code: '2210', clue: 'Thermometer at dawn: 22 degrees, then the hygrometer: 10. 2210.' },
    dial: { combo: ['✿', '♒', '☾'], clue: 'Petal order on the moonflower: flower, water, moon.' },
    key: { item: 'silver-key', clue: 'A dry moonflower bud. Water might persuade it.' },
    props: [
      { id: 'fountain', name: 'Fountain', kind: 'fountain', x: 120, y: 320, w: 190, h: 140, fill: 'watering-can', text: 'The watering can fills with clear, cold water.' },
      { id: 'moonflower', name: 'Moonflower', kind: 'plant', x: 420, y: 280, w: 170, h: 190, requires: 'watering-can', gives: 'silver-key', clue: 'Watered, the moonflower opens: petals read flower, water, moon — and a silver key grows at its heart!', needsText: 'The moonflower bud is dry and shut tight. It looks thirsty.' },
      { id: 'tool-rack', name: 'Tool Rack', kind: 'shelf', x: 640, y: 160, w: 170, h: 130, gives: 'shears', text: 'Garden shears, oiled and eager. Taken.', alsoGives: 'watering-can' },
      { id: 'vines', name: 'Vine Wall', kind: 'vines', x: 610, y: 310, w: 200, h: 160, requires: 'shears', clue: 'Behind the trimmed vines, carved numerals: "22 at dawn, 10 after." A keypad code: 2210.', needsText: 'Thick vines cover a carving. Something sharp could trim them.' },
      { id: 'thermometer', name: 'Thermometer', kind: 'clock', x: 350, y: 150, w: 70, h: 130, clue: 'Two brass needles: 2 and 2, side by side. Journal: dawn number 2.', dawn: true },
    ],
  },
  {
    name: "Captain's Cabin",
    dawnNumber: 0,
    palette: { wall: '#3a2c5e', wallDark: '#271d45', floor: '#4a3426', accent: '#ffb3d9', glow: '#ffd9f0', trim: '#8a5a8a' },
    intro: 'The last door. Everything the tower taught you is the key.',
    keypad: { code: '4172', clue: 'The Dawn Herald waits: the code is your journal\'s dawn numbers, in room order.', final: true },
    dial: { combo: ['◆', '☀', '✿'], clue: 'Through the dawn prism: prism, sun, flower — the tower\'s three dawns.' },
    key: { item: 'captain-key', clue: 'The captain\'s safe. Its dial is a small, patient rainbow.' },
    props: [
      { id: 'safe', name: "Captain's Safe", kind: 'safe', x: 140, y: 300, w: 180, h: 160, requires: 'dawn-prism', gives: 'captain-key', text: 'Prism light crosses the safe dial and it clicks open. The Captain Key!', needsText: 'The safe dial is dark. It wants split light — a prism.' },
      { id: 'prism-stand', name: 'Prism Stand', kind: 'orrery', x: 420, y: 300, w: 170, h: 160, gives: 'dawn-prism', text: 'The dawn prism, warm as a held breath. Taken.' },
      { id: 'captain-desk', name: "Captain's Desk", kind: 'desk', x: 620, y: 360, w: 220, h: 110, clue: 'The captain\'s last entry: "My code is every dawn the keeper counted, in the order the rooms gave them."' },
      { id: 'dawn-window', name: 'Dawn Window', kind: 'window', x: 380, y: 130, w: 220, h: 150, clue: 'Through the prism light: a prism, a sun, a flower. The final dials want this order.' },
      { id: 'herald', name: 'Dawn Herald', kind: 'painting', x: 660, y: 140, w: 140, h: 130, clue: 'The Herald speaks: "Your journal holds the dawn numbers. Speak them in room order."' },
    ],
  },
];

const COMMENTARY_TEMPLATES = [
  'The {guardian} watches the {room} door.',
  'Somewhere in the {room}, a lock clears its throat.',
  'Dawn is closer. The {guardian} pretends not to care.',
  'A clue hides in plain sight in the {room}. It always does.',
  'The keeper counts dawn numbers the way sailors count stars.',
  'In the {room}, even the furniture is holding a secret.',
  'The {guardian} has seen a hundred keepers. Few brought a journal.',
  'Tick. Tock. The {room} door remains unconvinced.',
  'Every lock in the {room} answers to something else in the room.',
  'The tower hums. The {guardian} hums back, off-key.',
  'A keypad blinks in the {room}, patient as a cat.',
  'The {room} rewards the keeper who reads before reaching.',
];

export function buildCommentaryLines() {
  const lines = [];
  for (const template of COMMENTARY_TEMPLATES) {
    for (const room of ROOMS) {
      const guardian = GUARDIANS.find((g) => g.room === ROOMS.indexOf(room));
      lines.push(template.replace('{room}', room.name).replace('{guardian}', guardian.name));
    }
  }
  return lines;
}

export const COMMENTARY = buildCommentaryLines();

export function countClues() {
  let n = 0;
  for (const room of ROOMS) {
    n += 3; // keypad clue, dial clue, key clue
    for (const prop of room.props) if (prop.clue) n += 1;
  }
  return n;
}

export function countHotspots() {
  let n = 0;
  for (const room of ROOMS) n += room.props.length + 3; // props + three locks
  return n;
}

export const CENSUS = {
  rooms: ROOMS.length,
  locks: ROOMS.length * 3,
  clues: countClues(),
  items: ITEMS.length,
  guardians: GUARDIANS.length,
  commentary: COMMENTARY.length,
  hotspots: countHotspots(),
};

export function censusStrip() {
  return `${CENSUS.rooms} ROOMS · ${CENSUS.locks} LOCKS · ${CENSUS.clues} CLUES · ${CENSUS.items} ITEMS · ${CENSUS.guardians} GUARDIANS · ${CENSUS.hotspots} HOTSPOTS`;
}

export function censusStats() {
  return [
    [CENSUS.rooms, 'ROOMS'],
    [CENSUS.locks, 'LOCKS'],
    [CENSUS.clues, 'CLUES'],
    [CENSUS.items, 'ITEMS'],
    [CENSUS.guardians, 'GUARDIANS'],
    [CENSUS.hotspots, 'HOTSPOTS'],
  ];
}

export function itemById(id) {
  return ITEMS.find((i) => i.id === id) || null;
}

export function guardiansInRoom(roomIndex) {
  return GUARDIANS.filter((g) => g.room === roomIndex);
}
