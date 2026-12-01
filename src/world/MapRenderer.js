import { TILE, TILE_SIZE, isWaterTile, hash2 } from './mapData.js';
import { boatDirectionIndex, drawHarborLaunch } from '../art/sprites.js';

const T = TILE_SIZE;
const FALLBACK = {
  waterDeep: '#2f6fb5', waterShallow: '#4fb0d6', grass: '#5fae3f', dirt: '#b98a54',
  cobble: '#9aa0a8', sand: '#e8d59a', dock: '#a56a3a', bridge: '#a56a3a', stone: '#8a8f99',
};
const NO_SHADOW = new Set(['rack', 'dryingNet', 'shell', 'flowerbed', 'sign', 'post', 'rock']);
const SWAY = new Set(['tree', 'bush']);

export class MapRenderer {
  constructor(map, atlas) {
    this.map = map;
    this.atlas = atlas;
    this.seagulls = [
      { x: 120, y: 80, vx: 14, vy: 4, phase: 0 },
      { x: 460, y: 210, vx: -11, vy: 3, phase: 1.5 },
      { x: 310, y: 390, vx: 12, vy: -3, phase: 3.1 },
    ];
    this.sparkles = [];
    this.smokeTimer = 0;
    this.smokePuffs = [];
    this.clock = 0;

    const W = map.width * T, H = map.height * T;
    this.clouds = [
      { x: 80, y: 120, rx: 90, ry: 38, vx: 5 },
      { x: 380, y: 300, rx: 120, ry: 46, vx: 4 },
      { x: 600, y: 60, rx: 80, ry: 30, vx: 6 },
      { x: 220, y: 440, rx: 100, ry: 40, vx: 4.5 },
    ];
    // Butterflies hover around real flowers on the map
    const flowers = (map.decor || []).filter((d) => d.type === 'flower');
    this.butterflies = [];
    for (let i = 0; i < Math.min(6, flowers.length); i++) {
      const f = flowers[Math.floor((i + 0.5) * flowers.length / 6) % flowers.length];
      this.butterflies.push({
        bx: f.x, by: f.y - 8, phase: i * 1.7,
        color: ['#ffe066', '#ffffff', '#ff9ec0'][i % 3],
      });
    }
    this.worldW = W; this.worldH = H;
  }

  addSparkle(x, y, color = '#ffe066', count = 10) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const speed = 14 + Math.random() * 24;
      this.sparkles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 10,
        life: 0.65 + Math.random() * 0.35,
        maxLife: 1,
        color,
      });
    }
  }

  update(dt) {
    this.clock += dt;
    const worldW = this.worldW, worldH = this.worldH;

    for (const g of this.seagulls) {
      g.x += g.vx * dt; g.y += g.vy * dt; g.phase += dt * 4;
      if (g.x < -30) g.x = worldW + 20;
      if (g.x > worldW + 30) g.x = -20;
      if (g.y < -20) g.y = worldH + 10;
      if (g.y > worldH + 20) g.y = -10;
    }
    for (const c of this.clouds) {
      c.x += c.vx * dt;
      if (c.x - c.rx > worldW) c.x = -c.rx;
    }

    this.smokeTimer += dt;
    if (this.smokeTimer >= 0.45) {
      this.smokeTimer = 0;
      for (const p of this.map.props) {
        if (!p.smoke) continue;
        this.smokePuffs.push({
          x: p.x * T + 34 + (Math.random() * 2 - 1),
          y: p.y * T + p.h * T - 46,
          vy: -9 - Math.random() * 4,
          vx: 3 + Math.random() * 2,
          life: 1.8, maxLife: 1.8, size: 3,
        });
      }
    }
    for (let i = this.smokePuffs.length - 1; i >= 0; i--) {
      const s = this.smokePuffs[i];
      s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
      if (s.life <= 0) this.smokePuffs.splice(i, 1);
    }
    for (let i = this.sparkles.length - 1; i >= 0; i--) {
      const s = this.sparkles[i];
      s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 28 * dt; s.life -= dt;
      if (s.life <= 0) this.sparkles.splice(i, 1);
    }
  }

  // ---------------------------------------------------------------- ground
  renderGround(ctx, camera, time) {
    const waterFrame = Math.floor(time * 2.2) % 4;
    const startCol = Math.max(0, Math.floor(camera.x / T) - 2);
    const endCol = Math.min(this.map.width - 1, Math.ceil((camera.x + camera.viewW) / T) + 2);
    const startRow = Math.max(0, Math.floor(camera.y / T) - 2);
    const endRow = Math.min(this.map.height - 1, Math.ceil((camera.y + camera.viewH) / T) + 2);

    const tileAt = (tx, ty) => {
      if (tx < 0 || ty < 0 || tx >= this.map.width || ty >= this.map.height) return TILE.DEEP_WATER;
      return this.map.tiles[ty][tx];
    };
    const tl = this.atlas.tiles;
    const pick = (arr, i, key) => (arr ? (Array.isArray(arr) ? arr[i % arr.length] : arr) : null) || key;

    // Pass 1: base tiles (+ water glints)
    for (let y = startRow; y <= endRow; y++) {
      for (let x = startCol; x <= endCol; x++) {
        const t = this.map.tiles[y][x];
        const v = this.map.variants[y][x];
        const px = x * T, py = y * T;
        let sprite = null, key = 'grass';

        if (t === TILE.DEEP_WATER) { sprite = tl.waterDeep?.[waterFrame]; key = 'waterDeep'; }
        else if (t === TILE.SHALLOW_WATER) { sprite = tl.waterShallow?.[waterFrame]; key = 'waterShallow'; }
        else if (t === TILE.GRASS) { sprite = tl.grass?.[v]; key = 'grass'; }
        else if (t === TILE.DIRT) { sprite = tl.dirt?.[v]; key = 'dirt'; }
        else if (t === TILE.COBBLE) { sprite = tl.cobble?.[v]; key = 'cobble'; }
        else if (t === TILE.SAND) { sprite = tl.sand?.[v]; key = 'sand'; }
        else if (t === TILE.DOCK) { sprite = tl.dock?.[v % 2]; key = 'dock'; }
        else if (t === TILE.BRIDGE) { sprite = tl.bridge; key = 'bridge'; }
        else if (t === TILE.STONE) { sprite = tl.stone; key = 'stone'; }

        if (sprite) ctx.drawImage(sprite, px, py);
        else { ctx.fillStyle = FALLBACK[key]; ctx.fillRect(px, py, T, T); }

        // Deep navy / turquoise grading + flowing swirl lines (reference-style water)
        if (t === TILE.DEEP_WATER) {
          ctx.fillStyle = 'rgba(8,28,70,0.30)'; ctx.fillRect(px, py, T, T);
          const f = hash2(x, y, 41);
          if (f > 0.35) {
            const wx = px + ((time * 5 + f * 40) % 22) - 4;
            const wy = py + 3 + Math.floor(f * 9) + Math.round(Math.sin(time * 1.2 + f * 9));
            ctx.fillStyle = 'rgba(120,205,225,0.30)';
            ctx.fillRect(wx, wy, 4, 1); ctx.fillRect(wx + 4, wy + 1, 3, 1); ctx.fillRect(wx + 7, wy, 2, 1);
          }
        } else if (t === TILE.SHALLOW_WATER) {
          ctx.fillStyle = 'rgba(30,175,195,0.14)'; ctx.fillRect(px, py, T, T);
        }
        if (t === TILE.DEEP_WATER) {
          const g = hash2(x, y, 21);
          if (g > 0.86 && Math.sin(time * 1.6 + g * 40) > 0.7) {
            ctx.fillStyle = 'rgba(255,255,255,0.7)';
            ctx.fillRect(px + 3 + Math.floor(g * 9), py + 4 + Math.floor(hash2(x, y, 22) * 8), 2, 1);
          }
        } else if (t === TILE.SHALLOW_WATER) {
          const g = hash2(x, y, 23);
          if (g > 0.7) {
            const sx = Math.floor((time * 4 + g * 16) % 20) - 2;
            ctx.fillStyle = 'rgba(255,255,255,0.32)';
            ctx.fillRect(px + Math.max(0, Math.min(12, sx)), py + 3 + Math.floor(g * 10), 3, 1);
          }
        }
      }
    }

    // Pass 2: shorelines (runs after every tile so nothing overpaints the foam)
    const isLand = (t) => !isWaterTile(t) && t !== TILE.DOCK && t !== TILE.BRIDGE;
    for (let y = startRow; y <= endRow; y++) {
      for (let x = startCol; x <= endCol; x++) {
        const t = this.map.tiles[y][x];
        const px = x * T, py = y * T;

        if (isLand(t)) {
          const n = isWaterTile(tileAt(x, y - 1));
          const s = isWaterTile(tileAt(x, y + 1));
          const w = isWaterTile(tileAt(x - 1, y));
          const e = isWaterTile(tileAt(x + 1, y));
          const wave = (time * 0.8 + (x + y) * 0.13) % 1;
          const dist = 2 + Math.round(wave * 4);
          const foamA = (1 - wave) * 0.55;
          const foam = 'rgba(235,252,255,0.75)';
          const rolling = `rgba(235,252,255,${foamA.toFixed(2)})`;

          if (n) {
            ctx.fillStyle = foam; ctx.fillRect(px, py - 2, T, 2);
            ctx.fillStyle = rolling; ctx.fillRect(px, py - dist - 1, T, 1);
            ctx.fillStyle = 'rgba(41,23,13,0.85)'; ctx.fillRect(px, py, T, 1);
            ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(px, py + 1, T, 2);
          }
          if (s) {
            const stone = t === TILE.COBBLE || t === TILE.STONE;
            const sandy = t === TILE.SAND;
            const c = stone ? ['#9aa0a8', '#7b818a', '#4d525a', '#b8bec6']
                    : sandy ? ['#d9bf80', '#c0a468', '#8f7646', '#efdba0']
                    : ['#8a5530', '#6e4426', '#3b2214', '#9a6a3d'];
            ctx.fillStyle = c[0]; ctx.fillRect(px, py + T - 2, T, 2);
            ctx.fillStyle = c[1]; ctx.fillRect(px, py + T, T, 5);
            ctx.fillStyle = c[3]; ctx.fillRect(px, py + T, T, 1);
            ctx.fillStyle = c[2];
            if (stone) {
              // block seams like a harbour wall
              ctx.fillRect(px, py + T + 2, T, 1);
              const o = (x & 1) * 4;
              ctx.fillRect(px + 3 + o, py + T, 1, 2); ctx.fillRect(px + 11 + o, py + T, 1, 2);
              ctx.fillRect(px + 7 - o, py + T + 3, 1, 2); ctx.fillRect(px + 15 - o, py + T + 3, 1, 2);
            } else if ((x & 1) === 0) { ctx.fillRect(px + 3, py + T + 1, 2, 2); }
            ctx.fillStyle = c[2]; ctx.fillRect(px, py + T + 5, T, 1);
            ctx.fillStyle = 'rgba(8,22,36,0.32)'; ctx.fillRect(px, py + T + 6, T, 3);
            ctx.fillStyle = foam; ctx.fillRect(px, py + T + 7, T, 1);
            ctx.fillStyle = rolling; ctx.fillRect(px, py + T + 6 + dist, T, 1);
          }
          if (w) {
            ctx.fillStyle = foam; ctx.fillRect(px - 2, py, 2, T);
            ctx.fillStyle = rolling; ctx.fillRect(px - dist - 1, py, 1, T);
            ctx.fillStyle = 'rgba(41,23,13,0.85)'; ctx.fillRect(px, py, 1, T);
          }
          if (e) {
            ctx.fillStyle = 'rgba(41,23,13,0.85)'; ctx.fillRect(px + T - 1, py, 1, T);
            ctx.fillStyle = foam; ctx.fillRect(px + T, py, 2, T);
            ctx.fillStyle = rolling; ctx.fillRect(px + T + dist, py, 1, T);
          }
        }

        // The bridge rail follows the outside of the full deck, not each tile.
        if (t === TILE.BRIDGE) {
          if (tileAt(x, y - 1) !== TILE.BRIDGE) {
            ctx.fillStyle = '#29170d'; ctx.fillRect(px, py, T, 2);
            ctx.fillStyle = '#c48b50'; ctx.fillRect(px, py + 2, T, 1);
          } else {
            ctx.fillStyle = '#59331b'; ctx.fillRect(px, py, T, 1);
            ctx.fillStyle = '#c48b50'; ctx.fillRect(px, py + 1, T, 1);
          }
          if (tileAt(x, y + 1) !== TILE.BRIDGE) {
            ctx.fillStyle = '#59331b'; ctx.fillRect(px, py + T - 3, T, 1);
            ctx.fillStyle = '#29170d'; ctx.fillRect(px, py + T - 2, T, 2);
          }
        }

        // Dock plank seams and the water shadow under both wooden surfaces.
        if (t === TILE.DOCK || t === TILE.BRIDGE) {
          if (t === TILE.DOCK) {
            ctx.fillStyle = 'rgba(41,23,13,0.35)';
            ctx.fillRect(px, py + 7, T, 1);
            ctx.fillRect(px, py + 15, T, 1);
          }
          if (isWaterTile(tileAt(x, y + 1))) {
            ctx.fillStyle = 'rgba(8,22,36,0.42)';
            ctx.fillRect(px, py + T, T, 4);
            if (x % (t === TILE.BRIDGE ? 3 : 2) === 0) {
              ctx.fillStyle = '#29170d'; ctx.fillRect(px + 2, py + T - 1, 4, 5);
              ctx.fillStyle = '#59331b'; ctx.fillRect(px + 3, py + T, 2, 3);
              ctx.fillStyle = 'rgba(235,252,255,0.6)'; ctx.fillRect(px + 1, py + T + 4, 6, 1);
            }
          }
        }
      }
    }

    // Ground decoration (tufts, flowers, tall grass, pebbles)
    for (const d of this.map.decor || []) {
      if (d.x < camera.x - 16 || d.x > camera.x + camera.viewW + 16 ||
          d.y < camera.y - 16 || d.y > camera.y + camera.viewH + 16) continue;
      this.drawDecor(ctx, d, time);
    }

    // Fishing spot ripples (two staggered rings)
    for (const spot of this.map.fishingSpots) {
      const rx = spot.x * T;
      const ry = spot.y * T + (spot.dir === 'down' ? 12 : 4);
      for (let k = 0; k < 2; k++) {
        const ph = (time * 0.7 + k * 0.5) % 1;
        ctx.strokeStyle = `rgba(200,245,252,${(0.8 * (1 - ph)).toFixed(2)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(rx, ry, 2 + ph * 6, (2 + ph * 6) * 0.5, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  drawDecor(ctx, d, time) {
    const x = Math.round(d.x), y = Math.round(d.y);
    if (d.type === 'tuft') {
      ctx.fillStyle = '#3f8a35';
      ctx.fillRect(x, y - 3, 1, 3); ctx.fillRect(x - 2, y - 2, 1, 2); ctx.fillRect(x + 2, y - 2, 1, 2);
      ctx.fillStyle = '#8bd14f'; ctx.fillRect(x, y - 4, 1, 1);
    } else if (d.type === 'flower') {
      const sx = Math.round(Math.sin(time * 2 + d.x * 0.2) * 0.7);
      ctx.fillStyle = '#3f8a35'; ctx.fillRect(x, y - 2, 1, 3);
      ctx.fillStyle = d.color;
      ctx.fillRect(x - 1 + sx, y - 4, 3, 1); ctx.fillRect(x + sx, y - 5, 1, 3);
      ctx.fillStyle = '#fff4a8'; ctx.fillRect(x + sx, y - 4, 1, 1);
    } else if (d.type === 'tallGrass') {
      const sway = Math.round(Math.sin(time * 2.2 + d.x * 0.35 + d.y * 0.2));
      const blades = [[-5, 6], [-2, 8], [1, 7], [4, 6]];
      blades.forEach(([bx, h], i) => {
        ctx.fillStyle = i % 2 ? '#3f9a3f' : '#2f7a34';
        ctx.fillRect(x + bx, y - h, 2, h);
        ctx.fillStyle = '#9bdc5a';
        ctx.fillRect(x + bx + sway, y - h - 1, 2, 1);
      });
    } else if (d.type === 'pebble') {
      ctx.fillStyle = '#c9b27a'; ctx.fillRect(x, y, 2, 1);
      ctx.fillStyle = '#a8935a'; ctx.fillRect(x + 1, y + 1, 1, 1);
    }
  }

  // ------------------------------------------------- procedural fallback props
  drawProcedural(ctx, p, px, py, pw, ph, time) {
    const base = py + ph;
    if (p.type === 'fence') {
      const oy = base - 13;
      ctx.fillStyle = '#8a5a33'; ctx.fillRect(px, oy + 4, T, 2); ctx.fillRect(px, oy + 8, T, 2);
      ctx.fillStyle = '#5a3a1f'; ctx.fillRect(px + 1, oy, 3, 13); ctx.fillRect(px + 12, oy, 3, 13);
      ctx.fillStyle = '#b9814a'; ctx.fillRect(px + 1, oy, 3, 1); ctx.fillRect(px + 12, oy, 3, 1);
      return true;
    }
    if (p.type === 'messageBottle') {
      const bob = Math.round(Math.sin(time * 3 + px) * 1.5);
      ctx.fillStyle = 'rgba(14,34,42,0.35)';
      ctx.fillRect(px + 3, base - 3, 9, 2);
      ctx.fillStyle = '#2a6d67';
      ctx.fillRect(px + 5, base - 12 + bob, 5, 9);
      ctx.fillStyle = '#9be2c6';
      ctx.fillRect(px + 6, base - 11 + bob, 2, 6);
      ctx.fillStyle = '#ead4a5';
      ctx.fillRect(px + 6, base - 15 + bob, 3, 3);
      ctx.fillStyle = '#fff2a8';
      ctx.fillRect(px + 10, base - 14 + bob, 2, 2);
      return true;
    }
    if (p.type === 'well') {
      const ox = px, oy = base - 26;
      ctx.fillStyle = '#6b4423'; ctx.fillRect(ox + 2, oy + 4, 2, 14); ctx.fillRect(ox + 21, oy + 4, 2, 14);
      ctx.fillStyle = '#c0504d'; ctx.fillRect(ox, oy + 2, 25, 3); ctx.fillRect(ox + 3, oy, 19, 2); ctx.fillRect(ox + 7, oy - 2, 11, 2);
      ctx.fillStyle = '#8a3a38'; ctx.fillRect(ox, oy + 5, 25, 1);
      ctx.fillStyle = '#29170d'; ctx.fillRect(ox, oy + 14, 25, 12);
      ctx.fillStyle = '#9aa0a8'; ctx.fillRect(ox + 1, oy + 15, 23, 10);
      ctx.fillStyle = '#c7ccd4'; ctx.fillRect(ox + 1, oy + 15, 23, 2);
      ctx.fillStyle = '#2d5f9a'; ctx.fillRect(ox + 4, oy + 17, 17, 4);
      const g = Math.floor(time * 2) % 2;
      ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fillRect(ox + 8 + g * 4, oy + 18, 3, 1);
      return true;
    }
    if (p.type === 'rack') {
      const w = Math.round(p.w * T), oy = base - 22;
      ctx.fillStyle = '#5a3a1f'; ctx.fillRect(px, oy, 3, 22); ctx.fillRect(px + w - 3, oy, 3, 22);
      ctx.fillStyle = '#8a5a33'; ctx.fillRect(px - 1, oy + 2, w + 2, 2);
      const sw = Math.round(Math.sin(time * 1.5 + px) * 0.6);
      for (let i = 0; i < 4; i++) {
        const fx = px + 5 + i * Math.floor((w - 10) / 3) + sw;
        ctx.fillStyle = '#d7e3ea'; ctx.fillRect(fx, oy + 4, 3, 7);
        ctx.fillStyle = '#9fb4c2'; ctx.fillRect(fx, oy + 8, 3, 3);
        ctx.fillStyle = '#e07a5f'; ctx.fillRect(fx + 1, oy + 5, 1, 1);
      }
      return true;
    }
    if (p.type === 'flowerbed') {
      const w = Math.round(p.w * T), h = Math.round(p.h * T);
      ctx.fillStyle = '#5a3720'; ctx.fillRect(px, py, w, h);
      ctx.fillStyle = '#7a4a2a'; ctx.fillRect(px, py, w, 2);
      const cols = ['#ff7a90', '#ffe066', '#ffffff', '#d99bff'];
      for (let i = 0; i < 6; i++) {
        const fx = px + 2 + Math.floor(hash2(i, p.seed || 0, 31) * (w - 5));
        const fy = py + 4 + Math.floor(hash2(i, p.seed || 0, 32) * (h - 7));
        const sw = Math.round(Math.sin(time * 2 + i) * 0.6);
        ctx.fillStyle = '#3f8a35'; ctx.fillRect(fx, fy, 1, 3);
        ctx.fillStyle = cols[i % 4]; ctx.fillRect(fx - 1 + sw, fy - 2, 3, 2);
        ctx.fillStyle = '#fff4a8'; ctx.fillRect(fx + sw, fy - 1, 1, 1);
      }
      return true;
    }
    return false;
  }

  // -------------------------------------------------------- sorted entities
  renderSortedEntities(ctx, time, extraEntities = []) {
    const palmFrame = Math.floor(time * 1.4) % 2;
    const boatFrame = Math.floor(time * 2.0) % 2;
    const beaconFrame = Math.floor(time * 1.5) % 2;
    const list = [];

    // Soft contact shadows under everything first
    ctx.fillStyle = 'rgba(15,35,20,0.24)';
    for (const p of this.map.props) {
      if (p.hidden) continue;
      if (NO_SHADOW.has(p.type)) continue;
      const cx = Math.round(p.x * T + (p.w * T) / 2);
      const cy = Math.round((p.y + p.h) * T) - 1;
      const big = p.type === 'tree' || p.type === 'lighthouse' || p.type.startsWith('cottage') || p.type === 'boathouse';
      const rx = Math.round(p.w * T * (big ? 0.55 : 0.42));
      ctx.beginPath();
      ctx.ellipse(cx + (big ? 3 : 0), cy, rx, Math.max(2, rx * 0.3), 0, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const p of this.map.props) {
      if (p.hidden) continue;
      const px = Math.round(p.x * T);
      const py = Math.round(p.y * T);
      const pw = p.w * T;
      const ph = p.h * T;

      let sprite = this.atlas.props[p.type];
      if (p.type === 'palm') sprite = this.atlas.props.palm?.[palmFrame];
      if (p.type === 'lighthouse') sprite = this.atlas.props.lighthouse?.[beaconFrame];
      if (p.type === 'shipwreck') sprite = this.atlas.props.shipwreck?.[boatFrame];

      if (!sprite) {
        if (p.type === 'flowerbed') {
          // flat on the ground: draw in the sorted list but sort behind characters
          list.push({ sortY: py, draw: () => this.drawProcedural(ctx, p, px, py, pw, ph, time) });
        } else {
          list.push({ sortY: py + ph, draw: () => this.drawProcedural(ctx, p, px, py, pw, ph, time) });
        }
        continue;
      }

      list.push({
        sortY: py + ph,
        draw: () => {
          const top = py + ph - sprite.height;
          if (SWAY.has(p.type)) {
            // Wind sway: the leafy upper part leans by a pixel, trunk stays put
            const cut = Math.floor(sprite.height * 0.5);
            const sx = Math.round(Math.sin(time * 1.3 + px * 0.37) * 0.9);
            ctx.drawImage(sprite, 0, 0, sprite.width, cut, px + sx, top, sprite.width, cut);
            ctx.drawImage(sprite, 0, cut, sprite.width, sprite.height - cut, px, top + cut, sprite.width, sprite.height - cut);
          } else {
            ctx.drawImage(sprite, px, top);
          }
          if (p.type === 'lantern') {
            const pulse = 0.18 + Math.sin(time * 4 + px) * 0.05;
            ctx.fillStyle = `rgba(255, 224, 102, ${pulse.toFixed(2)})`;
            ctx.beginPath(); ctx.arc(px + 8, py + ph - 14, 12, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = `rgba(255, 240, 170, ${(pulse * 1.4).toFixed(2)})`;
            ctx.beginPath(); ctx.arc(px + 8, py + ph - 14, 6, 0, Math.PI * 2); ctx.fill();
          }
          if (p.type === 'lighthouse' && beaconFrame === 1) {
            ctx.fillStyle = 'rgba(255, 240, 140, 0.24)';
            ctx.beginPath(); ctx.arc(px + 20, py + ph - 56, 20, 0, Math.PI * 2); ctx.fill();
          }
        },
      });
    }

    for (const b of this.map.boats) {
      if (b.hidden) continue;
      if (b.rideable && this.atlas.props.launchDirections) {
        list.push({
          sortY: Math.round(b.y * T) + 14,
          draw: () => {
            drawHarborLaunch(ctx, this.atlas.props.launchDirections, b.x * T, b.y * T,
              time, b.rotation || 0, b.visualScale ?? 1);
          },
        });
        continue;
      }
      const bx = Math.round(b.x * T);
      const isTrawler = b.kind === 'trawler';
      const isSailboat = b.kind === 'sailboat';
      const sailScale = b.visualScale ?? 0.75;
      const waterScale = sailScale / 0.75;
      const bob = Math.round(b.bob ?? Math.sin(time * 1.7 + b.x * 0.8) * 1.2);
      const by = Math.round(b.y * T) + bob;
      const direction = isSailboat ? boatDirectionIndex(b.rotation || 0) : 0;
      const sprite = isTrawler
        ? this.atlas.props.trawler[boatFrame]
        : isSailboat
          ? this.atlas.props.sailboatDirections[boatFrame][direction]
          : this.atlas.props.boat[boatFrame];
      list.push({
        sortY: Math.round(b.y * T) + 16,
        draw: () => {
          // Hull shadow + wake ring on the water
          ctx.fillStyle = 'rgba(8,22,36,0.28)';
          ctx.beginPath();
          const boatAngle = isSailboat ? direction * Math.PI / 4 : 0;
          // Top-down hull and its water contact share the same center and angle.
          const waterlineX = bx;
          const waterlineY = isSailboat ? by : by + Math.floor(sprite.height / 2) - 1;
          ctx.ellipse(waterlineX, waterlineY, isSailboat ? 11 * waterScale : sprite.width * 0.42, isSailboat ? 17 * waterScale : 3, boatAngle, 0, Math.PI * 2);
          ctx.fill();
          const ph = (time * 0.6 + b.x) % 1;
          const rippleAlpha = isSailboat ? Math.min(0.4, 0.12 + (b.speed || 0) * 0.055) : 0.5;
          ctx.strokeStyle = `rgba(235,252,255,${(rippleAlpha * (1 - ph)).toFixed(2)})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.ellipse(waterlineX, waterlineY, isSailboat ? (12 + ph * 2) * waterScale : sprite.width * (0.45 + ph * 0.12), isSailboat ? (18 + ph * 2) * waterScale : 3 + ph * 2, boatAngle, 0, Math.PI * 2);
          ctx.stroke();
          if (isSailboat) {
            ctx.save();
            ctx.translate(bx, by);
            ctx.scale(sailScale, sailScale);
            ctx.drawImage(sprite, -sprite.width / 2, -sprite.height / 2);
            ctx.restore();
          } else {
            ctx.drawImage(sprite, bx - Math.floor(sprite.width / 2), by - Math.floor(sprite.height / 2));
          }
        },
      });
    }

    for (const e of extraEntities) list.push(e);
    list.sort((a, b) => a.sortY - b.sortY);
    for (const item of list) item.draw(ctx);
  }

  // --------------------------------------------------------------- overlay
  renderOverlay(ctx, time) {
    // Drifting cloud shadows
    ctx.fillStyle = 'rgba(12,30,60,0.07)';
    for (const c of this.clouds) {
      ctx.beginPath(); ctx.ellipse(c.x, c.y, c.rx, c.ry, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(c.x + c.rx * 0.5, c.y - c.ry * 0.3, c.rx * 0.6, c.ry * 0.7, 0, 0, Math.PI * 2); ctx.fill();
    }

    // Chimney smoke
    for (const s of this.smokePuffs) {
      ctx.globalAlpha = Math.max(0, (s.life / s.maxLife) * 0.65);
      ctx.fillStyle = s.life > s.maxLife * 0.5 ? '#dce8f2' : '#9eb4c9';
      const sz = s.size + Math.floor((1 - s.life / s.maxLife) * 3);
      ctx.fillRect(Math.round(s.x), Math.round(s.y), sz, sz);
    }
    ctx.globalAlpha = 1;

    // Butterflies
    for (const b of this.butterflies) {
      const t = time * 0.9 + b.phase;
      const x = Math.round(b.bx + Math.sin(t) * 18 + Math.sin(t * 2.7) * 4);
      const y = Math.round(b.by + Math.cos(t * 0.8) * 10 + Math.sin(t * 5) * 1.5);
      const flap = Math.floor(time * 8 + b.phase) % 2;
      ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(x, y + 12, 3, 1);
      ctx.fillStyle = b.color;
      if (flap) { ctx.fillRect(x - 2, y - 1, 2, 2); ctx.fillRect(x + 1, y - 1, 2, 2); }
      else { ctx.fillRect(x - 1, y - 2, 1, 3); ctx.fillRect(x + 1, y - 2, 1, 3); }
      ctx.fillStyle = '#29170d'; ctx.fillRect(x, y - 1, 1, 2);
    }

    // Seagulls
    const gullSprite = this.atlas.props.seagull[Math.floor(time * 5) % 2];
    for (const g of this.seagulls) {
      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      ctx.fillRect(Math.round(g.x + 2), Math.round(g.y + 18), 8, 2);
      ctx.drawImage(gullSprite, Math.round(g.x), Math.round(g.y));
    }

    // Sparkles
    for (const s of this.sparkles) {
      ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
      ctx.fillStyle = s.color;
      ctx.fillRect(Math.round(s.x), Math.round(s.y), 2, 2);
    }
    ctx.globalAlpha = 1;
  }

  /** Call AFTER restoring the camera transform, with the canvas' logical width/height. */
  renderScreenFX(ctx, w, h) {
    if (!this._vig || this._vigW !== w || this._vigH !== h) {
      const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.45, w / 2, h / 2, Math.max(w, h) * 0.78);
      g.addColorStop(0, 'rgba(10,20,40,0)');
      g.addColorStop(1, 'rgba(10,20,40,0.3)');
      this._vig = g; this._vigW = w; this._vigH = h;
    }
    ctx.fillStyle = 'rgba(255,214,150,0.045)'; // warm sunny tint
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = this._vig;
    ctx.fillRect(0, 0, w, h);
  }
}
