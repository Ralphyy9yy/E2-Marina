export const TILE_SIZE = 16;
export const MAP_WIDTH = 46;
export const MAP_HEIGHT = 42;

/**
 * Tile types:
 * 0 = deep water (solid)
 * 1 = shallow water (solid, shoreline)
 * 2 = grass (walkable)
 * 3 = dirt path (walkable)
 * 4 = sand (walkable)
 * 5 = wooden dock (walkable)
 * 6 = wooden bridge (walkable)
 * 7 = stone platform (walkable)
 */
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
  // Initialize all as deep water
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

  // Main island shoreline bands keep the coast irregular at tile scale.
  const mainlandRows = [
    [2, 3, 24], [3, 2, 25], [4, 2, 26], [5, 2, 26],
    [6, 2, 27], [7, 2, 26], [8, 2, 27], [9, 2, 27],
    [10, 2, 27], [11, 3, 27], [12, 4, 28], [13, 7, 29],
    [14, 10, 29], [15, 11, 29], [16, 11, 30], [17, 11, 30],
    [18, 11, 31], [19, 12, 32], [20, 13, 33], [21, 15, 33],
    [22, 17, 33], [23, 18, 33], [24, 19, 33], [25, 20, 32],
    [26, 21, 32], [27, 22, 31], [28, 23, 30], [29, 24, 29],
  ];
  for (const [y, left, right] of mainlandRows) {
    fillRect(left, y, right, y, TILE.GRASS);
  }

  const beachRows = [
    [19, 30, 32], [20, 30, 33], [21, 30, 33], [22, 24, 33],
    [23, 21, 33], [24, 19, 33], [25, 20, 32], [26, 21, 32],
    [27, 22, 31], [28, 23, 30], [29, 24, 29],
  ];
  for (const [y, left, right] of beachRows) {
    fillRect(left, y, right, y, TILE.SAND);
  }

  // A separate palm-covered islet sits beyond the southwest channel.
  const isletBeachRows = [
    [27, 10, 13], [28, 8, 16], [29, 6, 18], [30, 4, 19],
    [31, 3, 20], [32, 2, 20], [33, 2, 20], [34, 2, 19],
    [35, 2, 19], [36, 3, 18], [37, 4, 17], [38, 5, 16],
    [39, 7, 15], [40, 9, 13],
  ];
  const isletGrassRows = [
    [29, 11, 13], [30, 8, 16], [31, 6, 18], [32, 5, 18],
    [33, 4, 18], [34, 4, 18], [35, 4, 17], [36, 5, 16],
    [37, 7, 15], [38, 9, 13],
  ];
  for (const [y, left, right] of isletBeachRows) {
    fillRect(left, y, right, y, TILE.SAND);
  }
  for (const [y, left, right] of isletGrassRows) {
    fillRect(left, y, right, y, TILE.GRASS);
  }
  // A worn sandy trail leads from the north beach toward the old shrine.
  fillRect(9, 29, 10, 31, TILE.DIRT);
  fillRect(8, 31, 10, 32, TILE.DIRT);
  fillRect(7, 32, 9, 32, TILE.DIRT);
  // Timber piers join the village to the south and east shorelines.
  fillRect(10, 37, 12, 41, TILE.DOCK);
  fillRect(19, 33, 22, 34, TILE.DOCK);

  // 2. Hidden Cove (South-East secret alcove + narrow rocky path)
  fillRect(33, 23, 36, 25, TILE.SAND);
  const coveRows = [
    [20, 37, 41], [21, 36, 42], [22, 36, 42], [23, 35, 42],
    [24, 34, 42], [25, 35, 41], [26, 36, 41], [27, 37, 40],
    [28, 38, 39],
  ];
  for (const [y, left, right] of coveRows) {
    fillRect(left, y, right, y, TILE.SAND);
  }
  fillRect(38, 21, 41, 23, TILE.GRASS);

  // 3. Lighthouse Peninsula (North-East)
  const lighthouseRows = [
    [5, 36, 39], [6, 35, 41], [7, 34, 42], [8, 34, 42],
    [9, 34, 42], [10, 34, 42], [11, 34, 42], [12, 35, 41],
    [13, 36, 40],
  ];
  for (const [y, left, right] of lighthouseRows) {
    fillRect(left, y, right, y, TILE.GRASS);
  }
  fillRect(36, 6, 40, 12, TILE.STONE);
  // Connecting path & bridge from Main Marina to Lighthouse
  fillRect(26, 9, 30, 11, TILE.DIRT);
  fillRect(30, 9, 34, 10, TILE.BRIDGE);
  fillRect(34, 9, 36, 10, TILE.STONE);

  // 4. Harbor Entrance dirt pathways
  fillRect(4, 5, 14, 7, TILE.DIRT);
  fillRect(12, 7, 15, 13, TILE.DIRT);
  fillRect(14, 11, 20, 13, TILE.DIRT);
  fillRect(22, 11, 27, 11, TILE.DIRT);

  // 5. Stone-paved market plaza
  fillRect(15, 9, 25, 12, TILE.COBBLE);

  // 6. Main Marina Wooden Docks
  fillRect(15, 13, 25, 16, TILE.DOCK); // central pier plaza
  fillRect(23, 16, 27, 18, TILE.DOCK); // east-south dock finger (Treasure 1)
  fillRect(19, 16, 21, 19, TILE.DOCK); // center boat dock

  // 7. Fishing Dock (South-West pier)
  fillRect(8, 15, 15, 17, TILE.DOCK); // connecting walkway from entrance/marina
  fillRect(8, 17, 13, 23, TILE.DOCK); // main fishing platform
  fillRect(5, 20, 8, 22, TILE.DOCK);  // side mini-pier (Treasure 3)

  // Carve a sheltered basin below the marina so moored boats sit in open water.
  fillRect(14, 18, 30, 24, TILE.DEEP_WATER);
  // Widen the southern outlet so the sailing ship clears the shoals.
  fillRect(11, 24, 17, 28, TILE.DEEP_WATER);
  fillRect(19, 16, 21, 19, TILE.DOCK);
  fillRect(23, 16, 27, 18, TILE.DOCK);

  // 8. Natural Shallow Water border around all land & docks
  const copy = tiles.map((r) => [...r]);
  for (let y = 1; y < MAP_HEIGHT - 1; y++) {
    for (let x = 1; x < MAP_WIDTH - 1; x++) {
      if (copy[y][x] === TILE.DEEP_WATER) {
        let nearLand = false;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            if (copy[y + dy][x + dx] >= TILE.GRASS) {
              nearLand = true;
            }
          }
        }
        if (nearLand) {
          tiles[y][x] = TILE.SHALLOW_WATER;
        }
      }
    }
  }

  // Deterministic tile variant grid for grass/sand/water variety
  const variants = Array.from({ length: MAP_HEIGHT }, (_, y) =>
    Array.from({ length: MAP_WIDTH }, (_, x) => (x * 7 + y * 13) % 3)
  );

  // Static props (x, y in tile coords; solid = blocks movement; sortY = depth sort baseline)
  const props = [
    // Harbor House at Entrance
    { type: 'house', x: 3, y: 2, w: 3, h: 2.5, solid: true },
    { type: 'sign', x: 8, y: 4.3, w: 1, h: 1, solid: true, id: 'welcome_sign' },

    // Trees around Harbor Entrance & North Shore
    { type: 'tree', x: 1.5, y: 1.5, w: 1.6, h: 1.8, solid: true },
    { type: 'tree', x: 9.5, y: 1.5, w: 1.6, h: 1.8, solid: true },
    { type: 'tree', x: 13, y: 2, w: 1.6, h: 1.8, solid: true },
    { type: 'tree', x: 17, y: 2, w: 1.6, h: 1.8, solid: true },
    { type: 'tree', x: 21, y: 2.5, w: 1.6, h: 1.8, solid: true },
    { type: 'tree', x: 24.5, y: 3, w: 1.6, h: 1.8, solid: true },
    { type: 'tree', x: 2, y: 9, w: 1.6, h: 1.8, solid: true },
    { type: 'tree', x: 5, y: 10, w: 1.6, h: 1.8, solid: true },

    // Main Marina decorations
    { type: 'lantern', x: 14, y: 11, w: 0.9, h: 1.1, solid: true },
    { type: 'lantern', x: 25, y: 13, w: 0.9, h: 1.1, solid: true },
    { type: 'lantern', x: 9, y: 15, w: 0.9, h: 1.1, solid: true },
    { type: 'lantern', x: 35, y: 8, w: 0.9, h: 1.1, solid: true },
    { type: 'bench', x: 16, y: 12, w: 1.4, h: 0.9, solid: true },
    { type: 'marketStall', x: 16.8, y: 8.1, w: 2.5, h: 2.25, solid: true },
    { type: 'marketStall', x: 22.1, y: 8.1, w: 2.5, h: 2.25, solid: true },
    { type: 'barrel', x: 15, y: 14, w: 0.9, h: 0.9, solid: true },
    { type: 'crate', x: 15, y: 15, w: 0.9, h: 0.9, solid: true },
    { type: 'fishRack', x: 11.2, y: 15.3, w: 2, h: 1.75, solid: true },
    { type: 'post', x: 21, y: 18, w: 0.8, h: 0.8, solid: true },
    { type: 'post', x: 27, y: 16, w: 0.8, h: 0.8, solid: true },
    { type: 'post', x: 13, y: 22, w: 0.8, h: 0.8, solid: true },

    // Fishing Dock crates/barrels
    { type: 'barrel', x: 8, y: 18, w: 0.9, h: 0.9, solid: true },
    { type: 'crate', x: 8, y: 19, w: 0.9, h: 0.9, solid: true },
    { type: 'post', x: 8, y: 22.2, w: 0.8, h: 0.8, solid: true },

    // Beach Palms, Rocks, Shells
    { type: 'palm', x: 18.5, y: 25.2, w: 1.6, h: 1.8, solid: true },
    { type: 'palm', x: 27.8, y: 25.2, w: 1.6, h: 1.8, solid: true },
    { type: 'palm', x: 31, y: 25, w: 1.6, h: 1.8, solid: true },
    { type: 'palm', x: 39, y: 20.5, w: 1.6, h: 1.8, solid: true },
    { type: 'rock', x: 22, y: 27, w: 1, h: 0.9, solid: true },
    { type: 'rock', x: 30, y: 26, w: 1, h: 0.9, solid: true },
    { type: 'rock', x: 33, y: 22, w: 1, h: 0.9, solid: true },
    { type: 'rock', x: 34, y: 26, w: 1, h: 0.9, solid: true },
    { type: 'rock', x: 36, y: 22, w: 1, h: 0.9, solid: true },
    { type: 'rock', x: 36, y: 26, w: 1, h: 0.9, solid: true },
    { type: 'shell', x: 21, y: 25, w: 0.8, h: 0.8, solid: false },
    { type: 'shell', x: 27, y: 27, w: 0.8, h: 0.8, solid: false },
    { type: 'shell', x: 38, y: 26, w: 0.8, h: 0.8, solid: false },

    // Lost Palm Isle
    { type: 'palm', x: 3.7, y: 30.5, w: 1.6, h: 1.8, solid: true },
    { type: 'palm', x: 17.5, y: 37, w: 1.6, h: 1.8, solid: true },
    { type: 'palm', x: 3.5, y: 36, w: 1.6, h: 1.8, solid: true },
    { type: 'palm', x: 17.8, y: 36, w: 1.6, h: 1.8, solid: true },
    { type: 'rock', x: 2.5, y: 33, w: 1, h: 0.9, solid: true },
    { type: 'rock', x: 19, y: 33.5, w: 1, h: 0.9, solid: true },
    { type: 'rock', x: 6, y: 38, w: 1, h: 0.9, solid: true },
    { type: 'rock', x: 17, y: 37, w: 1, h: 0.9, solid: true },
    { type: 'rock', x: 17.5, y: 29, w: 1, h: 0.9, solid: true },
    { type: 'shell', x: 6, y: 28.5, w: 0.8, h: 0.8, solid: false },
    { type: 'shell', x: 18, y: 31, w: 0.8, h: 0.8, solid: false },
    { type: 'shell', x: 4, y: 37, w: 0.8, h: 0.8, solid: false },
    { type: 'shell', x: 14, y: 38, w: 0.8, h: 0.8, solid: false },
    { type: 'tropicalBush', x: 6.5, y: 30.5, w: 1.5, h: 1.1, solid: true },
    { type: 'tropicalBush', x: 13.5, y: 30.5, w: 1.5, h: 1.1, solid: true },
    { type: 'tropicalBush', x: 4, y: 35, w: 1.5, h: 1.1, solid: true },
    { type: 'tropicalBush', x: 14.5, y: 35, w: 1.5, h: 1.1, solid: true },
    { type: 'islandHut', x: 4.5, y: 32.1, w: 3, h: 2.8, solid: true, variant: 0 },
    { type: 'islandHut', x: 10.5, y: 32.1, w: 3, h: 2.8, solid: true, variant: 1 },
    { type: 'islandHut', x: 16, y: 32.1, w: 3, h: 2.8, solid: true, variant: 0 },
    { type: 'marketStall', x: 13, y: 36.2, w: 2.5, h: 2.25, solid: true },
    { type: 'fishRack', x: 7, y: 36.2, w: 2, h: 1.75, solid: true },
    { type: 'barrel', x: 15.8, y: 37.2, w: 0.9, h: 0.9, solid: true },
    { type: 'crate', x: 8.6, y: 37.4, w: 0.9, h: 0.9, solid: true },

    // Lighthouse structure & peninsula rocks
    { type: 'lighthouse', x: 37, y: 5.5, w: 2.5, h: 4, solid: true, id: 'lighthouse_door' },
    { type: 'rock', x: 34.5, y: 6, w: 1, h: 0.9, solid: true },
    { type: 'rock', x: 41, y: 7, w: 1, h: 0.9, solid: true },
    { type: 'rock', x: 40.5, y: 12, w: 1, h: 0.9, solid: true },
    { type: 'palm', x: 35, y: 10.5, w: 1.6, h: 1.8, solid: true },
  ];

  // Moored boats in the water next to docks
  const boats = [
    { id: 'boat_ride', x: 20.5, y: 21, rideable: true },
    { id: 'boat_fishing', x: 15.5, y: 21.4, rideable: false },
    { id: 'boat_east', x: 27.5, y: 20.8, rideable: false },
  ];

  // Fishing spots on the fishing dock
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
    spawn: { x: 6.5, y: 6.5 },
  };
}
