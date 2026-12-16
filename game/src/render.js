// Twin Atlas, drawn. The pictures own the screen: two panels of
// 612x576 with a narrow spine between them, a slim bar on top for the
// counter and the chain lanterns, and a strip along the bottom that
// prints the whole atlas so the scale is visible in every frame.

import { INK, WORLDS, LEVELS_PER_WORLD, totalDifferences } from './themes.js';
import {
  PANEL_W, PANEL_H, twinObjects, remaining, CHAIN_WINDOW, generateLevel,
} from './engine.js';
import { drawBackdrop, drawObject } from './art.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const PANEL_Y = 72;
export const PANEL_X = [12, 656];

const CORAL = '#ff3860';
const NAVY = '#1d2440';
const GOLD = '#ffd166';
const PAPER = '#fdf6e9';

// Miniature scenes for the atlas cards, generated once at load.
const cardScenes = WORLDS.map((_, wi) => generateLevel(wi * LEVELS_PER_WORLD));

function setFont(ctx, px, weight) {
  ctx.font = `${weight} ${px}px system-ui, "Segoe UI", Roboto, sans-serif`;
}
function label(ctx, str, x, y, px, colour, align = 'center', weight = 800) {
  setFont(ctx, px, weight);
  ctx.fillStyle = colour;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}
function capsule(ctx, x, y, w, h, fill) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h / 2);
  ctx.fillStyle = fill;
  ctx.fill();
}
function disc(ctx, x, y, r, fill, stroke, strokeWidth) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.lineWidth = strokeWidth || 3;
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
}

// Where a difference sits on a given side: a moved object has two
// homes, an extra only exists in the twin, everything else is fixed.
function diffSpot(game, diff, side) {
  const original = game.lv.objects[diff.objectId];
  if (diff.type === 'move') {
    return side === 0
      ? { x: original.x, y: original.y }
      : { x: original.x + diff.dx, y: original.y + diff.dy };
  }
  return { x: diff.x, y: diff.y };
}

function paintScene(ctx, game, side) {
  const world = game.lv.world;
  drawBackdrop(ctx, world, PANEL_W, PANEL_H);
  const cast = side === 0 ? game.lv.objects : twinObjects(game.lv);
  const backToFront = [...cast].sort((a, b) => a.y - b.y);
  for (const obj of backToFront) drawObject(ctx, obj);
}

function paintRings(ctx, game, side) {
  for (const diff of game.lv.diffs) {
    const found = game.found.has(diff.id);
    const revealed = game.screen === 'lost' && !found;
    if (!found && !revealed) continue;
    const { x, y } = diffSpot(game, diff, side);
    const colour = revealed ? '#4361ee' : CORAL;
    ctx.beginPath();
    ctx.arc(x, y, 50, 0, Math.PI * 2);
    ctx.lineWidth = 11;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, 50, 0, Math.PI * 2);
    ctx.lineWidth = 7;
    ctx.strokeStyle = colour;
    ctx.stroke();
    const badgeX = x + 36;
    const badgeY = y - 36;
    disc(ctx, badgeX, badgeY, 15, colour, '#ffffff', 3);
    label(ctx, revealed ? '!' : '✓', badgeX, badgeY + 1, 19, '#ffffff');
  }
}

function paintPanel(ctx, game, side) {
  const x0 = PANEL_X[side];
  const world = game.lv.world;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x0, PANEL_Y, PANEL_W, PANEL_H, 18);
  ctx.clip();
  ctx.translate(x0, PANEL_Y);
  paintScene(ctx, game, side);
  paintRings(ctx, game, side);

  if (game.hintT > 0 && game.hintId !== null) {
    const target = game.lv.diffs[game.hintId];
    const radius = 52 + Math.sin(game.hintT * 9) * 8;
    ctx.beginPath();
    ctx.arc(target.x, target.y, radius, 0, Math.PI * 2);
    ctx.lineWidth = 6;
    ctx.strokeStyle = GOLD;
    ctx.stroke();
  }
  if (game.wrongT > 0 && game.wrongMark && game.wrongMark.panel === side) {
    const { x, y } = game.wrongMark;
    ctx.lineWidth = 8;
    ctx.strokeStyle = INK;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 18, y - 18);
    ctx.lineTo(x + 18, y + 18);
    ctx.moveTo(x + 18, y - 18);
    ctx.lineTo(x - 18, y + 18);
    ctx.stroke();
  }
  if (game.reticleOn && game.reticle.panel === side && game.screen === 'play') {
    const { x, y } = game.reticle;
    for (const [width, colour] of [[4, INK], [2, '#ffffff']]) {
      ctx.beginPath();
      ctx.arc(x, y, 30, 0, Math.PI * 2);
      ctx.lineWidth = width;
      ctx.strokeStyle = colour;
      ctx.stroke();
    }
  }
  ctx.restore();

  ctx.beginPath();
  ctx.roundRect(x0, PANEL_Y, PANEL_W, PANEL_H, 18);
  ctx.lineWidth = 7;
  ctx.strokeStyle = world.frame;
  ctx.stroke();
  capsule(ctx, x0 + 18, PANEL_Y - 16, 168, 34, world.frame);
  label(ctx, side === 0 ? 'THE PICTURE' : 'ITS TWIN', x0 + 102, PANEL_Y + 2, 17, '#ffffff');
}

function paintLens(ctx, game) {
  if (!game.lens || game.screen !== 'play') return;
  const { panel, x, y } = game.lens;
  const centreX = PANEL_X[panel] + x;
  const centreY = PANEL_Y + y;
  const radius = 96;
  const zoom = 1.7;
  ctx.save();
  ctx.beginPath();
  ctx.arc(centreX, centreY, radius, 0, Math.PI * 2);
  ctx.clip();
  ctx.translate(centreX, centreY);
  ctx.scale(zoom, zoom);
  ctx.translate(-x, -y);
  paintScene(ctx, game, panel);
  paintRings(ctx, game, panel);
  ctx.restore();
  ctx.beginPath();
  ctx.arc(centreX, centreY, radius, 0, Math.PI * 2);
  ctx.lineWidth = 8;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(centreX, centreY, radius - 6, 0, Math.PI * 2);
  ctx.lineWidth = 3;
  ctx.strokeStyle = GOLD;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(centreX + radius * 0.7, centreY + radius * 0.7);
  ctx.lineTo(centreX + radius * 1.12, centreY + radius * 1.12);
  ctx.lineWidth = 17;
  ctx.lineCap = 'round';
  ctx.strokeStyle = INK;
  ctx.stroke();
}

function clockText(seconds) {
  const whole = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(whole / 60);
  const rest = String(whole % 60).padStart(2, '0');
  return `${minutes}:${rest}`;
}

function paintTopBar(ctx, game) {
  const world = game.lv.world;
  ctx.fillStyle = NAVY;
  ctx.fillRect(0, 0, VIEW_W, 60);
  ctx.fillStyle = world.accent;
  ctx.fillRect(0, 60, VIEW_W, 4);

  label(ctx, 'TWIN ATLAS', 24, 22, 27, '#ffffff', 'left', 900);
  label(ctx, `${world.name} · LEVEL ${game.level + 1} OF 30`, 24, 47, 14, GOLD, 'left', 700);

  // The counter of what is left: the biggest number on the screen.
  disc(ctx, 640, 31, 29, CORAL, '#ffffff', 4);
  label(ctx, String(remaining(game)), 640, 25, 34, '#ffffff', 'center', 900);
  label(ctx, 'LEFT', 640, 47, 10, '#ffffff', 'center', 900);

  if (game.messageT > 0 && game.message) {
    label(ctx, game.message, 596, 31, 20, GOLD, 'right', 900);
  } else {
    label(ctx, `${game.found.size} OF ${game.lv.need} FOUND`, 596, 31, 18, '#c9d4ff', 'right');
  }

  // Chain lanterns: one lights per fast find, up to four.
  for (let i = 0; i < 4; i++) {
    const lit = i < game.chain;
    disc(ctx, 692 + i * 32, 22, 12, lit ? GOLD : '#3a4266',
      lit ? '#ffffff' : '#565f8a', 3);
  }
  label(ctx, game.chain > 1 ? `CHAIN x${game.chain}` : 'CHAIN FINDS FAST',
    692, 47, 14, game.chain > 1 ? GOLD : '#8b95c4', 'left');
  if (game.chainT > 0) {
    capsule(ctx, 692, 54, 110 * (game.chainT / CHAIN_WINDOW), 5, GOLD);
  }

  const urgent = game.timeLeft < 30 && game.screen === 'play';
  label(ctx, clockText(game.timeLeft), 1046, 24, 32,
    urgent ? '#ff6b8a' : '#ffffff', 'center', 900);
  label(ctx, 'TIME', 1046, 48, 11, '#8b95c4');
  label(ctx, String(game.score), 1176, 24, 32, '#ffffff', 'center', 900);
  label(ctx, 'SCORE', 1176, 48, 11, '#8b95c4');
}

const FOOTER_NAMES = ['PASAR PAGI', 'HARBOUR', 'KITCHEN', 'GLASSHOUSE', 'STATION', 'FARM'];

function paintBottomStrip(ctx, game) {
  ctx.fillStyle = NAVY;
  ctx.fillRect(0, 656, VIEW_W, 64);
  WORLDS.forEach((world, wi) => {
    const x = 30 + wi * 176;
    const here = Math.floor(game.level / LEVELS_PER_WORLD) === wi;
    if (here) capsule(ctx, x - 10, 660, 166, 56, 'rgba(255,209,102,0.16)');
    label(ctx, FOOTER_NAMES[wi], x, 674, 13, here ? GOLD : '#aeb8e8', 'left');
    for (let i = 0; i < LEVELS_PER_WORLD; i++) {
      const level = wi * LEVELS_PER_WORLD + i;
      const stars = game.progress[level] || 0;
      const fill = stars ? GOLD : level === game.level ? CORAL : '#3a4266';
      disc(ctx, x + 11 + i * 30, 698, 11, fill);
      label(ctx, stars ? '★' : String(level + 1), x + 11 + i * 30, 699, 12,
        stars ? '#7a4d00' : '#ffffff');
    }
  });
  label(ctx, 'HINT (H)', 1152, 674, 14, '#ffffff');
  for (let i = 0; i < 3; i++) {
    const ready = i < game.hintsLeft;
    disc(ctx, 1124 + i * 30, 698, 11, ready ? GOLD : '#3a4266');
    label(ctx, '?', 1124 + i * 30, 699, 13, ready ? '#7a4d00' : '#8b95c4');
  }
}

function paintSpine(ctx, game) {
  label(ctx, 'vs', 640, 118, 22, '#8b95c4', 'center', 900);
  for (let i = 0; i < 4; i++) {
    const lit = i < game.chain;
    const y = 196 + i * 118;
    disc(ctx, 640, y, 15, lit ? GOLD : '#d8d2c4', lit ? '#e4572e' : '#b8b2a4', 3);
    if (lit) label(ctx, '✦', 640, y + 1, 16, '#e4572e');
  }
}

function paintCard(ctx, title, lines, accent) {
  ctx.fillStyle = 'rgba(20,25,48,0.78)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  capsule(ctx, 340, 190, 600, 330, PAPER);
  ctx.beginPath();
  ctx.roundRect(340, 190, 600, 330, 24);
  ctx.lineWidth = 6;
  ctx.strokeStyle = accent;
  ctx.stroke();
  label(ctx, title, 640, 258, 52, INK, 'center', 900);
  lines.forEach((line, i) => {
    label(ctx, line, 640, 330 + i * 44, 24, '#46506e', 'center', 700);
  });
}

export function drawAtlas(ctx, game) {
  ctx.fillStyle = NAVY;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  label(ctx, 'TWIN ATLAS', 640, 42, 46, '#ffffff', 'center', 900);
  label(ctx,
    `Every picture is hiding its twin's mistakes. 6 worlds · 30 levels · ${totalDifferences()} differences.`,
    640, 80, 20, GOLD, 'center', 700);
  const earned = Object.values(game.progress).reduce((sum, n) => sum + n, 0);
  label(ctx, `★ ${earned} of 90   ·   click a level, or press ENTER to play`,
    640, 108, 18, '#aeb8e8');

  WORLDS.forEach((world, wi) => {
    const x = 36 + (wi % 3) * 412;
    const y = 128 + Math.floor(wi / 3) * 272;
    const here = Math.floor(game.level / LEVELS_PER_WORLD) === wi;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, 388, 252, 18);
    ctx.clip();
    ctx.translate(x, y - 14);
    const scale = 388 / PANEL_W;
    ctx.scale(scale, scale);
    drawBackdrop(ctx, world, PANEL_W, PANEL_H);
    const cast = [...cardScenes[wi].objects].sort((a, b) => a.y - b.y);
    for (const obj of cast) drawObject(ctx, obj);
    ctx.restore();

    ctx.beginPath();
    ctx.roundRect(x, y, 388, 252, 18);
    ctx.lineWidth = here ? 8 : 5;
    ctx.strokeStyle = here ? GOLD : world.accent;
    ctx.stroke();
    ctx.fillStyle = PAPER;
    ctx.fillRect(x + 4, y + 180, 380, 68);
    label(ctx, world.name, x + 18, y + 200, 20, INK, 'left', 900);
    label(ctx, world.sub, x + 18, y + 226, 15, '#6b7699', 'left', 600);
    for (let i = 0; i < LEVELS_PER_WORLD; i++) {
      const level = wi * LEVELS_PER_WORLD + i;
      const stars = game.progress[level] || 0;
      const cx = x + 248 + i * 29;
      const fill = stars ? GOLD : level === game.level ? CORAL : '#e4e0d2';
      disc(ctx, cx, y + 224, 12, fill, world.accent, 2);
      label(ctx, stars ? '★' : String(level + 1), cx, y + 225, 12,
        stars ? '#7a4d00' : level === game.level ? '#ffffff' : INK);
    }
    if (here) {
      capsule(ctx, x + 196, y + 132, 176, 40, CORAL);
      label(ctx, `▶ PLAY LEVEL ${game.level + 1}`, x + 284, y + 153, 17, '#ffffff', 'center', 900);
    }
  });
}

export function draw(ctx, game) {
  ctx.fillStyle = '#efe9dc';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  if (game.screen === 'atlas') {
    drawAtlas(ctx, game);
    return;
  }
  paintPanel(ctx, game, 0);
  paintPanel(ctx, game, 1);
  paintSpine(ctx, game);
  paintLens(ctx, game);
  paintTopBar(ctx, game);
  paintBottomStrip(ctx, game);

  if (game.screen === 'won') {
    const stars = '★'.repeat(game.stars) + '☆'.repeat(3 - game.stars);
    paintCard(ctx, 'PICTURE SOLVED!', [
      stars,
      `${game.lv.need} differences · best chain x${Math.max(1, game.bestChain)} · ${game.mistakes} wrong clicks`,
      `time bonus +${game.timeBonus || 0}   ·   score ${game.score}`,
      game.level < 29 ? 'ENTER — next picture      A — atlas' : 'The atlas is complete!  A — atlas',
    ], '#e9c46a');
    label(ctx, stars, 640, 330, 44, '#e9a13b');
  } else if (game.screen === 'lost') {
    // A banner along the bottom, so the blue reveal rings stay visible.
    capsule(ctx, 290, 564, 700, 72, 'rgba(29,36,64,0.94)');
    label(ctx,
      `TIME UP — you found ${game.found.size} of ${game.lv.need}. Blue rings = what the twin hid.`,
      640, 588, 20, '#ffffff');
    label(ctx, 'ENTER — try this picture again      A — atlas', 640, 614, 17, GOLD);
  } else if (game.screen === 'paused') {
    ctx.fillStyle = 'rgba(29,36,64,0.92)';
    ctx.fillRect(PANEL_X[0], PANEL_Y, PANEL_W, PANEL_H);
    ctx.fillRect(PANEL_X[1], PANEL_Y, PANEL_W, PANEL_H);
    paintCard(ctx, 'PAUSED', [
      'The twins are covered. No peeking.',
      'P or ENTER — keep looking',
      'Click a difference in either picture.',
      'Chain finds within 9 seconds to multiply points.',
    ], '#2a9d8f');
  }
}
