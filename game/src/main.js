// LANTERNVALE — game state, input, errands, vehicles, saving and the
// deterministic screenshot presets
// (?shot=title|frostmere|glassdune|map|valley|town&seed=1).

import { WORLD, REGIONS, MODES, COUNTS } from './data.js';
import {
  buildWorld, regionAt, isWater, isMountain, onBridge, reveal, clamp, dist, gridW, gridH,
} from './world.js';
import { VIEW, drawWorld } from './render.js';
import {
  drawHud, drawFullMap, drawJournal, drawHelp, drawPause, drawWin, drawTitle,
} from './hud.js';
import { initAudio, toggleMute, isMuted, ambient, sfx } from './audio.js';

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || 1);
const world = buildWorld(seed);

const S = {
  world, shot, t: 0, dayT: 0.34, night: 0, weather: 0, weatherT: 50,
  screen: 'title', overlay: null, buttons: [],
  player: { x: 820, y: 1490, dir: 1, angle: 0, moving: false, mode: 'foot', vehicle: null },
  cam: { x: 180, y: 1130 },
  explored: new Uint8Array(gridW * gridH),
  tracked: null, questTarget: null, questGiverIds: new Set(),
  embers: 0, shardsGot: 0, litCount: 0, questsDone: 0, questsActive: 0,
  prompt: '', toast: '', toastT: 0, dialog: null,
  walkTarget: null, hasSave: false, muted: false, won: false,
  trail: [], // ground the lantern has been carried over, oldest first
};
const keys = new Set();
const SAVE_KEY = 'lanternvale-save-v1';

function toast(msg) { S.toast = msg; S.toastT = 3.6; }

// Lay a bead of lantern light every stride; the ribbon behind the hero
// is the road their light has made. Capped so a long wander stays cheap.
function recordTrail() {
  const p = S.player, last = S.trail[S.trail.length - 1];
  if (last && dist(p.x, p.y, last.x, last.y) < 26) return;
  S.trail.push({ x: p.x, y: p.y });
  if (S.trail.length > 1400) S.trail.splice(0, S.trail.length - 1400);
}

function questTargetOf(q) {
  if (!q) return null;
  if (q.state === 'available') return world.npcs[q.giver];
  if (q.kind === 'gather') {
    let best = null, bd = 1e18;
    for (const sh of world.shards) {
      if (sh.taken) continue;
      const d = dist(S.player.x, S.player.y, sh.x, sh.y);
      if (d < bd) { bd = d; best = sh; }
    }
    return best;
  }
  if (q.kind === 'talk') return world.npcs[q.targetNpc];
  return world.landmarks[q.targetLm];
}

function refreshQuestDerived() {
  S.questsDone = world.quests.filter((q) => q.state === 'done').length;
  S.questsActive = world.quests.filter((q) => q.state === 'active').length;
  S.questGiverIds = new Set(world.quests.filter((q) => q.state === 'available').map((q) => q.giver));
  if (!S.tracked || S.tracked.state === 'done') {
    S.tracked = world.quests.find((q) => q.state === 'active')
      || world.quests.find((q) => q.state === 'available') || null;
  }
  S.questTarget = questTargetOf(S.tracked);
}

function completeQuest(q) {
  q.state = 'done';
  S.embers += q.reward;
  toast(`✎ Errand done: ${q.title}  (+${q.reward} ☀)`);
  sfx.complete();
  refreshQuestDerived();
  save();
}

function lightLandmark(lm) {
  if (lm.lit) return;
  lm.lit = true; lm.discovered = true;
  if (lm.great) {
    S.litCount = world.landmarks.filter((l) => l.great && l.lit).length;
    toast(`✦ Great Lantern lit: ${lm.name}  (${S.litCount}/${COUNTS.greatLanterns})`);
    sfx.bell();
    reveal(S.explored, lm.x, lm.y, 420);
    if (S.litCount >= COUNTS.greatLanterns && !S.won) {
      S.won = true; S.overlay = 'win'; sfx.win();
    }
  } else {
    toast(`✦ Lantern lit: ${lm.name}`);
    sfx.accept();
    reveal(S.explored, lm.x, lm.y, 260);
  }
  for (const q of world.quests) {
    if (q.state === 'active' && q.kind === 'light' && q.targetLm === lm.id) completeQuest(q);
  }
  refreshQuestDerived();
  save();
}

function canStand(x, y, mode) {
  if (x < 36 || y < 36 || x > WORLD.w - 36 || y > WORLD.h - 36) return false;
  if (mode === 'boat') return isWater(x, y);
  if (isMountain(x, y)) return false;
  if (isWater(x, y) && !onBridge(x, y)) return false;
  return true;
}

function nearest(list, maxD) {
  let best = null, bd = maxD;
  for (const o of list) {
    const d = dist(S.player.x, S.player.y, o.x, o.y);
    if (d < bd) { bd = d; best = o; }
  }
  return best;
}

function interact() {
  initAudio();
  if (S.dialog) { S.dialog = null; return; }
  const lm = nearest(world.landmarks.filter((l) => !l.lit), 125);
  if (lm) { lightLandmark(lm); return; }
  const npc = nearest(world.npcs, 92);
  if (npc) {
    const offered = world.quests.find((q) => q.state === 'available' && q.giver === npc.id);
    if (offered) {
      offered.state = 'active'; offered.progress = 0;
      S.tracked = offered;
      toast(`✎ Errand accepted: ${offered.title}`);
      sfx.accept();
      refreshQuestDerived(); save();
    } else {
      S.dialog = { name: `${npc.name} · ${npc.role}`, line: npc.line };
      sfx.talk();
    }
  }
}

function toggleVehicle() {
  initAudio();
  const p = S.player;
  if (p.mode !== 'foot') {
    if (p.mode === 'boat') {
      // Step ashore at the nearest land within reach.
      let placed = false;
      for (let r = 40; r <= 340 && !placed; r += 20) {
        for (let a = 0; a < 16; a++) {
          const x = p.x + Math.cos(a / 16 * 6.283) * r;
          const y = p.y + Math.sin(a / 16 * 6.283) * r;
          if (canStand(x, y, 'foot')) { p.x = x; p.y = y; placed = true; break; }
        }
      }
      if (!placed) { toast('No shore within reach — sail closer to land.'); return; }
      sfx.splash();
    }
    if (p.vehicle) { p.vehicle.x = p.x; p.vehicle.y = p.y; p.vehicle.angle = p.angle; }
    p.mode = 'foot'; p.vehicle = null;
    toast('On foot again — feet remember best.');
    return;
  }
  const cart = nearest(world.carts, 105);
  if (cart) {
    p.mode = 'cart'; p.vehicle = cart; p.x = cart.x; p.y = cart.y; p.angle = cart.angle;
    toast('🛒 Lantern cart — fast on land, stopped by water.');
    sfx.mount(); return;
  }
  const boat = nearest(world.boats, 150);
  if (boat) {
    p.mode = 'boat'; p.vehicle = boat; p.x = boat.x; p.y = boat.y; p.angle = boat.angle;
    toast('⛵ Reed boat — the river is your road now.');
    sfx.splash(); return;
  }
  toast('No cart or boat nearby — towns keep carts, docks keep boats.');
}

function save() {
  if (shot) return;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      explored: Array.from(S.explored).join(''),
      shards: world.shards.map((s) => (s.taken ? 1 : 0)).join(''),
      quests: world.quests.map((q) => [q.state[0], q.progress]),
      lit: world.landmarks.map((l) => (l.lit ? 1 : 0)).join(''),
      found: world.landmarks.map((l) => (l.discovered ? 1 : 0)).join(''),
      x: S.player.x, y: S.player.y, embers: S.embers, dayT: S.dayT,
      trail: S.trail.slice(-700).map((p) => [Math.round(p.x), Math.round(p.y)]),
      tracked: S.tracked ? S.tracked.id : 0, won: S.won,
    }));
    S.hasSave = true;
  } catch { /* private mode: the vale simply forgets */ }
}

function load() {
  if (shot) return false;
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    const d = JSON.parse(raw);
    S.explored = Uint8Array.from(d.explored.split('').map(Number));
    world.shards.forEach((s, i) => { s.taken = d.shards[i] === '1'; });
    S.shardsGot = world.shards.filter((s) => s.taken).length;
    world.quests.forEach((q, i) => {
      q.state = { a: 'available', c: 'active', d: 'done' }[d.quests[i][0]] || 'available';
      q.progress = d.quests[i][1] || 0;
    });
    world.landmarks.forEach((l, i) => {
      l.lit = d.lit[i] === '1'; l.discovered = d.found[i] === '1';
    });
    S.litCount = world.landmarks.filter((l) => l.great && l.lit).length;
    S.player.x = d.x; S.player.y = d.y;
    S.embers = d.embers || 0; S.dayT = d.dayT ?? 0.34; S.won = !!d.won;
    if (Array.isArray(d.trail)) S.trail = d.trail.map(([x, y]) => ({ x, y }));
    S.tracked = world.quests[d.tracked] || null;
    S.hasSave = true;
    return true;
  } catch { return false; }
}

// Deterministic screenshot presets: fixed clock, fixed light, real state.
function applyShot(name) {
  S.screen = 'play'; S.t = 12.34;
  const revealRoads = (radius) => {
    for (const road of world.roads) {
      const a = world.landmarks[road.a], b = world.landmarks[road.b];
      for (let i = 0; i <= 20; i++) {
        const u = i / 20, v = 1 - u;
        reveal(S.explored,
          v * v * a.x + 2 * v * u * road.mx + u * u * b.x,
          v * v * a.y + 2 * v * u * road.my + u * u * b.y, radius);
      }
    }
  };
  // A walked curve of lantern light ending at the hero, so the trail
  // mechanic is visible in the still frame exactly as in play.
  const seedTrail = (x0, y0, mx, my, x1, y1) => {
    S.trail = [];
    for (let i = 0; i <= 44; i++) {
      const u = i / 44, v = 1 - u;
      S.trail.push({
        x: v * v * x0 + 2 * v * u * mx + u * u * x1,
        y: v * v * y0 + 2 * v * u * my + u * u * y1,
      });
    }
  };
  if (name === 'frostmere') {
    // Snow biome: the lit Frostmere Light lighthouse over white drifts.
    S.dayT = 0.37; S.weather = 0;
    S.player.x = 2986; S.player.y = 548; S.player.dir = 1; S.player.angle = -0.5;
    seedTrail(2370, 950, 2620, 690, S.player.x, S.player.y);
    revealRoads(150);
    reveal(S.explored, S.player.x, S.player.y, 380);
    reveal(S.explored, 2520, 760, 300);
    [0, 3, 6, 9].forEach((i) => { world.landmarks[i].lit = true; });
    [9, 10, 11].forEach((i) => { world.landmarks[i].discovered = true; });
    S.litCount = 4; S.shardsGot = 47; S.embers = 230;
    for (let i = 0; i < 6; i++) world.quests[i].state = 'done';
    const q = world.quests.find((qq) => qq.kind === 'visit' && world.landmarks[qq.targetLm].region === 3) || world.quests[16];
    q.state = 'active'; S.tracked = q;
  } else if (name === 'glassdune') {
    // Desert biome: the Glassdune Spire and Singing Dune Arch over sand.
    S.dayT = 0.60; S.weather = 0;
    S.player.x = 2746; S.player.y = 1446; S.player.dir = 1; S.player.angle = -0.45;
    seedTrail(2220, 1790, 2400, 1520, S.player.x, S.player.y);
    revealRoads(150);
    reveal(S.explored, S.player.x, S.player.y, 380);
    reveal(S.explored, 2560, 1660, 320);
    [0, 3, 6, 9, 12].forEach((i) => { world.landmarks[i].lit = true; });
    [12, 13, 14].forEach((i) => { world.landmarks[i].discovered = true; });
    S.litCount = 5; S.shardsGot = 58; S.embers = 312;
    for (let i = 0; i < 9; i++) world.quests[i].state = 'done';
    const q = world.quests.find((qq) => qq.kind === 'visit' && world.landmarks[qq.targetLm].region === 4) || world.quests[12];
    q.state = 'active'; S.tracked = q;
  } else if (name === 'valley') {
    S.dayT = 0.37; S.weather = 3;
    S.player.x = 1246; S.player.y = 1512; S.player.dir = 1; S.player.angle = -0.18;
    revealRoads(150);
    reveal(S.explored, S.player.x, S.player.y, 330);
    world.landmarks.forEach((l) => { if (l.region <= 2 || l.id === 0) l.discovered = true; });
    world.landmarks[0].lit = true; world.landmarks[3].lit = true; S.litCount = 2;
    S.shardsGot = 17; S.embers = 96;
    const q = world.quests[4]; // visit errand toward a far landmark
    q.state = 'active'; S.tracked = q;
    world.quests[0].state = 'done'; world.quests[1].state = 'done';
  } else if (name === 'map') {
    S.dayT = 0.42; S.weather = 0;
    S.player.x = 820; S.player.y = 1585;
    revealRoads(235);
    for (const lm of world.landmarks) {
      lm.discovered = true;
      reveal(S.explored, lm.x, lm.y, 240);
    }
    [0, 3, 6, 9, 12].forEach((i) => { world.landmarks[i].lit = true; });
    S.litCount = 5; S.shardsGot = 41; S.embers = 210;
    const q = world.quests.find((qq) => qq.kind === 'visit' && qq.targetLm === 21) || world.quests[4];
    q.state = 'active'; S.tracked = q;
    S.overlay = 'map';
  } else if (name === 'town') {
    S.dayT = 0.66; S.weather = 0;
    const cart = world.carts[0];
    S.player.mode = 'cart'; S.player.vehicle = cart;
    S.player.x = 688; S.player.y = 1558; S.player.angle = 0.1;
    cart.x = S.player.x; cart.y = S.player.y; cart.angle = 0.1;
    reveal(S.explored, 820, 1420, 620);
    revealRoads(120);
    world.landmarks[0].lit = true; world.landmarks[0].discovered = true; S.litCount = 1;
    world.landmarks[1].discovered = true; world.landmarks[2].discovered = true;
    S.shardsGot = 9; S.embers = 58;
    world.quests[0].state = 'active'; world.quests[0].progress = 1;
    S.tracked = world.quests[0];
    S.dialog = { name: 'Mira the Lamplighter · lamplighter', line: world.npcs[0].line };
  } else if (name === 'title') {
    // Violet Starfall Highlands behind the plate: a third biome on sight.
    S.screen = 'title'; S.dayT = 0.78; S.weather = 3;
    S.player.x = 2952; S.player.y = 2324; S.player.dir = 1; S.player.angle = -0.4;
    seedTrail(2330, 2520, 2600, 2320, S.player.x, S.player.y);
    revealRoads(150);
    reveal(S.explored, S.player.x, S.player.y, 380);
    world.landmarks[21].lit = true;
    [21, 22, 23].forEach((i) => { world.landmarks[i].discovered = true; });
    S.litCount = 1;
  }
  refreshQuestDerived();
  snapCamera();
}

function snapCamera() {
  S.cam.x = clamp(S.player.x - VIEW.w / 2, 0, WORLD.w - VIEW.w);
  S.cam.y = clamp(S.player.y - VIEW.h / 2, 0, WORLD.h - VIEW.h);
}

function update(dt) {
  const p = S.player;
  if (!shot) {
    S.t += dt;
    S.dayT = (S.dayT + dt / 300) % 1; // a five-minute day
    S.weatherT -= dt;
    if (S.weatherT <= 0) { S.weather = (S.weather + 1 + Math.floor(Math.random() * 2)) % 4; S.weatherT = 55; }
  }
  // Night factor: 0 at midday, 1 in deep night.
  const sun = Math.sin((S.dayT - 0.25) * Math.PI * 2);
  S.night = clamp(0.55 - sun * 0.85, 0, 1);
  ambient(dt, S.night > 0.5);
  if (S.toastT > 0) S.toastT -= dt;

  // Townsfolk amble around their home spots.
  for (const npc of world.npcs) {
    npc.x = npc.homeX + Math.sin(S.t * 0.22 + npc.phase) * 34;
    npc.y = npc.homeY + Math.cos(S.t * 0.17 + npc.phase * 1.7) * 24;
  }
  if (shot) { S.questTarget = questTargetOf(S.tracked); snapCamera(); return; }
  if (S.screen !== 'play' || (S.overlay && S.overlay !== 'win')) { snapCameraSoft(dt); return; }
  if (S.overlay === 'win') { snapCameraSoft(dt); return; }

  let mx = 0, my = 0;
  if (keys.has('a') || keys.has('arrowleft')) mx -= 1;
  if (keys.has('d') || keys.has('arrowright')) mx += 1;
  if (keys.has('w') || keys.has('arrowup')) my -= 1;
  if (keys.has('s') || keys.has('arrowdown')) my += 1;
  if (mx || my) S.walkTarget = null;
  else if (S.walkTarget) {
    const dx = S.walkTarget.x - p.x, dy = S.walkTarget.y - p.y;
    const d = Math.hypot(dx, dy);
    if (d < 14) S.walkTarget = null;
    else { mx = dx / d; my = dy / d; }
  }
  const len = Math.hypot(mx, my);
  p.moving = len > 0;
  if (p.moving) {
    mx /= len; my /= len;
    const sprint = (keys.has('shift')) && p.mode === 'foot' ? 1.45 : 1;
    const speed = MODES[p.mode].speed * sprint;
    const nx = p.x + mx * speed * dt, ny = p.y + my * speed * dt;
    if (canStand(nx, p.y, p.mode)) p.x = nx;
    if (canStand(p.x, ny, p.mode)) p.y = ny;
    p.angle = Math.atan2(my, mx);
    if (mx) p.dir = mx > 0 ? 1 : -1;
    if (p.vehicle) { p.vehicle.x = p.x; p.vehicle.y = p.y; p.vehicle.angle = p.angle; }
    recordTrail();
  }
  reveal(S.explored, p.x, p.y, p.mode === 'foot' ? 225 : 275);

  // Shard pickup.
  for (const sh of world.shards) {
    if (!sh.taken && dist(p.x, p.y, sh.x, sh.y) < 44) {
      sh.taken = true; S.shardsGot++; S.embers += 3;
      sfx.shard();
      toast(`◆ Ember shard ${S.shardsGot}/${COUNTS.shards}  (+3 ☀)`);
      for (const q of world.quests) {
        if (q.state === 'active' && q.kind === 'gather') {
          q.progress++;
          if (q.progress >= q.need) completeQuest(q);
        }
      }
      refreshQuestDerived(); save();
    }
  }
  // Landmark discovery + errand arrival checks.
  for (const lm of world.landmarks) {
    if (!lm.discovered && dist(p.x, p.y, lm.x, lm.y) < 270) {
      lm.discovered = true;
      toast(`✦ Discovered: ${lm.name} · ${REGIONS[lm.region].name}`);
      save();
    }
  }
  for (const q of world.quests) {
    if (q.state !== 'active') continue;
    if (q.kind === 'visit' && dist(p.x, p.y, world.landmarks[q.targetLm].x, world.landmarks[q.targetLm].y) < 120) {
      completeQuest(q);
    } else if (q.kind === 'talk' && dist(p.x, p.y, world.npcs[q.targetNpc].x, world.npcs[q.targetNpc].y) < 95) {
      S.dialog = { name: `${world.npcs[q.targetNpc].name} · ${world.npcs[q.targetNpc].role}`,
        line: 'Word received, and gladly. The road between us exists now.' };
      completeQuest(q);
    }
  }
  S.questTarget = questTargetOf(S.tracked);

  // Context prompt.
  S.prompt = '';
  if (p.mode !== 'foot') S.prompt = `F — leave the ${MODES[p.mode].label.toLowerCase()}`;
  else {
    const lm = nearest(world.landmarks.filter((l) => !l.lit), 125);
    const npc = nearest(world.npcs, 92);
    const cart = nearest(world.carts, 105);
    const boat = nearest(world.boats, 150);
    if (lm) S.prompt = `E — wake the lantern at ${lm.name}${lm.great ? ' (Great Lantern)' : ''}`;
    else if (npc) {
      const offered = world.quests.find((q) => q.state === 'available' && q.giver === npc.id);
      S.prompt = offered ? `E — accept errand from ${npc.name}` : `E — talk to ${npc.name}`;
    } else if (cart) S.prompt = 'F — take the lantern cart';
    else if (boat) S.prompt = 'F — board the reed boat';
  }
  snapCameraSoft(dt);
}

function snapCameraSoft(dt) {
  const tx = clamp(S.player.x - VIEW.w / 2, 0, WORLD.w - VIEW.w);
  const ty = clamp(S.player.y - VIEW.h / 2, 0, WORLD.h - VIEW.h);
  const k = shot ? 1 : Math.min(1, dt * 5);
  S.cam.x += (tx - S.cam.x) * k;
  S.cam.y += (ty - S.cam.y) * k;
}

function draw(ctx) {
  S.buttons = [];
  drawWorld(ctx, S);
  if (S.screen === 'title') {
    drawTitle(ctx, S);
    if (S.overlay === 'help') drawHelp(ctx, S);
    return;
  }
  if (!S.overlay || S.overlay === 'win') drawHud(ctx, S);
  if (S.overlay === 'map') drawFullMap(ctx, S);
  else if (S.overlay === 'journal') drawJournal(ctx, S);
  else if (S.overlay === 'help') drawHelp(ctx, S);
  else if (S.overlay === 'pause') drawPause(ctx, S);
  else if (S.overlay === 'win') drawWin(ctx, S);
}

function doAction(action) {
  initAudio();
  if (action === 'start') { S.screen = 'play'; S.overlay = null; toast('✦ Light the eight Great Lanterns — Mira waits by the green.'); }
  else if (action === 'map') S.overlay = S.overlay === 'map' ? null : 'map';
  else if (action === 'journal') S.overlay = S.overlay === 'journal' ? null : 'journal';
  else if (action === 'help') S.overlay = S.overlay === 'help' ? null : 'help';
  else if (action === 'close') S.overlay = null;
  else if (action === 'mute') { S.muted = toggleMute(); }
  else if (action.startsWith('track:')) {
    S.tracked = world.quests[Number(action.slice(6))];
    refreshQuestDerived();
    toast(`✎ Tracking: ${S.tracked.title}`);
  }
}

function boot() {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const hadSave = load();
  if (!hadSave) {
    reveal(S.explored, S.player.x, S.player.y, 340);
    world.landmarks[0].discovered = true;
  }
  refreshQuestDerived();
  snapCamera();
  if (shot) applyShot(shot);

  addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    if (e.repeat) return;
    keys.add(k);
    initAudio();
    if (S.screen === 'title') {
      if (k === 'enter' || k === ' ') doAction('start');
      else if (k === 'h') doAction('help');
      else if (k === 'n') doAction('mute');
      else if (k === 'escape') S.overlay = null;
      return;
    }
    if (k === 'm') doAction('map');
    else if (k === 'j') doAction('journal');
    else if (k === 'h') doAction('help');
    else if (k === 'p' || k === 'escape') S.overlay = S.overlay ? null : 'pause';
    else if (k === 'n') doAction('mute');
    else if (k === 'e' && !S.overlay) interact();
    else if (k === 'f' && !S.overlay) toggleVehicle();
  });
  addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  canvas.addEventListener('pointerdown', (e) => {
    initAudio();
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width * VIEW.w;
    const y = (e.clientY - rect.top) / rect.height * VIEW.h;
    for (let i = S.buttons.length - 1; i >= 0; i--) {
      const b = S.buttons[i];
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) { doAction(b.action); return; }
    }
    if (S.screen === 'play' && !S.overlay) {
      S.walkTarget = { x: x + S.cam.x, y: y + S.cam.y };
    }
  });

  let last = performance.now(), saveT = 0;
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(shot ? 0 : dt);
    if (shot) { // keep derived values fresh without advancing the clock
      S.night = clamp(0.55 - Math.sin((S.dayT - 0.25) * Math.PI * 2) * 0.85, 0, 1);
      S.questTarget = questTargetOf(S.tracked);
    }
    draw(ctx);
    saveT += dt;
    if (saveT > 4 && S.screen === 'play') { saveT = 0; save(); }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);

  // Play-test surface: state inspection plus the same actions a player has.
  window.__LANTERNVALE__ = {
    S, COUNTS,
    start: () => doAction('start'),
    interact, toggleVehicle,
    teleport: (x, y) => { S.player.x = x; S.player.y = y; snapCamera(); },
  };
}

boot();
