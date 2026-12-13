// Orders: mouse and keyboard driving the same selection state machine.
// Select a guard -> blue tiles show where it may walk -> walk (Esc takes
// the walk back) -> strike a red-ringed foe or mend a green-ringed ally,
// or click the guard again to wait. Hovering a target fills the forecast.

import { COLS, ROWS, tileAt } from './terrain-and-maps.js';
import {
  S, unitAt, living, reachableTiles, targetsFrom, forecast,
  resolveAttack, resolveHeal, checkEnd, startPhase, startMap, logLine,
} from './battle-state.js';
import { OX, OY, TILE, spawnParticles } from './render-board.js';
import { sfx } from './audio-synth.js';

// Turn combat events into particles, floating numbers and sound.
export function applyEvents(events) {
  for (const e of events) {
    if (e.type === 'hit') {
      spawnParticles(e.unit.x, e.unit.y, e.crit ? '#ffd970' : '#ff7a50', e.crit ? 30 : 16);
      S.floaters.push({
        x: e.unit.x, y: e.unit.y, text: e.text,
        color: e.crit ? '#ffd970' : '#ffb59a', t: 60,
      });
      if (e.crit) {
        sfx.crit();
        S.shake = 7;
      } else {
        sfx.hit();
      }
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

export function updateForecast() {
  S.forecast = null;
  if (!S.selected) return;
  const hovered = unitAt(S.cursor.x, S.cursor.y);
  if (hovered && hovered.side === 'enemy' && S.targets.includes(hovered)) {
    S.forecast = {
      ...forecast(S.selected, hovered, S.selected.movedTiles || 0),
      defender: hovered,
    };
  }
}

function refreshTargets() {
  if (!S.selected) {
    S.targets = [];
    S.forecast = null;
    return;
  }
  const { foes, allies } = targetsFrom(S.selected);
  S.targets = [...foes, ...allies];
  updateForecast();
}

function select(unit) {
  S.selected = unit;
  S.reachable = unit.moved
    ? new Map([[`${unit.x},${unit.y}`, 0]])
    : reachableTiles(unit).dist;
  refreshTargets();
  sfx.select();
}

function deselect() {
  S.selected = null;
  S.reachable = new Map();
  S.targets = [];
  S.forecast = null;
}

export function endTurn() {
  deselect();
  sfx.turn();
  startPhase('enemy');
}

// After a guard spends its action: settle the map, or hand over when
// every guard has acted.
function afterAction() {
  deselect();
  if (checkEnd()) {
    sfx.bell();
    return;
  }
  if (living('player').every((u) => u.acted)) endTurn();
}

function confirmTile(x, y) {
  if (S.screen !== 'battle' || S.phase !== 'player') return;
  const clicked = unitAt(x, y);
  const sel = S.selected;

  if (sel) {
    // Strike or mend a ringed target.
    if (clicked && S.targets.includes(clicked)) {
      const events = clicked.side === 'enemy'
        ? resolveAttack(sel, clicked, sel.movedTiles || 0)
        : resolveHeal(sel, clicked);
      applyEvents(events);
      afterAction();
      return;
    }
    // Walk to a blue tile, remembering where we came from for undo.
    const key = `${x},${y}`;
    if (!sel.moved && S.reachable.has(key) && (x !== sel.x || y !== sel.y)) {
      sel.beforeMove = { x: sel.x, y: sel.y };
      sel.movedTiles = S.reachable.get(key);
      sel.x = x;
      sel.y = y;
      sel.moved = true;
      S.reachable = new Map([[key, 0]]);
      refreshTargets();
      sfx.move();
      if (tileAt(S.tiles, sel.x, sel.y) === 'bell') {
        logLine(`${sel.name} seizes the Ninth Bell — hold it through the host phase!`);
        sfx.bell();
      }
      if (checkEnd()) {
        sfx.bell();
        return;
      }
      if (S.targets.length === 0) {
        sel.acted = true;
        afterAction();
      }
      return;
    }
    // Clicking the selected guard again: hold position, action spent.
    if (clicked === sel) {
      sel.acted = true;
      logLine(`${sel.name} holds position.`);
      afterAction();
      return;
    }
  }

  if (clicked && clicked.side === 'player' && !clicked.acted) select(clicked);
  else deselect();
}

// Esc: take back an un-acted move, otherwise just drop the selection.
function cancel() {
  const sel = S.selected;
  if (sel && sel.moved && !sel.acted && sel.beforeMove) {
    sel.x = sel.beforeMove.x;
    sel.y = sel.beforeMove.y;
    sel.moved = false;
    sel.movedTiles = 0;
    sel.beforeMove = null;
    S.reachable = reachableTiles(sel).dist;
    refreshTargets();
    sfx.move();
    return;
  }
  deselect();
}

function advanceScreen() {
  if (S.screen === 'title') {
    S.levels = {};
    S.kills = 0;
    startMap(0);
    sfx.bell();
  } else if (S.screen === 'roster') {
    startMap(S.mapIndex + 1);
  } else if (S.screen === 'victory' || S.screen === 'defeat') {
    S.levels = {};
    S.kills = 0;
    startMap(0);
  }
}

const CURSOR_KEYS = {
  arrowup: [0, -1], w: [0, -1],
  arrowdown: [0, 1], s: [0, 1],
  arrowleft: [-1, 0], a: [-1, 0],
  arrowright: [1, 0], d: [1, 0],
};

export function installInput(canvas) {
  const tileFromEvent = (ev) => {
    const rect = canvas.getBoundingClientRect();
    const px = (ev.clientX - rect.left) * (1280 / rect.width);
    const py = (ev.clientY - rect.top) * (720 / rect.height);
    return {
      x: Math.floor((px - OX) / TILE),
      y: Math.floor((py - OY) / TILE),
    };
  };
  const onBoard = ({ x, y }) => x >= 0 && y >= 0 && x < COLS && y < ROWS;

  canvas.addEventListener('mousemove', (ev) => {
    const tile = tileFromEvent(ev);
    if (onBoard(tile)) {
      S.cursor = tile;
      updateForecast();
    }
  });

  canvas.addEventListener('click', (ev) => {
    if (S.screen !== 'battle') {
      advanceScreen();
      return;
    }
    const tile = tileFromEvent(ev);
    if (onBoard(tile)) {
      S.cursor = tile;
      confirmTile(tile.x, tile.y);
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
    if (CURSOR_KEYS[k]) {
      ev.preventDefault();
      const [dx, dy] = CURSOR_KEYS[k];
      S.cursor = {
        x: Math.max(0, Math.min(COLS - 1, S.cursor.x + dx)),
        y: Math.max(0, Math.min(ROWS - 1, S.cursor.y + dy)),
      };
      updateForecast();
    } else if (k === 'enter' || k === ' ') {
      ev.preventDefault();
      confirmTile(S.cursor.x, S.cursor.y);
    } else if (k === 'escape') {
      cancel();
    } else if (k === 'e' && S.phase === 'player') {
      endTurn();
    } else if (k === 'tab') {
      ev.preventDefault();
      const ready = living('player').filter((u) => !u.acted);
      if (ready.length) {
        const next = ready[(ready.indexOf(S.selected) + 1) % ready.length];
        S.cursor = { x: next.x, y: next.y };
        select(next);
      }
    }
  });
}
