// Screenshot states. Each is a state real play reaches: the finds,
// chain, score and clock all agree with each other, and the sequence
// moves forward (harbour -> glasshouse -> station -> atlas). The cover
// is the harbour at dusk — the darkest, densest world, so the coral
// rings and the counter pop at thumbnail size.

import { createGame } from './engine.js';

function midGame(level, foundCount, chain, score, timeLeft, progress) {
  const game = createGame(level);
  // spread the finds across the panel, as a player's would be
  const order = [...game.lv.diffs].sort((a, b) => (a.x + a.y) - (b.x + b.y));
  const picks = [];
  for (let i = 0; i < foundCount; i++) {
    picks.push(order[Math.floor((i * order.length) / foundCount)]);
  }
  for (const d of picks) game.found.add(d.id);
  game.chain = chain;
  game.bestChain = chain;
  game.chainT = 6.5;
  game.score = score;
  game.timeLeft = timeLeft;
  game.progress = progress;
  return game;
}

export function applyShot(n) {
  if (n === 1) {
    // Cover: Twin Harbour at dusk, level 10 — 9 differences, 4 found,
    // 5 left, chain x4 lit (100+200+300+400 = 1000), clock healthy.
    const game = midGame(9, 4, 4, 1000, 121,
      Object.fromEntries(Array.from({ length: 9 }, (_, i) => [i, 2 + (i % 2)])));
    game.message = 'CHAIN x4  +400';
    game.messageT = 1.6;
    return game;
  }
  if (n === 2) {
    // The Glasshouse, level 19 — 10 differences, 3 found, 7 left,
    // chain x3 (100+200+300 = 600), magnifier lens open on the twin.
    const game = midGame(18, 3, 3, 600, 104,
      Object.fromEntries(Array.from({ length: 18 }, (_, i) => [i, 2 + (i % 2)])));
    const target = game.lv.diffs
      .filter((d) => !game.found.has(d.id))
      .sort((a, b) => Math.hypot(a.x - 400, a.y - 340) - Math.hypot(b.x - 400, b.y - 340))[0];
    game.lens = { panel: 1, x: Math.max(110, Math.min(502, target.x)), y: Math.max(110, Math.min(466, target.y)) };
    return game;
  }
  if (n === 3) {
    // Midnight Station, level 25 — 10 differences, 6 found, 4 left,
    // chain capped at x4 (100+200+300+400+400+400 = 1800).
    const game = midGame(24, 6, 4, 1800, 74,
      Object.fromEntries(Array.from({ length: 24 }, (_, i) => [i, 2 + (i % 2)])));
    game.message = 'CHAIN x4  +400';
    game.messageT = 1.6;
    return game;
  }
  // Shot 4: the atlas itself — six worlds, thirty levels, stars earned.
  const game = createGame(24);
  game.screen = 'atlas';
  game.progress = Object.fromEntries(
    Array.from({ length: 24 }, (_, i) => [i, 2 + (i % 2)]));
  return game;
}
