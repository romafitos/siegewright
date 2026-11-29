// The result card shown when a run ends: verdict, stars, score breakdown and one tip for the rebuild.
export function tipFor(result, run) {
  if (result.failed) return 'Deck sagged into the water: add a top chord or swap the middle bay to iron.';
  if (!result.done && run.machine && run.machine.broken > 3) return `${run.machine.broken} joints snapped: brace the red beams with a triangle.`;
  if (!result.done) return 'Not enough force: heavier counterweight or a later latch release.';
  if (result.stars < 3) return 'Goal met. Spend less or finish faster for the third star.';
  return 'Flawless. Try the Free Yard and break it on purpose.';
}

function star(ctx, x, y, r, on) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.45 : r;
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fillStyle = on ? '#ffd166' : 'rgba(255,255,255,0.15)';
  ctx.fill();
  ctx.strokeStyle = on ? '#7a5410' : 'rgba(255,255,255,0.3)'; ctx.lineWidth = 2; ctx.stroke();
}

export function drawResultCard(ctx, result, run, box = { x: 760, y: 92, w: 500, h: 300 }) {
  const { x, y, w, h } = box;
  ctx.fillStyle = 'rgba(22,16,26,0.93)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = result.done ? '#7fd36b' : '#ff5a4a'; ctx.lineWidth = 4; ctx.stroke();
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = result.done ? '#7fd36b' : '#ff7a6a';
  ctx.font = '900 34px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(result.done ? 'CONTRACT MET' : 'CONTRACT FAILED', x + 24, y + 50);
  ctx.fillStyle = '#f7ead2'; ctx.font = '700 17px Verdana, sans-serif';
  ctx.fillText(`${run.contract.title} · ${result.label}`, x + 24, y + 80);
  for (let i = 0; i < 3; i++) star(ctx, x + w - 150 + i * 46, y + 40, 20, i < result.stars);
  const s = result.score;
  const rows = [
    ['Goal progress', `${Math.round(result.progress * 100)}%`, `+${s.base}`],
    ['Budget left', `$${Number.isFinite(run.contract.budget) ? run.contract.budget - run.spent : '∞'}`, `+${s.thrift}`],
    ['Time', `${result.seconds.toFixed(1)}s`, `+${s.speed}`],
    ['Joints snapped', String(result.broken), ''],
  ];
  ctx.font = '700 17px Verdana, sans-serif';
  rows.forEach((r, i) => {
    const ry = y + 118 + i * 30;
    ctx.fillStyle = '#bfae93'; ctx.textAlign = 'left'; ctx.fillText(r[0], x + 24, ry);
    ctx.fillStyle = '#f7ead2'; ctx.textAlign = 'right'; ctx.fillText(r[1], x + w - 130, ry);
    ctx.fillStyle = '#e8b45a'; ctx.fillText(r[2], x + w - 24, ry);
  });
  ctx.fillStyle = '#e8b45a'; ctx.fillRect(x + 24, y + 232, w - 48, 2);
  ctx.textAlign = 'left'; ctx.fillStyle = '#f7ead2'; ctx.font = '900 22px Verdana, sans-serif';
  ctx.fillText('SCORE', x + 24, y + 262);
  ctx.textAlign = 'right'; ctx.fillStyle = '#ffd166'; ctx.fillText(s.total.toLocaleString('en-US'), x + w - 24, y + 262);
  ctx.textAlign = 'left'; ctx.fillStyle = '#9fe7ff'; ctx.font = '700 14px Verdana, sans-serif';
  ctx.fillText(`TIP: ${tipFor(result, run)}`, x + 24, y + 288, w - 48);
}
