// Top HUD: title, contract, goal progress bar, budget, part count, peak joint stress, clock and mode.
import { VIEW_W } from '../core/config.js';
import { stressColor } from '../render/materials.js';

export const HUD_H = 70;

function chip(ctx, x, y, w, title, value, color = '#f7ead2') {
  ctx.fillStyle = 'rgba(47,37,54,0.95)';
  ctx.beginPath(); ctx.roundRect(x, y, w, 52, 8); ctx.fill();
  ctx.fillStyle = '#bfae93'; ctx.font = '700 12px Verdana, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillText(title, x + 10, y + 18);
  ctx.fillStyle = color; ctx.font = '800 21px Verdana, sans-serif';
  ctx.fillText(value, x + 10, y + 43);
}

export function drawHud(ctx, info) {
  ctx.fillStyle = 'rgba(22,16,26,0.92)';
  ctx.fillRect(0, 0, VIEW_W, HUD_H);
  ctx.fillStyle = '#e8b45a'; ctx.fillRect(0, HUD_H - 3, VIEW_W, 3);

  ctx.fillStyle = '#e8b45a'; ctx.font = '900 27px "Trebuchet MS", Verdana, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillText('SIEGEWRIGHT', 14, 32);
  ctx.fillStyle = '#f7ead2'; ctx.font = '700 13px Verdana, sans-serif';
  ctx.fillText(`${info.contractNo}/4  ${info.contractTitle}`, 16, 54);

  // Goal bar: the result of the player's construction, live.
  const gx = 250; const gw = 360;
  ctx.fillStyle = 'rgba(47,37,54,0.95)'; ctx.beginPath(); ctx.roundRect(gx, 9, gw, 52, 8); ctx.fill();
  ctx.fillStyle = '#bfae93'; ctx.font = '700 12px Verdana, sans-serif';
  ctx.fillText(info.brief, gx + 10, 25);
  ctx.fillStyle = '#1a1218'; ctx.fillRect(gx + 10, 32, gw - 20, 20);
  const k = Math.max(0, Math.min(1, info.progress));
  ctx.fillStyle = info.done ? '#7fd36b' : (info.failed ? '#ff5a4a' : '#ffc34d');
  ctx.fillRect(gx + 10, 32, (gw - 20) * k, 20);
  if (info.need < 1) { const nx = gx + 10 + (gw - 20) * info.need; ctx.fillStyle = '#fff'; ctx.fillRect(nx - 1, 29, 3, 26); }
  ctx.fillStyle = '#1b1420'; ctx.font = '900 14px Verdana, sans-serif'; ctx.textAlign = 'center';
  ctx.lineWidth = 4; ctx.strokeStyle = '#1b1420'; ctx.lineJoin = 'round';
  ctx.strokeText(info.goalLabel, gx + gw / 2, 47);
  ctx.fillStyle = '#fff6e0';
  ctx.fillText(info.goalLabel, gx + gw / 2, 47);
  ctx.textAlign = 'left';

  chip(ctx, 620, 9, 150, 'BUDGET', info.budgetText, info.overBudget ? '#ff5a4a' : '#f7ead2');
  chip(ctx, 778, 9, 96, 'PARTS', String(info.parts));
  chip(ctx, 882, 9, 134, 'PEAK STRESS', `${Math.round(info.peakStress * 100)}%`, stressColor(info.peakStress));
  chip(ctx, 1024, 9, 104, 'TIME', `${info.seconds.toFixed(1)}s`);
  const modeColor = info.mode === 'RUN' ? '#7fd36b' : '#9fe7ff';
  ctx.fillStyle = modeColor; ctx.beginPath(); ctx.roundRect(1136, 9, 132, 52, 8); ctx.fill();
  ctx.fillStyle = '#1b1420'; ctx.font = '900 19px Verdana, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(info.mode === 'RUN' ? (info.slowmo ? 'RUN 0.25x' : 'RUN 1x') : 'BUILD', 1202, 37);
  ctx.font = '700 11px Verdana, sans-serif';
  ctx.fillText(info.mode === 'RUN' ? 'SPACE = edit' : 'SPACE = test', 1202, 54);
  ctx.textAlign = 'left';
}
