import { TILE, TILE_SIZE, isWaterTile, hash2 } from '../world/mapData.js';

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
    ctx.fillStyle = '#183e56';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    // The chart uses muted terrain colours and a fixed paper grain, so it reads
    // like a surveyed coast rather than a miniature copy of the game screen.
    const visibleAt = (x, y) => REGIONS.some((region) => found.includes(region.id) &&
      Math.hypot(x - region.x, y - region.y) < region.radius);
    const tileAt = (x, y) => this.map.tiles[y]?.[x] ?? TILE.DEEP_WATER;
    const terrain = {
      [TILE.DEEP_WATER]: '#25536a',
      [TILE.SHALLOW_WATER]: '#5d9a9c',
      [TILE.GRASS]: '#87996a',
      [TILE.DIRT]: '#aa8f68',
      [TILE.SAND]: '#d7bd87',
      [TILE.DOCK]: '#76583e',
      [TILE.BRIDGE]: '#76583e',
      [TILE.STONE]: '#9b9b8d',
      [TILE.COBBLE]: '#9b9b8d',
    };
    for (let y = 0; y < this.map.height; y++) {
      for (let x = 0; x < this.map.width; x++) {
        const tile = this.map.tiles[y][x];
        if (!visibleAt(x, y)) continue;
        ctx.fillStyle = terrain[tile];
        ctx.fillRect(x * scale, y * scale, scale, scale);
        const grain = hash2(x, y, 81);
        if (grain > 0.32) {
          ctx.fillStyle = grain > 0.65 ? 'rgba(255, 242, 198, 0.16)' : 'rgba(22, 42, 40, 0.13)';
          ctx.fillRect(x * scale + (grain > 0.65 ? 2 : 5), y * scale + 3, 2, 2);
        }
        if (!isWaterTile(tile) && tile !== TILE.DOCK && tile !== TILE.BRIDGE) {
          // A dark ink coast and a pale surf line separate land from shoals.
          ctx.fillStyle = '#554d3e';
          if (isWaterTile(tileAt(x, y - 1))) ctx.fillRect(x * scale, y * scale, scale, 1);
          if (isWaterTile(tileAt(x, y + 1))) ctx.fillRect(x * scale, (y + 1) * scale - 1, scale, 1);
          if (isWaterTile(tileAt(x - 1, y))) ctx.fillRect(x * scale, y * scale, 1, scale);
          if (isWaterTile(tileAt(x + 1, y))) ctx.fillRect((x + 1) * scale - 1, y * scale, 1, scale);
        }
        if (tile === TILE.SHALLOW_WATER && grain > 0.67) {
          ctx.fillStyle = 'rgba(229, 242, 215, 0.4)';
          ctx.fillRect(x * scale + 1, y * scale + 1, 4, 1);
        }
      }
    }

    // Survey grid and a restrained chart border.
    ctx.strokeStyle = 'rgba(237, 221, 175, 0.12)';
    ctx.lineWidth = 1;
    for (let x = 10 * scale; x < this.canvas.width; x += 10 * scale) {
      ctx.beginPath(); ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, this.canvas.height); ctx.stroke();
    }
    for (let y = 10 * scale; y < this.canvas.height; y += 10 * scale) {
      ctx.beginPath(); ctx.moveTo(0, y + 0.5); ctx.lineTo(this.canvas.width, y + 0.5); ctx.stroke();
    }
    // Surveyed buildings and groves make the islands recognizable at a glance.
    for (const prop of this.map.props) {
      if (!visibleAt(prop.x + prop.w / 2, prop.y + prop.h / 2)) continue;
      const x = prop.x * scale, y = prop.y * scale;
      if (prop.type.startsWith('cottage') || prop.type === 'boathouse') {
        ctx.fillStyle = '#4d3f32';
        ctx.fillRect(x, y, prop.w * scale, prop.h * scale);
        ctx.fillStyle = '#c8ad7e';
        ctx.fillRect(x + 3, y + 3, prop.w * scale - 6, prop.h * scale - 6);
      } else if (prop.type === 'palm') {
        ctx.fillStyle = '#385f47';
        ctx.beginPath();
        ctx.arc(x + prop.w * scale / 2, y + prop.h * scale / 2, 4, 0, Math.PI * 2);
        ctx.fill();
      } else if (prop.type === 'lighthouse') {
        ctx.fillStyle = '#f3e4bd';
        ctx.fillRect(x + 4, y + 2, 9, 14);
        ctx.fillStyle = '#ae5b4b';
        ctx.fillRect(x + 2, y, 13, 3);
      }
    }
    ctx.strokeStyle = '#d8bd82';
    ctx.lineWidth = 2;
    ctx.strokeRect(3, 3, this.canvas.width - 6, this.canvas.height - 6);

    // Compass rose in the open northern sea.
    const cx = 48 * scale, cy = 7 * scale;
    ctx.fillStyle = '#e4d1a3';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 16); ctx.lineTo(cx + 5, cy);
    ctx.lineTo(cx, cy + 16); ctx.lineTo(cx - 5, cy); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#533e31'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#533e31';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText('N', cx, cy - 18);

    ctx.font = 'bold 12px monospace';
    for (const region of REGIONS) {
      if (!found.includes(region.id)) continue;
      const px = region.x * scale;
      const py = region.y * scale;
      ctx.fillStyle = '#f7e7bd';
      ctx.strokeStyle = '#3b3b31';
      ctx.lineWidth = 3;
      ctx.strokeText(region.name, px, py - 8);
      ctx.fillText(region.name, px, py - 8);
    }
    for (const dock of DOCKS) {
      if (!found.includes(dock.id)) continue;
      ctx.fillStyle = '#ffd35c';
      ctx.fillRect(dock.x * scale - 3, dock.y * scale - 3, 6, 6);
      ctx.strokeStyle = '#41352b';
      ctx.strokeRect(dock.x * scale - 3, dock.y * scale - 3, 6, 6);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#f7e7bd';
      ctx.strokeText(dock.name, dock.x * scale + 7, dock.y * scale - 2);
      ctx.fillText(dock.name, dock.x * scale + 7, dock.y * scale - 2);
      ctx.textAlign = 'center';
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
      ctx.fillText('SEARCH SOUTH WATERS', 16 * scale, 26 * scale);
    }
    if (player) {
      const px = player.centerX / TILE_SIZE * scale;
      const py = player.centerY / TILE_SIZE * scale;
      ctx.fillStyle = '#202b2b';
      ctx.beginPath(); ctx.arc(px, py, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff4a8';
      ctx.beginPath(); ctx.arc(px, py, 4, 0, Math.PI * 2); ctx.fill();
    }
    document.getElementById('map-legend').textContent = showSearch
      ? 'Yellow dot: you  •  Gold squares: discovered docks  •  Dashed ring: search area from Mako’s clue'
      : 'Yellow dot: you  •  Gold squares: discovered docks  •  Explore to reveal more of the chart';
  }
}
