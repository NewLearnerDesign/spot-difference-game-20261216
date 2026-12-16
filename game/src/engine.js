// Twin Atlas engine: pure level generation and game rules, no drawing.
// One object list is the single source of truth. The left panel draws it
// as-is; the right panel draws it plus exactly N recorded transformations,
// so an accidental difference is structurally impossible.

import {
  WORLDS, PALETTE, LEVEL_COUNT, differencesForLevel, timeForLevel,
  crowdForLevel, worldOfLevel,
} from './themes.js';

export const PANEL_W = 612;
export const PANEL_H = 576;
export const MIN_OBJECT_PX = 48; // floor, in screenshot pixels
export const CHAIN_WINDOW = 9; // seconds to keep a chain of finds alive
export const CHAIN_CAP = 4;

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled(list, rand) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// Shelf slots: rows of places an object can stand. Rows sit on the
// counters/shelves/benches each backdrop paints, so the grid reads as
// furniture, not as a spreadsheet. Slots are far enough apart that
// 48-92px objects never overlap.
const SLOT_X = [62, 164, 266, 368, 470, 556];
const SLOT_Y = [96, 224, 356, 488];
export function allSlots() {
  const slots = [];
  for (const y of SLOT_Y) for (const x of SLOT_X) slots.push({ x, y });
  return slots;
}

// A colour difference swaps to the palette colour farthest away in RGB,
// so it reads at a glance and never as a tint.
function farthestColour(from) {
  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const a = rgb(from);
  return PALETTE.filter((c) => c !== from).sort((x, y) => {
    const dist = (c) => { const b = rgb(c); return Math.hypot(a[0]-b[0], a[1]-b[1], a[2]-b[2]); };
    return dist(y) - dist(x);
  })[0];
}

const DIFF_TYPES = ['colour', 'vanish', 'extra', 'size', 'pattern', 'move'];

export function generateLevel(level, seedOverride) {
  const world = worldOfLevel(level);
  const need = differencesForLevel(level);
  const crowd = crowdForLevel(level);
  const base = seedOverride ?? (20261216 + level * 7919);
  for (let attempt = 0; attempt < 600; attempt++) {
    const seed = (base ^ Math.imul(attempt + 1, 2654435761)) >>> 0;
    const built = tryBuild(level, world, need, crowd, seed);
    if (built && validateLevel(built).ok) return built;
  }
  throw new Error(`could not generate a fair level ${level}`);
}

function tryBuild(level, world, need, crowd, seed) {
  const rand = rng(seed);
  // Stratified by row: every shelf gets its share, so no row stands
  // empty while another crowds.
  const rows = SLOT_Y.map((y) => shuffled(allSlots().filter((s) => s.y === y), rand));
  const slots = [];
  for (let i = 0; slots.length < 24; i++) {
    for (const row of rows) if (row[i]) slots.push(row[i]);
  }
  // Zone pools per shelf row: what hangs at the top of a harbour is not
  // what stands on its floor. Each row draws only from its own pool, so
  // the panel reads as one place. Pools are shuffled once per level and
  // dealt out, so a kind repeats only after its pool is exhausted.
  const zonePools = world.zones.map((pool) => {
    const dealt = [];
    while (dealt.length < 8) dealt.push(...shuffled(pool, rand));
    return dealt;
  });
  const zoneOf = (slot) => SLOT_Y.indexOf(slot.y);
  const zoneUsed = [0, 0, 0, 0];
  const kindFor = (slot) => zonePools[zoneOf(slot)][zoneUsed[zoneOf(slot)]++];

  // The spare slot(s) an "extra" difference can appear on are omitted
  // at random, so the stranger is not always on the bottom shelf.
  const dealt = [...slots];
  const spareSlots = [];
  while (dealt.length > crowd) {
    spareSlots.push(dealt.splice(Math.floor(rand() * dealt.length), 1)[0]);
  }
  const objects = [];
  for (let i = 0; i < crowd; i++) {
    const slot = dealt[i];
    objects.push({
      id: i,
      kind: kindFor(slot),
      x: slot.x + Math.round((rand() - 0.5) * 18),
      y: slot.y + Math.round((rand() - 0.5) * 14),
      size: 78 + Math.round(rand() * 26), // 78..104px: neighbours nearly touch, no empty shelf spans
      colour: PALETTE[Math.floor(rand() * PALETTE.length)],
      flip: rand() < 0.5,
      pattern: rand() < 0.5,
    });
  }

  // Pick difference targets spread across the panel: farthest-point
  // sampling so no two hide in the same corner, even at ten a level.
  let targets = null;
  for (let start = 0; start < 10 && !targets; start++) {
    const picked = [objects[Math.floor(rand() * objects.length)]];
    let ok = true;
    while (picked.length < need) {
      let best = null, bestMin = -1;
      for (const obj of objects) {
        if (picked.includes(obj)) continue;
        const min = Math.min(...picked.map((t) => Math.hypot(t.x - obj.x, t.y - obj.y)));
        if (min > bestMin) { bestMin = min; best = obj; }
      }
      if (!best || bestMin < 104) { ok = false; break; }
      picked.push(best);
    }
    if (ok) targets = picked;
  }
  if (!targets) return null;

  const types = shuffled(
    Array.from({ length: need }, (_, i) => DIFF_TYPES[i % DIFF_TYPES.length]),
    rand,
  );
  const diffs = targets.map((obj, i) => {
    const type = types[i];
    const diff = { id: i, type, objectId: obj.id, x: obj.x, y: obj.y, r: 56 };
    const SYMMETRIC = ['lantern', 'jar', 'cake', 'bell', 'shell', 'clock',
      'egg', 'mushroom', 'pumpkin', 'milk', 'sunflower', 'buoy', 'anchor',
      'crate', 'basket', 'flowerpot', 'apple', 'bottle', 'hat'];
    if (diff.type === 'pattern' && SYMMETRIC.includes(obj.kind)) {
      diff.type = 'colour';
    }
    if (diff.type === 'colour') {
      diff.colour = farthestColour(obj.colour);
    } else if (diff.type === 'size') {
      diff.scale = obj.size > 90 ? 0.68 : 1.32;
    } else if (type === 'move') {
      diff.dx = obj.x < PANEL_W / 2 ? 42 : -42;
      diff.dy = obj.y < PANEL_H / 2 ? 26 : -26;
      const landsOnNeighbour = (dx, dy) => objects.some((o) => o !== obj
        && Math.hypot(o.x - (obj.x + dx), o.y - (obj.y + dy)) < 74);
      if (landsOnNeighbour(diff.dx, diff.dy)) diff.dx = -diff.dx;
      if (landsOnNeighbour(diff.dx, diff.dy)) {
        diff.type = 'colour';
        diff.colour = farthestColour(obj.colour);
        return diff;
      }
      diff.x = obj.x + diff.dx / 2;
      diff.y = obj.y + diff.dy / 2;
      diff.r = 72;
    } else if (diff.type === 'extra') {
      // The original stays; a newcomer appears on an empty shelf in the
      // twin, on the spare slot farthest from every other difference.
      // The click target is the newcomer itself.
      const others = targets.filter((t) => t !== obj);
      const slot = [...spareSlots].sort((a, b) => {
        const da = Math.min(...others.map((t) => Math.hypot(t.x - a.x, t.y - a.y)));
        const db = Math.min(...others.map((t) => Math.hypot(t.x - b.x, t.y - b.y)));
        return db - da;
      })[0];
      if (!slot || Math.min(...others.map((t) => Math.hypot(t.x - slot.x, t.y - slot.y))) < 100) {
        diff.type = 'colour';
        diff.colour = farthestColour(obj.colour);
        return diff;
      }
      diff.extra = {
        id: 1000 + i, kind: kindFor(slot), x: slot.x, y: slot.y,
        size: 80 + Math.round(rand() * 22),
        colour: PALETTE[Math.floor(rand() * PALETTE.length)],
        flip: rand() < 0.5, pattern: rand() < 0.5,
      };
      diff.x = slot.x; diff.y = slot.y;
    }
    return diff;
  });

  return {
    level, world, seed, objects, diffs,
    time: timeForLevel(level), need,
  };
}

// Fairness as a condition of display: exact count, spread, size floor,
// every target inside the panel with room for its ring.
export function validateLevel(lv) {
  const problems = [];
  if (lv.diffs.length !== lv.need) problems.push('diff count');
  const seen = new Set();
  for (const d of lv.diffs) {
    if (seen.has(d.objectId)) problems.push('object reused');
    seen.add(d.objectId);
    if (d.x < 40 || d.x > PANEL_W - 40 || d.y < 40 || d.y > PANEL_H - 40) {
      problems.push('diff near edge');
    }
  }
  for (let i = 0; i < lv.diffs.length; i++) {
    for (let j = i + 1; j < lv.diffs.length; j++) {
      const a = lv.diffs[i], b = lv.diffs[j];
      if (Math.hypot(a.x - b.x, a.y - b.y) < 100) problems.push("diffs clustered");
    }
  }
  for (const o of lv.objects) {
    if (o.size < MIN_OBJECT_PX) problems.push('object under size floor');
  }
  const perType = {};
  for (const d of lv.diffs) perType[d.type] = (perType[d.type] || 0) + 1;
  if (Object.keys(perType).length < 4) problems.push('too few diff types');
  if (Math.max(...Object.values(perType)) > 3) problems.push("type repeated");
  return { ok: problems.length === 0, problems };
}

// The twin panel's object list: originals with their transformation
// applied, vanished ones removed, extras added. Nothing else changes.
export function twinObjects(lv) {
  const byId = new Map(lv.diffs.map((d) => [d.objectId, d]));
  const out = [];
  for (const o of lv.objects) {
    const d = byId.get(o.id);
    if (!d) { out.push(o); continue; }
    if (d.type === 'vanish') continue;
    if (d.type === 'colour') out.push({ ...o, colour: d.colour });
    else if (d.type === 'size') out.push({ ...o, size: Math.round(o.size * d.scale) });
    else if (d.type === 'pattern') out.push({ ...o, flip: !o.flip, pattern: !o.pattern });
    else if (d.type === 'move') out.push({ ...o, x: o.x + d.dx, y: o.y + d.dy });
    else out.push(o); // extra: original untouched
  }
  for (const d of lv.diffs) if (d.type === 'extra') out.push(d.extra);
  return out;
}

export function createGame(level = 0) {
  const lv = generateLevel(level);
  return {
    screen: 'play', // play | atlas | won | lost | paused
    level, lv,
    found: new Set(), mistakes: 0, hintsLeft: 3, hintId: null, hintT: 0,
    score: 0, chain: 0, chainT: 0, bestChain: 0,
    timeLeft: lv.time, elapsed: 0, message: '', messageT: 0,
    wrongMark: null, wrongT: 0, stars: 0, muted: false,
    progress: {}, // level -> stars, filled from storage by main
    lens: null, reticle: { x: PANEL_W / 2, y: PANEL_H / 2, panel: 0 },
    totalScore: 0,
  };
}

export function remaining(game) {
  return game.lv.need - game.found.size;
}

// A click (panel-local coords, either panel) spots the nearest unfound
// difference inside its generous radius. One click, one find.
export function spot(game, x, y) {
  if (game.screen !== 'play') return { result: 'ignored' };
  let best = null, bestDist = Infinity;
  for (const d of game.lv.diffs) {
    if (game.found.has(d.id)) continue;
    // For a moved object, both its old and new homes count as the spot.
    const spots = [{ x: d.x, y: d.y }];
    if (d.type === 'move') {
      const o = game.lv.objects[d.objectId];
      spots.push({ x: o.x, y: o.y }, { x: o.x + d.dx, y: o.y + d.dy });
    }
    for (const s of spots) {
      const dist = Math.hypot(s.x - x, s.y - y);
      if (dist < d.r && dist < bestDist) { best = d; bestDist = dist; }
    }
  }
  if (!best) {
    for (const d of game.lv.diffs) {
      if (game.found.has(d.id) && Math.hypot(d.x - x, d.y - y) < d.r) {
        return { result: 'ignored' };
      }
    }
  }
  if (best) {
    game.chain = game.chainT > 0 ? Math.min(CHAIN_CAP, game.chain + 1) : 1;
    game.chainT = CHAIN_WINDOW;
    game.bestChain = Math.max(game.bestChain, game.chain);
    const points = 100 * game.chain;
    game.score += points;
    game.found.add(best.id);
    if (game.hintId === best.id) { game.hintId = null; game.hintT = 0; }
    game.message = game.chain > 1 ? `CHAIN x${game.chain}  +${points}` : `FOUND  +${points}`;
    game.messageT = 1.6;
    if (remaining(game) === 0) finishLevel(game, true);
    return { result: 'found', diff: best, points, chain: game.chain };
  }
  game.mistakes += 1;
  game.chain = 0; game.chainT = 0;
  game.score = Math.max(0, game.score - 50);
  game.timeLeft = Math.max(0, game.timeLeft - 5);
  game.wrongMark = { x, y };
  game.wrongT = 0.9;
  game.message = 'NOT THERE  -5s';
  game.messageT = 1.4;
  if (game.timeLeft <= 0) finishLevel(game, false);
  return { result: 'wrong' };
}

export function useHint(game) {
  if (game.screen !== 'play' || game.hintsLeft <= 0) return null;
  const left = game.lv.diffs.filter((d) => !game.found.has(d.id));
  if (!left.length) return null;
  game.hintsLeft -= 1;
  game.score = Math.max(0, game.score - 75);
  game.hintId = left[(3 - game.hintsLeft) % left.length].id;
  game.hintT = 2.2;
  game.message = 'A SECOND LOOK, THERE…';
  game.messageT = 1.6;
  return game.lv.diffs[game.hintId];
}

export function tick(game, dt) {
  if (game.screen !== 'play') return;
  game.elapsed += dt;
  game.timeLeft -= dt;
  if (game.chainT > 0) {
    game.chainT -= dt;
    if (game.chainT <= 0) game.chain = 0;
  }
  if (game.hintT > 0) game.hintT -= dt;
  if (game.messageT > 0) game.messageT -= dt;
  if (game.wrongT > 0) game.wrongT -= dt;
  if (game.timeLeft <= 0) {
    game.timeLeft = 0;
    finishLevel(game, false);
  }
}

function finishLevel(game, won) {
  if (won) {
    const bonus = Math.round(game.timeLeft) * 5;
    game.score += bonus;
    game.timeBonus = bonus;
    game.stars = game.mistakes === 0 && game.hintsLeft === 3 ? 3
      : game.mistakes <= 2 ? 2 : 1;
    game.screen = 'won';
    const prev = game.progress[game.level] || 0;
    game.progress[game.level] = Math.max(prev, game.stars);
  } else {
    game.stars = 0;
    game.screen = 'lost';
  }
}

export function nextLevel(game) {
  const level = Math.min(LEVEL_COUNT - 1, game.level + 1);
  const fresh = createGame(level);
  fresh.progress = game.progress;
  fresh.muted = game.muted;
  fresh.totalScore = game.totalScore + game.score;
  return fresh;
}

export function gotoLevel(game, level) {
  const fresh = createGame(Math.max(0, Math.min(LEVEL_COUNT - 1, level)));
  fresh.progress = game.progress;
  fresh.muted = game.muted;
  fresh.totalScore = game.totalScore;
  return fresh;
}

export { WORLDS, LEVEL_COUNT };
