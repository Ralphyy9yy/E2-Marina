import { TILE_SIZE } from '../world/mapData.js';

const STOPS = [
  {
    name: 'E2 Marina',
    boatX: 20.5,
    boatY: 20.1,
    center: { x: 20.5 * TILE_SIZE, y: 20.1 * TILE_SIZE },
    boarding: { x: 20.5 * TILE_SIZE, y: 18.7 * TILE_SIZE },
    landing: { x: 20.5 * TILE_SIZE, y: 18.2 * TILE_SIZE },
    direction: 'up',
  },
  {
    name: 'Lost Palm Isle',
    boatX: 46.8,
    boatY: 28.5,
    center: { x: 46.8 * TILE_SIZE, y: 28.5 * TILE_SIZE },
    boarding: { x: 48.2 * TILE_SIZE, y: 28.5 * TILE_SIZE },
    landing: { x: 49.5 * TILE_SIZE, y: 28.5 * TILE_SIZE },
    direction: 'right',
  },
];

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return {
    x: 0.5 * ((2 * p1.x) + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
    y: 0.5 * ((2 * p1.y) + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
  };
}

function sampleSpline(waypoints, samplesPerSeg = 16) {
  const pts = [];
  for (let i = 0; i < waypoints.length - 1; i++) {
    const p0 = waypoints[Math.max(0, i - 1)];
    const p1 = waypoints[i];
    const p2 = waypoints[i + 1];
    const p3 = waypoints[Math.min(waypoints.length - 1, i + 2)];
    for (let s = 0; s < samplesPerSeg; s++) {
      pts.push(catmullRom(p0, p1, p2, p3, s / samplesPerSeg));
    }
  }
  pts.push({ ...waypoints[waypoints.length - 1] });
  return pts;
}

class WakeParticle {
  constructor(x, y, vx, vy, life, size, color, alpha) {
    this.x = x; this.y = y; this.vx = vx; this.vy = vy;
    this.life = life; this.maxLife = life;
    this.size = size; this.color = color; this.alpha = alpha;
  }
  update(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.vy += 4 * dt;
    this.life -= dt;
    this.size = Math.max(0.5, this.size * (1 - 0.45 * dt));
  }
  get alive() { return this.life > 0; }
  draw(ctx) {
    ctx.globalAlpha = Math.max(0, (this.life / this.maxLife) * this.alpha);
    ctx.fillStyle = this.color;
    const sz = Math.ceil(this.size);
    ctx.fillRect(Math.round(this.x), Math.round(this.y), sz, sz);
  }
}

export class BoatSystem {
  constructor(map, atlas, collision, state) {
    this.map = map;
    this.atlas = atlas;
    this.collision = collision;
    this.state = state;
    this.riding = false;
    this.fishingBoatRiding = false;
    this.currentStop = 0;
    this.destinationStop = null;

    this.distance = 0;
    this.speed = 0;
    this.maxSpeed = 60;
    this.accel = 32;
    this.rampUpDist = 36;
    this.rampDownDist = 48;

    this.tilt = 0;
    this.prevAngle = 0;
    this.wakeParticles = [];
    this.trailRings = [];
    this.wakeTimer = 0;

    // Keep the voyage south of the southeast beach and the distant isle.
    const waypoints = [
      STOPS[0].center,
      { x: 18.5 * TILE_SIZE, y: 25.0 * TILE_SIZE },
      { x: 21.0 * TILE_SIZE, y: 31.0 * TILE_SIZE },
      { x: 40.0 * TILE_SIZE, y: 35.0 * TILE_SIZE },
      { x: 46.5 * TILE_SIZE, y: 35.0 * TILE_SIZE },
      { x: 46.5 * TILE_SIZE, y: 28.5 * TILE_SIZE },
      STOPS[1].center,
    ];
    this.route = sampleSpline(waypoints, 18);
    this.routeLength = this._pathLen(this.route);
    this.boatObj = map.boats.find((b) => b.rideable);
    this.fishingBoatObj = map.boats.find((b) => b.id === 'boat_fishing');
    this.fishingVelocity = { x: 0, y: 0 };
    this.fishingHeading = -Math.PI / 2;
    this.player = null;
    this.onFinish = null;

    if (this.boatObj) {
      this.boatObj.rotation = this._stopHeading(this.currentStop);
    }
  }

  setState(state) { this.state = state; }

  getBoardingPoint() { return STOPS[this.currentStop].boarding; }
  getNextStop()      { return STOPS[1 - this.currentStop]; }

  startRide(player, onFinish) {
    if (this.riding || !this.boatObj) return;
    this.riding = true;
    this.destinationStop = 1 - this.currentStop;
    this.distance = 0;
    this.speed = 0;
    this.tilt = 0;
    this.prevAngle = this._stopHeading(this.currentStop);
    this.wakeParticles = [];
    this.trailRings = [];
    this.wakeTimer = 0;
    this.player = player;
    this.onFinish = onFinish;
    player.inBoat = true;
    this.boatObj.hidden = true;
  }

  boardFishingBoat(player) {
    if (this.riding || this.fishingBoatRiding || !this.fishingBoatObj) return false;
    this.fishingBoatRiding = true;
    this.player = player;
    this.fishingVelocity.x = 0;
    this.fishingVelocity.y = 0;
    // Sprite's mast/bow points upward at rest; keep that orientation when boarded.
    this.fishingHeading = -Math.PI / 2;
    this.fishingBoatObj.rotation = this.fishingHeading;
    player.inBoat = true;
    this._placeFishingRider();
    return true;
  }

  leaveFishingBoat() {
    if (!this.fishingBoatRiding || !this.player) return false;
    const player = this.player;
    const boat = this.fishingBoatObj;
    const stop = this._findNearbyLand(boat.x, boat.y);
    if (!stop) return false;
    this.fishingBoatRiding = false;
    this.fishingVelocity.x = 0;
    this.fishingVelocity.y = 0;
    player.inBoat = false;
    player.x = stop.x * TILE_SIZE + (TILE_SIZE - player.w) / 2;
    player.y = stop.y * TILE_SIZE + (TILE_SIZE - player.h) / 2;
    this.player = null;
    return true;
  }

  updateFishingBoat(dt, input, time = 0) {
    if (!this.fishingBoatRiding || !this.player || !this.fishingBoatObj) return;
    const { dx, dy } = input.getMoveVector();
    const velocity = this.fishingVelocity;
    const upgrades = this.state?.boatUpgrades || {};
    const acceleration = upgrades.sail ? 10 : 8;
    if (dx || dy) {
      velocity.x += dx * acceleration * dt;
      velocity.y += dy * acceleration * dt;
      const speed = Math.hypot(velocity.x, velocity.y);
      const maxSpeed = upgrades.sail ? 8 : 6.5;
      if (speed > maxSpeed) {
        velocity.x = (velocity.x / speed) * maxSpeed;
        velocity.y = (velocity.y / speed) * maxSpeed;
      }
    } else {
      // A sailboat coasts after the player releases the helm, then eases to a stop.
      const drag = Math.exp(-0.72 * dt);
      velocity.x *= drag;
      velocity.y *= drag;
      if (Math.hypot(velocity.x, velocity.y) < 0.025) {
        velocity.x = 0;
        velocity.y = 0;
      }
    }

    const nextX = this.fishingBoatObj.x + velocity.x * dt;
    const nextY = this.fishingBoatObj.y + velocity.y * dt;
    if (this._boatFitsWater(nextX, this.fishingBoatObj.y)) this.fishingBoatObj.x = nextX;
    else velocity.x = 0;
    if (this._boatFitsWater(this.fishingBoatObj.x, nextY)) this.fishingBoatObj.y = nextY;
    else velocity.y = 0;

    if (Math.hypot(velocity.x, velocity.y) > 0.06) {
      const target = Math.atan2(velocity.y, velocity.x);
      // The sailboat sprite's long axis points up; movement angles point right.
      // Convert from velocity angle to sprite heading, then turn gradually.
      const targetHeading = target + Math.PI / 2;
      const delta = ((targetHeading - this.fishingHeading + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      const turnRate = Math.min(3.2, 1.1 + Math.hypot(velocity.x, velocity.y) * 0.3);
      this.fishingHeading += Math.max(-turnRate * dt, Math.min(turnRate * dt, delta));
      this.fishingBoatObj.rotation = this.fishingHeading;
    }
    const boatSpeed = Math.hypot(velocity.x, velocity.y);
    this.fishingBoatObj.bob = Math.sin(time * 2.1 + this.fishingBoatObj.x * 0.8) * (0.7 + Math.min(boatSpeed, 3) * 0.22);
    this._placeFishingRider();
    this.fishingWakeTimer = (this.fishingWakeTimer || 0) + dt;
    if (this.fishingWakeTimer >= 0.24) {
      this.fishingWakeTimer = 0;
      this._spawnFishingWake();
    }
  }

  _isWater(x, y) {
    const tx = Math.floor(x), ty = Math.floor(y);
    if (tx < 0 || ty < 0 || tx >= this.map.width || ty >= this.map.height) return false;
    const tile = this.map.tiles[ty][tx];
    // The starter sailboat must be able to leave its shallow-water berth.
    // The Reef Hull makes it easier to explore close to shore via a smaller footprint.
    return tile === 0 || tile === 1;
  }

  _boatFitsWater(x, y) {
    // Check the hull footprint, offset below the sprite center, and rotate it
    // with the bow so the boat stays afloat when steering close to shore.
    // Sailboat sprite center is at the canvas middle while its actual hull sits
    // in the lower half. Test the waterline footprint without rotating it around
    // the canvas center, which otherwise pushes the hull onto land while turning.
    const reefHull = Boolean(this.state?.boatUpgrades?.hull);
    const sideOffset = reefHull ? 0.42 : 0.55;
    return this._isWater(x, y + 0.68) &&
      this._isWater(x - sideOffset, y + 0.68) &&
      this._isWater(x + sideOffset, y + 0.68);
  }

  _findNearbyLand(x, y) {
    const candidates = [];
    for (let radius = 1; radius <= 8; radius++) {
      for (let dy = -radius; dy <= radius; dy++) {
        for (let dx = -radius; dx <= radius; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== radius) continue;
          const tx = Math.floor(x) + dx, ty = Math.floor(y) + dy;
          if (tx < 0 || ty < 0 || tx >= this.map.width || ty >= this.map.height) continue;
          const tile = this.map.tiles[ty][tx];
          if (tile === 0 || tile === 1) continue;
          const px = tx * TILE_SIZE + (TILE_SIZE - this.player.w) / 2;
          const py = ty * TILE_SIZE + (TILE_SIZE - this.player.h) / 2;
          if (!this.collision.isRectWalkable(px, py, this.player.w, this.player.h)) continue;
          candidates.push({ x: tx, y: ty, distance: (tx + 0.5 - x) ** 2 + (ty + 0.5 - y) ** 2 });
        }
      }
    }
    candidates.sort((a, b) => a.distance - b.distance);
    return candidates[0] || null;
  }

  _placeFishingRider() {
    if (!this.player || !this.fishingBoatObj) return;
    this.player.x = this.fishingBoatObj.x * TILE_SIZE - this.player.w / 2;
    this.player.y = this.fishingBoatObj.y * TILE_SIZE - this.player.h / 2;
  }

  update(dt) {
    if (!this.riding || !this.player) return;

    const remaining = this.routeLength - this.distance;
    if (this.distance < this.rampUpDist) {
      const t = this.distance / this.rampUpDist;
      this.speed = Math.max(8, this.maxSpeed * easeInOutCubic(t));
    } else if (remaining < this.rampDownDist) {
      const t = remaining / this.rampDownDist;
      this.speed = Math.max(6, this.maxSpeed * easeInOutCubic(t));
    } else {
      this.speed = Math.min(this.maxSpeed, this.speed + this.accel * dt);
    }

    this.distance = Math.min(this.routeLength, this.distance + this.speed * dt);
    const pos = this._getPosition();

    // Smoothly lean into turns
    const angleDelta = pos.angle - this.prevAngle;
    const nd = ((angleDelta + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
    const turnRate = nd / Math.max(dt, 0.001);
    const targetTilt = Math.max(-0.18, Math.min(0.18, turnRate * 0.04));
    this.tilt += (targetTilt - this.tilt) * Math.min(1, 6 * dt);
    this.prevAngle = pos.angle;

    this.player.x = pos.x - this.player.w / 2;
    this.player.y = pos.y - this.player.h / 2;
    this.boatObj.rotation = pos.angle;

    if (this.speed > 10) {
      this.wakeTimer += dt;
      if (this.wakeTimer >= 0.04) {
        this.wakeTimer = 0;
        this._spawnWake(pos);
      }
      this._spawnTrail(pos);
    }

    for (let i = this.wakeParticles.length - 1; i >= 0; i--) {
      this.wakeParticles[i].update(dt);
      if (!this.wakeParticles[i].alive) this.wakeParticles.splice(i, 1);
    }
    for (let i = this.trailRings.length - 1; i >= 0; i--) {
      this.trailRings[i].age += dt;
      if (this.trailRings[i].age > this.trailRings[i].maxAge) {
        this.trailRings.splice(i, 1);
      }
    }

    if (this.distance >= this.routeLength) {
      this._finishRide();
    }
  }

  render(ctx, time) {
    this._drawTrail(ctx);
    this._drawWake(ctx);

    if (this.fishingBoatRiding && this.player) {
      const sprite = this.atlas.characters.player.down[0];
      const boatX = this.fishingBoatObj.x * TILE_SIZE;
      const boatY = this.fishingBoatObj.y * TILE_SIZE + (this.fishingBoatObj.bob || 0);
      // Keep the passenger upright as the hull turns; offset toward the open deck.
      ctx.save();
      ctx.translate(Math.round(boatX), Math.round(boatY));
      ctx.rotate(this.fishingBoatObj.rotation || 0);
      ctx.translate(-6, 13);
      ctx.rotate(-(this.fishingBoatObj.rotation || 0));
      ctx.scale(0.58, 0.58);
      ctx.drawImage(sprite, -sprite.width / 2, -sprite.height + 2);
      ctx.fillStyle = '#302f43';
      ctx.fillRect(-3, 1, 3, 2);
      ctx.fillRect(1, 1, 3, 2);
      ctx.restore();
    }

    if (!this.riding) return;

    const pos = this._getPosition();
    const boatSprite = this.atlas.props.launch;

    const swell = Math.sin(time * 2.4) * 1.6;
    const engine = Math.sin(time * 12) * 0.35 * (this.speed / this.maxSpeed);
    const bob = swell + engine;

    ctx.save();
    ctx.translate(Math.round(pos.x), Math.round(pos.y + bob));
    ctx.rotate(pos.angle + this.tilt);

    // Underwater hull shadow
    ctx.fillStyle = 'rgba(8,22,36,0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 2, boatSprite.width * 0.44, boatSprite.height * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();

    // Bow wave V-spray at front (+Y is bow)
    if (this.speed > 18) {
      const intensity = Math.min(1, (this.speed - 18) / 40);
      ctx.strokeStyle = `rgba(235,252,255,${(0.65 * intensity).toFixed(2)})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, boatSprite.height * 0.44);
      ctx.lineTo(-boatSprite.width * 0.48 * intensity, boatSprite.height * 0.56);
      ctx.moveTo(0, boatSprite.height * 0.44);
      ctx.lineTo(boatSprite.width * 0.48 * intensity, boatSprite.height * 0.56);
      ctx.stroke();
    }

    // Stern wake ripple (-Y is stern)
    const wakePh = (time * 0.9) % 1;
    ctx.strokeStyle = `rgba(168,242,250,${(0.45 * (1 - wakePh)).toFixed(2)})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(0, -boatSprite.height * 0.42, 3 + wakePh * 8, 1.5 + wakePh * 3, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.drawImage(boatSprite, -boatSprite.width / 2, -boatSprite.height / 2);
    ctx.restore();

    // Seated player inside the boat on the middle/aft bench
    let dir = 'down';
    if (Math.abs(pos.dx) > Math.abs(pos.dy)) {
      dir = pos.dx >= 0 ? 'right' : 'left';
    } else {
      dir = pos.dy >= 0 ? 'down' : 'up';
    }
    const playerSprite = this.atlas.characters.player[dir][0];
    ctx.save();
    ctx.translate(Math.round(pos.x), Math.round(pos.y + bob));
    ctx.rotate(pos.angle + this.tilt);
    ctx.translate(0, -2); // middle bench inside the 20x36 hull
    ctx.rotate(-(pos.angle + this.tilt));
    ctx.scale(0.75, 0.75);

    ctx.fillStyle = '#473d4a';
    ctx.fillRect(-4, 3, 3, 3);
    ctx.fillRect(1, 3, 3, 3);
    ctx.fillStyle = '#302f43';
    ctx.fillRect(-4, 5, 3, 1);
    ctx.fillRect(1, 5, 3, 1);

    ctx.drawImage(playerSprite, -playerSprite.width / 2, -playerSprite.height / 2 - 4);
    ctx.restore();
  }

  _pathLen(pts) {
    let l = 0;
    for (let i = 1; i < pts.length; i++) {
      l += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    }
    return l;
  }

  _stopHeading(idx) {
    const pts = idx === 0 ? this.route : [...this.route].reverse();
    return Math.atan2(-(pts[1].x - pts[0].x), pts[1].y - pts[0].y);
  }

  _getPosition() {
    const pts = this.currentStop === 0 ? this.route : [...this.route].reverse();
    let rem = this.distance;
    for (let i = 1; i < pts.length; i++) {
      const dx = pts[i].x - pts[i - 1].x;
      const dy = pts[i].y - pts[i - 1].y;
      const seg = Math.hypot(dx, dy);
      if (rem <= seg) {
        const t = seg === 0 ? 1 : rem / seg;
        return {
          x: pts[i - 1].x + dx * t,
          y: pts[i - 1].y + dy * t,
          dx,
          dy,
          angle: Math.atan2(-dx, dy),
        };
      }
      rem -= seg;
    }
    const last = pts[pts.length - 1];
    const prev = pts[pts.length - 2];
    const dx = last.x - prev.x;
    const dy = last.y - prev.y;
    return { ...last, dx, dy, angle: this._stopHeading(1 - this.currentStop) };
  }

  _spawnWake(pos) {
    // Stern local (0, -16) rotated by pos.angle => (16*sin(a), -16*cos(a))
    const sx = Math.sin(pos.angle) * 16;
    const sy = -Math.cos(pos.angle) * 16;
    const count = Math.min(3, Math.ceil(this.speed / 22));
    for (let i = 0; i < count; i++) {
      const spread = (Math.random() - 0.5) * 8;
      const px = pos.x + sx + Math.cos(pos.angle) * spread;
      const py = pos.y + sy + Math.sin(pos.angle) * spread;
      const svx = Math.sin(pos.angle) * (6 + Math.random() * 10) + (Math.random() - 0.5) * 10;
      const svy = -Math.cos(pos.angle) * (6 + Math.random() * 10) + (Math.random() - 0.5) * 10;
      const col = Math.random() > 0.45 ? '#ebfcff' : '#a8f2fa';
      this.wakeParticles.push(
        new WakeParticle(px, py, svx, svy, 0.45 + Math.random() * 0.4, 1 + Math.random() * 1.2, col, 0.7)
      );
    }
  }

  _spawnFishingWake() {
    const boat = this.fishingBoatObj;
    const angle = this.fishingHeading;
    const speed = Math.hypot(this.fishingVelocity.x, this.fishingVelocity.y);
    if (!boat || speed < 1.1) return;
    const sternX = boat.x * TILE_SIZE - Math.sin(angle) * 12;
    const sternY = boat.y * TILE_SIZE + Math.cos(angle) * 12;
    this.trailRings.push({ x: sternX, y: sternY, age: 0, maxAge: 0.55 });
    if (this.trailRings.length > 18) this.trailRings.shift();
  }

  _spawnTrail(pos) {
    if (this.trailRings.length > 0) {
      const last = this.trailRings[this.trailRings.length - 1];
      if (Math.hypot(pos.x - last.x, pos.y - last.y) < 12) return;
    }
    this.trailRings.push({
      x: pos.x + Math.sin(pos.angle) * 14,
      y: pos.y - Math.cos(pos.angle) * 14,
      age: 0,
      maxAge: 1.6,
    });
  }

  _drawWake(ctx) {
    for (const p of this.wakeParticles) p.draw(ctx);
    ctx.globalAlpha = 1;
  }

  _drawTrail(ctx) {
    for (const r of this.trailRings) {
      const t = r.age / r.maxAge;
      const a = (1 - t) * 0.42;
      ctx.strokeStyle = `rgba(168,242,250,${a.toFixed(2)})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(Math.round(r.x), Math.round(r.y), 2.5 + t * 9, 1.5 + t * 4, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  _finishRide() {
    this.currentStop = this.destinationStop;
    this.destinationStop = null;
    const stop = STOPS[this.currentStop];
    this.riding = false;
    this.speed = 0;
    this.player.inBoat = false;
    this.player.x = stop.landing.x - this.player.w / 2;
    this.player.y = stop.landing.y - this.player.h / 2;
    this.player.dir = stop.direction;
    this.boatObj.x = stop.boatX;
    this.boatObj.y = stop.boatY;
    this.boatObj.hidden = false;
    this.boatObj.rotation = this._stopHeading(this.currentStop);

    const cb = this.onFinish;
    this.player = null;
    this.onFinish = null;
    if (cb) cb(stop);
  }
}
