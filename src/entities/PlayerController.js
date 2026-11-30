import { TILE_SIZE } from '../world/mapData.js';

export class PlayerController {
  constructor(spawnTileX, spawnTileY, atlas) {
    this.x = spawnTileX * TILE_SIZE;
    this.y = spawnTileY * TILE_SIZE;
    this.w = 10;
    this.h = 8; // Foot hitbox
    this.speed = 68; // pixels per second
    this.dir = 'down';
    this.moving = false;
    this.animTimer = 0;
    this.actionTimer = 0;
    this.fishing = false;
    this.inBoat = false;
    this.swimming = false;
    this.footstepTimer = 0;
    this.atlas = atlas;
  }

  get centerX() {
    return this.x + this.w / 2;
  }

  get centerY() {
    return this.y + this.h / 2;
  }

  faceToward(tx, ty) {
    const dx = tx - this.centerX;
    const dy = ty - this.centerY;
    if (Math.abs(dx) > Math.abs(dy)) {
      this.dir = dx >= 0 ? 'right' : 'left';
    } else {
      this.dir = dy >= 0 ? 'down' : 'up';
    }
  }

  playAction(duration = 0.25) {
    this.actionTimer = duration;
  }

  update(dt, input, collision, dynamicEntities, onStep) {
    if (this.actionTimer > 0) {
      this.actionTimer = Math.max(0, this.actionTimer - dt);
    }

    if (this.fishing || this.inBoat) {
      this.moving = false;
      return;
    }

    const { dx, dy } = input.getMoveVector();
    this.moving = dx !== 0 || dy !== 0;

    if (!this.moving) {
      this.animTimer = 0;
      this.footstepTimer = 0.12;
      return;
    }

    if (Math.abs(dx) > Math.abs(dy)) {
      this.dir = dx > 0 ? 'right' : 'left';
    } else if (Math.abs(dy) > 0) {
      this.dir = dy > 0 ? 'down' : 'up';
    }

    const movementSpeed = this.swimming ? this.speed * 0.55 : this.speed * (input.isRunning() ? 1.45 : 1);
    const stepX = dx * movementSpeed * dt;
    const stepY = dy * movementSpeed * dt;

    if (stepX !== 0 && collision.isRectWalkable(this.x + stepX, this.y, this.w, this.h, dynamicEntities, this.swimming)) {
      this.x += stepX;
    }
    if (stepY !== 0 && collision.isRectWalkable(this.x, this.y + stepY, this.w, this.h, dynamicEntities, this.swimming)) {
      this.y += stepY;
    }

    this.animTimer += dt * 7;
    if (this.swimming && collision.isRectWalkable(this.x, this.y, this.w, this.h, dynamicEntities)) {
      this.swimming = false;
    }
    if (this.swimming) return;
    this.footstepTimer -= dt;
    if (this.footstepTimer <= 0) {
      this.footstepTimer = 0.28;
      if (onStep) onStep();
    }
  }

  getRenderable() {
    if (this.inBoat) {
      return null; // BoatSystem renders player inside boat
    }
    let step = 0;
    if (this.fishing || this.actionTimer > 0) {
      step = 3;
    } else if (this.moving) {
      const cycle = Math.floor(this.animTimer) % 4;
      step = cycle === 1 ? 1 : cycle === 3 ? 2 : 0;
    }

    const sprite = this.atlas.characters.player[this.dir][step];
    return {
      sortY: this.y + this.h,
      draw: (ctx) => {
        const drawX = Math.round(this.x + this.w / 2 - sprite.width / 2);
        const drawY = Math.round(this.y + this.h - sprite.height + 2);
        if (this.swimming) {
          const cx = Math.round(this.centerX);
          const cy = Math.round(this.centerY);
          const waterline = cy - 3;
          ctx.strokeStyle = 'rgba(168,242,250,0.65)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.ellipse(cx, waterline, 8, 3, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.save();
          ctx.beginPath();
          ctx.rect(drawX, drawY, sprite.width, Math.max(0, waterline - drawY));
          ctx.clip();
          ctx.drawImage(sprite, drawX, drawY);
          ctx.restore();
        } else {
          ctx.drawImage(sprite, drawX, drawY);
        }
      },
    };
  }
}
