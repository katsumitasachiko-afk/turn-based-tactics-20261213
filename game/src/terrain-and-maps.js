// Ground rules of the siege: what each kind of tile does to the unit
// standing on it, and the three battlefields of the campaign.
//
// Maps are drawn as nine strings of twelve characters:
//   . ash plain    F cinderwood    H bell hill     W slag canal
//   # foundry wall V ember vent    B ninth bell
//   P guard spawn (plain)          E host spawn (plain)

export const COLS = 12;
export const ROWS = 9;

// cost: movement points to enter (Infinity = impassable)
// cover: hit-chance penalty for anyone shooting at a unit here
// def: flat damage shaved off every hit taken here
export const TERRAIN = {
  plain:  { label: 'Ashen Plain',  cost: 1,        cover: 0,  def: 0, glyph: '' },
  forest: { label: 'Cinderwood',   cost: 2,        cover: 20, def: 1, glyph: '♣' },
  hill:   { label: 'Bell Hill',    cost: 2,        cover: 10, def: 1, glyph: '▲',
            reachBonus: 1, aimBonus: 10 },
  water:  { label: 'Slag Canal',   cost: Infinity, cover: 0,  def: 0, glyph: '≈' },
  wall:   { label: 'Foundry Wall', cost: Infinity, cover: 0,  def: 0, glyph: '▦' },
  vent:   { label: 'Ember Vent',   cost: 1,        cover: 0,  def: 0, glyph: '✹', burn: 3 },
  bell:   { label: 'Ninth Bell',   cost: 1,        cover: 15, def: 2, glyph: '♛' },
};

const CHAR_TO_TERRAIN = {
  '.': 'plain', F: 'forest', H: 'hill', W: 'water',
  '#': 'wall', V: 'vent', B: 'bell', P: 'plain', E: 'plain',
};

export const MAPS = [
  {
    name: 'Map 1 — The Ashen Ford',
    objective: 'Rout the Cinder Host',
    kind: 'rout',
    rows: [
      '....FF..HH..',
      '.P..FF....E.',
      '.P....WW..E.',
      '..P.F.WW.F..',
      '.P....WW..E.',
      '..P.F.WW.F..',
      '.P....WW..E.',
      '.P..FF....E.',
      '....FF..HH..',
    ],
    foes: ['raider', 'raider', 'slinger', 'raider', 'brute', 'slinger'],
  },
  {
    name: 'Map 2 — Foundry Yard',
    objective: 'Rout the Cinder Host',
    kind: 'rout',
    rows: [
      '..##..VV..##',
      '.P....VV..E.',
      '.P.F..##..FE',
      '.P..F....F..',
      '.P..V.##.V.E',
      '....F....F..',
      '.P.F..##..FE',
      '.P....VV..E.',
      '..##..VV..##',
    ],
    foes: ['raider', 'hexer', 'slinger', 'brute', 'raider', 'hexer', 'slinger', 'brute'],
  },
  {
    name: 'Map 3 — Siege of the Ninth Bell',
    objective: 'Seize the Ninth Bell (stand on ♛) or rout the Host',
    kind: 'seize',
    turnLimit: 12,
    rows: [
      'HH..F..F..HH',
      '.P...##...E.',
      '.P.F....F.E.',
      '.P..FBBF....',
      '.P...BB...E.',
      '....FBBF....',
      '.P.F....F.E.',
      '.P...##...E.',
      'HH..F..F..HH',
    ],
    foes: ['brute', 'hexer', 'slinger', 'warlord', 'raider', 'hexer', 'brute', 'slinger'],
  },
];

// Flatten a map definition into a tile list plus the two spawn lists,
// in reading order so roster/foe order matches the drawing.
export function parseMap(map) {
  const tiles = [];
  const guardSpawns = [];
  const hostSpawns = [];
  map.rows.forEach((row, y) => {
    [...row].forEach((ch, x) => {
      tiles.push(CHAR_TO_TERRAIN[ch] ?? 'plain');
      if (ch === 'P') guardSpawns.push({ x, y });
      if (ch === 'E') hostSpawns.push({ x, y });
    });
  });
  return { tiles, guardSpawns, hostSpawns };
}

export const tileAt = (tiles, x, y) => tiles[y * COLS + x];
export const inBounds = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;
export const manhattan = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
