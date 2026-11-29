// Build-mode tools: snap to grid, drag beams between nodes, drop solids, pin nodes, erase and undo.
import { GRID } from '../core/config.js';
import { partById } from '../parts/catalog.js';

const MAX_LEN = { beam: 170, rope: 280, spring: 170 };
const NODE_PICK = 14;

export function snap(p) {
  return { x: Math.round(p.x / GRID) * GRID, y: Math.round(p.y / GRID) * GRID };
}

export function createEditor(getBlueprint, setBlueprint) {
  const history = [];
  let seq = 1;
  const ed = { tool: 'timber', drag: null, hover: null, message: '' };

  const bp = () => getBlueprint();
  const save = () => { history.push(JSON.stringify(bp())); if (history.length > 80) history.shift(); };

  function nearestNode(p, max = NODE_PICK) {
    let best = null; let bd = max;
    for (const n of bp().nodes) { const d = Math.hypot(n.x - p.x, n.y - p.y); if (d <= bd) { bd = d; best = n; } }
    return best;
  }

  function nodeAt(p) {
    const found = nearestNode(p);
    if (found) return found;
    const n = { id: `n${seq++}`, x: p.x, y: p.y, pinned: false };
    bp().nodes.push(n);
    return n;
  }

  function eraseAt(p) {
    const b = bp();
    const solid = b.solids.find((s) => Math.hypot(s.x - p.x, s.y - p.y) < 26);
    if (solid) { b.solids.splice(b.solids.indexOf(solid), 1); return true; }
    const link = b.links.find((l) => distToLink(b, l, p) < 8);
    if (link) { b.links.splice(b.links.indexOf(link), 1); return true; }
    const node = nearestNode(p);
    if (node) {
      b.links = b.links.filter((l) => l.a !== node.id && l.b !== node.id);
      b.solids = b.solids.filter((s) => s.node !== node.id);
      b.nodes.splice(b.nodes.indexOf(node), 1);
      return true;
    }
    return false;
  }

  ed.selectTool = (id) => { if (partById(id)) { ed.tool = id; ed.message = partById(id).label; } };

  ed.pointerDown = (raw) => {
    const p = snap(raw);
    const part = partById(ed.tool);
    if (!part) return;
    if (part.kind === 'beam' || part.kind === 'rope' || part.kind === 'spring') {
      ed.drag = { from: nearestNode(p) ? { ...nearestNode(p) } : p, to: p, kind: part.kind };
      return;
    }
    save();
    if (part.kind === 'erase') { if (!eraseAt(p)) history.pop(); return; }
    if (part.kind === 'pin') { const n = nearestNode(p); if (n) n.pinned = !n.pinned; else nodeAt(p).pinned = true; return; }
    const attach = part.kind === 'wheel' || part.kind === 'motor' || part.kind === 'weight' || part.kind === 'boulder';
    const node = attach ? nearestNode(p) : null;
    const at = node ? { x: node.x, y: part.kind === 'weight' ? node.y + 60 : node.y } : p;
    bp().solids.push({ id: `s${seq++}`, part: part.id, x: at.x, y: at.y, node: node ? node.id : null, hang: part.kind === 'weight' && !!node });
  };

  ed.pointerMove = (raw) => {
    ed.hover = snap(raw);
    if (ed.drag) ed.drag.to = snap(raw);
  };

  ed.pointerUp = (raw) => {
    if (!ed.drag) return;
    const d = ed.drag; ed.drag = null;
    const to = snap(raw);
    const len = Math.hypot(to.x - d.from.x, to.y - d.from.y);
    if (len < GRID) return;
    if (len > MAX_LEN[d.kind]) { ed.message = `Too long: ${Math.round(len)} px (max ${MAX_LEN[d.kind]})`; return; }
    save();
    const a = nodeAt(d.from);
    const b = nodeAt(to);
    bp().links.push({ id: `l${seq++}`, a: a.id, b: b.id, part: ed.tool });
  };

  ed.undo = () => { if (history.length) setBlueprint(JSON.parse(history.pop())); };
  ed.clear = () => { save(); setBlueprint({ name: 'Blank', nodes: [], links: [], solids: [] }); };
  ed.dragTooLong = () => ed.drag && Math.hypot(ed.drag.to.x - ed.drag.from.x, ed.drag.to.y - ed.drag.from.y) > MAX_LEN[ed.drag.kind];
  return ed;
}

function distToLink(b, l, p) {
  const a = b.nodes.find((n) => n.id === l.a);
  const c = b.nodes.find((n) => n.id === l.b);
  if (!a || !c) return Infinity;
  const vx = c.x - a.x; const vy = c.y - a.y;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * vx + (p.y - a.y) * vy) / (vx * vx + vy * vy || 1)));
  return Math.hypot(a.x + vx * t - p.x, a.y + vy * t - p.y);
}
