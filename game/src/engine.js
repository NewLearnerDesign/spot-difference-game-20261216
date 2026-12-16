// The rules of Twin Atlas, with no drawing in sight.
//
// One list of objects describes a picture. The twin is never built
// separately: it is that same list with a recorded set of changes
// applied, which makes an accidental extra difference impossible.
// A level only reaches the screen after validateLevel accepts it.

import {
  WORLDS,
  PALETTE,
  LEVEL_COUNT,
  differencesForLevel,
  timeForLevel,
  crowdForLevel,
  worldOfLevel,
} from './themes.js';

export const PANEL_W = 612;
export const PANEL_H = 576;
export const MIN_OBJECT_PX = 48;
export const CHAIN_WINDOW = 9;
export const CHAIN_CAP = 4;

// Shelf geometry: six columns across, four rows down. The rows sit
// where each backdrop paints its counters, docks and benches.
const COLUMNS = [62, 164, 266, 368, 470, 556];
const ROWS = [96, 224, 356, 488];

export function allSlots() {
  const slots = [];
  for (const y of ROWS) {
    for (const x of COLUMNS) slots.push({ x, y });
  }
  return slots;
}

// A small deterministic generator (mulberry32) so a level number
// always deals the same picture, on every machine, forever.
export function rng(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffledCopy(list, rand) {
  const copy = list.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const held = copy[i];
    copy[i] = copy[j];
    copy[j] = held;
  }
  return copy;
}

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

// Colour changes jump to whichever palette entry is farthest away,
// so the swap shouts instead of whispering.
function oppositeColour(hex) {
  const channels = (value) => [1, 3, 5].map(
    (offset) => parseInt(value.slice(offset, offset + 2), 16));
  const mine = channels(hex);
  let best = null;
  let bestGap = -1;
  for (const candidate of PALETTE) {
    if (candidate === hex) continue;
    const theirs = channels(candidate);
    const gap = Math.hypot(
      mine[0] - theirs[0], mine[1] - theirs[1], mine[2] - theirs[2]);
    if (gap > bestGap) {
      bestGap = gap;
      best = candidate;
    }
  }
  return best;
}

const CHANGE_KINDS = ['colour', 'vanish', 'extra', 'size', 'pattern', 'move'];

// Kinds that look the same flipped: a pattern change on one of these
// would leave only four small dots, so they take a colour change.
const FLIP_INVISIBLE = new Set([
  'lantern', 'jar', 'cake', 'bell', 'shell', 'clock', 'egg', 'mushroom',
  'pumpkin', 'milk', 'sunflower', 'buoy', 'anchor', 'crate', 'basket',
  'flowerpot', 'apple', 'bottle', 'hat',
]);

export function generateLevel(level, seedOverride) {
  const world = worldOfLevel(level);
  const wanted = differencesForLevel(level);
  const crowd = crowdForLevel(level);
  const startingSeed = seedOverride ?? (20261216 + level * 7919);
  for (let attempt = 0; attempt < 600; attempt++) {
    const seed = (startingSeed ^ Math.imul(attempt + 1, 2654435761)) >>> 0;
    const candidate = dealLevel(level, world, wanted, crowd, seed);
    if (candidate && validateLevel(candidate).ok) return candidate;
  }
  throw new Error(`could not generate a fair level ${level}`);
}

// Deal objects onto shelves. Rows are served round-robin so no shelf
// stands empty while another overflows, and each row draws only from
// its own zone of the world: gulls above boats above shells.
function dealObjects(world, crowd, rand) {
  const byRow = ROWS.map(
    (y) => shuffledCopy(allSlots().filter((slot) => slot.y === y), rand));
  const rotation = [];
  for (let i = 0; rotation.length < 24; i++) {
    for (const row of byRow) {
      if (row[i]) rotation.push(row[i]);
    }
  }
  // Spare shelves stay empty for an "extra" stranger to appear on.
  // Which shelves are spare is random, never always the bottom row.
  const occupied = rotation.slice();
  const spares = [];
  while (occupied.length > crowd) {
    spares.push(occupied.splice(Math.floor(rand() * occupied.length), 1)[0]);
  }
  const zoneDecks = world.zones.map((pool) => {
    const deck = [];
    while (deck.length < 8) deck.push(...shuffledCopy(pool, rand));
    return deck;
  });
  const zoneCursor = [0, 0, 0, 0];
  const kindForSlot = (slot) => {
    const zone = ROWS.indexOf(slot.y);
    const kind = zoneDecks[zone][zoneCursor[zone]];
    zoneCursor[zone] += 1;
    return kind;
  };
  const objects = occupied.map((slot, index) => ({
    id: index,
    kind: kindForSlot(slot),
    x: slot.x + Math.round((rand() - 0.5) * 18),
    y: slot.y + Math.round((rand() - 0.5) * 14),
    size: 78 + Math.round(rand() * 26),
    colour: PALETTE[Math.floor(rand() * PALETTE.length)],
    flip: rand() < 0.5,
    pattern: rand() < 0.5,
  }));
  return { objects, spares, kindForSlot };
}

// Choose difference targets by farthest-point sampling: every new
// target is the object farthest from all targets already chosen.
function pickTargets(objects, wanted, rand) {
  for (let start = 0; start < 10; start++) {
    const chosen = [objects[Math.floor(rand() * objects.length)]];
    let spread = true;
    while (chosen.length < wanted) {
      let furthest = null;
      let furthestGap = -1;
      for (const obj of objects) {
        if (chosen.includes(obj)) continue;
        const nearest = Math.min(...chosen.map((t) => distance(t, obj)));
        if (nearest > furthestGap) {
          furthestGap = nearest;
          furthest = obj;
        }
      }
      if (!furthest || furthestGap < 104) {
        spread = false;
        break;
      }
      chosen.push(furthest);
    }
    if (spread) return chosen;
  }
  return null;
}

// Turn one dealt object into one recorded change for the twin.
function makeChange(index, dealtKind, obj, context) {
  const { objects, spares, kindForSlot, targets, rand } = context;
  let kind = dealtKind;
  if (kind === 'pattern' && FLIP_INVISIBLE.has(obj.kind)) kind = 'colour';
  const change = {
    id: index, type: kind, objectId: obj.id, x: obj.x, y: obj.y, r: 56,
  };
  if (kind === 'colour') {
    change.colour = oppositeColour(obj.colour);
  } else if (kind === 'size') {
    change.scale = obj.size > 90 ? 0.68 : 1.32;
  } else if (kind === 'move') {
    let dx = obj.x < PANEL_W / 2 ? 42 : -42;
    const dy = obj.y < PANEL_H / 2 ? 26 : -26;
    const crowded = (stepX) => objects.some((other) => other !== obj
      && Math.hypot(other.x - (obj.x + stepX), other.y - (obj.y + dy)) < 74);
    if (crowded(dx)) dx = -dx;
    if (crowded(dx)) {
      // Nowhere clear to step: change colour instead of hiding.
      change.type = 'colour';
      change.colour = oppositeColour(obj.colour);
      return change;
    }
    change.dx = dx;
    change.dy = dy;
    change.x = obj.x + dx / 2;
    change.y = obj.y + dy / 2;
    change.r = 72;
  } else if (kind === 'extra') {
    // A stranger appears on a spare shelf, as far from the other
    // changes as the spare shelves allow.
    const others = targets.filter((t) => t !== obj);
    const ranked = spares.slice().sort((a, b) => {
      const gapA = Math.min(...others.map((t) => distance(t, a)));
      const gapB = Math.min(...others.map((t) => distance(t, b)));
      return gapB - gapA;
    });
    const shelf = ranked[0];
    const clear = shelf
      && Math.min(...others.map((t) => distance(t, shelf))) >= 100;
    if (!clear) {
      change.type = 'colour';
      change.colour = oppositeColour(obj.colour);
      return change;
    }
    change.extra = {
      id: 1000 + index,
      kind: kindForSlot(shelf),
      x: shelf.x,
      y: shelf.y,
      size: 80 + Math.round(rand() * 22),
      colour: PALETTE[Math.floor(rand() * PALETTE.length)],
      flip: rand() < 0.5,
      pattern: rand() < 0.5,
    };
    change.x = shelf.x;
    change.y = shelf.y;
  }
  return change;
}

function dealLevel(level, world, wanted, crowd, seed) {
  const rand = rng(seed);
  const { objects, spares, kindForSlot } = dealObjects(world, crowd, rand);
  const targets = pickTargets(objects, wanted, rand);
  if (!targets) return null;
  const dealtKinds = shuffledCopy(
    Array.from({ length: wanted }, (_, i) => CHANGE_KINDS[i % CHANGE_KINDS.length]),
    rand,
  );
  const context = { objects, spares, kindForSlot, targets, rand };
  const diffs = targets.map(
    (obj, i) => makeChange(i, dealtKinds[i], obj, context));
  return {
    level,
    world,
    seed,
    objects,
    diffs,
    time: timeForLevel(level),
    need: wanted,
  };
}

// Fairness is a condition of display, not a hope: exact count, no
// object changed twice, targets spread out and away from the edges,
// at least four kinds of change, nothing below the size floor.
export function validateLevel(lv) {
  const problems = [];
  if (lv.diffs.length !== lv.need) problems.push('diff count');
  const changedIds = new Set();
  for (const diff of lv.diffs) {
    if (changedIds.has(diff.objectId)) problems.push('object reused');
    changedIds.add(diff.objectId);
    const inside = diff.x >= 40 && diff.x <= PANEL_W - 40
      && diff.y >= 40 && diff.y <= PANEL_H - 40;
    if (!inside) problems.push('diff near edge');
  }
  for (let i = 0; i < lv.diffs.length; i++) {
    for (let j = i + 1; j < lv.diffs.length; j++) {
      if (distance(lv.diffs[i], lv.diffs[j]) < 100) {
        problems.push('diffs clustered');
      }
    }
  }
  for (const obj of lv.objects) {
    if (obj.size < MIN_OBJECT_PX) problems.push('object under size floor');
  }
  const tally = {};
  for (const diff of lv.diffs) {
    tally[diff.type] = (tally[diff.type] || 0) + 1;
  }
  if (Object.keys(tally).length < 4) problems.push('too few diff types');
  if (Math.max(...Object.values(tally)) > 3) problems.push('type repeated');
  return { ok: problems.length === 0, problems };
}

// The twin's cast: originals with their change applied, vanished
// ones gone, strangers added. Nothing else is touched.
export function twinObjects(lv) {
  const changeByObject = new Map(lv.diffs.map((d) => [d.objectId, d]));
  const cast = [];
  for (const obj of lv.objects) {
    const change = changeByObject.get(obj.id);
    if (!change) {
      cast.push(obj);
    } else if (change.type === 'vanish') {
      continue;
    } else if (change.type === 'colour') {
      cast.push({ ...obj, colour: change.colour });
    } else if (change.type === 'size') {
      cast.push({ ...obj, size: Math.round(obj.size * change.scale) });
    } else if (change.type === 'pattern') {
      cast.push({ ...obj, flip: !obj.flip, pattern: !obj.pattern });
    } else if (change.type === 'move') {
      cast.push({ ...obj, x: obj.x + change.dx, y: obj.y + change.dy });
    } else {
      cast.push(obj);
    }
  }
  for (const diff of lv.diffs) {
    if (diff.type === 'extra') cast.push(diff.extra);
  }
  return cast;
}

export function createGame(level = 0) {
  const lv = generateLevel(level);
  return {
    screen: 'play',
    level,
    lv,
    found: new Set(),
    mistakes: 0,
    hintsLeft: 3,
    hintId: null,
    hintT: 0,
    score: 0,
    chain: 0,
    chainT: 0,
    bestChain: 0,
    timeLeft: lv.time,
    elapsed: 0,
    message: '',
    messageT: 0,
    wrongMark: null,
    wrongT: 0,
    stars: 0,
    muted: false,
    progress: {},
    lens: null,
    reticle: { x: PANEL_W / 2, y: PANEL_H / 2, panel: 0 },
    totalScore: 0,
  };
}

export function remaining(game) {
  return game.lv.need - game.found.size;
}

function finishLevel(game, won) {
  if (!won) {
    game.stars = 0;
    game.screen = 'lost';
    return;
  }
  game.timeBonus = Math.round(game.timeLeft) * 5;
  game.score += game.timeBonus;
  if (game.mistakes === 0 && game.hintsLeft === 3) game.stars = 3;
  else if (game.mistakes <= 2) game.stars = 2;
  else game.stars = 1;
  game.screen = 'won';
  const previous = game.progress[game.level] || 0;
  game.progress[game.level] = Math.max(previous, game.stars);
}

// Click spots for a change. A moved object can be spotted at either
// of its homes; everything else has exactly one.
function clickSpots(game, diff) {
  if (diff.type !== 'move') return [{ x: diff.x, y: diff.y }];
  const obj = game.lv.objects[diff.objectId];
  return [
    { x: diff.x, y: diff.y },
    { x: obj.x, y: obj.y },
    { x: obj.x + diff.dx, y: obj.y + diff.dy },
  ];
}

// One click, at most one find. Clicking a ring already found is
// ignored rather than punished; a genuine miss costs time, points
// and the chain.
export function spot(game, x, y) {
  if (game.screen !== 'play') return { result: 'ignored' };
  let nearest = null;
  let nearestGap = Infinity;
  for (const diff of game.lv.diffs) {
    if (game.found.has(diff.id)) continue;
    for (const place of clickSpots(game, diff)) {
      const gap = Math.hypot(place.x - x, place.y - y);
      if (gap < diff.r && gap < nearestGap) {
        nearest = diff;
        nearestGap = gap;
      }
    }
  }
  if (!nearest) {
    const onFoundRing = game.lv.diffs.some(
      (diff) => game.found.has(diff.id)
        && Math.hypot(diff.x - x, diff.y - y) < diff.r);
    if (onFoundRing) return { result: 'ignored' };
    game.mistakes += 1;
    game.chain = 0;
    game.chainT = 0;
    game.score = Math.max(0, game.score - 50);
    game.timeLeft = Math.max(0, game.timeLeft - 5);
    game.wrongMark = { x, y };
    game.wrongT = 0.9;
    game.message = 'NOT THERE  -5s';
    game.messageT = 1.4;
    if (game.timeLeft <= 0) finishLevel(game, false);
    return { result: 'wrong' };
  }
  game.chain = game.chainT > 0 ? Math.min(CHAIN_CAP, game.chain + 1) : 1;
  game.chainT = CHAIN_WINDOW;
  game.bestChain = Math.max(game.bestChain, game.chain);
  const points = 100 * game.chain;
  game.score += points;
  game.found.add(nearest.id);
  if (game.hintId === nearest.id) {
    game.hintId = null;
    game.hintT = 0;
  }
  game.message = game.chain > 1
    ? `CHAIN x${game.chain}  +${points}`
    : `FOUND  +${points}`;
  game.messageT = 1.6;
  if (remaining(game) === 0) finishLevel(game, true);
  return { result: 'found', diff: nearest, points, chain: game.chain };
}

export function useHint(game) {
  if (game.screen !== 'play' || game.hintsLeft <= 0) return null;
  const unfound = game.lv.diffs.filter((diff) => !game.found.has(diff.id));
  if (unfound.length === 0) return null;
  game.hintsLeft -= 1;
  game.score = Math.max(0, game.score - 75);
  const chosen = unfound[(3 - game.hintsLeft) % unfound.length];
  game.hintId = chosen.id;
  game.hintT = 2.2;
  game.message = 'A SECOND LOOK, THERE…';
  game.messageT = 1.6;
  return chosen;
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

function carryOver(fresh, game, bankScore) {
  fresh.progress = game.progress;
  fresh.muted = game.muted;
  fresh.totalScore = bankScore ? game.totalScore + game.score : game.totalScore;
  return fresh;
}

export function nextLevel(game) {
  const level = Math.min(LEVEL_COUNT - 1, game.level + 1);
  return carryOver(createGame(level), game, true);
}

export function gotoLevel(game, level) {
  const clamped = Math.max(0, Math.min(LEVEL_COUNT - 1, level));
  return carryOver(createGame(clamped), game, false);
}

export { WORLDS, LEVEL_COUNT };
