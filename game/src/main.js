// Wiring: canvas, pointer, keyboard, saved stars, and the frame
// loop. All rules live in engine.js; this file only translates
// between the browser and the game state.

import {
  createGame,
  spot,
  useHint,
  tick,
  nextLevel,
  gotoLevel,
  PANEL_W,
  PANEL_H,
} from './engine.js';
import { draw, VIEW_W, VIEW_H, PANEL_X, PANEL_Y } from './render.js';
import { applyShot } from './shots.js';
import { sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const query = new URLSearchParams(location.search);
const shotNumber = Number(query.get('shot') || 0);
const STORAGE_KEY = 'twin-atlas-progress';

function readSavedStars() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
  } catch {
    return {};
  }
}

function saveStars(game) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(game.progress));
  } catch {
    // Private browsing: stars simply do not persist between visits.
  }
}

function openingGame() {
  if (shotNumber >= 1 && shotNumber <= 4) return applyShot(shotNumber);
  const asked = Number(query.get('level')) || 1;
  const startLevel = Math.max(0, Math.min(29, asked - 1));
  const game = createGame(startLevel);
  game.progress = readSavedStars();
  if (!query.has('level')) game.screen = 'atlas';
  return game;
}

let game = openingGame();

// Which panel (if any) a view-space point falls in, and where.
function panelHit(viewX, viewY) {
  for (let side = 0; side < 2; side++) {
    const localX = viewX - PANEL_X[side];
    const localY = viewY - PANEL_Y;
    const inside = localX >= 0 && localX <= PANEL_W
      && localY >= 0 && localY <= PANEL_H;
    if (inside) return { panel: side, x: localX, y: localY };
  }
  return null;
}

function viewPoint(event) {
  const box = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - box.left) * (VIEW_W / box.width),
    y: (event.clientY - box.top) * (VIEW_H / box.height),
  };
}

function playSound(name, arg) {
  if (!game.muted) sfx[name](arg);
}

function attemptSpot(x, y, panel) {
  const screenBefore = game.screen;
  const outcome = spot(game, x, y);
  if (outcome.result === 'found') {
    playSound('found', outcome.chain);
    if (game.screen === 'won') {
      saveStars(game);
      playSound('won');
    }
  } else if (outcome.result === 'wrong') {
    game.wrongMark = { x, y, panel };
    playSound('wrong');
    if (screenBefore === 'play' && game.screen === 'lost') playSound('lost');
  }
}

function attemptHint() {
  if (useHint(game)) playSound('hint');
}

function moveOn() {
  if (game.screen === 'won' && game.level >= 29) {
    game.screen = 'atlas';
    saveStars(game);
  } else if (game.screen === 'won') {
    game = nextLevel(game);
  } else if (game.screen === 'lost') {
    game = gotoLevel(game, game.level);
  }
}

// Atlas cards: three across, two down, level pips along each foot,
// and a PLAY pill on the current world's card.
function atlasClick(point) {
  for (let wi = 0; wi < 6; wi++) {
    const cardX = 36 + (wi % 3) * 412;
    const cardY = 128 + Math.floor(wi / 3) * 272;
    const onCard = point.x >= cardX && point.x <= cardX + 388
      && point.y >= cardY && point.y <= cardY + 252;
    if (!onCard) continue;
    const onPlayPill = wi === Math.floor(game.level / 5)
      && point.x >= cardX + 196 && point.x <= cardX + 372
      && point.y >= cardY + 132 && point.y <= cardY + 172;
    if (onPlayPill) {
      game = gotoLevel(game, game.level);
      return;
    }
    let chosen = wi * 5;
    for (let i = 0; i < 5; i++) {
      const pipX = cardX + 248 + i * 29;
      const pipY = cardY + 224;
      if (Math.hypot(point.x - pipX, point.y - pipY) < 20) {
        chosen = wi * 5 + i;
      }
    }
    game = gotoLevel(game, chosen);
    return;
  }
}

canvas.addEventListener('pointermove', (event) => {
  const point = viewPoint(event);
  const hit = panelHit(point.x, point.y);
  game.lens = hit && game.screen === 'play' ? hit : null;
  if (hit) game.reticle = { ...hit };
});
canvas.addEventListener('pointerleave', () => {
  game.lens = null;
});

canvas.addEventListener('click', (event) => {
  if (shotNumber) return;
  const point = viewPoint(event);
  if (game.screen === 'atlas') {
    atlasClick(point);
  } else if (game.screen === 'won' || game.screen === 'lost') {
    moveOn();
  } else if (game.screen === 'paused') {
    game.screen = 'play';
  } else if (point.x > 1080 && point.y > 656) {
    attemptHint();
  } else {
    const hit = panelHit(point.x, point.y);
    if (hit) attemptSpot(hit.x, hit.y, hit.panel);
  }
});

const ARROW_KEYS = ['arrowup', 'arrowdown', 'arrowleft', 'arrowright'];

function confirmKey() {
  if (game.screen === 'atlas') {
    game = gotoLevel(game, game.level);
  } else if (game.screen === 'won' || game.screen === 'lost') {
    moveOn();
  } else if (game.screen === 'paused') {
    game.screen = 'play';
  } else {
    attemptSpot(game.reticle.x, game.reticle.y, game.reticle.panel);
  }
}

function moveReticle(key, bigStep) {
  const step = bigStep ? 48 : 22;
  if (key === 'arrowleft') {
    game.reticle.x = Math.max(20, game.reticle.x - step);
  } else if (key === 'arrowright') {
    game.reticle.x = Math.min(PANEL_W - 20, game.reticle.x + step);
  } else if (key === 'arrowup') {
    game.reticle.y = Math.max(20, game.reticle.y - step);
  } else if (key === 'arrowdown') {
    game.reticle.y = Math.min(PANEL_H - 20, game.reticle.y + step);
  }
}

window.addEventListener('keydown', (event) => {
  if (shotNumber) return;
  const key = event.key.toLowerCase();
  if (ARROW_KEYS.includes(key) || key === ' ') event.preventDefault();
  game.reticleOn = true;
  if (ARROW_KEYS.includes(key)) {
    moveReticle(key, event.shiftKey);
  } else if (key === 'tab') {
    event.preventDefault();
    game.reticle.panel = 1 - game.reticle.panel;
  } else if (key === 'enter' || key === ' ') {
    confirmKey();
  } else if (key === 'h') {
    attemptHint();
  } else if (key === 'p' || key === 'escape') {
    if (game.screen === 'play') game.screen = 'paused';
    else if (game.screen === 'paused') game.screen = 'play';
  } else if (key === 'a') {
    if (game.screen !== 'atlas') {
      game.screen = 'atlas';
      saveStars(game);
    }
  } else if (key === 'm') {
    game.muted = !game.muted;
  } else if (key === 'n' && game.screen === 'won') {
    moveOn();
  }
});

let previousFrameAt = performance.now();
function frame(now) {
  const elapsed = Math.min(0.05, (now - previousFrameAt) / 1000);
  previousFrameAt = now;
  if (!shotNumber) {
    const screenBefore = game.screen;
    tick(game, elapsed);
    if (screenBefore === 'play' && game.screen === 'lost') playSound('lost');
  }
  draw(ctx, game);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
