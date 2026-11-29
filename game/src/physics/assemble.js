// Turns a blueprint (nodes, links between nodes, loose solids) into Matter bodies and breakable joints.
import { MATERIALS, partById } from '../parts/catalog.js';

const M = () => window.Matter;

export const NODE_DENSITY = 0.03; // heavy enough that a node never whips between two beams
export const JOINT_STIFFNESS = 0.7; // soft pins: stretch reads as load and stays stable

const BEAM_THICK = { timber: 12, iron: 10 };
const SOLID_SIZE = {
  block: { w: 40, h: 40 },
  weight: { w: 54, h: 54 },
  keg: { w: 34, h: 40 },
};

function tagBody(body, info) {
  body.plugin = Object.assign(body.plugin || {}, info);
  return body;
}

function makeNode(node, group) {
  const { Bodies } = M();
  return tagBody(Bodies.circle(node.x, node.y, 5, {
    density: NODE_DENSITY, // node mass vs beam mass
    collisionFilter: { group },
    friction: 0.8,
    label: 'node',
  }), { kind: 'node', nodeId: node.id });
}

function makeBeam(link, a, b, group) {
  const { Bodies, Body } = M();
  const mat = MATERIALS[partById(link.part).material];
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.max(8, Math.hypot(dx, dy));
  const thick = BEAM_THICK[mat === MATERIALS.iron ? 'iron' : 'timber'];
  const body = Bodies.rectangle((a.x + b.x) / 2, (a.y + b.y) / 2, len, thick, {
    density: mat.density,
    friction: mat.friction,
    collisionFilter: { group },
    label: 'beam',
    chamfer: { radius: 3 },
  });
  Body.setAngle(body, Math.atan2(dy, dx));
  return tagBody(body, { kind: 'beam', part: link.part, linkId: link.id, length: len, thick, stress: 0 });
}

function makeSolid(solid, group) {
  const { Bodies } = M();
  const part = partById(solid.part);
  const mat = MATERIALS[part.material];
  if (part.kind === 'wheel' || part.kind === 'motor') {
    const r = solid.r || 26;
    return tagBody(Bodies.circle(solid.x, solid.y, r, {
      density: 0.002, friction: 1.0, restitution: 0.1, collisionFilter: { group }, label: part.kind,
    }), { kind: part.kind, part: part.id, r, solidId: solid.id });
  }
  if (part.kind === 'boulder') {
    const r = solid.r || 16;
    return tagBody(Bodies.circle(solid.x, solid.y, r, {
      density: mat.density * 4, friction: 0.6, restitution: 0.05, frictionAir: 0.0005, // dense shot stone
      collisionFilter: { group: solid.node != null ? group : 0 }, label: 'boulder',
    }), { kind: 'boulder', part: part.id, r, solidId: solid.id });
  }
  const size = { ...(SOLID_SIZE[part.kind] || SOLID_SIZE.block), ...(solid.w ? { w: solid.w, h: solid.h } : {}) };
  const density = part.kind === 'weight' ? mat.density * 26 : mat.density; // counterweight is solid cast iron
  return tagBody(Bodies.rectangle(solid.x, solid.y, size.w, size.h, {
    density, friction: mat.friction, restitution: 0.02,
    collisionFilter: { group: part.kind === 'weight' || solid.node != null ? group : 0 }, // attached parts ignore their own frame
    label: part.kind, chamfer: { radius: part.kind === 'keg' ? 8 : 2 },
  }), { kind: part.kind, part: part.id, w: size.w, h: size.h, solidId: solid.id, cracked: 0, owner: solid.owner || 'player' });
}

function pinJoint(bodyA, pointA, bodyB, pointB, strain, info) {
  const { Constraint } = M();
  const c = Constraint.create({ bodyA, pointA, bodyB, pointB, length: 0, stiffness: JOINT_STIFFNESS, damping: 0.1 }); // hinge pin
  c.plugin = { breakStrain: strain, strain: 0, ...info };
  return c;
}

// Each separately built frame gets its own collision group: a frame passes through itself
// (beams cross at their pins) but a cart still rolls on a bridge and a ram still hits a wall.
function frameGroups(blueprint, Body) {
  const parent = new Map(blueprint.nodes.map((n) => [n.id, n.id]));
  const find = (k) => { while (parent.get(k) !== k) { parent.set(k, parent.get(parent.get(k))); k = parent.get(k); } return k; };
  for (const l of blueprint.links) if (parent.has(l.a) && parent.has(l.b)) parent.set(find(l.a), find(l.b));
  const groups = new Map();
  const byNode = new Map();
  for (const n of blueprint.nodes) {
    const root = find(n.id);
    if (!groups.has(root)) groups.set(root, Body.nextGroup(true));
    byNode.set(n.id, groups.get(root));
  }
  return byNode;
}

// Build a machine. Returns everything the joints, renderer and scoring need to know about it.
export function assemble(blueprint, world) {
  const { Composite, Body, Constraint } = M();
  const groupOf = frameGroups(blueprint, Body);
  const group = Body.nextGroup(true); // loose parts that hang from nothing
  const nodeBodies = new Map();
  const bodies = [];
  const joints = [];
  const ropes = [];
  const latches = [];
  const motors = [];

  for (const node of blueprint.nodes) {
    const nb = makeNode(node, groupOf.get(node.id));
    nodeBodies.set(node.id, nb);
    bodies.push(nb);
    if (node.pinned) {
      const c = Constraint.create({ bodyA: nb, pointB: { x: node.x, y: node.y }, length: 0, stiffness: 1 });
      c.plugin = { breakStrain: 0, pin: true };
      joints.push(c);
    }
  }

  for (const link of blueprint.links) {
    const a = blueprint.nodes.find((n) => n.id === link.a);
    const b = blueprint.nodes.find((n) => n.id === link.b);
    const part = partById(link.part);
    if (!a || !b || !part) continue;
    const na = nodeBodies.get(a.id);
    const nb = nodeBodies.get(b.id);
    if (part.kind === 'beam') {
      const beam = makeBeam(link, a, b, groupOf.get(a.id));
      bodies.push(beam);
      const half = beam.plugin.length / 2;
      const strain = MATERIALS[part.material].breakStrain * (link.strong || 1);
      // Matter keeps constraint offsets in world orientation, so the beam ends are rotated by its angle.
      const ex = Math.cos(beam.angle) * half;
      const ey = Math.sin(beam.angle) * half;
      joints.push(pinJoint(na, { x: 0, y: 0 }, beam, { x: -ex, y: -ey }, strain, { linkId: link.id, end: 'a' }));
      joints.push(pinJoint(nb, { x: 0, y: 0 }, beam, { x: ex, y: ey }, strain, { linkId: link.id, end: 'b' }));
    } else {
      const len = Math.hypot(b.x - a.x, b.y - a.y) * (link.slack || 1);
      const isSpring = part.kind === 'spring';
      const c = Constraint.create({
        bodyA: na, bodyB: nb, length: isSpring ? len * (link.preload || 1) : len,
        stiffness: isSpring ? 0.035 : 0.6, damping: isSpring ? 0.02 : 0.05,
      });
      c.plugin = { kind: part.kind, linkId: link.id, restLength: len, breakStrain: MATERIALS[part.material].breakStrain * 4 };
      if (isSpring) joints.push(c); else ropes.push(c);
    }
  }

  for (const solid of blueprint.solids) {
    const body = makeSolid(solid, solid.node != null && groupOf.has(solid.node) ? groupOf.get(solid.node) : group);
    bodies.push(body);
    const part = partById(solid.part);
    if (solid.node != null && nodeBodies.has(solid.node)) {
      const nb = nodeBodies.get(solid.node);
      if (part.kind === 'boulder' && solid.latch) {
        const c = Constraint.create({ bodyA: nb, bodyB: body, length: Math.hypot(body.position.x - nb.position.x, body.position.y - nb.position.y), stiffness: 0.9 });
        c.plugin = { kind: 'latch', release: solid.latch, breakStrain: 0 };
        latches.push(c);
      } else if (part.kind === 'weight' && solid.hang) {
        const c = Constraint.create({ bodyA: nb, bodyB: body, length: Math.hypot(body.position.x - nb.position.x, body.position.y - nb.position.y), stiffness: 0.8 });
        c.plugin = { kind: 'rope', restLength: c.length, breakStrain: 60, linkId: 'w' + solid.id };
        ropes.push(c);
      } else {
        const axle = pinJoint(nb, { x: 0, y: 0 }, body, { x: 0, y: 0 }, 40, { axle: true });
        joints.push(axle);
        if (part.kind === 'motor') motors.push({ body, speed: solid.speed || 0.22 });
      }
    }
  }

  Composite.add(world.engine.world, bodies);
  Composite.add(world.engine.world, joints);
  Composite.add(world.engine.world, ropes);
  Composite.add(world.engine.world, latches);
  return { blueprint, group, bodies, joints, ropes, latches, motors, nodeBodies, broken: 0 };
}
