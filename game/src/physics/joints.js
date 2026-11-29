// Joint stress, snapping, rope slack, latch release and motor drive — run once per physics step.
const M = () => window.Matter;

// Matter stores constraint offsets already rotated into world orientation, so a point is position + offset.
function worldPoint(body, point) {
  if (!body) return { x: point.x, y: point.y };
  return { x: body.position.x + point.x, y: body.position.y + point.y };
}

export function jointStrain(c) {
  const a = worldPoint(c.bodyA, c.pointA);
  const b = worldPoint(c.bodyB, c.pointB);
  return { strain: Math.hypot(a.x - b.x, a.y - b.y), at: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } };
}

// Joint load in kN for labels: a part's rated load times how far past its stretch limit the pin went.
const RATED_KN = { timber: 7, iron: 15, rope: 5 };
export function strainToKiloNewton(strain, c) {
  const part = c.bodyB && c.bodyB.plugin ? c.bodyB.plugin.part : 'timber';
  const limit = c.plugin && c.plugin.breakStrain > 0 ? c.plugin.breakStrain : 1.2;
  return (RATED_KN[part] || 7) * (strain / limit);
}

export function updateJoints(machine, world, fx, running) {
  const { Composite, Body } = M();
  const beamStress = new Map();
  for (const c of machine.joints) {
    if (c.plugin.removed || c.plugin.pin) continue;
    const { strain, at } = jointStrain(c);
    c.plugin.strain = strain;
    const limit = c.plugin.breakStrain;
    const ratio = limit > 0 ? strain / limit : 0;
    if (c.bodyB && c.bodyB.plugin && c.bodyB.plugin.kind === 'beam') {
      const prev = beamStress.get(c.bodyB) || 0;
      beamStress.set(c.bodyB, Math.max(prev, ratio));
    }
    if (running && limit > 0 && strain > limit) {
      Composite.remove(world.engine.world, c);
      c.plugin.removed = true;
      machine.broken += 1;
      fx.snap(at, strainToKiloNewton(strain, c), c.bodyB && c.bodyB.plugin ? c.bodyB.plugin.part : 'timber');
    }
  }
  for (const [beam, ratio] of beamStress) {
    beam.plugin.stress = beam.plugin.stress * 0.7 + Math.min(1.4, ratio) * 0.3;
  }

  for (const r of machine.ropes) {
    if (r.plugin.removed) continue;
    const a = r.bodyA.position;
    const b = r.bodyB.position;
    const d = Math.hypot(a.x - b.x, a.y - b.y);
    r.plugin.slack = d < r.plugin.restLength - 0.5;
    r.stiffness = r.plugin.slack ? 0.00001 : (r.plugin.kind === 'rope' ? 0.6 : r.stiffness);
    r.plugin.tension = Math.max(0, d - r.plugin.restLength);
  }

  if (!running) return;
  for (const l of machine.latches) {
    if (l.plugin.removed) continue;
    const rel = l.plugin.release;
    const arm = rel.arm ? machine.bodies.find((b) => b.plugin.linkId === rel.arm) : null;
    const angleDeg = arm ? (arm.angle * 180) / Math.PI : 0;
    const hit = arm ? (rel.dir < 0 ? angleDeg <= rel.angle : angleDeg >= rel.angle) : world.time >= (rel.ms || 0);
    if (hit) {
      Composite.remove(world.engine.world, l);
      l.plugin.removed = true;
      l.bodyB.collisionFilter.group = 0;
      fx.release(l.bodyB.position);
    }
  }
  for (const m of machine.motors) {
    Body.setAngularVelocity(m.body, m.body.angularVelocity * 0.8 + m.speed * 0.2);
  }
}
