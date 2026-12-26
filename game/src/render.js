// Canvas rendering of the vale: region-palette ground, a winding river,
// roads that only exist where lantern light has been carried, detailed
// landmarks, townsfolk, carts and boats, day/night and four weathers.

import { WORLD, REGIONS } from './data.js';
import { regionAt, isWater, isMountain, onBridge, BRIDGES, hash2, clamp, dist, isExplored } from './world.js';

export const VIEW = { w: 1280, h: 720 };

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
export function label(ctx, text, x, y, size = 15, color = '#fff7e0', align = 'center', weight = 700) {
  ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(20,16,8,0.75)';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

const T = WORLD.tile;

function drawGround(ctx, S) {
  const { cam, t } = S;
  const x0 = Math.floor(cam.x / T) * T, y0 = Math.floor(cam.y / T) * T;
  for (let y = y0; y < cam.y + VIEW.h + T; y += T) {
    for (let x = x0; x < cam.x + VIEW.w + T; x += T) {
      const sx = x - cam.x, sy = y - cam.y;
      const cx = x + T / 2, cy = y + T / 2;
      const reg = REGIONS[regionAt(cx, cy)];
      const h = hash2(x / T, y / T);
      if (isWater(cx, cy) && !onBridge(cx, cy)) {
        ctx.fillStyle = h > 0.5 ? '#2e6f8e' : '#2a6584';
        ctx.fillRect(sx, sy, T + 1, T + 1);
        ctx.strokeStyle = 'rgba(190,230,245,0.5)'; ctx.lineWidth = 2;
        const wob = Math.sin(t * 1.6 + x * 0.05 + y * 0.03) * 5;
        ctx.beginPath();
        ctx.moveTo(sx + 8 + wob, sy + 16 + h * 18);
        ctx.quadraticCurveTo(sx + 25 + wob, sy + 10 + h * 18, sx + 42 + wob, sy + 16 + h * 18);
        ctx.stroke();
        continue;
      }
      ctx.fillStyle = reg.ground[h > 0.66 ? 2 : h > 0.33 ? 1 : 0];
      ctx.fillRect(sx, sy, T + 1, T + 1);
      // Sandy shore where land meets water.
      if (isWater(cx + T, cy) || isWater(cx - T, cy) || isWater(cx, cy + T) || isWater(cx, cy - T)) {
        ctx.fillStyle = 'rgba(232,210,160,0.55)';
        ctx.fillRect(sx, sy, T + 1, T + 1);
      }
      // Biome ground dressing, deterministic per tile, so each region
      // reads at a glance: snow drifts, dune ripples, ash cracks,
      // crystal glints, dry steppe grass.
      const gx = sx + 8 + h * 34, gy = sy + 10 + ((h * 7) % 1) * 30;
      if (reg.tree === 'snowpine') {
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        ctx.beginPath(); ctx.ellipse(gx, gy, 15, 5, h * 2, 0, 6.29); ctx.fill();
        ctx.fillStyle = 'rgba(150,200,230,0.55)';
        ctx.beginPath(); ctx.ellipse(gx + 6, gy + 3, 10, 3.4, h * 2, 0, 6.29); ctx.fill();
        if (h > 0.6) { ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(gx - 8, gy - 7, 2.2, 0, 6.29); ctx.fill(); }
      } else if (reg.tree === 'cactus') {
        ctx.strokeStyle = 'rgba(176,116,52,0.36)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
        for (let rIdx = 0; rIdx < 2; rIdx++) {
          ctx.beginPath();
          ctx.moveTo(sx + 4, gy + rIdx * 13 - 6);
          ctx.quadraticCurveTo(sx + 25, gy + rIdx * 13 - 13, sx + 47, gy + rIdx * 13 - 5);
          ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(255,240,205,0.42)'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(sx + 4, gy - 9); ctx.quadraticCurveTo(sx + 25, gy - 16, sx + 47, gy - 8); ctx.stroke();
      } else if (reg.tree === 'dead') {
        ctx.strokeStyle = 'rgba(28,20,18,0.65)'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(gx - 13, gy + 6); ctx.lineTo(gx - 2, gy); ctx.lineTo(gx + 8, gy + 5); ctx.lineTo(gx + 15, gy - 2); ctx.stroke();
        if (h > 0.45) { ctx.fillStyle = 'rgba(255,122,60,0.9)'; ctx.beginPath(); ctx.arc(gx + 2, gy + 1, 2.6, 0, 6.29); ctx.fill(); }
      } else if (reg.tree === 'crystal') {
        ctx.fillStyle = h > 0.5 ? 'rgba(216,200,255,0.9)' : 'rgba(150,130,230,0.85)';
        ctx.save(); ctx.translate(gx, gy); ctx.rotate(h * 3);
        ctx.beginPath(); ctx.moveTo(0, -7); ctx.lineTo(3.4, 0); ctx.lineTo(0, 7); ctx.lineTo(-3.4, 0); ctx.closePath(); ctx.fill();
        ctx.restore();
        ctx.fillStyle = 'rgba(255,255,255,0.8)';
        ctx.beginPath(); ctx.arc(gx + 11, gy - 8, 1.9, 0, 6.29); ctx.fill();
      } else if (reg.tree === 'acacia') {
        ctx.strokeStyle = 'rgba(150,116,44,0.6)'; ctx.lineWidth = 2;
        for (let b = -2; b <= 2; b++) {
          ctx.beginPath(); ctx.moveTo(gx + b * 4, gy + 4);
          ctx.quadraticCurveTo(gx + b * 6, gy - 6, gx + b * 9, gy - 12); ctx.stroke();
        }
      }
      // Grass tufts, flowers, pebbles — deterministic per tile.
      if (reg.tree !== 'cactus' && reg.tree !== 'dead' && reg.tree !== 'snowpine' && reg.tree !== 'crystal') {
        ctx.strokeStyle = 'rgba(30,70,30,0.45)'; ctx.lineWidth = 2;
        for (let b = -1; b <= 1; b++) {
          ctx.beginPath(); ctx.moveTo(gx + b * 4, gy);
          ctx.quadraticCurveTo(gx + b * 6, gy - 7, gx + b * 8, gy - 11); ctx.stroke();
        }
        if (h > 0.82) {
          ctx.fillStyle = ['#ffd166', '#ff8fab', '#ffffff'][Math.floor(h * 30) % 3];
          ctx.beginPath(); ctx.arc(gx + 12, gy - 4, 3, 0, 6.29); ctx.fill();
        }
      } else {
        ctx.fillStyle = 'rgba(90,70,50,0.5)';
        ctx.beginPath(); ctx.ellipse(gx, gy, 5, 3, h * 3, 0, 6.29); ctx.fill();
      }
      if (isMountain(cx, cy)) drawMountain(ctx, sx + T / 2, sy + T / 2, 46 + h * 26, h);
    }
  }
  // Bridge decks over the river.
  for (const b of BRIDGES) {
    const sx = b.x - cam.x, sy = b.y - cam.y;
    if (sx < -260 || sx > VIEW.w + 260 || sy < -160 || sy > VIEW.h + 160) continue;
    ctx.fillStyle = '#8a6844';
    rr(ctx, sx - 165, sy - 34, 330, 68, 8); ctx.fill();
    ctx.strokeStyle = 'rgba(60,40,20,0.6)'; ctx.lineWidth = 2;
    for (let i = -150; i <= 150; i += 30) {
      ctx.beginPath(); ctx.moveTo(sx + i, sy - 34); ctx.lineTo(sx + i, sy + 34); ctx.stroke();
    }
    ctx.fillStyle = '#6e5233';
    ctx.fillRect(sx - 165, sy - 42, 330, 9); ctx.fillRect(sx - 165, sy + 33, 330, 9);
    for (const px of [-150, -50, 50, 150]) for (const py of [-42, 33]) {
      ctx.fillRect(sx + px - 4, sy + py - 6, 8, 20);
      lanternDot(ctx, sx + px, sy + py - 12, 5, S);
    }
  }
}

function drawMountain(ctx, x, y, s, h) {
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath(); ctx.ellipse(x, y + s * 0.42, s * 0.72, s * 0.2, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#7c7f8c';
  ctx.beginPath(); ctx.moveTo(x - s * 0.72, y + s * 0.45); ctx.lineTo(x, y - s * 0.72); ctx.lineTo(x + s * 0.72, y + s * 0.45); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#666a78';
  ctx.beginPath(); ctx.moveTo(x, y - s * 0.72); ctx.lineTo(x + s * 0.72, y + s * 0.45); ctx.lineTo(x + s * 0.12, y + s * 0.45); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f4f8fa';
  ctx.beginPath();
  ctx.moveTo(x - s * 0.24, y - s * 0.34); ctx.lineTo(x, y - s * 0.72); ctx.lineTo(x + s * 0.24, y - s * 0.34);
  ctx.lineTo(x + s * 0.08, y - s * 0.24); ctx.lineTo(x - s * 0.05, y - s * 0.36); ctx.lineTo(x - s * 0.14, y - s * 0.26);
  ctx.closePath(); ctx.fill();
  if (h > 0.6) { ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.moveTo(x - s * 0.4, y + s * 0.1); ctx.lineTo(x - s * 0.1, y - s * 0.2); ctx.stroke(); }
}

export function lanternDot(ctx, x, y, r, S) {
  const glow = ctx.createRadialGradient(x, y, 1, x, y, r * 5);
  glow.addColorStop(0, 'rgba(255,190,90,0.85)');
  glow.addColorStop(1, 'rgba(255,160,60,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(x, y, r * 5, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath(); ctx.arc(x, y, r, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#7a4a1e'; ctx.lineWidth = 1.6;
  ctx.strokeRect(x - r * 0.8, y - r * 1.25, r * 1.6, r * 2.5);
}

// Roads exist only where light has been carried: sample each road curve and
// ink just the stretches inside explored cells.
function drawRoads(ctx, S) {
  const { world, cam, explored } = S;
  ctx.lineCap = 'round';
  for (const road of world.roads) {
    const a = world.landmarks[road.a], b = world.landmarks[road.b];
    if (Math.max(a.x, b.x) < cam.x - 80 || Math.min(a.x, b.x) > cam.x + VIEW.w + 80) continue;
    if (Math.max(a.y, b.y) < cam.y - 80 || Math.min(a.y, b.y) > cam.y + VIEW.h + 80) continue;
    let pen = false;
    for (let i = 0; i <= 40; i++) {
      const u = i / 40, v = 1 - u;
      const x = v * v * a.x + 2 * v * u * road.mx + u * u * b.x;
      const y = v * v * a.y + 2 * v * u * road.my + u * u * b.y;
      if (isExplored(explored, x, y) && !isWater(x, y)) {
        if (!pen) { ctx.beginPath(); ctx.moveTo(x - cam.x, y - cam.y); pen = true; }
        else ctx.lineTo(x - cam.x, y - cam.y);
      } else if (pen) {
        ctx.strokeStyle = 'rgba(214,182,128,0.9)'; ctx.lineWidth = 17; ctx.stroke();
        ctx.strokeStyle = 'rgba(240,214,160,0.9)'; ctx.lineWidth = 11; ctx.stroke();
        pen = false;
      }
    }
    if (pen) {
      ctx.strokeStyle = 'rgba(214,182,128,0.9)'; ctx.lineWidth = 17; ctx.stroke();
      ctx.strokeStyle = 'rgba(240,214,160,0.9)'; ctx.lineWidth = 11; ctx.stroke();
    }
  }
}

function drawTree(ctx, tr, x, y, t) {
  const s = tr.s * 0.9, sway = Math.sin(t * 1.3 + tr.sway) * 2;
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath(); ctx.ellipse(x + 6, y + 4, 24 * s, 8 * s, 0, 0, 6.29); ctx.fill();
  if (tr.kind === 'cactus') {
    ctx.fillStyle = '#3f7d4e';
    rr(ctx, x - 6 * s, y - 46 * s, 12 * s, 48 * s, 6 * s); ctx.fill();
    rr(ctx, x - 20 * s, y - 34 * s, 9 * s, 22 * s, 4 * s); ctx.fill();
    rr(ctx, x + 11 * s, y - 40 * s, 9 * s, 26 * s, 4 * s); ctx.fill();
    ctx.fillStyle = '#ff8fab'; ctx.beginPath(); ctx.arc(x, y - 48 * s, 4 * s, 0, 6.29); ctx.fill();
    return;
  }
  if (tr.kind === 'dead') {
    ctx.strokeStyle = '#4a3a32'; ctx.lineWidth = 6 * s; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 4 * s, y - 30 * s, x - 6 * s, y - 52 * s); ctx.stroke();
    ctx.lineWidth = 3.4 * s;
    for (const [dx, dy] of [[-26, -66], [18, -72], [-2, -84]]) {
      ctx.beginPath(); ctx.moveTo(x - 4 * s, y - 44 * s);
      ctx.quadraticCurveTo(x + dx * 0.5 * s, y + dy * 0.75 * s, x + dx * s, y + dy * s); ctx.stroke();
    }
    ctx.fillStyle = '#ff7a4d'; ctx.beginPath(); ctx.arc(x + 10 * s, y - 2, 3.4, 0, 6.29); ctx.fill();
    return;
  }
  if (tr.kind === 'crystal') {
    for (const [dx, hgt, col] of [[-12, 40, '#9d8cff'], [2, 58, '#c9b8ff'], [14, 34, '#7d6fe0']]) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(x + (dx - 8) * s, y); ctx.lineTo(x + dx * s + sway, y - hgt * s); ctx.lineTo(x + (dx + 8) * s, y);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath(); ctx.moveTo(x + dx * s + sway, y - hgt * s); ctx.lineTo(x + (dx + 8) * s, y); ctx.lineTo(x + dx * s, y); ctx.closePath(); ctx.fill();
    }
    return;
  }
  // Trunk + layered canopy (oak / pine / acacia / snowpine / willow).
  ctx.fillStyle = '#6b4a2f';
  ctx.fillRect(x - 4 * s, y - 26 * s, 8 * s, 28 * s);
  const palettes = {
    oak: ['#3e7a36', '#4c8f42', '#5fa653'],
    pine: ['#2c5c40', '#356b4a', '#40805a'],
    acacia: ['#7a8f3a', '#8ba344', '#9db552'],
    snowpine: ['#3a6b5e', '#47806f', '#e8f2f4'],
    willow: ['#5c8f4e', '#6da35c', '#82b96f'],
  };
  const pal = palettes[tr.kind] || palettes.oak;
  if (tr.kind === 'pine' || tr.kind === 'snowpine') {
    for (let i = 0; i < 3; i++) {
      const wdt = (34 - i * 8) * s, top = y - (30 + i * 24) * s;
      ctx.fillStyle = pal[i];
      ctx.beginPath();
      ctx.moveTo(x - wdt, top + 30 * s); ctx.lineTo(x + sway, top - 22 * s); ctx.lineTo(x + wdt, top + 30 * s);
      ctx.closePath(); ctx.fill();
    }
    return;
  }
  const blobs = tr.kind === 'acacia'
    ? [[-26, -44, 24], [0, -54, 28], [26, -44, 24]]
    : tr.kind === 'willow'
      ? [[-20, -40, 20], [0, -56, 24], [20, -40, 20], [-14, -24, 15], [14, -24, 15]]
      : [[-20, -42, 21], [0, -58, 26], [20, -42, 21], [0, -36, 22]];
  blobs.forEach(([dx, dy, r], i) => {
    ctx.fillStyle = pal[i % 3];
    ctx.beginPath(); ctx.arc(x + dx * s + sway, y + dy * s, r * s, 0, 6.29); ctx.fill();
  });
  ctx.fillStyle = 'rgba(255,255,220,0.35)';
  ctx.beginPath(); ctx.arc(x - 8 * s + sway, y - 62 * s, 9 * s, 0, 6.29); ctx.fill();
}

function drawHouse(ctx, hs, x, y, night) {
  const w = hs.w, h = w * 0.72;
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath(); ctx.ellipse(x, y + 4, w * 0.62, 10, 0, 0, 6.29); ctx.fill();
  const walls = ['#f0e2c8', '#e8d8b8', '#f4ead2', '#e2cfae'][Math.floor(hs.hue * 4) % 4];
  ctx.fillStyle = walls;
  rr(ctx, x - w / 2, y - h, w, h, 4); ctx.fill();
  ctx.strokeStyle = 'rgba(120,90,55,0.5)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x - w / 2, y - h * 0.45); ctx.lineTo(x + w / 2, y - h * 0.45); ctx.stroke();
  const roofs = ['#b5523c', '#8a5a3c', '#5c6e8a', '#7a4a5e'];
  ctx.fillStyle = roofs[Math.floor(hs.hue * 7) % 4];
  ctx.beginPath();
  ctx.moveTo(x - w * 0.62, y - h + 4); ctx.lineTo(x, y - h - w * 0.46); ctx.lineTo(x + w * 0.62, y - h + 4);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath(); ctx.moveTo(x, y - h - w * 0.46); ctx.lineTo(x + w * 0.62, y - h + 4); ctx.lineTo(x + w * 0.2, y - h + 4); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#6e4a2a';
  rr(ctx, x - 8, y - 30, 16, 30, 6); ctx.fill();
  ctx.fillStyle = '#ffd98a'; ctx.beginPath(); ctx.arc(x + 4, y - 15, 2.2, 0, 6.29); ctx.fill();
  for (const dx of [-w * 0.32, w * 0.32]) {
    ctx.fillStyle = night > 0.35 ? '#ffca6a' : '#9fc6d8';
    rr(ctx, x + dx - 7, y - h + 14, 14, 16, 3); ctx.fill();
    ctx.strokeStyle = '#6e4a2a'; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + dx, y - h + 14); ctx.lineTo(x + dx, y - h + 30); ctx.stroke();
  }
  ctx.fillStyle = '#9a8a7a'; ctx.fillRect(x + w * 0.24, y - h - w * 0.34, 10, 22);
}

export function drawPerson(ctx, x, y, opts) {
  const { scale = 1, cloak = '#2e7d74', dir = 1, moving = false, t = 0, lantern = false, hat = null } = opts;
  const bob = moving ? Math.abs(Math.sin(t * 9)) * 3.2 : Math.sin(t * 2 + x * 0.01) * 0.8;
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath(); ctx.ellipse(x, y + 3, 15 * scale, 5.5 * scale, 0, 0, 6.29); ctx.fill();
  const yy = y - bob;
  // Boots stepping under the cloak hem.
  ctx.fillStyle = '#4a3423';
  const step = moving ? Math.sin(t * 9) * 7 : 0;
  rr(ctx, x - 9 * scale + step * scale, yy - 7 * scale, 8 * scale, 7 * scale, 3); ctx.fill();
  rr(ctx, x + 2 * scale - step * scale, yy - 7 * scale, 8 * scale, 7 * scale, 3); ctx.fill();
  // Cloak body.
  ctx.fillStyle = cloak;
  ctx.beginPath();
  ctx.moveTo(x - 13 * scale, yy - 4 * scale);
  ctx.quadraticCurveTo(x - 15 * scale, yy - 30 * scale, x - 7 * scale, yy - 40 * scale);
  ctx.lineTo(x + 7 * scale, yy - 40 * scale);
  ctx.quadraticCurveTo(x + 15 * scale, yy - 30 * scale, x + 13 * scale, yy - 4 * scale);
  ctx.quadraticCurveTo(x, yy + 1 * scale, x - 13 * scale, yy - 4 * scale);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath();
  ctx.moveTo(x - 7 * scale, yy - 40 * scale); ctx.lineTo(x - 1 * scale, yy - 40 * scale);
  ctx.lineTo(x - 4 * scale, yy - 5 * scale); ctx.lineTo(x - 11 * scale, yy - 5 * scale);
  ctx.closePath(); ctx.fill();
  // Belt + satchel.
  ctx.fillStyle = '#5e4126'; ctx.fillRect(x - 10 * scale, yy - 21 * scale, 20 * scale, 4 * scale);
  ctx.fillStyle = '#8a6844'; rr(ctx, x + dir * 8 * scale - 5 * scale, yy - 20 * scale, 10 * scale, 11 * scale, 3); ctx.fill();
  // Head, hood, scarf.
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(x, yy - 47 * scale, 9.5 * scale, 0, 6.29); ctx.fill();
  ctx.fillStyle = cloak;
  ctx.beginPath(); ctx.arc(x, yy - 49 * scale, 11 * scale, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 11 * scale, yy - 49 * scale); ctx.lineTo(x - 6 * scale, yy - 38 * scale); ctx.lineTo(x - 12 * scale, yy - 36 * scale);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8a13c';
  rr(ctx, x - 8 * scale, yy - 40 * scale, 16 * scale, 5 * scale, 2.5 * scale); ctx.fill();
  ctx.fillStyle = '#3a2a1c';
  ctx.beginPath(); ctx.arc(x + dir * 3.4 * scale, yy - 47 * scale, 1.5 * scale, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(x + dir * 7.4 * scale, yy - 47 * scale, 1.5 * scale, 0, 6.29); ctx.fill();
  if (hat === 'wide') {
    ctx.fillStyle = '#c9a45c';
    ctx.beginPath(); ctx.ellipse(x, yy - 54 * scale, 17 * scale, 4.5 * scale, 0, 0, 6.29); ctx.fill();
    rr(ctx, x - 8 * scale, yy - 64 * scale, 16 * scale, 11 * scale, 4); ctx.fill();
  }
  // Arm + carried lantern.
  const hx = x + dir * 16 * scale, hy = yy - 24 * scale + (moving ? Math.sin(t * 9) * 2.4 : 0);
  ctx.strokeStyle = cloak; ctx.lineWidth = 6 * scale; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x + dir * 8 * scale, yy - 34 * scale); ctx.lineTo(hx, hy); ctx.stroke();
  if (lantern) {
    ctx.strokeStyle = '#7a4a1e'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx + dir * 3 * scale, hy + 6 * scale); ctx.stroke();
    lanternDot(ctx, hx + dir * 3 * scale, hy + 13 * scale, 5.5 * scale, null);
  }
}

function drawCart(ctx, x, y, angle, t, moving) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(0, 16, 62, 14, 0, 0, 6.29); ctx.fill();
  // Mule.
  const trot = moving ? Math.sin(t * 11) * 5 : 0;
  ctx.strokeStyle = '#7a6a58'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  for (const [lx, ph] of [[44, 0], [56, 3.1], [76, 3.1], [88, 0]]) {
    ctx.beginPath(); ctx.moveTo(lx, 4); ctx.lineTo(lx + Math.sin(t * 11 + ph) * (moving ? 6 : 0), 24); ctx.stroke();
  }
  ctx.fillStyle = '#8d7c66';
  rr(ctx, 38, -16, 58, 26, 12); ctx.fill();
  ctx.beginPath(); ctx.ellipse(102, -20, 15, 9, 0.5, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#6e5c48';
  ctx.beginPath(); ctx.moveTo(92, -28); ctx.lineTo(88, -44); ctx.lineTo(98, -32); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(100, -30); ctx.lineTo(100, -46); ctx.lineTo(108, -32); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#5e4c38'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(38, -10); ctx.quadraticCurveTo(28, 4, 32, 20 + trot * 0.4); ctx.stroke();
  ctx.fillStyle = '#2e7d74'; rr(ctx, 52, -20, 30, 12, 4); ctx.fill(); // saddle blanket
  // Shafts + cart bed with canopy and crates.
  ctx.strokeStyle = '#6e5233'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(40, 6); ctx.lineTo(-6, 12); ctx.moveTo(40, -6); ctx.lineTo(-6, -12); ctx.stroke();
  ctx.fillStyle = '#9a7248'; rr(ctx, -52, -24, 62, 48, 6); ctx.fill();
  ctx.strokeStyle = 'rgba(70,48,24,0.55)'; ctx.lineWidth = 2;
  for (let i = -40; i < 8; i += 12) { ctx.beginPath(); ctx.moveTo(i, -24); ctx.lineTo(i, 24); ctx.stroke(); }
  ctx.fillStyle = '#b5523c';
  ctx.beginPath(); ctx.arc(-22, -18, 34, Math.PI, 0); ctx.quadraticCurveTo(-22, -34, -56, -18); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.beginPath(); ctx.arc(-22, -18, 34, Math.PI * 1.15, Math.PI * 1.55); ctx.lineTo(-22, -18); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c9a45c'; rr(ctx, -48, 6, 20, 16, 3); ctx.fill();
  ctx.fillStyle = '#7a9a5c'; rr(ctx, -26, 8, 16, 14, 3); ctx.fill();
  for (const wy of [-30, 30]) {
    ctx.fillStyle = '#5e4126';
    ctx.beginPath(); ctx.arc(-26, wy, 15, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#c9a45c'; ctx.lineWidth = 3;
    for (let sIdx = 0; sIdx < 4; sIdx++) {
      const a = t * (moving ? 6 : 0) + sIdx * Math.PI / 2;
      ctx.beginPath(); ctx.moveTo(-26, wy); ctx.lineTo(-26 + Math.cos(a) * 13, wy + Math.sin(a) * 13); ctx.stroke();
    }
    ctx.fillStyle = '#ffd98a'; ctx.beginPath(); ctx.arc(-26, wy, 4, 0, 6.29); ctx.fill();
  }
  lanternDot(ctx, 12, -26, 5, null);
  lanternDot(ctx, -56, -26, 5, null);
  ctx.restore();
}

function drawBoat(ctx, x, y, angle, t, moving) {
  ctx.save(); ctx.translate(x, y + Math.sin(t * 2.2) * 2); ctx.rotate(angle);
  ctx.strokeStyle = 'rgba(200,235,250,0.55)'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.ellipse(0, 8, 58, 20, 0, 0.2, Math.PI - 0.2); ctx.stroke();
  if (moving) {
    ctx.beginPath(); ctx.moveTo(-52, 0); ctx.lineTo(-96, -16); ctx.moveTo(-52, 4); ctx.lineTo(-96, 20); ctx.stroke();
  }
  ctx.fillStyle = '#7a5230';
  ctx.beginPath();
  ctx.moveTo(-56, 0); ctx.quadraticCurveTo(-30, 24, 18, 22); ctx.quadraticCurveTo(52, 18, 64, -4);
  ctx.quadraticCurveTo(30, 6, -10, 6); ctx.quadraticCurveTo(-40, 6, -56, 0);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#96683e';
  ctx.beginPath();
  ctx.moveTo(-50, -2); ctx.quadraticCurveTo(0, 10, 58, -5); ctx.quadraticCurveTo(28, 3, -12, 2); ctx.quadraticCurveTo(-38, 2, -50, -2);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#5e4126'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(6, 2); ctx.lineTo(6, -58); ctx.stroke();
  ctx.fillStyle = '#f4ead2';
  ctx.beginPath(); ctx.moveTo(9, -56); ctx.quadraticCurveTo(38, -34, 10, -8); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8a13c';
  ctx.beginPath(); ctx.moveTo(6, -58); ctx.lineTo(30, -52); ctx.lineTo(6, -44); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#6e5233'; ctx.lineWidth = 3.4;
  const row = moving ? Math.sin(t * 5) * 8 : 0;
  ctx.beginPath(); ctx.moveTo(-24, 2); ctx.lineTo(-44, 20 + row); ctx.stroke();
  lanternDot(ctx, 60, -14, 5.5, null);
  ctx.restore();
}

function drawLandmark(ctx, lm, x, y, S) {
  const { t, night } = S;
  const great = lm.great;
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath(); ctx.ellipse(x, y + 6, great ? 52 : 38, 12, 0, 0, 6.29); ctx.fill();
  const stone = '#9a958c', stoneD = '#7c776e', wood = '#7a5230';
  switch (lm.kind) {
    case 'town': {
      ctx.fillStyle = 'rgba(214,182,128,0.85)';
      ctx.beginPath(); ctx.ellipse(x, y, 74, 46, 0, 0, 6.29); ctx.fill();
      ctx.strokeStyle = 'rgba(160,128,80,0.8)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(x, y, 58, 34, 0, 0, 6.29); ctx.stroke();
      ctx.fillStyle = wood; ctx.fillRect(x - 4, y - 118, 8, 118);
      ctx.fillRect(x - 30, y - 112, 60, 7);
      lanternDot(ctx, x - 26, y - 92, 7, S); lanternDot(ctx, x + 26, y - 92, 7, S);
      lanternDot(ctx, x, y - 128, great ? 11 : 8, S);
      ctx.fillStyle = '#b5523c';
      ctx.beginPath(); ctx.moveTo(x, y - 118); ctx.lineTo(x + 34, y - 108 + Math.sin(t * 3) * 3); ctx.lineTo(x, y - 98); ctx.closePath(); ctx.fill();
      break;
    }
    case 'tower': case 'lighthouse': {
      const hgt = great ? 150 : 112;
      for (let i = 0; i < 5; i++) {
        const wdt = 52 - i * 5;
        ctx.fillStyle = lm.kind === 'lighthouse' ? (i % 2 ? '#c2543e' : '#f0e6d2') : (i % 2 ? stoneD : stone);
        ctx.fillRect(x - wdt / 2, y - (i + 1) * (hgt / 5), wdt, hgt / 5 + 1);
      }
      ctx.fillStyle = '#5e4a38';
      ctx.beginPath(); ctx.moveTo(x - 34, y - hgt); ctx.lineTo(x, y - hgt - 34); ctx.lineTo(x + 34, y - hgt); ctx.closePath(); ctx.fill();
      ctx.fillStyle = night > 0.3 || lm.lit ? '#ffca6a' : '#5c6e7a';
      rr(ctx, x - 7, y - hgt * 0.62, 14, 20, 6); ctx.fill();
      rr(ctx, x - 9, y - 34, 18, 34, 8); ctx.fillStyle = wood; ctx.fill();
      if (lm.lit || great) {
        lanternDot(ctx, x, y - hgt - 8, great ? 10 : 7, S);
        if (lm.lit && night > 0.25) {
          const a = t * 0.5;
          const grad = ctx.createRadialGradient(x, y - hgt - 8, 4, x, y - hgt - 8, 260);
          grad.addColorStop(0, 'rgba(255,205,110,0.30)'); grad.addColorStop(1, 'rgba(255,205,110,0)');
          ctx.fillStyle = grad;
          ctx.beginPath(); ctx.moveTo(x, y - hgt - 8);
          ctx.arc(x, y - hgt - 8, 260, a - 0.16, a + 0.16); ctx.closePath(); ctx.fill();
        }
      }
      break;
    }
    case 'windmill': {
      ctx.fillStyle = '#e8dcc2';
      ctx.beginPath(); ctx.moveTo(x - 30, y); ctx.lineTo(x - 16, y - 104); ctx.lineTo(x + 16, y - 104); ctx.lineTo(x + 30, y); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#8a5a3c';
      ctx.beginPath(); ctx.moveTo(x - 24, y - 104); ctx.lineTo(x, y - 132); ctx.lineTo(x + 24, y - 104); ctx.closePath(); ctx.fill();
      ctx.save(); ctx.translate(x, y - 112); ctx.rotate(t * 0.55);
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        ctx.fillStyle = '#f4ead2'; rr(ctx, 6, -7, 62, 14, 4); ctx.fill();
        ctx.strokeStyle = wood; ctx.lineWidth = 3; ctx.stroke();
      }
      ctx.restore();
      ctx.fillStyle = wood; rr(ctx, x - 9, y - 36, 18, 36, 7); ctx.fill();
      lanternDot(ctx, x + 24, y - 52, 5.5, S);
      break;
    }
    case 'bridge': {
      for (const dx of [-44, 44]) {
        ctx.fillStyle = stone; rr(ctx, x + dx - 13, y - 78, 26, 84, 5); ctx.fill();
        ctx.fillStyle = stoneD; ctx.fillRect(x + dx - 16, y - 86, 32, 10);
        lanternDot(ctx, x + dx, y - 98, 6.5, S);
      }
      ctx.fillStyle = '#b5523c';
      ctx.beginPath(); ctx.moveTo(x - 44, y - 78); ctx.lineTo(x + 44, y - 78); ctx.lineTo(x, y - 58); ctx.closePath(); ctx.fill();
      break;
    }
    case 'shrine': {
      ctx.fillStyle = '#a8433a';
      ctx.fillRect(x - 40, y - 84, 10, 84); ctx.fillRect(x + 30, y - 84, 10, 84);
      rr(ctx, x - 56, y - 100, 112, 13, 5); ctx.fill();
      rr(ctx, x - 46, y - 72, 92, 9, 4); ctx.fill();
      ctx.fillStyle = stone; rr(ctx, x - 20, y - 34, 40, 34, 4); ctx.fill();
      lanternDot(ctx, x - 12, y - 44, 5, S); lanternDot(ctx, x + 12, y - 44, 5, S);
      lanternDot(ctx, x, y - 112, great ? 9 : 6, S);
      break;
    }
    case 'ruins': {
      for (const [dx, hgt, tilt] of [[-42, 66, -0.06], [-12, 96, 0.03], [20, 52, 0.1], [46, 78, -0.04]]) {
        ctx.save(); ctx.translate(x + dx, y); ctx.rotate(tilt);
        ctx.fillStyle = stone; ctx.fillRect(-10, -hgt, 20, hgt);
        ctx.fillStyle = stoneD;
        for (let yy = -hgt + 14; yy < -8; yy += 18) ctx.fillRect(-10, yy, 20, 3);
        ctx.fillRect(-14, -hgt - 8, 28, 9);
        ctx.restore();
      }
      ctx.fillStyle = stoneD; rr(ctx, x - 58, y - 12, 44, 13, 6); ctx.fill();
      lanternDot(ctx, x - 12, y - 112, 6, S);
      break;
    }
    case 'gate': {
      for (const dx of [-52, 52]) {
        ctx.fillStyle = '#c9b18a'; rr(ctx, x + dx - 15, y - 116, 30, 116, 5); ctx.fill();
        ctx.fillStyle = '#a8895c'; ctx.fillRect(x + dx - 19, y - 126, 38, 12);
        lanternDot(ctx, x + dx, y - 140, 7, S);
      }
      ctx.fillStyle = '#b5523c'; rr(ctx, x - 70, y - 128, 140, 16, 6); ctx.fill();
      lanternDot(ctx, x, y - 146, 10, S);
      break;
    }
    case 'stones': {
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        const sx = x + Math.cos(a) * 52, sy = y + Math.sin(a) * 30;
        const hgt = 44 + (i % 3) * 14;
        ctx.fillStyle = i % 2 ? '#8b8fa3' : '#a3a7ba';
        ctx.beginPath();
        ctx.moveTo(sx - 11, sy); ctx.lineTo(sx - 7, sy - hgt); ctx.lineTo(sx + 8, sy - hgt - 6); ctx.lineTo(sx + 11, sy);
        ctx.closePath(); ctx.fill();
      }
      lanternDot(ctx, x, y - 34, great ? 9 : 6.5, S);
      break;
    }
    case 'observatory': {
      ctx.fillStyle = '#d8d2c4'; rr(ctx, x - 42, y - 64, 84, 64, 6); ctx.fill();
      ctx.fillStyle = '#5c6e8a';
      ctx.beginPath(); ctx.arc(x, y - 64, 44, Math.PI, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#42506a'; ctx.fillRect(x + 6, y - 108, 13, 46);
      ctx.save(); ctx.translate(x + 12, y - 96); ctx.rotate(-0.7);
      ctx.fillStyle = '#c9a45c'; rr(ctx, 0, -6, 52, 12, 5); ctx.fill();
      ctx.restore();
      ctx.fillStyle = night > 0.3 ? '#ffca6a' : '#9fc6d8';
      rr(ctx, x - 26, y - 44, 15, 18, 3); ctx.fill(); rr(ctx, x + 12, y - 44, 15, 18, 3); ctx.fill();
      ctx.fillStyle = wood; rr(ctx, x - 9, y - 34, 18, 34, 7); ctx.fill();
      lanternDot(ctx, x, y - 122, great ? 9 : 6, S);
      break;
    }
    case 'arch': {
      ctx.strokeStyle = '#c98d5c'; ctx.lineWidth = 30; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(x, y - 6, 62, Math.PI * 1.02, Math.PI * 1.98); ctx.stroke();
      ctx.strokeStyle = '#e0a870'; ctx.lineWidth = 18;
      ctx.beginPath(); ctx.arc(x, y - 6, 62, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
      lanternDot(ctx, x, y - 84, 6.5, S);
      break;
    }
    case 'dock': {
      ctx.fillStyle = wood;
      for (let i = 0; i < 6; i++) ctx.fillRect(x - 14, y - 8 + i * 17, 92, 13);
      for (const [px, py] of [[-8, 0], [70, 0], [-8, 84], [70, 84]]) {
        ctx.fillStyle = '#5e4126'; ctx.fillRect(x + px, y + py - 16, 9, 30);
      }
      ctx.fillStyle = wood; ctx.fillRect(x - 46, y - 96, 8, 96);
      lanternDot(ctx, x - 42, y - 108, 10, S);
      ctx.fillStyle = '#b5523c';
      ctx.beginPath(); ctx.moveTo(x - 42, y - 96); ctx.lineTo(x - 8, y - 88 + Math.sin(t * 3) * 3); ctx.lineTo(x - 42, y - 80); ctx.closePath(); ctx.fill();
      break;
    }
    case 'chapel': {
      ctx.fillStyle = '#efe6d4'; rr(ctx, x - 38, y - 66, 76, 66, 4); ctx.fill();
      ctx.fillStyle = '#6e7a8a';
      ctx.beginPath(); ctx.moveTo(x - 46, y - 66); ctx.lineTo(x, y - 102); ctx.lineTo(x + 46, y - 66); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#efe6d4'; rr(ctx, x - 13, y - 132, 26, 44, 3); ctx.fill();
      ctx.fillStyle = '#6e7a8a';
      ctx.beginPath(); ctx.moveTo(x - 18, y - 132); ctx.lineTo(x, y - 156); ctx.lineTo(x + 18, y - 132); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#c9a45c'; ctx.beginPath(); ctx.arc(x, y - 116, 8, 0, 6.29); ctx.fill();
      ctx.fillStyle = night > 0.3 ? '#ffca6a' : '#8fb6c9';
      rr(ctx, x - 28, y - 50, 14, 26, 7); ctx.fill(); rr(ctx, x + 14, y - 50, 14, 26, 7); ctx.fill();
      ctx.fillStyle = wood; rr(ctx, x - 9, y - 36, 18, 36, 8); ctx.fill();
      break;
    }
    case 'forge': {
      ctx.fillStyle = '#8a7a6c'; rr(ctx, x - 46, y - 58, 92, 58, 5); ctx.fill();
      ctx.fillStyle = '#5e4a38';
      ctx.beginPath(); ctx.moveTo(x - 56, y - 58); ctx.lineTo(x, y - 96); ctx.lineTo(x + 56, y - 58); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#6e5c4c'; ctx.fillRect(x + 22, y - 118, 17, 44);
      const puff = (t * 0.5) % 1;
      ctx.fillStyle = `rgba(220,215,210,${0.5 - puff * 0.4})`;
      ctx.beginPath(); ctx.arc(x + 30 + puff * 16, y - 126 - puff * 34, 8 + puff * 13, 0, 6.29); ctx.fill();
      const flicker = 0.75 + Math.sin(t * 11) * 0.15 + Math.sin(t * 23) * 0.1;
      ctx.fillStyle = `rgba(255,${Math.floor(140 * flicker)},60,0.95)`;
      rr(ctx, x - 26, y - 40, 34, 32, 9); ctx.fill();
      ctx.fillStyle = '#3c3f4a'; rr(ctx, x + 20, y - 20, 26, 12, 3); ctx.fill();
      lanternDot(ctx, x, y - 108, 10, S);
      break;
    }
    default: lanternDot(ctx, x, y - 60, 8, S);
  }
  // A lit Great Lantern throws a visible beam of belonging over its region.
  if (great && lm.lit) {
    const grad = ctx.createLinearGradient(x, y - 130, x, y - 340);
    grad.addColorStop(0, 'rgba(255,205,110,0.35)');
    grad.addColorStop(1, 'rgba(255,205,110,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(x - 7, y - 130); ctx.lineTo(x + 7, y - 130); ctx.lineTo(x + 34, y - 340); ctx.lineTo(x - 34, y - 340);
    ctx.closePath(); ctx.fill();
  }
}

// The lantern trail: a ribbon of carried light left on the ground where
// the player has actually walked — the hook, drawn. Older light is thin
// and faint; the stretch behind the hero burns bright.
function drawTrail(ctx, S) {
  const pts = S.trail || [];
  if (pts.length < 2) return;
  const { cam, t } = S;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (let pass = 0; pass < 3; pass++) {
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      if (b.x < cam.x - 60 && a.x < cam.x - 60) continue;
      if (b.x > cam.x + VIEW.w + 60 && a.x > cam.x + VIEW.w + 60) continue;
      if (b.y < cam.y - 60 && a.y < cam.y - 60) continue;
      if (b.y > cam.y + VIEW.h + 60 && a.y > cam.y + VIEW.h + 60) continue;
      const age = i / pts.length; // 0 oldest, 1 at the hero's heels
      if (pass === 0) { // warm shadow so light reads on snow and sand
        ctx.strokeStyle = `rgba(146,84,26,${0.10 + age * 0.30})`;
        ctx.lineWidth = 10 + age * 16;
      } else if (pass === 1) {
        ctx.strokeStyle = `rgba(255,170,60,${0.16 + age * 0.42})`;
        ctx.lineWidth = 7 + age * 13;
      } else {
        ctx.strokeStyle = `rgba(255,232,170,${0.35 + age * 0.65})`;
        ctx.lineWidth = 2.8 + age * 5;
      }
      ctx.beginPath();
      ctx.moveTo(a.x - cam.x, a.y - cam.y);
      ctx.lineTo(b.x - cam.x, b.y - cam.y);
      ctx.stroke();
    }
  }
  // Lantern motes hover over the freshest stretch of light.
  for (let i = Math.max(0, pts.length - 26); i < pts.length; i += 3) {
    const p = pts[i];
    const x = p.x - cam.x, y = p.y - cam.y - 10 - Math.sin(t * 2.4 + i) * 3;
    if (x < -30 || x > VIEW.w + 30 || y < -30 || y > VIEW.h + 30) continue;
    lanternDot(ctx, x, y, 3.2, S);
  }
}

export function drawWorld(ctx, S) {
  const { world, cam, player, t } = S;
  drawGround(ctx, S);
  drawRoads(ctx, S);
  drawTrail(ctx, S);

  // Ember shards sparkle above the grass.
  for (const sh of world.shards) {
    if (sh.taken) continue;
    const x = sh.x - cam.x, y = sh.y - cam.y;
    if (x < -40 || x > VIEW.w + 40 || y < -40 || y > VIEW.h + 40) continue;
    const bobY = Math.sin(t * 2.6 + sh.phase) * 4;
    lanternDot(ctx, x, y - 14 + bobY, 4.6, S);
    ctx.fillStyle = '#ff9d3c';
    ctx.save(); ctx.translate(x, y - 14 + bobY); ctx.rotate(t * 1.8 + sh.phase);
    ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(6, 0); ctx.lineTo(0, 10); ctx.lineTo(-6, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffe3ae';
    ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(3.4, 0); ctx.lineTo(0, 6); ctx.lineTo(-3.4, 0); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  // Everything standing sorts by its feet so the vale overlaps honestly.
  const items = [];
  const npcLabels = [];
  const inView = (x, y, m = 190) => x > cam.x - m && x < cam.x + VIEW.w + m && y > cam.y - m && y < cam.y + VIEW.h + m;
  // A small clearing follows the hero so the lantern-bearer never
  // disappears into a canopy.
  for (const tr of world.trees) {
    if (inView(tr.x, tr.y) && dist(player.x, player.y, tr.x, tr.y) > 84) {
      items.push({ y: tr.y, draw: () => drawTree(ctx, tr, tr.x - cam.x, tr.y - cam.y, t) });
    }
  }
  for (const rk of world.rocks) if (inView(rk.x, rk.y)) items.push({
    y: rk.y, draw: () => {
      const x = rk.x - cam.x, y = rk.y - cam.y;
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.beginPath(); ctx.ellipse(x, y + 3, 20 * rk.s, 7 * rk.s, 0, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#8f929e';
      ctx.beginPath();
      ctx.moveTo(x - 18 * rk.s, y); ctx.lineTo(x - 8 * rk.s, y - 20 * rk.s);
      ctx.lineTo(x + 10 * rk.s, y - 24 * rk.s); ctx.lineTo(x + 19 * rk.s, y);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#a8abb6';
      ctx.beginPath(); ctx.moveTo(x - 8 * rk.s, y - 20 * rk.s); ctx.lineTo(x + 10 * rk.s, y - 24 * rk.s); ctx.lineTo(x + 4 * rk.s, y); ctx.lineTo(x - 12 * rk.s, y); ctx.closePath(); ctx.fill();
    },
  });
  for (const hs of world.houses) if (inView(hs.x, hs.y)) items.push({ y: hs.y, draw: () => drawHouse(ctx, hs, hs.x - cam.x, hs.y - cam.y, S.night) });
  for (const lm of world.landmarks) if (inView(lm.x, lm.y, 300)) items.push({ y: lm.y, draw: () => drawLandmark(ctx, lm, lm.x - cam.x, lm.y - cam.y, S) });
  for (const cart of world.carts) {
    if (player.vehicle === cart) continue;
    if (inView(cart.x, cart.y)) items.push({ y: cart.y, draw: () => drawCart(ctx, cart.x - cam.x, cart.y - cam.y, cart.angle, t, false) });
  }
  for (const boat of world.boats) {
    if (player.vehicle === boat) continue;
    if (inView(boat.x, boat.y)) items.push({ y: boat.y, draw: () => drawBoat(ctx, boat.x - cam.x, boat.y - cam.y, boat.angle, t, false) });
  }
  for (const npc of world.npcs) {
    if (!inView(npc.x, npc.y)) continue;
    items.push({
      y: npc.y, draw: () => {
        drawPerson(ctx, npc.x - cam.x, npc.y - cam.y, {
          scale: 1.02, cloak: `hsl(${Math.floor(npc.hue * 360)},42%,38%)`,
          dir: Math.sin(t * 0.4 + npc.phase) > 0 ? 1 : -1, t: t + npc.phase,
          lantern: S.night > 0.3, hat: npc.id % 5 === 0 ? 'wide' : null,
        });
        if (S.screen !== 'title') npcLabels.push(npc);
      },
    });
  }
  // The player, on foot or riding — always drawn last so the hero and
  // their vehicle stay readable in a crowd of trees and roofs.
  const drawPlayer = () => {
      const x = player.x - cam.x, y = player.y - cam.y;
      // A pool of lantern light and a gold ring mark the hero at a glance.
      const pool = ctx.createRadialGradient(x, y - 8, 6, x, y - 8, 96);
      pool.addColorStop(0, 'rgba(255,205,110,0.42)');
      pool.addColorStop(1, 'rgba(255,180,80,0)');
      ctx.fillStyle = pool;
      ctx.beginPath(); ctx.ellipse(x, y - 4, 96, 44, 0, 0, 6.29); ctx.fill();
      ctx.strokeStyle = 'rgba(255,209,102,0.95)'; ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.ellipse(x, y + 4, 34 + Math.sin(t * 3.2) * 2.5, 13, 0, 0, 6.29); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,247,224,0.85)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.ellipse(x, y + 4, 27, 10, 0, 0, 6.29); ctx.stroke();
      if (player.mode === 'cart') {
        drawCart(ctx, x, y, player.angle, t, player.moving);
        drawPerson(ctx, x - Math.cos(player.angle) * 18, y - Math.sin(player.angle) * 18 - 16, {
          scale: 1.24, cloak: '#1f6f66', dir: Math.cos(player.angle) >= 0 ? 1 : -1, t, lantern: true,
        });
      } else if (player.mode === 'boat') {
        drawBoat(ctx, x, y, player.angle, t, player.moving);
        drawPerson(ctx, x - Math.cos(player.angle) * 16, y - Math.sin(player.angle) * 16 - 8, {
          scale: 1.24, cloak: '#1f6f66', dir: Math.cos(player.angle) >= 0 ? 1 : -1, t, lantern: true,
        });
      } else {
        drawPerson(ctx, x, y, {
          scale: 1.44, cloak: '#1f6f66', dir: player.dir, moving: player.moving, t, lantern: true,
        });
      }
      if (S.screen !== 'title') label(ctx, '✦ YOU', x, y - 102, 14.5, '#ffd166');
  };
  items.sort((a, b) => a.y - b.y);
  for (const it of items) it.draw();
  drawPlayer();
  // Nameplates sit above everything standing.
  for (const npc of npcLabels) {
    if (dist(player.x, player.y, npc.x, npc.y) < 250) {
      label(ctx, npc.name, npc.x - cam.x, npc.y - cam.y - 72, 14, '#ffe9bd');
      label(ctx, npc.role, npc.x - cam.x, npc.y - cam.y - 56, 11.5, 'rgba(255,240,210,0.85)', 'center', 400);
    }
    if (S.questGiverIds.has(npc.id)) {
      const bobY = Math.sin(t * 3.4) * 4;
      ctx.fillStyle = '#ffd166';
      ctx.beginPath(); ctx.arc(npc.x - cam.x, npc.y - cam.y - 98 + bobY, 11, 0, 6.29); ctx.fill();
      label(ctx, '!', npc.x - cam.x, npc.y - cam.y - 97 + bobY, 16, '#5e3c10');
    }
  }

  // Landmark nameplates for discovered places in view.
  for (const lm of world.landmarks) {
    if (S.screen === 'title' || !lm.discovered || !inView(lm.x, lm.y, 260)) continue;
    const yOff = lm.kind === 'town' ? 168 : 178;
    label(ctx, (lm.great ? '✦ ' : '') + lm.name, lm.x - cam.x, lm.y - cam.y - yOff, lm.great ? 19 : 16,
      lm.lit ? '#ffd98a' : '#fff3d6');
  }

  // Tracked-quest beacon where the errand leads.
  if (S.questTarget) {
    const qx = S.questTarget.x - cam.x, qy = S.questTarget.y - cam.y;
    if (qx > -60 && qx < VIEW.w + 60 && qy > -60 && qy < VIEW.h + 60) {
      const pulse = 26 + Math.sin(t * 4) * 6;
      ctx.strokeStyle = 'rgba(255,209,102,0.95)'; ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.ellipse(qx, qy, pulse, pulse * 0.42, 0, 0, 6.29); ctx.stroke();
      const grad = ctx.createLinearGradient(qx, qy, qx, qy - 190);
      grad.addColorStop(0, 'rgba(255,209,102,0.4)'); grad.addColorStop(1, 'rgba(255,209,102,0)');
      ctx.fillStyle = grad; ctx.fillRect(qx - 5, qy - 190, 10, 190);
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.moveTo(qx, qy - 96 + Math.sin(t * 4) * 6);
      ctx.lineTo(qx - 11, qy - 118 + Math.sin(t * 4) * 6);
      ctx.lineTo(qx + 11, qy - 118 + Math.sin(t * 4) * 6);
      ctx.closePath(); ctx.fill();
    }
  }

  drawAtmosphere(ctx, S);
}

function drawAtmosphere(ctx, S) {
  const { player, cam, t, night, weather } = S;
  const px = player.x - cam.x, py = player.y - cam.y - 30;
  // Dusk and night wash, cut back around the player's lantern.
  if (night > 0.02) {
    ctx.fillStyle = `rgba(16,22,54,${0.52 * night})`;
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    const glow = ctx.createRadialGradient(px, py, 30, px, py, 330);
    glow.addColorStop(0, `rgba(255,196,100,${0.34 * night + 0.1})`);
    glow.addColorStop(1, 'rgba(255,180,80,0)');
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = glow; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    ctx.globalCompositeOperation = 'source-over';
  } else {
    const glow = ctx.createRadialGradient(px, py, 20, px, py, 240);
    glow.addColorStop(0, 'rgba(255,205,120,0.16)');
    glow.addColorStop(1, 'rgba(255,205,120,0)');
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = glow; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    ctx.globalCompositeOperation = 'source-over';
  }
  // Weather particles, deterministic from the clock so screenshots repeat.
  if (weather === 1) { // rain
    ctx.strokeStyle = 'rgba(180,215,240,0.55)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    for (let i = 0; i < 130; i++) {
      const x = ((hash2(i, 7) * VIEW.w + t * 260) % (VIEW.w + 60)) - 30;
      const y = ((hash2(i, 13) * VIEW.h + t * 620) % (VIEW.h + 40)) - 20;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 17); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(70,90,120,0.14)'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  } else if (weather === 2) { // mist
    for (let i = 0; i < 9; i++) {
      const x = ((hash2(i, 21) * (VIEW.w + 500) + t * 22) % (VIEW.w + 500)) - 250;
      const y = hash2(i, 29) * VIEW.h;
      const g = ctx.createRadialGradient(x, y, 10, x, y, 230);
      g.addColorStop(0, 'rgba(235,242,240,0.30)'); g.addColorStop(1, 'rgba(235,242,240,0)');
      ctx.fillStyle = g; ctx.fillRect(x - 240, y - 240, 480, 480);
    }
  } else if (weather === 3) { // emberfall
    for (let i = 0; i < 90; i++) {
      const x = ((hash2(i, 31) * VIEW.w + Math.sin(t * 1.4 + i) * 26 + t * 34) % (VIEW.w + 40)) - 20;
      const y = ((hash2(i, 37) * VIEW.h + t * 66) % (VIEW.h + 30)) - 15;
      ctx.fillStyle = i % 3 ? 'rgba(255,170,80,0.85)' : 'rgba(255,120,70,0.8)';
      ctx.beginPath(); ctx.arc(x, y, 2.4 + hash2(i, 41) * 2.2, 0, 6.29); ctx.fill();
    }
  }
  // Soft vignette.
  const vg = ctx.createRadialGradient(VIEW.w / 2, VIEW.h / 2, VIEW.h * 0.52, VIEW.w / 2, VIEW.h / 2, VIEW.h * 0.98);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(10,10,20,0.30)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
}
