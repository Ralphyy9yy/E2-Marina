import { TILE_SIZE } from '../world/mapData.js';

export class Camera {
  constructor(map) {
    this.map = map;
    this.x = 0;
    this.y = 0;
    this.viewW = 320;
    this.viewH = 240;
    this.scale = 3;
  }

  resize(screenW, screenH) {
    // Choose a clean integer pixel scale so 16x16 tiles look crisp on desktop & mobile
    const targetScale = screenW < 640 ? 2 : screenW < 1200 ? 3 : 3;
    this.scale = targetScale;
    this.viewW = Math.ceil(screenW / this.scale);
    this.viewH = Math.ceil(screenH / this.scale);
  }

  follow(targetX, targetY, dt, immediate = false) {
    const worldW = this.map.width * TILE_SIZE;
    const worldH = this.map.height * TILE_SIZE;

    let desiredX = targetX - this.viewW / 2;
    let desiredY = targetY - this.viewH / 2;

    if (worldW <= this.viewW) {
      desiredX = (worldW - this.viewW) / 2;
    } else {
      desiredX = Math.max(0, Math.min(worldW - this.viewW, desiredX));
    }

    if (worldH <= this.viewH) {
      desiredY = (worldH - this.viewH) / 2;
    } else {
      desiredY = Math.max(0, Math.min(worldH - this.viewH, desiredY));
    }

    if (immediate) {
      this.x = desiredX;
      this.y = desiredY;
    } else {
      const lerp = 1 - Math.exp(-10 * dt);
      this.x += (desiredX - this.x) * lerp;
      this.y += (desiredY - this.y) * lerp;
      // Snap to pixel grid so sprite draws never land on sub-pixel positions
      this.x = Math.round(this.x * this.scale) / this.scale;
      this.y = Math.round(this.y * this.scale) / this.scale;
    }
  }
}
