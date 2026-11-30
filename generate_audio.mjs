/**
 * E2 Marina — Procedural Audio Generator
 * Generates all game WAV sound effects + background music & ocean ambience.
 * Run with: node generate_audio.mjs
 * All output goes to assets/audio/
 */
import fs from 'fs';
import path from 'path';

const SAMPLE_RATE = 44100;

// ── WAV file writer ──────────────────────────────────────────────────
function writeWav(filePath, samples, sampleRate = SAMPLE_RATE, channels = 1) {
  const dir = path.dirname(filePath);
  fs.mkdirSync(dir, { recursive: true });

  const bitsPerSample = 16;
  const byteRate = sampleRate * channels * (bitsPerSample / 8);
  const blockAlign = channels * (bitsPerSample / 8);
  const dataSize = samples.length * (bitsPerSample / 8);
  const fileSize = 36 + dataSize;

  const buf = Buffer.alloc(44 + dataSize);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(fileSize, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16); // chunk size
  buf.writeUInt16LE(1, 20);  // PCM
  buf.writeUInt16LE(channels, 22);
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(byteRate, 28);
  buf.writeUInt16LE(blockAlign, 32);
  buf.writeUInt16LE(bitsPerSample, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(dataSize, 40);

  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    const val = clamped < 0 ? clamped * 32768 : clamped * 32767;
    buf.writeInt16LE(Math.round(val), 44 + i * 2);
  }

  fs.writeFileSync(filePath, buf);
  console.log(`  ✓ ${path.relative('.', filePath)} (${(buf.length / 1024).toFixed(1)} KB)`);
}

// ── Synth helpers ────────────────────────────────────────────────────
function sine(t, freq) { return Math.sin(2 * Math.PI * freq * t); }
function square(t, freq) { return sine(t, freq) >= 0 ? 1 : -1; }
function triangle(t, freq) { const p = (t * freq) % 1; return 4 * Math.abs(p - 0.5) - 1; }
function sawtooth(t, freq) { return 2 * ((t * freq) % 1) - 1; }
function noise() { return Math.random() * 2 - 1; }
function lerp(a, b, t) { return a + (b - a) * t; }
function clamp(v, lo = -1, hi = 1) { return Math.max(lo, Math.min(hi, v)); }
function env(t, attack, sustain, release, total) {
  if (t < attack) return t / attack;
  if (t < attack + sustain) return 1;
  if (t < total) return 1 - (t - attack - sustain) / release;
  return 0;
}

function generate(duration, fn) {
  const len = Math.round(duration * SAMPLE_RATE);
  const out = new Float64Array(len);
  for (let i = 0; i < len; i++) {
    out[i] = fn(i / SAMPLE_RATE, i, len);
  }
  return out;
}

function mix(...arrays) {
  const maxLen = Math.max(...arrays.map(a => a.length));
  const out = new Float64Array(maxLen);
  for (const arr of arrays) {
    for (let i = 0; i < arr.length; i++) out[i] += arr[i];
  }
  return out;
}

function gain(arr, vol) {
  const out = new Float64Array(arr.length);
  for (let i = 0; i < arr.length; i++) out[i] = arr[i] * vol;
  return out;
}

function offset(arr, delaySec) {
  const off = Math.round(delaySec * SAMPLE_RATE);
  const out = new Float64Array(arr.length + off);
  for (let i = 0; i < arr.length; i++) out[i + off] = arr[i];
  return out;
}

function lowpass(arr, cutoff) {
  const rc = 1 / (2 * Math.PI * cutoff);
  const dt = 1 / SAMPLE_RATE;
  const alpha = dt / (rc + dt);
  const out = new Float64Array(arr.length);
  out[0] = arr[0];
  for (let i = 1; i < arr.length; i++) {
    out[i] = out[i - 1] + alpha * (arr[i] - out[i - 1]);
  }
  return out;
}

function normalize(arr, peak = 0.95) {
  let max = 0;
  for (let i = 0; i < arr.length; i++) max = Math.max(max, Math.abs(arr[i]));
  if (max === 0) return arr;
  const scale = peak / max;
  const out = new Float64Array(arr.length);
  for (let i = 0; i < arr.length; i++) out[i] = arr[i] * scale;
  return out;
}

function fadeOut(arr, fadeSec) {
  const fadeLen = Math.round(fadeSec * SAMPLE_RATE);
  const out = new Float64Array(arr);
  for (let i = 0; i < fadeLen && (arr.length - fadeLen + i) < arr.length; i++) {
    const idx = arr.length - fadeLen + i;
    if (idx >= 0) out[idx] *= 1 - i / fadeLen;
  }
  return out;
}

function fadeIn(arr, fadeSec) {
  const fadeLen = Math.round(fadeSec * SAMPLE_RATE);
  const out = new Float64Array(arr);
  for (let i = 0; i < fadeLen && i < arr.length; i++) {
    out[i] *= i / fadeLen;
  }
  return out;
}

// ── SFX generators ───────────────────────────────────────────────────

function genFootstepGrass() {
  return normalize(generate(0.12, (t) => {
    const e = env(t, 0.005, 0.02, 0.095, 0.12);
    return (noise() * 0.6 + sine(t, 95) * 0.15) * e;
  }));
}

function genFootstepWood() {
  return normalize(generate(0.1, (t) => {
    const e = env(t, 0.002, 0.015, 0.083, 0.1);
    const knock = sine(t, 220) * Math.exp(-t * 50) * 0.7;
    const tap = noise() * 0.2 * Math.exp(-t * 30);
    return (knock + tap) * e;
  }));
}

function genFootstepSand() {
  return normalize(lowpass(generate(0.14, (t) => {
    const e = env(t, 0.008, 0.03, 0.102, 0.14);
    return noise() * 0.75 * e;
  }), 2800));
}

function genFootstepStone() {
  return normalize(generate(0.09, (t) => {
    const e = env(t, 0.002, 0.012, 0.076, 0.09);
    const click = sine(t, 480) * Math.exp(-t * 80) * 0.6;
    const grit = noise() * 0.15 * Math.exp(-t * 40);
    return (click + grit) * e;
  }));
}

function genUIClick() {
  return normalize(generate(0.06, (t) => {
    const e = env(t, 0.001, 0.01, 0.049, 0.06);
    return square(t, 800 - t * 2000) * 0.35 * e;
  }));
}

function genUIConfirm() {
  return normalize(generate(0.12, (t) => {
    const e = env(t, 0.003, 0.03, 0.087, 0.12);
    const f = t < 0.04 ? 600 : 900;
    return triangle(t, f) * 0.4 * e;
  }));
}

function genCast() {
  return normalize(generate(0.35, (t) => {
    const e = env(t, 0.01, 0.05, 0.29, 0.35);
    const whoosh = noise() * 0.35 * Math.exp(-t * 6);
    const swing = sine(t, 300 + t * 600) * 0.3 * Math.exp(-t * 8);
    const splash = noise() * 0.25 * Math.max(0, t - 0.18) * 5 * Math.exp(-(t - 0.2) * 15);
    return (whoosh + swing + splash) * e;
  }));
}

function genBite() {
  return normalize(generate(0.2, (t) => {
    const e = env(t, 0.002, 0.04, 0.158, 0.2);
    const alert1 = square(t, 880) * 0.3 * Math.exp(-t * 20);
    const alert2 = square(t, 1100) * 0.25 * Math.max(0, 1 - Math.abs(t - 0.08) * 30);
    const splash = noise() * 0.15 * Math.exp(-t * 12);
    return (alert1 + alert2 + splash) * e;
  }));
}

function genCatch() {
  const n1 = generate(0.12, (t) => triangle(t, 523.25) * env(t, 0.005, 0.04, 0.075, 0.12) * 0.4);
  const n2 = generate(0.12, (t) => triangle(t, 659.25) * env(t, 0.005, 0.04, 0.075, 0.12) * 0.4);
  const n3 = generate(0.22, (t) => triangle(t, 783.99) * env(t, 0.005, 0.08, 0.135, 0.22) * 0.45);
  return normalize(mix(n1, offset(n2, 0.1), offset(n3, 0.2)));
}

function genFail() {
  return normalize(generate(0.3, (t) => {
    const e = env(t, 0.005, 0.06, 0.235, 0.3);
    const f = 320 - t * 400;
    return sawtooth(t, Math.max(80, f)) * 0.3 * e;
  }));
}

function genTreasure() {
  const n1 = generate(0.11, (t) => square(t, 523.25) * env(t, 0.004, 0.04, 0.066, 0.11) * 0.3);
  const n2 = generate(0.11, (t) => square(t, 659.25) * env(t, 0.004, 0.04, 0.066, 0.11) * 0.3);
  const n3 = generate(0.11, (t) => square(t, 783.99) * env(t, 0.004, 0.04, 0.066, 0.11) * 0.3);
  const n4 = generate(0.35, (t) => triangle(t, 1046.5) * env(t, 0.005, 0.1, 0.245, 0.35) * 0.45);
  const sparkle = generate(0.5, (t) => sine(t, 2200 + sine(t, 6) * 400) * 0.08 * Math.exp(-t * 4));
  return normalize(mix(n1, offset(n2, 0.1), offset(n3, 0.2), offset(n4, 0.3), offset(sparkle, 0.15)));
}

function genCoin() {
  return normalize(generate(0.18, (t) => {
    const e = env(t, 0.002, 0.03, 0.148, 0.18);
    const ping = sine(t, 1800) * 0.3 * Math.exp(-t * 25);
    const ring = sine(t, 2400) * 0.15 * Math.exp(-t * 20);
    return (ping + ring) * e;
  }));
}

function genNPCGreet() {
  return normalize(generate(0.15, (t) => {
    const e = env(t, 0.004, 0.04, 0.106, 0.15);
    const chirp = triangle(t, 500 + t * 800) * 0.35 * e;
    return chirp;
  }));
}

function genQuestComplete() {
  // Celebratory fanfare: C-E-G-C5
  const notes = [
    { f: 523.25, start: 0, dur: 0.15 },
    { f: 659.25, start: 0.12, dur: 0.15 },
    { f: 783.99, start: 0.24, dur: 0.15 },
    { f: 1046.5, start: 0.36, dur: 0.4 },
  ];
  let combined = new Float64Array(Math.round(0.8 * SAMPLE_RATE));
  for (const n of notes) {
    const seg = generate(n.dur, (t) => {
      return (triangle(t, n.f) * 0.3 + square(t, n.f) * 0.1) * env(t, 0.005, n.dur * 0.4, n.dur * 0.55, n.dur);
    });
    const shifted = offset(seg, n.start);
    combined = mix(combined, shifted);
  }
  const shimmer = generate(0.8, (t) => sine(t, 3000 + sine(t, 7) * 600) * 0.04 * Math.exp(-t * 3));
  return normalize(mix(combined, shimmer));
}

function genBoatHorn() {
  return normalize(lowpass(generate(0.6, (t) => {
    const e = env(t, 0.05, 0.3, 0.25, 0.6);
    return (sawtooth(t, 180) * 0.25 + sawtooth(t, 182) * 0.2 + noise() * 0.03) * e;
  }), 1200));
}

function genSplash() {
  return normalize(lowpass(generate(0.4, (t) => {
    const e = env(t, 0.008, 0.08, 0.312, 0.4);
    const burst = noise() * 0.6 * Math.exp(-t * 10);
    const bubbles = noise() * 0.2 * sine(t, 15) * Math.max(0, t - 0.1) * 3;
    return (burst + bubbles) * e;
  }), 4000));
}

// ── Ocean Ambience ───────────────────────────────────────────────────
function genOceanAmbience() {
  const duration = 15; // 15-second seamless loop
  const raw = generate(duration, (t) => {
    // Layered wave crashes
    const wave1 = noise() * 0.18 * (0.5 + 0.5 * sine(t, 0.12));
    const wave2 = noise() * 0.14 * (0.5 + 0.5 * sine(t + 2.5, 0.08));
    const wave3 = noise() * 0.1 * (0.5 + 0.5 * sine(t + 5.1, 0.17));
    // Deep swell
    const swell = sine(t, 42 + sine(t, 0.07) * 8) * 0.06 * (0.5 + 0.5 * sine(t, 0.1));
    // Gentle wind
    const wind = noise() * 0.05 * (0.6 + 0.4 * sine(t, 0.04));
    return wave1 + wave2 + wave3 + swell + wind;
  });
  const filtered = lowpass(raw, 1800);
  // Crossfade loop splice (2-second overlap)
  const crossfade = 2;
  const cfSamples = Math.round(crossfade * SAMPLE_RATE);
  const result = new Float64Array(filtered.length);
  for (let i = 0; i < filtered.length; i++) result[i] = filtered[i];
  for (let i = 0; i < cfSamples; i++) {
    const t = i / cfSamples;
    const tailIdx = filtered.length - cfSamples + i;
    result[i] = lerp(filtered[tailIdx], filtered[i], t);
  }
  return normalize(fadeIn(result, 0.3));
}

// ── Background Music ─────────────────────────────────────────────────
function genBackgroundMusic() {
  const bpm = 92;
  const beatDur = 60 / bpm;
  const barDur = beatDur * 4;
  const totalBars = 16;
  const duration = barDur * totalBars;

  // Chord progressions (2 bars each, repeated twice = 16 bars)
  // Pattern: C - Am - F - G (classic warm adventure)
  const chords = [
    { root: 261.63, third: 329.63, fifth: 392.0 },   // C major
    { root: 220.0,  third: 261.63, fifth: 329.63 },   // A minor
    { root: 174.61, third: 220.0,  fifth: 261.63 },   // F major
    { root: 196.0,  third: 246.94, fifth: 293.66 },   // G major
  ];

  // Melody notes (simple pentatonic-ish, one per beat)
  const melody = [
    523.25, 587.33, 659.25, 587.33,   // Bar 1-2 (over C)
    523.25, 440.0,  392.0,  440.0,
    523.25, 493.88, 440.0,  392.0,    // Bar 3-4 (over Am)
    440.0,  392.0,  349.23, 392.0,
    349.23, 392.0,  440.0,  523.25,   // Bar 5-6 (over F)
    440.0,  392.0,  349.23, 329.63,
    392.0,  440.0,  493.88, 523.25,   // Bar 7-8 (over G)
    587.33, 523.25, 493.88, 440.0,

    523.25, 659.25, 587.33, 523.25,   // Bar 9-10 (over C) - variation
    587.33, 523.25, 440.0,  392.0,
    440.0,  523.25, 493.88, 440.0,    // Bar 11-12 (over Am)
    392.0,  349.23, 329.63, 349.23,
    349.23, 440.0,  523.25, 587.33,   // Bar 13-14 (over F)
    523.25, 440.0,  392.0,  349.23,
    392.0,  493.88, 523.25, 587.33,   // Bar 15-16 (over G) → resolve
    659.25, 587.33, 523.25, 523.25,
  ];

  // Build layers
  // Layer 1: Soft pad (sustained chords)
  const pad = generate(duration, (t) => {
    const barIdx = Math.floor(t / (barDur * 2)) % 4;
    const chord = chords[barIdx];
    const vol = 0.055;
    return (
      sine(t, chord.root) * vol +
      sine(t, chord.third) * vol * 0.75 +
      sine(t, chord.fifth) * vol * 0.6 +
      sine(t, chord.root / 2) * vol * 0.4  // sub bass
    );
  });

  // Layer 2: Melody (triangle wave, gentle)
  const melodyTrack = generate(duration, (t) => {
    const noteIdx = Math.floor(t / beatDur);
    if (noteIdx >= melody.length) return 0;
    const freq = melody[noteIdx];
    const noteT = (t % beatDur);
    const e = env(noteT, 0.015, beatDur * 0.45, beatDur * 0.5, beatDur);
    return triangle(t, freq) * 0.11 * e;
  });

  // Layer 3: Soft arpeggio (8th notes, triangle)
  const arp = generate(duration, (t) => {
    const barIdx = Math.floor(t / (barDur * 2)) % 4;
    const chord = chords[barIdx];
    const eighthDur = beatDur / 2;
    const noteInBar = Math.floor((t % barDur) / eighthDur) % 8;
    const arpNotes = [chord.root * 2, chord.fifth, chord.third, chord.root * 2,
                      chord.fifth * 2, chord.third, chord.root * 2, chord.fifth];
    const freq = arpNotes[noteInBar];
    const noteT = (t % eighthDur);
    const e = env(noteT, 0.008, eighthDur * 0.3, eighthDur * 0.6, eighthDur);
    return triangle(t, freq) * 0.045 * e;
  });

  // Layer 4: Very subtle hi-hat rhythm
  const hat = generate(duration, (t) => {
    const noteT = t % beatDur;
    if (noteT > 0.04) return 0;
    return noise() * 0.025 * (1 - noteT / 0.04);
  });

  // Layer 5: Bass plucks
  const bass = generate(duration, (t) => {
    const barIdx = Math.floor(t / (barDur * 2)) % 4;
    const chord = chords[barIdx];
    const noteT = t % (beatDur * 2);
    const e = env(noteT, 0.008, 0.08, beatDur * 2 - 0.1, beatDur * 2);
    return triangle(t, chord.root / 2) * 0.08 * e;
  });

  const combined = normalize(lowpass(mix(pad, melodyTrack, arp, hat, bass), 6000), 0.85);
  // Crossfade for seamless loop (match bar boundary)
  const cfDur = barDur * 2; // 2 bars crossfade
  const cfSamples = Math.round(cfDur * SAMPLE_RATE);
  const result = new Float64Array(combined.length);
  for (let i = 0; i < combined.length; i++) result[i] = combined[i];
  for (let i = 0; i < cfSamples; i++) {
    const t = i / cfSamples;
    const tailIdx = combined.length - cfSamples + i;
    if (tailIdx >= 0 && tailIdx < combined.length) {
      result[i] = lerp(combined[tailIdx], combined[i], t);
    }
  }
  return fadeIn(fadeOut(result, 0.5), 0.5);
}

// ── Main ─────────────────────────────────────────────────────────────
console.log('\n🎵 E2 Marina — Generating Audio Assets...\n');

const sfxDir = 'assets/audio/sfx';
const musicDir = 'assets/audio/music';
const ambienceDir = 'assets/audio/ambience';

// SFX
writeWav(`${sfxDir}/footstep_grass.wav`, genFootstepGrass());
writeWav(`${sfxDir}/footstep_wood.wav`, genFootstepWood());
writeWav(`${sfxDir}/footstep_sand.wav`, genFootstepSand());
writeWav(`${sfxDir}/footstep_stone.wav`, genFootstepStone());
writeWav(`${sfxDir}/ui_click.wav`, genUIClick());
writeWav(`${sfxDir}/ui_confirm.wav`, genUIConfirm());
writeWav(`${sfxDir}/cast.wav`, genCast());
writeWav(`${sfxDir}/bite.wav`, genBite());
writeWav(`${sfxDir}/catch.wav`, genCatch());
writeWav(`${sfxDir}/fail.wav`, genFail());
writeWav(`${sfxDir}/treasure.wav`, genTreasure());
writeWav(`${sfxDir}/coin.wav`, genCoin());
writeWav(`${sfxDir}/npc_greet.wav`, genNPCGreet());
writeWav(`${sfxDir}/quest_complete.wav`, genQuestComplete());
writeWav(`${sfxDir}/boat_horn.wav`, genBoatHorn());
writeWav(`${sfxDir}/splash.wav`, genSplash());

// Music
writeWav(`${musicDir}/marina_theme.wav`, genBackgroundMusic());

// Ambience
writeWav(`${ambienceDir}/ocean.wav`, genOceanAmbience());

console.log('\n✅ All audio assets generated!\n');
