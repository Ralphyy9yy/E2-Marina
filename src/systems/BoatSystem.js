import { TILE_SIZE, isWaterTile } from '../world/mapData.js';
import { boatDirectionIndex } from '../art/sprites.js';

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
  constructor(map, atlas, collision, state, getLandingObstacles = () => []) {
    this.map = map;
    this.atlas = atlas;
    this.collision = collision;
    this.getLandingObstacles = getLandingObstacles;
    this.state = state;
    this.riding = false;
    this.fishingBoatRiding = false;
    this.currentStop = 0;
    this.destinationStop = null;
    this.boardingPoint = null;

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
    this.fishingBoats = map.boats.filter((b) => b.id === 'boat_fishing' || b.id === 'boat_east');
    this.fishingBoatObj = this.fishingBoats[0];
    this.fishingVelocity = { x: 0, y: 0 };
    this.fishingHeading = 0;
    this.player = null;
    this.onFinish = null;

    if (this.boatObj) {
      this.boatObj.rotation = this._stopHeading(this.currentStop);
    }
  }

  setState(state) { this.state = state; }

  getBoardingPoint() { return this.boardingPoint || STOPS[this.currentStop].boarding; }
  getNextStop()      { return STOPS[1 - this.currentStop]; }

  startRide(player, onFinish) {
    if (this.riding || this.fishingBoatRiding || !this.boatObj) return false;
    this.riding = true;
    this.distance = 0;
    this.speed = 0;
    this.tilt = 0;
    this.prevAngle = this.boatObj.rotation || this._stopHeading(this.currentStop);
    this.wakeParticles = [];
    this.trailRings = [];
    this.wakeTimer = 0;
    this.player = player;
    this.onFinish = onFinish;
    player.inBoat = true;
    this.boatObj.hidden = true;
    this._placeLaunchRider();
    return true;
  }

  getNearbyStop() {
    if (!this.riding || !this.boatObj || !this.player) return null;
    const bx = this.boatObj.x * TILE_SIZE;
    const by = this.boatObj.y * TILE_SIZE;
    const landing = this._findShoreLanding(bx, by, 64);
    if (!landing) return null;
    const stopIndex = Math.hypot(bx - STOPS[0].center.x, by - STOPS[0].center.y) <=
      Math.hypot(bx - STOPS[1].center.x, by - STOPS[1].center.y) ? 0 : 1;
    const stop = STOPS[stopIndex];
    const name = Math.hypot(bx - stop.center.x, by - stop.center.y) < 6 * TILE_SIZE
      ? stop.name : 'Shore';
    return { ...stop, name, index: stopIndex, landing, center: { x: bx, y: by } };
  }

  isNearShore(boat, reach = 72) {
    if (!boat) return false;
    const bx = boat.x * TILE_SIZE;
    const by = boat.y * TILE_SIZE;
    const tileX = Math.floor(bx / TILE_SIZE);
    const tileY = Math.floor(by / TILE_SIZE);
    const tileReach = Math.ceil(reach / TILE_SIZE);
    for (let y = tileY - tileReach; y <= tileY + tileReach; y++) {
      for (let x = tileX - tileReach; x <= tileX + tileReach; x++) {
        if (x < 0 || y < 0 || x >= this.map.width || y >= this.map.height ||
            isWaterTile(this.map.tiles[y][x])) continue;
        const edgeX = Math.max(x * TILE_SIZE, Math.min(bx, (x + 1) * TILE_SIZE));
        const edgeY = Math.max(y * TILE_SIZE, Math.min(by, (y + 1) * TILE_SIZE));
        if (Math.hypot(edgeX - bx, edgeY - by) <= reach) return true;
      }
    }
    return false;
  }

  _findShoreLanding(bx, by, reach, player = this.player) {
    if (!player) return null;
    const tileX = Math.floor(bx / TILE_SIZE);
    const tileY = Math.floor(by / TILE_SIZE);
    const candidates = [];
    const tileReach = Math.ceil(reach / TILE_SIZE);
    const obstacles = this.getLandingObstacles();
    const walkable = (x, y) => this.collision.isRectWalkable(
      (x + 0.5) * TILE_SIZE - player.w / 2,
      (y + 0.5) * TILE_SIZE - player.h / 2,
      player.w, player.h, obstacles
    );
    const directions = [[0, -1], [0, 1], [-1, 0], [1, 0]];
    const hasRoom = (x, y) => {
      const queue = [[x, y]];
      const seen = new Set([`${x},${y}`]);
      for (let i = 0; i < queue.length && queue.length < 4; i++) {
        for (const [dx, dy] of directions) {
          const nx = queue[i][0] + dx;
          const ny = queue[i][1] + dy;
          const key = `${nx},${ny}`;
          if (seen.has(key) || !walkable(nx, ny)) continue;
          seen.add(key);
          queue.push([nx, ny]);
          if (queue.length >= 4) return true;
        }
      }
      return false;
    };
    for (let y = tileY - tileReach; y <= tileY + tileReach; y++) {
      for (let x = tileX - tileReach; x <= tileX + tileReach; x++) {
        if (x < 0 || y < 0 || x >= this.map.width || y >= this.map.height ||
            isWaterTile(this.map.tiles[y][x])) continue;
        const px = (x + 0.5) * TILE_SIZE;
        const py = (y + 0.5) * TILE_SIZE;
        const distance = Math.hypot(px - bx, py - by);
        if (distance > reach || !walkable(x, y)) continue;
        candidates.push({ x, y, distance });
      }
    }
    candidates.sort((a, b) => a.distance - b.distance);
    for (const shore of candidates) {
      const awayX = (shore.x + 0.5) * TILE_SIZE - bx;
      const awayY = (shore.y + 0.5) * TILE_SIZE - by;
      const inward = directions
        .filter(([dx, dy]) => dx * awayX + dy * awayY > 0)
        .sort((a, b) => (b[0] - a[0]) * awayX + (b[1] - a[1]) * awayY);
      const otherDirections = directions.filter((direction) => !inward.includes(direction));
      for (const [dx, dy] of [...inward, ...otherDirections]) {
        if (!walkable(shore.x + dx, shore.y + dy)) continue;
        const canStepTwice = walkable(shore.x + dx * 2, shore.y + dy * 2);
        const steps = canStepTwice && hasRoom(shore.x + dx * 2, shore.y + dy * 2) ? 2 : 1;
        if (!hasRoom(shore.x + dx * steps, shore.y + dy * steps)) continue;
        return {
          x: (shore.x + dx * steps + 0.5) * TILE_SIZE,
          y: (shore.y + dy * steps + 0.5) * TILE_SIZE,
        };
      }
    }
    return null;
  }

  dock() {
    const stop = this.getNearbyStop();
    if (!stop) return false;
    this._finishRide(stop.index, stop.landing, stop.name);
    return true;
  }

  _placeLaunchRider() {
    if (!this.player || !this.boatObj) return;
    this.player.x = this.boatObj.x * TILE_SIZE - this.player.w / 2;
    this.player.y = this.boatObj.y * TILE_SIZE - this.player.h / 2;
  }

  _launchFitsWater(x, y) {
    const radius = 0.18;
    return this._isWater(x, y) && this._isWater(x + radius, y) &&
      this._isWater(x - radius, y) && this._isWater(x, y + radius) &&
      this._isWater(x, y - radius);
  }

  boardFishingBoat(player, boat = this.fishingBoatObj) {
    if (this.riding || this.fishingBoatRiding || !this.fishingBoats.includes(boat)) return false;
    this.fishingBoatObj = boat;
    this.fishingBoatRiding = true;
    this.player = player;
    this.fishingVelocity.x = 0;
    this.fishingVelocity.y = 0;
    this.fishingWakeTimer = 0;
    this.wakeParticles = [];
    this.trailRings = [];
    // The top-down sprite points up at angle zero.
    this.fishingHeading = 0;
    this.fishingBoatObj.rotation = this.fishingHeading;
    player.inBoat = true;
    player.swimming = false;
    this._placeFishingRider();
    return true;
  }

  leaveFishingBoat() {
    if (!this.fishingBoatRiding || !this.player) return false;
    const player = this.player;
    const boat = this.fishingBoatObj;
    const angle = this.fishingHeading;
    const sideX = Math.cos(angle);
    const sideY = Math.sin(angle);
    const sides = [1.4, -1.4, 1, -1];
    const landing = sides.map((side) => ({
      x: boat.x + sideX * side,
      y: boat.y + sideY * side,
    })).find((point) => this._isWater(point.x, point.y));
    if (!landing) return false;
    this.fishingBoatRiding = false;
    this.fishingVelocity.x = 0;
    this.fishingVelocity.y = 0;
    this.fishingWakeTimer = 0;
    this.wakeParticles = [];
    this.trailRings = [];
    boat.speed = 0;
    player.inBoat = false;
    player.swimming = true;
    player.x = landing.x * TILE_SIZE - player.w / 2;
    player.y = landing.y * TILE_SIZE - player.h / 2;
    this.player = null;
    return true;
  }

  getNearbyFishingLanding() {
    if (!this.fishingBoatRiding || !this.fishingBoatObj || !this.player) return null;
    return this._findShoreLanding(
      this.fishingBoatObj.x * TILE_SIZE,
      this.fishingBoatObj.y * TILE_SIZE,
      64
    );
  }

  getSwimmingLanding(player) {
    if (!player.swimming) return null;
    return this._findShoreLanding(player.centerX, player.centerY, 36, player);
  }

  landSwimmer(player) {
    const landing = this.getSwimmingLanding(player);
    if (!landing) return false;
    player.x = landing.x - player.w / 2;
    player.y = landing.y - player.h / 2;
    player.swimming = false;
    return true;
  }

  dockFishingBoat() {
    const landing = this.getNearbyFishingLanding();
    if (!landing) return false;
    this.fishingBoatRiding = false;
    this.fishingVelocity.x = 0;
    this.fishingVelocity.y = 0;
    this.fishingWakeTimer = 0;
    this.wakeParticles = [];
    this.trailRings = [];
    this.fishingBoatObj.speed = 0;
    this.player.inBoat = false;
    this.player.swimming = false;
    this.player.x = landing.x - this.player.w / 2;
    this.player.y = landing.y - this.player.h / 2;
    this.player = null;
    return true;
  }

  updateFishingBoat(dt, input, time = 0) {
    if (!this.fishingBoatRiding || !this.player || !this.fishingBoatObj) return;
    const { dx, dy } = input.getMoveVector();
    const velocity = this.fishingVelocity;
    const upgrades = this.state?.boatUpgrades || {};
    if (dx || dy) {
      // Steering follows the pressed direction immediately. There is no turn
      // delay, forward-only throttle, or residual drift after releasing a key.
      this.fishingHeading = Math.atan2(dx, -dy);
    }
    this.fishingBoatObj.rotation = this.fishingHeading;
    const speed = upgrades.sail ? 6 : 4.8;
    velocity.x = dx * speed;
    velocity.y = dy * speed;

    const nextX = this.fishingBoatObj.x + velocity.x * dt;
    const nextY = this.fishingBoatObj.y + velocity.y * dt;
    if (this._boatFitsWater(nextX, this.fishingBoatObj.y)) this.fishingBoatObj.x = nextX;
    else velocity.x = 0;
    if (this._boatFitsWater(this.fishingBoatObj.x, nextY)) this.fishingBoatObj.y = nextY;
    else velocity.y = 0;

    const boatSpeed = Math.hypot(velocity.x, velocity.y);
    this.fishingBoatObj.speed = boatSpeed;
    this.fishingBoatObj.bob = Math.sin(time * 2.1 + this.fishingBoatObj.x * 0.8) * (0.7 + Math.min(boatSpeed, 3) * 0.22);
    this._placeFishingRider();
    if (boatSpeed > 1.1) {
      this.fishingWakeTimer += dt;
      if (this.fishingWakeTimer >= 0.12) {
        this.fishingWakeTimer = 0;
        this._spawnFishingWake();
      }
    } else {
      this.fishingWakeTimer = 0;
    }
    for (let i = this.wakeParticles.length - 1; i >= 0; i--) {
      this.wakeParticles[i].update(dt);
      if (!this.wakeParticles[i].alive) this.wakeParticles.splice(i, 1);
    }
    for (let i = this.trailRings.length - 1; i >= 0; i--) {
      this.trailRings[i].age += dt;
      if (this.trailRings[i].age >= this.trailRings[i].maxAge) this.trailRings.splice(i, 1);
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
    // Keep the starter boat's berth clearance when its artwork is enlarged.
    // Checking each side independently of heading allows simple steering.
    const reefHull = Boolean(this.state?.boatUpgrades?.hull);
    const radius = (this.fishingBoatObj?.id === 'boat_fishing' ? 0.22 : 0.32) *
      (reefHull ? 0.8 : 1);
    return this._isWater(x, y) &&
      this._isWater(x + radius, y) &&
      this._isWater(x - radius, y) &&
      this._isWater(x, y + radius) &&
      this._isWater(x, y - radius);
  }

  _placeFishingRider() {
    if (!this.player || !this.fishingBoatObj) return;
    this.player.x = this.fishingBoatObj.x * TILE_SIZE - this.player.w / 2;
    this.player.y = this.fishingBoatObj.y * TILE_SIZE - this.player.h / 2;
  }

  update(dt, input) {
    if (!this.riding || !this.player) return;
    const { dx, dy } = input?.getMoveVector?.() ?? { dx: 0, dy: 0 };
    const speed = this.maxSpeed / TILE_SIZE;
    if (dx || dy) this.boatObj.rotation = Math.atan2(-dx, dy);
    const nextX = this.boatObj.x + dx * speed * dt;
    const nextY = this.boatObj.y + dy * speed * dt;
    let moved = false;
    if (dx && this._launchFitsWater(nextX, this.boatObj.y)) {
      this.boatObj.x = nextX;
      moved = true;
    }
    if (dy && this._launchFitsWater(this.boatObj.x, nextY)) {
      this.boatObj.y = nextY;
      moved = true;
    }
    this.speed = moved ? this.maxSpeed : 0;
    this._placeLaunchRider();
    const pos = this._getPosition();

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

  }

  render(ctx, time) {
    this._drawTrail(ctx);
    this._drawWake(ctx);

    if (this.fishingBoatRiding && this.player) {
      const heading = this.fishingBoatObj.rotation || 0;
      const facingX = Math.sin(heading);
      const facingY = -Math.cos(heading);
      const direction = Math.abs(facingX) > Math.abs(facingY)
        ? (facingX > 0 ? 'right' : 'left')
        : (facingY > 0 ? 'down' : 'up');
      const sprite = this.atlas.characters.player.boat[direction];
      const boatX = this.fishingBoatObj.x * TILE_SIZE;
      const boatY = this.fishingBoatObj.y * TILE_SIZE + (this.fishingBoatObj.bob || 0);
      const riderScale = (this.fishingBoatObj.visualScale ?? 0.75) / 0.75;
      // Keep the passenger upright as the hull turns; offset toward the open deck.
      ctx.save();
      ctx.translate(Math.round(boatX), Math.round(boatY));
      ctx.rotate(heading);
      ctx.translate(-3 * riderScale, 12 * riderScale);
      ctx.rotate(-heading);
      ctx.drawImage(sprite, -sprite.width / 2, -sprite.height + 8);
      ctx.restore();
    }

    if (!this.riding) return;

    const pos = this._getPosition();
    const boatAngle = pos.angle + this.tilt;
    const boatSprite = this.atlas.props.launchDirections[boatDirectionIndex(boatAngle)];
    const boatScale = this.boatObj.visualScale ?? 1;

    const swell = Math.sin(time * 2.4) * 1.6;
    const engine = Math.sin(time * 12) * 0.35 * (this.speed / this.maxSpeed);
    const bob = swell + engine;

    ctx.save();
    ctx.translate(Math.round(pos.x), Math.round(pos.y + bob));
    ctx.rotate(boatAngle);

    // Underwater hull shadow
    ctx.fillStyle = 'rgba(8,22,36,0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 2, 20 * 0.44 * boatScale, 36 * 0.42 * boatScale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Stern wake ripple (-Y is stern)
    const wakePh = (time * 0.9) % 1;
    ctx.strokeStyle = `rgba(168,242,250,${(0.45 * (1 - wakePh)).toFixed(2)})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(0, -36 * 0.42 * boatScale, (3 + wakePh * 8) * boatScale,
      (1.5 + wakePh * 3) * boatScale, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    const drawW = Math.round(boatSprite.width * boatScale);
    const drawH = Math.round(boatSprite.height * boatScale);
    ctx.drawImage(boatSprite, Math.round(pos.x - drawW / 2),
      Math.round(pos.y + bob - drawH / 2), drawW, drawH);

    // Seated player inside the boat on the middle/aft bench
    let dir = 'down';
    if (Math.abs(pos.dx) > Math.abs(pos.dy)) {
      dir = pos.dx >= 0 ? 'right' : 'left';
    } else {
      dir = pos.dy >= 0 ? 'down' : 'up';
    }
    const playerSprite = this.atlas.characters.player.boat[dir];
    ctx.save();
    ctx.translate(Math.round(pos.x), Math.round(pos.y + bob));
    ctx.rotate(pos.angle + this.tilt);
    ctx.translate(0, 3 * boatScale); // center bench, relative to the turning hull
    ctx.rotate(-(pos.angle + this.tilt));
    ctx.drawImage(playerSprite, -playerSprite.width / 2, -playerSprite.height + 5);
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
    const angle = this.boatObj.rotation || 0;
    return {
      x: this.boatObj.x * TILE_SIZE,
      y: this.boatObj.y * TILE_SIZE,
      dx: -Math.sin(angle),
      dy: Math.cos(angle),
      angle,
    };
  }

  _spawnWake(pos) {
    const sternDistance = 16 * (this.boatObj.visualScale ?? 1);
    const sx = Math.sin(pos.angle) * sternDistance;
    const sy = -Math.cos(pos.angle) * sternDistance;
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
    const speed = Math.hypot(this.fishingVelocity.x, this.fishingVelocity.y);
    if (!boat || speed < 1.1) return;
    const forwardX = this.fishingVelocity.x / speed;
    const forwardY = this.fishingVelocity.y / speed;
    const sideX = -forwardY;
    const sideY = forwardX;
    const wakeDistance = 15 * (boat.visualScale ?? 0.75) / 0.75;
    const sternX = boat.x * TILE_SIZE - forwardX * wakeDistance;
    const sternY = boat.y * TILE_SIZE - forwardY * wakeDistance;
    this.trailRings.push({ x: sternX, y: sternY, age: 0, maxAge: 0.55 });
    if (this.trailRings.length > 18) this.trailRings.shift();
    for (const side of [-1, 0, 1]) {
      const spread = side * 4 + (Math.random() - 0.5) * 2;
      const drift = 6 + Math.random() * 7;
      this.wakeParticles.push(new WakeParticle(
        sternX + sideX * spread,
        sternY + sideY * spread,
        -forwardX * drift + sideX * side * 3,
        -forwardY * drift + sideY * side * 3,
        0.35 + Math.random() * 0.3,
        1 + Math.random() * 1.3,
        side === 0 ? '#ebfcff' : '#a8f2fa',
        0.55
      ));
    }
  }

  _spawnTrail(pos) {
    if (this.trailRings.length > 0) {
      const last = this.trailRings[this.trailRings.length - 1];
      if (Math.hypot(pos.x - last.x, pos.y - last.y) < 12) return;
    }
    this.trailRings.push({
      x: pos.x + Math.sin(pos.angle) * 14 * (this.boatObj.visualScale ?? 1),
      y: pos.y - Math.cos(pos.angle) * 14 * (this.boatObj.visualScale ?? 1),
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

  _finishRide(stopIndex, landing = STOPS[stopIndex].landing, name = STOPS[stopIndex].name) {
    this.currentStop = stopIndex;
    this.destinationStop = null;
    const stop = STOPS[this.currentStop];
    this.riding = false;
    this.speed = 0;
    this.player.inBoat = false;
    this.player.x = landing.x - this.player.w / 2;
    this.player.y = landing.y - this.player.h / 2;
    this.player.dir = stop.direction;
    this.boardingPoint = landing;
    this.boatObj.hidden = false;

    const cb = this.onFinish;
    this.player = null;
    this.onFinish = null;
    if (cb) cb({ ...stop, name });
  }
}
