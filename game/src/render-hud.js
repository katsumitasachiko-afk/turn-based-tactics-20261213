// Everything around the board: the top turn strip, the right-hand
// panel (unit card, combat forecast, terrain, battle log), the phase
// banner, and the full-screen overlays — title, roster, victory,
// defeat and the help card.

import { MAPS, TERRAIN, tileAt } from './terrain-and-maps.js';
import { S, living, unitAt, terrainOf } from './battle-state.js';
import { CLASSES } from './unit-classes.js';

const PANEL_X = 884;
const PANEL_W = 376;
const SERIF = 'Georgia, serif';

function card(ctx, x, y, w, h, title) {
  ctx.fillStyle = 'rgba(34,26,19,.94)';
  ctx.strokeStyle = '#8a6a3b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
  if (title) {
    ctx.fillStyle = '#e8c96a';
    ctx.font = `bold 15px ${SERIF}`;
    ctx.textAlign = 'left';
    ctx.fillText(title, x + 14, y + 24);
  }
}

// Word-wrap `text` inside maxW; returns the y just below the last line.
function wrapText(ctx, text, x, y, maxW, lineH) {
  let line = '';
  let yy = y;
  for (const word of text.split(' ')) {
    if (line && ctx.measureText(`${line}${word}`).width > maxW) {
      ctx.fillText(line.trimEnd(), x, yy);
      yy += lineH;
      line = '';
    }
    line += `${word} `;
  }
  if (line.trim()) {
    ctx.fillText(line.trimEnd(), x, yy);
    yy += lineH;
  }
  return yy;
}

export function drawTopStrip(ctx) {
  const map = MAPS[S.mapIndex];
  ctx.fillStyle = 'rgba(24,18,13,.96)';
  ctx.fillRect(0, 0, 1280, 56);
  ctx.strokeStyle = '#8a6a3b';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, 56);
  ctx.lineTo(1280, 56);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#e8c96a';
  ctx.font = `bold 21px ${SERIF}`;
  ctx.fillText('EMBERFALL TACTICS', 20, 36);

  ctx.fillStyle = '#e8dcc4';
  ctx.font = `16px ${SERIF}`;
  const limit = map.turnLimit ? `/${map.turnLimit}` : '';
  const phase = S.phase === 'player' ? 'PLAYER PHASE' : 'CINDER HOST';
  ctx.fillText(`${map.name} · Turn ${S.turn}${limit} · ${phase}`, 300, 36);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#ff7a50';
  ctx.fillText(`Host ${living('enemy').length}`, 1260, 36);
  ctx.fillStyle = '#5ee08a';
  ctx.fillText(`Guard ${living('player').length}`, 1175, 36);
  ctx.textAlign = 'left';
}

function unitCard(ctx, unit, y, heading) {
  const cls = CLASSES[unit.cls];
  card(ctx, PANEL_X, y, PANEL_W, 158, heading);

  ctx.fillStyle = unit.side === 'player' ? '#7fd8cf' : '#ff9a7a';
  ctx.font = `bold 24px ${SERIF}`;
  ctx.fillText(`${cls.glyph} ${unit.name}`, PANEL_X + 14, y + 56);

  ctx.fillStyle = '#e8dcc4';
  ctx.font = `16px ${SERIF}`;
  ctx.fillText(`${cls.name} · Lv ${unit.level} · HP ${unit.hp}/${unit.maxHp}`,
    PANEL_X + 14, y + 80);

  ctx.font = `15px ${SERIF}`;
  ctx.fillText(
    `ATK ${unit.atk} · DEF ${unit.def} · MOVE ${unit.move} · ` +
    `RNG ${unit.range[0]}–${unit.range[1]} · HIT ${unit.hit} · CRIT ${unit.crit}`,
    PANEL_X + 14, y + 104);

  const ground = terrainOf(unit);
  const coverNote = ground.cover ? ` (+${ground.cover} cover)` : '';
  ctx.fillStyle = '#ffc94d';
  ctx.font = `italic 15px ${SERIF}`;
  wrapText(ctx,
    `${cls.ability}: ${cls.abilityText} · On ${ground.label}${coverNote}`,
    PANEL_X + 14, y + 126, PANEL_W - 28, 18);
  return y + 170;
}

function forecastCard(ctx, y) {
  const f = S.forecast;
  const attacker = S.selected;
  const defender = f.defender;
  card(ctx, PANEL_X, y, PANEL_W, 132, 'COMBAT FORECAST');

  ctx.font = `bold 19px ${SERIF}`;
  ctx.fillStyle = '#7fd8cf';
  ctx.fillText(`${attacker.name} → ${defender.name}`, PANEL_X + 14, y + 54);

  ctx.font = `17px ${SERIF}`;
  ctx.fillStyle = '#e8dcc4';
  ctx.fillText(
    `Damage ${f.dmg}${f.splash ? ' + splash' : ''} · Hit ${f.hit}% · ` +
    `Crit ${f.crit}%${f.kills ? ' · LETHAL' : ''}`,
    PANEL_X + 14, y + 82);

  ctx.fillStyle = f.counterDmg ? '#ff9a7a' : '#9a8a70';
  ctx.fillText(f.counterDmg
    ? `Counter ${f.counterDmg} dmg · ${f.counterHit}%${f.counterKills ? ' · YOU FALL' : ''}`
    : 'No counterattack',
  PANEL_X + 14, y + 108);
  return y + 144;
}

function terrainCard(ctx, y) {
  const ground = TERRAIN[tileAt(S.tiles, S.cursor.x, S.cursor.y)];
  card(ctx, PANEL_X, y, PANEL_W, 74, 'TERRAIN');
  const facts = [`move ${Number.isFinite(ground.cost) ? ground.cost : 'blocked'}`];
  if (ground.cover) facts.push(`+${ground.cover} cover`);
  if (ground.def) facts.push(`+${ground.def} def`);
  if (ground.burn) facts.push(`burns ${ground.burn}/turn`);
  if (ground.reachBonus) facts.push('+1 range, +10 hit');
  ctx.fillStyle = '#e8dcc4';
  ctx.font = `16px ${SERIF}`;
  ctx.fillText(`${ground.glyph} ${ground.label} — ${facts.join(' · ')}`,
    PANEL_X + 14, y + 52);
  return y + 86;
}

export function drawPanel(ctx) {
  let y = 64;
  const focus = S.selected || unitAt(S.cursor.x, S.cursor.y);
  if (focus) {
    y = unitCard(ctx, focus, y,
      S.selected ? 'SELECTED — blue tiles move, red rings attack' : 'UNIT');
  } else {
    card(ctx, PANEL_X, y, PANEL_W, 96, 'ORDERS');
    ctx.fillStyle = '#e8dcc4';
    ctx.font = `16px ${SERIF}`;
    wrapText(ctx,
      'Select a teal guard. Blue tiles are movement; red-ringed foes ' +
      'can be attacked. E ends the turn.',
      PANEL_X + 14, y + 52, PANEL_W - 28, 21);
    y += 108;
  }

  if (S.forecast && S.selected) y = forecastCard(ctx, y);
  y = terrainCard(ctx, y);

  card(ctx, PANEL_X, y, PANEL_W, 720 - y - 14, 'BATTLE LOG');
  ctx.font = `15px ${SERIF}`;
  ctx.fillStyle = '#d8c9a8';
  let ly = y + 50;
  for (const line of S.log) {
    ly = wrapText(ctx, line, PANEL_X + 14, ly, PANEL_W - 28, 20) + 2;
  }
}

// The phase announcement sweeping across the board.
export function drawBanner(ctx) {
  if (S.bannerT <= 0) return;
  S.bannerT--;
  const fadeIn = (130 - S.bannerT) / 18 + 0.2;
  const alpha = Math.max(0, Math.min(1, S.bannerT / 30, fadeIn));
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = 'rgba(16,12,9,.82)';
  ctx.fillRect(0, 300, 884, 104);
  ctx.strokeStyle = '#e8c96a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 300); ctx.lineTo(884, 300);
  ctx.moveTo(0, 404); ctx.lineTo(884, 404);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = S.banner.includes('CINDER') ? '#ff7a50' : '#7fd8cf';
  ctx.font = `bold 52px ${SERIF}`;
  ctx.fillText(S.banner, 442, 356);
  ctx.fillStyle = '#e8dcc4';
  ctx.font = `19px ${SERIF}`;
  ctx.fillText(S.bannerSub || '', 442, 388);
  ctx.restore();
  ctx.textAlign = 'left';
}

function wrapCentered(ctx, text, cx, y, maxW, lineH) {
  let line = '';
  let yy = y;
  for (const word of text.split(' ')) {
    if (line && ctx.measureText(`${line}${word}`).width > maxW) {
      ctx.fillText(line.trim(), cx, yy);
      yy += lineH;
      line = '';
    }
    line += `${word} `;
  }
  if (line.trim()) ctx.fillText(line.trim(), cx, yy);
}

// Dimmed full-screen title block shared by the four overlay screens.
function bigTitle(ctx, lines, sub, footer) {
  ctx.fillStyle = 'rgba(14,10,8,.78)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e8c96a';
  ctx.font = `bold 76px ${SERIF}`;
  lines.forEach((line, i) => ctx.fillText(line, 640, 220 + i * 84));
  ctx.fillStyle = '#e8dcc4';
  ctx.font = `23px ${SERIF}`;
  wrapCentered(ctx, sub, 640, 220 + lines.length * 84 + 26, 880, 32);
  ctx.fillStyle = '#ffc94d';
  ctx.font = `bold 24px ${SERIF}`;
  ctx.fillText(footer, 640, 640);
  ctx.textAlign = 'left';
}

function helpCard(ctx) {
  card(ctx, 290, 110, 700, 500, 'HOW TO PLAY');
  ctx.fillStyle = '#e8dcc4';
  ctx.font = `19px ${SERIF}`;
  const lines = [
    'Select a teal guard (click / Enter). Blue tiles: movement.',
    'After moving, red-ringed foes can be attacked; green rings',
    'are allies Tomas can mend. Hover a foe to read the forecast.',
    'Esc takes back a move you have not acted on yet.',
    '',
    'Forest: +20 cover, slow. Hill: +1 range, +10 hit, slow.',
    'Water and walls block. Ember vents burn 3 HP each phase.',
    'The Ninth Bell: +15 cover, +2 def. On map 3, stand on it and',
    'hold through a full host phase to seize it.',
    '',
    'Knight guards neighbours (−3 dmg). Lancer charges (+4).',
    'Pyromancer splashes. Archer snipes at range 2–3 (4 on hills).',
    'Cleric mends 12. Enemies focus wounded and support units.',
    '',
    'Tab next guard · E end turn · Esc cancel · M mute · H close',
  ];
  lines.forEach((line, i) => ctx.fillText(line, 330, 168 + i * 30));
}

export function drawOverlay(ctx) {
  if (S.screen === 'title') {
    bigTitle(ctx, ['EMBERFALL', 'TACTICS'],
      'Siege of the Ninth Bell. Command six ember guards across three ' +
      'maps: ford, foundry yard, and the bell tower itself. Terrain, ' +
      'forecasts and focus fire decide who rings the dawn.',
      'Click or press Enter to begin');
  } else if (S.screen === 'roster') {
    const cleared = MAPS[S.mapIndex];
    const next = MAPS[S.mapIndex + 1];
    bigTitle(ctx, ['MAP CLEARED'],
      `${cleared.name} is yours. Survivors gain a level and march on. ` +
      `Next: ${next.name} — ${next.objective}.`,
      'Click or press Enter to march on');
    ctx.font = `19px ${SERIF}`;
    ctx.fillStyle = '#7fd8cf';
    ctx.textAlign = 'center';
    living('player').forEach((u, i) => {
      ctx.fillText(
        `${CLASSES[u.cls].glyph} ${u.name} — ${CLASSES[u.cls].name} ` +
        `Lv ${S.levels[u.name]} · HP ${u.hp}/${u.maxHp}`,
        640, 470 + i * 28);
    });
    ctx.textAlign = 'left';
  } else if (S.screen === 'victory') {
    bigTitle(ctx, ['THE BELL', 'RINGS DAWN'],
      `The Cinder Host breaks. ${S.kills} foes fallen, the Ninth Bell ` +
      'unmelted, the foundry city yours. The ember guard stands down — ' +
      'until the ash returns.',
      'Click or press Enter to play again');
  } else if (S.screen === 'defeat') {
    bigTitle(ctx, ['THE ASH', 'TAKES ALL'],
      'The guard is scattered and the bell falls silent. But embers ' +
      'remember: rekindle, reposition, and use the terrain this time.',
      'Click or press Enter to try again');
  }
  if (S.help) helpCard(ctx);
}
