// Screenshot staging: ?shot=<name> plays a contract for a fixed number of steps, then freezes one frame.
import { startRun } from '../levels/run.js';
import { defaultDesign } from '../levels/designs.js';

function play(game, steps, opts = {}) {
  for (let i = 0; i < steps; i++) {
    if (opts.detonateAt === i) game.detonate();
    if (opts.slowmoAt === i) game.run.slowmo = true;
    game.step();
  }
}

// Cover: the trebuchet's boulder smashing the keep while the ram cart rolls in.
export function stageCover(game, steps, detonateAt) {
  game.setContract(0);
  startRun(game.run);
  play(game, steps, { detonateAt });
  game.editor.selectTool('weight');
  game.draw({ showResult: false });
}

// Build: the moat bridge as a blueprint on the grid, an iron beam being dragged in.
export function stageBuild(game) {
  game.setContract(1);
  game.editor.selectTool('iron');
  game.editor.drag = { from: { x: 505, y: 560 }, to: { x: 590, y: 490 }, kind: 'beam' };
  game.editor.hover = { x: 590, y: 490 };
  game.editor.message = 'Iron Beam · 92 px · $30 · holds 15 kN';
  game.draw();
}

// Collapse: a too-light bridge giving way under the cart, joints snapping into the moat.
export function stageCollapse(game, steps) {
  const design = defaultDesign(1);
  // One diagonal (t1 to d2) left out: the truss holds itself up, then folds under the cart.
  design.links = design.links.filter((l) => !(l.a.endsWith('_t1') && l.b.endsWith('_d2')));
  game.setContract(1, design);
  startRun(game.run);
  play(game, steps);
  game.editor.selectTool('timber');
  game.draw({ showResult: false });
}

// Result: the keep contract finished, with the score card.
export function stageResult(game, steps) {
  game.setContract(0);
  startRun(game.run);
  play(game, steps);
  game.editor.selectTool('boulder');
  game.draw({ resultBox: { x: 330, y: 84, w: 470, h: 300 } });
}

export function stageShot(game, name) {
  const q = new URLSearchParams(location.search);
  const steps = Number(q.get('steps') || 0);
  if (name === 'cover') stageCover(game, steps || 200, Number(q.get('det') || 186));
  else if (name === 'build') stageBuild(game);
  else if (name === 'collapse') stageCollapse(game, steps || 200);
  else if (name === 'result') stageResult(game, steps || 600);
}
