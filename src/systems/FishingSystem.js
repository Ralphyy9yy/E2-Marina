import { TILE_SIZE } from '../world/mapData.js';

export const FISH_TYPES = [
  { id: 'blue', name: 'Small Blue Fish', rarity: 'Common', coins: 5, weight: 34 },
  { id: 'silver', name: 'Silver Fish', rarity: 'Common', coins: 8, weight: 28 },
  { id: 'orange', name: 'Orange Fish', rarity: 'Common', coins: 10, weight: 22 },
  { id: 'gold', name: 'Golden Fish', rarity: 'Rare', coins: 25, weight: 11 },
  { id: 'crystal', name: 'Crystal Fish', rarity: 'Rare', coins: 40, weight: 5 },
];

export class FishingSystem {
  constructor(state, audio, mapRenderer) {
    this.state = state;
    this.audio = audio;
    this.mapRenderer = mapRenderer;

    this.phase = 'idle'; // 'idle' | 'waiting' | 'bite' | 'result'
    this.timer = 0;
    this.bobberX = 0;
    this.bobberY = 0;
    this.spot = null;
    this.player = null;
    this.onResult = null;
  }

  isActive() {
    return this.phase !== 'idle';
  }

  start(player, spot, onResult) {
    if (this.phase !== 'idle') return;
    this.player = player;
    this.spot = spot;
    this.onResult = onResult;

    player.fishing = true;
    player.dir = spot.dir;

    const offsetX = spot.dir === 'right' ? 26 : 0;
    const offsetY = spot.dir === 'down' ? 24 : 4;
    this.bobberX = player.centerX + offsetX;
    this.bobberY = player.centerY + offsetY;

    this.phase = 'waiting';
    this.timer = 1.4 + Math.random() * 2.1;
    this.audio.play('cast');
  }

  handleAction() {
    if (this.phase === 'waiting') {
      // Pulled too early
      this.finish(null, 'Pulled too early!');
      return true;
    }
    if (this.phase === 'bite') {
      const fish = this.rollFish();
      this.state.fish[fish.id] = (this.state.fish[fish.id] || 0) + 1;
      this.state.coins += fish.coins;
      this.audio.play('splash');
      this.audio.play(fish.rarity === 'Rare' ? 'treasure' : 'catch');
      this.mapRenderer.addSparkle(this.bobberX, this.bobberY, '#7ad8eb', 12);
      this.finish(fish, null);
      return true;
    }
    return false;
  }

  rollFish() {
    const fromBoat = Boolean(this.player?.inBoat && this.state.boatUpgrades?.net);
    const weights = FISH_TYPES.map((fish) =>
      fromBoat && fish.rarity === 'Rare' ? fish.weight * 2 : fish.weight
    );
    const total = weights.reduce((sum, weight) => sum + weight, 0);
    let r = Math.random() * total;
    for (let i = 0; i < FISH_TYPES.length; i++) {
      r -= weights[i];
      if (r <= 0) return FISH_TYPES[i];
    }
    return FISH_TYPES[0];
  }

  finish(fish, failMsg) {
    if (this.player) this.player.fishing = false;
    this.phase = 'idle';
    if (failMsg) this.audio.play('fail');
    if (this.onResult) this.onResult(fish, failMsg);
  }

  update(dt) {
    if (this.phase === 'idle') return;
    this.timer -= dt;
    if (this.phase === 'waiting' && this.timer <= 0) {
      this.phase = 'bite';
      this.timer = 1.35; // generous reaction window
      this.audio.play('bite');
    } else if (this.phase === 'bite' && this.timer <= 0) {
      this.finish(null, 'The fish got away!');
    }
  }

  render(ctx, time) {
    if (this.phase === 'idle' || !this.player) return;

    // Rod tip position
    const rodX =
      this.player.dir === 'right' ? this.player.centerX + 10 : this.player.centerX + 3;
    const rodY = this.player.centerY - 6;

    // Fishing rod
    ctx.strokeStyle = '#6b3f22';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(this.player.centerX + 2, this.player.centerY - 2);
    ctx.lineTo(rodX, rodY);
    ctx.stroke();

    // Fishing line
    const bobOffset =
      this.phase === 'bite' ? Math.sin(time * 28) * 2 : Math.sin(time * 4) * 1;
    const bx = Math.round(this.bobberX);
    const by = Math.round(this.bobberY + bobOffset);

    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(rodX, rodY);
    ctx.lineTo(bx, by);
    ctx.stroke();

    // Water ripple around bobber
    const r = 3 + ((time * (this.phase === 'bite' ? 6 : 2.5)) % 5);
    ctx.strokeStyle = this.phase === 'bite' ? '#ffe066' : 'rgba(182, 240, 247, 0.85)';
    ctx.beginPath();
    ctx.ellipse(bx, by + 2, r, r * 0.5, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Bobber
    ctx.fillStyle = '#e04838';
    ctx.fillRect(bx - 2, by - 2, 4, 3);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(bx - 2, by + 1, 4, 2);

    // Bite alert '!'
    if (this.phase === 'bite') {
      ctx.fillStyle = '#142436';
      ctx.fillRect(this.player.centerX - 5, this.player.centerY - 28, 10, 12);
      ctx.strokeStyle = '#ffe066';
      ctx.strokeRect(this.player.centerX - 5, this.player.centerY - 28, 10, 12);
      ctx.fillStyle = '#ffe066';
      ctx.font = 'bold 9px "Courier New", monospace';
      ctx.fillText('!', this.player.centerX - 2, this.player.centerY - 19);
    }
  }
}
