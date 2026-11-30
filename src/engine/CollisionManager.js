import { TILE_SIZE, isWaterTile } from '../world/mapData.js';

export class CollisionManager {
  constructor(map) {
    this.map = map;
    this.solidBoxes = [];
    this.buildStaticColliders();
  }

  buildStaticColliders() {
    this.solidBoxes = [];
    for (const p of this.map.props) {
      if (!p.solid) continue;
      const px = p.x * TILE_SIZE;
      const py = p.y * TILE_SIZE;
      const pw = p.w * TILE_SIZE;
      const ph = p.h * TILE_SIZE;

      if (p.type === 'tree' || p.type === 'palm') {
        this.solidBoxes.push({
          x: px + pw * 0.28,
          y: py + ph * 0.62,
          w: pw * 0.44,
          h: ph * 0.32,
        });
      } else if (p.type === 'lighthouse') {
        this.solidBoxes.push({
          x: px + 4,
          y: py + ph * 0.68,
          w: pw - 8,
          h: ph * 0.3,
        });
      } else if (
        p.type === 'cottageRed' ||
        p.type === 'cottageWood' ||
        p.type === 'cottageGray' ||
        p.type === 'boathouse'
      ) {
        this.solidBoxes.push({
          x: px + 4,
          y: py + ph * 0.48,
          w: pw - 8,
          h: ph * 0.5,
        });
      } else if (p.type === 'stallBlue' || p.type === 'stallGreen') {
        this.solidBoxes.push({
          x: px + 3,
          y: py + ph * 0.45,
          w: pw - 6,
          h: ph * 0.5,
        });
      } else {
        this.solidBoxes.push({
          x: px + 2,
          y: py + 4,
          w: pw - 4,
          h: ph - 5,
        });
      }
    }
  }

  isRectWalkable(rx, ry, rw, rh, dynamicEntities = [], allowWater = false) {
    const maxW = this.map.width * TILE_SIZE;
    const maxH = this.map.height * TILE_SIZE;
    if (rx < 2 || ry < 2 || rx + rw > maxW - 2 || ry + rh > maxH - 2) {
      return false;
    }

    const corners = [
      [rx, ry],
      [rx + rw, ry],
      [rx, ry + rh],
      [rx + rw, ry + rh],
    ];
    for (const [cx, cy] of corners) {
      const tx = Math.floor(cx / TILE_SIZE);
      const ty = Math.floor(cy / TILE_SIZE);
      if (
        ty < 0 ||
        ty >= this.map.height ||
        tx < 0 ||
        tx >= this.map.width ||
        (!allowWater && isWaterTile(this.map.tiles[ty][tx]))
      ) {
        return false;
      }
    }

    for (const b of this.solidBoxes) {
      if (
        rx < b.x + b.w &&
        rx + rw > b.x &&
        ry < b.y + b.h &&
        ry + rh > b.y
      ) {
        return false;
      }
    }

    for (const e of dynamicEntities) {
      if (!e.solid) continue;
      if (
        rx < e.x + e.w &&
        rx + rw > e.x &&
        ry < e.y + e.h &&
        ry + rh > e.y
      ) {
        return false;
      }
    }

    return true;
  }
}
