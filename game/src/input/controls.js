// Keyboard and mouse wiring: canvas-space pointer, part hotkeys and the run controls.
import { VIEW_W, VIEW_H } from '../core/config.js';
import { PARTS } from '../parts/catalog.js';
import { toolbarHit } from '../ui/toolbar.js';

export function canvasPoint(canvas, ev) {
  const r = canvas.getBoundingClientRect();
  return { x: ((ev.clientX - r.left) / r.width) * VIEW_W, y: ((ev.clientY - r.top) / r.height) * VIEW_H };
}

export function bindInput(canvas, game) {
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('mousedown', (e) => {
    const p = canvasPoint(canvas, e);
    const hit = toolbarHit(p);
    if (hit) { game.editor.selectTool(hit); return; }
    if (game.run.mode !== 'build') { game.grab(p); return; }
    if (e.button === 2) { const keep = game.editor.tool; game.editor.selectTool('erase'); game.editor.pointerDown(p); game.editor.selectTool(keep); return; }
    game.editor.pointerDown(p);
  });
  canvas.addEventListener('mousemove', (e) => {
    const p = canvasPoint(canvas, e);
    if (game.run.mode === 'build') game.editor.pointerMove(p); else game.drag(p);
  });
  window.addEventListener('mouseup', (e) => {
    const p = canvasPoint(canvas, e);
    if (game.run.mode === 'build') game.editor.pointerUp(p); else game.release();
  });
  window.addEventListener('keydown', (e) => {
    const k = e.key.toUpperCase();
    const part = PARTS.find((p) => p.key === k);
    if (part && game.run.mode === 'build') { game.editor.selectTool(part.id); return; }
    if (k === ' ') { e.preventDefault(); game.toggleRun(); }
    else if (k === 'E') game.detonate();
    else if (k === 'T') game.run.slowmo = !game.run.slowmo;
    else if (k === 'H') game.run.showStress = !game.run.showStress;
    else if (k === 'B') game.loadBlueprint();
    else if (k === 'Z') game.editor.undo();
    else if (k === 'R') game.editor.clear();
    else if (k === 'C') game.nextContract();
  });
}
