// Ready-made designs players can load with B and then modify; the same data format the build tools write.
let uid = 0;
const id = (p) => `${p}${uid++}`;

function nodes(list) {
  return list.map(([key, x, y, pinned]) => ({ id: key, x, y, pinned: !!pinned }));
}

// Counterweight trebuchet: an A-frame, a rigid kite-shaped arm on the apex, a hanging 180 kg weight and a latched boulder.
export function trebuchet(ox = 0, releaseAngle = 210) {
  const N = nodes([
    ['fl', 150 + ox, 668, true], ['fr', 330 + ox, 668, true], ['ap', 240 + ox, 470],
    ['fm', 240 + ox, 668, true], ['s', 295 + ox, 395], ['t', 70 + ox, 600], ['u', 215 + ox, 520],
  ]);
  const links = [
    { id: id('l'), a: 'fl', b: 'ap', part: 'timber', strong: 14 },
    { id: id('l'), a: 'fr', b: 'ap', part: 'timber', strong: 14 },
    { id: id('l'), a: 'fm', b: 'ap', part: 'iron', strong: 8 },
    { id: id('l'), a: 'fl', b: 'fm', part: 'timber', strong: 14 },
    { id: id('l'), a: 'fm', b: 'fr', part: 'timber', strong: 14 },
    { id: 'arm', a: 'ap', b: 't', part: 'timber', strong: 16 },
    { id: id('l'), a: 'ap', b: 's', part: 'iron', strong: 8 },
    { id: id('l'), a: 's', b: 'u', part: 'iron', strong: 8 },
    { id: id('l'), a: 'u', b: 't', part: 'timber', strong: 16 },
    { id: id('l'), a: 'ap', b: 'u', part: 'timber', strong: 16 },
  ];
  const solids = [
    { id: id('s'), part: 'weight', x: 295 + ox, y: 395, node: 's' },
    { id: id('s'), part: 'boulder', x: 70 + ox, y: 630, node: 't', latch: { arm: 'arm', angle: releaseAngle, dir: 1 } },
  ];
  return { name: 'Trebuchet', nodes: N, links, solids };
}

// A motor-driven battering cart with a stone ram block on its nose.
export function ramCart(ox = 0, y = 640, speed = 0.22) {
  const N = nodes([['a', 0 + ox, y - 30], ['b', 90 + ox, y - 30], ['c', 45 + ox, y - 70], ['d', 130 + ox, y - 34]]);
  const links = [
    { id: id('l'), a: 'a', b: 'b', part: 'timber', strong: 12 },
    { id: id('l'), a: 'a', b: 'c', part: 'timber', strong: 12 },
    { id: id('l'), a: 'c', b: 'b', part: 'timber', strong: 12 },
    { id: id('l'), a: 'b', b: 'd', part: 'iron', strong: 8 },
  ];
  const solids = [
    { id: id('s'), part: 'motor', x: 0 + ox, y: y - 30, node: 'a', r: 22, speed },
    { id: id('s'), part: 'motor', x: 90 + ox, y: y - 30, node: 'b', r: 22, speed },
    { id: id('s'), part: 'keg', x: 130 + ox, y: y - 34, node: 'd' },
  ];
  return { name: 'Ram Cart', nodes: N, links, solids };
}

// A timber Warren truss across a gap between two cliff lips; deck nodes every ~85 px.
export function warrenBridge(x0, x1, y, material = 'timber', bays = 4) {
  const deck = [];
  const top = [];
  const span = x1 - x0;
  for (let i = 0; i <= bays; i++) deck.push([`d${i}`, x0 + (span * i) / bays, y, i === 0 || i === bays]);
  for (let i = 0; i < bays; i++) top.push([`t${i}`, x0 + (span * (i + 0.5)) / bays, y - 70, false]);
  const links = [];
  for (let i = 0; i < bays; i++) {
    links.push({ id: id('l'), a: `d${i}`, b: `d${i + 1}`, part: material });
    links.push({ id: id('l'), a: `d${i}`, b: `t${i}`, part: material });
    links.push({ id: id('l'), a: `t${i}`, b: `d${i + 1}`, part: material });
    if (i < bays - 1) links.push({ id: id('l'), a: `t${i}`, b: `t${i + 1}`, part: material });
  }
  return { name: 'Warren Bridge', nodes: nodes([...deck, ...top]), links, solids: [] };
}

// Merge several designs into one blueprint, prefixing ids so they never collide.
export function combine(name, ...designs) {
  const out = { name, nodes: [], links: [], solids: [] };
  designs.forEach((d, k) => {
    const p = `${k}_`;
    for (const n of d.nodes) out.nodes.push({ ...n, id: p + n.id });
    for (const l of d.links) out.links.push({ ...l, id: l.id === 'arm' ? 'arm' : p + l.id, a: p + l.a, b: p + l.b });
    for (const s of d.solids) out.solids.push({ ...s, id: p + s.id, node: s.node != null ? p + s.node : null });
  });
  return out;
}

export const BLUEPRINTS = { trebuchet, ramCart, warrenBridge };
