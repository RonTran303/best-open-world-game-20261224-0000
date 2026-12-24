// World generation: one seeded vale, identical on every load. Terrain is
// analytic (a winding river, a lake, two mountain shoulders) so collision,
// the map and the screenshots all agree about where the water is.

import { WORLD, REGIONS, LANDMARKS, NPC_NAMES, NPC_ROLES, NPC_LINES, QUEST_KINDS, QUEST_VERBS } from './data.js';

export function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const hash2 = (x, y) => {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);

export function regionAt(x, y) {
  let best = 0, bd = 1e18;
  for (let i = 0; i < REGIONS.length; i++) {
    const d = (x - REGIONS[i].cx) ** 2 + (y - REGIONS[i].cy) ** 2;
    if (d < bd) { bd = d; best = i; }
  }
  return best;
}

// The river S-curves down the middle of the vale and pools into a lake.
export const riverX = (y) => 1560 + Math.sin(y / 420) * 190 + Math.sin(y / 173) * 55;
export function isWater(x, y) {
  if (Math.abs(x - riverX(y)) < 78) return true;
  const lx = (x - 1900) / 430, ly = (y - 1980) / 300;
  if (lx * lx + ly * ly < 1) return true; // Heronlight lake
  const px = (x - 2920) / 260, py = (y - 760) / 170;
  if (px * px + py * py < 1) return true; // Frostmere tarn
  return false;
}
// Mountain shoulders in the north-west and north-east corners.
export function isMountain(x, y) {
  const n = hash2(Math.floor(x / 150), Math.floor(y / 150));
  if (y < 330 && (x < 1150 || x > 2250) && n > 0.32) return true;
  if (x > 3180 && y < 900 && n > 0.45) return true;
  if (x < 200 && y > 1500 && y < 2050 && n > 0.55) return true;
  return false;
}
// Two bridges carry feet and carts over the river.
export const BRIDGES = [
  { x: riverX(1560), y: 1560 },
  { x: riverX(700), y: 700 },
];
export const onBridge = (x, y) => BRIDGES.some((b) => Math.abs(y - b.y) < 46 && Math.abs(x - b.x) < 150);

export function buildWorld(seed = 1) {
  const rng = mulberry(seed * 7919 + 13);
  const landmarks = LANDMARKS.map((l, i) => ({ ...l, id: i, lit: false, discovered: false }));

  // Houses cluster around every town landmark; a few lone cottages besides.
  const houses = [];
  for (const lm of landmarks) {
    if (lm.kind !== 'town') continue;
    const n = 7 + Math.floor(rng() * 4);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + rng() * 0.5;
      const r = 95 + rng() * 130;
      const x = lm.x + Math.cos(a) * r, y = lm.y + Math.sin(a) * r * 0.78;
      if (!isWater(x, y)) houses.push({ x, y, w: 56 + rng() * 26, hue: rng(), town: lm.name });
    }
  }
  for (let i = 0; i < 16; i++) {
    const x = 200 + rng() * (WORLD.w - 400), y = 200 + rng() * (WORLD.h - 400);
    if (!isWater(x, y) && !isMountain(x, y)) houses.push({ x, y, w: 50 + rng() * 22, hue: rng(), town: '' });
  }

  // Trees and rocks: density follows the region, never on water or in towns.
  const trees = [], rocks = [];
  for (let i = 0; i < 2600; i++) {
    const x = 60 + rng() * (WORLD.w - 120), y = 60 + rng() * (WORLD.h - 120);
    if (isWater(x, y) || isMountain(x, y)) continue;
    const reg = regionAt(x, y);
    const density = [0.42, 0.95, 0.3, 0.55, 0.16, 0.5, 0.22, 0.45][reg];
    if (landmarks.some((l) => dist(x, y, l.x, l.y) < 120)) continue;
    if (rng() < density) trees.push({ x, y, s: 0.75 + rng() * 0.7, kind: REGIONS[reg].tree, sway: rng() * 6.28 });
    else if (rng() < 0.16) rocks.push({ x, y, s: 0.6 + rng() * 1.1, rot: rng() * 6.28 });
  }

  // 48 townsfolk: two at every landmark, the rest around the towns.
  const npcs = NPC_NAMES.map((name, i) => {
    const home = landmarks[i % landmarks.length];
    const a = rng() * Math.PI * 2, r = 55 + rng() * 90;
    let x = home.x + Math.cos(a) * r, y = home.y + Math.sin(a) * r * 0.8;
    if (isWater(x, y) || isMountain(x, y)) { x = home.x + 70; y = home.y + 40; }
    return {
      id: i, name, role: NPC_ROLES[i % NPC_ROLES.length],
      line: NPC_LINES[i % NPC_LINES.length],
      homeX: x, homeY: y, x, y, phase: rng() * 6.28, hue: (i * 0.618) % 1,
    };
  });
  // Mira the Lamplighter waits by the spawn lantern with the first errand.
  Object.assign(npcs[0], { homeX: 880, homeY: 1468, x: 880, y: 1468 });

  // 120 ember shards scattered off the beaten path; three near spawn.
  const shards = [{ x: 905, y: 1395 }, { x: 760, y: 1330 }, { x: 960, y: 1505 }];
  while (shards.length < 120) {
    const x = 90 + rng() * (WORLD.w - 180), y = 90 + rng() * (WORLD.h - 180);
    if (isWater(x, y) || isMountain(x, y)) continue;
    shards.push({ x, y, taken: false });
  }
  shards.forEach((s) => { s.taken = false; s.phase = rng() * 6.28; });

  // Vehicles: carts wait in towns, boats at the water's edge.
  const carts = landmarks.filter((l) => l.kind === 'town')
    .map((l, i) => ({ id: i, x: l.x + 120, y: l.y + 66, angle: 0.4 }));
  carts[0].x = 712; carts[0].y = 1508; // beside the Lanternford green
  const boats = [
    { id: 0, x: riverX(1560) - 40, y: 1660, angle: 0.25 },
    { id: 1, x: 1760, y: 1760, angle: -0.4 },
    { id: 2, x: riverX(700) + 30, y: 820, angle: -0.2 },
    { id: 3, x: 2220, y: 2020, angle: 2.4 },
  ];

  // Roads join neighbouring landmarks, but a road segment only exists on
  // the map once lantern light has been carried over it (the hook).
  const roads = [];
  for (let i = 0; i < landmarks.length; i++) {
    const near = landmarks
      .map((l, j) => ({ j, d: dist(landmarks[i].x, landmarks[i].y, l.x, l.y) }))
      .filter((o) => o.j > i).sort((a, b) => a.d - b.d).slice(0, 2);
    for (const o of near) {
      const a = landmarks[i], b = landmarks[o.j];
      const mx = (a.x + b.x) / 2 + (rng() - 0.5) * 220;
      const my = (a.y + b.y) / 2 + (rng() - 0.5) * 220;
      roads.push({ a: i, b: o.j, mx, my });
    }
  }

  // 36 errands dealt across givers, kinds and targets. The first is Mira's:
  // gather the three shards glowing around the Lanternford green.
  const quests = [];
  for (let i = 0; i < 36; i++) {
    const kind = QUEST_KINDS[i % QUEST_KINDS.length];
    const giver = npcs[(i * 7 + 3) % npcs.length];
    const targetLm = landmarks[(i * 5 + 2) % landmarks.length];
    const targetNpc = npcs[(i * 11 + 9) % npcs.length];
    const need = 3 + (i % 4);
    let title, detail;
    if (kind === 'visit') { title = `${QUEST_VERBS.visit} ${targetLm.name}`; detail = `Walk your lantern to ${targetLm.name} in ${REGIONS[targetLm.region].name} and let the road learn your name.`; }
    if (kind === 'gather') { title = `${QUEST_VERBS.gather} ${giver.name.split(' ')[0]}`; detail = `Collect ${need} ember shards anywhere in the vale, then the errand is done.`; }
    if (kind === 'talk') { title = `${QUEST_VERBS.talk} ${targetNpc.name}`; detail = `${giver.name} has word for ${targetNpc.name}. Carry it there in person.`; }
    if (kind === 'light') { title = `${QUEST_VERBS.light} ${targetLm.name}`; detail = `Reach ${targetLm.name} and press E to wake its lantern.`; }
    quests.push({
      id: i, kind, title, detail, giver: giver.id, targetLm: targetLm.id,
      targetNpc: targetNpc.id, need, reward: 12 + (i % 5) * 6,
      state: 'available', progress: 0,
    });
  }
  Object.assign(quests[0], {
    kind: 'gather', giver: 0, need: 3,
    title: 'Gather ember shards for Mira',
    detail: 'Collect 3 ember shards glowing around the Lanternford green.',
  });

  return { landmarks, houses, trees, rocks, npcs, shards, carts, boats, roads, quests };
}

// Explored-light grid: 85px cells the lantern has ever shone on.
export const CELL = 85;
export const gridW = Math.ceil(WORLD.w / CELL), gridH = Math.ceil(WORLD.h / CELL);
export function reveal(explored, x, y, radius) {
  const c0 = Math.max(0, Math.floor((x - radius) / CELL)), c1 = Math.min(gridW - 1, Math.floor((x + radius) / CELL));
  const r0 = Math.max(0, Math.floor((y - radius) / CELL)), r1 = Math.min(gridH - 1, Math.floor((y + radius) / CELL));
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
    if (dist(x, y, c * CELL + CELL / 2, r * CELL + CELL / 2) < radius) explored[r * gridW + c] = 1;
  }
}
export const isExplored = (explored, x, y) => {
  const c = clamp(Math.floor(x / CELL), 0, gridW - 1), r = clamp(Math.floor(y / CELL), 0, gridH - 1);
  return !!explored[r * gridW + c];
};
export const exploredPct = (explored) =>
  Math.round((explored.reduce((a, b) => a + b, 0) / explored.length) * 100);
