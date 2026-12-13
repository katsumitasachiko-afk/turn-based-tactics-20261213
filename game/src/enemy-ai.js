// Cinder Host decision-making: score every move+attack, take the best.

import { living, reachableTiles, targetsFrom, forecast, resolveAttack } from './battle-state.js';
import { manhattan } from './terrain-and-maps.js';

export function planEnemyTurn(unit) {
  const { dist } = reachableTiles(unit);
  let best = null;
  for (const key of dist.keys()) {
    const [x, y] = key.split(',').map(Number);
    const from = { x, y };
    const { foes } = targetsFrom(unit, from);
    for (const target of foes) {
      const ghost = { ...unit, x, y };
      const f = forecast(ghost, target, dist.get(key));
      let score = (f.dmg * f.hit) / 100;
      if (f.kills) score += 40;
      if (target.cls === 'cleric') score += 8;
      if (target.cls === 'pyro' || target.cls === 'archer') score += 5;
      score -= (f.counterDmg * f.counterHit) / 160;
      if (f.counterKills) score -= 25;
      score += (target.maxHp - target.hp) * 0.15; // focus the wounded
      if (!best || score > best.score) best = { score, x, y, target };
    }
    // No attack from here: value closing distance and good ground.
    const nearest = Math.min(...living('player').map(p => manhattan(from, p)));
    const advance = -nearest * 1.2 - dist.get(key) * 0.05;
    if (!best || advance > best.score) best = { score: advance, x, y, target: null };
  }
  return best;
}

export function executeEnemy(unit) {
  const plan = planEnemyTurn(unit);
  if (!plan) { unit.acted = true; return []; }
  const movedTiles = Math.abs(plan.x - unit.x) + Math.abs(plan.y - unit.y);
  unit.x = plan.x; unit.y = plan.y; unit.moved = true;
  if (plan.target && plan.target.alive) {
    return resolveAttack(unit, plan.target, movedTiles);
  }
  unit.acted = true;
  return [];
}
