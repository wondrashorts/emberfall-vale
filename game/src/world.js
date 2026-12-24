// Emberfall Vale world data: one hand-placed valley that can be crossed on
// foot or by cart, with named landmarks joined by a visible route.
export const WORLD = { w: 3400, h: 2500 };

export const LANDMARKS = [
  { id: 'village', name: 'Lantern Village', x: 520, y: 1980, kind: 'village', color: '#e8b34b' },
  { id: 'mill', name: 'Old Water Mill', x: 1120, y: 1560, kind: 'mill', color: '#c97b4a' },
  { id: 'bridge', name: 'Stonebridge', x: 1660, y: 1280, kind: 'bridge', color: '#b8c4c9' },
  { id: 'tower', name: 'Watchtower of Pines', x: 2380, y: 880, kind: 'tower', color: '#8fb573' },
  { id: 'falls', name: 'Ember Falls', x: 2920, y: 520, kind: 'falls', color: '#6fc3df' },
  { id: 'shrine', name: 'Shrine of First Light', x: 3020, y: 1900, kind: 'shrine', color: '#ffd97a' },
  { id: 'market', name: 'Ferry Market', x: 1880, y: 2050, kind: 'market', color: '#d97b8f' },
  { id: 'ruin', name: 'Sunken Ruin', x: 760, y: 640, kind: 'ruin', color: '#9a8fb5' },
];

// The pilgrim route: a road the player can follow across the whole valley.
export const ROUTE = [
  [520, 1980], [820, 1780], [1120, 1560], [1400, 1420], [1660, 1280],
  [1980, 1120], [2380, 880], [2680, 700], [2920, 520],
];
export const ROUTE_SOUTH = [
  [1660, 1280], [1760, 1680], [1880, 2050], [2380, 2080], [3020, 1900],
];

// Five ember shards, one near each far landmark: the errand of the game.
export const SHARDS = [
  { x: 1120, y: 1470, place: 'Old Water Mill' },
  { x: 760, y: 560, place: 'Sunken Ruin' },
  { x: 2380, y: 790, place: 'Watchtower of Pines' },
  { x: 2920, y: 430, place: 'Ember Falls' },
  { x: 1880, y: 1960, place: 'Ferry Market' },
];

export const NPCS = [
  { name: 'Mara the lamplighter', x: 590, y: 1920, hue: '#e8b34b',
    line: 'Five ember shards fell across the vale. Bring them to the Shrine of First Light, east past the market.' },
  { name: 'Old Tam, miller', x: 1180, y: 1610, hue: '#c97b4a',
    line: 'The cart by the village is faster than boots. Press E beside it, and mind the river.' },
  { name: 'Sister Wren', x: 2960, y: 1960, hue: '#ffd97a',
    line: 'When all five shards sing together, the vale remembers the dawn.' },
];

// Deterministic scatter so every visit (and every screenshot) sees the same vale.
function mulberry(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function scatterWorld() {
  const rnd = mulberry(20261224);
  const trees = [], rocks = [], flowers = [], houses = [];
  for (let i = 0; i < 520; i++) {
    const x = 60 + rnd() * (WORLD.w - 120), y = 60 + rnd() * (WORLD.h - 120);
    if (nearRoute(x, y, 70) || nearLandmark(x, y, 120)) continue;
    trees.push({ x, y, s: 0.7 + rnd() * 0.9, pine: rnd() > 0.45 });
  }
  for (let i = 0; i < 130; i++) rocks.push({ x: rnd() * WORLD.w, y: rnd() * WORLD.h, s: 0.5 + rnd() });
  for (let i = 0; i < 420; i++) flowers.push({ x: rnd() * WORLD.w, y: rnd() * WORLD.h, c: ['#ffd97a', '#e88fb0', '#a8d8ea', '#ffffff'][i % 4] });
  const village = LANDMARKS[0], market = LANDMARKS[6];
  for (let i = 0; i < 9; i++) houses.push({ x: village.x - 190 + (i % 3) * 150, y: village.y - 130 + Math.floor(i / 3) * 130, roof: ['#a34a3a', '#7a4a6b', '#4a6b8a'][i % 3] });
  for (let i = 0; i < 6; i++) houses.push({ x: market.x - 170 + (i % 3) * 160, y: market.y - 60 + Math.floor(i / 3) * 150, roof: ['#d97b8f', '#e8b34b', '#6b8a4a'][i % 3], stall: true });
  return { trees, rocks, flowers, houses };
}

export function nearRoute(x, y, d) {
  for (const path of [ROUTE, ROUTE_SOUTH]) {
    for (let i = 0; i < path.length - 1; i++) {
      if (distToSegment(x, y, path[i], path[i + 1]) < d) return true;
    }
  }
  return false;
}
function nearLandmark(x, y, d) {
  return LANDMARKS.some((l) => Math.hypot(l.x - x, l.y - y) < d);
}
export function distToSegment(px, py, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(px - (a[0] + t * dx), py - (a[1] + t * dy));
}
// The river runs diagonally; the bridge is the dry crossing.
export function riverDistance(x, y) {
  return Math.abs((y - 0.42 * x - 620) / Math.hypot(1, 0.42));
}
export function inRiver(x, y) {
  return riverDistance(x, y) < 52 && Math.hypot(x - 1660, y - 1280) > 150;
}
