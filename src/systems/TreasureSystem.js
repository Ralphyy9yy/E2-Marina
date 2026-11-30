import { TILE_SIZE } from '../world/mapData.js';

export const TREASURE_DEFS = [
  {
    id: 'dock_chest',
    name: 'The Old Dock Chest',
    clue: 'At the southern pier, count three posts from the bend; the tide laps beneath the last one.',
    x: 26 * TILE_SIZE,
    y: 17 * TILE_SIZE,
    coins: 25,
    sprite: 'chest',
  },
  {
    id: 'beach_shell',
    name: 'The Beach Shell',
    clue: 'Where a bent palm casts shade between two pale stones, search the southern strand.',
    x: 29 * TILE_SIZE,
    y: 27 * TILE_SIZE,
    coins: 25,
    sprite: 'shell',
  },
  {
    id: 'fisherman_secret',
    name: "The Fisherman's Secret",
    clue: "On the fisherman's short westward spur, the old boards end at a lonely post.",
    x: 5.5 * TILE_SIZE,
    y: 21 * TILE_SIZE,
    coins: 30,
    sprite: 'chest',
  },
  {
    id: 'hidden_cove',
    name: 'The Hidden Cove',
    clue: 'A narrow break in the eastern cliffs opens to a quiet cove; follow the water inward.',
    x: 40 * TILE_SIZE,
    y: 24 * TILE_SIZE,
    coins: 40,
    sprite: 'chest',
  },
  {
    id: 'lighthouse_treasure',
    name: 'The Lighthouse Treasure',
    clue: "At the beacon's landward foot, look just beyond the tower's red-and-white shadow.",
    x: 40.5 * TILE_SIZE,
    y: 10.5 * TILE_SIZE,
    coins: 50,
    sprite: 'chest',
  },
];

export class TreasureSystem {
  constructor(state, atlas) {
    this.state = state;
    this.atlas = atlas;
    this.defs = TREASURE_DEFS.map((t) => ({
      ...t,
      w: 14,
      h: 12,
      solid: true,
    }));
  }

  isCollected(id) {
    return this.state.treasures.includes(id);
  }

  isDiscovered(id) {
    return (
      this.isCollected(id) ||
      (this.state.discoveredTreasures || []).includes(id)
    );
  }

  discoverNear(player) {
    const discovered = [];
    for (const treasure of this.defs) {
      if (this.isDiscovered(treasure.id)) continue;
      const dx = player.centerX - (treasure.x + treasure.w / 2);
      const dy = player.centerY - (treasure.y + treasure.h / 2);
      // Clues are only uncovered by deliberately searching right beside the spot.
      if (dx * dx + dy * dy > 16 * 16) continue;
      this.state.discoveredTreasures.push(treasure.id);
      discovered.push(treasure);
    }
    return discovered;
  }

  getSolidEntities() {
    return this.defs.filter(
      (treasure) => this.isDiscovered(treasure.id) && !this.isCollected(treasure.id)
    );
  }

  collect(id) {
    if (this.isCollected(id) || !this.isDiscovered(id)) return null;
    const def = this.defs.find((t) => t.id === id);
    if (!def) return null;
    this.state.treasures.push(id);
    this.state.coins += def.coins;
    return def;
  }

  getRenderables(time) {
    return this.defs.filter((t) => this.isDiscovered(t.id)).map((t) => {
      const collected = this.isCollected(t.id);
      let sprite;
      if (t.sprite === 'shell') {
        sprite = this.atlas.props.shell;
      } else {
        sprite = collected
          ? this.atlas.props.chestOpened
          : this.atlas.props.chestClosed;
      }

      return {
        sortY: t.y + t.h,
        draw: (ctx) => {
          if (t.sprite === 'shell' && collected) return;
          if (!collected) {
            // Before collection, show only a tiny patch of disturbed ground.
            // The actual chest or shell appears after it has been dug up.
            ctx.fillStyle = 'rgba(74, 48, 25, 0.42)';
            ctx.beginPath();
            ctx.ellipse(Math.round(t.x + 7), Math.round(t.y + 9), 4, 2, 0, 0, Math.PI * 2);
            ctx.fill();
            if (Math.floor(time * 1.5 + t.x) % 7 === 0) {
              ctx.fillStyle = 'rgba(255, 233, 166, 0.55)';
              ctx.fillRect(Math.round(t.x + 6), Math.round(t.y + 6), 1, 1);
            }
          } else {
            ctx.drawImage(sprite, Math.round(t.x - 1), Math.round(t.y - 2));
          }
        },
      };
    });
  }
}
