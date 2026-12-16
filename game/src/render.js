// Twin Atlas rendering. Hierarchy is deliberate: two big twin panels,
// thick coral rings on finds, and one giant counter of what remains.
// The HUD is a single top bar; nothing floats over the pictures.

import { INK, WORLDS, LEVELS_PER_WORLD, totalDifferences } from './themes.js';
import {
  PANEL_W, PANEL_H, twinObjects, remaining, CHAIN_WINDOW, generateLevel,
} from './engine.js';

const atlasScenes = WORLDS.map((_, wi) => generateLevel(wi * LEVELS_PER_WORLD));
import { drawBackdrop, drawObject } from './art.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const PANEL_Y = 72;
export const PANEL_X = [12, 656]; // 612px panels, 32px spine between
const RING = '#ff3860';

function font(ctx, px, weight = 800) {
  ctx.font = `${weight} ${px}px system-ui, "Segoe UI", Roboto, sans-serif`;
}
function text(ctx, str, x, y, px, colour, align = 'center', weight = 800) {
  font(ctx, px, weight);
  ctx.fillStyle = colour;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}
function pill(ctx, x, y, w, h, fill) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2);
  ctx.fillStyle = fill; ctx.fill();
}

function drawPanel(ctx, game, side) {
  const x0 = PANEL_X[side];
  const world = game.lv.world;
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x0, PANEL_Y, PANEL_W, PANEL_H, 18);
  ctx.clip();
  ctx.translate(x0, PANEL_Y);
  drawBackdrop(ctx, world, PANEL_W, PANEL_H);
  const objects = side === 0 ? game.lv.objects : twinObjects(game.lv);
  // back rows first so lower shelves overlap naturally
  for (const obj of [...objects].sort((a, b) => a.y - b.y)) drawObject(ctx, obj);

  // found rings: thick coral with a white halo, on BOTH panels
  for (const d of game.lv.diffs) {
    const isFound = game.found.has(d.id);
    const reveal = game.screen === 'lost' && !isFound;
    if (!isFound && !reveal) continue;
    const o = game.lv.objects[d.objectId];
    let cx = d.x, cy = d.y;
    if (d.type === 'move') {
      cx = side === 0 ? o.x : o.x + d.dx;
      cy = side === 0 ? o.y : o.y + d.dy;
    }
    if (d.type === 'extra' && side === 0) { cx = d.x; cy = d.y; }
    const r = 50;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.lineWidth = 11; ctx.strokeStyle = '#ffffff'; ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.lineWidth = 7; ctx.strokeStyle = reveal ? '#4361ee' : RING; ctx.stroke();
    // tick badge
    ctx.beginPath(); ctx.arc(cx + r * 0.72, cy - r * 0.72, 15, 0, Math.PI * 2);
    ctx.fillStyle = reveal ? '#4361ee' : RING; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = '#ffffff'; ctx.stroke();
    text(ctx, reveal ? '!' : '✓', cx + r * 0.72, cy - r * 0.7, 19, '#ffffff');
  }

  // hint pulse
  if (game.hintT > 0 && game.hintId !== null) {
    const d = game.lv.diffs[game.hintId];
    const pulse = 52 + Math.sin(game.hintT * 9) * 8;
    ctx.beginPath(); ctx.arc(d.x, d.y, pulse, 0, Math.PI * 2);
    ctx.lineWidth = 6; ctx.strokeStyle = '#ffd166'; ctx.stroke();
  }
  // wrong-click cross (only where clicked)
  if (game.wrongT > 0 && game.wrongMark && game.wrongMark.panel === side) {
    const { x, y } = game.wrongMark;
    ctx.lineWidth = 8; ctx.strokeStyle = '#26304a'; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 18, y - 18); ctx.lineTo(x + 18, y + 18);
    ctx.moveTo(x + 18, y - 18); ctx.lineTo(x - 18, y + 18);
    ctx.stroke();
  }
  // keyboard reticle
  if (game.reticleOn && game.reticle.panel === side && game.screen === 'play') {
    const { x, y } = game.reticle;
    ctx.beginPath(); ctx.arc(x, y, 30, 0, Math.PI * 2);
    ctx.lineWidth = 4; ctx.strokeStyle = '#26304a'; ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, 30, 0, Math.PI * 2);
    ctx.lineWidth = 2; ctx.strokeStyle = '#ffffff'; ctx.stroke();
  }
  ctx.restore();

  // frame + tab label
  ctx.beginPath(); ctx.roundRect(x0, PANEL_Y, PANEL_W, PANEL_H, 18);
  ctx.lineWidth = 7; ctx.strokeStyle = world.frame; ctx.stroke();
  pill(ctx, x0 + 18, PANEL_Y - 16, 168, 34, world.frame);
  text(ctx, side === 0 ? 'THE PICTURE' : 'ITS TWIN', x0 + 102, PANEL_Y + 2, 17, '#ffffff');
}

function drawLens(ctx, game) {
  if (!game.lens || game.screen !== 'play') return;
  const { panel, x, y } = game.lens;
  const x0 = PANEL_X[panel];
  const R = 96, zoom = 1.7;
  ctx.save();
  ctx.beginPath(); ctx.arc(x0 + x, PANEL_Y + y, R, 0, Math.PI * 2); ctx.clip();
  ctx.translate(x0 + x, PANEL_Y + y);
  ctx.scale(zoom, zoom);
  ctx.translate(-x, -y);
  drawBackdrop(ctx, game.lv.world, PANEL_W, PANEL_H);
  const objects = panel === 0 ? game.lv.objects : twinObjects(game.lv);
  for (const obj of [...objects].sort((a, b) => a.y - b.y)) drawObject(ctx, obj);
  ctx.restore();
  ctx.beginPath(); ctx.arc(x0 + x, PANEL_Y + y, R, 0, Math.PI * 2);
  ctx.lineWidth = 8; ctx.strokeStyle = '#26304a'; ctx.stroke();
  ctx.beginPath(); ctx.arc(x0 + x, PANEL_Y + y, R - 6, 0, Math.PI * 2);
  ctx.lineWidth = 3; ctx.strokeStyle = '#ffd166'; ctx.stroke();
  // handle
  ctx.beginPath();
  ctx.moveTo(x0 + x + R * 0.7, PANEL_Y + y + R * 0.7);
  ctx.lineTo(x0 + x + R * 1.12, PANEL_Y + y + R * 1.12);
  ctx.lineWidth = 17; ctx.lineCap = 'round'; ctx.strokeStyle = '#26304a'; ctx.stroke();
}

function drawHud(ctx, game) {
  const world = game.lv.world;
  ctx.fillStyle = '#1d2440';
  ctx.fillRect(0, 0, VIEW_W, 60);
  ctx.fillStyle = world.accent;
  ctx.fillRect(0, 60, VIEW_W, 4);

  text(ctx, 'TWIN ATLAS', 24, 22, 27, '#ffffff', 'left', 900);
  text(ctx, `${world.name} · LEVEL ${game.level + 1} OF 30`, 24, 47, 14, '#ffd166', 'left', 700);

  // THE counter: biggest thing on screen after the pictures
  const left = remaining(game);
  ctx.beginPath(); ctx.arc(640, 31, 29, 0, Math.PI * 2);
  ctx.fillStyle = RING; ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = '#ffffff'; ctx.stroke();
  text(ctx, String(left), 640, 25, 34, '#ffffff', 'center', 900);
  text(ctx, 'LEFT', 640, 47, 10, '#ffffff', 'center', 900);
  if (game.messageT > 0 && game.message) {
    text(ctx, game.message, 596, 31, 20, '#ffd166', 'right', 900);
  } else {
    text(ctx, `${game.found.size} OF ${game.lv.need} FOUND`, 596, 31, 18, '#c9d4ff', 'right', 800);
  }

  // chain meter: the named system, lit lanterns
  for (let i = 0; i < 4; i++) {
    const x = 692 + i * 32;
    ctx.beginPath(); ctx.arc(x, 22, 12, 0, Math.PI * 2);
    ctx.fillStyle = i < game.chain ? '#ffd166' : '#3a4266'; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = i < game.chain ? '#ffffff' : '#565f8a'; ctx.stroke();
  }
  text(ctx, game.chain > 1 ? `CHAIN x${game.chain}` : 'CHAIN FINDS FAST', 692, 47, 14,
    game.chain > 1 ? '#ffd166' : '#8b95c4', 'left', 800);
  if (game.chainT > 0) {
    pill(ctx, 692, 54, 110 * (game.chainT / CHAIN_WINDOW), 5, '#ffd166');
  }

  const mm = Math.floor(Math.max(0, game.timeLeft) / 60);
  const ss = String(Math.floor(Math.max(0, game.timeLeft) % 60)).padStart(2, '0');
  const urgent = game.timeLeft < 30 && game.screen === 'play';
  text(ctx, `${mm}:${ss}`, 1046, 24, 32, urgent ? '#ff6b8a' : '#ffffff', 'center', 900);
  text(ctx, 'TIME', 1046, 48, 11, '#8b95c4');
  text(ctx, String(game.score), 1176, 24, 32, '#ffffff', 'center', 900);
  text(ctx, 'SCORE', 1176, 48, 11, '#8b95c4');
}

function drawFooter(ctx, game) {
  ctx.fillStyle = '#1d2440';
  ctx.fillRect(0, 656, VIEW_W, 64);
  // atlas strip: six worlds, five pips each — the scale, printed
  WORLDS.forEach((world, wi) => {
    const x = 30 + wi * 176;
    const isHere = Math.floor(game.level / LEVELS_PER_WORLD) === wi;
    if (isHere) pill(ctx, x - 10, 660, 166, 56, 'rgba(255,209,102,0.16)');
    const short = ['PASAR PAGI', 'HARBOUR', 'KITCHEN', 'GLASSHOUSE', 'STATION', 'FARM'][wi];
    text(ctx, short, x, 674, 13, isHere ? '#ffd166' : '#aeb8e8', 'left', 800);
    for (let i = 0; i < LEVELS_PER_WORLD; i++) {
      const lv = wi * LEVELS_PER_WORLD + i;
      const stars = game.progress[lv] || 0;
      ctx.beginPath(); ctx.arc(x + 11 + i * 30, 698, 11, 0, Math.PI * 2);
      ctx.fillStyle = stars ? '#ffd166' : lv === game.level ? '#ff3860' : '#3a4266';
      ctx.fill();
      text(ctx, stars ? '★' : String(lv + 1), x + 11 + i * 30, 699, 12,
        stars ? '#7a4d00' : '#ffffff');
    }
  });
  text(ctx, 'HINT (H)', 1152, 674, 14, '#ffffff');
  for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.arc(1124 + i * 30, 698, 11, 0, Math.PI * 2);
    ctx.fillStyle = i < game.hintsLeft ? '#ffd166' : '#3a4266'; ctx.fill();
    text(ctx, '?', 1124 + i * 30, 699, 13, i < game.hintsLeft ? '#7a4d00' : '#8b95c4');
  }
}

function drawSpine(ctx, game) {
  // the narrow spine between panels carries the chain lanterns big
  for (let i = 0; i < 4; i++) {
    const y = 196 + i * 118;
    const lit = i < game.chain;
    ctx.beginPath(); ctx.arc(640, y, 15, 0, Math.PI * 2);
    ctx.fillStyle = lit ? '#ffd166' : '#d8d2c4'; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = lit ? '#e4572e' : '#b8b2a4'; ctx.stroke();
    if (lit) text(ctx, '✦', 640, y + 1, 16, '#e4572e');
  }
  text(ctx, 'vs', 640, 118, 22, '#8b95c4', 'center', 900);
}

function overlay(ctx, title, lines, accent) {
  ctx.fillStyle = 'rgba(20,25,48,0.78)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  pill(ctx, 340, 190, 600, 330, '#fdf6e9');
  ctx.beginPath(); ctx.roundRect(340, 190, 600, 330, 24);
  ctx.lineWidth = 6; ctx.strokeStyle = accent; ctx.stroke();
  text(ctx, title, 640, 258, 52, INK, 'center', 900);
  lines.forEach((ln, i) => text(ctx, ln, 640, 330 + i * 44, 24, '#46506e', 'center', 700));
}

export function drawAtlas(ctx, game) {
  ctx.fillStyle = '#1d2440'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, 'TWIN ATLAS', 640, 42, 46, '#ffffff', 'center', 900);
  text(ctx, `Every picture is hiding its twin's mistakes. 6 worlds · 30 levels · ${totalDifferences()} differences.`,
    640, 80, 20, '#ffd166', 'center', 700);
  const totalStars = Object.values(game.progress).reduce((a, b) => a + b, 0);
  text(ctx, `★ ${totalStars} of 90   ·   click a level, or press ENTER to play`, 640, 108, 18, '#aeb8e8');

  WORLDS.forEach((world, wi) => {
    const x = 36 + (wi % 3) * 412;
    const y = 128 + Math.floor(wi / 3) * 272;
    const isHere = Math.floor(game.level / LEVELS_PER_WORLD) === wi;
    ctx.save();
    ctx.beginPath(); ctx.roundRect(x, y, 388, 252, 18); ctx.clip();
    ctx.translate(x, y - 14); ctx.scale(388 / PANEL_W, 388 / PANEL_W);
    drawBackdrop(ctx, world, PANEL_W, PANEL_H);
    for (const obj of [...atlasScenes[wi].objects].sort((a, b) => a.y - b.y)) {
      drawObject(ctx, obj);
    }
    ctx.restore();
    ctx.beginPath(); ctx.roundRect(x, y, 388, 252, 18);
    ctx.lineWidth = isHere ? 8 : 5; ctx.strokeStyle = isHere ? '#ffd166' : world.accent; ctx.stroke();
    ctx.fillStyle = '#fdf6e9'; ctx.fillRect(x + 4, y + 180, 380, 68);
    text(ctx, world.name, x + 18, y + 200, 20, INK, 'left', 900);
    text(ctx, world.sub, x + 18, y + 226, 15, '#6b7699', 'left', 600);
    for (let i = 0; i < LEVELS_PER_WORLD; i++) {
      const lv = wi * LEVELS_PER_WORLD + i;
      const stars = game.progress[lv] || 0;
      const cx = x + 248 + i * 29;
      ctx.beginPath(); ctx.arc(cx, y + 224, 12, 0, Math.PI * 2);
      ctx.fillStyle = stars ? '#ffd166' : lv === game.level ? '#ff3860' : '#e4e0d2'; ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = world.accent; ctx.stroke();
      text(ctx, stars ? '★' : String(lv + 1), cx, y + 225, 12,
        stars ? '#7a4d00' : lv === game.level ? '#ffffff' : INK);
    }
    if (isHere) {
      // the decision moment: where you are, and the one button that matters
      pill(ctx, x + 196, y + 132, 176, 40, '#ff3860');
      text(ctx, `▶ PLAY LEVEL ${game.level + 1}`, x + 284, y + 153, 17, '#ffffff', 'center', 900);
    }
  });
}

export function draw(ctx, game) {
  ctx.fillStyle = '#efe9dc';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  if (game.screen === 'atlas') { drawAtlas(ctx, game); return; }
  drawPanel(ctx, game, 0);
  drawPanel(ctx, game, 1);
  drawSpine(ctx, game);
  drawLens(ctx, game);
  drawHud(ctx, game);
  drawFooter(ctx, game);

  if (game.screen === 'won') {
    const stars = '★'.repeat(game.stars) + '☆'.repeat(3 - game.stars);
    overlay(ctx, 'PICTURE SOLVED!', [
      stars,
      `${game.lv.need} differences · best chain x${Math.max(1, game.bestChain)} · ${game.mistakes} wrong clicks`,
      `time bonus +${game.timeBonus || 0}   ·   score ${game.score}`,
      game.level < 29 ? 'ENTER — next picture      A — atlas' : 'The atlas is complete!  A — atlas',
    ], '#e9c46a');
    text(ctx, stars, 640, 330, 44, '#e9a13b');
  } else if (game.screen === 'lost') {
    // A banner, not a card: the blue reveal rings must stay visible.
    pill(ctx, 290, 564, 700, 72, 'rgba(29,36,64,0.94)');
    text(ctx, `TIME UP — you found ${game.found.size} of ${game.lv.need}. Blue rings = what the twin hid.`,
      640, 588, 20, '#ffffff');
    text(ctx, 'ENTER — try this picture again      A — atlas', 640, 614, 17, '#ffd166');
  } else if (game.screen === 'paused') {
    ctx.fillStyle = 'rgba(29,36,64,0.92)';
    ctx.fillRect(PANEL_X[0], PANEL_Y, PANEL_W, PANEL_H);
    ctx.fillRect(PANEL_X[1], PANEL_Y, PANEL_W, PANEL_H);
    overlay(ctx, 'PAUSED', [
      'The twins are covered. No peeking.',
      'P or ENTER — keep looking',
      'Click a difference in either picture.',
      'Chain finds within 9 seconds to multiply points.',
    ], '#2a9d8f');
  }
}
