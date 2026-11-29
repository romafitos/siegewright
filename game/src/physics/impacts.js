// Collision listener: turns hard hits into impact labels, dust, cracks on stone and chain-fired kegs.
const M = () => window.Matter;

const LABEL_MIN_KN = 9;

export function impactKiloNewton(pair) {
  const a = pair.bodyA;
  const b = pair.bodyB;
  const rvx = a.velocity.x - b.velocity.x;
  const rvy = a.velocity.y - b.velocity.y;
  const speed = Math.hypot(rvx, rvy);
  const ma = a.isStatic ? b.mass : a.mass;
  const mb = b.isStatic ? a.mass : b.mass;
  const m = Math.min(ma, mb);
  return speed * m * 0.9;
}

export function watchImpacts(world, fx, onKegHit) {
  M().Events.on(world.engine, 'collisionStart', (event) => {
    for (const pair of event.pairs) {
      const kn = impactKiloNewton(pair);
      if (kn < 2) continue;
      const contact = pair.collision.supports && pair.collision.supports[0];
      const at = contact ? { x: contact.x, y: contact.y } : pair.bodyA.position;
      for (const body of [pair.bodyA, pair.bodyB]) {
        const p = body.plugin || {};
        if (p.kind === 'block' && kn > 12) p.cracked = Math.min(3, (p.cracked || 0) + 1);
        if (p.kind === 'keg' && kn > 26 && onKegHit) onKegHit(body);
      }
      fx.dust(at, Math.min(1, kn / 40));
      if (kn >= LABEL_MIN_KN) fx.impact(at, kn);
    }
  });
}
