import { TILE, TILE_SIZE, isWaterTile } from './mapData.js';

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

    // Spawn cozy chimney smoke puffs
    this.smokeTimer += dt;
    if (this.smokeTimer >= 0.45) {
      this.smokeTimer = 0;
      for (const p of this.map.props) {
        if (!p.smoke) continue;
        this.smokePuffs.push({
          x: p.x * TILE_SIZE + 34 + (Math.random() * 2 - 1),
          y: p.y * TILE_SIZE + p.h * TILE_SIZE - 46,
          vy: -9 - Math.random() * 4,
          vx: 3 + Math.random() * 2,
          life: 1.8,
          maxLife: 1.8,
          size: 3,
        });
      }
    }

    for (let i = this.smokePuffs.length - 1; i >= 0; i--) {
      const s = this.smokePuffs[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.life -= dt;
      if (s.life <= 0) this.smokePuffs.splice(i, 1);
    }

    for (let i = this.sparkles.length - 1; i >= 0; i--) {
      const s = this.sparkles[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 28 * dt;
      s.life -= dt;
      if (s.life <= 0) this.sparkles.splice(i, 1);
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

    const tileAt = (tx, ty) => {
      if (tx < 0 || ty < 0 || tx >= this.map.width || ty >= this.map.height) {
        return TILE.DEEP_WATER;
      }
      return this.map.tiles[ty][tx];
    };

    for (let y = startRow; y <= endRow; y++) {
      for (let x = startCol; x <= endCol; x++) {
        const t = this.map.tiles[y][x];
        const v = this.map.variants[y][x];
        let sprite = null;

        if (t === TILE.DEEP_WATER) sprite = this.atlas.tiles.waterDeep[waterFrame];
        else if (t === TILE.SHALLOW_WATER) sprite = this.atlas.tiles.waterShallow[waterFrame];
        else if (t === TILE.GRASS) sprite = this.atlas.tiles.grass[v];
        else if (t === TILE.DIRT) sprite = this.atlas.tiles.dirt[v];
        else if (t === TILE.COBBLE) sprite = this.atlas.tiles.cobble[v];
        else if (t === TILE.SAND) sprite = this.atlas.tiles.sand[v];
        else if (t === TILE.DOCK) sprite = this.atlas.tiles.dock[v % 2];
        else if (t === TILE.BRIDGE) sprite = this.atlas.tiles.bridge;
        else if (t === TILE.STONE) sprite = this.atlas.tiles.stone;

        if (sprite) {
          ctx.drawImage(sprite, x * TILE_SIZE, y * TILE_SIZE);
        }

        const px = x * TILE_SIZE;
        const py = y * TILE_SIZE;

        // Crisp glowing turquoise shoreline border + island bank outline where land meets water
        if (t === TILE.GRASS || t === TILE.SAND || t === TILE.STONE || t === TILE.DIRT || t === TILE.COBBLE) {
          if (isWaterTile(tileAt(x, y - 1))) {
            ctx.fillStyle = '#a8f2fa';
            ctx.fillRect(px, py - 2, TILE_SIZE, 2);
            ctx.fillStyle = '#29170d';
            ctx.fillRect(px, py, TILE_SIZE, 1);
          }
          if (isWaterTile(tileAt(x, y + 1))) {
            ctx.fillStyle = '#59331b';
            ctx.fillRect(px, py + TILE_SIZE - 2, TILE_SIZE, 2);
            ctx.fillStyle = '#a8f2fa';
            ctx.fillRect(px, py + TILE_SIZE, TILE_SIZE, 2);
          }
          if (isWaterTile(tileAt(x - 1, y))) {
            ctx.fillStyle = '#a8f2fa';
            ctx.fillRect(px - 2, py, 2, TILE_SIZE);
            ctx.fillStyle = '#29170d';
            ctx.fillRect(px, py, 1, TILE_SIZE);
          }
          if (isWaterTile(tileAt(x + 1, y))) {
            ctx.fillStyle = '#29170d';
            ctx.fillRect(px + TILE_SIZE - 1, py, 1, TILE_SIZE);
            ctx.fillStyle = '#a8f2fa';
            ctx.fillRect(px + TILE_SIZE, py, 2, TILE_SIZE);
          }
        }

        // Dock & bridge wooden pilings + shadow on water below
        if ((t === TILE.DOCK || t === TILE.BRIDGE) && isWaterTile(tileAt(x, y + 1))) {
          ctx.fillStyle = 'rgba(8, 22, 36, 0.42)';
          ctx.fillRect(px, py + TILE_SIZE, TILE_SIZE, 4);
          if (x % 2 === 0) {
            ctx.fillStyle = '#29170d';
            ctx.fillRect(px + 2, py + TILE_SIZE - 1, 4, 5);
            ctx.fillStyle = '#59331b';
            ctx.fillRect(px + 3, py + TILE_SIZE, 2, 3);
          }
        }
      }
    }

    // Fishing spot ripples
    for (const spot of this.map.fishingSpots) {
      const rx = spot.x * TILE_SIZE;
      const ry = spot.y * TILE_SIZE + (spot.dir === 'down' ? 12 : 4);
      const r = 3 + ((time * 2) % 4);
      ctx.strokeStyle = 'rgba(168, 242, 250, 0.78)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(rx, ry, r, r * 0.55, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  renderSortedEntities(ctx, time, extraEntities = []) {
    const palmFrame = Math.floor(time * 1.4) % 2;
    const boatFrame = Math.floor(time * 2.0) % 2;
    const beaconFrame = Math.floor(time * 1.5) % 2;

    const list = [];

    for (const p of this.map.props) {
      const px = Math.round(p.x * TILE_SIZE);
      const py = Math.round(p.y * TILE_SIZE);
      const ph = p.h * TILE_SIZE;

      let sprite = this.atlas.props[p.type];
      if (p.type === 'palm') sprite = this.atlas.props.palm[palmFrame];
      if (p.type === 'lighthouse') sprite = this.atlas.props.lighthouse[beaconFrame];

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
            ctx.fillStyle = 'rgba(255, 240, 140, 0.24)';
            ctx.beginPath();
            ctx.arc(px + 20, py + ph - 56, 20, 0, Math.PI * 2);
            ctx.fill();
          }
        },
      });
    }

    for (const b of this.map.boats) {
      if (b.hidden) continue;
      const bx = Math.round(b.x * TILE_SIZE);
      const by = Math.round(b.y * TILE_SIZE);
      const isTrawler = b.kind === 'trawler';
      const sprite = isTrawler
        ? this.atlas.props.trawler[boatFrame]
        : this.atlas.props.boat[boatFrame];
      list.push({
        sortY: by + 16,
        draw: () => {
          ctx.drawImage(
            sprite,
            bx - Math.floor(sprite.width / 2),
            by - Math.floor(sprite.height / 2)
          );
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
    // Chimney smoke puffs
    for (const s of this.smokePuffs) {
      const alpha = Math.max(0, (s.life / s.maxLife) * 0.65);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = s.life > s.maxLife * 0.5 ? '#dce8f2' : '#9eb4c9';
      const sz = s.size + Math.floor((1 - s.life / s.maxLife) * 3);
      ctx.fillRect(Math.round(s.x), Math.round(s.y), sz, sz);
    }
    ctx.globalAlpha = 1;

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
