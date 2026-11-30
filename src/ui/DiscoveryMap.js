import { TILE, TILE_SIZE, isWaterTile } from '../world/mapData.js';

const REGIONS = [
  { id: 'marina', name: 'E2 Marina', x: 17, y: 12, radius: 22 },
  { id: 'lighthouse', name: 'Lighthouse Isle', x: 39, y: 9, radius: 8 },
  { id: 'palm', name: 'Lost Palm Isle', x: 59, y: 32, radius: 16 },
];
const DOCKS = [
  { id: 'marina_dock', name: 'Main Dock', x: 20, y: 18 },
  { id: 'fishing_pier', name: 'Fishing Pier', x: 11, y: 21 },
  { id: 'palm_dock', name: 'Palm Landing', x: 49, y: 28 },
];

export class DiscoveryMap {
  constructor(map, getState, getPlayer, save) {
    this.map = map;
    this.getState = getState;
    this.getPlayer = getPlayer;
    this.save = save;
    this.modal = document.getElementById('map-modal');
    this.canvas = document.getElementById('discovery-map');
    this.ctx = this.canvas.getContext('2d');
    document.getElementById('btn-map').addEventListener('click', () => this.toggle());
    document.getElementById('btn-close-map').addEventListener('click', () => this.close());
  }

  get isOpen() { return !this.modal.classList.contains('hidden'); }
  close() { this.modal.classList.add('hidden'); }
  toggle(player = this.getPlayer()) {
    if (this.isOpen) this.close();
    else this.open(player);
  }
  open(player) {
    this.draw(player);
    this.modal.classList.remove('hidden');
  }

  discover(player) {
    const state = this.getState();
    const found = state.chartDiscoveries ||= [];
    const tx = player.centerX / TILE_SIZE;
    const ty = player.centerY / TILE_SIZE;
    let changed = false;
    for (const region of REGIONS) {
      if (Math.hypot(tx - region.x, ty - region.y) < region.radius && !found.includes(region.id)) {
        found.push(region.id);
        changed = true;
      }
    }
    for (const dock of DOCKS) {
      if (Math.hypot(tx - dock.x, ty - dock.y) < 7 && !found.includes(dock.id)) {
        found.push(dock.id);
        changed = true;
      }
    }
    if (changed) this.save(state);
  }

  draw(player) {
    const ctx = this.ctx;
    const state = this.getState();
    const found = state.chartDiscoveries || [];
    const scale = this.canvas.width / this.map.width;
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#13354d';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    for (let y = 0; y < this.map.height; y++) {
      for (let x = 0; x < this.map.width; x++) {
        const tile = this.map.tiles[y][x];
        const visible = REGIONS.some((region) => found.includes(region.id) &&
          Math.hypot(x - region.x, y - region.y) < region.radius);
        if (!visible) continue;
        ctx.fillStyle = tile === TILE.DEEP_WATER ? '#205475'
          : tile === TILE.SHALLOW_WATER ? '#38a5bd'
          : tile === TILE.GRASS ? '#61974b'
          : tile === TILE.SAND ? '#e5c486'
          : tile === TILE.DOCK || tile === TILE.BRIDGE ? '#875734'
          : tile === TILE.STONE || tile === TILE.COBBLE ? '#87949d' : '#a2774c';
        ctx.fillRect(x * scale, y * scale, scale, scale);
        if (!isWaterTile(tile) && (x + y) % 3 === 0) {
          ctx.fillStyle = 'rgba(30, 43, 31, 0.16)';
          ctx.fillRect(x * scale + scale / 2, y * scale + scale / 2, 2, 2);
        }
      }
    }

    ctx.font = 'bold 12px monospace';
    ctx.textBaseline = 'bottom';
    for (const region of REGIONS) {
      if (!found.includes(region.id)) continue;
      const px = region.x * scale;
      const py = region.y * scale;
      ctx.fillStyle = '#fff0c1';
      ctx.fillText(region.name, px - ctx.measureText(region.name).width / 2, py - 8);
    }
    for (const dock of DOCKS) {
      if (!found.includes(dock.id)) continue;
      ctx.fillStyle = '#ffd35c';
      ctx.fillRect(dock.x * scale - 4, dock.y * scale - 4, 8, 8);
      ctx.fillStyle = '#fff0c1';
      ctx.fillText(dock.name, dock.x * scale + 7, dock.y * scale - 2);
    }

    const wreckStage = state.shipwreckQuestStage;
    const showSearch = wreckStage === 'find_wreck';
    if (showSearch) {
      // Mako's clue narrows the sea to a broad area; the wreck itself stays unmarked.
      ctx.strokeStyle = '#ffe080';
      ctx.lineWidth = 3;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.ellipse(16 * scale, 33 * scale, 10 * scale, 7 * scale, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#ffe080';
      ctx.fillText('SEARCH SOUTH WATERS', 8 * scale, 26 * scale);
    }
    if (player) {
      const px = player.centerX / TILE_SIZE * scale;
      const py = player.centerY / TILE_SIZE * scale;
      ctx.fillStyle = '#111d26';
      ctx.fillRect(px - 5, py - 5, 10, 10);
      ctx.fillStyle = '#fff4a8';
      ctx.fillRect(px - 3, py - 3, 6, 6);
    }
    document.getElementById('map-legend').textContent = showSearch
      ? 'Yellow square: you  •  Gold squares: discovered docks  •  Dashed ring: search area from Mako’s clue'
      : 'Yellow square: you  •  Gold squares: discovered docks  •  Explore to reveal more of the chart';
  }
}
