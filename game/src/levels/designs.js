// The design each contract opens with (B reloads it): a starting point the player edits and improves.
import { trebuchet, ramCart, warrenBridge, combine } from '../parts/blueprints.js';

export function defaultDesign(contractIndex) {
  if (contractIndex === 0) return combine('Trebuchet + Ram', trebuchet(100), ramCart(470, 668, 0.2));
  if (contractIndex === 1) return combine('Bridge + Cart', warrenBridge(420, 760, 560, 'timber', 4), ramCart(260, 560, 0.22));
  if (contractIndex === 2) {
    return {
      name: 'Two Kegs', nodes: [], links: [],
      solids: [
        { id: 'k1', part: 'keg', x: 580, y: 648, node: null },
        { id: 'k2', part: 'keg', x: 580, y: 608, node: null },
      ],
    };
  }
  return { name: 'Blank', nodes: [], links: [], solids: [] };
}
