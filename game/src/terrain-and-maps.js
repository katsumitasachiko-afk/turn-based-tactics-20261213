// Terrain table and the three campaign maps of the Ninth Bell siege.
// Map legend: . plain  F forest  H hill  W water  # wall  V vent  B bell
//             P player spawn (plain)  E enemy spawn (plain)

export const COLS = 12;
export const ROWS = 9;

export const TERRAIN = {
  plain:  { name: 'Ashen Plain',  move: 1,        cover: 0,  def: 0, glyph: '' },
  forest: { name: 'Cinderwood',   move: 2,        cover: 20, def: 1, glyph: '♣' },
  hill:   { name: 'Bell Hill',    move: 2,        cover: 10, def: 1, glyph: '▲', rangeBonus: 1, accBonus: 10 },
  water:  { name: 'Slag Canal',   move: Infinity, cover: 0,  def: 0, glyph: '≈' },
  wall:   { name: 'Foundry Wall', move: Infinity, cover: 0,  def: 0, glyph: '▦' },
  vent:   { name: 'Ember Vent',   move: 1,        cover: 0,  def: 0, glyph: '✹', burn: 3 },
  bell:   { name: 'Ninth Bell',   move: 1,        cover: 15, def: 2, glyph: '♛', aura: 1 },
};

const LEGEND = { '.': 'plain', F: 'forest', H: 'hill', W: 'water', '#': 'wall', V: 'vent', B: 'bell', P: 'plain', E: 'plain' };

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
      '....F....F..',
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
      '....FBBF....',
      '.P...BB...E.',
      '....FBBF....',
      '.P.F....F.E.',
      '.P...##...E.',
      'HH..F..F..HH',
    ],
    foes: ['brute', 'hexer', 'slinger', 'warlord', 'raider', 'hexer', 'brute', 'slinger'],
  },
];

export function parseMap(map) {
  const tiles = [];
  const playerSpawns = [];
  const enemySpawns = [];
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const ch = map.rows[y][x];
      tiles.push(LEGEND[ch] || 'plain');
      if (ch === 'P') playerSpawns.push({ x, y });
      if (ch === 'E') enemySpawns.push({ x, y });
    }
  }
  return { tiles, playerSpawns, enemySpawns };
}

export const tileAt = (tiles, x, y) => tiles[y * COLS + x];
export const inBounds = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;
export const manhattan = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
