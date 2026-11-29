// One contract attempt: the editable blueprint, the live physics run built from it, and its result.
import { createWorld, buildTerrain, stepWorld, clearWorld } from '../physics/world.js';
import { assemble } from '../physics/assemble.js';
import { updateJoints } from '../physics/joints.js';
import { watchImpacts } from '../physics/impacts.js';
import { detonate, detonateAll } from '../physics/blast.js';
import { partById } from '../parts/catalog.js';
import { CONTRACTS, starsFor, scoreFor } from './contracts.js';
import { STEP_MS, SLOWMO_FACTOR } from '../core/config.js';

const M = () => window.Matter;

export function blueprintCost(bp) {
  let cost = 0;
  for (const l of bp.links) cost += (partById(l.part) || { cost: 0 }).cost;
  for (const s of bp.solids) cost += (partById(s.part) || { cost: 0 }).cost;
  for (const n of bp.nodes) if (n.pinned) cost += 5;
  return cost;
}

export function partCount(bp) {
  return bp.links.length + bp.solids.length;
}

export function createRun(contractIndex, blueprint, fx) {
  const contract = CONTRACTS[contractIndex];
  const world = createWorld();
  buildTerrain(world, contract.terrain);
  const run = {
    contract, contractIndex, world, fx, blueprint,
    mode: 'build', machine: null, targets: [], cart: null,
    trails: new Map(), slowmo: false, showStress: true, elapsed: 0,
    result: null, spent: blueprintCost(blueprint), pendingKegs: [],
  };
  watchImpacts(world, fx, (keg) => run.pendingKegs.push(keg));
  return run;
}

function spawnTargets(run) {
  const { Bodies, Composite } = M();
  const solids = run.contract.targets();
  for (const s of solids) {
    const w = s.w || 40; const h = s.h || 40;
    const keg = s.part === 'keg';
    const b = Bodies.rectangle(s.x, s.y, w, h, { density: keg ? 0.0014 : 0.0022, friction: 0.8, restitution: 0.02, label: keg ? 'keg' : 'block', chamfer: { radius: keg ? 8 : 2 } });
    b.plugin = { kind: keg ? 'keg' : 'block', part: s.part, w, h, owner: 'keep', cracked: 0, home: { x: s.x, y: s.y } };
    run.targets.push(b);
  }
  Composite.add(run.world.engine.world, run.targets);
}

// Leave build mode: assemble the blueprint and let gravity have it.
export function startRun(run) {
  if (run.mode === 'run') return;
  clearWorld(run.world);
  buildTerrain(run.world, run.contract.terrain);
  run.fx.reset();
  run.targets = [];
  run.trails.clear();
  run.machine = assemble(run.blueprint, run.world);
  spawnTargets(run);
  run.cart = run.machine.motors.length ? run.machine.motors[run.machine.motors.length - 1].body : null;
  run.mode = 'run';
  run.elapsed = 0;
  run.result = null;
  run.spent = blueprintCost(run.blueprint);
}

export function stopRun(run) {
  clearWorld(run.world);
  buildTerrain(run.world, run.contract.terrain);
  run.fx.reset();
  run.machine = null;
  run.targets = [];
  run.mode = 'build';
  run.result = null;
}

export function previewTargets(run) {
  if (run.targets.length || run.mode !== 'build') return;
  spawnTargets(run);
}

export function fireKegs(run) {
  if (run.mode !== 'run' || !run.machine) return 0;
  return detonateAll(run.machine.bodies, run.world, run.fx);
}

export function stepRun(run) {
  if (run.mode === 'build') { run.fx.step(); return; }
  const scale = run.slowmo ? SLOWMO_FACTOR : 1;
  updateJoints(run.machine, run.world, run.fx, true);
  stepWorld(run.world, scale);
  while (run.pendingKegs.length) {
    const keg = run.pendingKegs.shift();
    if (!keg.plugin.gone) detonate(keg, run.world, run.fx);
  }
  run.fx.step();
  run.elapsed += (STEP_MS * scale) / 1000;
  for (const b of run.machine.bodies) {
    if (b.plugin.kind !== 'boulder' || b.speed < 1.5) continue;
    const t = run.trails.get(b) || [];
    t.push({ x: b.position.x, y: b.position.y });
    if (t.length > 160) t.shift(); // long enough to draw the whole flight arc
    run.trails.set(b, t);
  }
  const res = run.contract.goal(run);
  run.live = res;
  if (!run.result && (res.done || res.failed || run.elapsed > 14)) {
    run.result = finishResult(run, res);
  }
}

function finishResult(run, res) {
  const broken = run.machine ? run.machine.broken : 0;
  const stars = starsFor(res, run.spent, run.contract.budget, run.elapsed);
  const score = scoreFor(res, run.spent, run.contract.budget, run.elapsed, broken);
  return { ...res, stars, score, seconds: run.elapsed, broken, at: run.world.steps };
}
