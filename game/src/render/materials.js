// Drawing each part as a material with weight: grained timber, riveted iron, mortared stone, banded kegs.
import { MATERIALS } from '../parts/catalog.js';

export function stressColor(ratio) {
  const t = Math.max(0, Math.min(1, ratio));
  if (t < 0.5) {
    const k = t / 0.5;
    return `rgb(${Math.round(90 + 165 * k)},${Math.round(210 - 10 * k)},${Math.round(90 - 40 * k)})`;
  }
  const k = (t - 0.5) / 0.5;
  return `rgb(255,${Math.round(200 - 150 * k)},${Math.round(50 - 10 * k)})`;
}

function grainLines(ctx, len, thick, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  for (let i = 1; i < 3; i++) {
    const y = -thick / 2 + (thick * i) / 3;
    ctx.beginPath();
    ctx.moveTo(-len / 2 + 3, y);
    ctx.bezierCurveTo(-len / 6, y - 1.5, len / 6, y + 1.5, len / 2 - 3, y);
    ctx.stroke();
  }
}

export function drawBeam(ctx, body, showStress) {
  const p = body.plugin;
  const mat = MATERIALS[p.part === 'iron' ? 'iron' : 'timber'];
  ctx.save();
  ctx.translate(body.position.x, body.position.y);
  ctx.rotate(body.angle);
  const len = p.length;
  const t = p.thick;
  ctx.fillStyle = showStress && p.stress > 0.3 ? stressColor(p.stress) : mat.tone; // stress shows once a joint is loaded
  ctx.strokeStyle = mat.edge;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(-len / 2, -t / 2, len, t, 3); ctx.fill(); ctx.stroke();
  if (!(showStress && p.stress > 0.3)) {
    if (p.part === 'iron') {
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.fillRect(-len / 2 + 2, -t / 2 + 1, len - 4, 2);
      ctx.fillStyle = '#3b4149';
      for (let x = -len / 2 + 10; x < len / 2 - 6; x += 18) { ctx.beginPath(); ctx.arc(x, 0, 1.8, 0, Math.PI * 2); ctx.fill(); }
    } else {
      grainLines(ctx, len, t, mat.grain);
    }
  }
  ctx.restore();
}

export function drawNode(ctx, body, pinned) {
  ctx.fillStyle = pinned ? '#e8b45a' : '#d7d2c8';
  ctx.strokeStyle = '#2a2026';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(body.position.x, body.position.y, pinned ? 7 : 5.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
}

export function drawBlock(ctx, body) {
  const p = body.plugin;
  const mat = MATERIALS.stone;
  ctx.save();
  ctx.translate(body.position.x, body.position.y);
  ctx.rotate(body.angle);
  const w = p.w; const h = p.h;
  ctx.fillStyle = p.owner === 'keep' ? '#a89a86' : mat.tone;
  ctx.strokeStyle = mat.edge;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(-w / 2 + 2, -h / 2 + 2, w - 4, 4);
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.fillRect(-w / 2 + 2, h / 2 - 6, w - 4, 4);
  if (p.cracked) {
    ctx.strokeStyle = '#3a322b'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(-w * 0.3, -h / 2); ctx.lineTo(-w * 0.05, -h * 0.1); ctx.lineTo(-w * 0.2, h * 0.2);
    if (p.cracked > 1) { ctx.moveTo(w * 0.35, h / 2); ctx.lineTo(w * 0.1, h * 0.05); ctx.lineTo(w * 0.25, -h * 0.25); }
    ctx.stroke();
  }
  ctx.restore();
}

export function drawWeight(ctx, body) {
  const p = body.plugin;
  ctx.save();
  ctx.translate(body.position.x, body.position.y);
  ctx.rotate(body.angle);
  ctx.fillStyle = '#4e555f'; ctx.strokeStyle = '#1e2227'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(-p.w / 2, -p.h / 2, p.w, p.h, 4); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#c9cfd6'; ctx.font = '800 15px Verdana, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '800 12px Verdana, sans-serif'; ctx.fillText('180 kg', 0, p.h / 2 - 10); // under the pin
  ctx.restore();
}

export function drawKeg(ctx, body) {
  const p = body.plugin;
  ctx.save();
  ctx.translate(body.position.x, body.position.y);
  ctx.rotate(body.angle);
  ctx.fillStyle = '#8a2b22'; ctx.strokeStyle = '#2a0c08'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(-p.w / 2, -p.h / 2, p.w, p.h, 8); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#c9a24a';
  ctx.fillRect(-p.w / 2, -p.h * 0.28, p.w, 4); ctx.fillRect(-p.w / 2, p.h * 0.2, p.w, 4);
  ctx.fillStyle = '#ffe2a0'; ctx.font = '900 13px Verdana, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('TNT', 0, 0);
  ctx.restore();
}

export function drawWheel(ctx, body) {
  const p = body.plugin;
  ctx.save();
  ctx.translate(body.position.x, body.position.y);
  ctx.rotate(body.angle);
  ctx.fillStyle = '#2b2626'; ctx.beginPath(); ctx.arc(0, 0, p.r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = p.kind === 'motor' ? '#d0782e' : '#a87b4a';
  ctx.beginPath(); ctx.arc(0, 0, p.r * 0.72, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = 3;
  for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * p.r * 0.7, Math.sin(a) * p.r * 0.7); ctx.stroke(); }
  ctx.fillStyle = '#e8b45a'; ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawBoulder(ctx, body, trail) {
  const p = body.plugin;
  if (trail && trail.length > 1) {
    // Dotted flight path for the whole arc, then a bright streak for the last few frames.
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (let i = 0; i < trail.length - 16; i += 4) {
      ctx.beginPath(); ctx.arc(trail[i].x, trail[i].y, 2.6, 0, Math.PI * 2); ctx.fill();
    }
    const from = Math.max(1, trail.length - 16);
    for (let i = from; i < trail.length; i++) {
      const k = (i - from + 1) / (trail.length - from);
      ctx.strokeStyle = `rgba(255,236,190,${0.55 * k})`;
      ctx.lineWidth = p.r * 1.4 * k;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(trail[i - 1].x, trail[i - 1].y); ctx.lineTo(trail[i].x, trail[i].y); ctx.stroke();
    }
  }
  ctx.save();
  ctx.translate(body.position.x, body.position.y);
  ctx.rotate(body.angle);
  const g = ctx.createRadialGradient(-p.r * 0.3, -p.r * 0.3, 2, 0, 0, p.r);
  g.addColorStop(0, '#c7beb1'); g.addColorStop(1, '#6b6157');
  ctx.fillStyle = g; ctx.strokeStyle = '#3a332c'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, 0, p.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.restore();
}

export function drawRope(ctx, c) {
  const a = c.bodyA.position;
  const b = c.bodyB.position;
  ctx.strokeStyle = '#d8b878';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  if (c.plugin.slack) {
    const sag = Math.max(4, (c.plugin.restLength - Math.hypot(a.x - b.x, a.y - b.y)) * 0.5);
    ctx.quadraticCurveTo((a.x + b.x) / 2, (a.y + b.y) / 2 + sag, b.x, b.y);
  } else {
    ctx.lineTo(b.x, b.y);
  }
  ctx.stroke();
}

export function drawSpring(ctx, c) {
  const a = c.bodyA.position;
  const b = c.bodyB.position;
  const dx = b.x - a.x; const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len; const ny = dx / len;
  ctx.strokeStyle = '#cfd6de'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(a.x, a.y);
  const coils = 9;
  for (let i = 1; i < coils; i++) {
    const t = i / coils; const s = i % 2 ? 7 : -7;
    ctx.lineTo(a.x + dx * t + nx * s, a.y + dy * t + ny * s);
  }
  ctx.lineTo(b.x, b.y); ctx.stroke();
}
