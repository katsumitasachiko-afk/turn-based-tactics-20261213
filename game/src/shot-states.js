// Deterministic battle states for the four hand-in screenshots.
// Reached with ?shot=1..4; each is a real simulation state, never composited.

import { S, startMap, living, reachableTiles, targetsFrom, forecast, logLine } from './battle-state.js';

function place(name, x, y, hp) {
  const u = S.units.find(v => v.name === name);
  if (u) { u.x = x; u.y = y; u.px = x; u.py = y; if (hp) u.hp = hp; }
  return u;
}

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

export function applyShot(n) {
  S.shot = n;
  if (n === 1) {
    // Cover: map 2 mid-battle, knight selected, ranges + forecast open.
    startMap(1); S.turn = 4;
    place('Bram', 5, 5); place('Sella', 4, 6); place('Ivo', 3, 3);
    place('Maren', 4, 2); place('Tomas', 2, 5, 15); place('Petra', 5, 7);
    const foes = living('enemy');
    const spots = [[6, 5], [7, 3], [8, 5], [7, 6], [9, 4], [8, 2], [9, 7], [10, 5]];
    foes.forEach((f, i) => { f.x = spots[i][0]; f.y = spots[i][1]; f.px = f.x; f.py = f.y; });
    foes[0].hp = 14; foes[3].hp = 22;
    logLine('Maren splashes the hexer — splash burns the raider.');
    logLine('Bram holds the foundry door. The Host closes in.');
    selectWithForecast(S.units.find(u => u.name === 'Bram'), foes[0]);
  } else if (n === 2) {
    // Fireball moment: pyromancer selected over the vent field.
    startMap(1); S.turn = 3;
    place('Maren', 5, 3); place('Bram', 5, 5); place('Sella', 6, 6);
    place('Ivo', 3, 4); place('Tomas', 3, 6); place('Petra', 4, 7);
    const foes = living('enemy');
    const spots = [[7, 3], [8, 4], [8, 3], [9, 5], [8, 6], [10, 3], [9, 7], [10, 6]];
    foes.forEach((f, i) => { f.x = spots[i][0]; f.y = spots[i][1]; f.px = f.x; f.py = f.y; });
    foes[1].hp = 9;
    S.floaters.push({ x: 7, y: 3, text: '13!', color: '#ffd970', t: 58 });
    logLine('Maren hurls a fireball into the vent field!');
    selectWithForecast(S.units.find(u => u.name === 'Maren'), foes[0]);
  } else if (n === 3) {
    // The bell objective under siege, enemy phase banner.
    startMap(2); S.turn = 7; S.phase = 'enemy';
    place('Bram', 5, 4); place('Petra', 6, 4); place('Sella', 4, 5);
    place('Ivo', 3, 3); place('Maren', 4, 2); place('Tomas', 3, 6, 13);
    const foes = living('enemy');
    const spots = [[7, 4], [8, 3], [8, 5], [9, 4], [7, 6], [8, 2], [9, 6], [10, 4]];
    foes.forEach((f, i) => { f.x = spots[i][0]; f.y = spots[i][1]; f.px = f.x; f.py = f.y; });
    logLine('Bram and Petra hold the Ninth Bell itself.');
    logLine('The Warlord orders the final push.');
    S.cursor = { x: 5, y: 4 };
    S.banner = 'CINDER HOST'; S.bannerSub = 'Turn 7 of 12 · Seize the Ninth Bell';
    S.bannerT = 100;
  } else if (n === 4) {
    // Campaign roster between maps, survivors levelled.
    startMap(1);
    S.levels = { Bram: 2, Sella: 2, Ivo: 2, Maren: 2, Tomas: 2, Petra: 2 };
    for (const u of living('player')) { u.level = 2; u.hp = Math.min(u.maxHp, u.hp + 4); }
    S.kills = 6;
    S.screen = 'roster';
    S.bannerT = 0;
  }
}
