import { TILE, TILE_SIZE } from './mapData.js';
import { drawDetailedBoat, drawHarborLaunch } from '../art/sprites.js';
import { PALETTE as P } from '../art/palette.js';

function isNaturalShore(tile) {
  return tile === TILE.GRASS || tile === TILE.SAND || tile === TILE.STONE;
}

function drawShoreFoam(ctx, map, x, y, time) {
  const tileX = x * TILE_SIZE;
  const tileY = y * TILE_SIZE;
  const phase = Math.floor(time * 5);
  const isShore = (tx, ty) =>
    ty >= 0 &&
    ty < map.height &&
    tx >= 0 &&
    tx < map.width &&
    isNaturalShore(map.tiles[ty][tx]);

  ctx.globalAlpha = 0.78;
  ctx.fillStyle = P.waterFoam;
  if (isShore(x, y - 1)) {
    ctx.fillRect(tileX + ((x * 5 + y * 3 + phase) % 12) + 1, tileY, 3, 1);
    ctx.fillRect(tileX + ((x * 7 + y + phase + 4) % 14), tileY + 1, 2, 1);
  }
  if (isShore(x, y + 1)) {
    ctx.fillRect(tileX + ((x * 3 + y * 5 + phase + 5) % 12) + 1, tileY + 15, 3, 1);
    ctx.fillRect(tileX + ((x * 7 + y * 2 + phase) % 14), tileY + 14, 2, 1);
  }
  if (isShore(x - 1, y)) {
    ctx.fillRect(tileX, tileY + ((x * 3 + y * 5 + phase) % 12) + 1, 1, 3);
  }
  if (isShore(x + 1, y)) {
    ctx.fillRect(tileX + 15, tileY + ((x * 5 + y * 3 + phase + 4) % 12) + 1, 1, 3);
  }
  ctx.globalAlpha = 1;
}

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
  }

  addSparkle(x, y, color = '#ffe066', count = 10) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const speed = 14 + Math.random() * 24;
      this.sparkles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 10,
        life: 0.65 + Math.random() * 0.35,
        maxLife: 1,
        color,
      });
    }
  }

  update(dt) {
    const worldW = this.map.width * TILE_SIZE;
    const worldH = this.map.height * TILE_SIZE;
    for (const g of this.seagulls) {
      g.x += g.vx * dt;
      g.y += g.vy * dt;
      g.phase += dt * 4;
      if (g.x < -30) g.x = worldW + 20;
      if (g.x > worldW + 30) g.x = -20;
      if (g.y < -20) g.y = worldH + 10;
      if (g.y > worldH + 20) g.y = -10;
    }

    for (let i = this.sparkles.length - 1; i >= 0; i--) {
      const s = this.sparkles[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 28 * dt;
      s.life -= dt;
      if (s.life <= 0) {
        this.sparkles.splice(i, 1);
      }
    }
  }

  renderGround(ctx, camera, time) {
    const waterFrame = Math.floor(time * 2.2) % 4;
    const startCol = Math.max(0, Math.floor(camera.x / TILE_SIZE) - 1);
    const endCol = Math.min(
      this.map.width - 1,
      Math.ceil((camera.x + camera.viewW) / TILE_SIZE) + 1
    );
    const startRow = Math.max(0, Math.floor(camera.y / TILE_SIZE) - 1);
    const endRow = Math.min(
      this.map.height - 1,
      Math.ceil((camera.y + camera.viewH) / TILE_SIZE) + 1
    );

    for (let y = startRow; y <= endRow; y++) {
      for (let x = startCol; x <= endCol; x++) {
        const t = this.map.tiles[y][x];
        const v = this.map.variants[y][x];
        let sprite = null;

        const tileWaterFrame = (waterFrame + (x * 3 + y * 5) % 4) % 4;
        if (t === TILE.DEEP_WATER) sprite = this.atlas.tiles.waterDeep[tileWaterFrame];
        else if (t === TILE.SHALLOW_WATER) sprite = this.atlas.tiles.waterShallow[tileWaterFrame];
        else if (t === TILE.GRASS) sprite = this.atlas.tiles.grass[v];
        else if (t === TILE.DIRT) sprite = this.atlas.tiles.dirt[v];
        else if (t === TILE.SAND) sprite = this.atlas.tiles.sand[v];
        else if (t === TILE.COBBLE) sprite = this.atlas.tiles.cobble[v];
        else if (t === TILE.DOCK) sprite = this.atlas.tiles.dock[v % 2];
        else if (t === TILE.BRIDGE) sprite = this.atlas.tiles.bridge;
        else if (t === TILE.STONE) sprite = this.atlas.tiles.stone;

        if (sprite) {
          ctx.drawImage(sprite, x * TILE_SIZE, y * TILE_SIZE);
        }

        if (t === TILE.SHALLOW_WATER) {
          drawShoreFoam(ctx, this.map, x, y, time);
        }

        // Subtle dock shadow on water below dock edge
        if (
          (t === TILE.DOCK || t === TILE.BRIDGE) &&
          y + 1 < this.map.height &&
          (this.map.tiles[y + 1][x] === TILE.DEEP_WATER ||
            this.map.tiles[y + 1][x] === TILE.SHALLOW_WATER)
        ) {
          ctx.fillStyle = 'rgba(8, 22, 36, 0.38)';
          ctx.fillRect(x * TILE_SIZE, (y + 1) * TILE_SIZE, TILE_SIZE, 3);
        }
      }
    }

    // Fishing spot ripples
    for (const spot of this.map.fishingSpots) {
      const rx = spot.x * TILE_SIZE;
      const ry = spot.y * TILE_SIZE + (spot.dir === 'down' ? 12 : 4);
      const r = 3 + ((time * 2) % 4);
      ctx.strokeStyle = 'rgba(182, 240, 247, 0.7)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(rx, ry, r, r * 0.55, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  /**
   * Collect all Y-sorted renderables (props, boats, NPCs, treasures, player).
   */
  renderSortedEntities(ctx, time, extraEntities = []) {
    const palmFrame = Math.floor(time * 1.4) % 2;
    const beaconFrame = Math.floor(time * 1.5) % 2;

    const list = [];

    for (const p of this.map.props) {
      const px = Math.round(p.x * TILE_SIZE);
      const py = Math.round(p.y * TILE_SIZE);
      const pw = p.w * TILE_SIZE;
      const ph = p.h * TILE_SIZE;

      let sprite = this.atlas.props[p.type];
      if (p.type === 'palm') sprite = this.atlas.props.palm[palmFrame];
      if (p.type === 'lighthouse') sprite = this.atlas.props.lighthouse[beaconFrame];
      if (p.type === 'islandHut') sprite = this.atlas.props.islandHuts[p.variant || 0];

      if (!sprite) continue;

      list.push({
        sortY: py + ph,
        draw: () => {
          ctx.drawImage(sprite, px, py + ph - sprite.height);
          if (p.type === 'lantern') {
            const pulse = 0.18 + Math.sin(time * 4 + px) * 0.05;
            ctx.fillStyle = `rgba(255, 224, 102, ${pulse.toFixed(2)})`;
            ctx.beginPath();
            ctx.arc(px + 8, py + ph - 14, 12, 0, Math.PI * 2);
            ctx.fill();
          }
          if (p.type === 'lighthouse' && beaconFrame === 1) {
            ctx.fillStyle = 'rgba(255, 240, 140, 0.22)';
            ctx.beginPath();
            ctx.arc(px + 20, py + ph - 56, 20, 0, Math.PI * 2);
            ctx.fill();
          }
        },
      });
    }

    for (const [index, b] of this.map.boats.entries()) {
      if (b.hidden) continue;
      const bx = Math.round(b.x * TILE_SIZE);
      const by = Math.round((b.y + (b.rideable ? 1 : 0)) * TILE_SIZE);
      const sprite = b.rideable
        ? this.atlas.props.launch
        : this.atlas.props.boat[index % this.atlas.props.boat.length];
      list.push({
        sortY: by + (b.rideable ? sprite.height * 0.31 : 16),
        draw: () => {
          if (b.rideable) {
            drawHarborLaunch(ctx, sprite, bx, by, time, b.rotation || 0);
          } else {
            drawDetailedBoat(ctx, sprite, bx, by, index, time);
          }
        },
      });
    }

    for (const e of extraEntities) {
      list.push(e);
    }

    list.sort((a, b) => a.sortY - b.sortY);
    for (const item of list) {
      item.draw(ctx);
    }
  }

  renderOverlay(ctx, time) {
    // Seagulls
    const gullFrame = Math.floor(time * 5) % 2;
    const gullSprite = this.atlas.props.seagull[gullFrame];
    for (const g of this.seagulls) {
      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      ctx.fillRect(Math.round(g.x + 2), Math.round(g.y + 18), 8, 2);
      ctx.drawImage(gullSprite, Math.round(g.x), Math.round(g.y));
    }

    // Sparkle particles
    for (const s of this.sparkles) {
      ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
      ctx.fillStyle = s.color;
      ctx.fillRect(Math.round(s.x), Math.round(s.y), 2, 2);
    }
    ctx.globalAlpha = 1;
  }
}
