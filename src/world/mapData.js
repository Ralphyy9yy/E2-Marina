export const TILE_SIZE = 16;
export const MAP_WIDTH = 46;
export const MAP_HEIGHT = 34;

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

export function createMarinaMap() {
  const tiles = Array.from({ length: MAP_HEIGHT }, () =>
    Array(MAP_WIDTH).fill(TILE.DEEP_WATER)
  );

  const fillRect = (x1, y1, x2, y2, type) => {
    for (let y = Math.max(0, y1); y <= Math.min(MAP_HEIGHT - 1, y2); y++) {
      for (let x = Math.max(0, x1); x <= Math.min(MAP_WIDTH - 1, x2); x++) {
        tiles[y][x] = type;
      }
    }
  };

  // 1. Main Harbor Island (rounded coastal town silhouette)
  fillRect(3, 3, 29, 21, TILE.GRASS);
  fillRect(2, 5, 30, 19, TILE.GRASS);

  // Southern Beach & Cove extension
  fillRect(16, 21, 32, 27, TILE.SAND);
  fillRect(20, 27, 31, 29, TILE.SAND);
  fillRect(28, 17, 32, 21, TILE.SAND);

  // Hidden Cove (South-East secret alcove + narrow rocky path)
  fillRect(32, 23, 36, 25, TILE.SAND);
  fillRect(36, 20, 42, 28, TILE.SAND);
  fillRect(38, 21, 41, 23, TILE.GRASS);

  // Lighthouse Island (East)
  fillRect(35, 5, 42, 13, TILE.GRASS);
  fillRect(36, 6, 41, 12, TILE.STONE);

  // Sturdy Railed Wooden Bridge from Village East to Lighthouse Island
  fillRect(28, 9, 30, 11, TILE.DIRT);
  fillRect(30, 9, 35, 10, TILE.BRIDGE);
  fillRect(35, 9, 36, 10, TILE.STONE);

  // 2. Village Dirt Lanes & Cobblestone Plaza (like the reference town)
  fillRect(4, 7, 27, 8, TILE.DIRT);     // Upper village lane
  fillRect(12, 8, 14, 15, TILE.DIRT);   // North-south connector
  fillRect(26, 8, 28, 16, TILE.DIRT);   // East village lane
  fillRect(13, 11, 27, 13, TILE.COBBLE); // Central cobblestone market square
  fillRect(5, 13, 13, 14, TILE.COBBLE);  // West cobblestone path

  // 3. Main Marina Wooden Piers & Docks
  fillRect(15, 14, 25, 16, TILE.DOCK);  // Central harbor quay
  fillRect(23, 16, 27, 18, TILE.DOCK);  // East-south dock finger (Treasure 1)
  fillRect(19, 16, 21, 19, TILE.DOCK);  // Center boat dock

  // 4. Fishing Dock (South-West L-shaped pier)
  fillRect(8, 15, 15, 17, TILE.DOCK);
  fillRect(8, 17, 13, 23, TILE.DOCK);
  fillRect(5, 20, 8, 22, TILE.DOCK);    // Side mini-pier (Treasure 3)

  // 5. Shallow water halo around all land/docks
  const copy = tiles.map((r) => [...r]);
  for (let y = 1; y < MAP_HEIGHT - 1; y++) {
    for (let x = 1; x < MAP_WIDTH - 1; x++) {
      if (copy[y][x] === TILE.DEEP_WATER) {
        let nearLand = false;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            if (copy[y + dy][x + dx] >= TILE.GRASS) nearLand = true;
          }
        }
        if (nearLand) tiles[y][x] = TILE.SHALLOW_WATER;
      }
    }
  }

  const variants = Array.from({ length: MAP_HEIGHT }, (_, y) =>
    Array.from({ length: MAP_WIDTH }, (_, x) => (x * 7 + y * 13) % 3)
  );

  // Village buildings, stalls, trees, boulders, drying nets, props
  const props = [
    // North Row Cottages (with animated chimney smoke!)
    { type: 'cottageGray', x: 3.5, y: 2.8, w: 2.9, h: 3.0, solid: true, smoke: true },
    { type: 'cottageRed',  x: 8.0, y: 2.8, w: 2.9, h: 3.0, solid: true, smoke: true },
    { type: 'cottageWood', x: 14.5, y: 2.8, w: 2.9, h: 3.0, solid: true, smoke: true },
    { type: 'boathouse',   x: 20.0, y: 3.0, w: 3.2, h: 2.8, solid: true },
    { type: 'cottageGray', x: 25.0, y: 3.2, w: 2.9, h: 3.0, solid: true, smoke: true },

    // Welcome Sign near Harbor Entrance
    { type: 'sign', x: 7.2, y: 6.2, w: 1, h: 1, solid: true, id: 'welcome_sign' },

    // Central Village Cobblestone Plaza & Market Stalls
    { type: 'cottageWood', x: 4.5, y: 9.2, w: 2.9, h: 3.0, solid: true, smoke: true },
    { type: 'stallBlue',   x: 15.2, y: 9.2, w: 2.4, h: 1.9, solid: true },
    { type: 'stallGreen',  x: 21.0, y: 9.2, w: 2.4, h: 1.9, solid: true },
    { type: 'boathouse',   x: 15.2, y: 13.8, w: 3.2, h: 2.6, solid: true },

    // Trees & Bushes around the island
    { type: 'tree', x: 2.0, y: 5.0, w: 1.8, h: 2.0, solid: true },
    { type: 'tree', x: 11.5, y: 3.5, w: 1.8, h: 2.0, solid: true },
    { type: 'tree', x: 28.5, y: 4.0, w: 1.8, h: 2.0, solid: true },
    { type: 'tree', x: 2.5, y: 15.5, w: 1.8, h: 2.0, solid: true },
    { type: 'tree', x: 5.5, y: 15.5, w: 1.8, h: 2.0, solid: true },
    { type: 'bush', x: 11.2, y: 9.5, w: 1.1, h: 1.0, solid: true },
    { type: 'bush', x: 19.2, y: 10.2, w: 1.1, h: 1.0, solid: true },
    { type: 'bush', x: 25.2, y: 10.0, w: 1.1, h: 1.0, solid: true },

    // Harbor Lanterns, Benches, Barrels, Crates, Posts
    { type: 'lantern', x: 13.8, y: 11.0, w: 0.9, h: 1.1, solid: true },
    { type: 'lantern', x: 25.0, y: 13.0, w: 0.9, h: 1.1, solid: true },
    { type: 'lantern', x: 9.0,  y: 15.0, w: 0.9, h: 1.1, solid: true },
    { type: 'lantern', x: 35.0, y: 8.0,  w: 0.9, h: 1.1, solid: true },
    { type: 'bench',   x: 12.2, y: 13.2, w: 1.4, h: 0.9, solid: true },
    { type: 'barrel',  x: 15.0, y: 14.0, w: 0.9, h: 0.9, solid: true },
    { type: 'crate',   x: 15.0, y: 15.0, w: 0.9, h: 0.9, solid: true },
    { type: 'post',    x: 21.0, y: 18.0, w: 0.8, h: 0.8, solid: true },
    { type: 'post',    x: 27.0, y: 16.0, w: 0.8, h: 0.8, solid: true },
    { type: 'post',    x: 13.0, y: 22.0, w: 0.8, h: 0.8, solid: true },

    // Fishing Dock crates/barrels & drying nets
    { type: 'barrel',    x: 8.0, y: 18.0, w: 0.9, h: 0.9, solid: true },
    { type: 'crate',     x: 8.0, y: 19.0, w: 0.9, h: 0.9, solid: true },
    { type: 'post',      x: 8.0, y: 22.2, w: 0.8, h: 0.8, solid: true },
    { type: 'dryingNet', x: 31.5, y: 13.5, w: 1.7, h: 1.3, solid: false },
    { type: 'dryingNet', x: 32.8, y: 16.0, w: 1.7, h: 1.3, solid: false },

    // Beach Palms, Coastal Boulders, Rocks, Shells
    { type: 'palm',    x: 19.0, y: 21.0, w: 1.6, h: 1.8, solid: true },
    { type: 'palm',    x: 28.0, y: 20.0, w: 1.6, h: 1.8, solid: true },
    { type: 'palm',    x: 31.0, y: 25.0, w: 1.6, h: 1.8, solid: true },
    { type: 'palm',    x: 39.0, y: 20.5, w: 1.6, h: 1.8, solid: true },
    { type: 'boulder', x: 21.5, y: 26.8, w: 1.6, h: 1.3, solid: true },
    { type: 'rock',    x: 30.0, y: 26.0, w: 1, h: 0.9, solid: true },
    { type: 'rock',    x: 33.0, y: 22.0, w: 1, h: 0.9, solid: true },
    { type: 'rock',    x: 34.0, y: 26.0, w: 1, h: 0.9, solid: true },
    { type: 'rock',    x: 36.0, y: 22.0, w: 1, h: 0.9, solid: true },
    { type: 'rock',    x: 36.0, y: 26.0, w: 1, h: 0.9, solid: true },
    { type: 'shell',   x: 21.0, y: 25.0, w: 0.8, h: 0.8, solid: false },
    { type: 'shell',   x: 27.0, y: 27.0, w: 0.8, h: 0.8, solid: false },
    { type: 'shell',   x: 38.0, y: 26.0, w: 0.8, h: 0.8, solid: false },

    // Lighthouse Island & Coastal Boulders
    { type: 'lighthouse', x: 37.5, y: 5.5, w: 2.5, h: 4.0, solid: true, id: 'lighthouse_door' },
    { type: 'boulder',    x: 34.5, y: 5.5, w: 1.6, h: 1.3, solid: true },
    { type: 'boulder',    x: 41.0, y: 6.5, w: 1.6, h: 1.3, solid: true },
    { type: 'boulder',    x: 40.5, y: 11.8, w: 1.6, h: 1.3, solid: true },
    { type: 'boulder',    x: 36.2, y: 12.2, w: 1.6, h: 1.3, solid: true },
  ];

  // Moored boats & foreground fishing trawler
  const boats = [
    { id: 'boat_ride', x: 20.5, y: 19.6, rideable: true, kind: 'boat' },
    { id: 'boat_fishing', x: 14.3, y: 19.5, rideable: false, kind: 'boat' },
    { id: 'boat_east', x: 28.8, y: 14.5, rideable: false, kind: 'boat' },
    { id: 'trawler_south', x: 15.5, y: 26.8, rideable: false, kind: 'trawler' },
  ];

  const fishingSpots = [
    { id: 'fish_spot_1', x: 10.5, y: 22.8, dir: 'down', label: 'Cast Line [E]' },
    { id: 'fish_spot_2', x: 12.8, y: 21.0, dir: 'right', label: 'Cast Line [E]' },
  ];

  return {
    width: MAP_WIDTH,
    height: MAP_HEIGHT,
    tileSize: TILE_SIZE,
    tiles,
    variants,
    props,
    boats,
    fishingSpots,
    // Keep the player clear of Clara's plaza collision box at x=18.5, y=12.2.
    spawn: { x: 16.5, y: 12.5 },
  };
}
