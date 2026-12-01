import { FISH_TYPES } from '../systems/FishingSystem.js';
import { TREASURE_DEFS } from '../systems/TreasureSystem.js';

const LOOKOUT_VIEWS = [
  { name: 'NORTH · OPEN SEA', description: 'Beyond the beacon, the open sea stretches to the horizon.' },
  { name: 'EAST · LOST PALM ISLE', description: 'The palms and village of Lost Palm Isle sit across the water.' },
  { name: 'SOUTH · HARBOR', description: 'Boats, piers, and the southern shore spread out below.' },
  { name: 'WEST · E2 MARINA', description: 'The town and its paths lead back toward the main marina.' },
];

export class GameUI {
  constructor(state, questManager, audio, onResetSave, atlas) {
    this.state = state;
    this.questManager = questManager;
    this.audio = audio;
    this.onResetSave = onResetSave;
    this.atlas = atlas;

    this.coinsEl = document.getElementById('coins-value');
    this.treasuresEl = document.getElementById('treasures-value');
    this.fishEl = document.getElementById('fish-value');
    this.questPillEl = document.getElementById('quest-pill');
    this.questPillTextEl = document.getElementById('quest-pill-text');
    this.toastContainer = document.getElementById('toast-container');

    this.controlsHint = document.getElementById('controls-hint');
    document.getElementById('btn-dismiss-hint').addEventListener('click', () => {
      this.controlsHint.classList.add('hidden');
    });

    this.invModal = document.getElementById('inventory-modal');
    this.treasureModal = document.getElementById('treasure-modal');
    this.treasureFoundModal = document.getElementById('treasure-found-modal');
    this.lookoutModal = document.getElementById('lookout-modal');
    this.lookoutDirection = 0;
    this.pauseModal = document.getElementById('pause-modal');

    document.getElementById('hud-treasures').addEventListener('click', () => this.toggleTreasureProgress());
    document.getElementById('btn-close-treasures').addEventListener('click', () => this.closeModals());
    document.getElementById('btn-close-treasure-found').addEventListener('click', () => this.closeModals());
    document.getElementById('btn-continue-treasure').addEventListener('click', () => this.closeModals());
    document.getElementById('btn-close-lookout').addEventListener('click', () => this.closeModals());
    document.getElementById('btn-leave-lookout').addEventListener('click', () => this.closeModals());
    document.getElementById('btn-look-left').addEventListener('click', () => this.turnLookout(-1));
    document.getElementById('btn-look-right').addEventListener('click', () => this.turnLookout(1));
    document.getElementById('btn-inventory').addEventListener('click', () => this.toggleInventory());
    document.getElementById('btn-close-inventory').addEventListener('click', () => this.closeModals());
    document.getElementById('btn-pause').addEventListener('click', () => this.togglePause());
    document.getElementById('btn-close-pause').addEventListener('click', () => this.closeModals());
    document.getElementById('btn-resume').addEventListener('click', () => this.closeModals());

    const musicInput = document.getElementById('opt-music-vol');
    const sfxInput = document.getElementById('opt-sfx-vol');
    musicInput.value = String(this.state.musicVol);
    sfxInput.value = String(this.state.sfxVol);

    musicInput.addEventListener('input', (e) => {
      this.state.musicVol = Number(e.target.value);
      this.audio.setMusicVolume(this.state.musicVol);
    });
    sfxInput.addEventListener('input', (e) => {
      this.state.sfxVol = Number(e.target.value);
      this.audio.setSfxVolume(this.state.sfxVol);
    });

    document.getElementById('btn-reset-save').addEventListener('click', () => {
      this.closeModals();
      this.onResetSave();
    });

    this.refreshHUD();
  }

  isModalOpen() {
    return (
      !this.invModal.classList.contains('hidden') ||
      !this.treasureModal.classList.contains('hidden') ||
      !this.treasureFoundModal.classList.contains('hidden') ||
      !this.lookoutModal.classList.contains('hidden') ||
      !this.pauseModal.classList.contains('hidden')
    );
  }

  closeModals() {
    this.invModal.classList.add('hidden');
    this.treasureModal.classList.add('hidden');
    this.treasureFoundModal.classList.add('hidden');
    this.lookoutModal.classList.add('hidden');
    this.pauseModal.classList.add('hidden');
    this.audio.play('ui');
  }

  isTreasureFoundOpen() {
    return !this.treasureFoundModal.classList.contains('hidden');
  }

  isLookoutOpen() {
    return !this.lookoutModal.classList.contains('hidden');
  }

  openLookout() {
    if (!this.state.lighthouseUnlocked) return;
    this.invModal.classList.add('hidden');
    this.treasureModal.classList.add('hidden');
    this.treasureFoundModal.classList.add('hidden');
    this.pauseModal.classList.add('hidden');
    this.lookoutDirection = 0;
    this.drawLookout();
    this.lookoutModal.classList.remove('hidden');
    document.getElementById('lookout-heading').focus();
  }

  turnLookout(step) {
    this.lookoutDirection = (this.lookoutDirection + step + LOOKOUT_VIEWS.length) % LOOKOUT_VIEWS.length;
    this.drawLookout();
    this.audio.play('ui');
  }

  drawLookout() {
    const canvas = document.getElementById('lookout-canvas');
    const ctx = canvas.getContext('2d');
    const view = LOOKOUT_VIEWS[this.lookoutDirection];
    const rect = (color, x, y, w, h) => { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); };
    document.getElementById('lookout-direction').textContent = view.name;
    document.getElementById('lookout-description').textContent = view.description;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    rect('#5ab6dc', 0, 0, 160, 57);
    rect('#87d5e9', 0, 18, 160, 17);
    rect('#ffe4a0', 123, 9, 9, 9);
    for (const x of [10, 61, 103]) {
      rect('#f4f7e7', x, 15 + (x % 3) * 2, 20, 3);
      rect('#f4f7e7', x + 4, 12 + (x % 3) * 2, 12, 3);
    }
    rect('#1a6289', 0, 51, 160, 29);
    rect('#287ca0', 0, 54, 160, 6);
    if (this.lookoutDirection === 0) {
      rect('#336f6b', 67, 49, 27, 4);
      rect('#508d65', 72, 47, 16, 3);
    } else {
      const east = this.lookoutDirection === 1;
      const south = this.lookoutDirection === 2;
      rect('#d4b97d', 8, east ? 48 : 46, east ? 145 : 120, 14);
      rect('#5a9c58', 12, east ? 45 : 43, east ? 136 : 115, 11);
      const trunks = east ? [31, 65, 111, 132] : south ? [18, 93] : [26, 76, 116];
      for (const x of trunks) {
        rect('#755032', x, 37, 2, 12);
        rect('#32804d', x - 5, 33, 12, 5);
        rect('#61aa52', x - 3, 31, 8, 4);
      }
      if (south) {
        rect('#845635', 26, 56, 55, 3);
        rect('#513b2c', 35, 59, 3, 8);
        rect('#513b2c', 72, 59, 3, 8);
        rect('#eee5c1', 118, 57, 8, 7);
        rect('#af7541', 113, 64, 18, 3);
      } else if (!east) {
        for (const x of [42, 91]) {
          rect('#efe2c5', x, 41, 15, 11);
          rect('#a65b45', x - 2, 37, 19, 5);
          rect('#453529', x + 6, 47, 4, 5);
        }
      } else {
        rect('#eed7ae', 76, 43, 12, 10);
        rect('#a45e43', 74, 40, 16, 4);
        rect('#eed7ae', 99, 43, 12, 10);
        rect('#a45e43', 97, 40, 16, 4);
      }
    }
    for (let y = 61; y < 80; y += 6) {
      for (let x = (y * 7) % 23; x < 160; x += 23) rect('#82c6d3', x, y, 8, 1);
    }
    rect('#3e3028', 0, 76, 160, 4);
    rect('#e8cd91', 0, 76, 160, 1);
  }

  drawCompass() {
    const ctx = document.getElementById('inv-compass-icon').getContext('2d');
    const rect = (color, x, y, w, h) => { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); };
    ctx.clearRect(0, 0, 32, 32);
    rect('#4e301d', 6, 2, 20, 28);
    rect('#4e301d', 2, 6, 28, 20);
    rect('#d99e35', 7, 3, 18, 26);
    rect('#d99e35', 3, 7, 26, 18);
    rect('#fff0bc', 8, 6, 16, 20);
    rect('#fff0bc', 6, 8, 20, 16);
    rect('#ad3e35', 15, 5, 2, 12);
    rect('#ad3e35', 13, 10, 6, 5);
    rect('#286697', 15, 16, 2, 11);
    rect('#286697', 13, 18, 6, 5);
    rect('#4e301d', 14, 14, 4, 4);
    rect('#ffe48a', 15, 15, 2, 2);
  }

  showTreasureFound(treasure, foundBarnabyKeepsake = false) {
    this.invModal.classList.add('hidden');
    this.treasureModal.classList.add('hidden');
    this.pauseModal.classList.add('hidden');
    document.getElementById('treasure-found-name').textContent = treasure.name;
    document.getElementById('treasure-found-reward').textContent = `+${treasure.coins} coins`;
    document.getElementById('treasure-found-progress').textContent =
      `${this.state.treasures.length} of ${TREASURE_DEFS.length} treasures found`;
    document.getElementById('treasure-found-next').textContent =
      this.state.treasures.length === TREASURE_DEFS.length
        ? 'All treasures found! Visit the fisherman or lighthouse.'
        : foundBarnabyKeepsake
          ? "Barnaby's keepsake found! Take it to Clara."
          : 'Keep exploring to find the rest.';
    const canvas = document.getElementById('treasure-found-icon');
    const ctx = canvas.getContext('2d');
    const sprite = treasure.sprite === 'shell' ? this.atlas.props.shell : this.atlas.props.chestOpened;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(sprite, 0, 0, canvas.width, canvas.height);
    this.treasureFoundModal.classList.remove('hidden');
    document.getElementById('treasure-found-heading').focus();
  }

  toggleInventory() {
    const willOpen = this.invModal.classList.contains('hidden');
    this.treasureModal.classList.add('hidden');
    this.treasureFoundModal.classList.add('hidden');
    this.lookoutModal.classList.add('hidden');
    this.pauseModal.classList.add('hidden');
    if (willOpen) {
      this.renderInventory();
      this.invModal.classList.remove('hidden');
    } else {
      this.invModal.classList.add('hidden');
    }
    this.audio.play('ui');
  }

  togglePause() {
    const willOpen = this.pauseModal.classList.contains('hidden');
    this.invModal.classList.add('hidden');
    this.treasureModal.classList.add('hidden');
    this.treasureFoundModal.classList.add('hidden');
    this.lookoutModal.classList.add('hidden');
    if (willOpen) {
      this.pauseModal.classList.remove('hidden');
    } else {
      this.pauseModal.classList.add('hidden');
    }
    this.audio.play('ui');
  }

  toggleTreasureProgress() {
    const willOpen = this.treasureModal.classList.contains('hidden');
    this.invModal.classList.add('hidden');
    this.treasureFoundModal.classList.add('hidden');
    this.lookoutModal.classList.add('hidden');
    this.pauseModal.classList.add('hidden');
    if (willOpen) {
      this.renderTreasureProgress();
      this.treasureModal.classList.remove('hidden');
    } else {
      this.treasureModal.classList.add('hidden');
    }
    this.audio.play('ui');
  }

  renderTreasureProgress() {
    const missionList = document.getElementById('active-missions');
    missionList.replaceChildren();
    const missions = this.questManager.getActiveMissions();
    if (missions.length === 0) {
      const item = document.createElement('li');
      item.textContent = 'All current missions complete. Explore the islands for more discoveries.';
      missionList.appendChild(item);
    }
    for (const mission of missions) {
      const item = document.createElement('li');
      const title = document.createElement('strong');
      title.textContent = mission.title;
      const objective = document.createElement('p');
      objective.textContent = mission.objective;
      item.append(title, objective);
      missionList.appendChild(item);
    }

    const missing = TREASURE_DEFS.filter((treasure) => !this.state.treasures.includes(treasure.id));
    document.getElementById('treasure-progress-text').textContent = missing.length
      ? `${this.state.treasures.length}/${TREASURE_DEFS.length} found. ${missing.length} treasure${missing.length === 1 ? '' : 's'} still missing:`
      : this.state.lighthouseUnlocked
        ? '5/5 found. The Golden Compass is in your bag.'
        : '5/5 found. Visit the lighthouse or Old Fisherman to claim the Golden Compass.';
    const list = document.getElementById('missing-treasures');
    list.replaceChildren();
    for (const treasure of missing) {
      const item = document.createElement('li');
      const name = document.createElement('strong');
      name.textContent = treasure.name;
      const clue = document.createElement('p');
      clue.textContent = treasure.clue;
      item.append(name, clue);
      list.appendChild(item);
    }
  }

  renderInventory() {
    document.getElementById('inv-quest-desc').textContent =
      this.questManager.getDetailedDescription();
    document.getElementById('inv-treasure-count').textContent =
      `${this.state.treasures.length}/5`;

    const tGrid = document.getElementById('inv-treasures-grid');
    tGrid.innerHTML = '';
    const treasureIcons = { chest: '🧰', shell: '🐚' };
    for (const [index, t] of TREASURE_DEFS.entries()) {
      const found = this.state.treasures.includes(t.id);
      const card = document.createElement('div');
      card.className = `item-card icon-card ${found ? 'collected' : 'locked'}`;
      card.title = found ? `${t.name} · +${t.coins} coins` : (this.state.treasureClues || []).includes(t.id) ? t.clue : 'Ask locals for clues';
      card.setAttribute('aria-label', found ? `${t.name}, collected` : `Treasure ${index + 1}, undiscovered`);
      card.innerHTML = `<span class="item-icon" aria-hidden="true">${found ? treasureIcons[t.sprite] || '✨' : '?'}</span><span class="item-count">${found ? `+${t.coins}c` : '···'}</span>`;
      tGrid.appendChild(card);
    }

    const fGrid = document.getElementById('inv-fish-grid');
    fGrid.innerHTML = '';
    const fishIcons = { blue: '🐟', silver: '🐠', orange: '🐡', gold: '🐟', crystal: '🐠' };
    for (const f of FISH_TYPES) {
      const count = this.state.fish[f.id] || 0;
      const card = document.createElement('div');
      card.className = `item-card icon-card ${count > 0 ? 'collected' : 'locked'}`;
      card.title = `${f.name} · ${f.rarity}`;
      card.setAttribute('aria-label', `${f.name}, caught ${count}`);
      card.innerHTML = `<span class="item-icon" aria-hidden="true">${fishIcons[f.id]}</span><span class="item-count">×${count}</span>`;
      fGrid.appendChild(card);
    }

    const speciesFound = Object.values(this.state.fish).filter((count) => count > 0).length;
    document.getElementById('inv-fish-progress').textContent =
      `${speciesFound}/${FISH_TYPES.length}`;
    const fishReward = document.getElementById('inv-fish-reward');
    fishReward.className = this.state.fishJournalRewardClaimed
      ? 'reward-box unlocked'
      : 'reward-box';
    fishReward.textContent = this.state.fishJournalRewardClaimed
      ? '✓ Claimed · +100c'
      : `Catch all ${FISH_TYPES.length} species · +100c`;

    const rewardBox = document.getElementById('inv-reward-box');
    if (this.state.lighthouseUnlocked) {
      rewardBox.className = 'reward-box unlocked';
      rewardBox.textContent = 'Claimed · +100 coins. Climb the lighthouse to look out.';
      document.getElementById('inv-compass-item').classList.remove('hidden');
      this.drawCompass();
    } else {
      rewardBox.className = 'reward-box';
      rewardBox.textContent = '🔒 Find all 5 treasures';
      document.getElementById('inv-compass-item').classList.add('hidden');
    }
  }

  refreshHUD() {
    this.coinsEl.textContent = String(this.state.coins);
    this.treasuresEl.textContent = `${this.state.treasures.length}/5`;
    document.getElementById('hud-treasures').setAttribute(
      'aria-label', `Treasures found: ${this.state.treasures.length} of 5. Show missions and treasures.`
    );
    if (!this.treasureModal.classList.contains('hidden')) this.renderTreasureProgress();
    const totalFish = Object.values(this.state.fish).reduce((a, b) => a + b, 0);
    this.fishEl.textContent = String(totalFish);
    this.questPillEl.classList.remove('hidden');
    this.questPillTextEl.textContent = this.questManager.getStatusText();
  }

  showToast(message, durationMs = 2800) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = message;
    this.toastContainer.appendChild(el);
    setTimeout(() => {
      el.remove();
    }, durationMs);
  }
}
