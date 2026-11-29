// Boot: canvas, the game object the input drives, the fixed-step loop and screenshot staging.
import { VIEW_W, VIEW_H } from './core/config.js';
import { createEffects } from './render/effects.js';
import { drawFrame } from './render/renderer.js';
import { createRun, startRun, stopRun, stepRun, fireKegs, previewTargets } from './levels/run.js';
import { CONTRACTS } from './levels/contracts.js';
import { createEditor } from './build/editor.js';
import { bindInput } from './input/controls.js';
import { defaultDesign } from './levels/designs.js';
import { stageShot } from './shots/staging.js';

const M = () => window.Matter;

function createGame(canvas) {
  const ctx = canvas.getContext('2d');
  const fx = createEffects(11);
  const game = { canvas, ctx, fx, run: null, editor: null, mouse: null };
  let blueprint = defaultDesign(0);
  game.editor = createEditor(() => game.run.blueprint, (bp) => { game.run.blueprint = bp; });
  game.setContract = (i, design) => {
    blueprint = design || defaultDesign(i);
    game.run = createRun(i, blueprint, fx);
    previewTargets(game.run);
  };
  game.toggleRun = () => { if (game.run.mode === 'build') startRun(game.run); else { stopRun(game.run); previewTargets(game.run); } };
  game.detonate = () => fireKegs(game.run);
  game.loadBlueprint = () => { if (game.run.mode === 'build') { game.run.blueprint = defaultDesign(game.run.contractIndex); } };
  game.nextContract = () => game.setContract((game.run.contractIndex + 1) % CONTRACTS.length);
  game.grab = (p) => {
    const { Query, Constraint, Composite } = M();
    const bodies = Composite.allBodies(game.run.world.engine.world).filter((b) => !b.isStatic);
    const hit = Query.point(bodies, p)[0];
    if (!hit) return;
    game.mouse = Constraint.create({ pointA: { ...p }, bodyB: hit, pointB: { x: p.x - hit.position.x, y: p.y - hit.position.y }, stiffness: 0.08, length: 0 });
    game.mouse.plugin = { breakStrain: 0, pin: true };
    Composite.add(game.run.world.engine.world, game.mouse);
  };
  game.drag = (p) => { if (game.mouse) { game.mouse.pointA.x = p.x; game.mouse.pointA.y = p.y; } };
  game.release = () => { if (game.mouse) { M().Composite.remove(game.run.world.engine.world, game.mouse); game.mouse = null; } };
  game.step = () => stepRun(game.run);
  game.draw = (opts) => drawFrame(ctx, game.run, game.editor, opts);
  game.setContract(0);
  return game;
}

function fit(canvas) {
  const s = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.style.width = `${Math.floor(VIEW_W * s)}px`;
  canvas.style.height = `${Math.floor(VIEW_H * s)}px`;
}

function boot() {
  const canvas = document.getElementById('stage');
  canvas.width = VIEW_W; canvas.height = VIEW_H;
  fit(canvas);
  window.addEventListener('resize', () => fit(canvas));
  const game = createGame(canvas);
  window.siegewright = game;
  const shot = new URLSearchParams(location.search).get('shot');
  if (shot) { stageShot(game, shot); document.body.dataset.ready = '1'; return; }
  bindInput(canvas, game);
  let last = performance.now();
  let acc = 0;
  const frame = (now) => {
    acc += Math.min(100, now - last); last = now;
    while (acc >= 1000 / 60) { game.step(); acc -= 1000 / 60; }
    game.draw();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

boot();
