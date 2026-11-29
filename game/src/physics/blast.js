// Powder kegs: a radial impulse that falls off with distance, plus the flash, ring and label it leaves.
const M = () => window.Matter;

export const BLAST_RADIUS = 190;
export const BLAST_POWER = 0.065;

export function detonate(keg, world, fx) {
  const { Composite, Body } = M();
  const origin = { x: keg.position.x, y: keg.position.y };
  Composite.remove(world.engine.world, keg);
  keg.plugin.gone = true;
  let peak = 0;
  for (const body of Composite.allBodies(world.engine.world)) {
    if (body.isStatic || body === keg) continue;
    const dx = body.position.x - origin.x;
    const dy = body.position.y - origin.y;
    const d = Math.hypot(dx, dy);
    if (d > BLAST_RADIUS || d < 1) continue;
    const fall = 1 - d / BLAST_RADIUS;
    const push = BLAST_POWER * fall * fall * body.mass;
    Body.applyForce(body, body.position, { x: (dx / d) * push, y: (dy / d) * push - push * 0.35 });
    Body.setAngularVelocity(body, body.angularVelocity + (dx > 0 ? 0.08 : -0.08) * fall);
    peak = Math.max(peak, push * 1000);
  }
  fx.blast(origin, BLAST_RADIUS, peak, keg.plugin.owner);
  return peak;
}

export function detonateAll(bodies, world, fx) {
  let n = 0;
  for (const b of bodies) {
    if (b.plugin && b.plugin.kind === 'keg' && !b.plugin.gone) { detonate(b, world, fx); n += 1; }
  }
  return n;
}
