// Screens and HUD: title, quest tracker, minimap, the full map whose roads
// only exist where light has been carried, journal, help, pause and the
// eight-lantern victory. Counts printed here come from the data tables.

import { WORLD, REGIONS, WEATHERS, MODES, COUNTS, HOOK } from './data.js';
import { VIEW, rr, label } from './render.js';
import { regionAt, isWater, isExplored, exploredPct, clamp, dist } from './world.js';

const INK = '#fff3d6', DIM = 'rgba(255,243,214,0.72)', GOLD = '#ffd166';
const PANEL = 'rgba(24,20,14,0.78)', EDGE = 'rgba(255,209,102,0.55)';

function panel(ctx, x, y, w, h, r = 14) {
  ctx.fillStyle = PANEL; rr(ctx, x, y, w, h, r); ctx.fill();
  ctx.strokeStyle = EDGE; ctx.lineWidth = 1.6; ctx.stroke();
}
function text(ctx, s, x, y, size = 15, color = INK, align = 'left', weight = 600) {
  ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillStyle = color; ctx.fillText(s, x, y);
}
function fit(ctx, s, maxW, size) {
  ctx.font = `600 ${size}px Georgia, serif`;
  if (ctx.measureText(s).width <= maxW) return s;
  while (s.length > 4 && ctx.measureText(s + '…').width > maxW) s = s.slice(0, -1);
  return s + '…';
}
function wrap(ctx, s, x, y, maxW, size, color, lh = size * 1.35, align = 'left') {
  ctx.font = `500 ${size}px Georgia, serif`;
  const words = s.split(' '); let line = '', yy = y;
  for (const w of words) {
    if (ctx.measureText(line + ' ' + w).width > maxW && line) {
      text(ctx, line, x, yy, size, color, align, 500); yy += lh; line = w;
    } else line = line ? line + ' ' + w : w;
  }
  if (line) text(ctx, line, x, yy, size, color, align, 500);
  return yy + lh;
}
function button(ctx, S, x, y, w, h, txt, action, hot = false) {
  ctx.fillStyle = hot ? 'rgba(232,161,60,0.92)' : 'rgba(52,42,26,0.9)';
  rr(ctx, x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = EDGE; ctx.lineWidth = 1.6; ctx.stroke();
  text(ctx, txt, x + w / 2, y + h / 2 + 1, 17, hot ? '#3a2408' : INK, 'center', 700);
  S.buttons.push({ x, y, w, h, action });
}

export function clockLabel(dayT) {
  const mins = Math.floor(dayT * 24 * 60);
  const hh = String(Math.floor(mins / 60)).padStart(2, '0');
  const mm = String(mins % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function drawHud(ctx, S) {
  const { player, world } = S;
  const region = REGIONS[regionAt(player.x, player.y)];
  // Top-left status plate: where you are, how big the vale is, progress.
  panel(ctx, 16, 14, 404, 134);
  text(ctx, `✦ ${region.name}`, 32, 40, 23, GOLD, 'left', 700);
  const wIcon = S.night > 0.55 ? '☾' : WEATHERS[S.weather].icon;
  text(ctx, `${wIcon} ${clockLabel(S.dayT)} · ${WEATHERS[S.weather].name} · ${MODES[player.mode].label}`,
    32, 69, 15.5, INK);
  text(ctx, `${COUNTS.regions} regions · ${COUNTS.landmarks} landmarks · ${COUNTS.quests} errands · ${COUNTS.npcs} townsfolk`,
    32, 95, 15, '#ffe9bd', 'left', 700);
  text(ctx, `✦ Lanterns ${S.litCount}/${COUNTS.greatLanterns}  ◆ Shards ${S.shardsGot}/${COUNTS.shards}  ` +
    `✎ Errands ${S.questsDone}/${COUNTS.quests}  ·  Map ${exploredPct(S.explored)}%`,
    32, 121, 14.5, INK);

  // Tracked errand card under the status plate.
  const q = S.tracked;
  if (q) {
    panel(ctx, 16, 158, 404, 86);
    text(ctx, 'TRACKED ERRAND', 32, 176, 11.5, GOLD, 'left', 700);
    text(ctx, fit(ctx, q.title, 372, 17), 32, 198, 17, INK, 'left', 700);
    const target = S.questTarget;
    const d = target ? Math.round(dist(player.x, player.y, target.x, target.y) / 10) : 0;
    const prog = q.kind === 'gather' ? ` · ${Math.min(q.progress, q.need)}/${q.need} shards` : '';
    text(ctx, `${fit(ctx, 'from ' + world.npcs[q.giver].name, 260, 13.5)}${prog} · ${d} paces`, 32, 222, 13.5, DIM);
  }

  drawMinimap(ctx, S);

  // Off-screen errand arrow at the screen edge.
  if (S.questTarget) {
    const qx = S.questTarget.x - S.cam.x, qy = S.questTarget.y - S.cam.y;
    if (qx < 30 || qx > VIEW.w - 30 || qy < 30 || qy > VIEW.h - 30) {
      const ax = clamp(qx, 54, VIEW.w - 54), ay = clamp(qy, 54, VIEW.h - 118);
      const ang = Math.atan2(qy - VIEW.h / 2, qx - VIEW.w / 2);
      ctx.save(); ctx.translate(ax, ay); ctx.rotate(ang);
      ctx.fillStyle = GOLD;
      ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(-10, -10); ctx.lineTo(-4, 0); ctx.lineTo(-10, 10); ctx.closePath(); ctx.fill();
      ctx.restore();
      label(ctx, `${Math.round(dist(player.x, player.y, S.questTarget.x, S.questTarget.y) / 10)}`, ax, ay + 24, 13, GOLD);
    }
  }

  // Interact prompt + toast + dialogue.
  if (S.prompt && !S.dialog) {
    const wdt = Math.max(240, S.prompt.length * 9.4 + 44);
    panel(ctx, VIEW.w / 2 - wdt / 2, VIEW.h - 118, wdt, 40, 20);
    text(ctx, S.prompt, VIEW.w / 2, VIEW.h - 97, 16.5, INK, 'center', 700);
  }
  if (S.toast && S.toastT > 0) {
    const a = clamp(S.toastT, 0, 1);
    ctx.globalAlpha = a;
    const wdt = Math.max(320, S.toast.length * 9.6 + 52);
    panel(ctx, VIEW.w / 2 - wdt / 2, 26, wdt, 46, 12);
    text(ctx, S.toast, VIEW.w / 2, 50, 18, GOLD, 'center', 700);
    ctx.globalAlpha = 1;
  }
  if (S.dialog) {
    panel(ctx, 190, VIEW.h - 196, VIEW.w - 380, 104);
    text(ctx, S.dialog.name, 218, VIEW.h - 168, 18, GOLD, 'left', 700);
    wrap(ctx, `“${S.dialog.line}”`, 218, VIEW.h - 140, VIEW.w - 440, 16.5, INK);
    text(ctx, 'E — close', VIEW.w - 218, VIEW.h - 168, 13, DIM, 'right');
  }

  // Bottom control strip + clickable screen buttons.
  panel(ctx, 16, VIEW.h - 52, 700, 38, 10);
  text(ctx, 'WASD move · Shift run · E talk / light · F cart & boat · Click walk-to',
    30, VIEW.h - 32, 14.5, DIM);
  button(ctx, S, VIEW.w - 392, VIEW.h - 52, 88, 38, 'Map (M)', 'map');
  button(ctx, S, VIEW.w - 296, VIEW.h - 52, 104, 38, '✎ Journal', 'journal');
  button(ctx, S, VIEW.w - 184, VIEW.h - 52, 80, 38, '? Help', 'help');
  button(ctx, S, VIEW.w - 96, VIEW.h - 52, 80, 38, S.muted ? '♪ Off' : '♪ On', 'mute');
}

function drawMinimap(ctx, S) {
  const { player, world, explored } = S;
  const mw = 232, mh = 174, mx = VIEW.w - mw - 16, my = 14;
  panel(ctx, mx - 6, my - 6, mw + 12, mh + 40);
  const sx = mw / WORLD.w, sy = mh / WORLD.h;
  ctx.save();
  rr(ctx, mx, my, mw, mh, 8); ctx.clip();
  ctx.fillStyle = '#17130d'; ctx.fillRect(mx, my, mw, mh);
  // Only lit ground shows: the lantern really is the map.
  const cell = 85;
  for (let gy = 0; gy < WORLD.h; gy += cell) {
    for (let gx = 0; gx < WORLD.w; gx += cell) {
      if (!isExplored(explored, gx + cell / 2, gy + cell / 2)) continue;
      ctx.fillStyle = isWater(gx + cell / 2, gy + cell / 2)
        ? '#2e6f8e' : REGIONS[regionAt(gx + cell / 2, gy + cell / 2)].ground[1];
      ctx.fillRect(mx + gx * sx, my + gy * sy, cell * sx + 1, cell * sy + 1);
    }
  }
  for (const lm of world.landmarks) {
    if (!lm.discovered) continue;
    ctx.fillStyle = lm.lit ? GOLD : 'rgba(255,243,214,0.85)';
    ctx.beginPath(); ctx.arc(mx + lm.x * sx, my + lm.y * sy, lm.great ? 3.6 : 2.4, 0, 6.29); ctx.fill();
  }
  if (S.questTarget) {
    ctx.strokeStyle = GOLD; ctx.lineWidth = 1.8; ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(mx + player.x * sx, my + player.y * sy);
    ctx.lineTo(mx + S.questTarget.x * sx, my + S.questTarget.y * sy);
    ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = GOLD;
    ctx.beginPath(); ctx.arc(mx + S.questTarget.x * sx, my + S.questTarget.y * sy, 4, 0, 6.29); ctx.fill();
  }
  const px = mx + player.x * sx, py = my + player.y * sy;
  ctx.save(); ctx.translate(px, py); ctx.rotate(player.angle);
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.moveTo(7, 0); ctx.lineTo(-5, -4.6); ctx.lineTo(-2.6, 0); ctx.lineTo(-5, 4.6); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.restore();
  text(ctx, `${COUNTS.regions} regions · ${COUNTS.landmarks} landmarks · ${COUNTS.shards} shards`,
    mx + mw / 2, my + mh + 18, 12.5, DIM, 'center', 700);
}

export function drawFullMap(ctx, S) {
  const { player, world, explored } = S;
  ctx.fillStyle = 'rgba(12,10,16,0.88)'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  panel(ctx, 60, 34, VIEW.w - 120, VIEW.h - 68, 18);
  text(ctx, '✦  THE LANTERN MAP', 92, 72, 27, GOLD, 'left', 700);
  text(ctx, 'Roads only exist where you have carried light.', 92, 102, 15.5, DIM);
  text(ctx, `${COUNTS.regions} regions · ${COUNTS.landmarks} landmarks · ${COUNTS.quests} errands · ` +
    `${COUNTS.npcs} townsfolk · ${COUNTS.shards} shards · ${exploredPct(explored)}% lit`,
    VIEW.w - 92, 72, 15, INK, 'right', 700);

  const mx = 92, my = 122, mw = 780, mh = 520;
  const sx = mw / WORLD.w, sy = mh / WORLD.h;
  ctx.save(); rr(ctx, mx, my, mw, mh, 12); ctx.clip();
  ctx.fillStyle = '#14110c'; ctx.fillRect(mx, my, mw, mh);
  const cell = 85;
  for (let gy = 0; gy < WORLD.h; gy += cell) {
    for (let gx = 0; gx < WORLD.w; gx += cell) {
      if (!isExplored(explored, gx + cell / 2, gy + cell / 2)) continue;
      ctx.fillStyle = isWater(gx + cell / 2, gy + cell / 2)
        ? '#2e6f8e' : REGIONS[regionAt(gx + cell / 2, gy + cell / 2)].ground[1];
      ctx.fillRect(mx + gx * sx, my + gy * sy, cell * sx + 1, cell * sy + 1);
    }
  }
  // Lit road stretches.
  ctx.strokeStyle = 'rgba(240,214,160,0.95)'; ctx.lineCap = 'round';
  for (const road of world.roads) {
    const a = world.landmarks[road.a], b = world.landmarks[road.b];
    let pen = false;
    for (let i = 0; i <= 36; i++) {
      const u = i / 36, v = 1 - u;
      const x = v * v * a.x + 2 * v * u * road.mx + u * u * b.x;
      const y = v * v * a.y + 2 * v * u * road.my + u * u * b.y;
      if (isExplored(explored, x, y) && !isWater(x, y)) {
        if (!pen) { ctx.beginPath(); ctx.moveTo(mx + x * sx, my + y * sy); pen = true; }
        else ctx.lineTo(mx + x * sx, my + y * sy);
      } else if (pen) { ctx.lineWidth = 3.4; ctx.stroke(); pen = false; }
    }
    if (pen) { ctx.lineWidth = 3.4; ctx.stroke(); }
  }
  // Route to the tracked errand.
  if (S.questTarget) {
    ctx.strokeStyle = GOLD; ctx.lineWidth = 3; ctx.setLineDash([8, 7]);
    ctx.beginPath();
    ctx.moveTo(mx + player.x * sx, my + player.y * sy);
    const midX = (player.x + S.questTarget.x) / 2, midY = (player.y + S.questTarget.y) / 2 - 90;
    ctx.quadraticCurveTo(mx + midX * sx, my + midY * sy,
      mx + S.questTarget.x * sx, my + S.questTarget.y * sy);
    ctx.stroke(); ctx.setLineDash([]);
  }
  for (const lm of world.landmarks) {
    const x = mx + lm.x * sx, y = my + lm.y * sy;
    if (!lm.discovered) {
      ctx.fillStyle = 'rgba(255,243,214,0.28)';
      ctx.beginPath(); ctx.arc(x, y, 2.6, 0, 6.29); ctx.fill();
      continue;
    }
    ctx.fillStyle = lm.lit ? GOLD : '#fff3d6';
    ctx.beginPath(); ctx.arc(x, y, lm.great ? 6 : 4.2, 0, 6.29); ctx.fill();
    ctx.strokeStyle = 'rgba(30,22,10,0.8)'; ctx.lineWidth = 1.4; ctx.stroke();
    if (lm.great) label(ctx, '✦', x, y - 13, 13, GOLD);
    label(ctx, lm.name, x, y + 15, 11.5, 'rgba(255,247,224,0.95)');
  }
  const px = mx + player.x * sx, py = my + player.y * sy;
  ctx.save(); ctx.translate(px, py); ctx.rotate(player.angle);
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#1f6f66'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(11, 0); ctx.lineTo(-8, -7); ctx.lineTo(-4, 0); ctx.lineTo(-8, 7); ctx.closePath();
  ctx.fill(); ctx.stroke(); ctx.restore();
  label(ctx, 'YOU', px + 32, py - 2, 12, '#ffffff');
  ctx.restore();
  ctx.strokeStyle = EDGE; ctx.lineWidth = 1.6; rr(ctx, mx, my, mw, mh, 12); ctx.stroke();

  // Right column: regions and their Great Lanterns.
  const rx = mx + mw + 28;
  text(ctx, 'REGIONS & GREAT LANTERNS', rx, my + 6, 14, GOLD, 'left', 700);
  REGIONS.forEach((reg, i) => {
    const lm = world.landmarks.find((l) => l.region === i && l.great);
    const y = my + 40 + i * 52;
    ctx.fillStyle = reg.ground[1]; rr(ctx, rx, y - 13, 26, 26, 6); ctx.fill();
    ctx.strokeStyle = EDGE; ctx.lineWidth = 1.2; ctx.stroke();
    text(ctx, fit(ctx, reg.name, 196, 16), rx + 36, y - 4, 16, INK, 'left', 700);
    text(ctx, lm.lit ? `✦ ${lm.name} — lit` : `○ ${lm.name}`, rx + 36, y + 15, 13,
      lm.lit ? GOLD : DIM);
  });
  text(ctx, `✦ lit ${S.litCount}/${COUNTS.greatLanterns} · ◆ ${S.shardsGot}/${COUNTS.shards} · ` +
    `✎ ${S.questsDone}/${COUNTS.quests}`, rx, my + 472, 14.5, INK, 'left', 700);
  button(ctx, S, rx, my + 492, 150, 40, 'Close map (M)', 'close');
}

export function drawJournal(ctx, S) {
  ctx.fillStyle = 'rgba(12,10,16,0.88)'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  panel(ctx, 150, 48, VIEW.w - 300, VIEW.h - 96, 18);
  text(ctx, '✎  ERRAND JOURNAL', 186, 92, 27, GOLD, 'left', 700);
  text(ctx, `${S.questsDone}/${COUNTS.quests} done · ${S.questsActive} under way · click an errand to track it`,
    VIEW.w - 186, 92, 15, DIM, 'right');
  const rows = S.world.quests
    .filter((q) => q.state !== 'done')
    .sort((a, b) => (a.state === 'active' ? 0 : 1) - (b.state === 'active' ? 0 : 1) || a.id - b.id)
    .slice(0, 8);
  rows.forEach((q, i) => {
    const y = 132 + i * 64;
    const isTracked = S.tracked && S.tracked.id === q.id;
    ctx.fillStyle = isTracked ? 'rgba(232,161,60,0.20)' : 'rgba(255,243,214,0.05)';
    rr(ctx, 186, y, VIEW.w - 372, 56, 10); ctx.fill();
    if (isTracked) { ctx.strokeStyle = EDGE; ctx.lineWidth = 1.6; ctx.stroke(); }
    const badge = q.state === 'active' ? '●' : '○';
    text(ctx, `${badge} ${fit(ctx, q.title, 560, 18)}`, 206, y + 19, 18,
      q.state === 'active' ? INK : DIM, 'left', 700);
    text(ctx, fit(ctx, q.detail, 700, 13.5), 206, y + 41, 13.5, DIM);
    text(ctx, q.state === 'active' ? `reward ${q.reward} ☀` : `ask ${S.world.npcs[q.giver].name.split(' ')[0]}`,
      VIEW.w - 206, y + 19, 13.5, GOLD, 'right');
    S.buttons.push({ x: 186, y, w: VIEW.w - 372, h: 56, action: 'track:' + q.id });
  });
  button(ctx, S, VIEW.w / 2 - 90, VIEW.h - 118, 180, 42, 'Close (J)', 'close');
}

export function drawHelp(ctx, S) {
  ctx.fillStyle = 'rgba(12,10,16,0.88)'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  panel(ctx, 240, 70, VIEW.w - 480, VIEW.h - 140, 18);
  text(ctx, '?  HOW TO WANDER', VIEW.w / 2, 118, 28, GOLD, 'center', 700);
  const lines = [
    ['WASD / Arrows', 'walk the vale (Shift to run)'],
    ['Mouse click', 'walk to a point; buttons work too'],
    ['E', 'talk, accept an errand, wake a lantern'],
    ['F', 'mount / leave a lantern cart or reed boat'],
    ['M · J · H · P · N', 'map · journal · help · pause · sound'],
    ['', ''],
    ['Your goal', `light the ${COUNTS.greatLanterns} Great Lanterns, one in each region`],
    ['The hook', 'roads and map only exist where your light has been'],
    ['Errands', `${COUNTS.quests} tasks from ${COUNTS.npcs} townsfolk; follow the gold marker`],
    ['Shards', `${COUNTS.shards} ember shards hide off the lit roads`],
    ['Travel', 'feet remember, carts are fast on land, boats cross water'],
  ];
  lines.forEach(([k, v], i) => {
    const y = 162 + i * 36;
    if (k) text(ctx, k, 330, y, 16.5, GOLD, 'left', 700);
    if (v) text(ctx, v, 540, y, 16.5, INK);
  });
  button(ctx, S, VIEW.w / 2 - 90, VIEW.h - 168, 180, 42, 'Back (H)', 'close');
}

export function drawPause(ctx, S) {
  ctx.fillStyle = 'rgba(12,10,16,0.66)'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  panel(ctx, VIEW.w / 2 - 230, 210, 460, 280, 18);
  text(ctx, '❚❚  PAUSED', VIEW.w / 2, 268, 34, GOLD, 'center', 700);
  text(ctx, 'The lantern waits with you.', VIEW.w / 2, 308, 16.5, DIM, 'center');
  text(ctx, `✦ ${S.litCount}/${COUNTS.greatLanterns} lanterns · ◆ ${S.shardsGot}/${COUNTS.shards} shards · ` +
    `✎ ${S.questsDone}/${COUNTS.quests} errands`, VIEW.w / 2, 344, 16, INK, 'center', 700);
  button(ctx, S, VIEW.w / 2 - 110, 380, 220, 48, 'Keep wandering (P)', 'close', true);
  button(ctx, S, VIEW.w / 2 - 110, 440, 220, 42, S.muted ? '♪ Sound: off' : '♪ Sound: on', 'mute');
}

export function drawWin(ctx, S) {
  ctx.fillStyle = 'rgba(20,14,6,0.62)'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  panel(ctx, VIEW.w / 2 - 360, 150, 720, 400, 20);
  text(ctx, '✦  THE VALE IS ONE MAP  ✦', VIEW.w / 2, 216, 38, GOLD, 'center', 700);
  wrap(ctx, `All ${COUNTS.greatLanterns} Great Lanterns burn. Every road you carried light along now ` +
    'joins into a single map, and nobody in Lanternvale walks in the dark again.',
    VIEW.w / 2, 268, 620, 18, INK, 27, 'center');
  text(ctx, `◆ Shards ${S.shardsGot}/${COUNTS.shards}    ✎ Errands ${S.questsDone}/${COUNTS.quests}    ` +
    `☀ Embers ${S.embers}    Map lit ${exploredPct(S.explored)}%`,
    VIEW.w / 2, 356, 18, INK, 'center', 700);
  text(ctx, 'Keep wandering — shards and errands remain.', VIEW.w / 2, 396, 15.5, DIM, 'center');
  button(ctx, S, VIEW.w / 2 - 140, 440, 280, 52, 'Keep wandering', 'close', true);
}

export function drawTitle(ctx, S) {
  // The living vale shows behind a translucent title plate.
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  grad.addColorStop(0, 'rgba(18,16,34,0.42)');
  grad.addColorStop(0.55, 'rgba(18,16,34,0.18)');
  grad.addColorStop(1, 'rgba(18,16,34,0.55)');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, VIEW.w, VIEW.h);

  label(ctx, '✦  L A N T E R N V A L E  ✦', VIEW.w / 2, 118, 74, '#ffe9bd');
  label(ctx, 'Roads of Light — an open-world wandering', VIEW.w / 2, 172, 24, '#ffd98a', 'center', 600);
  panel(ctx, VIEW.w / 2 - 430, 202, 860, 58, 14);
  text(ctx, `“${HOOK}”`, VIEW.w / 2, 232, 19.5, INK, 'center', 600);

  // Content counts, measured from the data tables.
  const stats = [
    [COUNTS.regions, 'regions'], [COUNTS.landmarks, 'landmarks'],
    [COUNTS.quests, 'errands'], [COUNTS.npcs, 'townsfolk'],
    [COUNTS.shards, 'ember shards'], [COUNTS.modes, 'ways to travel'],
    [COUNTS.weathers, 'weathers'], [COUNTS.greatLanterns, 'Great Lanterns'],
  ];
  const bw = 196, gap = 14, totalW = bw * 4 + gap * 3;
  stats.forEach(([n, word], i) => {
    const x = VIEW.w / 2 - totalW / 2 + (i % 4) * (bw + gap);
    const y = 292 + Math.floor(i / 4) * 86;
    panel(ctx, x, y, bw, 74, 12);
    text(ctx, String(n), x + bw / 2, y + 26, 32, GOLD, 'center', 700);
    text(ctx, word, x + bw / 2, y + 56, 15, DIM, 'center', 600);
  });

  button(ctx, S, VIEW.w / 2 - 170, 486, 340, 58,
    S.hasSave ? '▶  Continue wandering' : '▶  Begin wandering', 'start', true);
  button(ctx, S, VIEW.w / 2 - 170, 556, 162, 44, '? How to play', 'help');
  button(ctx, S, VIEW.w / 2 + 8, 556, 162, 44, S.muted ? '♪ Sound: off' : '♪ Sound: on', 'mute');
  panel(ctx, VIEW.w / 2 - 430, 618, 860, 44, 12);
  text(ctx, 'WASD walk · E talk & light · F cart / boat · M lantern map · J journal · click to walk-to',
    VIEW.w / 2, 641, 16, INK, 'center', 600);
}
