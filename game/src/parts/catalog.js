// Every buildable part: what it is made of, how heavy it is, what it costs and the load at which it breaks.
// breakStrain is the joint stretch (px) a part's joints survive before they snap.
export const MATERIALS = {
  timber: { name: 'Timber', density: 0.0016, friction: 0.8, breakStrain: 1.2, tone: '#b07a43', grain: '#7a4f28', edge: '#4a2e16' },
  iron:   { name: 'Iron', density: 0.0048, friction: 0.5, breakStrain: 3, tone: '#7d8794', grain: '#5a626d', edge: '#2c3138' },
  stone:  { name: 'Stone', density: 0.0035, friction: 0.9, breakStrain: 0, tone: '#9b9184', grain: '#7b7266', edge: '#463f37' },
  rope:   { name: 'Rope', density: 0.0006, friction: 0.6, breakStrain: 5, tone: '#d8b878', grain: '#9a7a40', edge: '#5a4420' },
  rubber: { name: 'Rubber', density: 0.0012, friction: 1.0, breakStrain: 30, tone: '#2e2b2b', grain: '#4a4545', edge: '#111' },
  powder: { name: 'Powder', density: 0.0014, friction: 0.7, breakStrain: 0, tone: '#8a2b22', grain: '#5c1a14', edge: '#2a0c08' },
};

export const PARTS = [
  { id: 'timber', key: '1', label: 'Timber Beam', kind: 'beam', material: 'timber', cost: 12, hint: 'light, snaps at 7 kN' },
  { id: 'iron', key: '2', label: 'Iron Beam', kind: 'beam', material: 'iron', cost: 30, hint: 'heavy, holds 15 kN' },
  { id: 'rope', key: '3', label: 'Rope', kind: 'rope', material: 'rope', cost: 6, hint: 'pulls, never pushes' },
  { id: 'spring', key: '4', label: 'Spring', kind: 'spring', material: 'iron', cost: 18, hint: 'stores a launch' },
  { id: 'block', key: '5', label: 'Stone Block', kind: 'block', material: 'stone', cost: 15, hint: 'ballast / walls' },
  { id: 'weight', key: '6', label: 'Counterweight', kind: 'weight', material: 'iron', cost: 40, hint: '180 kg drop mass' },
  { id: 'wheel', key: '7', label: 'Wheel', kind: 'wheel', material: 'rubber', cost: 20, hint: 'free axle' },
  { id: 'motor', key: '8', label: 'Motor Wheel', kind: 'motor', material: 'rubber', cost: 45, hint: 'drives right' },
  { id: 'boulder', key: '9', label: 'Boulder', kind: 'boulder', material: 'stone', cost: 10, hint: 'ammo' },
  { id: 'keg', key: '0', label: 'Powder Keg', kind: 'keg', material: 'powder', cost: 35, hint: 'E detonates' },
  { id: 'pin', key: 'P', label: 'Anchor Pin', kind: 'pin', material: 'iron', cost: 5, hint: 'fixes a node' },
  { id: 'erase', key: 'X', label: 'Erase', kind: 'erase', material: null, cost: 0, hint: 'refunds cost' },
];

export function partById(id) {
  return PARTS.find((p) => p.id === id) || null;
}

export function materialOf(part) {
  return part && part.material ? MATERIALS[part.material] : null;
}
