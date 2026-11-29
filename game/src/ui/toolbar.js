// Bottom build toolbar: twelve part buttons with icon, hotkey and cost, plus the controls strip above it.
import { PARTS, MATERIALS } from '../parts/catalog.js';
import { VIEW_W, VIEW_H } from '../core/config.js';

export const TOOLBAR_H = 92;
const TOP = VIEW_H - TOOLBAR_H;
const PAD = 10;
const BTN_W = (VIEW_W - PAD * 2 - 6 * 11) / 12;

export function toolbarButtons() {
  return PARTS.map((part, i) => ({ part, x: PAD + i * (BTN_W + 6), y: TOP + 10, w: BTN_W, h: TOOLBAR_H - 18 }));
}

export function toolbarHit(p) {
  if (p.y < TOP) return null;
  const b = toolbarButtons().find((b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
  return b ? b.part.id : null;
}

function icon(ctx, kind, cx, cy, material) {
  const m = material ? MATERIALS[material] : null;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.lineWidth = 2;
  switch (kind) {
    case 'beam':
      ctx.rotate(-0.35); ctx.fillStyle = m.tone; ctx.strokeStyle = m.edge;
      ctx.beginPath(); ctx.roundRect(-22, -5, 44, 10, 3); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ddd'; ctx.beginPath(); ctx.arc(-22, 0, 4, 0, 7); ctx.arc(22, 0, 4, 0, 7); ctx.fill();
      break;
    case 'rope':
      ctx.strokeStyle = '#d8b878'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-20, -8); ctx.quadraticCurveTo(0, 14, 20, -8); ctx.stroke();
      break;
    case 'spring':
      ctx.strokeStyle = '#cfd6de'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-22, 0);
      for (let i = 1; i < 8; i++) ctx.lineTo(-22 + i * 5.5, i % 2 ? -8 : 8);
      ctx.lineTo(22, 0); ctx.stroke();
      break;
    case 'block':
      ctx.fillStyle = '#9b9184'; ctx.strokeStyle = '#463f37'; ctx.fillRect(-14, -14, 28, 28); ctx.strokeRect(-14, -14, 28, 28);
      break;
    case 'weight':
      ctx.fillStyle = '#4e555f'; ctx.strokeStyle = '#1e2227'; ctx.fillRect(-15, -13, 30, 26); ctx.strokeRect(-15, -13, 30, 26);
      ctx.fillStyle = '#c9cfd6'; ctx.font = '800 9px Verdana'; ctx.textAlign = 'center'; ctx.fillText('180', 0, 4);
      break;
    case 'wheel': case 'motor':
      ctx.fillStyle = '#2b2626'; ctx.beginPath(); ctx.arc(0, 0, 15, 0, 7); ctx.fill();
      ctx.fillStyle = kind === 'motor' ? '#d0782e' : '#a87b4a'; ctx.beginPath(); ctx.arc(0, 0, 10, 0, 7); ctx.fill();
      if (kind === 'motor') { ctx.fillStyle = '#ffe2a0'; ctx.font = '900 11px Verdana'; ctx.textAlign = 'center'; ctx.fillText('M', 0, 4); }
      break;
    case 'boulder':
      ctx.fillStyle = '#8f857a'; ctx.strokeStyle = '#3a332c'; ctx.beginPath(); ctx.arc(0, 0, 13, 0, 7); ctx.fill(); ctx.stroke();
      break;
    case 'keg':
      ctx.fillStyle = '#8a2b22'; ctx.strokeStyle = '#2a0c08'; ctx.beginPath(); ctx.roundRect(-12, -15, 24, 30, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#c9a24a'; ctx.fillRect(-12, -7, 24, 3); ctx.fillRect(-12, 6, 24, 3);
      break;
    case 'pin':
      ctx.fillStyle = '#e8b45a'; ctx.strokeStyle = '#2a2026'; ctx.beginPath(); ctx.arc(0, -4, 8, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillRect(-2, 2, 4, 12);
      break;
    case 'erase':
      ctx.strokeStyle = '#ff7a6a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-11, -11); ctx.lineTo(11, 11); ctx.moveTo(11, -11); ctx.lineTo(-11, 11); ctx.stroke();
      break;
    default: break;
  }
  ctx.restore();
}

export function drawToolbar(ctx, selected, budgetLeft, controlsLine) {
  ctx.fillStyle = 'rgba(22,16,26,0.94)';
  ctx.fillRect(0, TOP, VIEW_W, TOOLBAR_H);
  ctx.fillStyle = '#e8b45a'; ctx.fillRect(0, TOP, VIEW_W, 3);
  ctx.fillStyle = 'rgba(22,16,26,0.8)';
  ctx.fillRect(0, TOP - 30, VIEW_W, 30);
  ctx.fillStyle = '#f7ead2'; ctx.font = '700 16px Verdana, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(controlsLine, 14, TOP - 15);
  for (const b of toolbarButtons()) {
    const on = b.part.id === selected;
    const afford = b.part.cost <= budgetLeft;
    ctx.fillStyle = on ? '#e8b45a' : '#2f2536';
    ctx.strokeStyle = on ? '#fff1c8' : '#5a4a62';
    ctx.lineWidth = on ? 3 : 1.5;
    ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 8); ctx.fill(); ctx.stroke();
    icon(ctx, b.part.kind, b.x + b.w / 2, b.y + 24, b.part.material);
    ctx.fillStyle = on ? '#1b1420' : (afford ? '#f7ead2' : '#8a7a8a');
    ctx.font = '700 13px Verdana, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(b.part.label, b.x + b.w / 2, b.y + 50);
    ctx.font = '700 12px Verdana, sans-serif';
    ctx.fillStyle = on ? '#3a2a1a' : '#e8b45a';
    ctx.fillText(`[${b.part.key}]  ${b.part.cost ? '$' + b.part.cost : 'free'}`, b.x + b.w / 2, b.y + 66);
  }
}
