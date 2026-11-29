// The backdrop: dusk sky, ridges, a far castle silhouette, terrain strata, moat water and banners.
import { VIEW_W, VIEW_H, PALETTE } from '../core/config.js';
import { makeRng } from '../core/rng.js';

let cachedSky = null;

function paintSky(seed) {
  const c = document.createElement('canvas');
  c.width = VIEW_W; c.height = VIEW_H;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H * 0.8);
  g.addColorStop(0, PALETTE.skyTop);
  g.addColorStop(0.55, PALETTE.skyMid);
  g.addColorStop(1, PALETTE.skyLow);
  ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const sun = ctx.createRadialGradient(880, 420, 10, 880, 420, 220);
  sun.addColorStop(0, 'rgba(255,240,200,0.95)'); sun.addColorStop(0.2, 'rgba(255,210,140,0.6)'); sun.addColorStop(1, 'rgba(255,180,100,0)');
  ctx.fillStyle = sun; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const rng = makeRng(seed);
  ctx.fillStyle = 'rgba(255,230,210,0.25)';
  for (let i = 0; i < 6; i++) {
    const x = rng.range(0, VIEW_W); const y = rng.range(90, 300); const w = rng.range(120, 260);
    ctx.beginPath(); ctx.ellipse(x, y, w, 12, 0, 0, Math.PI * 2); ctx.fill();
  }
  ridge(ctx, rng, 520, 70, PALETTE.hillFar);
  castleSilhouette(ctx, 1030, 520);
  ridge(ctx, rng, 590, 45, PALETTE.hillNear);
  return c;
}

function ridge(ctx, rng, base, amp, color) {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.moveTo(0, VIEW_H);
  for (let x = 0; x <= VIEW_W; x += 40) ctx.lineTo(x, base - Math.abs(Math.sin(x * 0.004 + rng.range(0, 0.3))) * amp - rng.range(0, 14));
  ctx.lineTo(VIEW_W, VIEW_H); ctx.closePath(); ctx.fill();
}

function castleSilhouette(ctx, x, base) {
  ctx.fillStyle = 'rgba(52,40,64,0.85)';
  ctx.fillRect(x, base - 70, 120, 70);
  for (let i = 0; i < 6; i++) ctx.fillRect(x + i * 20, base - 80, 12, 12);
  ctx.fillRect(x - 24, base - 110, 30, 110);
  ctx.fillRect(x + 114, base - 120, 32, 120);
  ctx.beginPath(); ctx.moveTo(x - 28, base - 110); ctx.lineTo(x - 9, base - 140); ctx.lineTo(x + 10, base - 110); ctx.fill();
}

export function drawBackdrop(ctx, seed = 3) {
  if (!cachedSky) cachedSky = paintSky(seed);
  ctx.drawImage(cachedSky, 0, 0);
}

export function drawTerrain(ctx, terrain) {
  for (const t of terrain) {
    if (t.style === 'water') {
      const g = ctx.createLinearGradient(0, t.y, 0, t.y + t.h);
      g.addColorStop(0, '#4a90b0'); g.addColorStop(1, '#1d3f55');
      ctx.fillStyle = g; ctx.fillRect(t.x, t.y, t.w, t.h);
      ctx.strokeStyle = 'rgba(220,240,255,0.5)'; ctx.lineWidth = 2;
      for (let x = t.x + 10; x < t.x + t.w - 20; x += 46) { ctx.beginPath(); ctx.moveTo(x, t.y + 8); ctx.quadraticCurveTo(x + 10, t.y + 3, x + 22, t.y + 8); ctx.stroke(); }
      continue;
    }
    const stone = t.style === 'cliff';
    ctx.fillStyle = stone ? '#6d6259' : PALETTE.earth;
    ctx.fillRect(t.x, t.y, t.w, t.h);
    ctx.fillStyle = stone ? '#574e46' : PALETTE.earthDark;
    for (let y = t.y + 26; y < t.y + t.h; y += 28) ctx.fillRect(t.x, y, t.w, 5);
    if (stone) {
      ctx.strokeStyle = '#463f37'; ctx.lineWidth = 2;
      for (let y = t.y; y < t.y + t.h; y += 28) for (let x = t.x + ((y / 28) % 2) * 20; x < t.x + t.w; x += 40) ctx.strokeRect(x, y, 40, 28);
    }
    ctx.fillStyle = PALETTE.grass; ctx.fillRect(t.x, t.y - 4, t.w, 9);
    ctx.fillStyle = '#8fae4c'; ctx.fillRect(t.x, t.y - 4, t.w, 3);
  }
}

export function drawBanner(ctx, x, y, color, wind = 0) {
  ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 70); ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.moveTo(x, y - 70); ctx.quadraticCurveTo(x + 22, y - 64 + wind, x + 40, y - 60); ctx.lineTo(x, y - 46); ctx.closePath(); ctx.fill();
}
