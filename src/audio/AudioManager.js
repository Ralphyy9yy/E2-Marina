const BASE = 'assets/audio/';

const SFX_MANIFEST = {
  footstep_grass:  'sfx/footstep_grass.wav',
  footstep_wood:   'sfx/footstep_wood.wav',
  footstep_sand:   'sfx/footstep_sand.wav',
  footstep_stone:  'sfx/footstep_stone.wav',
  ui_click:        'sfx/ui_click.wav',
  ui_confirm:      'sfx/ui_confirm.wav',
  cast:            'sfx/cast.wav',
  bite:            'sfx/bite.wav',
  catch:           'sfx/catch.wav',
  fail:            'sfx/fail.wav',
  treasure:        'sfx/treasure.wav',
  coin:            'sfx/coin.wav',
  npc_greet:       'sfx/npc_greet.wav',
  quest_complete:  'sfx/quest_complete.wav',
  boat_horn:       'sfx/boat_horn.wav',
  splash:          'sfx/splash.wav',
};

const MUSIC_FILE   = 'music/marina_theme.wav';
const AMBIENCE_FILE = 'ambience/ocean.wav';

export class AudioManager {
  constructor(musicVol = 45, sfxVol = 70) {
    this.ctx = null;
    this.musicVol = musicVol / 100;
    this.sfxVol = sfxVol / 100;
    this.started = false;
    this.loaded = false;

    // Decoded AudioBuffer cache
    this.buffers = {};

    // Persistent source nodes for looping tracks
    this.musicSource = null;
    this.musicGain = null;
    this.ambienceSource = null;
    this.ambienceGain = null;
  }

  /**
   * Unlock the AudioContext (must be called on first user gesture).
   */
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.started) {
      this.started = true;
      this._loadAll();
    }
  }

  async _loadAll() {
    if (this.loaded) return;
    this.loaded = true;

    // Load all SFX buffers in parallel
    const entries = Object.entries(SFX_MANIFEST);
    const sfxPromises = entries.map(async ([key, path]) => {
      try {
        const buf = await this._fetchAndDecode(BASE + path);
        this.buffers[key] = buf;
      } catch (e) {
        console.warn(`[Audio] Failed to load SFX: ${key}`, e);
      }
    });

    // Load music
    const musicPromise = this._fetchAndDecode(BASE + MUSIC_FILE).then((buf) => {
      this.buffers._music = buf;
    }).catch((e) => console.warn('[Audio] Failed to load music', e));

    // Load ambience
    const ambiencePromise = this._fetchAndDecode(BASE + AMBIENCE_FILE).then((buf) => {
      this.buffers._ambience = buf;
    }).catch((e) => console.warn('[Audio] Failed to load ambience', e));

    await Promise.all([...sfxPromises, musicPromise, ambiencePromise]);

    console.log(`[Audio] Loaded ${Object.keys(this.buffers).length} audio buffers.`);

    // Start looping tracks
    this._startMusic();
    this._startAmbience();
  }

  async _fetchAndDecode(url) {
    const resp = await fetch(url);
    if (!resp.ok) throw new Error(`HTTP ${resp.status} for ${url}`);
    const arrayBuf = await resp.arrayBuffer();
    return this.ctx.decodeAudioData(arrayBuf);
  }

  // ── Looping tracks ────────────────────────────────────────────────

  _startMusic() {
    if (!this.buffers._music || !this.ctx) return;
    if (this.musicSource) return; // already playing

    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = this.musicVol * 0.5; // music sits quietly under gameplay
    this.musicGain.connect(this.ctx.destination);

    this.musicSource = this.ctx.createBufferSource();
    this.musicSource.buffer = this.buffers._music;
    this.musicSource.loop = true;
    this.musicSource.connect(this.musicGain);
    this.musicSource.start(0);
  }

  _startAmbience() {
    if (!this.buffers._ambience || !this.ctx) return;
    if (this.ambienceSource) return;

    this.ambienceGain = this.ctx.createGain();
    this.ambienceGain.gain.value = this.musicVol * 0.35; // softer than music
    this.ambienceGain.connect(this.ctx.destination);

    this.ambienceSource = this.ctx.createBufferSource();
    this.ambienceSource.buffer = this.buffers._ambience;
    this.ambienceSource.loop = true;
    this.ambienceSource.connect(this.ambienceGain);
    this.ambienceSource.start(0);
  }

  // ── Volume controls ───────────────────────────────────────────────

  setMusicVolume(val) {
    this.musicVol = Math.max(0, Math.min(1, val / 100));
    if (this.musicGain) {
      this.musicGain.gain.setTargetAtTime(this.musicVol * 0.5, this.ctx.currentTime, 0.08);
    }
    if (this.ambienceGain) {
      this.ambienceGain.gain.setTargetAtTime(this.musicVol * 0.35, this.ctx.currentTime, 0.08);
    }
  }

  setSfxVolume(val) {
    this.sfxVol = Math.max(0, Math.min(1, val / 100));
  }

  // ── SFX playback ──────────────────────────────────────────────────

  /**
   * Play a named sound effect.
   * Legacy API names are mapped to real WAV buffer keys.
   */
  play(name) {
    if (!this.ctx || this.sfxVol <= 0.01) return;

    // Map old synth API names → new buffer keys
    const keyMap = {
      step:      null,         // handled by playStep()
      ui:        'ui_click',
      cast:      'cast',
      bite:      'bite',
      catch:     'catch',
      fail:      'fail',
      treasure:  'treasure',
      coin:      'coin',
      npc:       'npc_greet',
      quest:     'quest_complete',
      boat:      'boat_horn',
      splash:    'splash',
    };

    const key = keyMap[name] ?? name;
    if (!key) return;

    this._playSfx(key, this.sfxVol);
  }

  /**
   * Play a surface-aware footstep.
   * @param {'grass'|'wood'|'sand'|'stone'|'dirt'} surface
   */
  playStep(surface = 'grass') {
    if (!this.ctx || this.sfxVol <= 0.01) return;

    const surfaceMap = {
      grass: 'footstep_grass',
      wood:  'footstep_wood',
      dock:  'footstep_wood',
      bridge: 'footstep_wood',
      sand:  'footstep_sand',
      stone: 'footstep_stone',
      dirt:  'footstep_grass',  // dirt uses grass with slight pitch shift
    };

    const key = surfaceMap[surface] || 'footstep_grass';
    // Add slight pitch randomization for natural feel, keep footsteps subtle
    const pitch = 0.9 + Math.random() * 0.2;
    this._playSfx(key, this.sfxVol * 0.14, pitch);
  }

  _playSfx(key, volume, playbackRate = 1.0) {
    const buffer = this.buffers[key];
    if (!buffer) return;

    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = playbackRate;

    const gainNode = this.ctx.createGain();
    gainNode.gain.value = volume;
    source.connect(gainNode);
    gainNode.connect(this.ctx.destination);
    source.start(0);
  }

  // ── Cleanup ───────────────────────────────────────────────────────

  destroy() {
    if (this.musicSource) { try { this.musicSource.stop(); } catch {} }
    if (this.ambienceSource) { try { this.ambienceSource.stop(); } catch {} }
    if (this.ctx) this.ctx.close().catch(() => {});
  }
}
