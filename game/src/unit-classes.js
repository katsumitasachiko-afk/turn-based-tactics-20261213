// The five ember-guard classes and the Cinder Host they face.

export const CLASSES = {
  knight: {
    name: 'Knight', glyph: '♞', hp: 30, atk: 11, def: 5, move: 4, range: [1, 1],
    hit: 90, crit: 5, ability: 'Guard Wall', abilityText: 'Adjacent allies take −3 damage',
    blurb: 'A brass wall with a sword. Holds the line so others can work.',
  },
  lancer: {
    name: 'Lancer', glyph: '♜', hp: 24, atk: 12, def: 3, move: 6, range: [1, 1],
    hit: 88, crit: 10, ability: 'Charge', abilityText: '+4 damage after moving 3+ tiles',
    blurb: 'Fastest hooves in the foundry. Hits like a dropped anvil.',
  },
  archer: {
    name: 'Archer', glyph: '♝', hp: 20, atk: 10, def: 2, move: 5, range: [2, 3],
    hit: 92, crit: 12, ability: 'Volley', abilityText: 'Range 2–3; hills extend to 4',
    blurb: 'Counts arrows the way misers count coins. Rarely wastes one.',
  },
  pyro: {
    name: 'Pyromancer', glyph: '♟', hp: 19, atk: 13, def: 1, move: 4, range: [1, 2],
    hit: 85, crit: 8, ability: 'Fireball', abilityText: 'Splash: half damage to neighbours',
    blurb: 'The foundry taught her fire. The Host is learning it too.',
  },
  cleric: {
    name: 'Cleric', glyph: '♚', hp: 21, atk: 7, def: 3, move: 5, range: [1, 2],
    hit: 90, crit: 0, ability: 'Mend', abilityText: 'Heal an ally for 12 instead of attacking',
    blurb: 'Rings a hand-bell for the fallen. Sometimes they answer.',
  },
  raider: {
    name: 'Cinder Raider', glyph: '♞', hp: 22, atk: 10, def: 2, move: 5, range: [1, 1],
    hit: 85, crit: 5, ability: '—', abilityText: '',
    blurb: 'Ash-masked and hungry.',
  },
  slinger: {
    name: 'Ash Slinger', glyph: '♝', hp: 17, atk: 9, def: 1, move: 5, range: [2, 3],
    hit: 86, crit: 8, ability: '—', abilityText: '',
    blurb: 'Throws slag that still glows.',
  },
  brute: {
    name: 'Slag Brute', glyph: '♜', hp: 36, atk: 13, def: 4, move: 4, range: [1, 1],
    hit: 80, crit: 5, ability: '—', abilityText: '',
    blurb: 'Wears a door for a shield. The door is winning.',
  },
  hexer: {
    name: 'Cinder Hexer', glyph: '♟', hp: 18, atk: 12, def: 1, move: 4, range: [1, 2],
    hit: 84, crit: 6, ability: 'Splash', abilityText: 'Half damage to neighbours',
    blurb: 'Speaks to embers. They answer rudely.',
  },
  warlord: {
    name: 'Host Warlord', glyph: '♚', hp: 42, atk: 15, def: 5, move: 5, range: [1, 2],
    hit: 88, crit: 10, ability: 'Dread', abilityText: 'Adjacent foes −10 hit',
    blurb: 'He wants the Ninth Bell melted into a crown.',
  },
};

export const ROSTER = [
  { cls: 'knight', name: 'Bram' },
  { cls: 'lancer', name: 'Sella' },
  { cls: 'archer', name: 'Ivo' },
  { cls: 'pyro', name: 'Maren' },
  { cls: 'cleric', name: 'Tomas' },
  { cls: 'knight', name: 'Petra' },
];

const FOE_NAMES = ['Vask', 'Odo', 'Rill', 'Hessa', 'Gorn', 'Maud', 'Pell', 'Sorn', 'Ilsa', 'Brakk'];

let nextId = 1;
export function makeUnit(cls, name, side, x, y, level = 1) {
  const c = CLASSES[cls];
  const bonus = level - 1;
  return {
    id: nextId++, cls, name, side, x, y, level,
    maxHp: c.hp + bonus * 3, hp: c.hp + bonus * 3,
    atk: c.atk + bonus, def: c.def + Math.floor(bonus / 2),
    move: c.move, range: [...c.range], hit: c.hit, crit: c.crit,
    acted: false, moved: false, alive: true, flash: 0, shake: 0,
    px: x, py: y, // render position, eases toward x,y
  };
}

export function foeName(i) { return FOE_NAMES[i % FOE_NAMES.length]; }
export const isSplash = (cls) => cls === 'pyro' || cls === 'hexer';
