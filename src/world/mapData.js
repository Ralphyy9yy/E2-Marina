export const TILE_SIZE = 16;
export const MAP_WIDTH = 96;
export const MAP_HEIGHT = 54;

export const TILE = {
  DEEP_WATER: 0,
  SHALLOW_WATER: 1,
  GRASS: 2,
  DIRT: 3,
  SAND: 4,
  DOCK: 5,
  BRIDGE: 6,
  STONE: 7,
  COBBLE: 8,
};

export function isWaterTile(t) {
  return t === TILE.DEEP_WATER || t === TILE.SHALLOW_WATER;
}

/** Deterministic 0..1 hash (shared with the renderer so visuals never flicker). */
export function hash2(x, y, seed = 0) {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(seed | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967295;
}

function valueNoise(x, y, seed = 0) {
  const x0 = Math.floor(x), y0 = Math.floor(y);
  const s = (t) => t * t * (3 - 2 * t);
  const u = s(x - x0), v = s(y - y0);
  const a = hash2(x0, y0, seed), b = hash2(x0 + 1, y0, seed);
  const c = hash2(x0, y0 + 1, seed), d = hash2(x0 + 1, y0 + 1, seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

export const FLOWER_COLORS = ['#ff7a90', '#ffe066', '#ffffff', '#8fd3ff', '#d99bff'];

export function createMarinaMap() {
  const tiles = Array.from({ length: MAP_HEIGHT }, () =>
    Array(MAP_WIDTH).fill(TILE.DEEP_WATER)
  );
  const set = (x, y, t) => {
    if (x >= 0 && y >= 0 && x < MAP_WIDTH && y < MAP_HEIGHT) tiles[y][x] = t;
  };
  const fillRect = (x1, y1, x2, y2, type) => {
    for (let y = y1; y <= y2; y++) for (let x = x1; x <= x2; x++) set(x, y, type);
  };

  // Rounded rectangle with a wobbly, hand-drawn coastline (Zelda islands are never boxy).
  const roundBlob = (x1, y1, x2, y2, r, type, wobble = 1, seed = 1) => {
    const cx = (x1 + x2 + 1) / 2, cy = (y1 + y2 + 1) / 2;
    const hw = (x2 - x1 + 1) / 2, hh = (y2 - y1 + 1) / 2;
    for (let y = y1 - 3; y <= y2 + 3; y++) {
      for (let x = x1 - 3; x <= x2 + 3; x++) {
        const qx = Math.abs(x + 0.5 - cx) - (hw - r);
        const qy = Math.abs(y + 0.5 - cy) - (hh - r);
        const d = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
        const n = (valueNoise(x / 3.2, y / 3.2, seed) - 0.5) * 2 * wobble;
        if (d + n < 0) set(x, y, type);
      }
    }
  };

  // 1. Main island, beaches, cove, lighthouse isle
  roundBlob(2, 2, 30, 21, 4, TILE.GRASS, 1.1, 1);
  roundBlob(23, 17, 34, 28, 4, TILE.SAND, 1.0, 2);            // south-east beach
  roundBlob(2, 18, 7, 22, 2, TILE.SAND, 0.6, 3);              // little west shore
  fillRect(34, 23, 36, 25, TILE.SAND);                         // sandbar to the cove
  roundBlob(36, 20, 42, 28, 3, TILE.SAND, 0.9, 4);            // hidden cove
  roundBlob(38, 21, 41, 23, 1, TILE.GRASS, 0.4, 5);
  roundBlob(35, 5, 42, 13, 3, TILE.GRASS, 0.9, 6);            // lighthouse isle
  roundBlob(36, 6, 41, 12, 1, TILE.STONE, 0.3, 7);

  roundBlob(49, 19, 86, 48, 6, TILE.SAND, 1.05, 9);            // broad Lost Palm Isle
  roundBlob(52, 22, 83, 45, 5, TILE.GRASS, 0.75, 12);         // village green and palm grove
  fillRect(50, 28, 53, 29, TILE.DIRT);                         // landing path
  fillRect(52, 29, 81, 30, TILE.DIRT);                         // village lane
  fillRect(55, 29, 56, 35, TILE.DIRT);                         // south lane
  fillRect(62, 29, 63, 39, TILE.DIRT);                         // path to the southern beach
  fillRect(55, 34, 63, 35, TILE.DIRT);                         // lower village loop
  fillRect(63, 38, 79, 39, TILE.DIRT);                         // southern village lane
  fillRect(70, 30, 71, 39, TILE.DIRT);
  fillRect(78, 30, 79, 39, TILE.DIRT);
  fillRect(80, 31, 82, 34, TILE.DIRT);                         // eastern signal path

  // 2. Harbor bay carved into the island so docks and boats actually float
  roundBlob(8, 17, 22, 24, 3, TILE.DEEP_WATER, 0.7, 8);

  // 3. Bridge to lighthouse
  fillRect(28, 9, 30, 11, TILE.DIRT);
  fillRect(31, 9, 34, 10, TILE.BRIDGE);
  fillRect(35, 9, 36, 10, TILE.STONE);

  // 4. Lanes and plaza
  fillRect(4, 7, 27, 8, TILE.DIRT);
  fillRect(4, 7, 27, 7, TILE.COBBLE);   // cobbled street edge
  fillRect(5, 15, 13, 15, TILE.COBBLE);
  fillRect(12, 8, 14, 15, TILE.DIRT);
  fillRect(26, 8, 28, 16, TILE.DIRT);
  fillRect(13, 11, 27, 13, TILE.COBBLE);
  fillRect(5, 13, 13, 14, TILE.COBBLE);

  // 5. Docks
  fillRect(15, 14, 25, 16, TILE.DOCK);   // central quay
  fillRect(22, 17, 24, 19, TILE.DOCK);   // east dock finger
  fillRect(19, 16, 21, 18, TILE.DOCK);   // boat dock
  fillRect(8, 15, 15, 17, TILE.DOCK);    // fishing pier
    fillRect(8, 17, 13, 23, TILE.DOCK);
    fillRect(5, 20, 8, 22, TILE.DOCK);     // side pier
    fillRect(47, 28, 50, 28, TILE.DOCK);   // Lost Palm Isle west pier

  // Walkway from the cove's sandy tip to the island's existing west pier.
  fillRect(40, 27, 49, 27, TILE.BRIDGE);
  fillRect(40, 28, 46, 28, TILE.BRIDGE);

  // 6. Shallow halo
  const copy = tiles.map((r) => [...r]);
  for (let y = 1; y < MAP_HEIGHT - 1; y++) {
    for (let x = 1; x < MAP_WIDTH - 1; x++) {
      if (copy[y][x] !== TILE.DEEP_WATER) continue;
      let near = false;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) if (copy[y + dy][x + dx] >= TILE.GRASS) near = true;
      if (near) tiles[y][x] = TILE.SHALLOW_WATER;
    }
  }

  const variants = Array.from({ length: MAP_HEIGHT }, (_, y) =>
    Array.from({ length: MAP_WIDTH }, (_, x) => (x * 7 + y * 13) % 3)
  );

  const props = [
    { type: 'cottageGray', x: 4.5, y: 2.8, w: 2.9, h: 3.0, solid: true, smoke: true },
    { type: 'cottageRed',  x: 8.5, y: 2.8, w: 2.9, h: 3.0, solid: true, smoke: true },
    { type: 'cottageThatch', x: 14.5, y: 2.8, w: 2.9, h: 3.0, solid: true, smoke: true },
    { type: 'boathouse',   x: 20.0, y: 3.0, w: 3.2, h: 2.8, solid: true },
    { type: 'cottageGray', x: 25.0, y: 3.2, w: 2.9, h: 3.0, solid: true, smoke: true },

    { type: 'sign', x: 7.2, y: 6.2, w: 1, h: 1, solid: true, id: 'welcome_sign' },

    { type: 'cottageThatch', x: 4.5, y: 9.2, w: 2.9, h: 3.0, solid: true, smoke: true },
    { type: 'stallBlue',   x: 15.2, y: 9.2, w: 2.4, h: 1.9, solid: true },
    { type: 'stallGreen',  x: 21.0, y: 9.2, w: 2.4, h: 1.9, solid: true },
    { type: 'boathouse',   x: 15.2, y: 13.8, w: 3.2, h: 2.6, solid: true },

    // NEW: village well between the stalls, flowerbeds, fences framing the bridge
    // Fish-drying racks, as in the reference harbour
    { type: 'rack', x: 3.2, y: 19.6, w: 2.0, h: 1.0, solid: true },
    { type: 'rack', x: 24.5, y: 20.8, w: 2.0, h: 1.0, solid: true },
    { type: 'well',      x: 18.6, y: 9.0, w: 1.6, h: 1.6, solid: true },
    { type: 'flowerbed', x: 9.0,  y: 9.8, w: 1.8, h: 1.0, solid: false, seed: 1 },
    { type: 'flowerbed', x: 22.5, y: 12.4, w: 1.8, h: 1.0, solid: false, seed: 2 },
    { type: 'fence', x: 29.0, y: 7.4, w: 1, h: 0.6, solid: true },
    { type: 'fence', x: 30.0, y: 7.4, w: 1, h: 0.6, solid: true },
    { type: 'fence', x: 29.0, y: 12.6, w: 1, h: 0.6, solid: true },

    { type: 'tree', x: 3.0, y: 6.0, w: 1.8, h: 2.0, solid: true },
    { type: 'tree', x: 11.5, y: 4.5, w: 1.8, h: 2.0, solid: true },
    { type: 'tree', x: 28.0, y: 5.0, w: 1.8, h: 2.0, solid: true },
    { type: 'tree', x: 3.0, y: 16.0, w: 1.8, h: 2.0, solid: true },
    { type: 'tree', x: 5.5, y: 16.0, w: 1.8, h: 2.0, solid: true },
    { type: 'bush', x: 11.2, y: 9.5, w: 1.1, h: 1.0, solid: true },
    { type: 'bush', x: 19.2, y: 11.0, w: 1.1, h: 1.0, solid: true },
    { type: 'bush', x: 25.2, y: 10.0, w: 1.1, h: 1.0, solid: true },

    { type: 'lantern', x: 13.8, y: 11.0, w: 0.9, h: 1.1, solid: true },
    { type: 'lantern', x: 25.0, y: 13.0, w: 0.9, h: 1.1, solid: true },
    { type: 'lantern', x: 9.0,  y: 15.0, w: 0.9, h: 1.1, solid: true },
    { type: 'lantern', x: 35.0, y: 8.0,  w: 0.9, h: 1.1, solid: true },
    { type: 'bench',   x: 12.2, y: 13.2, w: 1.4, h: 0.9, solid: true },
    { type: 'barrel',  x: 15.0, y: 14.0, w: 0.9, h: 0.9, solid: true },
    { type: 'crate',   x: 15.0, y: 15.0, w: 0.9, h: 0.9, solid: true },
    { type: 'post',    x: 21.0, y: 18.0, w: 0.8, h: 0.8, solid: true },
    { type: 'post',    x: 24.0, y: 19.0, w: 0.8, h: 0.8, solid: true },
    { type: 'post',    x: 13.0, y: 23.0, w: 0.8, h: 0.8, solid: true },

    { type: 'barrel',    x: 8.0, y: 18.0, w: 0.9, h: 0.9, solid: true },
    { type: 'crate',     x: 8.0, y: 19.0, w: 0.9, h: 0.9, solid: true },
    { type: 'post',      x: 8.0, y: 22.2, w: 0.8, h: 0.8, solid: true },
    { type: 'dryingNet', x: 27.5, y: 19.5, w: 1.7, h: 1.3, solid: false },
    { type: 'dryingNet', x: 29.5, y: 21.0, w: 1.7, h: 1.3, solid: false },

    { type: 'palm',    x: 26.0, y: 23.0, w: 1.6, h: 1.8, solid: true },
    { type: 'palm',    x: 31.0, y: 20.5, w: 1.6, h: 1.8, solid: true },
    { type: 'palm',    x: 31.0, y: 26.0, w: 1.6, h: 1.8, solid: true },
    { type: 'palm',    x: 39.0, y: 24.5, w: 1.6, h: 1.8, solid: true },
    { type: 'boulder', x: 25.5, y: 26.5, w: 1.6, h: 1.3, solid: true },
    { type: 'rock',    x: 30.0, y: 27.0, w: 1, h: 0.9, solid: true },
    { type: 'rock',    x: 33.0, y: 22.0, w: 1, h: 0.9, solid: true },
    { type: 'rock',    x: 34.0, y: 26.0, w: 1, h: 0.9, solid: true },
    { type: 'rock',    x: 37.0, y: 22.0, w: 1, h: 0.9, solid: true },
    { type: 'rock',    x: 37.0, y: 27.0, w: 1, h: 0.9, solid: true },
    // Lost Palm Isle village extends east to the signal and south to a broad beach.
    { type: 'cottageThatch', x: 54.0, y: 25.2, w: 2.9, h: 3.0, solid: true, smoke: true },
    { type: 'cottageRed',    x: 60.0, y: 25.5, w: 2.9, h: 3.0, solid: true, smoke: true },
    { type: 'cottageGray',   x: 65.0, y: 29.5, w: 2.9, h: 3.0, solid: true, smoke: true },
    { type: 'boathouse',     x: 58.0, y: 34.5, w: 3.2, h: 2.8, solid: true },
    { type: 'cottageWood',   x: 71.8, y: 24.0, w: 2.9, h: 3.0, solid: true, smoke: true },
    { type: 'cottageThatch', x: 78.0, y: 24.5, w: 2.9, h: 3.0, solid: true, smoke: true },
    { type: 'cottageRed',    x: 73.2, y: 33.4, w: 2.9, h: 3.0, solid: true, smoke: true },
    { type: 'boathouse',     x: 81.0, y: 38.0, w: 3.2, h: 2.8, solid: true },
    { type: 'palm',    x: 52.5, y: 32.0, w: 1.6, h: 1.8, solid: true },
    { type: 'palm',    x: 57.5, y: 31.8, w: 1.6, h: 1.8, solid: true },
    { type: 'palm',    x: 65.0, y: 35.0, w: 1.6, h: 1.8, solid: true },
    { type: 'palm',    x: 68.0, y: 26.0, w: 1.6, h: 1.8, solid: true },
    { type: 'palm',    x: 52.0, y: 41.0, w: 1.6, h: 1.8, solid: true },
    { type: 'palm',    x: 60.0, y: 43.0, w: 1.6, h: 1.8, solid: true },
    { type: 'palm',    x: 69.0, y: 43.0, w: 1.6, h: 1.8, solid: true },
    { type: 'palm',    x: 80.0, y: 43.0, w: 1.6, h: 1.8, solid: true },
    { type: 'palm',    x: 84.0, y: 30.0, w: 1.6, h: 1.8, solid: true },
    { type: 'well',    x: 59.2, y: 30.6, w: 1.6, h: 1.6, solid: true },
    { type: 'bench',   x: 61.5, y: 32.0, w: 1.4, h: 0.9, solid: true },
    { type: 'well',    x: 74.8, y: 31.5, w: 1.6, h: 1.6, solid: true },
    { type: 'bench',   x: 68.0, y: 36.8, w: 1.4, h: 0.9, solid: true },
    { type: 'rack',    x: 51.5, y: 31.0, w: 2.0, h: 1.0, solid: true },
    { type: 'flowerbed', x: 57.0, y: 32.0, w: 1.8, h: 1.0, solid: false, seed: 3 },
    { type: 'flowerbed', x: 63.8, y: 27.5, w: 1.8, h: 1.0, solid: false, seed: 4 },
    { type: 'flowerbed', x: 72.0, y: 31.7, w: 1.8, h: 1.0, solid: false, seed: 5 },
    { type: 'flowerbed', x: 76.0, y: 41.0, w: 1.8, h: 1.0, solid: false, seed: 6 },
    { type: 'lantern', x: 54.0, y: 34.0, w: 0.9, h: 1.1, solid: true },
    { type: 'lantern', x: 64.0, y: 33.0, w: 0.9, h: 1.1, solid: true },
    { type: 'lantern', x: 70.0, y: 40.0, w: 0.9, h: 1.1, solid: true },
    { type: 'lantern', x: 79.5, y: 36.0, w: 0.9, h: 1.1, solid: true },
    { type: 'rock', x: 68.0, y: 33.5, w: 1, h: 0.9, solid: true },
    { type: 'shipwreck', x: 14.5, y: 32.0, w: 4.0, h: 3.0, solid: false, id: 'south_shipwreck', hidden: true },
    { type: 'messageBottle', x: 37.5, y: 26.0, w: 0.8, h: 0.8, solid: false, id: 'bottle_cove' },
    { type: 'messageBottle', x: 32.5, y: 27.0, w: 0.8, h: 0.8, solid: false, id: 'bottle_south_beach' },
    { type: 'messageBottle', x: 68.5, y: 36.0, w: 0.8, h: 0.8, solid: false, id: 'bottle_palm_isle' },
    { type: 'shell',   x: 56.2, y: 30.6, w: 0.8, h: 0.8, solid: false },
    { type: 'rock',    x: 53.0, y: 36.5, w: 1, h: 0.9, solid: true },
    { type: 'rock',    x: 82.0, y: 43.0, w: 1, h: 0.9, solid: true },
    { type: 'shell',   x: 52.7, y: 31.5, w: 0.8, h: 0.8, solid: false },
    { type: 'shell',   x: 67.5, y: 37.0, w: 0.8, h: 0.8, solid: false },
    { type: 'shell',   x: 55.0, y: 45.5, w: 0.8, h: 0.8, solid: false },
    { type: 'shell',   x: 73.0, y: 46.0, w: 0.8, h: 0.8, solid: false },
    { type: 'sign',    x: 51.0, y: 29.5, w: 1, h: 1, solid: true, id: 'island_tide_chart' },
    { type: 'lantern', x: 82.0, y: 34.0, w: 0.9, h: 1.1, solid: true, id: 'island_signal_lantern' },
    { type: 'shell',   x: 25.0, y: 25.0, w: 0.8, h: 0.8, solid: false },
    { type: 'shell',   x: 29.0, y: 24.0, w: 0.8, h: 0.8, solid: false },
    { type: 'shell',   x: 38.0, y: 26.0, w: 0.8, h: 0.8, solid: false },

    { type: 'lighthouse', x: 37.5, y: 5.5, w: 2.5, h: 4.0, solid: true, id: 'lighthouse_door' },
    { type: 'boulder',    x: 36.0, y: 7.0, w: 1.6, h: 1.3, solid: true },
    { type: 'boulder',    x: 40.5, y: 7.5, w: 1.6, h: 1.3, solid: true },
    { type: 'boulder',    x: 39.0, y: 11.8, w: 1.6, h: 1.3, solid: true },
    { type: 'boulder',    x: 37.0, y: 11.8, w: 1.6, h: 1.3, solid: true },
  ];

  const boats = [
    { id: 'boat_ride', x: 20.5, y: 20.1, rideable: true, kind: 'boat', visualScale: 1.55 },
    { id: 'boat_fishing', x: 16.5, y: 20.6, rideable: false, kind: 'sailboat', visualScale: 0.85 },
    { id: 'boat_east', x: 33.8, y: 13.8, rideable: false, kind: 'sailboat', visualScale: 0.9 },
  ];

  const fishingSpots = [
    { id: 'fish_spot_1', x: 10.5, y: 22.8, dir: 'down', label: 'Cast Line [E]' },
    { id: 'fish_spot_2', x: 12.8, y: 21.0, dir: 'right', label: 'Cast Line [E]' },
    { id: 'fish_spot_palm', x: 75.5, y: 47.5, dir: 'down', label: 'Cast Line [E]' },
  ];

  // ---- Decoration layer (purely visual, walkable) ----
  const blocked = new Set();
  for (const p of props) {
    for (let ty = Math.floor(p.y + p.h - 2); ty <= Math.ceil(p.y + p.h); ty++)
      for (let tx = Math.floor(p.x) - 1; tx <= Math.ceil(p.x + p.w); tx++) blocked.add(`${tx},${ty}`);
  }
  const decor = [];
  for (let y = 0; y < MAP_HEIGHT; y++) {
    for (let x = 0; x < MAP_WIDTH; x++) {
      if (blocked.has(`${x},${y}`)) continue;
      const t = tiles[y][x];
      const r = hash2(x, y, 11);
      const ox = x * TILE_SIZE + 3 + Math.floor(hash2(x, y, 2) * 10);
      const oy = y * TILE_SIZE + 6 + Math.floor(hash2(x, y, 3) * 8);
      if (t === TILE.GRASS) {
        const n = valueNoise(x / 3.5, y / 3.5, 5);
        if (n > 0.6 && r < 0.8) decor.push({ type: 'tallGrass', x: x * TILE_SIZE + 8, y: y * TILE_SIZE + 14 });
        else if (r < 0.14) decor.push({ type: 'flower', x: ox, y: oy, color: FLOWER_COLORS[Math.floor(hash2(x, y, 4) * FLOWER_COLORS.length)] });
        else if (r < 0.62) decor.push({ type: 'tuft', x: ox, y: oy });
      } else if (t === TILE.SAND && r < 0.07) {
        decor.push({ type: 'pebble', x: ox, y: oy });
      }
    }
  }

  return {
    width: MAP_WIDTH,
    height: MAP_HEIGHT,
    tileSize: TILE_SIZE,
    tiles,
    variants,
    props,
    boats,
    fishingSpots,
    decor,
    spawn: { x: 16.5, y: 12.5 },
  };
}
