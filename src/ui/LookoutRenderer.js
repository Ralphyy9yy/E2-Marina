// Hand-drawn pixel panoramas from the lighthouse balcony. Coordinates are
// intentionally small so the canvas stays sharp when the modal scales it up.
const W = 320;
const H = 160;

function rect(ctx, color, x, y, w, h) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function polygon(ctx, color, points) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const point of points.slice(1)) ctx.lineTo(...point);
  ctx.closePath();
  ctx.fill();
}

function cloud(ctx, x, y, scale = 1) {
  const s = scale;
  rect(ctx, '#d4edf0', x, y + 5 * s, 35 * s, 5 * s);
  rect(ctx, '#f8f2dc', x + 5 * s, y + 2 * s, 26 * s, 6 * s);
  rect(ctx, '#fff8e7', x + 11 * s, y, 15 * s, 4 * s);
}

function palm(ctx, x, ground, scale = 1) {
  const s = scale;
  const trunk = Math.round(18 * s);
  rect(ctx, '#533522', x, ground - trunk, Math.max(2, Math.round(3 * s)), trunk);
  rect(ctx, '#a16e3c', x + s, ground - trunk + 3 * s, Math.max(1, Math.round(s)), trunk - 5 * s);
  const crown = ground - trunk;
  polygon(ctx, '#234d32', [[x + s, crown], [x - 14 * s, crown - 7 * s], [x - 19 * s, crown], [x - 13 * s, crown - 3 * s], [x - 9 * s, crown + 4 * s]]);
  polygon(ctx, '#347a40', [[x + s, crown - 2 * s], [x + 12 * s, crown - 10 * s], [x + 18 * s, crown - 7 * s], [x + 12 * s, crown - 6 * s], [x + 18 * s, crown + 1 * s]]);
  polygon(ctx, '#67a54b', [[x + s, crown - 2 * s], [x - 5 * s, crown - 13 * s], [x + 1 * s, crown - 17 * s], [x + 6 * s, crown - 10 * s], [x + 9 * s, crown - 3 * s]]);
  rect(ctx, '#8abd5d', x - 5 * s, crown - 11 * s, 6 * s, 2 * s);
}

function cottage(ctx, x, ground, scale = 1, roof = '#a34f3c') {
  const s = scale;
  rect(ctx, '#52372b', x, ground - 20 * s, 29 * s, 20 * s);
  rect(ctx, '#ead9b3', x + 2 * s, ground - 18 * s, 25 * s, 17 * s);
  polygon(ctx, '#422c27', [[x - 3 * s, ground - 19 * s], [x + 14 * s, ground - 31 * s], [x + 32 * s, ground - 19 * s]]);
  polygon(ctx, roof, [[x, ground - 20 * s], [x + 14 * s, ground - 28 * s], [x + 29 * s, ground - 20 * s]]);
  rect(ctx, '#fff0c9', x + 4 * s, ground - 12 * s, 5 * s, 5 * s);
  rect(ctx, '#3d6875', x + 5 * s, ground - 11 * s, 3 * s, 3 * s);
  rect(ctx, '#593925', x + 19 * s, ground - 10 * s, 6 * s, 10 * s);
}

function sailboat(ctx, x, y, scale = 1) {
  const s = scale;
  polygon(ctx, '#342b25', [[x, y], [x + 32 * s, y], [x + 26 * s, y + 6 * s], [x + 7 * s, y + 6 * s]]);
  rect(ctx, '#a8703c', x + 5 * s, y + s, 23 * s, 3 * s);
  rect(ctx, '#533522', x + 17 * s, y - 22 * s, Math.max(1, s), 23 * s);
  polygon(ctx, '#f4e9c7', [[x + 18 * s, y - 21 * s], [x + 29 * s, y - 3 * s], [x + 18 * s, y - 3 * s]]);
  rect(ctx, '#b64f3f', x + 18 * s, y - 21 * s, 2 * s, 3 * s);
  rect(ctx, '#a5d9df', x - 3 * s, y + 8 * s, 13 * s, s);
}

function baseScene(ctx, direction) {
  rect(ctx, '#4a9bc6', 0, 0, W, 75);
  rect(ctx, '#68bbd7', 0, 22, W, 39);
  rect(ctx, '#8bcdd8', 0, 61, W, 15);
  rect(ctx, '#c8d8c9', 0, 75, W, 3);
  const sunX = [245, 43, 266, 75][direction];
  rect(ctx, '#ffe3a0', sunX, 18, 12, 12);
  rect(ctx, '#fff0bc', sunX + 2, 20, 8, 8);
  cloud(ctx, 18 + direction * 9, 28, 0.9);
  cloud(ctx, 152 - direction * 12, 16, 0.7);
  cloud(ctx, 270 - direction * 22, 38, 0.6);
  rect(ctx, '#1e648c', 0, 78, W, H - 78);
  rect(ctx, '#297b9f', 0, 83, W, 16);
  rect(ctx, '#215f82', 0, 111, W, 49);
  for (let y = 83; y < 147; y += 7) {
    for (let x = (y * 11 + direction * 17) % 31 - 20; x < W; x += 31) {
      const length = 4 + ((x + y * 3) & 7);
      rect(ctx, y < 108 ? '#87c6cc' : '#5da6b8', x, y, length, 1);
      if ((x + y) % 3 === 0) rect(ctx, '#3785a3', x + 4, y + 2, 7, 1);
    }
  }
}

function north(ctx) {
  polygon(ctx, '#557d76', [[77, 78], [84, 73], [95, 70], [108, 72], [120, 78]]);
  polygon(ctx, '#5c9462', [[85, 77], [94, 71], [108, 73], [116, 78]]);
  rect(ctx, '#d5c69c', 76, 78, 45, 2);
  polygon(ctx, '#385d65', [[244, 77], [251, 72], [258, 75], [267, 78]]);
  sailboat(ctx, 186, 104, 0.65);
  for (const [x, y] of [[34, 58], [41, 62], [271, 52]]) {
    rect(ctx, '#f5f0df', x, y, 4, 1);
    rect(ctx, '#f5f0df', x + 5, y + 1, 4, 1);
  }
}

function east(ctx) {
  polygon(ctx, '#3b695e', [[82, 94], [103, 86], [130, 83], [153, 76], [188, 79], [214, 73], [248, 77], [277, 70], [320, 75], [320, 110], [82, 110]]);
  polygon(ctx, '#5b974d', [[94, 91], [128, 84], [155, 79], [187, 82], [216, 77], [247, 80], [278, 74], [320, 78], [320, 101], [94, 101]]);
  polygon(ctx, '#ddc48a', [[82, 98], [115, 101], [142, 98], [171, 103], [200, 100], [235, 105], [269, 100], [320, 104], [320, 116], [268, 112], [224, 118], [185, 110], [145, 115], [111, 107], [82, 106]]);
  for (const [x, y, s] of [[127, 83, 0.55], [163, 77, 0.72], [228, 74, 0.75], [287, 72, 0.85]]) palm(ctx, x, y + 15, s);
  cottage(ctx, 180, 97, 0.68, '#b35642');
  cottage(ctx, 246, 98, 0.73, '#b89044');
  rect(ctx, '#6b5036', 302, 63, 3, 28);
  rect(ctx, '#ffdb77', 300, 60, 7, 4);
  rect(ctx, '#f6e6ab', 298, 58, 11, 2);
  sailboat(ctx, 34, 124, 0.55);
  for (let x = 97; x < 320; x += 22) rect(ctx, '#e9e0c0', x, 110 + (x % 4), 10, 1);
}

function south(ctx) {
  polygon(ctx, '#59864d', [[0, 78], [23, 76], [48, 80], [73, 77], [97, 82], [119, 83], [119, 106], [0, 106]]);
  polygon(ctx, '#d9c18d', [[0, 100], [32, 98], [58, 103], [86, 100], [119, 106], [132, 120], [105, 124], [72, 114], [35, 115], [0, 109]]);
  palm(ctx, 28, 95, 0.8);
  palm(ctx, 92, 101, 0.65);
  rect(ctx, '#513725', 67, 103, 8, 43);
  polygon(ctx, '#a56d3f', [[49, 103], [99, 105], [153, 138], [137, 141], [91, 117], [51, 111]]);
  rect(ctx, '#4d321f', 99, 121, 5, 25);
  rect(ctx, '#d1a06b', 55, 105, 41, 2);
  sailboat(ctx, 180, 122, 0.82);
  rect(ctx, '#553e2d', 279, 108, 3, 25);
  rect(ctx, '#503421', 270, 132, 25, 3);
  rect(ctx, '#8e6038', 273, 130, 20, 2);
}

function west(ctx) {
  polygon(ctx, '#4b7a52', [[0, 74], [31, 69], [70, 73], [113, 67], [149, 73], [189, 70], [227, 79], [268, 78], [295, 89], [320, 92], [320, 110], [0, 110]]);
  polygon(ctx, '#6ba052', [[0, 76], [30, 72], [70, 76], [112, 70], [149, 76], [188, 73], [226, 82], [268, 81], [295, 92], [320, 95], [320, 103], [0, 101]]);
  polygon(ctx, '#cbb788', [[0, 99], [50, 100], [97, 101], [145, 99], [195, 105], [247, 109], [292, 107], [320, 111], [320, 121], [281, 117], [229, 119], [183, 112], [129, 108], [78, 110], [30, 106], [0, 108]]);
  cottage(ctx, 48, 97, 0.82, '#a95944');
  cottage(ctx, 113, 100, 0.87, '#b89555');
  cottage(ctx, 181, 105, 0.7, '#696869');
  palm(ctx, 15, 92, 0.65);
  palm(ctx, 263, 107, 0.72);
  rect(ctx, '#6c4930', 126, 108, 6, 32);
  polygon(ctx, '#a46b3b', [[108, 105], [154, 108], [184, 131], [170, 134], [144, 118], [111, 113]]);
  sailboat(ctx, 258, 131, 0.55);
}

function balcony(ctx) {
  // The foreground rail establishes the height of the lighthouse viewpoint.
  rect(ctx, '#302d30', 0, 150, W, 10);
  rect(ctx, '#777779', 0, 149, W, 5);
  rect(ctx, '#b7b5a9', 0, 149, W, 2);
  for (const x of [18, 104, 214, 301]) {
    rect(ctx, '#302d30', x, 141, 7, 19);
    rect(ctx, '#8a8885', x + 1, 141, 4, 13);
    rect(ctx, '#c5c3b3', x + 1, 141, 3, 2);
  }
}

export function drawLookoutScene(ctx, direction) {
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, W, H);
  baseScene(ctx, direction);
  [north, east, south, west][direction](ctx);
  balcony(ctx);
}
