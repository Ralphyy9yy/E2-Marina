import { PALETTE as P } from './palette.js';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  return { c, ctx };
}

function px(ctx, x, y, color, w = 1, h = 1) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function drawGrid(ctx, rows, map, ox = 0, oy = 0) {
  for (let y = 0; y < rows.length; y++) {
    const row = rows[y];
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch === '.' || ch === ' ') continue;
      const col = map[ch];
      if (col) {
        ctx.fillStyle = col;
        ctx.fillRect(ox + x, oy + y, 1, 1);
      }
    }
  }
}

function buildWaterTile(frame, shallow = false) {
  const { c, ctx } = makeCanvas(16, 16);
  px(ctx, 0, 0, shallow ? P.waterShallow : P.waterDeep, 16, 16);
  if (!shallow) {
    // darker depth banding so open sea reads deep navy
    px(ctx, 0, 0, 'rgba(6,24,60,0.25)', 16, 5);
    px(ctx, 0, 10, 'rgba(6,24,60,0.18)', 16, 4);
  }
  const wCol = shallow ? P.waterFoam : P.waterWave;
  const hCol = shallow ? P.waterFoamBright : P.waterWaveLight;
  // swirling S-shaped current lines, three per tile, each animated by frame
  const rows = [3, 8, 13];
  rows.forEach((wy, i) => {
    const wx = (i * 5 + frame * 3) % 10 + 1;
    px(ctx, wx, wy + 1, wCol, 3, 1);
    px(ctx, wx + 3, wy, hCol, 3, 1);
    px(ctx, wx + 6, wy - 1, wCol, 2, 1);
    px(ctx, wx + 8, wy, wCol, 2, 1);
  });
  return c;
}

function buildGrassTile(variant = 0) {
  const { c, ctx } = makeCanvas(16, 16);
  px(ctx, 0, 0, P.grassMid, 16, 16);
  const blades = [
    [2, 3], [7, 2], [12, 5], [4, 10], [10, 12], [14, 14], [1, 13], [8, 7],
  ];
  blades.forEach(([x, y], i) => {
    const ox = (x + variant * 3) % 14 + 1;
    const oy = (y + variant * 5) % 14 + 1;
    px(ctx, ox, oy, i % 2 === 0 ? P.grassLight : P.grassDark);
    px(ctx, ox + 1, oy + 1, P.grassDark);
  });
  if (variant === 2) {
    px(ctx, 4, 5, P.grassFlower1);
    px(ctx, 5, 5, P.grassFlower1);
    px(ctx, 4, 6, P.grassDark);
    px(ctx, 11, 11, P.grassFlower2);
    px(ctx, 11, 12, P.grassDark);
  }
  return c;
}

function buildSandTile(variant = 0) {
  const { c, ctx } = makeCanvas(16, 16);
  px(ctx, 0, 0, P.sandMid, 16, 16);
  const specks = [
    [3, 2], [9, 4], [13, 3], [5, 9], [11, 10], [2, 14], [8, 13], [14, 14],
  ];
  specks.forEach(([x, y], i) => {
    const ox = (x + variant * 4) % 15;
    const oy = (y + variant * 3) % 15;
    px(ctx, ox, oy, i % 2 === 0 ? P.sandLight : P.sandDark);
  });
  return c;
}

function buildDirtPathTile(variant = 0) {
  const { c, ctx } = makeCanvas(16, 16);
  px(ctx, 0, 0, P.dirtMid, 16, 16);
  for (let i = 0; i < 10; i++) {
    const ox = (i * 5 + variant * 3) % 14 + 1;
    const oy = (i * 7 + variant * 2) % 14 + 1;
    px(ctx, ox, oy, i % 2 === 0 ? P.dirtLight : P.dirtDark);
  }
  return c;
}

function buildCobbleTile(variant = 0) {
  const { c, ctx } = makeCanvas(16, 16);
  px(ctx, 0, 0, P.cobbleDark, 16, 16);
  const stones = [
    [1, 1, 6, 6],
    [8, 1, 7, 5],
    [1, 8, 5, 7],
    [7, 7, 8, 8],
  ];
  stones.forEach(([sx, sy, sw, sh], idx) => {
    px(ctx, sx, sy, P.cobbleOutline, sw, sh);
    px(ctx, sx + 1, sy + 1, (idx + variant) % 2 === 0 ? P.cobbleMid : P.cobbleLight, sw - 2, sh - 2);
    px(ctx, sx + 1, sy + 1, P.cobbleLight, sw - 3, 1);
  });
  return c;
}

function buildDockTile(variant = 0) {
  const { c, ctx } = makeCanvas(16, 16);
  px(ctx, 0, 0, P.woodMid, 16, 16);
  for (let y = 0; y < 16; y += 4) {
    px(ctx, 0, y, P.woodOutline, 16, 1);
    px(ctx, 0, y + 1, P.woodLight, 16, 1);
    px(ctx, 0, y + 3, P.woodDark, 16, 1);
    const seam = (y * 3 + variant * 5 + 4) % 12 + 2;
    px(ctx, seam, y + 1, P.woodDark, 1, 3);
    px(ctx, seam - 1, y + 2, P.woodOutline, 1, 1);
  }
  return c;
}

function buildStonePlatformTile() {
  const { c, ctx } = makeCanvas(16, 16);
  px(ctx, 0, 0, P.rockMid, 16, 16);
  px(ctx, 0, 0, P.rockLight, 16, 1);
  px(ctx, 0, 0, P.rockLight, 1, 16);
  px(ctx, 0, 8, P.rockDark, 16, 1);
  px(ctx, 8, 0, P.rockDark, 1, 8);
  px(ctx, 4, 8, P.rockDark, 1, 8);
  px(ctx, 12, 8, P.rockDark, 1, 8);
  px(ctx, 0, 15, P.rockOutline, 16, 1);
  return c;
}

function buildBridgeTile() {
  const { c, ctx } = makeCanvas(16, 16);
  px(ctx, 0, 0, P.woodMid, 16, 16);
  for (let x = 0; x < 16; x += 4) {
    px(ctx, x, 0, P.woodOutline, 1, 16);
    px(ctx, x + 1, 0, P.woodLight, 1, 16);
    px(ctx, x + 3, 0, P.woodDark, 1, 16);
  }
  px(ctx, 0, 0, P.woodOutline, 16, 2);
  px(ctx, 0, 1, P.woodHighlight, 16, 1);
  px(ctx, 0, 14, P.woodDark, 16, 1);
  px(ctx, 0, 15, P.woodOutline, 16, 1);
  px(ctx, 1, 0, P.woodOutline, 3, 3);
  px(ctx, 2, 0, P.woodHighlight, 1, 2);
  px(ctx, 1, 13, P.woodOutline, 3, 3);
  px(ctx, 2, 13, P.woodHighlight, 1, 2);
  return c;
}

function buildCharacterSprite(role, dir, step) {
  // 20×28 canvas: 2px larger each axis gives much sharper pixels at 3× scale
  const { c, ctx } = makeCanvas(20, 28);
  ctx.imageSmoothingEnabled = false;

  const looks = {
    player:      { coat: '#2874b5', shade: '#174b78', trim: '#f4d08a', hair: '#50301f', hat: '#bd4136', hatLight: '#e86654', skin: '#f5bd93', skinShadow: '#d4845a', pants: '#2c3346', boots: '#3a2016' },
    fisherman:   { coat: '#d2a33b', shade: '#896424', trim: '#f7dc82', hair: '#dfe2d6', hat: '#94733c', hatLight: '#e1c880', skin: '#d7a47e', skinShadow: '#b97d58', pants: '#4c5a6e', boots: '#3e2a1f', beard: true, brim: true },
    keeper:      { coat: '#e2d8c1', shade: '#9a8b72', trim: '#345c78', hair: '#573527', hat: '#285576', hatLight: '#5b9ab8', skin: '#dca77f', skinShadow: '#bc7e57', pants: '#2e4a62', boots: '#2c2730' },
    explorer:    { coat: '#4d945b', shade: '#2f6541', trim: '#d9b26c', hair: '#e3b94f', skin: '#f0c89a', skinShadow: '#ce9a6e', pants: '#6b5438', boots: '#3e2616', backpack: true },
    islander:    { coat: '#cf7056', shade: '#8c433d', trim: '#f2c78d', hair: '#312323', skin: '#bb805f', skinShadow: '#97623e', pants: '#6e5641', boots: '#3e2418' },
    islandFisher:{ coat: '#438f87', shade: '#27625f', trim: '#e8c577', hair: '#262b2b', hat: '#bf9c5b', hatLight: '#f0d795', skin: '#a96f51', skinShadow: '#8b5438', pants: '#3e5050', boots: '#3a2820', brim: true },
    gardener:    { coat: '#a16caa', shade: '#65466f', trim: '#7db969', hair: '#473424', skin: '#bc815e', skinShadow: '#98613e', pants: '#4e5e38', boots: '#3c2c20', apron: true },
  };
  const look = looks[role] || looks.explorer;

  const bounce = (step === 1 || step === 2) ? -1 : 0;
  const facingSide = dir === 'left' || dir === 'right';

  // ── Ground shadow ──
  px(ctx, 5, 25, 'rgba(10,20,30,0.30)', 10, 2);

  // ── Legs & boots (clear L/R stagger front-view, stride side-view) ──
  if (facingSide) {
    const ofs = step === 1 ? -2 : step === 2 ? 2 : 0;
    // back leg
    px(ctx, 7 - ofs, 19, look.pants, 4, 5);
    px(ctx, 7 - ofs, 23, look.boots, 4, 2);
    // front leg (drawn on top)
    px(ctx, 7 + ofs, 19, look.pants, 4, 5);
    px(ctx, 7 + ofs, 24, look.boots, 5, 2);
    px(ctx, 7 + ofs, 23, look.boots, 4, 1);
  } else {
    const leftY  = step === 1 ? -1 : 0;
    const rightY = step === 2 ? -1 : 0;
    // left leg
    px(ctx, 5, 19 + leftY, look.pants, 4, 5);
    px(ctx, 5, 24 + leftY, look.boots, 5, 2);
    // right leg
    px(ctx, 11, 19 + rightY, look.pants, 4, 5);
    px(ctx, 11, 24 + rightY, look.boots, 5, 2);
    // trouser stripe detail
    px(ctx, 6, 20 + leftY, look.shade, 1, 4);
    px(ctx, 12, 20 + rightY, look.shade, 1, 4);
  }

  // ── Torso / coat ──
  px(ctx, 4, 12 + bounce, P.outline, 12, 8);
  px(ctx, 5, 13 + bounce, look.coat, 10, 7);
  px(ctx, 5, 18 + bounce, look.shade, 10, 2);
  // collar trim
  px(ctx, 8, 12 + bounce, look.trim, 4, 2);
  px(ctx, 8, 13 + bounce, look.trim, 4, 1);
  // button detail (front-facing only)
  if (dir === 'down') {
    px(ctx, 9, 15 + bounce, look.trim, 2, 1);
    px(ctx, 9, 17 + bounce, look.trim, 2, 1);
  }
  if (look.apron) {
    px(ctx, 7, 14 + bounce, look.trim, 6, 6);
    px(ctx, 7, 14 + bounce, look.coat, 1, 6);
    px(ctx, 13, 14 + bounce, look.coat, 1, 6);
  }
  // backpack (back view)
  if (look.backpack && dir === 'up') {
    px(ctx, 5, 13 + bounce, '#7a5530', 10, 7);
    px(ctx, 6, 14 + bounce, '#a07044', 8, 5);
  }

  // ── Arms (swing with step) ──
  const swing = step === 1 ? 1 : step === 2 ? -1 : 0;
  if (facingSide) {
    // only show one arm in profile
    const ax = dir === 'right' ? 15 : 2;
    px(ctx, ax, 13 + bounce + swing, P.outline, 2, 6);
    px(ctx, ax, 14 + bounce + swing, look.shade, 2, 3);
    px(ctx, ax, 17 + bounce + swing, look.skin, 2, 2);
  } else {
    for (const [ax, sw] of [[2, swing], [16, -swing]]) {
      px(ctx, ax, 13 + bounce + sw, P.outline, 2, 7);
      px(ctx, ax, 14 + bounce + sw, look.shade, 2, 4);
      px(ctx, ax, 18 + bounce + sw, look.skin, 2, 2);
      px(ctx, ax, 17 + bounce + sw, look.skinShadow || look.skin, 2, 1);
    }
  }
  // interact pose — stretched arm
  if (step === 3) {
    const hx = dir === 'left' ? 1 : dir === 'right' ? 17 : 17;
    px(ctx, hx, 13 + bounce, look.skin, 2, 3);
  }

  // ── Head ──
  px(ctx, 4, 3 + bounce, P.outline, 12, 10);
  px(ctx, 5, 4 + bounce, look.skin, 10, 8);
  // chin/jaw shadow
  px(ctx, 5, 11 + bounce, look.skinShadow || look.skin, 10, 1);
  // cheek highlight (front view)
  if (dir === 'down' || dir === 'up') {
    px(ctx, 5, 5 + bounce, look.skin, 2, 2);
    px(ctx, 13, 5 + bounce, look.skin, 2, 2);
  }

  // ── Hair ──
  if (dir === 'up') {
    px(ctx, 5, 4 + bounce, look.hair, 10, 8);
    px(ctx, 6, 5 + bounce, '#50301f', 2, 5);
    px(ctx, 10, 5 + bounce, '#50301f', 2, 5);
  } else if (dir === 'down') {
    px(ctx, 5, 4 + bounce, look.hair, 10, 3);
    // eyes — 2 px wide each, clear separation
    px(ctx, 6, 9 + bounce, P.outline, 2, 2);
    px(ctx, 12, 9 + bounce, P.outline, 2, 2);
    px(ctx, 7, 9 + bounce, '#ffffff', 1, 1);
    px(ctx, 13, 9 + bounce, '#ffffff', 1, 1);
    // mouth
    px(ctx, 9, 11 + bounce, look.skinShadow || '#c27060', 2, 1);
  } else if (dir === 'left') {
    px(ctx, 10, 4 + bounce, look.hair, 5, 7);
    // visible eye
    px(ctx, 6, 9 + bounce, P.outline, 2, 2);
    px(ctx, 7, 9 + bounce, '#ffffff', 1, 1);
    // nostril + lip
    px(ctx, 5, 10 + bounce, look.skinShadow || '#b87060', 1, 1);
    px(ctx, 5, 11 + bounce, '#c08070', 2, 1);
  } else { // right
    px(ctx, 5, 4 + bounce, look.hair, 5, 7);
    px(ctx, 12, 9 + bounce, P.outline, 2, 2);
    px(ctx, 12, 9 + bounce, '#ffffff', 1, 1);
    px(ctx, 14, 10 + bounce, look.skinShadow || '#b87060', 1, 1);
    px(ctx, 13, 11 + bounce, '#c08070', 2, 1);
  }

  // ── Beard ──
  if (look.beard && dir !== 'up') {
    const bx = dir === 'left' ? 5 : dir === 'right' ? 8 : 6;
    const bw = dir === 'down' ? 8 : 6;
    px(ctx, bx, 11 + bounce, look.hair, bw, 3);
    px(ctx, bx + 1, 12 + bounce, '#aaabb0', bw - 2, 1);
  }

  // ── Hat / cap ──
  if (look.hat) {
    px(ctx, 3, 1 + bounce, P.outline, 14, 4);
    px(ctx, 4, 1 + bounce, look.hat, 12, 3);
    px(ctx, 5, 1 + bounce, look.hatLight, 7, 1);
    px(ctx, 5, 2 + bounce, look.hatLight, 3, 1);
    if (look.brim) {
      // wide brim fisherman hat
      px(ctx, 1, 4 + bounce, look.hat, 18, 2);
      px(ctx, 1, 4 + bounce, P.outline, 18, 1);
      px(ctx, 2, 5 + bounce, look.shade, 16, 1);
    } else {
      // cap brim direction
      if (dir === 'down')  px(ctx, 4, 4 + bounce, look.hat, 12, 2);
      if (dir === 'left')  px(ctx, 2, 4 + bounce, look.hat, 5, 2);
      if (dir === 'right') px(ctx, 13, 4 + bounce, look.hat, 5, 2);
    }
  }

  return c;
}

function buildCottageSprite(style = 'red') {
  const { c, ctx } = makeCanvas(46, 48);
  px(ctx, 3, 44, 'rgba(0,0,0,0.28)', 40, 3);

  const wallBase = style === 'wood' ? P.woodMid : style === 'gray' ? P.grayWoodMid : P.creamMid;
  const wallDark = style === 'wood' ? P.woodDark : style === 'gray' ? P.grayWoodDark : P.creamDark;
  const wallLight = style === 'wood' ? P.woodLight : style === 'gray' ? P.grayWoodLight : P.creamLight;

  const thatch = style === 'thatch';
  const roofBase = thatch ? P.goldMid : style === 'red' ? P.roofRed : style === 'wood' ? P.woodDark : P.grayWoodMid;
  const roofDark = thatch ? P.goldDark : style === 'red' ? P.roofRedDark : style === 'wood' ? P.woodOutline : P.grayWoodDark;
  const roofLight = thatch ? P.goldLight : style === 'red' ? P.roofRedLight : style === 'wood' ? P.woodMid : P.grayWoodLight;

  // chimney
  px(ctx, 31, 3, P.rockOutline, 7, 12);
  px(ctx, 32, 4, P.rockMid, 5, 10);
  px(ctx, 32, 4, P.rockLight, 2, 10);
  px(ctx, 31, 3, P.rockDark, 7, 1);

  // roof
  for (let i = 0; i < 16; i++) {
    const rw = 10 + i * 2;
    const rx = 23 - Math.floor(rw / 2);
    const ry = 6 + i;
    px(ctx, rx - 1, ry, P.outline, rw + 2, 1);
    px(ctx, rx, ry, i % 3 === 0 ? roofDark : i % 3 === 1 ? roofLight : roofBase, rw, 1);
    // shingle / straw texture
    for (let k = 2 + (i % 2) * 2; k < rw - 2; k += 4) {
      px(ctx, rx + k, ry, thatch ? roofDark : roofLight, 1, 1);
    }
  }
  px(ctx, 4, 21, P.outline, 38, 2);
  px(ctx, 5, 21, roofDark, 36, 1);            // eave shadow
  px(ctx, 6, 22, 'rgba(0,0,0,0.25)', 34, 1);  // shadow on wall below eave

  // wall
  px(ctx, 6, 23, P.outline, 34, 22);
  px(ctx, 7, 23, wallBase, 32, 21);
  for (let y = 25; y < 44; y += 3) px(ctx, 7, y, wallDark, 32, 1);
  px(ctx, 7, 23, wallLight, 32, 1);

  // half-timber frame
  px(ctx, 7, 23, P.woodOutline, 2, 21);
  px(ctx, 37, 23, P.woodOutline, 2, 21);
  px(ctx, 14, 23, P.woodOutline, 2, 21);
  px(ctx, 31, 23, P.woodOutline, 2, 21);
  px(ctx, 7, 33, P.woodOutline, 32, 1);

  // stone foundation
  px(ctx, 7, 41, P.rockMid, 32, 3);
  px(ctx, 7, 41, P.rockLight, 32, 1);
  for (let x = 10; x < 38; x += 6) px(ctx, x, 42, P.rockDark, 1, 2);
  px(ctx, 7, 43, P.rockOutline, 32, 1);

  // door with step
  px(ctx, 19, 31, P.woodOutline, 8, 13);
  px(ctx, 20, 32, style === 'red' ? P.roofRed : P.woodMid, 6, 12);
  px(ctx, 20, 32, P.woodHighlight, 6, 1);
  px(ctx, 24, 37, P.goldLight, 1, 1);
  px(ctx, 18, 44, P.rockMid, 10, 2);
  px(ctx, 18, 44, P.rockLight, 10, 1);

  // windows with shutters and flower box
  for (const wx of [10, 29]) {
    px(ctx, wx - 1, 29, P.roofRedDark, 1, 7);
    px(ctx, wx + 7, 29, P.roofRedDark, 1, 7);
    px(ctx, wx, 29, P.woodOutline, 7, 7);
    px(ctx, wx + 1, 30, '#4f7a96', 5, 5);
    px(ctx, wx + 1, 30, '#f5d878', 2, 2);
    px(ctx, wx + 3, 30, P.woodOutline, 1, 5);
    px(ctx, wx + 1, 32, P.woodOutline, 5, 1);
    px(ctx, wx, 36, P.woodDark, 7, 2);
    px(ctx, wx + 1, 35, P.grassMid, 5, 1);
    px(ctx, wx + 1, 35, P.grassFlower1, 1, 1);
    px(ctx, wx + 4, 35, P.grassFlower2, 1, 1);
  }

  return c;
}

function buildBoathouseSprite() {
  const { c, ctx } = makeCanvas(52, 44);
  px(ctx, 3, 40, 'rgba(0,0,0,0.28)', 46, 3);
  px(ctx, 3, 8, P.outline, 46, 14);
  px(ctx, 4, 9, P.grayWoodMid, 44, 12);
  for (let y = 11; y < 20; y += 3) px(ctx, 4, y, P.grayWoodDark, 44, 1);
  px(ctx, 4, 9, P.grayWoodLight, 44, 2);

  px(ctx, 5, 22, P.outline, 42, 19);
  px(ctx, 6, 22, P.creamMid, 40, 18);
  px(ctx, 6, 22, P.creamDark, 40, 2);
  px(ctx, 17, 26, P.woodOutline, 18, 14);
  px(ctx, 18, 27, '#221a18', 16, 13);
  px(ctx, 18, 27, P.woodDark, 16, 2);
  px(ctx, 9, 27, P.woodOutline, 5, 6);
  px(ctx, 10, 28, '#4f7a96', 3, 4);
  px(ctx, 38, 27, P.woodOutline, 5, 6);
  px(ctx, 39, 28, '#4f7a96', 3, 4);
  return c;
}

function buildMarketStallSprite(color = 'blue') {
  const { c, ctx } = makeCanvas(38, 30);
  px(ctx, 2, 26, 'rgba(0,0,0,0.25)', 34, 3);
  const stripe = color === 'blue' ? P.roofBlue : P.grassDark;

  px(ctx, 4, 10, P.woodOutline, 2, 17);
  px(ctx, 32, 10, P.woodOutline, 2, 17);

  px(ctx, 2, 3, P.outline, 34, 10);
  for (let x = 3; x < 35; x += 4) {
    px(ctx, x, 4, stripe, 2, 8);
    px(ctx, x + 2, 4, P.awningStripe, 2, 8);
  }
  px(ctx, 3, 11, P.woodOutline, 32, 1);

  px(ctx, 4, 18, P.woodOutline, 30, 9);
  px(ctx, 5, 19, P.woodLight, 28, 3);
  px(ctx, 5, 22, P.woodMid, 28, 4);
  px(ctx, 8, 15, P.woodOutline, 9, 5);
  px(ctx, 9, 16, '#87b8d9', 7, 2);
  px(ctx, 21, 15, P.woodOutline, 9, 5);
  px(ctx, 22, 16, '#f29a68', 7, 2);
  return c;
}

function buildDryingNetSprite() {
  const { c, ctx } = makeCanvas(28, 22);
  px(ctx, 2, 3, P.woodOutline, 3, 17);
  px(ctx, 3, 4, P.woodMid, 1, 15);
  px(ctx, 23, 3, P.woodOutline, 3, 17);
  px(ctx, 24, 4, P.woodMid, 1, 15);
  px(ctx, 3, 5, P.sandDark, 22, 1);
  for (let y = 6; y < 16; y++) {
    const sag = Math.sin(((y - 6) / 10) * Math.PI);
    const left = 5 + Math.floor(sag * 2);
    const right = 23 - Math.floor(sag * 2);
    for (let x = left; x < right; x++) {
      if ((x + y) % 2 === 0) px(ctx, x, y, P.creamMid);
      else if (y === 15) px(ctx, x, y, P.creamDark);
    }
  }
  return c;
}

function buildBoulderSprite() {
  const { c, ctx } = makeCanvas(26, 22);
  px(ctx, 2, 18, 'rgba(0,0,0,0.28)', 22, 3);
  px(ctx, 5, 3, P.rockOutline, 16, 16);
  px(ctx, 2, 7, P.rockOutline, 22, 12);
  px(ctx, 6, 4, P.rockMid, 14, 14);
  px(ctx, 3, 8, P.rockMid, 20, 10);
  px(ctx, 6, 4, P.rockLight, 10, 5);
  px(ctx, 4, 8, P.rockLight, 6, 4);
  px(ctx, 13, 12, P.rockDark, 9, 6);
  px(ctx, 6, 15, P.rockDark, 14, 3);
  return c;
}

function buildBushSprite() {
  const { c, ctx } = makeCanvas(18, 16);
  px(ctx, 2, 12, 'rgba(0,0,0,0.22)', 14, 3);
  px(ctx, 3, 3, P.outline, 12, 10);
  px(ctx, 1, 6, P.outline, 16, 7);
  px(ctx, 4, 4, P.grassDark, 10, 8);
  px(ctx, 2, 7, P.grassMid, 14, 5);
  px(ctx, 5, 5, P.grassLight, 7, 4);
  px(ctx, 5, 7, P.grassFlower2, 2, 2);
  px(ctx, 11, 8, P.grassFlower1, 2, 2);
  return c;
}

function buildChestSprite(opened = false) {
  const { c, ctx } = makeCanvas(16, 16);
  const rows = opened
    ? [
        '................',
        '...oooooooooo...',
        '..oLLLLLLLLLLo..',
        '..oLggggggggLo..',
        '..oooooooooooo..',
        '..oDDDDDDDDDDo..',
        '..oDggggggggDo..',
        '..oDMMggggMMDo..',
        '..oDMMMMMMMMDo..',
        '..oDDDDDDDDDDo..',
        '..oooooooooooo..',
        '................',
      ]
    : [
        '................',
        '................',
        '..oooooooooooo..',
        '.oLLLLLLLLLLLLo.',
        '.oLMMMMMMMMMMLo.',
        '.oLggggggggggLo.',
        '.oooooooooooooo.',
        '.oMMMMggggMMMMo.',
        '.oMMMMgLLgMMMMo.',
        '.oDDDDDDDDDDDDo.',
        '.oooooooooooooo.',
        '................',
      ];
  drawGrid(ctx, rows, {
    o: P.woodOutline,
    L: P.woodHighlight,
    M: P.woodMid,
    D: P.woodDark,
    g: P.goldMid,
  }, 0, 2);
  return c;
}

function buildShellSprite() {
  const { c, ctx } = makeCanvas(16, 16);
  drawGrid(ctx, [
    '................',
    '......oooo......',
    '....ooLLLLoo....',
    '...oLMMMMMMLo...',
    '..oLMLLLLLLMLo..',
    '..oLMMMMMMMMMo..',
    '...oDDDDDDDDo...',
    '....oooooooo....',
  ], {
    o: P.outline,
    L: '#ffe7d4',
    M: '#f29a8f',
    D: '#c9685d',
  }, 0, 5);
  return c;
}

function buildRockSprite() {
  const { c, ctx } = makeCanvas(16, 16);
  drawGrid(ctx, [
    '.....oooooo.....',
    '...ooLLLLLLoo...',
    '..oLLMMMMMMMoo..',
    '.oLMMMMMMMMDDDo.',
    '.oMMMMMMDDDDDDo.',
    '.oDDDDDDDDDDDDo.',
    '..oooooooooooo..',
  ], {
    o: P.rockOutline,
    L: P.rockLight,
    M: P.rockMid,
    D: P.rockDark,
  }, 0, 6);
  return c;
}

function buildBarrelSprite() {
  const { c, ctx } = makeCanvas(16, 16);
  drawGrid(ctx, [
    '....oooooooo....',
    '...oLLLLLLLLo...',
    '..oMMMMMMMMMMo..',
    '..oGGGGGGGGGGo..',
    '..oMMMMMMMMMMo..',
    '..oDDDDDDDDDDo..',
    '..oGGGGGGGGGGo..',
    '..oDDDDDDDDDDo..',
    '...oDDDDDDDDo...',
    '....oooooooo....',
  ], {
    o: P.woodOutline,
    L: P.woodHighlight,
    M: P.woodMid,
    D: P.woodDark,
    G: P.rockMid,
  }, 0, 4);
  return c;
}

function buildCrateSprite() {
  const { c, ctx } = makeCanvas(16, 16);
  drawGrid(ctx, [
    '..oooooooooooo..',
    '..oLLLLLLLLLLo..',
    '..oLMDDDDDDMLo..',
    '..oLDMDDDDMDLo..',
    '..oLDDMDDLMDLo..',
    '..oLDDDMMLMDLo..',
    '..oLDMMMMDDDLo..',
    '..oLDDDDDDDDLo..',
    '..oLLLLLLLLLLo..',
    '..oooooooooooo..',
  ], {
    o: P.woodOutline,
    L: P.woodHighlight,
    M: P.woodMid,
    D: P.woodDark,
  }, 0, 4);
  return c;
}

function buildSignSprite() {
  const { c, ctx } = makeCanvas(16, 16);
  drawGrid(ctx, [
    '..oooooooooooo..',
    '..oLLLLLLLLLLo..',
    '..oLMMMMMMMMMo..',
    '..oLDDDDDDDDDo..',
    '..oLMMMMMMMMMo..',
    '..oooooooooooo..',
    '......oMMo......',
    '......oDDo......',
    '......oDDo......',
    '......oooo......',
  ], {
    o: P.woodOutline,
    L: P.woodHighlight,
    M: P.woodMid,
    D: P.woodDark,
  }, 0, 4);
  return c;
}

function buildLanternSprite(lit = true) {
  const { c, ctx } = makeCanvas(16, 20);
  px(ctx, 6, 17, P.rockOutline, 4, 2);
  px(ctx, 7, 7, P.rockOutline, 2, 10);
  px(ctx, 5, 3, P.rockOutline, 6, 5);
  px(ctx, 6, 4, lit ? P.goldLight : P.rockLight, 4, 3);
  if (lit) px(ctx, 7, 5, '#ffffff', 2, 1);
  px(ctx, 6, 2, P.rockDark, 4, 1);
  return c;
}

function buildPostSprite() {
  const { c, ctx } = makeCanvas(16, 16);
  px(ctx, 5, 4, P.woodOutline, 6, 10);
  px(ctx, 6, 5, P.woodMid, 4, 8);
  px(ctx, 6, 5, P.woodHighlight, 4, 1);
  px(ctx, 5, 9, P.sandDark, 6, 1);
  return c;
}

function buildBenchSprite() {
  const { c, ctx } = makeCanvas(24, 16);
  px(ctx, 2, 5, P.woodOutline, 20, 7);
  px(ctx, 3, 6, P.woodHighlight, 18, 2);
  px(ctx, 3, 9, P.woodMid, 18, 2);
  px(ctx, 4, 12, P.woodOutline, 2, 3);
  px(ctx, 18, 12, P.woodOutline, 2, 3);
  return c;
}

function buildTreeSprite() {
  const { c, ctx } = makeCanvas(30, 34);
  px(ctx, 6, 29, 'rgba(0,0,0,0.28)', 18, 3);
  px(ctx, 12, 19, P.woodOutline, 6, 12);
  px(ctx, 13, 20, P.woodMid, 4, 10);
  px(ctx, 13, 20, P.woodDark, 1, 10);

  px(ctx, 4, 6, P.outline, 22, 15);
  px(ctx, 7, 3, P.outline, 16, 19);
  px(ctx, 5, 7, P.grassDark, 20, 13);
  px(ctx, 6, 5, P.grassMid, 18, 12);
  px(ctx, 8, 4, P.grassLight, 12, 7);
  px(ctx, 10, 5, P.grassHighlight, 7, 3);
  return c;
}

function buildPalmSprite(sway = 0) {
  const { c, ctx } = makeCanvas(28, 34);
  px(ctx, 8, 29, 'rgba(0,0,0,0.24)', 12, 3);
  for (let i = 0; i < 16; i++) {
    const tx = 12 + Math.floor(i / 5);
    const ty = 14 + i;
    px(ctx, tx, ty, P.woodOutline, 4, 1);
    px(ctx, tx + 1, ty, i % 3 === 0 ? P.woodDark : P.woodMid, 2, 1);
  }
  const ox = sway;
  px(ctx, 4 + ox, 8, P.grassDark, 10, 3);
  px(ctx, 2 + ox, 10, P.grassMid, 7, 3);
  px(ctx, 14 + ox, 8, P.grassDark, 11, 3);
  px(ctx, 18 + ox, 10, P.grassMid, 7, 3);
  px(ctx, 8 + ox, 4, P.grassMid, 12, 4);
  px(ctx, 10 + ox, 3, P.grassLight, 8, 3);
  px(ctx, 12 + ox, 11, P.woodDark, 2, 2);
  px(ctx, 15 + ox, 11, P.woodDark, 2, 2);
  return c;
}

function buildSailboatSprite(frame = 0) {
  const { c, ctx } = makeCanvas(44, 56);
  // Layered hull: pointed bow, open cockpit, warm planks, and a dark rim.
  for (let y = 2; y <= 50; y++) {
    const half = y < 14 ? Math.round(2 + (y - 2) * 1.25)
      : y < 39 ? 17 : Math.max(11, Math.round(17 - (y - 39) * 0.55));
    const left = 22 - half;
    px(ctx, left - 1, y, '#21150f', half * 2 + 3);
    px(ctx, left, y, '#69401f', half * 2 + 1);
    px(ctx, left + 2, y, y % 6 < 3 ? '#a96b36' : '#b67b40', half * 2 - 3);
    if (half > 8) {
      px(ctx, left + 1, y, '#e6ac64', 2);
      px(ctx, 22 + half - 2, y, '#4a2b19', 2);
    }
  }
  // A continuous rail and a deep cockpit make the passenger feel seated inside.
  px(ctx, 11, 19, '#24170f', 22, 27);
  px(ctx, 13, 21, '#54351e', 18, 23);
  for (const y of [24, 29, 35, 41]) {
    px(ctx, 13, y, '#754826', 18);
    px(ctx, 13, y + 1, '#3e2819', 18);
  }
  px(ctx, 9, 17, '#e9ad60', 26, 3);
  px(ctx, 10, 18, '#70401f', 24);
  px(ctx, 10, 43, '#d6964e', 24, 3);
  px(ctx, 12, 47, '#efbd70', 20, 2);
  px(ctx, 16, 50, '#5b351d', 12, 2);
  // Raised mast, shaded cream sail, boom, and red pennant.
  px(ctx, 20, 7, '#24170f', 4, 29);
  px(ctx, 21, 8, '#d39a51', 1, 26);
  for (let y = 10; y < 34; y++) {
    const width = Math.max(1, Math.round(13 * Math.sin((y - 9) / 26 * Math.PI)));
    const ripple = frame && y > 20 ? 1 : 0;
    px(ctx, 24, y, '#a6906b', width + ripple);
    px(ctx, 24, y, '#f1e2ba', Math.max(1, width - 1 + ripple));
    px(ctx, 25, y, '#fff8df', Math.max(1, width - 4));
  }
  px(ctx, 22, 33, '#342015', 16, 2);
  px(ctx, 24, 34, '#ad7440', 11);
  px(ctx, 20, 5, '#24170f', 10, 2);
  px(ctx, 22, 5, P.roofRed, frame ? 8 : 6, 2);
  px(ctx, 21, 51, '#352015', 3, 4);
  px(ctx, 22, 52, '#b37b3f', 1, 2);
  return c;
}

function buildShipwreckSprite(frame = 0) {
  const { c, ctx } = makeCanvas(80, 60);
  const bob = frame % 2;
  // Water contact stays broad even when the hull bobs.
  ctx.fillStyle = 'rgba(3,20,36,0.32)';
  ctx.beginPath();
  ctx.ellipse(40, 49, 34, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  px(ctx, 8, 47, 'rgba(175,238,247,0.55)', 20);
  px(ctx, 54, 47, 'rgba(175,238,247,0.55)', 17);

  // A snapped mast and a ragged sail rise clearly above the waterline.
  for (let i = 0; i < 27; i++) {
    px(ctx, 34 + Math.floor(i * 0.52), 38 - i + bob, '#25170f', 4, 2);
    px(ctx, 35 + Math.floor(i * 0.52), 38 - i + bob, '#9b6336', 2);
  }
  px(ctx, 47, 9 + bob, '#25170f', 5, 3);
  px(ctx, 49, 8 + bob, '#d8ab69', 4);
  for (let y = 14; y < 29; y++) {
    const width = Math.max(2, 12 - Math.floor((y - 14) * 0.55));
    px(ctx, 48 - Math.floor((y - 14) * 0.5), y + bob, '#a99a79', width);
    px(ctx, 49 - Math.floor((y - 14) * 0.5), y + bob, '#e9dfc3', width - 2);
  }
  // Missing chunks and loose rigging distinguish it from a usable sailboat.
  px(ctx, 51, 20 + bob, '#184b70', 5, 4);
  px(ctx, 44, 26 + bob, '#184b70', 3, 3);
  px(ctx, 54, 14 + bob, '#39251a', 1, 12);

  // Broken cabin with an empty window and collapsed roof.
  px(ctx, 48, 29 + bob, '#25170f', 17, 12);
  px(ctx, 50, 30 + bob, '#80502c', 13, 9);
  px(ctx, 53, 32 + bob, '#173b58', 6, 5);
  px(ctx, 47, 28 + bob, '#c28a4a', 14, 2);
  px(ctx, 60, 30 + bob, '#382318', 3, 9);
  px(ctx, 65, 34 + bob, '#a86e3d', 5, 2);

  // Deep open hold, thick side boards, and a jagged broken bow.
  const hullRows = [
    [14, 69], [11, 72], [9, 73], [8, 74], [9, 72], [11, 69],
    [13, 66], [16, 61], [20, 56],
  ];
  hullRows.forEach(([left, right], row) => {
    const y = 37 + row + bob;
    px(ctx, left, y, '#21150f', right - left + 1);
    px(ctx, left + 2, y, row < 3 ? '#b8793d' : '#83502b', right - left - 3);
    if (row > 2 && row < 7) px(ctx, left + 4, y, '#50311e', right - left - 8);
  });
  px(ctx, 13, 36 + bob, '#dba15a', 41, 2);
  px(ctx, 13, 38 + bob, '#3e291a', 35, 3);
  for (const x of [19, 29, 40, 51]) {
    px(ctx, x, 39 + bob, '#b97c3f', 2, 6);
    px(ctx, x + 1, 40 + bob, '#e5ab62', 1, 3);
  }
  px(ctx, 57, 38 + bob, '#164b70', 6, 4);
  px(ctx, 68, 39 + bob, '#164b70', 4, 3);
  px(ctx, 18, 46 + bob, '#e8ae67', 33);
  // The captain's log gives a subtle glint in the open hold.
  px(ctx, 42, 39 + bob, '#e8cb74', 3, 2);
  return c;
}

function buildBoatSprite(frame = 0) {
  const { c, ctx } = makeCanvas(36, 24);
  const by = frame % 2;
  px(ctx, 3, 19, P.waterFoamBright, 30, 1);
  px(ctx, 4, 10 + by, P.woodOutline, 28, 9);
  px(ctx, 5, 11 + by, P.woodMid, 26, 7);
  px(ctx, 6, 12 + by, P.woodLight, 24, 2);
  px(ctx, 6, 16 + by, P.woodDark, 24, 2);
  px(ctx, 11, 13 + by, P.woodHighlight, 3, 4);
  px(ctx, 20, 13 + by, P.woodHighlight, 3, 4);
  // mast + cream triangular sail + red pennant
  px(ctx, 16, 1 + by, P.woodOutline, 2, 11);
  px(ctx, 16, 0 + by, P.roofRed, 5, 1);
  for (let i = 0; i < 9; i++) {
    const w = 2 + i + (frame % 2);
    px(ctx, 18, 2 + by + i, '#f3ead2', w, 1);
    px(ctx, 18 + w - 2, 2 + by + i, '#d8cfae', 2, 1);
  }
  return c;
}

function buildTrawlerSprite(frame = 0) {
  const { c, ctx } = makeCanvas(56, 40);
  const by = frame % 2;
  px(ctx, 4, 34, P.waterFoamBright, 48, 1);
  px(ctx, 5, 22 + by, P.woodOutline, 46, 12);
  px(ctx, 6, 23 + by, P.woodMid, 44, 10);
  px(ctx, 7, 24 + by, P.woodLight, 42, 3);
  px(ctx, 7, 30 + by, P.woodDark, 42, 3);
  px(ctx, 22, 11 + by, P.woodOutline, 14, 12);
  px(ctx, 23, 12 + by, P.woodMid, 12, 10);
  px(ctx, 25, 14 + by, '#4f7a96', 4, 4);
  px(ctx, 30, 14 + by, '#4f7a96', 3, 4);
  px(ctx, 18, 3 + by, P.woodOutline, 2, 20);
  px(ctx, 36, 9 + by, P.woodOutline, 10, 2);
  px(ctx, 44, 11 + by, P.creamDark, 2, 11);
  return c;
}

function buildLighthouseSprite(beaconOn = true) {
  const { c, ctx } = makeCanvas(40, 68);
  px(ctx, 6, 62, 'rgba(0,0,0,0.3)', 28, 4);
  px(ctx, 8, 52, P.rockOutline, 24, 12);
  px(ctx, 9, 53, P.rockMid, 22, 10);
  px(ctx, 9, 53, P.rockLight, 22, 2);
  px(ctx, 16, 54, P.woodOutline, 8, 10);
  px(ctx, 17, 55, P.woodMid, 6, 9);
  px(ctx, 21, 59, P.goldLight, 1, 1);

  for (let y = 18; y < 52; y++) {
    const t = (52 - y) / 34;
    const halfW = Math.round(10 - t * 3);
    const left = 20 - halfW;
    const width = halfW * 2;
    const band = Math.floor((y - 18) / 8) % 2 === 0;
    px(ctx, left - 1, y, P.outline, width + 2, 1);
    px(ctx, left, y, band ? P.creamMid : P.roofRed, width, 1);
    px(ctx, left, y, band ? P.creamLight : P.roofRedLight, 3, 1);
    px(ctx, left + width - 3, y, band ? P.creamDark : P.roofRedDark, 3, 1);
  }
  px(ctx, 18, 34, P.outline, 4, 5);
  px(ctx, 19, 35, P.waterShallow, 2, 3);

  px(ctx, 10, 15, P.rockOutline, 20, 4);
  px(ctx, 11, 16, P.rockDark, 18, 2);
  px(ctx, 13, 8, P.outline, 14, 8);
  px(ctx, 14, 9, beaconOn ? P.goldLight : P.waterWaveLight, 12, 6);
  if (beaconOn) px(ctx, 16, 10, '#ffffff', 8, 4);
  px(ctx, 12, 5, P.outline, 16, 4);
  px(ctx, 14, 3, P.roofRed, 12, 4);
  px(ctx, 18, 1, P.goldMid, 4, 2);
  return c;
}

function buildSeagullSprite(frame = 0) {
  const { c, ctx } = makeCanvas(12, 8);
  if (frame === 0) {
    px(ctx, 1, 2, '#ffffff', 4, 2);
    px(ctx, 7, 2, '#ffffff', 4, 2);
    px(ctx, 4, 3, '#e6eef5', 4, 2);
    px(ctx, 5, 4, P.goldMid, 2, 1);
  } else {
    px(ctx, 2, 4, '#ffffff', 3, 2);
    px(ctx, 7, 4, '#ffffff', 3, 2);
    px(ctx, 4, 3, '#e6eef5', 4, 2);
    px(ctx, 5, 4, P.goldMid, 2, 1);
  }
  return c;
}

function buildFishSprite(colorMain, colorDark) {
  const { c, ctx } = makeCanvas(14, 10);
  px(ctx, 3, 2, P.outline, 8, 6);
  px(ctx, 4, 3, colorMain, 6, 4);
  px(ctx, 4, 5, colorDark, 6, 2);
  px(ctx, 1, 3, colorDark, 2, 4);
  px(ctx, 8, 4, P.outline, 1, 1);
  return c;
}

function buildHarborLaunchSprite() {
  const { c, ctx } = makeCanvas(20, 36);
  // Pointed wooden launch with visible gunwales and a recessed passenger deck.
  for (let y = 3; y < 34; y++) {
    let halfW = 7;
    if (y > 22) {
      halfW = Math.max(1, Math.round(7 * (1 - (y - 22) / 12)));
    } else if (y < 6) {
      halfW = Math.max(5, 5 + Math.floor((y - 3) * 0.7));
    }
    const left = 10 - halfW;
    const width = halfW * 2;
    px(ctx, left - 1, y, P.woodOutline, width + 2, 1);
    px(ctx, left, y, '#754621', width, 1);
    px(ctx, left + 1, y, y % 5 < 2 ? '#bd8042' : '#a76a34', Math.max(1, width - 2));
  }
  // Dark cockpit planks and three bright cross benches.
  px(ctx, 5, 6, '#322318', 10, 19);
  for (const y of [8, 13, 18, 23]) {
    px(ctx, 6, y, '#754a29', 8);
    px(ctx, 6, y + 1, '#4b301f', 8);
  }
  for (const y of [9, 16, 23]) {
    px(ctx, 5, y, '#d69a51', 10);
    px(ctx, 5, y + 1, '#704121', 10);
  }
  // Gunwale rails sit above the deck, even in diagonal views.
  for (let y = 4; y < 31; y++) {
    let halfW = 7;
    if (y > 22) halfW = Math.max(1, Math.round(7 * (1 - (y - 22) / 12)));
    else if (y < 6) halfW = Math.max(5, 5 + Math.floor((y - 3) * 0.7));
    px(ctx, 10 - halfW, y, '#e3a45c');
    px(ctx, 10 + halfW - 1, y, '#4b2a19');
  }
  // Stern transom, small rudder, and a brass bow fitting.
  px(ctx, 4, 3, P.woodOutline, 12, 2);
  px(ctx, 5, 3, '#e2a45b', 10, 1);
  px(ctx, 9, 1, P.rockOutline, 2, 3);
  px(ctx, 9, 1, P.rockLight, 2, 1);
  px(ctx, 9, 32, P.woodOutline, 2, 2);
  px(ctx, 9, 31, '#e8c277', 2);
  // A narrow painted stripe identifies the starboard rail.
  for (let y = 6; y < 28; y++) {
    let halfW = 7;
    if (y > 22) halfW = Math.max(1, Math.round(7 * (1 - (y - 22) / 12)));
    const right = 10 + halfW;
    if (right < 19) px(ctx, right, y, P.roofRed, 1, 1);
  }
  return c;
}

export function boatDirectionIndex(angle = 0) {
  return ((Math.round(angle / (Math.PI / 4)) % 8) + 8) % 8;
}

function buildDirectionalBoatSprites(sprite) {
  return Array.from({ length: 8 }, (_, direction) => {
    const angle = direction * Math.PI / 4;
    const cos = Math.abs(Math.cos(angle));
    const sin = Math.abs(Math.sin(angle));
    const width = Math.ceil((sprite.width * cos + sprite.height * sin + 2) / 2) * 2;
    const height = Math.ceil((sprite.height * cos + sprite.width * sin + 2) / 2) * 2;
    const { c, ctx } = makeCanvas(width, height);
    ctx.translate(width / 2, height / 2);
    ctx.rotate(angle);
    ctx.drawImage(sprite, -sprite.width / 2, -sprite.height / 2);
    return c;
  });
}

export function drawHarborLaunch(ctx, sprites, x, y, time, angle = 0, scale = 1) {
  // Gentle ocean swell bob — two overlapping sine waves for realism
  const bob = Math.sin(time * 2.4) * 2.0 + Math.sin(time * 4.1 + 0.7) * 0.6;
  const sprite = sprites[boatDirectionIndex(angle)];
  const cx = Math.round(x);
  const cy = Math.round(y + bob);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);

  // Hull shadow on water
  ctx.fillStyle = 'rgba(8,22,36,0.20)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 20 * 0.44 * scale, 36 * 0.42 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  // Idle water ring (gentle expanding ripple when docked)
  const ph = (time * 0.5) % 1;
  ctx.strokeStyle = `rgba(168,242,250,${(0.4 * (1 - ph)).toFixed(2)})`;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(0, 0, 20 * (0.4 + ph * 0.15) * scale, 36 * (0.38 + ph * 0.1) * scale, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  const drawW = Math.round(sprite.width * scale);
  const drawH = Math.round(sprite.height * scale);
  ctx.drawImage(sprite, cx - Math.round(drawW / 2), cy - Math.round(drawH / 2), drawW, drawH);
  return bob;
}

async function loadCharacterSheet(path) {
  const image = new Image();
  image.src = path;
  try {
    await image.decode();
  } catch {
    console.warn(`Could not load character sprite sheet: ${path}`);
    return null;
  }
  const directions = { down: 0, left: 1, right: 2, up: 3 };
  const frames = {};
  const frameW = 32;
  const frameH = 40;
  // The generated sheets have generous, uneven transparent margins. Find the
  // gaps between poses so a grid line cannot clip a hat or a walking foot.
  const sheet = document.createElement('canvas');
  sheet.width = image.naturalWidth;
  sheet.height = image.naturalHeight;
  const sheetCtx = sheet.getContext('2d', { willReadFrequently: true });
  sheetCtx.drawImage(image, 0, 0);
  const pixels = sheetCtx.getImageData(0, 0, sheet.width, sheet.height).data;
  const occupiedX = new Uint8Array(sheet.width);
  const occupiedY = new Uint8Array(sheet.height);
  for (let y = 0; y < sheet.height; y++) {
    for (let x = 0; x < sheet.width; x++) {
      if (pixels[(y * sheet.width + x) * 4 + 3] > 128) {
        occupiedX[x] = 1;
        occupiedY[y] = 1;
      }
    }
  }
  const cuts = (occupied, length) => {
    const result = [0];
    for (let i = 1; i < 4; i++) {
      const expected = Math.round(i * length / 4);
      const radius = Math.round(length / 16);
      let best = expected;
      let widest = 0;
      for (let pos = Math.max(1, expected - radius); pos < Math.min(length - 1, expected + radius);) {
        if (occupied[pos]) { pos++; continue; }
        const start = pos;
        while (pos < length && !occupied[pos]) pos++;
        const end = pos;
        if (end - start > widest) {
          widest = end - start;
          best = Math.round((start + end) / 2);
        }
      }
      result.push(best);
    }
    return [...result, length];
  };
  const xCuts = cuts(occupiedX, sheet.width);
  const yCuts = cuts(occupiedY, sheet.height);
  const poses = [];
  let maxWidth = 0;
  let maxHeight = 0;
  for (let row = 0; row < 4; row++) {
    poses[row] = [];
    for (let column = 0; column < 4; column++) {
      let minX = xCuts[column + 1];
      let minY = yCuts[row + 1];
      let maxX = xCuts[column] - 1;
      let maxY = yCuts[row] - 1;
      for (let y = yCuts[row]; y < yCuts[row + 1]; y++) {
        for (let x = xCuts[column]; x < xCuts[column + 1]; x++) {
          if (pixels[(y * sheet.width + x) * 4 + 3] <= 128) continue;
          minX = Math.min(minX, x);
          minY = Math.min(minY, y);
          maxX = Math.max(maxX, x);
          maxY = Math.max(maxY, y);
        }
      }
      if (maxX < minX || maxY < minY) {
        poses[row][column] = null;
        continue;
      }
      const pose = {
        x: Math.max(xCuts[column], minX - 1),
        y: Math.max(yCuts[row], minY - 1),
        right: Math.min(xCuts[column + 1], maxX + 2),
        bottom: Math.min(yCuts[row + 1], maxY + 2),
      };
      maxWidth = Math.max(maxWidth, pose.right - pose.x);
      maxHeight = Math.max(maxHeight, pose.bottom - pose.y);
      poses[row][column] = pose;
    }
  }
  const scale = Math.min((frameW - 2) / maxWidth, (frameH - 2) / maxHeight);
  const portraitPose = poses[0][0];
  if (portraitPose) {
    const { c, ctx } = makeCanvas(48, 48);
    const sourceW = portraitPose.right - portraitPose.x;
    const sourceH = portraitPose.bottom - portraitPose.y;
    const portraitScale = Math.min(46 / sourceW, 46 / sourceH);
    const destW = Math.round(sourceW * portraitScale);
    const destH = Math.round(sourceH * portraitScale);
    ctx.drawImage(image, portraitPose.x, portraitPose.y, sourceW, sourceH,
      Math.round((48 - destW) / 2), 47 - destH, destW, destH);
    frames.portrait = c;
  }
  for (const [direction, row] of Object.entries(directions)) {
    frames[direction] = [0, 1, 2, 3].map((column) => {
      const { c, ctx } = makeCanvas(frameW, frameH);
      const pose = poses[row][column];
      if (!pose) return c;
      const sourceW = pose.right - pose.x;
      const sourceH = pose.bottom - pose.y;
      const destW = Math.round(sourceW * scale);
      const destH = Math.round(sourceH * scale);
      ctx.drawImage(image, pose.x, pose.y, sourceW, sourceH,
        Math.round((frameW - destW) / 2), frameH - 1 - destH, destW, destH);
      return c;
    });
  }
  return frames;
}

function buildBoatRiderSprite(standing, direction) {
  const { c, ctx } = makeCanvas(standing.width, standing.height);
  const unit = standing.width / 32;
  const x = (value) => Math.round(value * unit);
  const y = (value) => Math.round(value * standing.height / 40);
  const upper = y(33);
  const seatDrop = y(3);

  // Keep the exact hat, face, coat, and arms from the walking sheet. Replace
  // the straight lower legs with a compact seated pose inside the hull.
  ctx.drawImage(standing, 0, 0, standing.width, upper,
    0, seatDrop, standing.width, upper);
  const legY = y(34);
  const bootY = y(37);
  ctx.fillStyle = '#161625';
  if (direction === 'left' || direction === 'right') {
    const legX = direction === 'right' ? x(13) : x(8);
    ctx.fillRect(legX, legY, x(11), y(5));
    ctx.fillStyle = '#33304b';
    ctx.fillRect(legX + x(1), legY + y(1), x(9), y(2));
    ctx.fillStyle = '#523629';
    ctx.fillRect(direction === 'right' ? x(20) : x(6), bootY, x(6), y(3));
  } else {
    ctx.fillRect(x(9), legY, x(14), y(5));
    ctx.fillStyle = '#33304b';
    ctx.fillRect(x(10), legY + y(1), x(12), y(2));
    ctx.fillStyle = '#523629';
    ctx.fillRect(x(8), bootY, x(7), y(3));
    ctx.fillRect(x(18), bootY, x(7), y(3));
  }
  return c;
}

export async function createSpriteAtlas() {
  const roles = ['player', 'fisherman', 'keeper', 'explorer', 'islander', 'islandFisher', 'gardener', 'dockmaster'];
  const dirs = ['down', 'up', 'left', 'right'];
  const characters = {};
  for (const role of roles) {
    characters[role] = {};
    for (const dir of dirs) {
      characters[role][dir] = [0, 1, 2, 3].map((step) =>
        buildCharacterSprite(role, dir, step)
      );
    }
  }
  const newCharacters = {
    player: 'player-e2',
    fisherman: 'barnaby-e2',
    keeper: 'clara-e2',
    explorer: 'pip-e2',
    islander: 'tala-e2',
    islandFisher: 'mako-e2',
    gardener: 'neri-e2',
    dockmaster: 'rook-e2',
  };
  await Promise.all(Object.entries(newCharacters).map(async ([role, filename]) => {
    const path = new URL(`../../assets/characters/${filename}.png`, import.meta.url).href;
    const sheet = await loadCharacterSheet(path);
    if (sheet) characters[role] = sheet;
  }));
  characters.player.boat = Object.fromEntries(dirs.map((dir) => [
    dir, buildBoatRiderSprite(characters.player[dir][0], dir),
  ]));

  const sailboatFrames = [buildSailboatSprite(0), buildSailboatSprite(1)];
  const launchSprite = buildHarborLaunchSprite();

  return {
    tiles: {
      waterDeep: [0, 1, 2, 3].map((f) => buildWaterTile(f, false)),
      waterShallow: [0, 1, 2, 3].map((f) => buildWaterTile(f, true)),
      grass: [0, 1, 2].map((v) => buildGrassTile(v)),
      sand: [0, 1, 2].map((v) => buildSandTile(v)),
      dirt: [0, 1, 2].map((v) => buildDirtPathTile(v)),
      cobble: [0, 1, 2].map((v) => buildCobbleTile(v)),
      dock: [0, 1].map((v) => buildDockTile(v)),
      bridge: buildBridgeTile(),
      stone: buildStonePlatformTile(),
    },
    characters,
    props: {
      chestClosed: buildChestSprite(false),
      chestOpened: buildChestSprite(true),
      shell: buildShellSprite(),
      rock: buildRockSprite(),
      boulder: buildBoulderSprite(),
      bush: buildBushSprite(),
      barrel: buildBarrelSprite(),
      crate: buildCrateSprite(),
      sign: buildSignSprite(),
      lantern: buildLanternSprite(true),
      post: buildPostSprite(),
      bench: buildBenchSprite(),
      tree: buildTreeSprite(),
      palm: [buildPalmSprite(0), buildPalmSprite(1)],
      boat: [buildBoatSprite(0), buildBoatSprite(1)],
      sailboat: sailboatFrames,
      sailboatDirections: sailboatFrames.map(buildDirectionalBoatSprites),
      shipwreck: [buildShipwreckSprite(0), buildShipwreckSprite(1)],
      launch: launchSprite,
      launchDirections: buildDirectionalBoatSprites(launchSprite),
      trawler: [buildTrawlerSprite(0), buildTrawlerSprite(1)],
      lighthouse: [buildLighthouseSprite(false), buildLighthouseSprite(true)],
      cottageRed: buildCottageSprite('red'),
      cottageWood: buildCottageSprite('wood'),
      cottageGray: buildCottageSprite('gray'),
      cottageThatch: buildCottageSprite('thatch'),
      boathouse: buildBoathouseSprite(),
      stallBlue: buildMarketStallSprite('blue'),
      stallGreen: buildMarketStallSprite('green'),
      dryingNet: buildDryingNetSprite(),
      seagull: [buildSeagullSprite(0), buildSeagullSprite(1)],
    },
    fish: {
      blue: buildFishSprite('#38a3e0', '#1c6399'),
      silver: buildFishSprite('#d8e2eb', '#8c99a6'),
      orange: buildFishSprite('#f58c38', '#b85414'),
      gold: buildFishSprite('#ffd94a', '#c98812'),
      crystal: buildFishSprite('#8cf7ff', '#31b3cc'),
    },
  };
}
