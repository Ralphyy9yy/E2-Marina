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

/**
 * Draw pixel grid from an array of strings and a char->color map.
 */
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
  const base = shallow ? P.waterShallow : P.waterDeep;
  const mid = shallow ? P.waterHighlight : P.waterMed;
  const glint = shallow ? P.waterFoam : P.waterHighlight;
  const shadow = shallow ? P.waterShallow : P.waterDeep2;
  px(ctx, 0, 0, base, 16, 16);

  const waves = [
    [1, 2, 5],
    [9, 5, 4],
    [4, 9, 6],
    [11, 13, 3],
  ];
  for (let i = 0; i < waves.length; i++) {
    const [seedX, seedY, length] = waves[i];
    const x = (seedX + frame * 3 + i * 2) % (16 - length);
    const y = Math.max(1, Math.min(14, seedY + ((frame + i) % 3) - 1));
    px(ctx, x, y + 1, shadow, length, 1);
    px(ctx, x, y, mid, length, 1);
    px(ctx, x + 1, y - 1, glint, length - 2, 1);
    px(ctx, x + length - 1, y + 1, glint, 1, 1);
  }

  if (shallow) {
    const sparkleX = (2 + frame * 5) % 15;
    px(ctx, sparkleX, 7, P.waterFoam);
    px(ctx, (sparkleX + 8) % 16, 14, P.waterHighlight);
  }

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
    // Small coastal wildflowers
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
  for (let i = 0; i < 8; i++) {
    const ox = (i * 5 + variant * 3) % 14 + 1;
    const oy = (i * 7 + variant * 2) % 14 + 1;
    px(ctx, ox, oy, i % 2 === 0 ? P.dirtLight : P.dirtDark);
  }
  return c;
}

function buildDockTile(variant = 0) {
  const { c, ctx } = makeCanvas(16, 16);
  px(ctx, 0, 0, P.woodMid, 16, 16);
  // Horizontal planks with crisp outlines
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

function buildCobbleTile(variant = 0) {
  const { c, ctx } = makeCanvas(16, 16);
  px(ctx, 0, 0, P.pavingDark, 16, 16);

  const layouts = [
    [[0, 0, 7, 6], [8, 0, 8, 5], [0, 7, 5, 8], [6, 6, 10, 9]],
    [[0, 0, 6, 7], [7, 0, 9, 6], [0, 8, 8, 8], [9, 7, 7, 9]],
    [[0, 0, 9, 5], [10, 0, 6, 7], [0, 6, 6, 9], [7, 8, 9, 8]],
  ];
  const tones = [P.pavingBase, P.pavingLight, P.pavingBase, P.creamMid];
  for (let i = 0; i < layouts[variant].length; i++) {
    const [x, y, w, h] = layouts[variant][i];
    px(ctx, x, y, tones[(i + variant) % tones.length], w, h);
    px(ctx, x + 1, y, P.pavingLight, Math.max(1, w - 2), 1);
    px(ctx, x + 1, y + h - 1, P.pavingDark, Math.max(1, w - 2), 1);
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
  }
  // Top & bottom rails
  px(ctx, 0, 0, P.woodOutline, 16, 1);
  px(ctx, 0, 1, P.woodHighlight, 16, 1);
  px(ctx, 0, 14, P.woodDark, 16, 1);
  px(ctx, 0, 15, P.woodOutline, 16, 1);
  return c;
}

/**
 * Character 16x22 pixel-art generator.
 * role: 'player' | 'fisherman' | 'keeper' | 'explorer'
 * dir: 'down' | 'up' | 'left' | 'right'
 * step: 0 (idle), 1 (walk A), 2 (walk B), 3 (action/fish)
 */
function buildCharacterSprite(role, dir, step) {
  const { c, ctx } = makeCanvas(16, 22);
  const bobY = step === 1 || step === 2 ? -1 : 0;

  let hatCol = P.tunicBlue;
  let hatLight = '#4ba0e3';
  let shirtCol = P.tunicBlue;
  let shirtDark = P.tunicBlueDark;
  let hairCol = P.hairBrown;
  let hasCap = false;
  let hasBeard = false;

  if (role === 'player') {
    hatCol = P.tunicRed;
    hatLight = P.roofRedLight;
    shirtCol = P.tunicBlue;
    shirtDark = P.tunicBlueDark;
    hairCol = P.hairBrown;
    hasCap = true;
  } else if (role === 'fisherman') {
    hatCol = P.tunicYellow;
    hatLight = P.goldLight;
    shirtCol = P.tunicYellow;
    shirtDark = P.goldDark;
    hairCol = P.hairWhite;
    hasCap = true;
    hasBeard = true;
  } else if (role === 'keeper') {
    hatCol = P.roofBlueDark;
    hatLight = P.roofBlueLight;
    shirtCol = P.creamMid;
    shirtDark = P.creamDark;
    hairCol = P.hairBrown;
    hasCap = true;
  } else if (role === 'explorer') {
    shirtCol = P.tunicGreen;
    shirtDark = P.grassDark;
    hairCol = P.hairGold;
  }

  // Shadow
  px(ctx, 4, 19, 'rgba(0,0,0,0.28)', 8, 2);

  // Legs
  const leftLegY = step === 1 ? 16 : 17;
  const rightLegY = step === 2 ? 16 : 17;
  if (dir === 'left' || dir === 'right') {
    const stride = step === 1 ? -1 : step === 2 ? 1 : 0;
    px(ctx, 6 + stride, 16, P.pantsDark, 4, 3);
    px(ctx, 6 + stride, 19, P.boots, 4, 2);
  } else {
    px(ctx, 5, leftLegY, P.pantsDark, 2, 3);
    px(ctx, 9, rightLegY, P.pantsDark, 2, 3);
    px(ctx, 5, leftLegY + 2, P.boots, 2, 2);
    px(ctx, 9, rightLegY + 2, P.boots, 2, 2);
  }

  // Torso
  px(ctx, 4, 10 + bobY, P.outline, 8, 7);
  px(ctx, 5, 11 + bobY, shirtCol, 6, 5);
  px(ctx, 5, 14 + bobY, shirtDark, 6, 2);

  // Arms
  const armSwing = step === 1 ? 1 : step === 2 ? -1 : 0;
  if (dir === 'down' || dir === 'up') {
    px(ctx, 3, 11 + bobY + armSwing, P.outline, 1, 4);
    px(ctx, 3, 11 + bobY + armSwing, shirtDark, 1, 3);
    px(ctx, 12, 11 + bobY - armSwing, P.outline, 1, 4);
    px(ctx, 12, 11 + bobY - armSwing, shirtDark, 1, 3);
    px(ctx, 3, 14 + bobY + armSwing, P.skinLight, 1, 1);
    px(ctx, 12, 14 + bobY - armSwing, P.skinLight, 1, 1);
  } else if (dir === 'left') {
    px(ctx, 6, 12 + bobY + armSwing, shirtDark, 2, 3);
    px(ctx, 6, 14 + bobY + armSwing, P.skinLight, 2, 1);
  } else {
    px(ctx, 8, 12 + bobY + armSwing, shirtDark, 2, 3);
    px(ctx, 8, 14 + bobY + armSwing, P.skinLight, 2, 1);
  }

  // Action/fishing extended arm
  if (step === 3) {
    if (dir === 'down') px(ctx, 12, 12, P.skinLight, 2, 2);
    if (dir === 'up') px(ctx, 12, 9, P.skinLight, 2, 2);
    if (dir === 'left') px(ctx, 2, 12, P.skinLight, 2, 2);
    if (dir === 'right') px(ctx, 12, 12, P.skinLight, 2, 2);
  }

  // Head
  px(ctx, 4, 3 + bobY, P.outline, 8, 8);
  px(ctx, 5, 4 + bobY, P.skinLight, 6, 6);
  px(ctx, 5, 9 + bobY, P.skinShadow, 6, 1);

  if (dir === 'up') {
    px(ctx, 5, 4 + bobY, hairCol, 6, 6);
  } else if (dir === 'down') {
    px(ctx, 5, 4 + bobY, hairCol, 6, 2);
    px(ctx, 6, 7 + bobY, P.outline, 1, 2);
    px(ctx, 9, 7 + bobY, P.outline, 1, 2);
    if (hasBeard) {
      px(ctx, 5, 9 + bobY, P.hairWhite, 6, 2);
    }
  } else if (dir === 'left') {
    px(ctx, 7, 4 + bobY, hairCol, 4, 5);
    px(ctx, 6, 7 + bobY, P.outline, 1, 2);
    if (hasBeard) px(ctx, 5, 9 + bobY, P.hairWhite, 3, 2);
  } else {
    px(ctx, 5, 4 + bobY, hairCol, 4, 5);
    px(ctx, 9, 7 + bobY, P.outline, 1, 2);
    if (hasBeard) px(ctx, 8, 9 + bobY, P.hairWhite, 3, 2);
  }

  // Cap / Hat
  if (hasCap) {
    px(ctx, 4, 2 + bobY, P.outline, 8, 3);
    px(ctx, 5, 2 + bobY, hatCol, 6, 2);
    px(ctx, 6, 2 + bobY, hatLight, 4, 1);
    if (dir === 'down') px(ctx, 5, 4 + bobY, hatCol, 6, 1);
    if (dir === 'left') px(ctx, 3, 4 + bobY, hatCol, 3, 1);
    if (dir === 'right') px(ctx, 10, 4 + bobY, hatCol, 3, 1);
  }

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

function buildIslandShrineSprite() {
  const { c, ctx } = makeCanvas(64, 48);
  px(ctx, 6, 42, 'rgba(0,0,0,0.28)', 52, 4);

  px(ctx, 6, 36, P.rockOutline, 52, 9);
  px(ctx, 8, 34, P.rockDark, 48, 5);
  px(ctx, 9, 35, P.rockLight, 45, 1);
  px(ctx, 8, 42, P.rockDark, 48, 2);
  px(ctx, 11, 37, P.rockMid, 9, 3);
  px(ctx, 43, 37, P.rockMid, 9, 3);
  px(ctx, 23, 37, P.rockOutline, 18, 4);

  px(ctx, 11, 14, P.rockOutline, 11, 23);
  px(ctx, 42, 14, P.rockOutline, 11, 23);
  px(ctx, 13, 16, P.rockMid, 7, 19);
  px(ctx, 44, 16, P.rockMid, 7, 19);
  px(ctx, 13, 16, P.rockLight, 2, 18);
  px(ctx, 44, 16, P.rockLight, 2, 18);
  px(ctx, 19, 20, P.rockDark, 1, 6);
  px(ctx, 47, 28, P.rockDark, 2, 5);

  px(ctx, 10, 10, P.rockOutline, 44, 9);
  px(ctx, 12, 8, P.rockDark, 40, 8);
  px(ctx, 14, 9, P.rockLight, 35, 2);
  px(ctx, 18, 12, P.rockMid, 11, 3);
  px(ctx, 34, 12, P.rockMid, 12, 3);
  px(ctx, 29, 10, P.rockDark, 4, 6);
  px(ctx, 30, 11, P.rockLight, 1, 3);

  px(ctx, 21, 17, P.rockOutline, 22, 20);
  px(ctx, 24, 20, P.waterDeep2, 16, 17);
  px(ctx, 27, 21, P.rockDark, 10, 16);
  px(ctx, 31, 24, P.goldMid, 2, 2);
  px(ctx, 30, 23, P.goldLight, 1, 1);
  px(ctx, 33, 26, P.goldLight, 1, 1);

  px(ctx, 12, 18, P.grassDark, 2, 8);
  px(ctx, 14, 21, P.grassMid, 2, 7);
  px(ctx, 49, 17, P.grassDark, 2, 10);
  px(ctx, 47, 23, P.grassMid, 2, 7);
  px(ctx, 17, 9, P.grassDark, 5, 2);
  px(ctx, 42, 8, P.grassDark, 4, 2);
  px(ctx, 18, 32, P.grassLight, 3, 2);
  px(ctx, 43, 33, P.grassLight, 4, 2);
  px(ctx, 26, 34, P.rockLight, 5, 1);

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

function buildMarketStallSprite() {
  const { c, ctx } = makeCanvas(40, 36);
  px(ctx, 3, 32, 'rgba(0,0,0,0.22)', 34, 3);

  // Counter and striped canvas awning
  px(ctx, 5, 22, P.outline, 30, 10);
  px(ctx, 6, 23, P.woodMid, 28, 8);
  px(ctx, 4, 20, P.outline, 32, 4);
  px(ctx, 5, 21, P.woodHighlight, 30, 2);

  px(ctx, 3, 5, P.outline, 34, 3);
  px(ctx, 5, 8, P.outline, 30, 11);
  const awningColors = [P.roofRed, P.creamMid, P.goldMid, P.creamMid, P.roofRed];
  for (let i = 0; i < awningColors.length; i++) {
    const x = 5 + i * 6;
    px(ctx, x, 8, awningColors[i], 6, 9);
    px(ctx, x, 16, P.outline, 6, 3);
    px(ctx, x + 1, 16, awningColors[i], 4, 2);
  }
  px(ctx, 5, 8, P.creamLight, 30, 2);

  // Shelves of colorful market goods
  px(ctx, 9, 24, P.woodOutline, 7, 5);
  px(ctx, 10, 25, P.waterShallow, 2, 3);
  px(ctx, 13, 25, P.goldMid, 2, 3);
  px(ctx, 23, 24, P.woodOutline, 9, 5);
  px(ctx, 24, 25, P.grassLight, 3, 3);
  px(ctx, 28, 25, P.roofRedLight, 3, 3);

  // Canopy posts
  px(ctx, 6, 16, P.woodOutline, 2, 8);
  px(ctx, 32, 16, P.woodOutline, 2, 8);
  px(ctx, 7, 17, P.woodHighlight, 1, 6);
  px(ctx, 33, 17, P.woodHighlight, 1, 6);
  return c;
}

function buildFishRackSprite() {
  const { c, ctx } = makeCanvas(32, 28);
  px(ctx, 2, 25, 'rgba(0,0,0,0.2)', 28, 2);
  px(ctx, 4, 5, P.woodOutline, 24, 3);
  px(ctx, 6, 8, P.woodMid, 20, 2);
  px(ctx, 7, 10, P.woodOutline, 2, 14);
  px(ctx, 23, 10, P.woodOutline, 2, 14);
  px(ctx, 5, 22, P.woodOutline, 22, 3);
  px(ctx, 6, 23, P.woodHighlight, 20, 1);

  const fishColors = [P.waterShallow, P.creamLight, P.roofRedLight];
  for (let i = 0; i < fishColors.length; i++) {
    const x = 9 + i * 6;
    px(ctx, x, 12, fishColors[i], 4, 7);
    px(ctx, x + 1, 13, P.creamLight, 2, 1);
    px(ctx, x + 1, 18, P.woodOutline, 2, 1);
  }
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
  px(ctx, 5, 9, P.sandDark, 6, 1); // rope wrap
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
  const { c, ctx } = makeCanvas(28, 32);
  // Shadow
  px(ctx, 5, 28, 'rgba(0,0,0,0.25)', 18, 3);
  // Trunk
  px(ctx, 10, 19, P.woodOutline, 8, 11);
  px(ctx, 12, 20, P.woodMid, 5, 9);
  px(ctx, 12, 20, P.woodDark, 2, 9);

  const crownRows = [
    [11, 2, 6], [8, 3, 12], [5, 5, 18], [3, 8, 22],
    [2, 12, 24], [3, 16, 22], [5, 20, 18], [8, 23, 12],
  ];
  for (const [y, x, width] of crownRows) {
    px(ctx, x, y, P.outline, width, 3);
    px(ctx, x + 1, y + 1, P.grassDark, width - 2, 2);
  }
  px(ctx, 7, 7, P.grassMid, 13, 7);
  px(ctx, 9, 6, P.grassLight, 8, 4);
  px(ctx, 5, 12, P.grassMid, 7, 5);
  px(ctx, 17, 13, P.grassLight, 6, 4);
  px(ctx, 12, 17, P.grassLight, 5, 3);
  px(ctx, 9, 10, '#8ee06b', 3, 2);
  px(ctx, 18, 8, P.grassDark, 3, 3);
  return c;
}

function buildPalmSprite(sway = 0) {
  const { c, ctx } = makeCanvas(28, 34);
  px(ctx, 8, 29, 'rgba(0,0,0,0.24)', 12, 3);
  // Curved trunk
  for (let i = 0; i < 16; i++) {
    const tx = 12 + Math.floor(i / 5);
    const ty = 14 + i;
    px(ctx, tx, ty, P.woodOutline, 4, 1);
    px(ctx, tx + 1, ty, i % 3 === 0 ? P.woodDark : P.woodMid, 2, 1);
  }
  const ox = sway;
  // Palm fronds
  px(ctx, 4 + ox, 8, P.grassDark, 10, 3);
  px(ctx, 2 + ox, 10, P.grassMid, 7, 3);
  px(ctx, 14 + ox, 8, P.grassDark, 11, 3);
  px(ctx, 18 + ox, 10, P.grassMid, 7, 3);
  px(ctx, 8 + ox, 4, P.grassMid, 12, 4);
  px(ctx, 10 + ox, 3, P.grassLight, 8, 3);
  // Coconuts
  px(ctx, 12 + ox, 11, P.woodDark, 2, 2);
  px(ctx, 15 + ox, 11, P.woodDark, 2, 2);
  return c;
}

function buildTropicalBushSprite() {
  const { c, ctx } = makeCanvas(24, 18);
  px(ctx, 3, 15, 'rgba(0,0,0,0.24)', 18, 2);
  px(ctx, 4, 8, P.outline, 16, 8);
  px(ctx, 2, 10, P.outline, 20, 5);
  px(ctx, 4, 9, P.grassDark, 16, 6);
  px(ctx, 6, 6, P.grassDark, 12, 7);
  px(ctx, 8, 4, P.grassDark, 8, 7);
  px(ctx, 5, 8, P.grassMid, 5, 4);
  px(ctx, 12, 6, P.grassMid, 6, 5);
  px(ctx, 7, 6, P.grassLight, 3, 2);
  px(ctx, 14, 8, P.grassLight, 3, 2);
  px(ctx, 10, 10, P.grassLight, 2, 2);
  px(ctx, 8, 9, P.goldLight, 1, 1);
  px(ctx, 16, 11, P.roofRedLight, 1, 1);
  return c;
}

function buildIslandHutSprite(variant = 0) {
  const { c, ctx } = makeCanvas(52, 46);
  const roof = variant === 0 ? '#775033' : '#8d4935';
  const roofLight = variant === 0 ? '#b28752' : '#cf7650';
  const wall = variant === 0 ? '#a8784a' : '#b58b5c';
  const wallLight = variant === 0 ? '#d0a16a' : '#e0bc83';
  px(ctx, 7, 40, 'rgba(0,0,0,0.28)', 38, 4);

  // Raised timber floor and front step.
  px(ctx, 5, 37, P.woodOutline, 42, 5);
  px(ctx, 7, 38, P.woodMid, 38, 2);
  px(ctx, 18, 41, P.woodOutline, 16, 3);
  px(ctx, 20, 42, P.woodLight, 12, 1);

  // Steep thatched roof with visible layered shingles.
  for (let y = 1; y <= 19; y++) {
    const half = Math.min(24, 3 + Math.floor(y * 1.12));
    const left = 26 - half;
    const width = half * 2;
    px(ctx, left - 1, y, P.woodOutline, width + 2, 1);
    px(ctx, left, y + 1, roof, width, 1);
    px(ctx, left + 2, y + 1, roofLight, Math.max(1, width - 5), 1);
    if (y % 4 === 0) px(ctx, left + 4, y + 1, P.woodDark, width - 8, 1);
  }
  px(ctx, 4, 20, P.woodOutline, 44, 3);
  px(ctx, 6, 21, roofLight, 40, 1);

  // Log walls, corner posts, and a small shuttered window.
  px(ctx, 9, 22, P.woodOutline, 34, 16);
  px(ctx, 11, 23, wall, 30, 13);
  for (let y = 25; y < 36; y += 4) {
    px(ctx, 11, y, P.woodDark, 30, 1);
    px(ctx, 13, y + 1, wallLight, 26, 1);
  }
  px(ctx, 10, 22, P.woodLight, 2, 15);
  px(ctx, 40, 22, P.woodDark, 2, 15);
  px(ctx, 15, 25, P.woodOutline, 8, 7);
  px(ctx, 16, 26, '#6ea9b0', 6, 5);
  px(ctx, 18, 26, P.woodLight, 1, 5);
  px(ctx, 16, 28, P.woodLight, 6, 1);

  // Plank door, latch, and short thatch awning.
  px(ctx, 28, 28, P.woodOutline, 9, 10);
  px(ctx, 29, 29, P.woodDark, 7, 8);
  px(ctx, 31, 29, P.woodMid, 1, 7);
  px(ctx, 34, 33, P.goldLight, 1, 1);
  px(ctx, 26, 27, roof, 13, 2);
  px(ctx, 27, 26, roofLight, 11, 1);
  return c;
}

function buildLighthouseSprite(beaconOn = true) {
  const { c, ctx } = makeCanvas(40, 68);
  // Base shadow
  px(ctx, 6, 62, 'rgba(0,0,0,0.3)', 28, 4);
  // Stone foundation
  px(ctx, 8, 52, P.rockOutline, 24, 12);
  px(ctx, 9, 53, P.rockMid, 22, 10);
  px(ctx, 9, 53, P.rockLight, 22, 2);
  // Door
  px(ctx, 16, 54, P.woodOutline, 8, 10);
  px(ctx, 17, 55, P.woodMid, 6, 9);
  px(ctx, 21, 59, P.goldLight, 1, 1);

  // Striped tower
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
  // Small window
  px(ctx, 18, 34, P.outline, 4, 5);
  px(ctx, 19, 35, P.waterShallow, 2, 3);

  // Lantern gallery
  px(ctx, 10, 15, P.rockOutline, 20, 4);
  px(ctx, 11, 16, P.rockDark, 18, 2);
  px(ctx, 13, 8, P.outline, 14, 8);
  px(ctx, 14, 9, beaconOn ? P.goldLight : P.waterHighlight, 12, 6);
  if (beaconOn) {
    px(ctx, 16, 10, '#ffffff', 8, 4);
  }
  // Roof dome
  px(ctx, 12, 5, P.outline, 16, 4);
  px(ctx, 14, 3, P.roofRed, 12, 4);
  px(ctx, 18, 1, P.goldMid, 4, 2);
  return c;
}

function buildHarborHouseSprite() {
  const { c, ctx } = makeCanvas(48, 42);
  px(ctx, 2, 38, 'rgba(0,0,0,0.25)', 44, 3);
  // Walls
  px(ctx, 4, 18, P.outline, 40, 21);
  px(ctx, 5, 19, P.creamMid, 38, 19);
  px(ctx, 5, 19, P.creamDark, 38, 3);
  // Roof
  px(ctx, 2, 6, P.outline, 44, 14);
  px(ctx, 3, 7, P.roofBlue, 42, 12);
  px(ctx, 4, 8, P.roofBlueLight, 40, 4);
  px(ctx, 3, 17, P.roofBlueDark, 42, 2);
  // Door & Windows
  px(ctx, 20, 25, P.woodOutline, 8, 13);
  px(ctx, 21, 26, P.woodMid, 6, 12);
  px(ctx, 9, 24, P.outline, 7, 7);
  px(ctx, 10, 25, P.waterHighlight, 5, 5);
  px(ctx, 32, 24, P.outline, 7, 7);
  px(ctx, 33, 25, P.waterHighlight, 5, 5);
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

function loadAssetImage(path) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Unable to load game asset: ${path}`));
    image.src = new URL(path, import.meta.url).href;
  });
}

export async function createSpriteAtlas() {
  const [boatSprites, sailingShip] = await Promise.all([
    Promise.all(
      [1, 2, 3].map((n) => loadAssetImage(`../../assets/kenney/pirate/dinghy-large-${n}.png`))
    ),
    loadAssetImage('../../assets/kenney/pirate/ship-1.png'),
  ]);
  const roles = ['player', 'fisherman', 'keeper', 'explorer'];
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
      launch: sailingShip,
      shrine: buildIslandShrineSprite(),
      rock: buildRockSprite(),
      barrel: buildBarrelSprite(),
      crate: buildCrateSprite(),
      marketStall: buildMarketStallSprite(),
      fishRack: buildFishRackSprite(),
      sign: buildSignSprite(),
      lantern: buildLanternSprite(true),
      post: buildPostSprite(),
      bench: buildBenchSprite(),
      tree: buildTreeSprite(),
      palm: [buildPalmSprite(0), buildPalmSprite(1)],
      tropicalBush: buildTropicalBushSprite(),
      islandHuts: [buildIslandHutSprite(0), buildIslandHutSprite(1)],
      boat: boatSprites,
      lighthouse: [buildLighthouseSprite(false), buildLighthouseSprite(true)],
      house: buildHarborHouseSprite(),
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

export function drawDetailedBoat(ctx, sprite, x, y, variant, time) {
  const bob = Math.round(Math.sin(time * 1.6 + variant) * 0.75);
  const cushionColors = ['#3b9eb6', '#d69a45', '#78a85d'];

  ctx.save();
  ctx.translate(Math.round(x), Math.round(y + bob));
  ctx.rotate(Math.PI / 2);
  ctx.scale(1.08, 1.08);

  ctx.globalAlpha = 0.3 + Math.sin(time * 2 + variant) * 0.05;
  ctx.strokeStyle = '#c4f1ef';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(0, 0, sprite.width / 2 + 6, sprite.height / 2 + 5, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;

  ctx.drawImage(sprite, -sprite.width / 2, -sprite.height / 2);

  ctx.strokeStyle = '#52331f';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (const oarY of [-7, 7]) {
    ctx.moveTo(-8, oarY);
    ctx.lineTo(-15, oarY);
    ctx.moveTo(8, oarY);
    ctx.lineTo(15, oarY);
  }
  ctx.stroke();

  ctx.strokeStyle = '#e0b878';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (const oarY of [-7, 7]) {
    ctx.moveTo(-8, oarY);
    ctx.lineTo(-15, oarY);
    ctx.moveTo(8, oarY);
    ctx.lineTo(15, oarY);
  }
  ctx.stroke();
  for (const oarY of [-7, 7]) {
    ctx.fillStyle = '#51321e';
    ctx.fillRect(-17, oarY - 2, 4, 4);
    ctx.fillRect(13, oarY - 2, 4, 4);
    ctx.fillStyle = '#d5a467';
    ctx.fillRect(-16, oarY - 1, 2, 2);
    ctx.fillRect(14, oarY - 1, 2, 2);
  }

  for (const seatY of [-8, 6]) {
    ctx.fillStyle = '#583821';
    ctx.fillRect(-7, seatY, 14, 3);
    ctx.fillStyle = '#d7a462';
    ctx.fillRect(-6, seatY, 12, 1);
    ctx.fillRect(-6, seatY + 2, 1, 1);
    ctx.fillRect(5, seatY + 2, 1, 1);
    ctx.fillStyle = cushionColors[variant % cushionColors.length];
    ctx.fillRect(-4, seatY + 1, 8, 1);
  }

  ctx.strokeStyle = '#e0b878';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-8, -14);
  ctx.lineTo(-8, 12);
  ctx.moveTo(8, -14);
  ctx.lineTo(8, 12);
  ctx.stroke();

  ctx.strokeStyle = '#95653c';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (const plankY of [-13, -3, 4, 13]) {
    ctx.moveTo(-3, plankY);
    ctx.lineTo(3, plankY);
  }
  ctx.stroke();

  ctx.fillStyle = '#e7bf6a';
  ctx.fillRect(-2, -18, 4, 2);
  if (variant === 1) {
    ctx.fillStyle = '#53351f';
    ctx.fillRect(-3, 11, 6, 5);
    ctx.fillStyle = '#b9793b';
    ctx.fillRect(-2, 12, 4, 3);
    ctx.fillStyle = '#e1b06b';
    ctx.fillRect(-1, 12, 1, 3);
  } else if (variant === 2) {
    ctx.strokeStyle = '#d8b978';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 13, 2.5, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#4b5960';
    ctx.fillRect(-3, 11, 6, 4);
    ctx.fillStyle = '#70b9bf';
    ctx.fillRect(-2, 11, 4, 2);
  }

  ctx.restore();
  return bob;
}

export function drawHarborLaunch(ctx, sprite, x, y, time, angle = 0) {
  const bob = Math.round(Math.sin(time * 1.4) * 0.75);
  const scale = 0.4;
  const width = sprite.width * scale;
  const height = sprite.height * scale;
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y + bob));
  ctx.rotate(angle);
  ctx.globalAlpha = 0.24 + Math.sin(time * 2.1) * 0.05;
  ctx.strokeStyle = P.waterFoam;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(0, 0, width / 2 + 8, height / 2 + 8, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.drawImage(sprite, -width / 2, -height / 2, width, height);
  ctx.restore();
  return bob;
}
