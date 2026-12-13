// Battle state, movement search, and combat mathematics.

import { COLS, ROWS, MAPS, TERRAIN, parseMap, tileAt, inBounds, manhattan } from './terrain-and-maps.js';
import { ROSTER, makeUnit, foeName, isSplash } from './unit-classes.js';

export const S = {
  screen: 'title', // title | battle | roster | victory | defeat
  mapIndex: 0, tiles: [], units: [], turn: 1, phase: 'player',
  cursor: { x: 1, y: 4 }, selected: null, reachable: new Map(),
  targets: [], forecast: null, log: [], banner: '', bannerT: 0,
  particles: [], floaters: [], shake: 0, levels: {}, kills: 0,
  enemyQueue: [], aiTimer: 0, pendingMove: null, help: false,
  muted: false, seed: 20261213, shot: null, message: '',
};

export function rng() {
  S.seed = (S.seed * 1103515245 + 12345) % 2147483648;
  return S.seed / 2147483648;
}

export const unitAt = (x, y) => S.units.find(u => u.alive && u.x === x && u.y === y);
export const living = (side) => S.units.filter(u => u.alive && u.side === side);
export const terrainOf = (u) => TERRAIN[tileAt(S.tiles, u.x, u.y)];

export function startMap(index) {
  const map = MAPS[index];
  const { tiles, playerSpawns, enemySpawns } = parseMap(map);
  S.mapIndex = index; S.tiles = tiles; S.turn = 1; S.phase = 'player';
  S.selected = null; S.forecast = null; S.targets = []; S.reachable.clear();
  S.log = [`${map.name} — ${map.objective}.`];
  S.units = [];
  ROSTER.forEach((r, i) => {
    const s = playerSpawns[i % playerSpawns.length];
    S.units.push(makeUnit(r.cls, r.name, 'player', s.x, s.y, S.levels[r.name] || 1));
  });
  map.foes.forEach((cls, i) => {
    const s = enemySpawns[i % enemySpawns.length];
    const u = makeUnit(cls, foeName(i + index * 3), 'enemy', s.x, s.y, 1 + index);
    S.units.push(u);
  });
  S.cursor = { ...playerSpawns[0] };
  S.screen = 'battle';
  showBanner('PLAYER PHASE', `Turn 1 · ${map.objective}`);
}

export function showBanner(text, sub = '') {
  S.banner = text; S.bannerSub = sub; S.bannerT = 110;
}

export function logLine(text) {
  S.log.push(text);
  if (S.log.length > 6) S.log.shift();
}

// Dijkstra over terrain costs; allies pass through, enemies block.
export function reachableTiles(unit) {
  const dist = new Map([[`${unit.x},${unit.y}`, 0]]);
  const prev = new Map();
  const queue = [{ x: unit.x, y: unit.y, d: 0 }];
  while (queue.length) {
    queue.sort((a, b) => a.d - b.d);
    const cur = queue.shift();
    if (cur.d > dist.get(`${cur.x},${cur.y}`)) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (!inBounds(nx, ny)) continue;
      const cost = TERRAIN[tileAt(S.tiles, nx, ny)].move;
      if (!isFinite(cost)) continue;
      const occ = unitAt(nx, ny);
      if (occ && occ.side !== unit.side) continue;
      const nd = cur.d + cost;
      if (nd > unit.move) continue;
      const key = `${nx},${ny}`;
      if (nd < (dist.get(key) ?? Infinity)) {
        dist.set(key, nd);
        prev.set(key, `${cur.x},${cur.y}`);
        queue.push({ x: nx, y: ny, d: nd });
      }
    }
  }
  for (const key of [...dist.keys()]) {
    const [x, y] = key.split(',').map(Number);
    const occ = unitAt(x, y);
    if (occ && occ !== unit) dist.delete(key);
  }
  return { dist, prev };
}

export function attackRange(unit, from = unit) {
  const [lo, hi] = unit.range;
  const bonus = TERRAIN[tileAt(S.tiles, from.x, from.y)].rangeBonus || 0;
  return [lo, hi + (hi > 1 ? bonus : 0)];
}

export function targetsFrom(unit, from = unit) {
  const [lo, hi] = attackRange(unit, from);
  const foes = living(unit.side === 'player' ? 'enemy' : 'player')
    .filter(t => { const d = manhattan(from, t); return d >= lo && d <= hi; });
  if (unit.cls === 'cleric') {
    const allies = living('player').filter(t => t !== unit && t.hp < t.maxHp && manhattan(from, t) <= 2);
    return { foes, allies };
  }
  return { foes, allies: [] };
}

function guardReduction(defender) {
  if (defender.side !== 'player') return 0;
  const guarded = living('player').some(u => u.cls === 'knight' && u !== defender && manhattan(u, defender) === 1);
  return guarded ? 3 : 0;
}

export function forecast(attacker, defender, movedTiles = 0) {
  const aTerr = terrainOf(attacker), dTerr = terrainOf(defender);
  let dmg = Math.max(1, attacker.atk - defender.def - dTerr.def - guardReduction(defender));
  if (attacker.cls === 'lancer' && movedTiles >= 3) dmg += 4;
  let hit = attacker.hit - dTerr.cover + (aTerr.accBonus || 0);
  if (living('enemy').some(u => u.cls === 'warlord' && manhattan(u, attacker) === 1) && attacker.side === 'player') hit -= 10;
  hit = Math.max(30, Math.min(100, hit));
  const [lo, hi] = attackRange(defender);
  const d = manhattan(attacker, defender);
  const canCounter = d >= lo && d <= hi && defender.cls !== 'cleric';
  const counterDmg = canCounter
    ? Math.max(1, Math.floor((defender.atk - attacker.def - aTerr.def) * 0.7)) : 0;
  const counterHit = canCounter ? Math.max(30, Math.min(100, defender.hit - aTerr.cover)) : 0;
  return {
    dmg, hit, crit: attacker.crit, splash: isSplash(attacker.cls),
    kills: dmg >= defender.hp, counterDmg, counterHit,
    counterKills: counterDmg >= attacker.hp,
  };
}

function strike(attacker, defender, movedTiles, events) {
  const f = forecast(attacker, defender, movedTiles);
  const roll = rng() * 100;
  if (roll > f.hit) {
    events.push({ type: 'miss', unit: defender, text: 'MISS' });
    logLine(`${attacker.name} swings at ${defender.name} — missed!`);
    return f;
  }
  const crit = rng() * 100 < f.crit;
  const dmg = crit ? Math.floor(f.dmg * 1.6) : f.dmg;
  hurt(defender, dmg, events, crit);
  logLine(`${attacker.name} hits ${defender.name} for ${dmg}${crit ? ' — CRITICAL!' : ''}.`);
  if (f.splash) {
    for (const u of living(defender.side)) {
      if (u !== defender && manhattan(u, defender) === 1) {
        hurt(u, Math.max(1, Math.floor(dmg / 2)), events, false);
        logLine(`Splash burns ${u.name}.`);
      }
    }
  }
  return f;
}

export function hurt(unit, dmg, events, crit = false) {
  unit.hp -= dmg; unit.flash = 14; unit.shake = crit ? 10 : 6;
  events.push({ type: 'hit', unit, dmg, crit, text: crit ? `${dmg}!` : `${dmg}` });
  if (unit.hp <= 0 && unit.alive) {
    unit.hp = 0; unit.alive = false;
    events.push({ type: 'death', unit, text: 'FALLEN' });
    logLine(`${unit.name} has fallen.`);
    if (unit.side === 'enemy') S.kills++;
  }
}

// Resolve one full action; returns animation events for the renderer.
export function resolveAttack(attacker, defender, movedTiles = 0) {
  const events = [];
  const f = strike(attacker, defender, movedTiles, events);
  if (defender.alive && attacker.alive && f.counterDmg > 0 && rng() * 100 <= f.counterHit) {
    hurt(attacker, f.counterDmg, events, false);
    logLine(`${defender.name} counters for ${f.counterDmg}.`);
  }
  attacker.acted = true;
  return events;
}

export function resolveHeal(cleric, ally) {
  const amount = Math.min(12, ally.maxHp - ally.hp);
  ally.hp += amount; ally.flash = 14;
  cleric.acted = true;
  logLine(`${cleric.name} mends ${ally.name} for ${amount}.`);
  return [{ type: 'heal', unit: ally, dmg: amount, text: `+${amount}` }];
}

export function checkEnd() {
  const map = MAPS[S.mapIndex];
  const foesLeft = living('enemy').length;
  const heroesLeft = living('player').length;
  const seized = map.kind === 'seize' &&
    living('player').some(u => tileAt(S.tiles, u.x, u.y) === 'bell');
  if (heroesLeft === 0) { S.screen = 'defeat'; return true; }
  if (foesLeft === 0 || seized) {
    for (const u of living('player')) S.levels[u.name] = (S.levels[u.name] || 1) + 1;
    S.screen = S.mapIndex >= MAPS.length - 1 ? 'victory' : 'roster';
    return true;
  }
  if (map.turnLimit && S.turn > map.turnLimit) { S.screen = 'defeat'; return true; }
  return false;
}

export function startPhase(side) {
  S.phase = side;
  for (const u of living(side)) {
    u.acted = false; u.moved = false;
    const t = terrainOf(u);
    if (t.burn) {
      const events = [];
      hurt(u, t.burn, events, false);
      S.floaters.push({ x: u.x, y: u.y, text: `-${t.burn} vent`, color: '#ff9a3c', t: 60 });
      logLine(`${u.name} is scorched by an ember vent.`);
    }
  }
  if (side === 'player') {
    S.turn++;
    const map = MAPS[S.mapIndex];
    showBanner('PLAYER PHASE', `Turn ${S.turn}${map.turnLimit ? ` of ${map.turnLimit}` : ''} · ${map.objective}`);
    if (checkEnd()) return;
  } else {
    showBanner('CINDER HOST', 'The ash-masked move…');
    S.enemyQueue = living('enemy');
    S.aiTimer = 45;
  }
}
