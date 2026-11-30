import { TILE_SIZE } from '../world/mapData.js';
import { drawHarborLaunch } from '../art/sprites.js';

const STOPS = [
  {
    name: 'E2 Marina',
    boatX: 20.5,
    boatY: 19.8,
    center: { x: 20.5 * TILE_SIZE, y: 19.8 * TILE_SIZE },
    boarding: { x: 20.5 * TILE_SIZE, y: 18.7 * TILE_SIZE },
    landing: { x: 20.5 * TILE_SIZE, y: 18.5 * TILE_SIZE },
    direction: 'up',
  },
  {
    name: 'Lost Palm Isle',
    boatX: 7.5,
    boatY: 24.2,
    center: { x: 7.5 * TILE_SIZE, y: 24.2 * TILE_SIZE },
    boarding: { x: 7.5 * TILE_SIZE, y: 25.1 * TILE_SIZE },
    landing: { x: 7.5 * TILE_SIZE, y: 28 * TILE_SIZE },
    direction: 'up',
  },
];

export class BoatSystem {
  constructor(map, atlas) {
    this.map = map;
    this.atlas = atlas;
    this.riding = false;
    this.currentStop = 0;
    this.destinationStop = null;
    this.distance = 0;
    this.travelSpeed = 58;
    this.route = [
      STOPS[0].center,
      { x: 18.5 * TILE_SIZE, y: 24 * TILE_SIZE },
      { x: 14.5 * TILE_SIZE, y: 24.5 * TILE_SIZE },
      { x: 10.5 * TILE_SIZE, y: 24.5 * TILE_SIZE },
      STOPS[1].center,
    ];
    this.routeLength = this.getPathLength(this.route);
    this.boatObj = map.boats.find((boat) => boat.rideable);
    this.player = null;
    this.onFinish = null;

    if (this.boatObj) {
      this.boatObj.rotation = this.getStopHeading(this.currentStop);
    }
  }

  getBoardingPoint() {
    return STOPS[this.currentStop].boarding;
  }

  getNextStop() {
    return STOPS[1 - this.currentStop];
  }

  getPathLength(points) {
    let length = 0;
    for (let i = 1; i < points.length; i++) {
      length += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
    }
    return length;
  }

  getStopHeading(stopIndex) {
    const points = stopIndex === 0 ? this.route : [...this.route].reverse();
    const dx = points[1].x - points[0].x;
    const dy = points[1].y - points[0].y;
    return Math.atan2(-dx, dy);
  }

  getPosition() {
    const points =
      this.currentStop === 0 ? this.route : [...this.route].reverse();
    let remaining = this.distance;

    for (let i = 1; i < points.length; i++) {
      const from = points[i - 1];
      const to = points[i];
      const dx = to.x - from.x;
      const dy = to.y - from.y;
      const segmentLength = Math.hypot(dx, dy);
      if (remaining <= segmentLength) {
        const progress = segmentLength === 0 ? 1 : remaining / segmentLength;
        return {
          x: from.x + dx * progress,
          y: from.y + dy * progress,
          angle: Math.atan2(-dx, dy),
        };
      }
      remaining -= segmentLength;
    }

    const last = points[points.length - 1];
    return { ...last, angle: this.getStopHeading(1 - this.currentStop) };
  }

  startRide(player, onFinish) {
    if (this.riding || !this.boatObj) return;
    this.riding = true;
    this.destinationStop = 1 - this.currentStop;
    this.distance = 0;
    this.player = player;
    this.onFinish = onFinish;
    player.inBoat = true;
    this.boatObj.hidden = true;
  }

  update(dt) {
    if (!this.riding || !this.player) return;
    this.distance = Math.min(this.routeLength, this.distance + dt * this.travelSpeed);
    const pos = this.getPosition();
    this.player.x = pos.x - this.player.w / 2;
    this.player.y = pos.y - this.player.h / 2;
    this.boatObj.rotation = pos.angle;

    if (this.distance < this.routeLength) return;

    this.currentStop = this.destinationStop;
    this.destinationStop = null;
    const stop = STOPS[this.currentStop];
    this.riding = false;
    this.player.inBoat = false;
    this.player.x = stop.landing.x - this.player.w / 2;
    this.player.y = stop.landing.y - this.player.h / 2;
    this.player.dir = stop.direction;
    this.boatObj.x = stop.boatX;
    this.boatObj.y = stop.boatY;
    this.boatObj.hidden = false;
    this.boatObj.rotation = this.getStopHeading(this.currentStop);

    const onFinish = this.onFinish;
    this.player = null;
    this.onFinish = null;
    if (onFinish) onFinish(stop);
  }

  render(ctx, time) {
    if (!this.riding) return;
    const pos = this.getPosition();
    const boatSprite = this.atlas.props.launch;
    const bob = drawHarborLaunch(ctx, boatSprite, pos.x, pos.y, time, pos.angle);

    // Keep the passenger upright while anchoring their seat to the hull as the
    // boat turns. The sprite's pointed bow is opposite its lower image edge.
    const playerSprite = this.atlas.characters.player.up[0];
    ctx.save();
    ctx.translate(Math.round(pos.x), Math.round(pos.y + bob));
    ctx.rotate(pos.angle);
    ctx.translate(0, -35);
    ctx.rotate(-pos.angle);
    ctx.scale(0.72, 0.72);
    // Tuck the legs forward so the rider reads as seated rather than standing.
    ctx.fillStyle = '#473d4a';
    ctx.fillRect(-4, 4, 3, 4);
    ctx.fillRect(1, 4, 3, 4);
    ctx.fillStyle = '#302f43';
    ctx.fillRect(-4, 7, 3, 1);
    ctx.fillRect(1, 7, 3, 1);
    ctx.drawImage(playerSprite, -playerSprite.width / 2, -playerSprite.height / 2 - 2);
    ctx.restore();
  }
}
