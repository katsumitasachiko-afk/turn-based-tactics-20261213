// How the Cinder Host thinks. Every reachable tile is weighed: if a
// guard can be struck from there, the strike is scored — kills first,
// then expected damage, then finishing the wounded and picking off
// support classes, minus whatever the counterattack would cost. Tiles
// with no strike are scored on closing distance and good ground, but an
// available attack always outranks merely advancing.

import {
  S, living, reachableTiles, targetsFrom, forecast, resolveAttack,
} from './battle-state.js';
import { TERRAIN, tileAt, manhattan } from './terrain-and-maps.js';

function strikeScore(unit, from, cost, target) {
  const ghost = { ...unit, x: from.x, y: from.y };
  const f = forecast(ghost, target, cost);
  let score = 100 + (f.dmg * f.hit) / 100;      // any attack beats advancing
  if (f.kills) score += 60;                     // secure the kill
  score += (target.maxHp - target.hp) * 0.35;   // focus the wounded
  if (target.cls === 'cleric') score += 14;     // silence the healer
  if (target.cls === 'pyro' || target.cls === 'archer') score += 8;
  score -= (f.counterDmg * f.counterHit) / 120; // price of the reply
  if (f.counterKills) score -= 45;              // not worth dying for
  return score;
}

function advanceScore(from, cost) {
  const guards = living('player');
  if (!guards.length) return -Infinity;
  const nearest = Math.min(...guards.map((g) => manhattan(from, g)));
  const ground = TERRAIN[tileAt(S.tiles, from.x, from.y)];
  let score = -nearest * 3 - cost * 0.1;
  score += ground.cover * 0.06 + ground.def * 0.8;  // prefer cover
  if (ground.burn) score -= 6;                      // not on a vent
  return score;
}

export function planEnemyTurn(unit) {
  const { dist } = reachableTiles(unit);
  let best = null;
  for (const [key, cost] of dist) {
    const [x, y] = key.split(',').map(Number);
    const from = { x, y };
    const { foes } = targetsFrom(unit, from);
    if (foes.length) {
      for (const target of foes) {
        const score = strikeScore(unit, from, cost, target);
        if (!best || score > best.score) best = { score, x, y, cost, target };
      }
    } else {
      const score = advanceScore(from, cost);
      if (!best || score > best.score) best = { score, x, y, cost, target: null };
    }
  }
  return best;
}

// Move along the plan and strike if the plan found a victim. Returns the
// combat events for the renderer/sound layer.
export function executeEnemy(unit) {
  const plan = planEnemyTurn(unit);
  if (!plan) {
    unit.acted = true;
    return [];
  }
  unit.x = plan.x;
  unit.y = plan.y;
  unit.moved = true;
  unit.movedTiles = plan.cost;
  if (plan.target && plan.target.alive) {
    return resolveAttack(unit, plan.target, plan.cost);
  }
  unit.acted = true;
  return [];
}
