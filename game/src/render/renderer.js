// Draws one frame: backdrop, terrain, the build grid or the live machine, effects, HUD, toolbar and result.
import { VIEW_W, VIEW_H, GRID } from '../core/config.js';
import { drawBackdrop, drawTerrain, drawBanner } from './scene.js';
import { drawBeam, drawNode, drawBlock, drawWeight, drawKeg, drawWheel, drawBoulder, drawRope, drawSpring, stressColor } from './materials.js';
import { drawEffects, drawForceLabels, drawBattleLog } from './effects.js';
import { drawHud, HUD_H } from '../ui/hud.js';
import { drawToolbar, TOOLBAR_H } from '../ui/toolbar.js';
import { drawResultCard } from '../ui/results.js';
import { partById, MATERIALS } from '../parts/catalog.js';
import { blueprintCost, partCount } from '../levels/run.js';

const CONTROLS = 'LMB place / drag beam   RMB erase   SPACE test   E detonate   T slow-mo   H stress   B blueprint   Z undo   C next contract';

function drawDecor(ctx, run) {
  const c = run.contract;
  if (c.flagX) drawBanner(ctx, c.flagX, 560, '#e8423a', 4);
  if (c.lineX) {
    ctx.strokeStyle = '#ff5a4a'; ctx.setLineDash([12, 8]); ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(c.lineX, HUD_H + 40); ctx.lineTo(c.lineX, 668); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#ff5a4a'; ctx.font = '800 15px Verdana'; ctx.textAlign = 'left'; ctx.fillText('RED LINE', c.lineX + 8, HUD_H + 56);
  }
  if (c.id === 'keep') { drawBanner(ctx, 1150, 668, '#3a6fd8', 3); drawBanner(ctx, 860, 668, '#3a6fd8', -2); }
}

function drawGrid(ctx) {
  ctx.strokeStyle = 'rgba(255,255,255,0.08)'; ctx.lineWidth = 1;
  for (let x = 0; x <= VIEW_W; x += GRID) { ctx.beginPath(); ctx.moveTo(x, HUD_H); ctx.lineTo(x, VIEW_H - TOOLBAR_H - 30); ctx.stroke(); }
  for (let y = HUD_H; y <= VIEW_H - TOOLBAR_H - 30; y += GRID) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(VIEW_W, y); ctx.stroke(); }
}

function drawBlueprint(ctx, bp, editor) {
  const byId = new Map(bp.nodes.map((n) => [n.id, n]));
  for (const l of bp.links) {
    const a = byId.get(l.a); const b = byId.get(l.b); const part = partById(l.part);
    if (!a || !b || !part) continue;
    const mat = MATERIALS[part.material];
    ctx.strokeStyle = part.kind === 'beam' ? mat.tone : (part.kind === 'spring' ? '#cfd6de' : '#d8b878');
    ctx.lineWidth = part.kind === 'beam' ? (part.id === 'iron' ? 9 : 11) : 3;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
  for (const s of bp.solids) {
    const part = partById(s.part);
    ctx.globalAlpha = 0.9;
    const fake = { position: { x: s.x, y: s.y }, angle: 0, plugin: { kind: part.kind, w: s.w || (part.kind === 'weight' ? 54 : part.kind === 'keg' ? 34 : 40), h: s.h || (part.kind === 'weight' ? 54 : 40), r: s.r || (part.kind === 'boulder' ? 16 : 26), owner: s.owner } };
    if (part.kind === 'block') drawBlock(ctx, fake);
    else if (part.kind === 'weight') { drawWeight(ctx, fake); const n = s.hang && s.node && byId.get(s.node); if (n) { ctx.strokeStyle = '#d8b878'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(n.x, n.y); ctx.lineTo(s.x, s.y - 27); ctx.stroke(); } }
    else if (part.kind === 'keg') drawKeg(ctx, fake);
    else if (part.kind === 'boulder') drawBoulder(ctx, fake);
    else drawWheel(ctx, fake);
    ctx.globalAlpha = 1;
  }
  for (const n of bp.nodes) drawNode(ctx, { position: n }, n.pinned);
  if (editor && editor.drag) {
    const d = editor.drag;
    ctx.strokeStyle = editor.dragTooLong() ? '#ff5a4a' : '#9fe7ff'; ctx.setLineDash([8, 6]); ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(d.from.x, d.from.y); ctx.lineTo(d.to.x, d.to.y); ctx.stroke(); ctx.setLineDash([]);
  }
  if (editor && editor.hover) { ctx.strokeStyle = '#9fe7ff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(editor.hover.x, editor.hover.y, 9, 0, 7); ctx.stroke(); }
}

function drawMachine(ctx, run) {
  const m = run.machine;
  for (const r of m.ropes) if (!r.plugin.removed) drawRope(ctx, r);
  for (const j of m.joints) if (!j.plugin.removed && j.plugin.kind === 'spring') drawSpring(ctx, j);
  for (const l of m.latches) if (!l.plugin.removed) drawRope(ctx, l);
  for (const b of m.bodies) {
    const k = b.plugin.kind;
    if (b.plugin.gone) continue;
    if (k === 'beam') drawBeam(ctx, b, run.showStress);
    else if (k === 'block') drawBlock(ctx, b);
    else if (k === 'weight') drawWeight(ctx, b);
    else if (k === 'keg') drawKeg(ctx, b);
    else if (k === 'wheel' || k === 'motor') drawWheel(ctx, b);
    else if (k === 'boulder') drawBoulder(ctx, b, run.trails.get(b));
  }
  for (const b of m.bodies) if (b.plugin.kind === 'node') drawNode(ctx, b, false);
}

export function peakStress(run) {
  if (!run.machine) return 0;
  let p = 0;
  for (const b of run.machine.bodies) if (b.plugin.kind === 'beam') p = Math.max(p, b.plugin.stress || 0);
  return Math.min(1, p);
}

export function drawFrame(ctx, run, editor, opts = {}) {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  drawBackdrop(ctx);
  drawTerrain(ctx, run.world.terrain);
  drawDecor(ctx, run);
  if (run.mode === 'build') drawGrid(ctx);
  for (const b of run.targets) if (!b.plugin.gone) (b.plugin.kind === 'keg' ? drawKeg : drawBlock)(ctx, b);
  if (run.mode === 'build') drawBlueprint(ctx, run.blueprint, editor);
  else drawMachine(ctx, run);
  drawEffects(ctx, run.fx);
  drawForceLabels(ctx, run.fx);
  if (run.showStress && run.mode === 'run') {
    ctx.fillStyle = 'rgba(22,16,26,0.85)'; ctx.beginPath(); ctx.roundRect(14, HUD_H + 12, 210, 40, 8); ctx.fill();
    const g = ctx.createLinearGradient(24, 0, 214, 0);
    for (let i = 0; i <= 4; i++) g.addColorStop(i / 4, stressColor(i / 4));
    ctx.fillStyle = g; ctx.fillRect(24, HUD_H + 36, 190, 8);
    ctx.fillStyle = '#f7ead2'; ctx.font = '700 12px Verdana'; ctx.textAlign = 'left'; ctx.fillText('JOINT STRESS  0% → SNAP', 24, HUD_H + 29);
  }
  if (run.mode === 'run') drawBattleLog(ctx, run.fx, 14, HUD_H + 60);
  const live = run.live || run.contract.goal(run);
  const spent = blueprintCost(run.blueprint);
  const budget = run.contract.budget;
  drawHud(ctx, {
    contractNo: run.contractIndex + 1, contractTitle: run.contract.title, brief: run.contract.brief,
    progress: live.progress, need: live.need, goalLabel: opts.goalLabel || live.label, done: live.done, failed: live.failed,
    budgetText: Number.isFinite(budget) ? `$${spent} / $${budget}` : `$${spent}`, overBudget: spent > budget,
    parts: partCount(run.blueprint), peakStress: peakStress(run), seconds: run.elapsed, mode: run.mode === 'build' ? 'BUILD' : 'RUN', slowmo: run.slowmo,
  });
  drawToolbar(ctx, editor ? editor.tool : 'timber', Number.isFinite(budget) ? budget - spent : 1e9, CONTROLS);
  if (run.result && opts.showResult !== false) drawResultCard(ctx, run.result, run, opts.resultBox);
  if (editor && editor.message && run.mode === 'build') drawPartCard(ctx, editor);
}

// Build mode: a card beside the cursor naming the part in hand, its price and what it holds.
function drawPartCard(ctx, editor) {
  const at = editor.hover || { x: VIEW_W - 340, y: VIEW_H - TOOLBAR_H - 120 };
  ctx.font = '700 16px Verdana, sans-serif';
  const w = Math.max(220, ctx.measureText(editor.message).width + 28);
  const x = Math.min(VIEW_W - w - 10, at.x + 24);
  const y = Math.max(HUD_H + 10, at.y - 84);
  ctx.fillStyle = 'rgba(22,16,26,0.92)'; ctx.beginPath(); ctx.roundRect(x, y, w, 62, 8); ctx.fill();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2; ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd166'; ctx.fillText(editor.message, x + 14, y + 26);
  ctx.fillStyle = '#bfae93'; ctx.font = '700 13px Verdana, sans-serif';
  ctx.fillText('release to place  ·  SPACE to test the bridge', x + 14, y + 48);
}
