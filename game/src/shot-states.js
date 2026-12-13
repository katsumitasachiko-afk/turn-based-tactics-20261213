// The four hand-in screenshots as honest, reproducible battle states.
// ?shot=1..4 deals a real map, walks units to mid-battle positions and
// opens the same selection/forecast the player would see — nothing is
// composited, and main.js freezes the AI while a shot state is up.

import {
  S, startMap, living, reachableTiles, targetsFrom, forecast, logLine,
} from './battle-state.js';

function place(name, x, y, hp) {
  const unit = S.units.find((u) => u.name === name);
  if (!unit) return null;
  unit.x = x;
  unit.y = y;
  unit.px = x;
  unit.py = y;
  if (hp !== undefined) unit.hp = hp;
  return unit;
}

function placeHost(spots) {
  const foes = living('enemy');
  foes.forEach((foe, i) => {
    const [x, y] = spots[i % spots.length];
    foe.x = x;
    foe.y = y;
    foe.px = x;
    foe.py = y;
  });
  return foes;
}

// Select a guard exactly as a click would, forecast open on `foe`.
function selectWithForecast(unit, foe) {
  S.selected = unit;
  S.reachable = reachableTiles(unit).dist;
  const { foes, allies } = targetsFrom(unit);
  S.targets = [...foes, ...allies];
  if (foe) {
    S.cursor = { x: foe.x, y: foe.y };
    S.forecast = { ...forecast(unit, foe, 0), defender: foe };
  }
  S.bannerT = 0;
}

const byName = (name) => S.units.find((u) => u.name === name);

export function applyShot(n) {
  S.shot = n;

  if (n === 1) {
    // Cover frame: foundry yard, turn 4, Bram selected with blue
    // movement tiles, a red-ringed raider and the forecast open.
    startMap(1);
    S.turn = 4;
    place('Bram', 5, 5);
    place('Sella', 4, 6);
    place('Ivo', 3, 3);
    place('Maren', 4, 2);
    place('Tomas', 2, 5, 15);
    place('Petra', 5, 7);
    const foes = placeHost([[6, 5], [7, 3], [8, 5], [7, 6], [9, 4], [8, 2], [9, 7], [10, 5]]);
    foes[0].hp = 14;
    foes[3].hp = 22;
    logLine('Maren splashes the hexer — splash burns the raider.');
    logLine('Bram holds the foundry door. The Host closes in.');
    selectWithForecast(byName('Bram'), foes[0]);
  } else if (n === 2) {
    // Maren's fireball over the vent field, splash forecast showing.
    startMap(1);
    S.turn = 3;
    place('Maren', 5, 3);
    place('Bram', 5, 5);
    place('Sella', 6, 6);
    place('Ivo', 3, 4);
    place('Tomas', 3, 6);
    place('Petra', 4, 7);
    const foes = placeHost([[7, 3], [8, 4], [8, 3], [9, 5], [8, 6], [10, 3], [9, 7], [10, 6]]);
    foes[1].hp = 9;
    S.floaters.push({ x: 7, y: 3, text: '13!', color: '#ffd970', t: 58 });
    logLine('Maren hurls a fireball into the vent field!');
    selectWithForecast(byName('Maren'), foes[0]);
  } else if (n === 3) {
    // The bell itself under siege: knights standing on it, enemy-phase
    // banner up, seven turns gone of the twelve allowed.
    startMap(2);
    S.turn = 7;
    S.phase = 'enemy';
    place('Bram', 5, 4);
    place('Petra', 6, 4);
    place('Sella', 4, 5);
    place('Ivo', 3, 3);
    place('Maren', 4, 2);
    place('Tomas', 3, 6, 13);
    placeHost([[7, 4], [8, 3], [8, 5], [9, 4], [7, 6], [8, 2], [9, 6], [10, 4]]);
    logLine('Bram and Petra hold the Ninth Bell itself.');
    logLine('The Warlord orders the final push.');
    S.cursor = { x: 5, y: 4 };
    S.banner = 'CINDER HOST';
    S.bannerSub = 'Turn 7 of 12 · Seize the Ninth Bell';
    S.bannerT = 100;
  } else if (n === 4) {
    // Between maps: the roster, levelled up and marching on.
    startMap(1);
    S.levels = { Bram: 2, Sella: 2, Ivo: 2, Maren: 2, Tomas: 2, Petra: 2 };
    for (const u of living('player')) {
      u.level = 2;
      u.hp = Math.min(u.maxHp, u.hp + 4);
    }
    S.kills = 6;
    S.screen = 'roster';
    S.bannerT = 0;
  }
}
