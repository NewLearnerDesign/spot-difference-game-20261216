// Twin Atlas — entry point. Mouse and keyboard both play the whole game:
// click either picture, or move the reticle with arrows and press ENTER.

import {
  createGame, spot, useHint, tick, nextLevel, gotoLevel, PANEL_W, PANEL_H,
} from './engine.js';
import { draw, VIEW_W, VIEW_H, PANEL_X, PANEL_Y } from './render.js';
import { applyShot } from './shots.js';
import { sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const params = new URLSearchParams(location.search);
const shot = Number(params.get('shot') || 0);

function loadProgress() {
  try { return JSON.parse(localStorage.getItem('twin-atlas-progress') || '{}'); }
  catch { return {}; }
}
function saveProgress(game) {
  try { localStorage.setItem('twin-atlas-progress', JSON.stringify(game.progress)); }
  catch { /* private mode: progress simply does not persist */ }
}

let game;
if (shot >= 1 && shot <= 4) {
  game = applyShot(shot);
} else {
  const startLevel = Math.max(0, Math.min(29, (Number(params.get('level')) || 1) - 1));
  game = createGame(startLevel);
  game.progress = loadProgress();
  if (!params.has('level')) game.screen = 'atlas';
}

function panelAt(mx, my) {
  for (let side = 0; side < 2; side++) {
    const x = mx - PANEL_X[side];
    const y = my - PANEL_Y;
    if (x >= 0 && x <= PANEL_W && y >= 0 && y <= PANEL_H) return { panel: side, x, y };
  }
  return null;
}
function toView(ev) {
  const r = canvas.getBoundingClientRect();
  return {
    x: (ev.clientX - r.left) * (VIEW_W / r.width),
    y: (ev.clientY - r.top) * (VIEW_H / r.height),
  };
}

function doSpot(x, y, panel) {
  const before = game.screen;
  const res = spot(game, x, y);
  if (res.result === 'found') {
    if (!game.muted) sfx.found(res.chain);
    if (game.screen === 'won') { saveProgress(game); if (!game.muted) sfx.won(); }
  } else if (res.result === 'wrong') {
    game.wrongMark = { x, y, panel };
    if (!game.muted) sfx.wrong();
    if (before === 'play' && game.screen === 'lost' && !game.muted) sfx.lost();
  }
}

canvas.addEventListener('pointermove', (ev) => {
  const p = toView(ev);
  const hit = panelAt(p.x, p.y);
  game.lens = hit && game.screen === 'play' ? hit : null;
  if (hit) game.reticle = { ...hit };
});
canvas.addEventListener('pointerleave', () => { game.lens = null; });

canvas.addEventListener('click', (ev) => {
  if (shot) return; // screenshot states are for looking, not playing
  const p = toView(ev);
  if (game.screen === 'atlas') {
    // world cards: 3 across, 2 down; level pips along each card foot
    for (let wi = 0; wi < 6; wi++) {
      const x = 36 + (wi % 3) * 412;
      const y = 128 + Math.floor(wi / 3) * 272;
      if (p.x >= x && p.x <= x + 388 && p.y >= y && p.y <= y + 252) {
        // the PLAY pill on the current world's card plays the current level
        if (wi === Math.floor(game.level / 5)
          && p.x >= x + 196 && p.x <= x + 372 && p.y >= y + 132 && p.y <= y + 172) {
          game = gotoLevel(game, game.level);
          return;
        }
        let level = wi * 5;
        for (let i = 0; i < 5; i++) {
          if (Math.hypot(p.x - (x + 248 + i * 29), p.y - (y + 224)) < 20) level = wi * 5 + i;
        }
        game = gotoLevel(game, level);
        return;
      }
    }
    return;
  }
  if (game.screen === 'won' || game.screen === 'lost') { advance(); return; }
  if (game.screen === 'paused') { game.screen = 'play'; return; }
  // hint button in the footer
  if (p.x > 1080 && p.y > 656) { doHint(); return; }
  const hit = panelAt(p.x, p.y);
  if (hit) doSpot(hit.x, hit.y, hit.panel);
});

function doHint() {
  const d = useHint(game);
  if (d && !game.muted) sfx.hint();
}
function advance() {
  if (game.screen === 'won' && game.level >= 29) { game.screen = 'atlas'; saveProgress(game); }
  else if (game.screen === 'won') game = nextLevel(game);
  else if (game.screen === 'lost') game = gotoLevel(game, game.level);
}

window.addEventListener('keydown', (ev) => {
  if (shot) return;
  const key = ev.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) ev.preventDefault();
  game.reticleOn = true;
  const step = ev.shiftKey ? 48 : 22;
  if (key === 'arrowleft') game.reticle.x = Math.max(20, game.reticle.x - step);
  else if (key === 'arrowright') game.reticle.x = Math.min(PANEL_W - 20, game.reticle.x + step);
  else if (key === 'arrowup') game.reticle.y = Math.max(20, game.reticle.y - step);
  else if (key === 'arrowdown') game.reticle.y = Math.min(PANEL_H - 20, game.reticle.y + step);
  else if (key === 'tab') { ev.preventDefault(); game.reticle.panel = 1 - game.reticle.panel; }
  else if (key === 'enter' || key === ' ') {
    if (game.screen === 'atlas') game = gotoLevel(game, game.level);
    else if (game.screen === 'won' || game.screen === 'lost') advance();
    else if (game.screen === 'paused') game.screen = 'play';
    else doSpot(game.reticle.x, game.reticle.y, game.reticle.panel);
  } else if (key === 'h') doHint();
  else if (key === 'p' || key === 'escape') {
    if (game.screen === 'play') game.screen = 'paused';
    else if (game.screen === 'paused') game.screen = 'play';
  } else if (key === 'a') {
    if (game.screen !== 'atlas') { game.screen = 'atlas'; saveProgress(game); }
  } else if (key === 'm') game.muted = !game.muted;
  else if (key === 'n' && game.screen === 'won') advance();
});

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) {
    const before = game.screen;
    tick(game, dt);
    if (before === 'play' && game.screen === 'lost' && !game.muted) sfx.lost();
  }
  draw(ctx, game);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
