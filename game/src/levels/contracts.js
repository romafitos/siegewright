// The four contracts: terrain, targets, budget and the goal test that turns a run into a result.
import { GROUND_Y } from '../core/config.js';

let sid = 0;

// A stone keep: two towers and a curtain wall of 40 px blocks, plus crenels on top.
export function stoneKeep(x, ground = GROUND_Y) {
  const solids = [];
  const add = (cx, cy, w = 40, h = 40) => solids.push({ id: `k${sid++}`, part: 'block', x: cx, y: cy, w, h, owner: 'keep' });
  const tower = (left, rows) => {
    for (let r = 0; r < rows; r++) for (let c = 0; c < 2; c++) add(left + 20 + c * 40, ground - 20 - r * 40);
    add(left + 10, ground - 20 - rows * 40 + 4, 20, 32); add(left + 70, ground - 20 - rows * 40 + 4, 20, 32);
  };
  tower(x, 6);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 2; c++) add(x + 100 + c * 40, ground - 20 - r * 40);
  tower(x + 180, 7);
  // The keep's powder store sits in the first tower: a hard hit there sets it off.
  const store = solids.find((s) => s.x === x + 60 && s.y === ground - 20 - 3 * 40);
  if (store) { store.part = 'keg'; store.w = 34; store.h = 40; }
  return solids;
}

export function stoneBelfry(x, ground = GROUND_Y) {
  const solids = [];
  for (let r = 0; r < 9; r++) {
    solids.push({ id: `b${sid++}`, part: 'block', x: x, y: ground - 20 - r * 40, owner: 'keep' });
    solids.push({ id: `b${sid++}`, part: 'block', x: x + 40, y: ground - 20 - r * 40, owner: 'keep' });
  }
  return solids;
}

function displacedShare(all) {
  const targets = all.filter((b) => b.plugin.kind === 'block');
  if (!targets.length) return 0;
  let moved = 0;
  for (const b of targets) {
    const h = b.plugin.home;
    const d = Math.hypot(b.position.x - h.x, b.position.y - h.y);
    const tilt = Math.abs(((b.angle + Math.PI) % (Math.PI * 2)) - Math.PI);
    if (d > 30 || tilt > 0.5 || b.plugin.gone) moved += 1;
  }
  return moved / targets.length;
}

export const CONTRACTS = [
  {
    id: 'keep', title: 'Breach the Keep', brief: 'Knock down half of Ravenmoor Keep: stone, ram or powder',
    budget: 700, terrain: [{ x: -200, y: GROUND_Y, w: 1680, h: 200, style: 'earth' }],
    targets: () => stoneKeep(780),
    goal: (run) => {
      const share = displacedShare(run.targets);
      return { progress: share, need: 0.5, label: `KEEP ${Math.round(share * 100)}% DOWN`, done: share >= 0.5 };
    },
  },
  {
    id: 'moat', title: 'Cross the Moat', brief: 'Drive the siege cart over the water to the flag',
    budget: 450,
    terrain: [
      { x: -200, y: 560, w: 620, h: 340, style: 'cliff' },
      { x: 420, y: 632, w: 340, h: 268, style: 'water' },
      { x: 420, y: 770, w: 340, h: 130, style: 'earth' },
      { x: 760, y: 560, w: 720, h: 340, style: 'cliff' },
    ],
    targets: () => [],
    flagX: 1000,
    goal: (run) => {
      const cart = run.cart;
      const x = cart ? cart.position.x : 0;
      const share = Math.max(0, Math.min(1, (x - 200) / (1000 - 200)));
      const fell = cart && cart.position.y > 610;
      return { progress: share, need: 1, label: fell ? 'CART IN THE MOAT' : `CROSSED ${Math.round(share * 100)}%`, done: share >= 1, failed: fell };
    },
  },
  {
    id: 'belfry', title: 'Topple the Belfry', brief: 'Drop the belfry past the red line with at most 2 kegs',
    budget: 120, terrain: [{ x: -200, y: GROUND_Y, w: 1680, h: 200, style: 'earth' }],
    targets: () => stoneBelfry(620),
    lineX: 820,
    goal: (run) => {
      const past = run.targets.filter((b) => b.position.x > 820).length;
      const share = run.targets.length ? past / run.targets.length : 0;
      return { progress: share, need: 0.4, label: `${past} BLOCKS PAST LINE`, done: share >= 0.4 };
    },
  },
  {
    id: 'free', title: 'Free Yard', brief: 'No budget, no goal: build anything and break it',
    budget: Infinity, terrain: [{ x: -200, y: GROUND_Y, w: 1680, h: 200, style: 'earth' }],
    targets: () => stoneKeep(900),
    goal: (run) => ({ progress: displacedShare(run.targets), need: 1, label: 'FREE PLAY', done: false }),
  },
];

// Stars: one for the goal, one for staying under 70% of budget, one for finishing inside 6 seconds.
export function starsFor(result, spent, budget, seconds) {
  if (!result.done) return 0;
  let s = 1;
  if (spent <= budget * 0.7) s += 1;
  if (seconds <= 6) s += 1;
  return s;
}

export function scoreFor(result, spent, budget, seconds, broken) {
  const base = Math.round(result.progress * 2000);
  const thrift = Number.isFinite(budget) ? Math.max(0, Math.round((budget - spent) * 1.5)) : 0;
  const speed = Math.max(0, Math.round((10 - seconds) * 60));
  return { base, thrift, speed, broken, total: base + thrift + speed };
}
