// Visual effects that show force: dust, splinters, sparks, shock rings and floating kN labels.
import { makeRng } from '../core/rng.js';
import { MAX_DEBRIS } from '../core/config.js';

const SPLINTER = { timber: '#c48a4c', iron: '#d9dee6', rope: '#e0c080', stone: '#a89d8f' };

export function createEffects(seed = 7) {
  const rng = makeRng(seed);
  const particles = [];
  const rings = [];
  const labels = [];
  const flashes = [];
  const events = [];
  let clock = 0;

  // Battle log: the last few things that happened, in words, so a still frame tells the story.
  function log(text, color) {
    const last = events[events.length - 1];
    if (last && last.text === text) { last.count += 1; last.born = clock; return; }
    events.push({ text, color, born: clock, count: 1 });
    if (events.length > 4) events.shift();
  }

  function spawn(p) {
    if (particles.length >= MAX_DEBRIS) particles.shift();
    particles.push(p);
  }

  function label(at, text, color, big = false) {
    for (const l of labels) {
      if (Math.hypot(l.x - at.x, l.y - at.y) < 70 && clock - l.born < 30) { if (big) { l.text = text; l.big = true; } return; }
    }
    if (labels.length > 5) labels.shift();
    labels.push({ x: at.x, y: at.y - 18, text, color, big, born: clock, life: big ? 150 : 90 });
  }

  const fx = {
    particles, rings, labels, flashes, events, log,
    dust(at, power) {
      const n = Math.round(2 + power * 10);
      for (let i = 0; i < n; i++) {
        spawn({ kind: 'dust', x: at.x + rng.range(-8, 8), y: at.y + rng.range(-4, 4), vx: rng.range(-1.6, 1.6) * (0.5 + power), vy: rng.range(-2.2, -0.2) * (0.5 + power), r: rng.range(4, 10) * (0.6 + power), life: rng.range(40, 80), age: 0, color: '#d9c7a8' });
      }
    },
    impact(at, kn) {
      label(at, `${kn.toFixed(1)} kN`, kn > 30 ? '#ff6a4d' : '#ffd166');
      if (kn >= 15) log(`Impact ${kn.toFixed(1)} kN`, '#ffd166');
      if (kn > 25) rings.push({ x: at.x, y: at.y, r: 6, max: 30 + kn, age: 0, life: 26, color: '#ffe1a8' });
    },
    snap(at, kn, part) {
      label(at, `SNAP ${kn.toFixed(1)} kN`, '#ff5a4a', true);
      log(`${part === 'iron' ? 'Iron' : part === 'rope' ? 'Rope' : 'Timber'} joint snapped at ${kn.toFixed(1)} kN`, '#ff7a66');
      const color = SPLINTER[part] || SPLINTER.timber;
      for (let i = 0; i < 14; i++) {
        spawn({ kind: 'splinter', x: at.x, y: at.y, vx: rng.range(-4, 4), vy: rng.range(-5, 1), r: rng.range(2, 6), rot: rng.range(0, 6.28), spin: rng.range(-0.4, 0.4), life: rng.range(50, 90), age: 0, color });
      }
      for (let i = 0; i < 6; i++) {
        spawn({ kind: 'spark', x: at.x, y: at.y, vx: rng.range(-6, 6), vy: rng.range(-6, 2), r: 2, life: rng.range(14, 26), age: 0, color: '#fff2b0' });
      }
      rings.push({ x: at.x, y: at.y, r: 4, max: 46, age: 0, life: 22, color: '#ff8a5c' });
    },
    release(at) {
      label(at, 'LATCH RELEASE', '#9fe7ff');
      log('Sling latch released: stone away', '#9fe7ff');
      rings.push({ x: at.x, y: at.y, r: 4, max: 34, age: 0, life: 18, color: '#9fe7ff' });
    },
    blast(origin, radius, peak, owner) {
      const kn = (peak / 10 + 40).toFixed(0);
      label(origin, `BLAST ${kn} kN`, '#ffb347', true);
      log(owner === 'keep' ? `Keep powder store blew: ${kn} kN` : `Powder keg fired: ${kn} kN`, '#ffb347');
      flashes.push({ x: origin.x, y: origin.y, r: radius * 0.8, age: 0, life: 40 }); // fireball that lingers
      for (let i = 0; i < 26; i++) {
        const a = rng.range(Math.PI * 1.05, Math.PI * 1.95);
        const s = rng.range(4, 12);
        spawn({ kind: 'splinter', x: origin.x, y: origin.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: rng.range(3, 8), rot: rng.range(0, 6.28), spin: rng.range(-0.3, 0.3), life: rng.range(60, 110), age: 0, color: i % 2 ? SPLINTER.timber : SPLINTER.stone });
      }
      rings.push({ x: origin.x, y: origin.y, r: 10, max: radius, age: 0, life: 30, color: '#ffd28a' });
      rings.push({ x: origin.x, y: origin.y, r: 6, max: radius * 0.7, age: 0, life: 20, color: '#fff3d0' });
      for (let i = 0; i < 40; i++) {
        const a = rng.range(0, Math.PI * 2);
        const s = rng.range(2, 9);
        spawn({ kind: i % 3 ? 'ember' : 'smoke', x: origin.x, y: origin.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 2, r: i % 3 ? rng.range(2, 4) : rng.range(10, 22), life: rng.range(40, 100), age: 0, color: i % 3 ? '#ffb347' : '#5b5048' });
      }
    },
    step() {
      clock += 1;
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.age += 1;
        p.x += p.vx; p.y += p.vy;
        if (p.kind === 'dust' || p.kind === 'smoke') { p.vx *= 0.96; p.vy = p.vy * 0.96 - 0.02; p.r *= 1.012; }
        else { p.vy += 0.22; p.vx *= 0.99; if (p.rot != null) p.rot += p.spin; }
        if (p.age > p.life) particles.splice(i, 1);
      }
      for (let i = rings.length - 1; i >= 0; i--) { const r = rings[i]; r.age += 1; r.r += (r.max - r.r) * 0.2; if (r.age > r.life) rings.splice(i, 1); }
      for (let i = flashes.length - 1; i >= 0; i--) { flashes[i].age += 1; if (flashes[i].age > flashes[i].life) flashes.splice(i, 1); }
      for (let i = labels.length - 1; i >= 0; i--) { const l = labels[i]; l.y -= 0.35; if (clock - l.born > l.life) labels.splice(i, 1); }
    },
    reset() { particles.length = 0; rings.length = 0; labels.length = 0; flashes.length = 0; events.length = 0; },
  };
  return fx;
}

export function drawEffects(ctx, fx) {
  ctx.globalCompositeOperation = 'lighter'; // fireballs add light to whatever is behind them
  for (const f of fx.flashes) {
    const k = 1 - f.age / f.life;
    const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r * (1 + f.age / 25));
    g.addColorStop(0, `rgba(255,250,220,${0.95 * k})`);
    g.addColorStop(0.35, `rgba(255,190,80,${0.8 * k})`);
    g.addColorStop(1, 'rgba(255,120,40,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(f.x, f.y, f.r * (1 + f.age / 25), 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';
  for (const p of fx.particles) {
    const k = 1 - p.age / p.life;
    ctx.globalAlpha = p.kind === 'dust' || p.kind === 'smoke' ? 0.55 * k : Math.min(1, k * 1.6);
    ctx.fillStyle = p.color;
    if (p.kind === 'splinter') {
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillRect(-p.r * 1.6, -p.r * 0.35, p.r * 3.2, p.r * 0.7); ctx.restore();
    } else {
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  for (const r of fx.rings) {
    ctx.strokeStyle = r.color;
    ctx.globalAlpha = 1 - r.age / r.life;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

export function drawForceLabels(ctx, fx) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const l of fx.labels) {
    const size = l.big ? 26 : 20;
    ctx.font = `800 ${size}px "Trebuchet MS", Verdana, sans-serif`;
    const w = ctx.measureText(l.text).width + 18;
    ctx.fillStyle = 'rgba(20,12,16,0.82)';
    ctx.beginPath(); ctx.roundRect(l.x - w / 2, l.y - size * 0.75, w, size * 1.5, 7); ctx.fill();
    ctx.strokeStyle = l.color; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = l.color;
    ctx.fillText(l.text, l.x, l.y + 1);
  }
}

export function drawBattleLog(ctx, fx, x, y) {
  if (!fx.events.length) return;
  const h = 26 + fx.events.length * 22;
  ctx.fillStyle = 'rgba(22,16,26,0.86)'; ctx.beginPath(); ctx.roundRect(x, y, 300, h, 8); ctx.fill();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#bfae93'; ctx.font = '700 12px Verdana, sans-serif'; ctx.fillText('BATTLE LOG', x + 10, y + 18);
  fx.events.forEach((e, i) => {
    ctx.fillStyle = e.color; ctx.font = '700 15px Verdana, sans-serif';
    ctx.fillText(e.count > 1 ? `${e.text}  x${e.count}` : e.text, x + 10, y + 40 + i * 22);
  });
}
