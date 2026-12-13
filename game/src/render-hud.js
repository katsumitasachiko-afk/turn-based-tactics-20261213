// HUD: top turn-order strip, right panel, forecast card, overlays.

import { COLS, MAPS, TERRAIN, tileAt } from './terrain-and-maps.js';
import { S, living, unitAt, terrainOf } from './battle-state.js';
import { CLASSES } from './unit-classes.js';

const PANEL_X = 884, PANEL_W = 376;

function panel(ctx, x, y, w, h, title) {
  ctx.fillStyle = 'rgba(34,26,19,.94)';
  ctx.strokeStyle = '#8a6a3b'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill(); ctx.stroke();
  if (title) {
    ctx.fillStyle = '#e8c96a'; ctx.font = 'bold 15px Georgia, serif';
    ctx.textAlign = 'left'; ctx.fillText(title, x + 14, y + 24);
  }
}

function wrap(ctx, text, x, y, maxW, lineH) {
  const words = text.split(' ');
  let line = '', yy = y;
  for (const w of words) {
    if (ctx.measureText(line + w).width > maxW && line) {
      ctx.fillText(line, x, yy); line = ''; yy += lineH;
    }
    line += w + ' ';
  }
  if (line) ctx.fillText(line, x, yy);
  return yy + lineH;
}

export function drawTopStrip(ctx) {
  const map = MAPS[S.mapIndex];
  ctx.fillStyle = 'rgba(24,18,13,.96)'; ctx.fillRect(0, 0, 1280, 56);
  ctx.strokeStyle = '#8a6a3b'; ctx.beginPath(); ctx.moveTo(0, 56); ctx.lineTo(1280, 56); ctx.stroke();
  ctx.fillStyle = '#e8c96a'; ctx.font = 'bold 21px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText('EMBERFALL TACTICS', 20, 36);
  ctx.fillStyle = '#e8dcc4'; ctx.font = '16px Georgia, serif';
  const foes = living('enemy').length, heroes = living('player').length;
  ctx.fillText(`${map.name} · Turn ${S.turn}${map.turnLimit ? '/' + map.turnLimit : ''} · ${S.phase === 'player' ? 'PLAYER PHASE' : 'CINDER HOST'}`, 300, 36);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ff7a50'; ctx.fillText(`Host ${foes}`, 1260, 36);
  ctx.fillStyle = '#5ee08a'; ctx.fillText(`Guard ${heroes}`, 1175, 36);
  ctx.textAlign = 'left';
}

function unitCard(ctx, u, y, heading) {
  const c = CLASSES[u.cls];
  panel(ctx, PANEL_X, y, PANEL_W, 158, heading);
  ctx.fillStyle = u.side === 'player' ? '#7fd8cf' : '#ff9a7a';
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText(`${c.glyph} ${u.name}`, PANEL_X + 14, y + 56);
  ctx.fillStyle = '#e8dcc4'; ctx.font = '16px Georgia, serif';
  ctx.fillText(`${c.name} · Lv ${u.level} · HP ${u.hp}/${u.maxHp}`, PANEL_X + 14, y + 80);
  ctx.font = '15px Georgia, serif';
  ctx.fillText(`ATK ${u.atk} · DEF ${u.def} · MOVE ${u.move} · RNG ${u.range[0]}–${u.range[1]} · HIT ${u.hit} · CRIT ${u.crit}`, PANEL_X + 14, y + 104);
  const terr = terrainOf(u);
  ctx.fillStyle = '#ffc94d'; ctx.font = 'italic 15px Georgia, serif';
  wrap(ctx, `${c.ability}: ${c.abilityText} · On ${terr.name}${terr.cover ? ` (+${terr.cover} cover)` : ''}`, PANEL_X + 14, y + 126, PANEL_W - 28, 18);
  return y + 170;
}

export function drawPanel(ctx) {
  let y = 64;
  const hovered = unitAt(S.cursor.x, S.cursor.y);
  const focus = S.selected || hovered;
  if (focus) y = unitCard(ctx, focus, y, S.selected ? 'SELECTED — blue tiles move, red rings attack' : 'UNIT');
  else {
    panel(ctx, PANEL_X, y, PANEL_W, 96, 'ORDERS');
    ctx.fillStyle = '#e8dcc4'; ctx.font = '16px Georgia, serif';
    wrap(ctx, 'Select a teal guard. Blue tiles are movement; red-ringed foes can be attacked. E ends the turn.', PANEL_X + 14, y + 52, PANEL_W - 28, 21);
    y += 108;
  }
  if (S.forecast && S.selected) {
    const f = S.forecast, a = S.selected, d = f.defender;
    panel(ctx, PANEL_X, y, PANEL_W, 132, 'COMBAT FORECAST');
    ctx.font = 'bold 19px Georgia, serif'; ctx.fillStyle = '#7fd8cf';
    ctx.fillText(`${a.name} → ${d.name}`, PANEL_X + 14, y + 54);
    ctx.font = '17px Georgia, serif'; ctx.fillStyle = '#e8dcc4';
    ctx.fillText(`Damage ${f.dmg}${f.splash ? ' + splash' : ''} · Hit ${f.hit}% · Crit ${f.crit}%${f.kills ? ' · LETHAL' : ''}`, PANEL_X + 14, y + 82);
    ctx.fillStyle = f.counterDmg ? '#ff9a7a' : '#9a8a70';
    ctx.fillText(f.counterDmg
      ? `Counter ${f.counterDmg} dmg · ${f.counterHit}%${f.counterKills ? ' · YOU FALL' : ''}`
      : 'No counterattack', PANEL_X + 14, y + 108);
    y += 144;
  }
  // terrain of cursor
  const kind = tileAt(S.tiles, S.cursor.x, S.cursor.y);
  const terr = TERRAIN[kind];
  panel(ctx, PANEL_X, y, PANEL_W, 74, 'TERRAIN');
  ctx.fillStyle = '#e8dcc4'; ctx.font = '16px Georgia, serif';
  const bits = [`move ${isFinite(terr.move) ? terr.move : 'blocked'}`];
  if (terr.cover) bits.push(`+${terr.cover} cover`);
  if (terr.def) bits.push(`+${terr.def} def`);
  if (terr.burn) bits.push(`burns ${terr.burn}/turn`);
  if (terr.rangeBonus) bits.push('+1 range, +10 hit');
  ctx.fillText(`${terr.glyph} ${terr.name} — ${bits.join(' · ')}`, PANEL_X + 14, y + 52);
  y += 86;
  // battle log
  panel(ctx, PANEL_X, y, PANEL_W, 720 - y - 14, 'BATTLE LOG');
  ctx.font = '15px Georgia, serif'; ctx.fillStyle = '#d8c9a8';
  let ly = y + 50;
  for (const line of S.log) ly = wrap(ctx, line, PANEL_X + 14, ly, PANEL_W - 28, 20) + 2;
}

export function drawBanner(ctx) {
  if (S.bannerT <= 0) return;
  S.bannerT--;
  const a = Math.min(1, S.bannerT / 30, (130 - S.bannerT) / 18 + .2);
  ctx.save(); ctx.globalAlpha = Math.max(0, a);
  ctx.fillStyle = 'rgba(16,12,9,.82)'; ctx.fillRect(0, 300, 884, 104);
  ctx.strokeStyle = '#e8c96a'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, 300); ctx.lineTo(884, 300); ctx.moveTo(0, 404); ctx.lineTo(884, 404); ctx.stroke();
  ctx.fillStyle = S.banner.includes('CINDER') ? '#ff7a50' : '#7fd8cf';
  ctx.font = 'bold 52px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText(S.banner, 442, 356);
  ctx.fillStyle = '#e8dcc4'; ctx.font = '19px Georgia, serif';
  ctx.fillText(S.bannerSub || '', 442, 388);
  ctx.restore(); ctx.textAlign = 'left';
}

function bigTitle(ctx, lines, sub, footer) {
  ctx.fillStyle = 'rgba(14,10,8,.78)'; ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e8c96a'; ctx.font = 'bold 76px Georgia, serif';
  lines.forEach((line, i) => ctx.fillText(line, 640, 220 + i * 84));
  ctx.fillStyle = '#e8dcc4'; ctx.font = '23px Georgia, serif';
  wrapCentered(ctx, sub, 640, 220 + lines.length * 84 + 26, 880, 32);
  ctx.fillStyle = '#ffc94d'; ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText(footer, 640, 640);
  ctx.textAlign = 'left';
}

function wrapCentered(ctx, text, cx, y, maxW, lineH) {
  const words = text.split(' ');
  let line = '', yy = y;
  for (const w of words) {
    if (ctx.measureText(line + w).width > maxW && line) {
      ctx.fillText(line.trim(), cx, yy); line = ''; yy += lineH;
    }
    line += w + ' ';
  }
  if (line) ctx.fillText(line.trim(), cx, yy);
}

export function drawOverlay(ctx) {
  if (S.screen === 'title') {
    bigTitle(ctx, ['EMBERFALL', 'TACTICS'],
      'Siege of the Ninth Bell. Command six ember guards across three maps: ford, foundry yard, and the bell tower itself. Terrain, forecasts and focus fire decide who rings the dawn.',
      'Click or press Enter to begin');
  } else if (S.screen === 'roster') {
    const map = MAPS[S.mapIndex];
    bigTitle(ctx, ['MAP CLEARED'],
      `${map.name} is yours. Survivors gain a level and march on. Next: ${MAPS[S.mapIndex + 1].name} — ${MAPS[S.mapIndex + 1].objective}.`,
      'Click or press Enter to march on');
    ctx.font = '19px Georgia, serif'; ctx.fillStyle = '#7fd8cf'; ctx.textAlign = 'center';
    living('player').forEach((u, i) =>
      ctx.fillText(`${CLASSES[u.cls].glyph} ${u.name} — ${CLASSES[u.cls].name} Lv ${S.levels[u.name]} · HP ${u.hp}/${u.maxHp}`, 640, 470 + i * 28));
    ctx.textAlign = 'left';
  } else if (S.screen === 'victory') {
    bigTitle(ctx, ['THE BELL', 'RINGS DAWN'],
      `The Cinder Host breaks. ${S.kills} foes fallen, the Ninth Bell unmelted, the foundry city yours. The ember guard stands down — until the ash returns.`,
      'Click or press Enter to play again');
  } else if (S.screen === 'defeat') {
    bigTitle(ctx, ['THE ASH', 'TAKES ALL'],
      'The guard is scattered and the bell falls silent. But embers remember: rekindle, reposition, and use the terrain this time.',
      'Click or press Enter to try again');
  }
  if (S.help) {
    panel(ctx, 290, 110, 700, 500, 'HOW TO PLAY');
    ctx.fillStyle = '#e8dcc4'; ctx.font = '19px Georgia, serif';
    const lines = [
      'Select a teal guard (click / Enter). Blue tiles: movement.',
      'After moving, red-ringed foes can be attacked; green rings',
      'are allies Tomas can mend. Hover a foe to read the forecast.',
      '',
      'Forest: +20 cover, slow. Hill: +1 range, +10 hit, slow.',
      'Water and walls block. Ember vents burn 3 HP each phase.',
      'The Ninth Bell: +15 cover, +2 def — seize it on map 3.',
      '',
      'Knight guards neighbours (−3 dmg). Lancer charges (+4).',
      'Pyromancer splashes. Archer snipes at range 2–3 (4 on hills).',
      'Cleric mends 12. Enemies focus wounded and support units.',
      '',
      'Tab next guard · E end turn · Esc cancel · M mute · H close',
    ];
    lines.forEach((line, i) => ctx.fillText(line, 330, 176 + i * 32));
  }
}
