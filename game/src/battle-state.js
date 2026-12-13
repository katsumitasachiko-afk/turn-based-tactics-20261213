// The battle itself: shared state, movement search, combat maths and
// the phase machine. Rendering and input read this state; only the
// functions here (plus enemy-ai) are allowed to change who is alive.

import {
  MAPS, TERRAIN, parseMap, tileAt, inBounds, manhattan,
} from './terrain-and-maps.js';
import { ROSTER, makeUnit, foeName, isSplash } from './unit-classes.js';

export const S = {
  screen: 'title',        // title | battle | roster | victory | defeat
  mapIndex: 0,
  tiles: [],
  units: [],
  turn: 1,
  phase: 'player',        // player | enemy
  cursor: { x: 1, y: 4 },
  selected: null,         // guard currently receiving orders
  reachable: new Map(),   // "x,y" -> movement cost, for the selected guard
  targets: [],            // units the selected guard may strike or mend
  forecast: null,         // combat preview for the hovered target
  log: [],
  banner: '',
  bannerSub: '',
  bannerT: 0,             // banner lifetime, frames
  particles: [],
  floaters: [],           // floating damage/heal numbers
  shake: 0,               // whole-board shake timer
  levels: {},             // guard name -> level, carried between maps
  kills: 0,
  enemyQueue: [],
  aiTimer: 0,
  help: false,
  muted: false,
  shot: null,             // screenshot state number, when ?shot= is used
  seed: 20261213,
};

// Deterministic LCG so a battle replays the same way every load.
export function rng() {
  S.seed = (S.seed * 1103515245 + 12345) % 2147483648;
  return S.seed / 2147483648;
}

export const unitAt = (x, y) => S.units.find((u) => u.alive && u.x === x && u.y === y);
export const living = (side) => S.units.filter((u) => u.alive && u.side === side);
export const terrainOf = (unit) => TERRAIN[tileAt(S.tiles, unit.x, unit.y)];

export function logLine(text) {
  S.log.push(text);
  while (S.log.length > 6) S.log.shift();
}

export function showBanner(text, sub = '') {
  S.banner = text;
  S.bannerSub = sub;
  S.bannerT = 110;
}

// Deal a fresh battlefield: guards at their carried-over levels on the P
// tiles, host units one level stronger per map on the E tiles.
export function startMap(index) {
  const map = MAPS[index];
  const { tiles, guardSpawns, hostSpawns } = parseMap(map);
  S.mapIndex = index;
  S.tiles = tiles;
  S.turn = 1;
  S.phase = 'player';
  S.selected = null;
  S.forecast = null;
  S.targets = [];
  S.reachable = new Map();
  S.enemyQueue = [];
  S.log = [`${map.name} — ${map.objective}.`];

  S.units = ROSTER.map((entry, i) => {
    const spawn = guardSpawns[i % guardSpawns.length];
    return makeUnit(entry.cls, entry.name, 'player', spawn.x, spawn.y,
      S.levels[entry.name] || 1);
  });
  map.foes.forEach((cls, i) => {
    const spawn = hostSpawns[i % hostSpawns.length];
    S.units.push(makeUnit(cls, foeName(i + index * 3), 'enemy',
      spawn.x, spawn.y, 1 + index));
  });

  S.cursor = { ...guardSpawns[0] };
  S.screen = 'battle';
  showBanner('PLAYER PHASE', `Turn 1 · ${map.objective}`);
}

// Dijkstra over terrain costs. Allies may be passed through but not
// stopped on; enemies block the path entirely. Returns the cost map and
// the predecessor map (kept for path inspection/debugging).
export function reachableTiles(unit) {
  const key = (x, y) => `${x},${y}`;
  const dist = new Map([[key(unit.x, unit.y), 0]]);
  const prev = new Map();
  const frontier = [{ x: unit.x, y: unit.y, d: 0 }];

  while (frontier.length) {
    frontier.sort((a, b) => a.d - b.d);
    const cur = frontier.shift();
    if (cur.d > dist.get(key(cur.x, cur.y))) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      if (!inBounds(nx, ny)) continue;
      const step = TERRAIN[tileAt(S.tiles, nx, ny)].cost;
      if (!Number.isFinite(step)) continue;
      const occupant = unitAt(nx, ny);
      if (occupant && occupant.side !== unit.side) continue;
      const nd = cur.d + step;
      if (nd > unit.move) continue;
      if (nd < (dist.get(key(nx, ny)) ?? Infinity)) {
        dist.set(key(nx, ny), nd);
        prev.set(key(nx, ny), key(cur.x, cur.y));
        frontier.push({ x: nx, y: ny, d: nd });
      }
    }
  }

  // Nobody may end a move sharing a tile.
  for (const k of [...dist.keys()]) {
    const [x, y] = k.split(',').map(Number);
    const occupant = unitAt(x, y);
    if (occupant && occupant !== unit) dist.delete(k);
  }
  return { dist, prev };
}

// Weapon reach from a tile: hills stretch ranged weapons by one.
export function attackRange(unit, from = unit) {
  const [lo, hi] = unit.range;
  const bonus = hi > 1 ? (TERRAIN[tileAt(S.tiles, from.x, from.y)].reachBonus || 0) : 0;
  return [lo, hi + bonus];
}

// Who could this unit hit (or, for the cleric, mend) standing at `from`?
export function targetsFrom(unit, from = unit) {
  const [lo, hi] = attackRange(unit, from);
  const foes = living(unit.side === 'player' ? 'enemy' : 'player')
    .filter((t) => {
      const d = manhattan(from, t);
      return d >= lo && d <= hi;
    });
  const allies = unit.cls === 'cleric'
    ? living('player').filter((t) =>
        t !== unit && t.hp < t.maxHp && manhattan(from, t) <= 2)
    : [];
  return { foes, allies };
}

// A knight standing beside a guard ally blunts incoming damage by 3.
function guardWallBonus(defender) {
  if (defender.side !== 'player') return 0;
  const sheltered = living('player').some((u) =>
    u.cls === 'knight' && u !== defender && manhattan(u, defender) === 1);
  return sheltered ? 3 : 0;
}

const clampHit = (v) => Math.max(30, Math.min(100, v));

// The numbers the forecast card shows, and the same numbers combat rolls
// against — preview and resolution can never disagree.
export function forecast(attacker, defender, movedTiles = 0) {
  const aGround = terrainOf(attacker);
  const dGround = terrainOf(defender);

  let dmg = Math.max(1,
    attacker.atk - defender.def - dGround.def - guardWallBonus(defender));
  if (attacker.cls === 'lancer' && movedTiles >= 3) dmg += 4; // charge

  let hit = attacker.hit - dGround.cover + (aGround.aimBonus || 0);
  const dreaded = attacker.side === 'player' && living('enemy')
    .some((u) => u.cls === 'warlord' && manhattan(u, attacker) === 1);
  if (dreaded) hit -= 10;
  hit = clampHit(hit);

  const [lo, hi] = attackRange(defender);
  const gap = manhattan(attacker, defender);
  const canCounter = defender.cls !== 'cleric' && gap >= lo && gap <= hi;
  const counterDmg = canCounter
    ? Math.max(1, Math.floor((defender.atk - attacker.def - aGround.def) * 0.7))
    : 0;
  const counterHit = canCounter ? clampHit(defender.hit - aGround.cover) : 0;

  return {
    dmg,
    hit,
    crit: attacker.crit,
    splash: isSplash(attacker.cls),
    kills: dmg >= defender.hp,
    counterDmg,
    counterHit,
    counterKills: counterDmg >= attacker.hp,
  };
}

// Apply damage, record an animation event, settle deaths and the kill count.
export function hurt(unit, dmg, events, crit = false) {
  unit.hp -= dmg;
  unit.flash = 14;
  unit.shake = crit ? 10 : 6;
  events.push({ type: 'hit', unit, dmg, crit, text: crit ? `${dmg}!` : `${dmg}` });
  if (unit.hp <= 0 && unit.alive) {
    unit.hp = 0;
    unit.alive = false;
    events.push({ type: 'death', unit, text: 'FALLEN' });
    logLine(`${unit.name} has fallen.`);
    if (unit.side === 'enemy') S.kills++;
  }
}

// One swing: hit roll, crit roll, splash onto the target's neighbours.
function swing(attacker, defender, movedTiles, events) {
  const f = forecast(attacker, defender, movedTiles);
  if (rng() * 100 > f.hit) {
    events.push({ type: 'miss', unit: defender, text: 'MISS' });
    logLine(`${attacker.name} swings at ${defender.name} — missed!`);
    return f;
  }
  const crit = rng() * 100 < f.crit;
  const dmg = crit ? Math.floor(f.dmg * 1.6) : f.dmg;
  hurt(defender, dmg, events, crit);
  logLine(`${attacker.name} hits ${defender.name} for ${dmg}${crit ? ' — CRITICAL!' : ''}.`);
  if (f.splash) {
    for (const bystander of living(defender.side)) {
      if (bystander !== defender && manhattan(bystander, defender) === 1) {
        hurt(bystander, Math.max(1, Math.floor(dmg / 2)), events);
        logLine(`Splash burns ${bystander.name}.`);
      }
    }
  }
  return f;
}

// A full action: the swing, then the defender's counter if it still can.
export function resolveAttack(attacker, defender, movedTiles = 0) {
  const events = [];
  const f = swing(attacker, defender, movedTiles, events);
  if (defender.alive && attacker.alive && f.counterDmg > 0
      && rng() * 100 <= f.counterHit) {
    hurt(attacker, f.counterDmg, events);
    logLine(`${defender.name} counters for ${f.counterDmg}.`);
  }
  attacker.acted = true;
  return events;
}

export function resolveHeal(cleric, ally) {
  const amount = Math.min(12, ally.maxHp - ally.hp);
  ally.hp += amount;
  ally.flash = 14;
  cleric.acted = true;
  logLine(`${cleric.name} mends ${ally.name} for ${amount}.`);
  return [{ type: 'heal', unit: ally, dmg: amount, text: `+${amount}` }];
}

// Win/lose judgement. Clearing a map levels every surviving guard and
// moves to the roster screen (or victory after the bell map). Seizing
// the bell only counts when `seizeCheck` is set — at the start of a
// player phase — so the guard must hold the bell through a whole host
// phase instead of winning with a first-turn lancer dash.
export function checkEnd(seizeCheck = false) {
  const map = MAPS[S.mapIndex];
  if (living('player').length === 0) {
    S.screen = 'defeat';
    return true;
  }
  const seized = seizeCheck && map.kind === 'seize' && living('player')
    .some((u) => tileAt(S.tiles, u.x, u.y) === 'bell');
  if (living('enemy').length === 0 || seized) {
    for (const u of living('player')) {
      S.levels[u.name] = (S.levels[u.name] || 1) + 1;
    }
    S.screen = S.mapIndex >= MAPS.length - 1 ? 'victory' : 'roster';
    return true;
  }
  if (map.turnLimit && S.turn > map.turnLimit) {
    S.screen = 'defeat';
    return true;
  }
  return false;
}

// Hand the turn over: refresh the incoming side, scorch anyone standing
// on an ember vent, announce the phase.
export function startPhase(side) {
  S.phase = side;
  for (const u of living(side)) {
    u.acted = false;
    u.moved = false;
    u.movedTiles = 0;
    const ground = terrainOf(u);
    if (ground.burn) {
      hurt(u, ground.burn, []);
      S.floaters.push({ x: u.x, y: u.y, text: `-${ground.burn} vent`, color: '#ff9a3c', t: 60 });
      logLine(`${u.name} is scorched by an ember vent.`);
    }
  }
  if (side === 'player') {
    S.turn++;
    const map = MAPS[S.mapIndex];
    showBanner('PLAYER PHASE',
      `Turn ${S.turn}${map.turnLimit ? ` of ${map.turnLimit}` : ''} · ${map.objective}`);
    checkEnd(true);
  } else {
    showBanner('CINDER HOST', 'The ash-masked move…');
    S.enemyQueue = living('enemy');
    S.aiTimer = 45;
  }
}
