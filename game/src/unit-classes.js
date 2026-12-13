// The two armies. Five guard classes the player commands, five host
// classes the AI throws at them. Stats are level-1 values; each extra
// level adds +3 HP, +1 ATK and +1 DEF every second level.

export const CLASSES = {
  knight: {
    name: 'Knight', glyph: '♞', hp: 30, atk: 11, def: 5, move: 4,
    range: [1, 1], hit: 90, crit: 5,
    ability: 'Guard Wall', abilityText: 'Adjacent allies take −3 damage',
    blurb: 'Brass plate, ash-grey cloak, no intention of moving.',
  },
  lancer: {
    name: 'Lancer', glyph: '♜', hp: 24, atk: 12, def: 3, move: 6,
    range: [1, 1], hit: 88, crit: 10,
    ability: 'Charge', abilityText: '+4 damage after moving 3+ tiles',
    blurb: 'All momentum. Point her at something and step aside.',
  },
  archer: {
    name: 'Archer', glyph: '♝', hp: 20, atk: 10, def: 2, move: 5,
    range: [2, 3], hit: 92, crit: 12,
    ability: 'Volley', abilityText: 'Range 2–3; hills extend to 4',
    blurb: 'Fletches her own arrows from cinderwood. Never misses twice.',
  },
  pyro: {
    name: 'Pyromancer', glyph: '♟', hp: 19, atk: 13, def: 1, move: 4,
    range: [1, 2], hit: 85, crit: 8,
    ability: 'Fireball', abilityText: 'Splash: half damage to neighbours',
    blurb: 'Apprenticed to the foundry furnaces. It shows.',
  },
  cleric: {
    name: 'Cleric', glyph: '♚', hp: 21, atk: 7, def: 3, move: 5,
    range: [1, 2], hit: 90, crit: 0,
    ability: 'Mend', abilityText: 'Heal an ally for 12 instead of attacking',
    blurb: 'Carries a hand-bell and a stubborn refusal to lose anyone.',
  },
  raider: {
    name: 'Cinder Raider', glyph: '♞', hp: 22, atk: 10, def: 2, move: 5,
    range: [1, 1], hit: 85, crit: 5,
    ability: '—', abilityText: '',
    blurb: 'Ash mask, short blade, shorter temper.',
  },
  slinger: {
    name: 'Ash Slinger', glyph: '♝', hp: 17, atk: 9, def: 1, move: 5,
    range: [2, 3], hit: 86, crit: 8,
    ability: '—', abilityText: '',
    blurb: 'Hurls slag that has not finished cooling.',
  },
  brute: {
    name: 'Slag Brute', glyph: '♜', hp: 36, atk: 13, def: 4, move: 4,
    range: [1, 1], hit: 80, crit: 5,
    ability: '—', abilityText: '',
    blurb: 'A foundry door, repurposed as a shield, with opinions.',
  },
  hexer: {
    name: 'Cinder Hexer', glyph: '♟', hp: 18, atk: 12, def: 1, move: 4,
    range: [1, 2], hit: 84, crit: 6,
    ability: 'Splash', abilityText: 'Half damage to neighbours',
    blurb: 'Whispers to embers until they misbehave.',
  },
  warlord: {
    name: 'Host Warlord', glyph: '♚', hp: 42, atk: 15, def: 5, move: 5,
    range: [1, 2], hit: 88, crit: 10,
    ability: 'Dread', abilityText: 'Adjacent foes −10 hit',
    blurb: 'Intends to melt the Ninth Bell into a crown.',
  },
};

// The six ember guards, in spawn order.
export const ROSTER = [
  { cls: 'knight', name: 'Bram' },
  { cls: 'lancer', name: 'Sella' },
  { cls: 'archer', name: 'Ivo' },
  { cls: 'pyro', name: 'Maren' },
  { cls: 'cleric', name: 'Tomas' },
  { cls: 'knight', name: 'Petra' },
];

const HOST_NAMES = ['Vask', 'Odo', 'Rill', 'Hessa', 'Gorn', 'Maud', 'Pell', 'Sorn', 'Ilsa', 'Brakk'];
export const foeName = (i) => HOST_NAMES[i % HOST_NAMES.length];

// Classes whose hits splash onto the target's neighbours.
export const isSplash = (cls) => cls === 'pyro' || cls === 'hexer';

let serial = 0;

// Build a live unit from a class template at a given level. px/py are the
// render position in tile units; the renderer eases them toward x/y so
// movement glides instead of teleporting.
export function makeUnit(cls, name, side, x, y, level = 1) {
  const base = CLASSES[cls];
  const grown = level - 1;
  const maxHp = base.hp + grown * 3;
  return {
    id: ++serial,
    cls, name, side, x, y, level,
    maxHp, hp: maxHp,
    atk: base.atk + grown,
    def: base.def + Math.floor(grown / 2),
    move: base.move,
    range: [...base.range],
    hit: base.hit,
    crit: base.crit,
    acted: false,     // has spent its action this phase
    moved: false,     // has spent its movement this phase
    movedTiles: 0,    // movement points spent (feeds the lancer charge)
    alive: true,
    flash: 0,         // white-hit flash timer, frames
    shake: 0,         // impact shake timer, frames
    px: x, py: y,
  };
}
