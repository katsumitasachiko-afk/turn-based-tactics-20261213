// Battlefield rendering: terrain, highlights, units, particles.

import { COLS, ROWS, TERRAIN, tileAt } from './terrain-and-maps.js';
import { S, unitAt } from './battle-state.js';
import { CLASSES } from './unit-classes.js';

export const OX = 20, OY = 64, TILE = 70;
export const tileCenter = (x, y) => ({ cx: OX + x * TILE + TILE / 2, cy: OY + y * TILE + TILE / 2 });

const TILE_COLORS = {
  plain: ['#4a4238', '#443c33'], forest: ['#2e4a34', '#2a4230'],
  hill: ['#6b5a3e', '#635336'], water: ['#274b5e', '#224354'],
  wall: ['#3a3436', '#332e30'], vent: ['#5e3423', '#552f20'],
  bell: ['#7a6234', '#6f5830'],
};

function hash(x, y) { return ((x * 73856093) ^ (y * 19349663)) % 100 / 100; }

function drawTerrain(ctx, kind, x, y, t) {
  const px = OX + x * TILE, py = OY + y * TILE;
  ctx.fillStyle = TILE_COLORS[kind][(x + y) % 2];
  ctx.fillRect(px, py, TILE, TILE);
  const h = hash(x, y);
  ctx.save();
  ctx.translate(px, py);
  if (kind === 'plain') {
    ctx.fillStyle = 'rgba(232,220,196,.13)';
    for (let i = 0; i < 4; i++) ctx.fillRect(8 + hash(x + i, y) * 52, 10 + hash(x, y + i) * 48, 3, 3);
  } else if (kind === 'forest') {
    for (const [tx, ty, s] of [[18, 44, 1], [38, 34, 1.25], [54, 48, .85]]) {
      ctx.fillStyle = '#1d3323';
      ctx.beginPath(); ctx.moveTo(tx, ty - 26 * s); ctx.lineTo(tx - 13 * s, ty); ctx.lineTo(tx + 13 * s, ty); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#3f6b47';
      ctx.beginPath(); ctx.moveTo(tx, ty - 30 * s); ctx.lineTo(tx - 9 * s, ty - 8 * s); ctx.lineTo(tx + 9 * s, ty - 8 * s); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#4a3520'; ctx.fillRect(tx - 2, ty, 4, 7);
    }
  } else if (kind === 'hill') {
    ctx.fillStyle = '#857049';
    ctx.beginPath(); ctx.moveTo(6, 58); ctx.lineTo(35, 16); ctx.lineTo(64, 58); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#a68c5a';
    ctx.beginPath(); ctx.moveTo(35, 16); ctx.lineTo(46, 34); ctx.lineTo(35, 40); ctx.lineTo(25, 33); ctx.closePath(); ctx.fill();
  } else if (kind === 'water') {
    ctx.strokeStyle = 'rgba(150,210,235,.55)'; ctx.lineWidth = 2.5;
    for (let i = 0; i < 3; i++) {
      const wy = 16 + i * 18, off = Math.sin(t / 500 + x + i * 2) * 4;
      ctx.beginPath();
      ctx.moveTo(8 + off, wy); ctx.quadraticCurveTo(24 + off, wy - 6, 40 + off, wy);
      ctx.quadraticCurveTo(52 + off, wy + 5, 63 + off, wy); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,150,60,.35)';
    ctx.beginPath(); ctx.arc(16 + h * 38, 14 + h * 40, 3, 0, 7); ctx.fill();
  } else if (kind === 'wall') {
    ctx.fillStyle = '#554c4e'; ctx.fillRect(3, 10, 64, 52);
    ctx.fillStyle = '#6a5f61';
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++)
      ctx.fillRect(7 + c * 21 + (r % 2) * 8, 15 + r * 16, 17, 12);
    ctx.fillStyle = '#2c2729'; ctx.fillRect(3, 58, 64, 5);
  } else if (kind === 'vent') {
    const pulse = .6 + .4 * Math.sin(t / 240 + x * 2 + y);
    const g = ctx.createRadialGradient(35, 38, 2, 35, 38, 30);
    g.addColorStop(0, `rgba(255,190,80,${pulse})`);
    g.addColorStop(.5, 'rgba(255,100,30,.75)');
    g.addColorStop(1, 'rgba(120,40,10,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(35, 38, 30, 0, 7); ctx.fill();
    ctx.strokeStyle = '#2c1a10'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(14, 52); ctx.lineTo(30, 36); ctx.lineTo(44, 46); ctx.lineTo(58, 30); ctx.stroke();
  } else if (kind === 'bell') {
    ctx.fillStyle = 'rgba(255,215,120,.25)'; ctx.fillRect(2, 2, 66, 66);
    ctx.fillStyle = '#c9a24d';
    ctx.beginPath();
    ctx.moveTo(35, 8); ctx.quadraticCurveTo(48, 14, 48, 34); ctx.lineTo(54, 50);
    ctx.lineTo(16, 50); ctx.lineTo(22, 34); ctx.quadraticCurveTo(22, 14, 35, 8);
    ctx.fill();
    ctx.fillStyle = '#8a6a2b'; ctx.fillRect(14, 50, 42, 6);
    ctx.beginPath(); ctx.arc(35, 62, 5, 0, 7); ctx.fill();
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(20,16,12,.45)'; ctx.lineWidth = 1;
  ctx.strokeRect(px + .5, py + .5, TILE - 1, TILE - 1);
}

function drawHighlights(ctx, t) {
  const pulse = .5 + .18 * Math.sin(t / 200);
  for (const key of S.reachable.keys()) {
    const [x, y] = key.split(',').map(Number);
    ctx.fillStyle = `rgba(70,150,255,${pulse * .55})`;
    ctx.fillRect(OX + x * TILE + 2, OY + y * TILE + 2, TILE - 4, TILE - 4);
  }
  for (const target of S.targets) {
    const px = OX + target.x * TILE, py = OY + target.y * TILE;
    ctx.strokeStyle = target.side === 'enemy' ? '#ff5040' : '#5ee08a';
    ctx.lineWidth = 4;
    const inset = 5 + Math.sin(t / 160) * 2;
    ctx.strokeRect(px + inset, py + inset, TILE - inset * 2, TILE - inset * 2);
  }
  const { cx, cy } = tileCenter(S.cursor.x, S.cursor.y);
  ctx.strokeStyle = '#ffd970'; ctx.lineWidth = 3;
  const r = 30 + Math.sin(t / 180) * 2;
  for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    ctx.beginPath();
    ctx.moveTo(cx + sx * r, cy + sy * (r - 12));
    ctx.lineTo(cx + sx * r, cy + sy * r);
    ctx.lineTo(cx + sx * (r - 12), cy + sy * r);
    ctx.stroke();
  }
}

const SIDE_COLORS = {
  player: { body: '#1f6f6b', trim: '#e8c96a', dark: '#14423f' },
  enemy: { body: '#8e2f26', trim: '#2b2320', dark: '#5c1d17' },
};

function drawUnit(ctx, u, t) {
  u.px += (u.x - u.px) * .22;
  u.py += (u.y - u.py) * .22;
  const { cx, cy } = tileCenter(u.px, u.py);
  const bob = Math.sin(t / 420 + u.id * 1.7) * 1.6;
  const shakeX = u.shake > 0 ? (Math.random() - .5) * u.shake : 0;
  if (u.shake > 0) u.shake--;
  if (u.flash > 0) u.flash--;
  const c = SIDE_COLORS[u.side];
  ctx.save();
  ctx.translate(cx + shakeX, cy + bob);
  ctx.fillStyle = 'rgba(0,0,0,.4)';
  ctx.beginPath(); ctx.ellipse(0, 24, 22, 7, 0, 0, 7); ctx.fill();
  // banner behind the unit
  ctx.fillStyle = c.dark;
  ctx.beginPath(); ctx.moveTo(14, -30); ctx.lineTo(30, -24); ctx.lineTo(14, -14); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = c.trim; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(14, -32); ctx.lineTo(14, 18); ctx.stroke();
  // body: hooded cloak shape
  const grad = ctx.createLinearGradient(0, -28, 0, 26);
  grad.addColorStop(0, u.flash > 6 ? '#ffffff' : c.body);
  grad.addColorStop(1, c.dark);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, -28);
  ctx.quadraticCurveTo(19, -24, 17, 2);
  ctx.quadraticCurveTo(16, 20, 21, 26);
  ctx.lineTo(-21, 26);
  ctx.quadraticCurveTo(-16, 20, -17, 2);
  ctx.quadraticCurveTo(-19, -24, 0, -28);
  ctx.fill();
  ctx.strokeStyle = c.trim; ctx.lineWidth = 2.5; ctx.stroke();
  // face shadow + eyes
  ctx.fillStyle = '#17120e';
  ctx.beginPath(); ctx.ellipse(0, -14, 10, 9, 0, 0, 7); ctx.fill();
  ctx.fillStyle = u.side === 'player' ? '#ffe9a8' : '#ff7a50';
  ctx.beginPath(); ctx.arc(-4, -14, 2, 0, 7); ctx.arc(4, -14, 2, 0, 7); ctx.fill();
  // class glyph medallion
  ctx.fillStyle = c.trim;
  ctx.beginPath(); ctx.arc(0, 8, 11, 0, 7); ctx.fill();
  ctx.fillStyle = '#241a12';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(CLASSES[u.cls].glyph, 0, 9);
  if (u.acted && u.side === 'player') {
    ctx.fillStyle = 'rgba(20,16,12,.45)';
    ctx.beginPath(); ctx.arc(0, 0, 27, 0, 7); ctx.fill();
  }
  ctx.restore();
  // HP bar + name
  const w = 56, hx = cx - w / 2, hy = cy + 29;
  ctx.fillStyle = 'rgba(10,8,6,.75)'; ctx.fillRect(hx - 1, hy - 1, w + 2, 9);
  const frac = Math.max(0, u.hp / u.maxHp);
  ctx.fillStyle = frac > .5 ? '#5ee08a' : frac > .25 ? '#ffc94d' : '#ff5040';
  ctx.fillRect(hx, hy, w * frac, 7);
  ctx.fillStyle = '#fff6e0';
  ctx.font = 'bold 11px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText(`${u.name} ${u.hp}`, cx, hy + 6);
}

export function spawnParticles(x, y, color, n = 16) {
  const { cx, cy } = tileCenter(x, y);
  for (let i = 0; i < n; i++) {
    S.particles.push({
      x: cx, y: cy, vx: (Math.random() - .5) * 5, vy: -Math.random() * 4 - 1,
      life: 34 + Math.random() * 22, color, size: 2 + Math.random() * 3.5,
    });
  }
}

export function drawBoard(ctx, t) {
  // ash-rain backdrop
  ctx.fillStyle = '#1d1712'; ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = 'rgba(255,170,90,.5)';
  for (let i = 0; i < 46; i++) {
    const ax = (hash(i, 7) * 1280 + t / 28 * (0.4 + hash(i, 3))) % 1280;
    const ay = (hash(i, 11) * 720 + t / 16 * (0.5 + hash(i, 5))) % 720;
    ctx.fillRect(ax, ay, 2.4, 2.4);
  }
  for (let y = 0; y < ROWS; y++)
    for (let x = 0; x < COLS; x++)
      drawTerrain(ctx, tileAt(S.tiles, x, y), x, y, t);
  drawHighlights(ctx, t);
  const sorted = [...S.units].filter(u => u.alive).sort((a, b) => a.py - b.py);
  for (const u of sorted) drawUnit(ctx, u, t);
  // particles
  S.particles = S.particles.filter(p => p.life > 0);
  for (const p of S.particles) {
    p.x += p.vx; p.y += p.vy; p.vy += .16; p.life--;
    ctx.globalAlpha = Math.min(1, p.life / 26);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // floating combat text
  S.floaters = S.floaters.filter(f => f.t > 0);
  for (const f of S.floaters) {
    const { cx, cy } = tileCenter(f.x, f.y);
    ctx.font = 'bold 24px Georgia, serif'; ctx.textAlign = 'center';
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(10,8,6,.85)';
    const yy = cy - 34 - (60 - f.t) * .55;
    ctx.strokeText(f.text, cx, yy);
    ctx.fillStyle = f.color; ctx.fillText(f.text, cx, yy);
    f.t--;
  }
  if (S.shake > 0) S.shake--;
}

export { unitAt, TERRAIN };
