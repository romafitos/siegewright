// The Matter.js world: engine settings, terrain and the fixed step every run uses.
import { GROUND_Y, VIEW_W, STEP_MS } from '../core/config.js';

const M = () => window.Matter;

export function createWorld() {
  const { Engine } = M();
  const engine = Engine.create({
    positionIterations: 10,
    velocityIterations: 8,
    constraintIterations: 6,
    enableSleeping: false,
  });
  engine.gravity.y = 1;
  return { engine, terrain: [], time: 0, steps: 0 };
}

// Terrain is a list of static boxes; a contract describes it as rectangles in screen space.
export function buildTerrain(world, rects) {
  const { Bodies, Composite } = M();
  for (const r of rects) {
    const body = Bodies.rectangle(r.x + r.w / 2, r.y + r.h / 2, r.w, r.h, {
      isStatic: true,
      isSensor: r.style === 'water', // water is drawn, not stood on: whatever falls in sinks to the moat bed
      friction: 0.9,
      label: 'terrain',
    });
    body.plugin = { kind: 'terrain', style: r.style || 'earth' };
    world.terrain.push({ ...r, body });
    Composite.add(world.engine.world, body);
  }
}

export function flatGround() {
  return [{ x: -200, y: GROUND_Y, w: VIEW_W + 400, h: 200, style: 'earth' }];
}

export function stepWorld(world, scale = 1) {
  M().Engine.update(world.engine, STEP_MS * scale);
  world.time += STEP_MS * scale;
  world.steps += 1;
}

export function clearWorld(world) {
  const { Composite, Engine } = M();
  Composite.clear(world.engine.world, false, true);
  Engine.clear(world.engine);
  world.terrain = [];
  world.time = 0;
  world.steps = 0;
}

export function allBodies(world) {
  return M().Composite.allBodies(world.engine.world);
}
