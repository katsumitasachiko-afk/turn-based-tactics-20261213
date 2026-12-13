// Mouse and keyboard orders for the ember guard.

import { COLS, ROWS } from './terrain-and-maps.js';
import {
  S, unitAt, living, reachableTiles, targetsFrom, forecast,
  resolveAttack, resolveHeal, checkEnd, startPhase, startMap, logLine,
} from './battle-state.js';
import { OX, OY, TILE, spawnParticles } from './render-board.js';
import { sfx } from './audio-synth.js';

export function applyEvents(events) {
  for (const e of events) {
    if (e.type === 'hit') {
      spawnParticles(e.unit.x, e.unit.y, e.crit ? '#ffd970' : '#ff7a50', e.crit ? 30 : 16);
      S.floaters.push({ x: e.unit.x, y: e.unit.y, text: e.text, color: e.crit ? '#ffd970' : '#ffb59a', t: 60 });
      if (e.crit) { sfx.crit(); S.shake = 7; } else sfx.hit();
    } else if (e.type === 'miss') {
      S.floaters.push({ x: e.unit.x, y: e.unit.y, text: 'MISS', color: '#cfc4ae', t: 55 });
      sfx.miss();
    } else if (e.type === 'heal') {
      spawnParticles(e.unit.x, e.unit.y, '#5ee08a', 18);
      S.floaters.push({ x: e.unit.x, y: e.unit.y, text: e.text, color: '#5ee08a', t: 60 });
      sfx.heal();
    } else if (e.type === 'death') {
      spawnParticles(e.unit.x, e.unit.y, '#e8dcc4', 34);
      sfx.death();
    }
  }
}

function refreshTargets() {
  if (!S.selected) { S.targets = []; S.forecast = null; return; }
  const { foes, allies } = targetsFrom(S.selected);
  S.targets = [...foes, ...allies];
  updateForecast();
}

export function updateForecast() {
  S.forecast = null;
  if (!S.selected) return;
  const hovered = unitAt(S.cursor.x, S.cursor.y);
  if (hovered && hovered.side === 'enemy' && S.targets.includes(hovered)) {
    S.forecast = { ...forecast(S.selected, hovered, S.selected.movedTiles || 0), defender: hovered };
  }
}

function select(unit) {
  S.selected = unit;
  const { dist } = reachableTiles(unit);
  S.reachable = unit.moved ? new Map([[`${unit.x},${unit.y}`, 0]]) : dist;
  refreshTargets();
  sfx.select();
}

function deselect() {
  S.selected = null; S.reachable.clear(); S.targets = []; S.forecast = null;
}

function afterPlayerAction() {
  deselect();
  if (checkEnd()) { sfx.bell(); return; }
  if (living('player').every(u => u.acted)) endTurn();
}

export function endTurn() {
  deselect();
  sfx.turn();
  startPhase('enemy');
}

function confirmTile(x, y) {
  if (S.screen !== 'battle' || S.phase !== 'player') return;
  const clicked = unitAt(x, y);
  if (S.selected) {
    const sel = S.selected;
    if (clicked && S.targets.includes(clicked)) {
      const events = clicked.side === 'enemy'
        ? resolveAttack(sel, clicked, sel.movedTiles || 0)
        : resolveHeal(sel, clicked);
      applyEvents(events);
      afterPlayerAction();
      return;
    }
    const key = `${x},${y}`;
    if (!sel.moved && S.reachable.has(key) && !(x === sel.x && y === sel.y)) {
      sel.movedTiles = Math.abs(x - sel.x) + Math.abs(y - sel.y);
      sel.x = x; sel.y = y; sel.moved = true;
      S.reachable = new Map([[key, 0]]);
      refreshTargets();
      sfx.move();
      if (checkEnd()) { sfx.bell(); return; }
      if (S.targets.length === 0) { sel.acted = true; afterPlayerAction(); }
      return;
    }
    if (clicked === sel) { // wait in place
      sel.acted = true;
      logLine(`${sel.name} holds position.`);
      afterPlayerAction();
      return;
    }
  }
  if (clicked && clicked.side === 'player' && !clicked.acted) select(clicked);
  else deselect();
}

function advanceScreen() {
  if (S.screen === 'title') { S.levels = {}; S.kills = 0; startMap(0); sfx.bell(); }
  else if (S.screen === 'roster') startMap(S.mapIndex + 1);
  else if (S.screen === 'victory' || S.screen === 'defeat') {
    S.levels = {}; S.kills = 0; startMap(0);
  }
}

export function installInput(canvas) {
  const toTile = (ev) => {
    const rect = canvas.getBoundingClientRect();
    const px = (ev.clientX - rect.left) * (1280 / rect.width);
    const py = (ev.clientY - rect.top) * (720 / rect.height);
    return {
      x: Math.floor((px - OX) / TILE), y: Math.floor((py - OY) / TILE),
    };
  };
  canvas.addEventListener('mousemove', (ev) => {
    const { x, y } = toTile(ev);
    if (x >= 0 && y >= 0 && x < COLS && y < ROWS) {
      S.cursor = { x, y };
      updateForecast();
    }
  });
  canvas.addEventListener('click', (ev) => {
    if (S.screen !== 'battle') { advanceScreen(); return; }
    const { x, y } = toTile(ev);
    if (x >= 0 && y >= 0 && x < COLS && y < ROWS) {
      S.cursor = { x, y };
      confirmTile(x, y);
    }
  });
  window.addEventListener('keydown', (ev) => {
    const k = ev.key.toLowerCase();
    if (k === 'h') { S.help = !S.help; return; }
    if (k === 'm') { S.muted = !S.muted; return; }
    if (S.screen !== 'battle') {
      if (k === 'enter' || k === ' ') advanceScreen();
      return;
    }
    const moves = { arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1], arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0] };
    if (moves[k]) {
      ev.preventDefault();
      S.cursor.x = Math.max(0, Math.min(COLS - 1, S.cursor.x + moves[k][0]));
      S.cursor.y = Math.max(0, Math.min(ROWS - 1, S.cursor.y + moves[k][1]));
      updateForecast();
    } else if (k === 'enter' || k === ' ') {
      ev.preventDefault();
      confirmTile(S.cursor.x, S.cursor.y);
    } else if (k === 'escape') deselect();
    else if (k === 'e' && S.phase === 'player') endTurn();
    else if (k === 'tab') {
      ev.preventDefault();
      const ready = living('player').filter(u => !u.acted);
      if (ready.length) {
        const next = ready[(ready.indexOf(S.selected) + 1) % ready.length];
        S.cursor = { x: next.x, y: next.y };
        select(next);
      }
    }
  });
}
