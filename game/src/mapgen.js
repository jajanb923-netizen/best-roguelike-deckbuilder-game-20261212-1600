// mapgen.js — the branching spire: 14 floors of rooms ending at the Drowned Bell.
// You choose your road: fights for cards, elites for relics, rests to heal or
// upgrade, shops to spend gold, events to gamble. Every road ends at the boss.

export const FLOORS = 15; // rows 0..13 of rooms, row 14 is the boss
export const NODE_TYPES = {
  battle: { label: 'Battle', icon: 'sword', color: '#e8b4a0' },
  elite: { label: 'Elite', icon: 'skull', color: '#ff8a5c' },
  rest: { label: 'Rest Site', icon: 'camp', color: '#7fd67f' },
  shop: { label: 'Shop', icon: 'coin', color: '#f0c674' },
  event: { label: 'Mystery', icon: 'question', color: '#b79ce0' },
  treasure: { label: 'Treasure', icon: 'chest', color: '#ffd98a' },
  boss: { label: 'THE DROWNED BELL', icon: 'bell', color: '#ff6b5c' },
};

function nodeTypeFor(rng, row) {
  if (row === 0) return 'battle';
  if (row === 7) return 'battle'; // treasure placed once below
  if (row === 13) return 'rest';
  if (row === 12) return rng.weighted([['rest', 3], ['shop', 2], ['battle', 2]]);
  return rng.weighted([
    ['battle', 46], ['event', 16], ['elite', row >= 4 ? 13 : 0],
    ['rest', 11], ['shop', 9], ['treasure', 5],
  ]);
}

export function generateMap(rng) {
  const rows = [];
  let id = 0;
  for (let row = 0; row < FLOORS; row++) {
    if (row === FLOORS - 1) {
      rows.push([{ id: id++, row, col: 0, x: 0.5, type: 'boss', edges: [], visited: false }]);
      continue;
    }
    const count = row === 0 ? 3 : rng.int(3, 4);
    const nodes = [];
    for (let col = 0; col < count; col++) {
      const x = count === 1 ? 0.5 : 0.14 + (col / (count - 1)) * 0.72 + rng.range(-0.075, 0.075);
      nodes.push({ id: id++, row, col, x, type: nodeTypeFor(rng, row), edges: [], visited: false });
    }
    if (row === 7) nodes[Math.floor(count / 2)].type = 'treasure';
    rows.push(nodes);
  }
  // Connect each node to 1-2 nearest nodes on the next row; guarantee every
  // next-row node has at least one road in, so no room is ever stranded.
  for (let row = 0; row < FLOORS - 1; row++) {
    const here = rows[row];
    const next = rows[row + 1];
    for (const node of here) {
      const sorted = next.slice().sort((a, b) => Math.abs(a.x - node.x) - Math.abs(b.x - node.x));
      node.edges.push(sorted[0].id);
      if (sorted[1] && rng.chance(0.55) && Math.abs(sorted[1].x - node.x) < 0.34) {
        node.edges.push(sorted[1].id);
      }
    }
    for (const target of next) {
      if (!here.some((n) => n.edges.includes(target.id))) {
        const nearest = here.slice().sort((a, b) => Math.abs(a.x - target.x) - Math.abs(b.x - target.x))[0];
        nearest.edges.push(target.id);
      }
    }
  }
  const nodes = rows.flat();
  return { rows, nodes, byId: Object.fromEntries(nodes.map((n) => [n.id, n])) };
}

/** Nodes the player may enter next: row 0 at the start, else the current node's roads. */
export function reachableNodes(map, currentId) {
  if (currentId == null) return map.rows[0];
  const current = map.byId[currentId];
  return current.edges.map((id) => map.byId[id]);
}

/** Pixel position of a node inside a map panel rectangle (boss at the top). */
export function nodePos(node, rect) {
  const x = rect.x + node.x * rect.w;
  const y = rect.y + rect.h - (node.row / (FLOORS - 1)) * rect.h;
  return { x, y };
}
