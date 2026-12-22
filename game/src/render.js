// render.js — draws the whole broadcast frame: one room in a single frame,
// three locks on its door, the inventory, minimap, scorebug and ticker.

import { ROOMS, DIAL_SYMBOLS, CENSUS, censusStrip, censusStats, itemById, guardiansInRoom, COMMENTARY } from './content.js';
import { currentRoom, locksOpenCount } from './state.js';

export const W = 1280;
export const H = 720;
export const SCENE = { x: 36, y: 84, w: 908, h: 500 };
export const PANEL = { x: 958, y: 84, w: 286, h: 500 };
export const DOOR = { x: 796, y: 126, w: 100, h: 330 };

export function propRect(prop) {
  return { x: SCENE.x + prop.x, y: SCENE.y + prop.y, w: prop.w, h: prop.h };
}

export function lockRects() {
  const dx = SCENE.x + DOOR.x;
  const dy = SCENE.y + DOOR.y;
  return {
    keypad: { x: dx + 12, y: dy + 40, w: 76, h: 64 },
    dial: { x: dx + 12, y: dy + 122, w: 76, h: 64 },
    key: { x: dx + 12, y: dy + 204, w: 76, h: 64 },
  };
}

export function inventorySlots(state) {
  const slots = [];
  const y = 628;
  state.inventory.forEach((id, i) => {
    slots.push({ id, x: 36 + i * 74, y, w: 66, h: 44 });
  });
  return slots;
}

export function keypadButtons() {
  const bx = 470;
  const by = 210;
  const out = [];
  const labels = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '⌫'];
  labels.forEach((label, i) => {
    out.push({ label, x: bx + (i % 3) * 72, y: by + Math.floor(i / 3) * 62, w: 62, h: 52 });
  });
  return out;
}

export function dialButtons() {
  const out = [];
  for (let i = 0; i < 3; i++) {
    const cx = 430 + i * 170;
    out.push({ index: i, dir: 1, x: cx - 30, y: 210, w: 60, h: 34, label: '▲' });
    out.push({ index: i, dir: -1, x: cx - 30, y: 330, w: 60, h: 34, label: '▼' });
  }
  out.push({ submit: true, x: 500, y: 400, w: 220, h: 44, label: 'TRY THE RINGS' });
  return out;
}

export function overlayCloseRect() {
  return { x: 820, y: 130, w: 40, h: 36 };
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function shade(ctx, x, y, w, h, top, bottom) {
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, top);
  g.addColorStop(1, bottom);
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
}

function shadowEllipse(ctx, x, y, w) {
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(x + w / 2, y, w / 2, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}


// Deterministic pseudo-random from an integer seed (stable starfields/dust).
function seeded(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function goldText(ctx, text, x, y, font) {
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.85)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 4;
  const g = ctx.createLinearGradient(x, y - 60, x, y + 10);
  g.addColorStop(0, '#fff3c8');
  g.addColorStop(0.45, '#ffd76a');
  g.addColorStop(1, '#c98f2e');
  ctx.fillStyle = g;
  ctx.fillText(text, x, y);
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = 'rgba(58,36,8,0.55)';
  ctx.lineWidth = 1.2;
  ctx.strokeText(text, x, y);
  ctx.restore();
}

function goldTextLeft(ctx, text, x, y, font) {
  ctx.save();
  ctx.font = font;
  ctx.textAlign = 'left';
  ctx.shadowColor = 'rgba(0,0,0,0.8)';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 2;
  const g = ctx.createLinearGradient(x, y - 24, x, y + 4);
  g.addColorStop(0, '#fff3c8'); g.addColorStop(0.5, '#ffd76a'); g.addColorStop(1, '#c98f2e');
  ctx.fillStyle = g;
  ctx.fillText(text, x, y);
  ctx.restore();
}

function archPath(ctx, x, y, w, h) {
  const r = w / 2;
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x, y + r);
  ctx.arc(x + r, y + r, r, Math.PI, 0);
  ctx.lineTo(x + w, y + h);
  ctx.closePath();
}

// A tall arched window full of dawn: indigo night at the top melting into
// an orange horizon, stars, a crescent moon, the rising sun and tower
// silhouettes. The one focal light source of the whole frame.
function drawDawnWindow(ctx, x, y, w, h, t) {
  ctx.save();
  archPath(ctx, x, y, w, h);
  ctx.clip();
  const sky = ctx.createLinearGradient(x, y, x, y + h);
  sky.addColorStop(0, '#101a3e');
  sky.addColorStop(0.38, '#2c2a5e');
  sky.addColorStop(0.62, '#7a3a63');
  sky.addColorStop(0.82, '#d96a4a');
  sky.addColorStop(1, '#ffb35c');
  ctx.fillStyle = sky;
  ctx.fillRect(x, y, w, h);
  // stars fading toward the horizon
  for (let i = 0; i < 90; i++) {
    const sx = x + seeded(i * 3 + 1) * w;
    const sy = y + seeded(i * 3 + 2) * h * 0.62;
    const tw = 0.45 + 0.55 * Math.abs(Math.sin(t * 1.4 + i));
    ctx.fillStyle = `rgba(255,244,214,${(0.85 - (sy - y) / h) * tw})`;
    const r = seeded(i * 3 + 3) > 0.85 ? 2.2 : 1.2;
    ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fill();
  }
  // crescent moon, upper right
  const mx = x + w * 0.78;
  const my = y + h * 0.2;
  ctx.fillStyle = '#f4ecd2';
  ctx.beginPath(); ctx.arc(mx, my, w * 0.055, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#232457';
  ctx.beginPath(); ctx.arc(mx + w * 0.028, my - w * 0.012, w * 0.048, 0, Math.PI * 2); ctx.fill();
  // rising sun + halo, low centre
  const sunX = x + w / 2;
  const sunY = y + h * 0.86;
  const halo = ctx.createRadialGradient(sunX, sunY, 6, sunX, sunY, w * 0.62);
  halo.addColorStop(0, 'rgba(255,236,180,0.95)');
  halo.addColorStop(0.25, 'rgba(255,190,100,0.55)');
  halo.addColorStop(1, 'rgba(255,150,70,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#fff0bc';
  ctx.beginPath(); ctx.arc(sunX, sunY, w * 0.115, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath(); ctx.arc(sunX, sunY, w * 0.09, 0, Math.PI * 2); ctx.fill();
  // distant rooftops / tower silhouettes
  ctx.fillStyle = 'rgba(24,16,44,0.92)';
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x, y + h * 0.9);
  ctx.lineTo(x + w * 0.16, y + h * 0.9); ctx.lineTo(x + w * 0.16, y + h * 0.8);
  ctx.lineTo(x + w * 0.22, y + h * 0.74); ctx.lineTo(x + w * 0.28, y + h * 0.8);
  ctx.lineTo(x + w * 0.28, y + h * 0.92);
  ctx.lineTo(x + w * 0.68, y + h * 0.92);
  ctx.lineTo(x + w * 0.72, y + h * 0.78); ctx.lineTo(x + w * 0.8, y + h * 0.72);
  ctx.lineTo(x + w * 0.88, y + h * 0.78); ctx.lineTo(x + w * 0.88, y + h * 0.9);
  ctx.lineTo(x + w, y + h * 0.9); ctx.lineTo(x + w, y + h);
  ctx.closePath(); ctx.fill();
  // mullions: centre + side uprights, transom, arch spokes
  ctx.strokeStyle = 'rgba(20,14,30,0.9)';
  ctx.lineWidth = Math.max(4, w * 0.016);
  [0.25, 0.5, 0.75].forEach((f) => {
    ctx.beginPath(); ctx.moveTo(x + w * f, y + h * 0.06); ctx.lineTo(x + w * f, y + h); ctx.stroke();
  });
  [0.42, 0.68].forEach((f) => {
    ctx.beginPath(); ctx.moveTo(x, y + h * f); ctx.lineTo(x + w, y + h * f); ctx.stroke();
  });
  ctx.restore();
  // brass frame: outer + inner arch
  archPath(ctx, x, y, w, h);
  ctx.strokeStyle = '#3a2a12'; ctx.lineWidth = 12; ctx.stroke();
  archPath(ctx, x, y, w, h);
  ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 5; ctx.stroke();
  archPath(ctx, x + 9, y + 9, w - 18, h - 9);
  ctx.strokeStyle = 'rgba(255,215,106,0.5)'; ctx.lineWidth = 2; ctx.stroke();
  // sill
  const sill = ctx.createLinearGradient(x - 14, 0, x + w + 14, 0);
  sill.addColorStop(0, '#5a4020'); sill.addColorStop(0.5, '#a87c3a'); sill.addColorStop(1, '#4a3420');
  ctx.fillStyle = sill;
  rr(ctx, x - 14, y + h, w + 28, 14, 4); ctx.fill();
}

function drawOwl(ctx, cx, cy, s, t) {
  // The Counterweight Owl, perched and watching. s = body height.
  ctx.save();
  ctx.translate(cx, cy);
  const bob = Math.sin(t * 1.6) * s * 0.015;
  ctx.translate(0, bob);
  // tail + body
  const body = ctx.createLinearGradient(0, -s * 0.55, 0, s * 0.55);
  body.addColorStop(0, '#6a4a5e'); body.addColorStop(1, '#3a2a3e');
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.ellipse(0, 0, s * 0.34, s * 0.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8dcc0';
  ctx.beginPath(); ctx.ellipse(0, s * 0.16, s * 0.2, s * 0.3, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(106,74,94,0.7)';
  for (let i = 0; i < 4; i++) {
    ctx.beginPath(); ctx.ellipse(0, s * (0.02 + i * 0.11), s * 0.11, s * 0.035, 0, 0, Math.PI); ctx.fill();
  }
  // wings
  ctx.fillStyle = '#4a3448';
  ctx.beginPath(); ctx.ellipse(-s * 0.3, s * 0.05, s * 0.13, s * 0.36, 0.25, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(s * 0.3, s * 0.05, s * 0.13, s * 0.36, -0.25, 0, Math.PI * 2); ctx.fill();
  // ear tufts + face disc
  ctx.fillStyle = '#543c50';
  ctx.beginPath(); ctx.moveTo(-s * 0.3, -s * 0.34); ctx.lineTo(-s * 0.36, -s * 0.58); ctx.lineTo(-s * 0.12, -s * 0.44); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(s * 0.3, -s * 0.34); ctx.lineTo(s * 0.36, -s * 0.58); ctx.lineTo(s * 0.12, -s * 0.44); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f2e8d0';
  ctx.beginPath(); ctx.ellipse(0, -s * 0.3, s * 0.27, s * 0.24, 0, 0, Math.PI * 2); ctx.fill();
  // huge amber eyes
  [-1, 1].forEach((side) => {
    const ex = side * s * 0.13;
    const ey = -s * 0.32;
    ctx.fillStyle = '#ffb35c';
    ctx.beginPath(); ctx.arc(ex, ey, s * 0.105, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1a1024';
    ctx.beginPath(); ctx.arc(ex, ey, s * 0.058, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(ex - s * 0.025, ey - s * 0.03, s * 0.02, 0, Math.PI * 2); ctx.fill();
  });
  // beak + feet
  ctx.fillStyle = '#d98a3a';
  ctx.beginPath(); ctx.moveTo(-s * 0.05, -s * 0.2); ctx.lineTo(s * 0.05, -s * 0.2); ctx.lineTo(0, -s * 0.11); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#d98a3a'; ctx.lineWidth = Math.max(2, s * 0.035); ctx.lineCap = 'round';
  [-1, 1].forEach((side) => {
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(side * s * 0.13, s * 0.48);
      ctx.lineTo(side * s * 0.13 + i * s * 0.07, s * 0.56);
      ctx.stroke();
    }
  });
  ctx.restore();
}

function drawRoomShell(ctx, room, t) {
  const { x, y, w, h } = SCENE;
  const p = room.palette;
  // back wall
  shade(ctx, x + 150, y + 40, w - 300, h - 190, p.wall, p.wallDark);
  // side walls (perspective)
  ctx.fillStyle = p.wallDark;
  ctx.beginPath();
  ctx.moveTo(x, y); ctx.lineTo(x + 150, y + 40); ctx.lineTo(x + 150, y + h - 150); ctx.lineTo(x, y + h);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + w, y); ctx.lineTo(x + w - 150, y + 40); ctx.lineTo(x + w - 150, y + h - 150); ctx.lineTo(x + w, y + h);
  ctx.closePath(); ctx.fill();
  // ceiling beams
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w - 150, y + 40); ctx.lineTo(x + 150, y + 40);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = p.trim;
  ctx.lineWidth = 5;
  for (let i = 0; i < 4; i++) {
    const bx = x + 190 + i * 180;
    ctx.beginPath(); ctx.moveTo(bx, y + 4); ctx.lineTo(bx - 18, y + 40); ctx.stroke();
  }
  // floor with converging planks
  const fy = y + h - 150;
  shade(ctx, x, fy, w, 150, p.floor, '#241a10');
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 10; i++) {
    const fx = x + 150 + (i * (w - 300)) / 10;
    ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(x + (i * w) / 10, y + h); ctx.stroke();
  }
  for (let i = 1; i < 4; i++) {
    const yy = fy + i * i * 9;
    ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x + w, yy); ctx.stroke();
  }
  // rug
  ctx.save();
  ctx.fillStyle = 'rgba(140,50,60,0.55)';
  ctx.beginPath();
  ctx.moveTo(x + 300, fy + 18); ctx.lineTo(x + 620, fy + 18); ctx.lineTo(x + 690, y + h - 12); ctx.lineTo(x + 230, y + h - 12);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = p.accent; ctx.lineWidth = 2; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,215,140,0.4)'; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + 330, fy + 30); ctx.lineTo(x + 590, fy + 30); ctx.lineTo(x + 648, y + h - 24); ctx.lineTo(x + 272, y + h - 24);
  ctx.closePath(); ctx.stroke();
  ctx.fillStyle = 'rgba(255,215,140,0.35)';
  ctx.beginPath(); ctx.arc(x + 460, fy + 76, 9, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // lamp glow
  const glow = ctx.createRadialGradient(x + w / 2, y + 150, 30, x + w / 2, y + 150, 520);
  glow.addColorStop(0, 'rgba(255,220,150,0.32)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x, y, w, h);
  // hanging lamp
  ctx.strokeStyle = '#111';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w / 2, y + 66); ctx.stroke();
  const lamp = ctx.createRadialGradient(x + w / 2, y + 84, 4, x + w / 2, y + 84, 60);
  lamp.addColorStop(0, p.glow);
  lamp.addColorStop(1, 'rgba(255,200,100,0)');
  ctx.fillStyle = lamp;
  ctx.beginPath(); ctx.arc(x + w / 2, y + 84, 60, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = p.accent;
  ctx.beginPath(); ctx.arc(x + w / 2, y + 80, 13 + Math.sin(t * 2) * 1.2, 0, Math.PI * 2); ctx.fill();
  // wall trim line
  ctx.strokeStyle = p.trim;
  ctx.lineWidth = 3;
  ctx.strokeRect(x + 150, y + 40, w - 300, h - 190);
  // wall panelling on the back wall + wainscot rail
  ctx.save();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    const px = x + 172 + i * ((w - 344) / 4);
    ctx.strokeRect(px, y + 62, (w - 344) / 4 - 22, h - 300);
    ctx.strokeStyle = 'rgba(255,235,190,0.10)';
    ctx.strokeRect(px + 3, y + 65, (w - 344) / 4 - 28, h - 306);
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  }
  shade(ctx, x + 150, y + h - 196, w - 300, 46, 'rgba(0,0,0,0.28)', 'rgba(0,0,0,0.45)');
  ctx.fillStyle = p.trim;
  ctx.fillRect(x + 150, y + h - 198, w - 300, 4);
  // candle sconces on both side walls
  [[x + 66, y + 150], [x + w - 66, y + 150]].forEach(([sx, sy], i) => {
    const flicker = Math.sin(t * 7 + i * 2.4) * 1.6;
    const halo = ctx.createRadialGradient(sx, sy, 2, sx, sy, 92);
    halo.addColorStop(0, 'rgba(255,214,140,0.5)');
    halo.addColorStop(1, 'rgba(255,180,90,0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(sx, sy, 92, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2a1c0e';
    ctx.fillRect(sx - 3, sy + 8, 6, 26);
    ctx.fillStyle = '#e8dcc0';
    ctx.fillRect(sx - 4, sy - 8, 8, 18);
    ctx.fillStyle = '#ffca6a';
    ctx.beginPath(); ctx.ellipse(sx + flicker * 0.4, sy - 15, 4.5, 8 + flicker, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff3c8';
    ctx.beginPath(); ctx.ellipse(sx + flicker * 0.4, sy - 12, 2, 4, 0, 0, Math.PI * 2); ctx.fill();
  });
  // dust motes drifting in the lamp light
  ctx.fillStyle = 'rgba(255,236,190,0.5)';
  for (let i = 0; i < 26; i++) {
    const mx = x + 90 + seeded(i * 7 + 1) * (w - 180);
    const my = y + 70 + ((seeded(i * 7 + 2) * (h - 220) + t * (4 + seeded(i) * 5)) % (h - 220));
    ctx.beginPath(); ctx.arc(mx + Math.sin(t * 0.7 + i) * 6, my, 1.3, 0, Math.PI * 2); ctx.fill();
  }
  // vignette: corners fall away, centre holds the eye
  const vig = ctx.createRadialGradient(x + w / 2, y + h / 2, h * 0.42, x + w / 2, y + h / 2, w * 0.72);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(2,3,10,0.5)');
  ctx.fillStyle = vig;
  ctx.fillRect(x, y, w, h);
  ctx.restore();
}

function drawDoor(ctx, state, t) {
  const room = currentRoom(state);
  const dx = SCENE.x + DOOR.x;
  const dy = SCENE.y + DOOR.y;
  shadowEllipse(ctx, dx - 6, dy + DOOR.h + 8, DOOR.w + 12);
  // dawn light leaking around the door frame
  ctx.save();
  ctx.shadowColor = 'rgba(255,170,80,0.85)';
  ctx.shadowBlur = 26;
  ctx.strokeStyle = 'rgba(255,190,100,0.75)';
  ctx.lineWidth = 3;
  archPath(ctx, dx - 3, dy - 8, DOOR.w + 6, DOOR.h + 8);
  ctx.stroke();
  ctx.restore();
  const g = ctx.createLinearGradient(dx, dy, dx + DOOR.w, dy);
  g.addColorStop(0, '#5a4028'); g.addColorStop(0.5, '#86643c'); g.addColorStop(1, '#4a3420');
  ctx.fillStyle = g;
  archPath(ctx, dx, dy - 6, DOOR.w, DOOR.h + 6); ctx.fill();
  ctx.strokeStyle = '#2a1c0e'; ctx.lineWidth = 3; ctx.stroke();
  archPath(ctx, dx + 5, dy - 1, DOOR.w - 10, DOOR.h + 1);
  ctx.strokeStyle = 'rgba(217,164,65,0.65)'; ctx.lineWidth = 2; ctx.stroke();
  // brass bands + rivets
  [0.16, 0.52, 0.88].forEach((f) => {
    const by = dy + DOOR.h * f;
    const band = ctx.createLinearGradient(dx, by, dx, by + 13);
    band.addColorStop(0, '#a87c3a'); band.addColorStop(0.5, '#e8c26a'); band.addColorStop(1, '#7a5a26');
    ctx.fillStyle = band;
    ctx.fillRect(dx + 3, by, DOOR.w - 6, 13);
    ctx.fillStyle = '#3a2a12';
    for (let i = 0; i < 5; i++) {
      ctx.beginPath(); ctx.arc(dx + 12 + i * (DOOR.w - 24) / 4, by + 6.5, 2.6, 0, Math.PI * 2); ctx.fill();
    }
  });
  // light pool under the door
  const pool = ctx.createRadialGradient(dx + DOOR.w / 2, dy + DOOR.h + 4, 4, dx + DOOR.w / 2, dy + DOOR.h + 4, 86);
  pool.addColorStop(0, 'rgba(255,190,100,0.4)');
  pool.addColorStop(1, 'rgba(255,170,80,0)');
  ctx.fillStyle = pool;
  ctx.beginPath(); ctx.ellipse(dx + DOOR.w / 2, dy + DOOR.h + 6, 86, 16, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 2;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(dx + (i * DOOR.w) / 4, dy + 6); ctx.lineTo(dx + (i * DOOR.w) / 4, dy + DOOR.h - 6); ctx.stroke();
  }
  ctx.fillStyle = room.palette.accent;
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('EXIT', dx + DOOR.w / 2, dy + 22);
  const rects = lockRects();
  const drawLockCard = (rect, title, open, glyph) => {
    ctx.fillStyle = open ? 'rgba(60,160,90,0.92)' : 'rgba(20,24,40,0.92)';
    rr(ctx, rect.x, rect.y, rect.w, rect.h, 7); ctx.fill();
    ctx.strokeStyle = open ? '#b8ffc8' : room.palette.accent; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 11px Verdana, sans-serif';
    ctx.fillText(title, rect.x + rect.w / 2, rect.y + 15);
    if (open) {
      ctx.font = 'bold 26px Verdana, sans-serif';
      ctx.fillText('✓', rect.x + rect.w / 2, rect.y + 45);
    } else {
      ctx.font = '24px Verdana, sans-serif';
      ctx.fillStyle = '#ffd76a';
      ctx.fillText('🔒', rect.x + rect.w / 2 - 13, rect.y + 45);
      ctx.fillStyle = '#fff';
      ctx.font = '19px Verdana, sans-serif';
      ctx.fillText(glyph, rect.x + rect.w / 2 + 15, rect.y + 44);
    }
    ctx.fillStyle = open ? '#dfffe6' : '#ffb3a0';
    ctx.font = 'bold 9px Verdana, sans-serif';
    ctx.fillText(open ? 'OPEN' : 'LOCKED', rect.x + rect.w / 2, rect.y + 59);
  };
  drawLockCard(rects.keypad, 'KEYPAD', state.locks.keypad, '▦');
  drawLockCard(rects.dial, 'DIAL', state.locks.dial, '◎');
  drawLockCard(rects.key, 'KEY', state.locks.key, '⚷');
  if (locksOpenCount(state) === 3) {
    ctx.fillStyle = `rgba(255,230,160,${0.25 + Math.sin(t * 3) * 0.08})`;
    ctx.fillRect(dx + 4, dy + 4, DOOR.w - 8, DOOR.h - 8);
  }
}

function drawProp(ctx, state, prop, t, hovered) {
  const r = propRect(prop);
  const room = currentRoom(state);
  const p = room.palette;
  shadowEllipse(ctx, r.x, r.y + r.h + 4, r.w);
  ctx.save();
  switch (prop.kind) {
    case 'chart': {
      shade(ctx, r.x - 6, r.y - 6, r.w + 12, r.h + 12, '#8a6438', '#4a3420');
      shade(ctx, r.x, r.y, r.w, r.h, '#1a2c58', '#0b1530');
      ctx.strokeStyle = p.accent; ctx.lineWidth = 2; ctx.strokeRect(r.x, r.y, r.w, r.h);
      for (let i = 0; i < 26; i++) {
        ctx.fillStyle = `rgba(220,235,255,${0.25 + seeded(i * 5) * 0.5})`;
        ctx.beginPath(); ctx.arc(r.x + seeded(i * 5 + 1) * r.w, r.y + seeded(i * 5 + 2) * r.h, 1.1, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#dfeaff';
      const stars = [[0.2, 0.3], [0.45, 0.18], [0.62, 0.5], [0.82, 0.28], [0.35, 0.66], [0.7, 0.78]];
      stars.forEach(([sx, sy], i) => {
        if (i < 4) {
          const halo = ctx.createRadialGradient(r.x + sx * r.w, r.y + sy * r.h, 1, r.x + sx * r.w, r.y + sy * r.h, 15);
          halo.addColorStop(0, 'rgba(255,240,190,0.9)');
          halo.addColorStop(1, 'rgba(255,220,140,0)');
          ctx.fillStyle = halo;
          ctx.beginPath(); ctx.arc(r.x + sx * r.w, r.y + sy * r.h, 15, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#fff3c8';
        }
        ctx.beginPath(); ctx.arc(r.x + sx * r.w, r.y + sy * r.h, i < 4 ? 4.5 : 2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#dfeaff';
      });
      ctx.strokeStyle = 'rgba(160,200,255,0.7)'; ctx.lineWidth = 1.5;
      ctx.beginPath();
      stars.slice(0, 4).forEach(([sx, sy], i) => {
        if (i === 0) ctx.moveTo(r.x + sx * r.w, r.y + sy * r.h); else ctx.lineTo(r.x + sx * r.w, r.y + sy * r.h);
      });
      ctx.stroke();
      if (prop.id === 'chart') {
        ctx.fillStyle = 'rgba(8,12,28,0.75)';
        rr(ctx, r.x + 8, r.y + r.h - 34, 104, 26, 6); ctx.fill();
        ctx.strokeStyle = 'rgba(255,215,106,0.6)'; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 18px Verdana, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('4 · 2 · 1 · 7', r.x + 60, r.y + r.h - 15);
      }
      if (prop.id === 'chart' && state.mothCover > 0) {
        ctx.fillStyle = 'rgba(230,220,200,0.95)';
        ctx.beginPath(); ctx.ellipse(r.x + r.w / 2, r.y + r.h / 2, 34, 16, 0.4, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(r.x + r.w / 2, r.y + r.h / 2, 34, 16, -0.4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#333'; ctx.font = 'bold 11px Verdana, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('MOTH!', r.x + r.w / 2, r.y + r.h / 2 + 4);
      }
      break;
    }
    case 'desk': {
      shade(ctx, r.x, r.y + 18, r.w, r.h - 18, '#6a4a2a', '#3d2a16');
      shade(ctx, r.x - 6, r.y, r.w + 12, 22, '#8a6438', '#5a4020');
      ctx.fillStyle = '#2e2010';
      ctx.fillRect(r.x + 14, r.y + 34, r.w * 0.4, 26);
      ctx.fillRect(r.x + r.w * 0.56, r.y + 34, r.w * 0.36, 26);
      ctx.fillStyle = p.accent;
      ctx.beginPath(); ctx.arc(r.x + 14 + r.w * 0.2, r.y + 47, 4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(r.x + r.w * 0.74, r.y + 47, 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e8e0c8';
      ctx.fillRect(r.x + r.w * 0.3, r.y - 6, 46, 14);
      ctx.fillStyle = '#7a2a2a'; ctx.fillRect(r.x + r.w * 0.62, r.y - 4, 30, 10);
      ctx.fillStyle = '#2a4a6a'; ctx.fillRect(r.x + r.w * 0.64, r.y - 12, 26, 8);
      // lit candle with halo
      const candleX = r.x + r.w * 0.14;
      const halo = ctx.createRadialGradient(candleX, r.y - 22, 2, candleX, r.y - 22, 54);
      halo.addColorStop(0, 'rgba(255,214,140,0.55)');
      halo.addColorStop(1, 'rgba(255,180,90,0)');
      ctx.fillStyle = halo;
      ctx.beginPath(); ctx.arc(candleX, r.y - 22, 54, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e8dcc0'; ctx.fillRect(candleX - 4, r.y - 18, 8, 18);
      ctx.fillStyle = '#ffca6a';
      ctx.beginPath(); ctx.ellipse(candleX + Math.sin(t * 8) * 0.8, r.y - 25, 3.6, 7, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,235,190,0.16)';
      ctx.fillRect(r.x, r.y + 18, r.w, 5);
      break;
    }
    case 'vent': {
      shade(ctx, r.x, r.y, r.w, r.h, '#5a6672', '#333c46');
      ctx.strokeStyle = '#161c22'; ctx.lineWidth = 3; ctx.strokeRect(r.x, r.y, r.w, r.h);
      ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = 4;
      for (let i = 1; i < 5; i++) {
        ctx.beginPath(); ctx.moveTo(r.x + 8, r.y + (i * r.h) / 5); ctx.lineTo(r.x + r.w - 8, r.y + (i * r.h) / 5); ctx.stroke();
      }
      ctx.fillStyle = p.accent;
      [[8, 8], [r.w - 8, 8], [8, r.h - 8], [r.w - 8, r.h - 8]].forEach(([cx, cy]) => {
        ctx.beginPath(); ctx.arc(r.x + cx, r.y + cy, 3.5, 0, Math.PI * 2); ctx.fill();
      });
      break;
    }
    case 'painting': {
      shade(ctx, r.x - 6, r.y - 6, r.w + 12, r.h + 12, '#8a6438', '#4a3420');
      shade(ctx, r.x, r.y, r.w, r.h, '#45336e', '#1d1533');
      ctx.strokeStyle = p.accent; ctx.lineWidth = 3; ctx.strokeRect(r.x, r.y, r.w, r.h);
      const sunHalo = ctx.createRadialGradient(r.x + r.w * 0.25, r.y + r.h * 0.45, 4, r.x + r.w * 0.25, r.y + r.h * 0.45, 44);
      sunHalo.addColorStop(0, 'rgba(255,215,106,0.75)');
      sunHalo.addColorStop(1, 'rgba(255,180,80,0)');
      ctx.fillStyle = sunHalo;
      ctx.beginPath(); ctx.arc(r.x + r.w * 0.25, r.y + r.h * 0.45, 44, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + t * 0.15;
        ctx.beginPath();
        ctx.moveTo(r.x + r.w * 0.25 + Math.cos(a) * 20, r.y + r.h * 0.45 + Math.sin(a) * 20);
        ctx.lineTo(r.x + r.w * 0.25 + Math.cos(a) * 27, r.y + r.h * 0.45 + Math.sin(a) * 27);
        ctx.stroke();
      }
      ctx.fillStyle = '#ffd76a';
      ctx.beginPath(); ctx.arc(r.x + r.w * 0.25, r.y + r.h * 0.45, 16, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#dfe8ff';
      ctx.beginPath(); ctx.arc(r.x + r.w * 0.55, r.y + r.h * 0.45, 13, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#3a2c5e';
      ctx.beginPath(); ctx.arc(r.x + r.w * 0.55 + 6, r.y + r.h * 0.45 - 3, 11, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff3c8';
      ctx.save();
      ctx.shadowColor = 'rgba(255,240,190,0.95)'; ctx.shadowBlur = 14;
      ctx.font = '30px Verdana, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('★', r.x + r.w * 0.8, r.y + r.h * 0.56);
      ctx.restore();
      break;
    }
    case 'clock': {
      ctx.fillStyle = '#4a3420';
      rr(ctx, r.x, r.y, r.w, r.h, 10); ctx.fill();
      ctx.strokeStyle = p.trim; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = '#f2e8d0';
      ctx.beginPath(); ctx.arc(r.x + r.w / 2, r.y + r.h * 0.38, r.w * 0.32, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#8a6a34'; ctx.lineWidth = 2;
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(r.x + r.w / 2 + Math.cos(a) * r.w * 0.27, r.y + r.h * 0.38 + Math.sin(a) * r.w * 0.27);
        ctx.lineTo(r.x + r.w / 2 + Math.cos(a) * r.w * 0.31, r.y + r.h * 0.38 + Math.sin(a) * r.w * 0.31);
        ctx.stroke();
      }
      ctx.strokeStyle = '#333'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(r.x + r.w / 2, r.y + r.h * 0.38);
      ctx.lineTo(r.x + r.w / 2 + Math.sin(t * 0.5) * 4, r.y + r.h * 0.38 - r.w * 0.24); ctx.stroke();
      // swinging pendulum
      const swing = Math.sin(t * 2.2) * 0.32;
      const px = r.x + r.w / 2 + Math.sin(swing) * r.h * 0.3;
      const py = r.y + r.h * 0.52 + Math.cos(swing) * r.h * 0.3;
      ctx.strokeStyle = '#c9a13a'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(r.x + r.w / 2, r.y + r.h * 0.52); ctx.lineTo(px, py); ctx.stroke();
      const bob = ctx.createRadialGradient(px - 3, py - 3, 2, px, py, 11);
      bob.addColorStop(0, '#ffe9a8'); bob.addColorStop(1, '#8a6438');
      ctx.fillStyle = bob;
      ctx.beginPath(); ctx.arc(px, py, 10, 0, Math.PI * 2); ctx.fill();
      if (room.dawnNumber) {
        ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 15px Georgia, serif'; ctx.textAlign = 'center';
        ctx.fillText(String(room.dawnNumber), r.x + r.w / 2, r.y + r.h * 0.97);
      }
      break;
    }
    case 'telescope': {
      ctx.strokeStyle = '#222'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(r.x + r.w * 0.45, r.y + r.h * 0.55); ctx.lineTo(r.x + r.w * 0.2, r.y + r.h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(r.x + r.w * 0.45, r.y + r.h * 0.55); ctx.lineTo(r.x + r.w * 0.7, r.y + r.h); ctx.stroke();
      ctx.save();
      ctx.translate(r.x + r.w * 0.5, r.y + r.h * 0.35);
      ctx.rotate(-0.5);
      const g = ctx.createLinearGradient(-70, 0, 70, 0);
      g.addColorStop(0, '#8a6438'); g.addColorStop(0.5, '#d9a441'); g.addColorStop(1, '#6a4a20');
      ctx.fillStyle = g;
      rr(ctx, -75, -13, 150, 26, 10); ctx.fill();
      ctx.strokeStyle = 'rgba(58,36,8,0.8)'; ctx.lineWidth = 2; ctx.stroke();
      [-52, -14, 26, 58].forEach((bx) => {
        const band = ctx.createLinearGradient(bx, -14, bx + 9, -14);
        band.addColorStop(0, '#7a5a26'); band.addColorStop(0.5, '#ffe9a8'); band.addColorStop(1, '#7a5a26');
        ctx.fillStyle = band;
        ctx.fillRect(bx, -14, 9, 28);
      });
      ctx.fillStyle = 'rgba(255,243,200,0.5)';
      ctx.fillRect(-70, -10, 138, 5);
      // finder scope
      ctx.fillStyle = '#5a4020';
      rr(ctx, 6, -26, 52, 9, 4); ctx.fill();
      ctx.fillStyle = '#9fd8ff';
      ctx.beginPath(); ctx.arc(72, 0, 10, 0, Math.PI * 2); ctx.fill();
      ctx.save();
      ctx.shadowColor = 'rgba(160,220,255,0.95)'; ctx.shadowBlur = 18;
      ctx.fillStyle = '#dff4ff';
      ctx.beginPath(); ctx.arc(72, 0, 5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.restore();
      // mount hub
      ctx.fillStyle = '#d9a441';
      ctx.beginPath(); ctx.arc(r.x + r.w * 0.45, r.y + r.h * 0.55, 8, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'plant': {
      ctx.fillStyle = '#8a4a34';
      ctx.beginPath();
      ctx.moveTo(r.x + r.w * 0.3, r.y + r.h * 0.62); ctx.lineTo(r.x + r.w * 0.7, r.y + r.h * 0.62);
      ctx.lineTo(r.x + r.w * 0.62, r.y + r.h); ctx.lineTo(r.x + r.w * 0.38, r.y + r.h);
      ctx.closePath(); ctx.fill();
      for (let i = 0; i < 9; i++) {
        const a = -Math.PI / 2 + (i - 4) * 0.3 + Math.sin(t * 1.3 + i) * 0.04;
        const tipX = r.x + r.w / 2 + Math.cos(a) * r.w * 0.5;
        const tipY = r.y + r.h * 0.62 + Math.sin(a) * r.h * 0.58;
        ctx.strokeStyle = '#3f6a30'; ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(r.x + r.w / 2, r.y + r.h * 0.62);
        ctx.quadraticCurveTo(r.x + r.w / 2 + Math.cos(a) * r.w * 0.3, r.y + r.h * 0.35, tipX, tipY);
        ctx.stroke();
        ctx.save();
        ctx.translate(tipX, tipY);
        ctx.rotate(a + Math.PI / 2);
        const leaf = ctx.createLinearGradient(0, -16, 0, 16);
        leaf.addColorStop(0, '#7ab86a'); leaf.addColorStop(1, '#3f7a34');
        ctx.fillStyle = leaf;
        ctx.beginPath(); ctx.ellipse(0, 0, 6, 16, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = 'rgba(255,235,190,0.25)';
      ctx.fillRect(r.x + r.w * 0.3, r.y + r.h * 0.62, r.w * 0.4, 4);
      if (prop.id === 'moonflower') {
        ctx.fillStyle = state.looted[`${state.room}:moonflower`] ? '#ffe8f4' : '#9ab89a';
        ctx.beginPath(); ctx.arc(r.x + r.w / 2, r.y + r.h * 0.22, 15, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffb3d9'; ctx.font = '18px Verdana, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('✿', r.x + r.w / 2, r.y + r.h * 0.22 + 6);
      }
      break;
    }
    case 'shelf': {
      shade(ctx, r.x, r.y, r.w, r.h, '#4a3420', '#2a1c0e');
      const colors = ['#b84a4a', '#4a7ab8', '#c9a13a', '#5a9a5a', '#8a5aa8', '#d97a3a'];
      for (let shelf = 0; shelf < 3; shelf++) {
        const sy = r.y + 14 + shelf * (r.h / 3);
        for (let i = 0; i < 8; i++) {
          ctx.fillStyle = colors[(i + shelf * 2) % colors.length];
          const bw = 14 + ((i * 7 + shelf * 3) % 8);
          ctx.fillRect(r.x + 12 + i * ((r.w - 24) / 8), sy, bw, r.h / 3 - 20);
        }
        ctx.fillStyle = '#6a4a2a';
        ctx.fillRect(r.x + 6, sy + r.h / 3 - 18, r.w - 12, 6);
      }
      break;
    }
    case 'globe': {
      ctx.fillStyle = '#3a2a16';
      ctx.fillRect(r.x + r.w * 0.44, r.y + r.h * 0.62, r.w * 0.12, r.h * 0.3);
      ctx.fillRect(r.x + r.w * 0.2, r.y + r.h * 0.92, r.w * 0.6, 8);
      const g = ctx.createRadialGradient(r.x + r.w * 0.38, r.y + r.h * 0.3, 8, r.x + r.w / 2, r.y + r.h * 0.38, r.w * 0.42);
      g.addColorStop(0, '#9fd8c8'); g.addColorStop(1, '#2a6a8a');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(r.x + r.w / 2, r.y + r.h * 0.38, r.w * 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#7ab86a';
      ctx.beginPath(); ctx.ellipse(r.x + r.w * 0.4, r.y + r.h * 0.3, 18, 10, 0.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(r.x + r.w * 0.62, r.y + r.h * 0.48, 14, 9, -0.4, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = p.accent; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(r.x + r.w / 2, r.y + r.h * 0.38, r.w * 0.4, 0, Math.PI * 2); ctx.stroke();
      break;
    }
    case 'ladder': {
      ctx.strokeStyle = '#8a6438'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(r.x + 12, r.y + r.h); ctx.lineTo(r.x + 26, r.y); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(r.x + r.w - 12, r.y + r.h); ctx.lineTo(r.x + r.w - 26, r.y); ctx.stroke();
      ctx.lineWidth = 4;
      for (let i = 1; i < 7; i++) {
        const yy = r.y + (i * r.h) / 7;
        ctx.beginPath(); ctx.moveTo(r.x + 14 + i * 2, yy); ctx.lineTo(r.x + r.w - 14 - i * 2, yy); ctx.stroke();
      }
      break;
    }
    case 'chest': {
      shade(ctx, r.x, r.y + 16, r.w, r.h - 16, '#6a4a2a', '#3d2a16');
      shade(ctx, r.x - 4, r.y, r.w + 8, 24, '#8a6438', '#5a4020');
      ctx.fillStyle = p.accent;
      ctx.fillRect(r.x + r.w / 2 - 9, r.y + 16, 18, 20);
      ctx.fillStyle = '#2a1c0e';
      ctx.beginPath(); ctx.arc(r.x + r.w / 2, r.y + 28, 4, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'orrery': {
      ctx.fillStyle = '#3a2a16';
      ctx.fillRect(r.x + r.w * 0.42, r.y + r.h * 0.55, r.w * 0.16, r.h * 0.4);
      ctx.fillRect(r.x + r.w * 0.15, r.y + r.h * 0.95, r.w * 0.7, 8);
      const cx = r.x + r.w / 2;
      const cy = r.y + r.h * 0.42;
      ctx.strokeStyle = 'rgba(217,164,65,0.6)'; ctx.lineWidth = 1.5;
      [30, 52, 74].forEach((rad) => { ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.stroke(); });
      ctx.fillStyle = '#ffd76a';
      ctx.beginPath(); ctx.arc(cx, cy, 14, 0, Math.PI * 2); ctx.fill();
      const planets = [['#7ab8d9', 30, t * 0.7], ['#d97a3a', 52, t * 0.45 + 2], ['#9fd8ff', 74, t * 0.3 + 4]];
      planets.forEach(([color, rad, a]) => {
        ctx.fillStyle = color;
        ctx.beginPath(); ctx.arc(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad * 0.55, 7, 0, Math.PI * 2); ctx.fill();
      });
      break;
    }
    case 'gears': {
      const gear = (cx, cy, rad, teeth, a, color) => {
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(a);
        ctx.fillStyle = color;
        for (let i = 0; i < teeth; i++) {
          ctx.rotate((Math.PI * 2) / teeth);
          ctx.fillRect(-4, -rad - 7, 8, 12);
        }
        ctx.beginPath(); ctx.arc(0, 0, rad, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#1d331f';
        ctx.beginPath(); ctx.arc(0, 0, rad * 0.35, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      };
      gear(r.x + 60, r.y + 60, 34, 9, t * 0.4, '#c9a13a');
      gear(r.x + 130, r.y + 50, 26, 8, -t * 0.55, '#8a9aa8');
      gear(r.x + 100, r.y + 115, 30, 10, t * 0.3, '#b87333');
      gear(r.x + 170, r.y + 110, 20, 7, -t * 0.7, '#d9c27a');
      break;
    }
    case 'fountain': {
      ctx.fillStyle = '#5a6672';
      ctx.beginPath(); ctx.ellipse(r.x + r.w / 2, r.y + r.h * 0.72, r.w * 0.48, r.h * 0.2, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#7ab8d9';
      ctx.beginPath(); ctx.ellipse(r.x + r.w / 2, r.y + r.h * 0.68, r.w * 0.42, r.h * 0.15, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(180,225,255,0.9)'; ctx.lineWidth = 3;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(r.x + r.w / 2, r.y + 14);
        ctx.quadraticCurveTo(r.x + r.w / 2 + i * 26, r.y + r.h * 0.4, r.x + r.w / 2 + i * 44, r.y + r.h * 0.66);
        ctx.stroke();
      }
      ctx.fillStyle = '#8a97a3';
      ctx.fillRect(r.x + r.w / 2 - 6, r.y + 10, 12, r.h * 0.4);
      break;
    }
    case 'vines': {
      ctx.strokeStyle = '#3f7a34'; ctx.lineWidth = 5;
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.moveTo(r.x + 16 + i * (r.w / 6), r.y + r.h);
        ctx.bezierCurveTo(r.x + i * (r.w / 6), r.y + r.h * 0.6, r.x + 30 + i * (r.w / 6), r.y + r.h * 0.3, r.x + 16 + i * (r.w / 6), r.y + 6);
        ctx.stroke();
      }
      ctx.fillStyle = '#5a9a4a';
      for (let i = 0; i < 14; i++) {
        const lx = r.x + ((i * 47) % r.w);
        const ly = r.y + ((i * 31) % r.h);
        ctx.beginPath(); ctx.ellipse(lx, ly, 10, 5, i, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#e8e0c8'; ctx.font = 'bold 16px Verdana, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('22 · 10', r.x + r.w / 2, r.y + r.h / 2);
      break;
    }
    case 'safe': {
      shade(ctx, r.x, r.y, r.w, r.h, '#3c4654', '#1e242e');
      ctx.strokeStyle = p.accent; ctx.lineWidth = 3; ctx.strokeRect(r.x + 8, r.y + 8, r.w - 16, r.h - 16);
      ctx.strokeStyle = '#d9c27a'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(r.x + r.w / 2, r.y + r.h / 2, 30, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(r.x + r.w / 2, r.y + r.h / 2); ctx.lineTo(r.x + r.w / 2 + 20, r.y + r.h / 2 - 16); ctx.stroke();
      ctx.fillStyle = '#ffb3d9';
      ctx.beginPath(); ctx.arc(r.x + r.w / 2, r.y + r.h / 2, 6, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'window': {
      const g = ctx.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
      g.addColorStop(0, '#f7b267'); g.addColorStop(0.6, '#c65d7b'); g.addColorStop(1, '#3a2c5e');
      ctx.fillStyle = g; ctx.fillRect(r.x, r.y, r.w, r.h);
      ctx.fillStyle = '#fff3c8';
      ctx.beginPath(); ctx.arc(r.x + r.w / 2, r.y + r.h * 0.72, 26, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = p.trim; ctx.lineWidth = 5; ctx.strokeRect(r.x, r.y, r.w, r.h);
      ctx.beginPath(); ctx.moveTo(r.x + r.w / 2, r.y); ctx.lineTo(r.x + r.w / 2, r.y + r.h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(r.x, r.y + r.h / 2); ctx.lineTo(r.x + r.w, r.y + r.h / 2); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.font = '20px Verdana, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('◆ ☀ ✿', r.x + r.w / 2, r.y + 28);
      break;
    }
    default: {
      shade(ctx, r.x, r.y, r.w, r.h, p.wall, p.wallDark);
      ctx.strokeStyle = p.accent; ctx.strokeRect(r.x, r.y, r.w, r.h);
    }
  }
  ctx.restore();
  if (hovered) {
    ctx.strokeStyle = '#ffe27a';
    ctx.lineWidth = 3;
    rr(ctx, r.x - 4, r.y - 4, r.w + 8, r.h + 8, 8); ctx.stroke();
    ctx.fillStyle = 'rgba(10,12,24,0.92)';
    const label = prop.name;
    ctx.font = 'bold 14px Verdana, sans-serif';
    const tw = ctx.measureText(label).width + 18;
    rr(ctx, r.x + r.w / 2 - tw / 2, r.y - 32, tw, 24, 6); ctx.fill();
    ctx.fillStyle = '#ffe27a'; ctx.textAlign = 'center';
    ctx.fillText(label, r.x + r.w / 2, r.y - 15);
  }
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
  const words = text.split(' ');
  let line = '';
  let lines = 0;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, y + lines * lineHeight);
      lines += 1;
      if (lines >= maxLines) return lines;
      line = word;
    } else line = test;
  }
  if (line && lines < maxLines) ctx.fillText(line, x, y + lines * lineHeight);
  return lines + 1;
}

function drawScorebug(ctx, state) {
  const room = currentRoom(state);
  ctx.fillStyle = 'rgba(8,10,22,0.96)';
  ctx.fillRect(0, 0, W, 52);
  goldTextLeft(ctx, 'THE BRASS OBSERVATORY', 18, 26, 'bold 23px Georgia, serif');
  ctx.fillStyle = '#cfe0ff'; ctx.font = 'bold 10px Verdana, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('ESCAPE PROTOCOL · FIVE ROOMS BEFORE DAWN', 18, 44);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 17px Verdana, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(`ROOM ${state.room + 1}/5 · ${room.name.toUpperCase()} · LOCKS ${locksOpenCount(state)}/3`, W / 2, 32);
  const mm = String(Math.floor(state.timeLeft / 60)).padStart(2, '0');
  const ss = String(Math.floor(state.timeLeft % 60)).padStart(2, '0');
  ctx.textAlign = 'right';
  ctx.fillStyle = state.timeLeft < 120 ? '#ff8a8a' : '#b8ffc8';
  ctx.font = 'bold 20px Verdana, sans-serif';
  ctx.fillText(`⏱ ${mm}:${ss}`, W - 190, 32);
  ctx.fillStyle = '#ffe27a';
  ctx.fillText(`★ ${state.score}`, W - 18, 32);
  // quantified strip: gold numerals, pale labels, hairline brass rules
  const stripG = ctx.createLinearGradient(0, 52, 0, 76);
  stripG.addColorStop(0, '#1c2447'); stripG.addColorStop(1, '#111733');
  ctx.fillStyle = stripG;
  ctx.fillRect(0, 52, W, 24);
  ctx.fillStyle = '#d9a441';
  ctx.fillRect(0, 52, W, 2);
  ctx.fillRect(0, 74, W, 2);
  const stats = censusStats();
  const segW = W / stats.length;
  stats.forEach(([num, label], i) => {
    const cx = segW * i + segW / 2;
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 17px Verdana, sans-serif';
    ctx.fillText(String(num), cx - 4, 70);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#e8ecff'; ctx.font = 'bold 13px Verdana, sans-serif';
    ctx.fillText(label, cx + 3, 70);
    if (i > 0) {
      ctx.fillStyle = 'rgba(217,164,65,0.45)';
      ctx.fillRect(segW * i, 57, 1.5, 14);
    }
  });
}

function drawPanel(ctx, state) {
  const room = currentRoom(state);
  ctx.fillStyle = 'rgba(10,13,28,0.94)';
  rr(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 10); ctx.fill();
  ctx.strokeStyle = room.palette.trim; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 14px Verdana, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('TOWER MAP', PANEL.x + 14, PANEL.y + 24);
  ROOMS.forEach((r, i) => {
    const cx = PANEL.x + 34 + i * 54;
    const cy = PANEL.y + 56;
    ctx.fillStyle = state.solvedRooms.includes(i) ? '#3ca05a' : i === state.room ? room.palette.accent : '#2a3352';
    ctx.beginPath(); ctx.arc(cx, cy, 17, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 13px Verdana, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(String(i + 1), cx, cy + 5);
    if (i < 4) {
      ctx.strokeStyle = '#5a6a8a'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(cx + 17, cy); ctx.lineTo(cx + 37, cy); ctx.stroke();
    }
    ctx.fillStyle = '#cfe0ff'; ctx.font = '8px Verdana, sans-serif';
    ctx.fillText(r.name.split(' ')[0].toUpperCase(), cx, cy + 32);
  });
  ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 14px Verdana, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('THE THREE LOCKS', PANEL.x + 14, PANEL.y + 122);
  const guardians = guardiansInRoom(state.room);
  const lockRows = [
    ['KEYPAD', state.locks.keypad, guardians.find((g) => g.lock === 'keypad')],
    ['DIAL', state.locks.dial, guardians.find((g) => g.lock === 'dial')],
    ['KEY', state.locks.key, guardians.find((g) => g.lock === 'key')],
  ];
  lockRows.forEach(([name, open, guardian], i) => {
    const y = PANEL.y + 134 + i * 66;
    ctx.fillStyle = open ? 'rgba(60,160,90,0.25)' : 'rgba(255,255,255,0.06)';
    rr(ctx, PANEL.x + 12, y, PANEL.w - 24, 58, 8); ctx.fill();
    ctx.strokeStyle = open ? '#3ca05a' : '#5a6a8a'; ctx.stroke();
    // status medallion
    const med = ctx.createRadialGradient(PANEL.x + 32, y + 22, 3, PANEL.x + 36, y + 29, 20);
    med.addColorStop(0, open ? '#b8ffc8' : '#ffe9a8');
    med.addColorStop(1, open ? '#2a7a44' : '#8a6438');
    ctx.fillStyle = med;
    ctx.beginPath(); ctx.arc(PANEL.x + 36, y + 29, 17, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = open ? '#b8ffc8' : '#ffd76a'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#14240f'; ctx.font = 'bold 16px Verdana, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(open ? '✓' : '🔒', PANEL.x + 36, y + 35);
    ctx.textAlign = 'left';
    ctx.fillStyle = open ? '#b8ffc8' : '#fff'; ctx.font = 'bold 16px Verdana, sans-serif';
    ctx.fillText(name, PANEL.x + 62, y + 25);
    ctx.fillStyle = open ? '#7fd08a' : '#ffb3a0'; ctx.font = 'bold 10px Verdana, sans-serif';
    ctx.fillText(open ? 'OPEN' : 'LOCKED', PANEL.x + 62, y + 41);
    ctx.fillStyle = '#cfe0ff'; ctx.font = '11px Verdana, sans-serif';
    ctx.fillText(guardian ? `Guardian: ${guardian.name}` : 'Guardian: —', PANEL.x + 118, y + 41);
  });
  ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 14px Verdana, sans-serif';
  ctx.fillText('JOURNAL', PANEL.x + 14, PANEL.y + 348);
  ctx.fillStyle = '#e8ecff'; ctx.font = '12px Verdana, sans-serif';
  const dawnLine = state.dawnNumbers.length ? `Dawn numbers: ${state.dawnNumbers.join(' · ')}` : 'Dawn numbers: none yet';
  ctx.fillText(dawnLine, PANEL.x + 14, PANEL.y + 368);
  ctx.fillStyle = '#9fb4d8'; ctx.font = '11px Verdana, sans-serif';
  const last = state.journal[state.journal.length - 1] || 'No clues recorded yet. Inspect the room.';
  wrapText(ctx, last, PANEL.x + 14, PANEL.y + 390, PANEL.w - 28, 15, 5);
  ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 12px Verdana, sans-serif';
  ctx.fillText(`Clues found ${state.cluesFound}/${CENSUS.clues} · Locks ${state.locksOpened}/${CENSUS.locks}`, PANEL.x + 14, PANEL.y + 462);
  // progress bars: clues (blue) and locks (green)
  const bar = (by, frac, color) => {
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    rr(ctx, PANEL.x + 14, by, PANEL.w - 28, 9, 4); ctx.fill();
    if (frac > 0) {
      const bg = ctx.createLinearGradient(PANEL.x + 14, by, PANEL.x + PANEL.w - 14, by);
      bg.addColorStop(0, color); bg.addColorStop(1, '#ffe9a8');
      ctx.fillStyle = bg;
      rr(ctx, PANEL.x + 14, by, Math.max(9, (PANEL.w - 28) * Math.min(1, frac)), 9, 4); ctx.fill();
    }
  };
  bar(PANEL.y + 470, state.cluesFound / CENSUS.clues, '#5a9ad9');
  bar(PANEL.y + 484, state.locksOpened / CENSUS.locks, '#3ca05a');
}

function drawInventory(ctx, state) {
  ctx.fillStyle = 'rgba(8,10,22,0.96)';
  ctx.fillRect(0, 620, W, 58);
  ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 12px Verdana, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('INVENTORY — click an item, then an object to use it', 965, 614);
  const slots = inventorySlots(state);
  slots.forEach((slot) => {
    const item = itemById(slot.id);
    const selected = state.selected === slot.id;
    ctx.fillStyle = selected ? 'rgba(255,215,106,0.25)' : 'rgba(255,255,255,0.07)';
    rr(ctx, slot.x, slot.y, slot.w, slot.h, 7); ctx.fill();
    ctx.strokeStyle = selected ? '#ffd76a' : '#5a6a8a'; ctx.lineWidth = selected ? 3 : 1.5; ctx.stroke();
    if (item) {
      ctx.fillStyle = item.color; ctx.font = '20px Verdana, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(item.glyph, slot.x + slot.w / 2, slot.y + 22);
      ctx.fillStyle = '#fff'; ctx.font = '8px Verdana, sans-serif';
      const label = item.name.length > 13 ? item.name.slice(0, 12) : item.name;
      ctx.fillText(label, slot.x + slot.w / 2, slot.y + 37);
    }
  });
  if (state.selected) {
    const item = itemById(state.selected);
    ctx.fillStyle = '#ffe27a'; ctx.font = 'bold 12px Verdana, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(`Holding: ${item ? item.name : state.selected}`, 965, 660);
  }
}

function drawTicker(ctx, state) {
  ctx.fillStyle = 'rgba(16,20,40,0.98)';
  ctx.fillRect(0, 682, W, 38);
  ctx.fillStyle = '#ff8a5a'; ctx.font = 'bold 13px Verdana, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('LIVE', 16, 706);
  const idx = Math.floor(state.ticker / 6) % COMMENTARY.length;
  const line = COMMENTARY[idx];
  ctx.fillStyle = '#e8ecff'; ctx.font = '15px Verdana, sans-serif';
  const offset = -((state.ticker * 40) % 60);
  ctx.save();
  ctx.beginPath();
  ctx.rect(64, 682, W - 64, 38);
  ctx.clip();
  ctx.fillText(`✦ ${line}   ✦ ${COMMENTARY[(idx + 1) % COMMENTARY.length]}`, 70 + offset, 706);
  ctx.restore();
}

function drawMessage(ctx, state) {
  ctx.fillStyle = 'rgba(10,13,28,0.92)';
  rr(ctx, SCENE.x, 590, SCENE.w, 26, 6); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = '14px Verdana, sans-serif'; ctx.textAlign = 'left';
  const text = state.message.length > 118 ? `${state.message.slice(0, 117)}…` : state.message;
  ctx.fillText(text, SCENE.x + 12, 608);
}

function drawKeypadOverlay(ctx, state) {
  ctx.fillStyle = 'rgba(5,7,18,0.72)';
  ctx.fillRect(0, 76, W, 544);
  ctx.fillStyle = 'rgba(16,22,44,0.98)';
  rr(ctx, 420, 110, 440, 470, 14); ctx.fill();
  ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 3; ctx.stroke();
  goldText(ctx, 'KEYPAD LOCK', 640, 148, 'bold 26px Georgia, serif');
  ctx.fillStyle = '#0b1530';
  rr(ctx, 470, 162, 340, 40, 8); ctx.fill();
  ctx.strokeStyle = '#5a6a8a'; ctx.stroke();
  ctx.fillStyle = state.keypadLockout > 0 ? '#ff8a8a' : '#b8ffc8';
  ctx.font = 'bold 26px Verdana, sans-serif';
  const shown = state.keypadLockout > 0 ? `SLEEPING ${Math.ceil(state.keypadLockout)}s` : (state.keypadEntry.padEnd(4, '·').split('').join(' '));
  ctx.fillText(shown, 640, 191);
  keypadButtons().forEach((b) => {
    ctx.fillStyle = 'rgba(255,255,255,0.09)';
    rr(ctx, b.x, b.y, b.w, b.h, 8); ctx.fill();
    ctx.strokeStyle = '#8aa0c8'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 22px Verdana, sans-serif';
    ctx.fillText(b.label, b.x + b.w / 2, b.y + 35);
  });
  const close = overlayCloseRect();
  ctx.fillStyle = '#ff8a8a'; ctx.font = 'bold 20px Verdana, sans-serif';
  ctx.fillText('✕', close.x + 20, close.y + 26);
  ctx.fillStyle = '#9fb4d8'; ctx.font = '12px Verdana, sans-serif';
  ctx.fillText('Type the 4-digit code the room showed you. Keyboard digits work too.', 640, 560);
}

function drawDialOverlay(ctx, state) {
  ctx.fillStyle = 'rgba(5,7,18,0.72)';
  ctx.fillRect(0, 76, W, 544);
  const panelG = ctx.createLinearGradient(330, 110, 330, 580);
  panelG.addColorStop(0, '#1d2748'); panelG.addColorStop(1, '#0e142c');
  ctx.fillStyle = panelG;
  rr(ctx, 330, 110, 620, 470, 14); ctx.fill();
  ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 3; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,215,106,0.35)'; ctx.lineWidth = 1.5;
  rr(ctx, 340, 120, 600, 450, 10); ctx.stroke();
  goldText(ctx, 'DIAL LOCK — THREE RINGS', 640, 150, 'bold 27px Georgia, serif');
  ctx.fillStyle = '#9fb4d8'; ctx.font = '13px Verdana, sans-serif';
  ctx.fillText('Turn each ring to the symbol the room showed, in order.', 640, 170);
  state.dials.forEach((d, i) => {
    const cx = 430 + i * 170;
    const cy = 290;
    // drop shadow + toothed outer ring
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath(); ctx.ellipse(cx, cy + 62, 58, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = '#7a5a26';
    for (let k = 0; k < 24; k++) {
      ctx.rotate((Math.PI * 2) / 24);
      ctx.fillRect(-4, -66, 8, 12);
    }
    ctx.restore();
    const g = ctx.createRadialGradient(cx - 18, cy - 20, 8, cx, cy, 60);
    g.addColorStop(0, '#fff3c8'); g.addColorStop(0.55, '#e8c26a'); g.addColorStop(1, '#8a6438');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(cx, cy, 56, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#3d2a16'; ctx.lineWidth = 4; ctx.stroke();
    ctx.strokeStyle = 'rgba(58,36,8,0.55)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy, 44, 0, Math.PI * 2); ctx.stroke();
    // tick marks around the face
    ctx.strokeStyle = 'rgba(58,36,8,0.7)'; ctx.lineWidth = 2.5;
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 47, cy + Math.sin(a) * 47);
      ctx.lineTo(cx + Math.cos(a) * 53, cy + Math.sin(a) * 53);
      ctx.stroke();
    }
    ctx.fillStyle = '#2a1c0e'; ctx.font = '52px Verdana, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(DIAL_SYMBOLS[d], cx, cy + 19);
    ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 13px Verdana, sans-serif';
    ctx.fillText(`RING ${i + 1}`, cx, cy + 88);
  });
  dialButtons().forEach((b) => {
    ctx.fillStyle = b.submit ? 'rgba(60,160,90,0.9)' : 'rgba(255,255,255,0.1)';
    rr(ctx, b.x, b.y, b.w, b.h, 8); ctx.fill();
    ctx.strokeStyle = b.submit ? '#b8ffc8' : '#8aa0c8'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 16px Verdana, sans-serif';
    ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 6);
  });
  const close = overlayCloseRect();
  ctx.fillStyle = '#ff8a8a'; ctx.font = 'bold 20px Verdana, sans-serif';
  ctx.fillText('✕', close.x + 20, close.y + 26);
}

function drawJournalOverlay(ctx, state) {
  ctx.fillStyle = 'rgba(5,7,18,0.72)';
  ctx.fillRect(0, 76, W, 544);
  const parch = ctx.createLinearGradient(300, 100, 300, 590);
  parch.addColorStop(0, '#2e2416'); parch.addColorStop(1, '#1c150c');
  ctx.fillStyle = parch;
  rr(ctx, 300, 100, 680, 490, 14); ctx.fill();
  ctx.strokeStyle = '#d9c27a'; ctx.lineWidth = 3; ctx.stroke();
  ctx.strokeStyle = 'rgba(217,194,122,0.35)'; ctx.lineWidth = 1.5;
  rr(ctx, 312, 112, 656, 466, 10); ctx.stroke();
  // ruled lines
  ctx.strokeStyle = 'rgba(217,194,122,0.14)'; ctx.lineWidth = 1;
  for (let ly = 252; ly < 566; ly += 27) {
    ctx.beginPath(); ctx.moveTo(336, ly); ctx.lineTo(944, ly); ctx.stroke();
  }
  goldText(ctx, 'KEEPER JOURNAL', 640, 142, 'bold 28px Georgia, serif');
  // dawn numbers as brass chips
  if (state.dawnNumbers.length) {
    const chipW = 52;
    const totalW = state.dawnNumbers.length * chipW + (state.dawnNumbers.length - 1) * 12;
    state.dawnNumbers.forEach((n, i) => {
      const cx = 640 - totalW / 2 + i * (chipW + 12);
      const cg = ctx.createLinearGradient(cx, 158, cx, 200);
      cg.addColorStop(0, '#ffe9a8'); cg.addColorStop(1, '#b8862e');
      ctx.fillStyle = cg;
      rr(ctx, cx, 158, chipW, 42, 9); ctx.fill();
      ctx.strokeStyle = '#5a4020'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#2a1c0e'; ctx.font = 'bold 26px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillText(String(n), cx + chipW / 2, 189);
    });
    ctx.fillStyle = '#cfe0ff'; ctx.font = 'bold 11px Verdana, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('D A W N   N U M B E R S', 640, 220);
  } else {
    ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 17px Verdana, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('Dawn numbers: none yet', 640, 186);
  }
  // wax seal, bottom right
  ctx.fillStyle = '#8a2a34';
  ctx.beginPath(); ctx.arc(918, 540, 24, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#a83a44';
  ctx.beginPath(); ctx.arc(912, 533, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd9d9'; ctx.font = '18px Verdana, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('★', 918, 547);
  ctx.fillStyle = '#f2e8d0'; ctx.font = '14px Verdana, sans-serif'; ctx.textAlign = 'left';
  let y = 246;
  const entries = state.journal.slice(-7);
  if (!entries.length) ctx.fillText('No clues yet. Inspect the room — clues hide in plain sight.', 340, y);
  entries.forEach((entry) => {
    ctx.fillText('✦', 340, y);
    y += wrapText(ctx, entry, 364, y, 580, 19, 3) * 19 + 8;
  });
  const close = overlayCloseRect();
  ctx.fillStyle = '#ff8a8a'; ctx.font = 'bold 20px Verdana, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('✕', close.x + 20, close.y + 26);
}

// The cover frame: the game's real title screen, full-bleed. One focal
// scene — the observatory's arched dawn window, a brass telescope aimed at
// it, the three-lock door leaking morning light, the owl guardian watching
// — under a title built to read at thumbnail size, with the quantified
// census as stat chips along the bottom.
function drawTitle(ctx, state, t) {
  // ---- room shell, full frame
  const wall = ctx.createLinearGradient(0, 0, 0, 540);
  wall.addColorStop(0, '#232f52');
  wall.addColorStop(1, '#141c36');
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, W, H);
  // side walls in perspective
  ctx.fillStyle = '#101830';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(190, 60); ctx.lineTo(190, 520); ctx.lineTo(0, 640); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(W, 0); ctx.lineTo(1090, 60); ctx.lineTo(1090, 520); ctx.lineTo(W, 640); ctx.closePath(); ctx.fill();
  // ceiling beams
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W, 0); ctx.lineTo(1090, 60); ctx.lineTo(190, 60); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(138,106,52,0.8)'; ctx.lineWidth = 6;
  for (let i = 0; i < 5; i++) {
    const bx = 300 + i * 170;
    ctx.beginPath(); ctx.moveTo(bx, 2); ctx.lineTo(bx - 24, 60); ctx.stroke();
  }
  // floor with converging planks + dawn sheen
  const floor = ctx.createLinearGradient(0, 520, 0, H);
  floor.addColorStop(0, '#4a3826'); floor.addColorStop(1, '#241a10');
  ctx.fillStyle = floor;
  ctx.beginPath(); ctx.moveTo(190, 520); ctx.lineTo(1090, 520); ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 2;
  for (let i = 0; i <= 12; i++) {
    ctx.beginPath();
    ctx.moveTo(190 + (i * 900) / 12, 520);
    ctx.lineTo((i * W) / 12, H);
    ctx.stroke();
  }
  [548, 588, 642].forEach((fy) => {
    ctx.beginPath(); ctx.moveTo(0, fy); ctx.lineTo(W, fy); ctx.stroke();
  });
  // rug
  ctx.fillStyle = 'rgba(140,50,60,0.5)';
  ctx.beginPath(); ctx.moveTo(430, 536); ctx.lineTo(850, 536); ctx.lineTo(940, 660); ctx.lineTo(340, 660); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(232,179,75,0.7)'; ctx.lineWidth = 2; ctx.stroke();

  // ---- the dawn window (focal point, centre)
  drawDawnWindow(ctx, 452, 96, 376, 428, t);
  // light shaft spilling from the window onto the floor
  ctx.save();
  const shaft = ctx.createLinearGradient(640, 480, 640, 700);
  shaft.addColorStop(0, 'rgba(255,190,110,0.30)');
  shaft.addColorStop(1, 'rgba(255,170,90,0)');
  ctx.fillStyle = shaft;
  ctx.beginPath();
  ctx.moveTo(500, 520); ctx.lineTo(780, 520); ctx.lineTo(960, 700); ctx.lineTo(320, 700);
  ctx.closePath(); ctx.fill();
  ctx.restore();

  // ---- star chart, left wall
  ctx.save();
  ctx.translate(96, 196);
  ctx.transform(1, 0.06, 0, 1, 0, 0);
  shade(ctx, -7, -7, 264, 204, '#8a6438', '#4a3420');
  shade(ctx, 0, 0, 250, 190, '#1a2c58', '#0b1530');
  ctx.strokeStyle = '#e8b34b'; ctx.lineWidth = 2; ctx.strokeRect(0, 0, 250, 190);
  for (let i = 0; i < 34; i++) {
    ctx.fillStyle = `rgba(220,235,255,${0.3 + seeded(i * 5) * 0.55})`;
    ctx.beginPath(); ctx.arc(seeded(i * 5 + 1) * 250, seeded(i * 5 + 2) * 190, 1.3, 0, Math.PI * 2); ctx.fill();
  }
  const stars = [[0.2, 0.34], [0.44, 0.18], [0.63, 0.52], [0.83, 0.3]];
  ctx.strokeStyle = 'rgba(160,200,255,0.8)'; ctx.lineWidth = 2;
  ctx.beginPath();
  stars.forEach(([sx, sy], i) => {
    if (i === 0) ctx.moveTo(sx * 250, sy * 190); else ctx.lineTo(sx * 250, sy * 190);
  });
  ctx.stroke();
  stars.forEach(([sx, sy]) => {
    const halo = ctx.createRadialGradient(sx * 250, sy * 190, 1, sx * 250, sy * 190, 18);
    halo.addColorStop(0, 'rgba(255,240,190,0.95)');
    halo.addColorStop(1, 'rgba(255,220,140,0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(sx * 250, sy * 190, 18, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff3c8';
    ctx.beginPath(); ctx.arc(sx * 250, sy * 190, 5, 0, Math.PI * 2); ctx.fill();
  });
  ctx.fillStyle = 'rgba(8,12,28,0.8)';
  rr(ctx, 14, 146, 128, 32, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(255,215,106,0.7)'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = '#ffd76a'; ctx.font = 'bold 21px Verdana, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('4 · 2 · 1 · 7', 78, 169);
  ctx.fillStyle = '#cfe0ff'; ctx.font = 'bold 13px Verdana, sans-serif';
  ctx.fillText('STAR CHART', 196, 168);
  ctx.restore();

  // ---- sun · moon · star painting, right of window top
  ctx.save();
  ctx.translate(848, 216);
  ctx.transform(1, -0.04, 0, 1, 0, 0);
  ctx.scale(0.9, 0.9);
  shade(ctx, -6, -6, 182, 132, '#8a6438', '#4a3420');
  shade(ctx, 0, 0, 170, 120, '#45336e', '#1d1533');
  ctx.strokeStyle = '#e8b34b'; ctx.lineWidth = 2.5; ctx.strokeRect(0, 0, 170, 120);
  const sunHalo = ctx.createRadialGradient(40, 56, 4, 40, 56, 46);
  sunHalo.addColorStop(0, 'rgba(255,215,106,0.8)');
  sunHalo.addColorStop(1, 'rgba(255,180,80,0)');
  ctx.fillStyle = sunHalo;
  ctx.beginPath(); ctx.arc(40, 56, 46, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath(); ctx.arc(40, 56, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#dfe8ff';
  ctx.beginPath(); ctx.arc(92, 56, 14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#45336e';
  ctx.beginPath(); ctx.arc(99, 51, 12, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.shadowColor = 'rgba(255,240,190,0.95)'; ctx.shadowBlur = 14;
  ctx.fillStyle = '#fff3c8'; ctx.font = '32px Verdana, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('★', 138, 68);
  ctx.restore();
  ctx.restore();

  // ---- the three-lock door, right
  const dx = 1018;
  const dy = 300;
  const dw = 196;
  const dh = 300;
  shadowEllipse(ctx, dx - 8, dy + dh + 10, dw + 16);
  ctx.save();
  ctx.shadowColor = 'rgba(255,170,80,0.9)';
  ctx.shadowBlur = 30;
  ctx.strokeStyle = 'rgba(255,196,110,0.85)';
  ctx.lineWidth = 3.5;
  archPath(ctx, dx - 4, dy - 10, dw + 8, dh + 10);
  ctx.stroke();
  ctx.restore();
  const doorG = ctx.createLinearGradient(dx, dy, dx + dw, dy);
  doorG.addColorStop(0, '#5a4028'); doorG.addColorStop(0.5, '#86643c'); doorG.addColorStop(1, '#43301e');
  ctx.fillStyle = doorG;
  archPath(ctx, dx, dy - 6, dw, dh + 6); ctx.fill();
  ctx.strokeStyle = '#2a1c0e'; ctx.lineWidth = 3.5; ctx.stroke();
  archPath(ctx, dx + 7, dy + 1, dw - 14, dh - 1);
  ctx.strokeStyle = 'rgba(217,164,65,0.7)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 2;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(dx + (i * dw) / 4, dy + 44); ctx.lineTo(dx + (i * dw) / 4, dy + dh - 6); ctx.stroke();
  }
  [0.3, 0.62, 0.92].forEach((f) => {
    const by = dy + dh * f;
    const band = ctx.createLinearGradient(dx, by, dx, by + 15);
    band.addColorStop(0, '#a87c3a'); band.addColorStop(0.5, '#e8c26a'); band.addColorStop(1, '#7a5a26');
    ctx.fillStyle = band;
    ctx.fillRect(dx + 4, by, dw - 8, 15);
    ctx.fillStyle = '#3a2a12';
    for (let i = 0; i < 6; i++) {
      ctx.beginPath(); ctx.arc(dx + 16 + (i * (dw - 32)) / 5, by + 7.5, 3, 0, Math.PI * 2); ctx.fill();
    }
  });
  ctx.fillStyle = 'rgba(16,20,40,0.85)';
  rr(ctx, dx + dw / 2 - 44, dy + 26, 88, 34, 9); ctx.fill();
  ctx.strokeStyle = 'rgba(255,215,106,0.8)'; ctx.lineWidth = 1.5; ctx.stroke();
  goldText(ctx, 'EXIT', dx + dw / 2, dy + 51, 'bold 21px Georgia, serif');
  // three lock medallions on the door
  [['KEYPAD', '▦'], ['DIAL', '◎'], ['KEY', '⚷']].forEach(([label, glyph], i) => {
    const cx = dx + dw / 2;
    const cy = dy + 104 + i * 76;
    ctx.fillStyle = 'rgba(16,20,40,0.94)';
    rr(ctx, cx - 74, cy - 30, 148, 60, 10); ctx.fill();
    ctx.strokeStyle = '#e8b34b'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.font = '25px Verdana, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('🔒', cx - 40, cy + 10);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 19px Verdana, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(label, cx - 12, cy + 2);
    ctx.fillStyle = '#ffb3a0'; ctx.font = 'bold 11px Verdana, sans-serif';
    ctx.fillText(`LOCKED ${glyph}`, cx - 12, cy + 20);
  });
  // owl guardian perched on the door arch
  ctx.strokeStyle = '#4a3420'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(dx + 30, dy - 16); ctx.lineTo(dx + dw - 30, dy - 16); ctx.stroke();
  drawOwl(ctx, dx + dw / 2, dy - 62, 92, t);

  // ---- keeper desk, lower left, with candle
  ctx.save();
  ctx.translate(64, 452);
  shadowEllipse(ctx, 0, 150, 300);
  shade(ctx, 0, 34, 292, 112, '#6a4a2a', '#3d2a16');
  shade(ctx, -8, 8, 308, 30, '#8a6438', '#5a4020');
  ctx.fillStyle = '#2e2010';
  ctx.fillRect(20, 58, 116, 40);
  ctx.fillRect(156, 58, 116, 40);
  ctx.strokeStyle = 'rgba(217,164,65,0.5)'; ctx.lineWidth = 1.5;
  ctx.strokeRect(20, 58, 116, 40);
  ctx.strokeRect(156, 58, 116, 40);
  ctx.fillStyle = '#e8b34b';
  ctx.beginPath(); ctx.arc(78, 78, 6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(214, 78, 6, 0, Math.PI * 2); ctx.fill();
  // books + papers
  ctx.fillStyle = '#7a2a2a'; ctx.fillRect(176, -14, 62, 22);
  ctx.fillStyle = '#2a4a6a'; ctx.fillRect(182, -32, 52, 18);
  ctx.fillStyle = '#c9a13a'; ctx.fillRect(188, -46, 42, 14);
  ctx.fillStyle = '#e8e0c8'; ctx.fillRect(92, -4, 72, 14);
  // candle
  const halo = ctx.createRadialGradient(48, -34, 2, 48, -34, 78);
  halo.addColorStop(0, 'rgba(255,214,140,0.6)');
  halo.addColorStop(1, 'rgba(255,180,90,0)');
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(48, -34, 78, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8dcc0'; ctx.fillRect(42, -26, 12, 34);
  ctx.fillStyle = '#ffca6a';
  ctx.beginPath(); ctx.ellipse(48 + Math.sin(t * 8) * 1.2, -36, 5.5, 11, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff3c8';
  ctx.beginPath(); ctx.ellipse(48 + Math.sin(t * 8) * 1.2, -32, 2.6, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // ---- brass telescope foreground, aimed at the dawn
  ctx.save();
  shadowEllipse(ctx, 300, 622, 300);
  ctx.strokeStyle = '#33241a'; ctx.lineWidth = 11; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(430, 478); ctx.lineTo(326, 614); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(430, 478); ctx.lineTo(534, 614); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(430, 478); ctx.lineTo(430, 618); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,220,160,0.4)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(427, 482); ctx.lineTo(331, 608); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(433, 482); ctx.lineTo(529, 608); ctx.stroke();
  // spreader bar between the legs
  ctx.strokeStyle = '#8a6438'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(372, 556); ctx.lineTo(488, 556); ctx.stroke();
  ctx.translate(430, 452);
  ctx.rotate(-0.48);
  const tube = ctx.createLinearGradient(0, -30, 0, 30);
  tube.addColorStop(0, '#8a6438'); tube.addColorStop(0.35, '#e8c26a'); tube.addColorStop(0.6, '#c98f2e'); tube.addColorStop(1, '#5a4020');
  ctx.fillStyle = tube;
  rr(ctx, -178, -27, 356, 54, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(58,36,8,0.85)'; ctx.lineWidth = 2.5; ctx.stroke();
  [-128, -38, 62, 138].forEach((bx) => {
    const band = ctx.createLinearGradient(bx, 0, bx + 16, 0);
    band.addColorStop(0, '#7a5a26'); band.addColorStop(0.5, '#fff3c8'); band.addColorStop(1, '#7a5a26');
    ctx.fillStyle = band;
    ctx.fillRect(bx, -29, 16, 58);
  });
  ctx.fillStyle = 'rgba(255,243,200,0.55)';
  ctx.fillRect(-168, -21, 336, 9);
  // finder scope + eyepiece
  ctx.fillStyle = '#8a6438';
  ctx.fillRect(52, -34, 8, 10);
  ctx.fillRect(112, -34, 8, 10);
  const finder = ctx.createLinearGradient(0, -50, 0, -32);
  finder.addColorStop(0, '#e8c26a'); finder.addColorStop(1, '#7a5a26');
  ctx.fillStyle = finder;
  rr(ctx, 30, -50, 108, 17, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(58,36,8,0.8)'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = '#9fd8ff';
  ctx.beginPath(); ctx.arc(136, -41, 6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3a2a16';
  rr(ctx, -206, -11, 32, 22, 6); ctx.fill();
  // objective lens with flare
  ctx.save();
  ctx.shadowColor = 'rgba(170,225,255,0.95)'; ctx.shadowBlur = 30;
  const lens = ctx.createRadialGradient(178, 0, 2, 178, 0, 24);
  lens.addColorStop(0, '#ffffff'); lens.addColorStop(0.5, '#bfe6ff'); lens.addColorStop(1, '#5a9ad9');
  ctx.fillStyle = lens;
  ctx.beginPath(); ctx.ellipse(178, 0, 13, 24, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.restore();
  // mount hub
  const hub = ctx.createRadialGradient(424, 472, 3, 430, 478, 20);
  hub.addColorStop(0, '#ffe9a8'); hub.addColorStop(1, '#8a6438');
  ctx.fillStyle = hub;
  ctx.beginPath(); ctx.arc(430, 478, 17, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#3a2a12'; ctx.lineWidth = 2.5; ctx.stroke();

  // ---- dust + vignette
  ctx.fillStyle = 'rgba(255,236,190,0.45)';
  for (let i = 0; i < 34; i++) {
    const mx = 120 + seeded(i * 7 + 1) * (W - 240);
    const my = 90 + ((seeded(i * 7 + 2) * 430 + t * (4 + seeded(i) * 5)) % 430);
    ctx.beginPath(); ctx.arc(mx + Math.sin(t * 0.7 + i) * 7, my, 1.4, 0, Math.PI * 2); ctx.fill();
  }
  const vig = ctx.createRadialGradient(W / 2, 330, 330, W / 2, 330, 860);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(2,3,10,0.55)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);
  // top scrim so the title always wins against the sky
  const scrim = ctx.createLinearGradient(0, 0, 0, 250);
  scrim.addColorStop(0, 'rgba(4,6,16,0.72)');
  scrim.addColorStop(1, 'rgba(4,6,16,0)');
  ctx.fillStyle = scrim;
  ctx.fillRect(0, 0, W, 250);

  // ---- broadcast top line: LIVE bug + dawn countdown
  ctx.fillStyle = 'rgba(8,10,22,0.82)';
  rr(ctx, 22, 18, 168, 34, 8); ctx.fill();
  ctx.strokeStyle = 'rgba(217,164,65,0.7)'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = '#ff6a4a'; ctx.font = 'bold 16px Verdana, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('● LIVE', 38, 41);
  ctx.fillStyle = '#e8ecff'; ctx.font = 'bold 13px Verdana, sans-serif';
  ctx.fillText('ESCAPE', 112, 41);
  ctx.fillStyle = 'rgba(8,10,22,0.82)';
  rr(ctx, W - 252, 18, 230, 34, 8); ctx.fill();
  ctx.strokeStyle = 'rgba(217,164,65,0.7)'; ctx.stroke();
  ctx.fillStyle = '#b8ffc8'; ctx.font = 'bold 17px Verdana, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('⏱ 12:00 TO DAWN', W - 137, 42);

  // ---- title block
  ctx.fillStyle = '#cfe0ff'; ctx.font = 'bold 21px Verdana, sans-serif'; ctx.textAlign = 'center';
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.9)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 2;
  ctx.fillText('T H E   B R A S S', W / 2, 76);
  ctx.restore();
  goldText(ctx, 'OBSERVATORY', W / 2, 152, 'bold 92px Georgia, serif');
  // subtitle pill
  ctx.font = 'bold 17px Verdana, sans-serif';
  const sub = 'ESCAPE PROTOCOL · FIVE LOCKED ROOMS · THREE LOCKS EACH · ONE DAWN';
  const subW = ctx.measureText(sub).width + 44;
  ctx.fillStyle = 'rgba(8,10,22,0.78)';
  rr(ctx, W / 2 - subW / 2, 168, subW, 34, 17); ctx.fill();
  ctx.strokeStyle = 'rgba(255,215,106,0.8)'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = '#ffe9a8'; ctx.textAlign = 'center';
  ctx.fillText(sub, W / 2, 191);

  // ---- census stat chips
  const stats = censusStats();
  const chipW = 188;
  const gap = 14;
  const totalW = stats.length * chipW + (stats.length - 1) * gap;
  const chipY = 632;
  stats.forEach(([num, label], i) => {
    const cx = W / 2 - totalW / 2 + i * (chipW + gap);
    const cg = ctx.createLinearGradient(cx, chipY, cx, chipY + 62);
    cg.addColorStop(0, 'rgba(24,32,62,0.96)');
    cg.addColorStop(1, 'rgba(10,14,32,0.96)');
    ctx.fillStyle = cg;
    rr(ctx, cx, chipY, chipW, 62, 11); ctx.fill();
    ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 2; ctx.stroke();
    goldText(ctx, String(num), cx + chipW / 2, chipY + 36, 'bold 34px Georgia, serif');
    ctx.fillStyle = '#e8ecff'; ctx.font = 'bold 13px Verdana, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(label, cx + chipW / 2, chipY + 55);
  });

  // ---- begin button (centre, above the chips) + controls hint
  const btn = startButtonRect();
  ctx.save();
  ctx.shadowColor = 'rgba(60,200,110,0.55)';
  ctx.shadowBlur = 24;
  const btnG = ctx.createLinearGradient(btn.x, btn.y, btn.x, btn.y + btn.h);
  btnG.addColorStop(0, '#4ac47a'); btnG.addColorStop(1, '#2a8a4e');
  ctx.fillStyle = btnG;
  rr(ctx, btn.x, btn.y, btn.w, btn.h, 14); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#b8ffc8'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 27px Verdana, sans-serif'; ctx.textAlign = 'center';
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 4; ctx.shadowOffsetY = 2;
  ctx.fillText('▶  BEGIN ESCAPE', btn.x + btn.w / 2, btn.y + 39);
  ctx.restore();
  ctx.fillStyle = 'rgba(207,224,255,0.92)'; ctx.font = 'bold 12.5px Verdana, sans-serif';
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.9)'; ctx.shadowBlur = 6;
  ctx.fillText('Click objects, items and locks · Tab + Enter · J journal · H hint', W / 2, btn.y + btn.h + 22);
  ctx.restore();
}

export function startButtonRect() {
  return { x: W / 2 - 190, y: 540, w: 380, h: 58 };
}

function drawEnd(ctx, state, t) {
  const room = ROOMS[4];
  drawRoomShell(ctx, room, t);
  room.props.forEach((prop) => drawProp(ctx, state, prop, t, false));
  drawDoor(ctx, state, t);
  ctx.fillStyle = 'rgba(5,7,18,0.62)';
  ctx.fillRect(SCENE.x, SCENE.y, SCENE.w, SCENE.h);
  const cx = SCENE.x + SCENE.w / 2;
  if (state.screen === 'win') {
    goldText(ctx, '🌅 ESCAPED AT DAWN', cx, SCENE.y + 150, 'bold 52px Georgia, serif');
    ctx.fillStyle = '#fff'; ctx.font = '19px Verdana, sans-serif';
    ctx.fillText('Every lock answered to something else in its room — and you listened.', cx, SCENE.y + 188);
  } else {
    ctx.fillStyle = '#ff8a8a'; ctx.font = 'bold 44px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('DAWN ARRIVED FIRST', cx, SCENE.y + 150);
    ctx.fillStyle = '#fff'; ctx.font = '18px Verdana, sans-serif';
    ctx.fillText('The tower keeps its keeper tonight. The rooms remember nothing — try again.', cx, SCENE.y + 188);
  }
  ctx.fillStyle = 'rgba(16,22,44,0.96)';
  rr(ctx, cx - 240, SCENE.y + 220, 480, 190, 12); ctx.fill();
  ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 19px Verdana, sans-serif';
  const mm = String(Math.floor(Math.max(0, state.timeLeft) / 60)).padStart(2, '0');
  const ss = String(Math.floor(Math.max(0, state.timeLeft) % 60)).padStart(2, '0');
  ctx.fillText(`Score ${state.score} · Time left ${mm}:${ss}`, cx, SCENE.y + 258);
  ctx.fillStyle = '#cfe0ff'; ctx.font = '16px Verdana, sans-serif';
  ctx.fillText(`Locks opened ${state.locksOpened}/${CENSUS.locks} · Clues found ${state.cluesFound}/${CENSUS.clues}`, cx, SCENE.y + 292);
  ctx.fillText(`Rooms escaped ${state.solvedRooms.length}/${CENSUS.rooms} · Hints used ${state.hintsUsed}`, cx, SCENE.y + 322);
  ctx.fillText(`Dawn numbers spoken: ${state.dawnNumbers.join(' · ') || '—'}`, cx, SCENE.y + 352);
  ctx.fillStyle = '#9fb4d8'; ctx.font = '13px Verdana, sans-serif';
  ctx.fillText('Press R or click BEGIN to play again.', cx, SCENE.y + 386);
  ctx.fillStyle = 'rgba(60,160,90,0.95)';
  rr(ctx, cx - 130, SCENE.y + 428, 260, 48, 10); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 20px Verdana, sans-serif';
  ctx.fillText('▶  PLAY AGAIN', cx, SCENE.y + 460);
}

export function drawGame(ctx, state, hover, t) {
  ctx.fillStyle = '#070a16';
  ctx.fillRect(0, 0, W, H);
  if (state.screen === 'title') {
    drawTitle(ctx, state, t);
    return;
  }
  if (state.screen === 'win' || state.screen === 'lose') {
    drawScorebug(ctx, state);
    drawEnd(ctx, state, t);
    drawPanel(ctx, state);
    drawInventory(ctx, state);
    drawTicker(ctx, state);
    return;
  }
  const room = currentRoom(state);
  drawRoomShell(ctx, room, t);
  drawDoor(ctx, state, t);
  room.props.forEach((prop) => drawProp(ctx, state, prop, t, hover && hover.id === prop.id));
  drawScorebug(ctx, state);
  drawPanel(ctx, state);
  drawMessage(ctx, state);
  drawInventory(ctx, state);
  drawTicker(ctx, state);
  if (state.overlay === 'keypad') drawKeypadOverlay(ctx, state);
  if (state.overlay === 'dial') drawDialOverlay(ctx, state);
  if (state.overlay === 'journal') drawJournalOverlay(ctx, state);
}
