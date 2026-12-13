// Emberfall Tactics — entry point, frame loop, enemy-phase driver.

import { S, startMap, startPhase, checkEnd } from './battle-state.js';
import { executeEnemy } from './enemy-ai.js';
import { drawBoard } from './render-board.js';
import { drawTopStrip, drawPanel, drawBanner, drawOverlay } from './render-hud.js';
import { installInput, applyEvents } from './input-controls.js';
import { applyShot } from './shot-states.js';
import { sfx } from './audio-synth.js';

const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');
installInput(canvas);

const shot = Number(new URLSearchParams(location.search).get('shot'));
if (shot >= 1 && shot <= 4) applyShot(shot);
else startMap(0), S.screen = 'title';

function driveEnemyPhase() {
  if (S.screen !== 'battle' || S.phase !== 'enemy') return;
  if (S.bannerT > 40) return;
  if (--S.aiTimer > 0) return;
  const next = S.enemyQueue.find(u => u.alive && !u.acted);
  if (!next) {
    if (!checkEnd()) startPhase('player');
    return;
  }
  const events = executeEnemy(next);
  applyEvents(events);
  S.cursor = { x: next.x, y: next.y };
  S.aiTimer = 42;
  if (checkEnd()) sfx.bell();
}

function frame(t) {
  ctx.save();
  if (S.shake > 0) ctx.translate((Math.random() - .5) * S.shake, (Math.random() - .5) * S.shake);
  drawBoard(ctx, t);
  ctx.restore();
  drawTopStrip(ctx);
  if (S.screen === 'battle') drawPanel(ctx);
  drawBanner(ctx);
  drawOverlay(ctx);
  driveEnemyPhase();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
