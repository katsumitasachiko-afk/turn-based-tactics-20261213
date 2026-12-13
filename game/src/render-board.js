// Painting the battlefield: terrain tiles, movement/target highlights,
// the hooded units themselves, particles and floating combat numbers.
// Pure presentation — this module never changes battle outcomes, it only
// eases render positions and ages visual timers.

import { COLS, ROWS, tileAt } from './terrain-and-maps.js';
import { S } from './battle-state.js';
import { CLASSES } from './unit-classes.js';

export const OX = 20;    // board origin, px
export const OY = 64;    // below the 56px top strip
export const TILE = 70;  // 12 x 70 = 840 wide, 9 x 70 = 630 tall

export const tileCenter = (x, y) => ({
  cx: OX + x * TILE + TILE / 2,
  cy: OY + y * TILE + TILE / 2,
});

// Two alternating shades per terrain give the board its checker grain.
const GROUND = {
  plain:  ['#4a4238', '#443c33'],
  forest: ['#2e4a34', '#2a4230'],
  hill:   ['#6b5a3e', '#635336'],
  water:  ['#274b5e', '#224354'],
  wall:   ['#3a3436', '#332e30'],
  vent:   ['#5e3423', '#552f20'],
  bell:   ['#7a6234', '#6f5830'],
};

// Stable pseudo-random per tile, so speckles don't crawl between frames.
function grain(x, y, salt = 0) {
  const n = Math.sin(x * 127.1 + y * 311.7 + salt * 74.7) * 43758.5453;
  return n - Math.floor(n);
}

function paintTile(ctx, kind, x, y, t) {
  const px = OX + x * TILE;
  const py = OY + y * TILE;
  ctx.fillStyle = GROUND[kind][(x + y) % 2];
  ctx.fillRect(px, py, TILE, TILE);

  ctx.save();
  ctx.translate(px, py);
  switch (kind) {
    case 'plain': {
      ctx.fillStyle = 'rgba(232,220,196,.13)';
      for (let i = 0; i < 4; i++) {
        ctx.fillRect(8 + grain(x, y, i) * 52, 10 + grain(y, x, i + 9) * 48, 3, 3);
      }
      break;
    }
    case 'forest': {
      for (const [tx, ty, s] of [[18, 46, 1], [38, 36, 1.25], [54, 50, 0.85]]) {
        ctx.fillStyle = '#4a3520';
        ctx.fillRect(tx - 2, ty, 4, 7);
        ctx.fillStyle = '#1d3323';
        ctx.beginPath();
        ctx.moveTo(tx, ty - 24 * s);
        ctx.lineTo(tx - 13 * s, ty + 2);
        ctx.lineTo(tx + 13 * s, ty + 2);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#3f6b47';
        ctx.beginPath();
        ctx.moveTo(tx, ty - 30 * s);
        ctx.lineTo(tx - 9 * s, ty - 8 * s);
        ctx.lineTo(tx + 9 * s, ty - 8 * s);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }
    case 'hill': {
      ctx.fillStyle = '#857049';
      ctx.beginPath();
      ctx.moveTo(6, 58); ctx.lineTo(35, 16); ctx.lineTo(64, 58);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#a68c5a';
      ctx.beginPath();
      ctx.moveTo(35, 16); ctx.lineTo(47, 35); ctx.lineTo(35, 41); ctx.lineTo(24, 33);
      ctx.closePath(); ctx.fill();
      break;
    }
    case 'water': {
      ctx.strokeStyle = 'rgba(150,210,235,.55)';
      ctx.lineWidth = 2.5;
      for (let i = 0; i < 3; i++) {
        const wy = 16 + i * 18;
        const drift = Math.sin(t / 500 + x + i * 2) * 4;
        ctx.beginPath();
        ctx.moveTo(8 + drift, wy);
        ctx.quadraticCurveTo(24 + drift, wy - 6, 40 + drift, wy);
        ctx.quadraticCurveTo(52 + drift, wy + 5, 63 + drift, wy);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255,150,60,.35)';
      ctx.beginPath();
      ctx.arc(16 + grain(x, y) * 38, 14 + grain(y, x) * 40, 3, 0, 7);
      ctx.fill();
      break;
    }
    case 'wall': {
      ctx.fillStyle = '#554c4e';
      ctx.fillRect(3, 10, 64, 52);
      ctx.fillStyle = '#6a5f61';
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          ctx.fillRect(7 + c * 21 + (r % 2) * 8, 15 + r * 16, 17, 12);
        }
      }
      ctx.fillStyle = '#2c2729';
      ctx.fillRect(3, 58, 64, 5);
      break;
    }
    case 'vent': {
      const pulse = 0.6 + 0.4 * Math.sin(t / 240 + x * 2 + y);
      const glow = ctx.createRadialGradient(35, 38, 2, 35, 38, 30);
      glow.addColorStop(0, `rgba(255,190,80,${pulse})`);
      glow.addColorStop(0.5, 'rgba(255,100,30,.75)');
      glow.addColorStop(1, 'rgba(120,40,10,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(35, 38, 30, 0, 7); ctx.fill();
      ctx.strokeStyle = '#2c1a10';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(14, 52); ctx.lineTo(30, 36); ctx.lineTo(44, 46); ctx.lineTo(58, 30);
      ctx.stroke();
      break;
    }
    case 'bell': {
      ctx.fillStyle = 'rgba(255,215,120,.25)';
      ctx.fillRect(2, 2, 66, 66);
      ctx.fillStyle = '#c9a24d';
      ctx.beginPath();
      ctx.moveTo(35, 8);
      ctx.quadraticCurveTo(48, 14, 48, 34);
      ctx.lineTo(54, 50);
      ctx.lineTo(16, 50);
      ctx.lineTo(22, 34);
      ctx.quadraticCurveTo(22, 14, 35, 8);
      ctx.fill();
      ctx.fillStyle = '#8a6a2b';
      ctx.fillRect(14, 50, 42, 6);
      ctx.beginPath(); ctx.arc(35, 62, 5, 0, 7); ctx.fill();
      break;
    }
    default:
      break;
  }
  ctx.restore();

  ctx.strokeStyle = 'rgba(20,16,12,.45)';
  ctx.lineWidth = 1;
  ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
}

// Blue wash where the selected guard may walk, pulsing rings on whoever
// it may strike (red) or mend (green), corner brackets on the cursor.
function paintHighlights(ctx, t) {
  const wash = 0.28 + 0.09 * Math.sin(t / 200);
  ctx.fillStyle = `rgba(70,150,255,${wash})`;
  for (const key of S.reachable.keys()) {
    const [x, y] = key.split(',').map(Number);
    ctx.fillRect(OX + x * TILE + 2, OY + y * TILE + 2, TILE - 4, TILE - 4);
  }

  for (const target of S.targets) {
    const inset = 5 + Math.sin(t / 160) * 2;
    ctx.strokeStyle = target.side === 'enemy' ? '#ff5040' : '#5ee08a';
    ctx.lineWidth = 4;
    ctx.strokeRect(
      OX + target.x * TILE + inset,
      OY + target.y * TILE + inset,
      TILE - inset * 2,
      TILE - inset * 2,
    );
  }

  const { cx, cy } = tileCenter(S.cursor.x, S.cursor.y);
  const r = 30 + Math.sin(t / 180) * 2;
  ctx.strokeStyle = '#ffd970';
  ctx.lineWidth = 3;
  for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    ctx.beginPath();
    ctx.moveTo(cx + sx * r, cy + sy * (r - 12));
    ctx.lineTo(cx + sx * r, cy + sy * r);
    ctx.lineTo(cx + sx * (r - 12), cy + sy * r);
    ctx.stroke();
  }
}

const LIVERY = {
  player: { cloak: '#1f6f6b', shade: '#14423f', trim: '#e8c96a', eyes: '#ffe9a8' },
  enemy:  { cloak: '#8e2f26', shade: '#5c1d17', trim: '#2b2320', eyes: '#ff7a50' },
};

// A small class silhouette at the unit's side: shield, lance, bow,
// flame or hand-bell, so classes read at thumbnail size.
function paintClassMark(ctx, unit, trim) {
  ctx.strokeStyle = trim;
  ctx.fillStyle = trim;
  ctx.lineWidth = 2.5;
  switch (unit.cls) {
    case 'knight':
    case 'brute': // shield
      ctx.beginPath();
      ctx.moveTo(-24, -6); ctx.lineTo(-14, -6); ctx.lineTo(-14, 8);
      ctx.quadraticCurveTo(-19, 16, -24, 8);
      ctx.closePath(); ctx.fill();
      break;
    case 'lancer':
    case 'raider': // lance
      ctx.beginPath();
      ctx.moveTo(-22, 20); ctx.lineTo(-14, -26);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-14, -30); ctx.lineTo(-18, -20); ctx.lineTo(-10, -20);
      ctx.closePath(); ctx.fill();
      break;
    case 'archer':
    case 'slinger': // bow
      ctx.beginPath();
      ctx.arc(-16, 0, 15, -1.2, 1.2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-10.5, -13.5); ctx.lineTo(-10.5, 13.5);
      ctx.lineWidth = 1.2; ctx.stroke();
      break;
    case 'pyro':
    case 'hexer': // flame
      ctx.beginPath();
      ctx.moveTo(-19, 12);
      ctx.quadraticCurveTo(-27, 0, -19, -14);
      ctx.quadraticCurveTo(-11, 0, -19, 12);
      ctx.fill();
      break;
    case 'cleric':
    case 'warlord': // hand-bell / crown bell
      ctx.beginPath();
      ctx.moveTo(-19, -12);
      ctx.quadraticCurveTo(-12, -8, -12, 2);
      ctx.lineTo(-9, 9); ctx.lineTo(-29, 9); ctx.lineTo(-26, 2);
      ctx.quadraticCurveTo(-26, -8, -19, -12);
      ctx.fill();
      break;
    default:
      break;
  }
}

function paintUnit(ctx, unit, t) {
  unit.px += (unit.x - unit.px) * 0.22;
  unit.py += (unit.y - unit.py) * 0.22;
  const { cx, cy } = tileCenter(unit.px, unit.py);
  const bob = Math.sin(t / 420 + unit.id * 1.7) * 1.6;
  const jitter = unit.shake > 0 ? (Math.random() - 0.5) * unit.shake : 0;
  if (unit.shake > 0) unit.shake--;
  if (unit.flash > 0) unit.flash--;
  const wear = LIVERY[unit.side];

  ctx.save();
  ctx.translate(cx + jitter, cy + bob);

  // ground shadow
  ctx.fillStyle = 'rgba(0,0,0,.4)';
  ctx.beginPath(); ctx.ellipse(0, 24, 22, 7, 0, 0, 7); ctx.fill();

  // side banner on a pole
  ctx.strokeStyle = wear.trim;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(14, -32); ctx.lineTo(14, 18); ctx.stroke();
  ctx.fillStyle = wear.shade;
  ctx.beginPath();
  ctx.moveTo(14, -30); ctx.lineTo(30, -24); ctx.lineTo(14, -14);
  ctx.closePath(); ctx.fill();

  paintClassMark(ctx, unit, wear.trim);

  // hooded cloak
  const cloth = ctx.createLinearGradient(0, -28, 0, 26);
  cloth.addColorStop(0, unit.flash > 6 ? '#ffffff' : wear.cloak);
  cloth.addColorStop(1, wear.shade);
  ctx.fillStyle = cloth;
  ctx.beginPath();
  ctx.moveTo(0, -28);
  ctx.quadraticCurveTo(19, -24, 17, 2);
  ctx.quadraticCurveTo(16, 20, 21, 26);
  ctx.lineTo(-21, 26);
  ctx.quadraticCurveTo(-16, 20, -17, 2);
  ctx.quadraticCurveTo(-19, -24, 0, -28);
  ctx.fill();
  ctx.strokeStyle = wear.trim;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // shadowed face, two ember eyes
  ctx.fillStyle = '#17120e';
  ctx.beginPath(); ctx.ellipse(0, -14, 10, 9, 0, 0, 7); ctx.fill();
  ctx.fillStyle = wear.eyes;
  ctx.beginPath();
  ctx.arc(-4, -14, 2, 0, 7);
  ctx.arc(4, -14, 2, 0, 7);
  ctx.fill();

  // class medallion
  ctx.fillStyle = wear.trim;
  ctx.beginPath(); ctx.arc(0, 8, 11, 0, 7); ctx.fill();
  ctx.fillStyle = '#241a12';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(CLASSES[unit.cls].glyph, 0, 9);

  // spent guards dim until the next phase
  if (unit.acted && unit.side === 'player') {
    ctx.fillStyle = 'rgba(20,16,12,.45)';
    ctx.beginPath(); ctx.arc(0, 0, 27, 0, 7); ctx.fill();
  }
  ctx.restore();

  // HP bar with the unit's name and remaining health written into it
  const barW = 56;
  const barX = cx - barW / 2;
  const barY = cy + 29;
  ctx.fillStyle = 'rgba(10,8,6,.75)';
  ctx.fillRect(barX - 1, barY - 1, barW + 2, 9);
  const frac = Math.max(0, unit.hp / unit.maxHp);
  ctx.fillStyle = frac > 0.5 ? '#5ee08a' : frac > 0.25 ? '#ffc94d' : '#ff5040';
  ctx.fillRect(barX, barY, barW * frac, 7);
  ctx.fillStyle = '#fff6e0';
  ctx.font = 'bold 11px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(`${unit.name} ${unit.hp}`, cx, barY + 6);
}

export function spawnParticles(x, y, color, n = 16) {
  const { cx, cy } = tileCenter(x, y);
  for (let i = 0; i < n; i++) {
    S.particles.push({
      x: cx,
      y: cy,
      vx: (Math.random() - 0.5) * 5,
      vy: -Math.random() * 4 - 1,
      life: 34 + Math.random() * 22,
      color,
      size: 2 + Math.random() * 3.5,
    });
  }
}

export function drawBoard(ctx, t) {
  // ash-rain backdrop behind everything
  ctx.fillStyle = '#1d1712';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = 'rgba(255,170,90,.5)';
  for (let i = 0; i < 46; i++) {
    const ax = (grain(i, 7) * 1280 + (t / 28) * (0.4 + grain(i, 3))) % 1280;
    const ay = (grain(i, 11) * 720 + (t / 16) * (0.5 + grain(i, 5))) % 720;
    ctx.fillRect(ax, ay, 2.4, 2.4);
  }

  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      paintTile(ctx, tileAt(S.tiles, x, y), x, y, t);
    }
  }
  paintHighlights(ctx, t);

  // back rows first so front units overlap them
  const order = S.units.filter((u) => u.alive).sort((a, b) => a.py - b.py);
  for (const unit of order) paintUnit(ctx, unit, t);

  S.particles = S.particles.filter((p) => p.life > 0);
  for (const p of S.particles) {
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.16;
    p.life--;
    ctx.globalAlpha = Math.min(1, p.life / 26);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;

  S.floaters = S.floaters.filter((f) => f.t > 0);
  for (const f of S.floaters) {
    const { cx, cy } = tileCenter(f.x, f.y);
    const yy = cy - 34 - (60 - f.t) * 0.55;
    ctx.font = 'bold 24px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(10,8,6,.85)';
    ctx.strokeText(f.text, cx, yy);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, cx, yy);
    f.t--;
  }

  if (S.shake > 0) S.shake--;
}
