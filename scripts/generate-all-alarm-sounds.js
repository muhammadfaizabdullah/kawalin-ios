/**
 * Studio-grade PCM WAV synthesizer for Kawalin's 14 generated built-in alarms
 * (plus kawa_wakeup.wav = 15 built-in alarm sounds total).
 *
 * Run: node scripts/generate-all-alarm-sounds.js
 */
const fs = require('fs');
const path = require('path');

const SAMPLE_RATE = 32000;
const OUT_DIR = path.join(__dirname, '..', 'assets', 'sounds');

const NOTE_MAP = {
  C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4,
  F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9,
  'A#': 10, Bb: 10, B: 11,
};

function noteFreq(note) {
  const m = /^([A-G][#b]?)(\d)$/.exec(note);
  if (!m) throw new Error(`Invalid note: ${note}`);
  const semis = (parseInt(m[2], 10) - 4) * 12 + (NOTE_MAP[m[1]] - 9);
  return 440 * Math.pow(2, semis / 12);
}

function createBuffer(durationSec) {
  return new Float64Array(Math.floor(SAMPLE_RATE * durationSec));
}

function addReverb(buf, mix = 0.25, decay = 0.45) {
  const taps = [
    { ms: 47, gain: 0.65 },
    { ms: 89, gain: 0.50 },
    { ms: 137, gain: 0.38 },
    { ms: 199, gain: 0.28 },
    { ms: 271, gain: 0.20 },
  ];
  const wet = new Float64Array(buf.length);
  for (const tap of taps) {
    const delaySamples = Math.floor((tap.ms / 1000) * SAMPLE_RATE);
    const g = tap.gain * decay;
    for (let i = delaySamples; i < buf.length; i++) {
      wet[i] += buf[i - delaySamples] * g;
    }
  }
  // Simple low-pass smoothing on reverb tail for warmth
  let prev = 0;
  for (let i = 0; i < buf.length; i++) {
    prev = prev * 0.55 + wet[i] * 0.45;
    buf[i] = buf[i] * (1 - mix * 0.3) + prev * mix;
  }
}

function finalizeAndWrite(filename, buf, targetPeak = 0.88) {
  // Smooth loop boundaries (12ms fade-in and fade-out) to avoid clicks when looping
  const fade = Math.min(Math.floor(0.012 * SAMPLE_RATE), Math.floor(buf.length / 10));
  for (let i = 0; i < fade; i++) {
    const w = i / fade;
    buf[i] *= w;
    buf[buf.length - 1 - i] *= w;
  }

  // Peak normalize with gentle soft-clip protection
  let maxAbs = 0;
  for (let i = 0; i < buf.length; i++) {
    const a = Math.abs(buf[i]);
    if (a > maxAbs) maxAbs = a;
  }
  const scale = maxAbs > 1e-6 ? targetPeak / maxAbs : 1;

  const pcm = new Int16Array(buf.length);
  for (let i = 0; i < buf.length; i++) {
    let v = buf[i] * scale;
    // Soft tanh saturation only near ceiling
    if (Math.abs(v) > 0.92) v = Math.tanh(v);
    pcm[i] = Math.max(-32767, Math.min(32767, Math.round(v * 32767)));
  }

  const dataSize = pcm.length * 2;
  const wav = Buffer.alloc(44 + dataSize);
  wav.write('RIFF', 0);
  wav.writeUInt32LE(36 + dataSize, 4);
  wav.write('WAVE', 8);
  wav.write('fmt ', 12);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(SAMPLE_RATE, 24);
  wav.writeUInt32LE(SAMPLE_RATE * 2, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write('data', 36);
  wav.writeUInt32LE(dataSize, 40);

  for (let i = 0; i < pcm.length; i++) {
    wav.writeInt16LE(pcm[i], 44 + i * 2);
  }

  fs.mkdirSync(OUT_DIR, { recursive: true });
  const outPath = path.join(OUT_DIR, filename);
  fs.writeFileSync(outPath, wav);
  console.log(`Generated: ${filename.padEnd(28)} ${(buf.length / SAMPLE_RATE).toFixed(2)}s  (${(wav.length / 1024).toFixed(1)} KB)`);
}

// ── Instrument Voices ────────────────────────────────────────────────────────

function addBell(buf, start, dur, freq, amp = 0.5, decayRate = 3.2) {
  const s0 = Math.floor(start * SAMPLE_RATE);
  const n = Math.floor(dur * SAMPLE_RATE);
  const att = Math.floor(0.006 * SAMPLE_RATE);
  for (let i = 0; i < n && s0 + i < buf.length; i++) {
    const t = i / SAMPLE_RATE;
    const attack = i < att ? i / att : 1;
    const env = attack * Math.exp(-t * decayRate);
    // Warm celesta / tubular bell partials
    const fm = Math.sin(2 * Math.PI * freq * 2.0 * t) * Math.exp(-t * 9) * 0.45;
    const v =
      Math.sin(2 * Math.PI * freq * t + fm) * 0.68 +
      Math.sin(2 * Math.PI * freq * 2.0 * t) * 0.22 * Math.exp(-t * 2.5) +
      Math.sin(2 * Math.PI * freq * 3.0 * t) * 0.10 * Math.exp(-t * 5.0) +
      Math.sin(2 * Math.PI * freq * 4.02 * t) * 0.05 * Math.exp(-t * 8.0);
    buf[s0 + i] += v * env * amp;
  }
}

function addRhodes(buf, start, dur, freq, amp = 0.35, tremoloHz = 4.2) {
  const s0 = Math.floor(start * SAMPLE_RATE);
  const n = Math.floor(dur * SAMPLE_RATE);
  const att = Math.floor(0.01 * SAMPLE_RATE);
  const rel = Math.floor(0.14 * SAMPLE_RATE);
  for (let i = 0; i < n && s0 + i < buf.length; i++) {
    const t = i / SAMPLE_RATE;
    let env = Math.exp(-t * 1.4);
    if (i < att) env *= i / att;
    if (i > n - rel) env *= (n - i) / rel;
    const trem = 1 - 0.12 * (0.5 - 0.5 * Math.cos(2 * Math.PI * tremoloHz * t));
    const tine = Math.sin(2 * Math.PI * freq * 7.0 * t) * Math.exp(-t * 26) * 0.12;
    const v =
      Math.sin(2 * Math.PI * freq * t) * 0.72 +
      Math.sin(2 * Math.PI * freq * 2.0 * t) * 0.20 * Math.exp(-t * 2.5) +
      Math.sin(2 * Math.PI * freq * 3.0 * t) * 0.06 * Math.exp(-t * 4.5) +
      tine;
    buf[s0 + i] += v * env * trem * amp;
  }
}

function addMarimba(buf, start, dur, freq, amp = 0.6) {
  const s0 = Math.floor(start * SAMPLE_RATE);
  const n = Math.floor(dur * SAMPLE_RATE);
  const att = Math.floor(0.003 * SAMPLE_RATE);
  for (let i = 0; i < n && s0 + i < buf.length; i++) {
    const t = i / SAMPLE_RATE;
    const attack = i < att ? i / att : 1;
    // Woody marimba: fundamental + 4x harmonic (2 octaves up) with quick strike
    const v =
      Math.sin(2 * Math.PI * freq * t) * Math.exp(-t * 6.5) * 0.78 +
      Math.sin(2 * Math.PI * freq * 4.0 * t) * Math.exp(-t * 24) * 0.25 +
      Math.sin(2 * Math.PI * freq * 2.0 * t) * Math.exp(-t * 14) * 0.10;
    buf[s0 + i] += v * attack * amp;
  }
}

function addHarp(buf, start, dur, freq, amp = 0.45) {
  const s0 = Math.floor(start * SAMPLE_RATE);
  const n = Math.floor(dur * SAMPLE_RATE);
  const att = Math.floor(0.004 * SAMPLE_RATE);
  for (let i = 0; i < n && s0 + i < buf.length; i++) {
    const t = i / SAMPLE_RATE;
    const attack = i < att ? i / att : 1;
    const v =
      Math.sin(2 * Math.PI * freq * t) * Math.exp(-t * 2.3) * 0.62 +
      Math.sin(2 * Math.PI * freq * 2.0 * t) * Math.exp(-t * 3.8) * 0.24 +
      Math.sin(2 * Math.PI * freq * 3.0 * t) * Math.exp(-t * 6.2) * 0.10 +
      Math.sin(2 * Math.PI * freq * 4.0 * t) * Math.exp(-t * 9.5) * 0.05;
    buf[s0 + i] += v * attack * amp;
  }
}

function addKalimba(buf, start, dur, freq, amp = 0.55) {
  const s0 = Math.floor(start * SAMPLE_RATE);
  const n = Math.floor(dur * SAMPLE_RATE);
  const att = Math.floor(0.003 * SAMPLE_RATE);
  for (let i = 0; i < n && s0 + i < buf.length; i++) {
    const t = i / SAMPLE_RATE;
    const attack = i < att ? i / att : 1;
    // Metallic tine overtone around 2.85x + resonant hollow box fundamental
    const v =
      Math.sin(2 * Math.PI * freq * t) * Math.exp(-t * 4.2) * 0.72 +
      Math.sin(2 * Math.PI * freq * 2.85 * t) * Math.exp(-t * 19) * 0.22 +
      Math.sin(2 * Math.PI * freq * 5.4 * t) * Math.exp(-t * 38) * 0.10;
    buf[s0 + i] += v * attack * amp;
  }
}

function addPiano(buf, start, dur, freq, amp = 0.42) {
  const s0 = Math.floor(start * SAMPLE_RATE);
  const n = Math.floor(dur * SAMPLE_RATE);
  const att = Math.floor(0.005 * SAMPLE_RATE);
  const rel = Math.floor(0.08 * SAMPLE_RATE);
  for (let i = 0; i < n && s0 + i < buf.length; i++) {
    const t = i / SAMPLE_RATE;
    let env = 1;
    if (i < att) env = i / att;
    else if (i > n - rel) env = (n - i) / rel;
    const v =
      Math.sin(2 * Math.PI * freq * t) * Math.exp(-t * 2.1) * 0.56 +
      Math.sin(2 * Math.PI * freq * 2.0 * t) * Math.exp(-t * 3.2) * 0.26 +
      Math.sin(2 * Math.PI * freq * 3.0 * t) * Math.exp(-t * 4.8) * 0.12 +
      Math.sin(2 * Math.PI * freq * 4.0 * t) * Math.exp(-t * 7.0) * 0.06;
    buf[s0 + i] += v * env * amp;
  }
}

function addBrass(buf, start, dur, freq, amp = 0.4) {
  const s0 = Math.floor(start * SAMPLE_RATE);
  const n = Math.floor(dur * SAMPLE_RATE);
  const att = Math.floor(0.045 * SAMPLE_RATE);
  const rel = Math.floor(0.12 * SAMPLE_RATE);
  for (let i = 0; i < n && s0 + i < buf.length; i++) {
    const t = i / SAMPLE_RATE;
    let env = 1;
    if (i < att) env = i / att;
    else if (i > n - rel) env = (n - i) / rel;
    // Warm rich train horn brass harmonics + slight detune
    const v =
      Math.sin(2 * Math.PI * freq * t) * 0.45 +
      Math.sin(2 * Math.PI * (freq * 1.003) * t) * 0.20 +
      Math.sin(2 * Math.PI * freq * 2.0 * t) * 0.22 +
      Math.sin(2 * Math.PI * freq * 3.0 * t) * 0.12 +
      Math.sin(2 * Math.PI * freq * 4.0 * t) * 0.06;
    buf[s0 + i] += v * env * amp;
  }
}

function addSynthPulse(buf, start, dur, freq, amp = 0.55) {
  const s0 = Math.floor(start * SAMPLE_RATE);
  const n = Math.floor(dur * SAMPLE_RATE);
  const att = Math.floor(0.008 * SAMPLE_RATE);
  const rel = Math.floor(0.03 * SAMPLE_RATE);
  for (let i = 0; i < n && s0 + i < buf.length; i++) {
    const t = i / SAMPLE_RATE;
    let env = 1;
    if (i < att) env = i / att;
    else if (i > n - rel) env = (n - i) / rel;
    const v =
      Math.sin(2 * Math.PI * freq * t) * 0.65 +
      Math.sin(2 * Math.PI * freq * 2.0 * t) * 0.22 +
      Math.sin(2 * Math.PI * freq * 3.0 * t) * 0.13;
    buf[s0 + i] += v * env * amp;
  }
}

function addChiptune(buf, start, dur, freq, amp = 0.42, wave = 'square') {
  const s0 = Math.floor(start * SAMPLE_RATE);
  const n = Math.floor(dur * SAMPLE_RATE);
  const att = Math.floor(0.004 * SAMPLE_RATE);
  const rel = Math.floor(0.025 * SAMPLE_RATE);
  for (let i = 0; i < n && s0 + i < buf.length; i++) {
    const t = i / SAMPLE_RATE;
    let env = 1;
    if (i < att) env = i / att;
    else if (i > n - rel) env = (n - i) / rel;
    let v = 0;
    if (wave === 'square') {
      // Band-limited warm square (odd harmonics 1, 3, 5, 7)
      v =
        Math.sin(2 * Math.PI * freq * t) * 0.72 +
        Math.sin(2 * Math.PI * freq * 3 * t) * 0.24 +
        Math.sin(2 * Math.PI * freq * 5 * t) * 0.12 +
        Math.sin(2 * Math.PI * freq * 7 * t) * 0.06;
    } else {
      // Warm triangle
      v =
        Math.sin(2 * Math.PI * freq * t) * 0.85 -
        Math.sin(2 * Math.PI * freq * 3 * t) * 0.10 +
        Math.sin(2 * Math.PI * freq * 5 * t) * 0.03;
    }
    buf[s0 + i] += v * env * amp;
  }
}

// ── 14 Generated Alarm Sounds ────────────────────────────────────────────────

// 1. chime_soft -> alarm_soft.wav : Embun Pagi (Soft Chime)
function genEmbunPagi() {
  const buf = createBuffer(3.2);
  const seq = [
    ['C5', 0.00, 1.4],
    ['E5', 0.22, 1.3],
    ['G5', 0.44, 1.3],
    ['B5', 0.66, 1.4],
    ['D6', 0.90, 1.6],
    ['G5', 1.50, 1.2],
    ['C6', 1.75, 1.35],
  ];
  // Soft warm pad underneath
  addRhodes(buf, 0.0, 2.8, noteFreq('C4'), 0.22, 3.0);
  addRhodes(buf, 0.0, 2.8, noteFreq('G4'), 0.18, 3.0);
  for (const [n, st, du] of seq) {
    addBell(buf, st, du, noteFreq(n), 0.45, 2.6);
  }
  addReverb(buf, 0.34, 0.52);
  finalizeAndWrite('alarm_soft.wav', buf);
}

// 2. transit_chime -> alarm_chime.wav : Jingle Stasiun MRT
function genTransitChime() {
  const buf = createBuffer(3.0);
  // Iconic bright Japanese/MRT station departure/arrival jingle in E major
  const notes = [
    ['E5', 0.00, 0.9],
    ['G#5', 0.20, 0.9],
    ['B5', 0.40, 0.9],
    ['E6', 0.62, 1.4],
    ['B5', 1.15, 0.8],
    ['G#5', 1.35, 0.8],
    ['E6', 1.58, 1.3],
  ];
  addRhodes(buf, 0.0, 2.5, noteFreq('E4'), 0.20, 2.5);
  addRhodes(buf, 0.6, 2.1, noteFreq('B4'), 0.18, 2.5);
  for (const [n, st, du] of notes) {
    addBell(buf, st, du, noteFreq(n), 0.50, 3.0);
  }
  addReverb(buf, 0.32, 0.50);
  finalizeAndWrite('alarm_chime.wav', buf);
}

// 3. digital_beep -> alarm_digital.wav : Komuter Pulse
function genDigitalPulse() {
  const buf = createBuffer(2.4);
  const pattern = [
    ['A5', 0.00, 0.11],
    ['A5', 0.15, 0.11],
    ['E6', 0.30, 0.18],
    ['D6', 0.52, 0.12],
    ['A5', 1.10, 0.11],
    ['A5', 1.25, 0.11],
    ['E6', 1.40, 0.18],
    ['F#6', 1.62, 0.22],
  ];
  for (const [n, st, du] of pattern) {
    addSynthPulse(buf, st, du, noteFreq(n), 0.55);
    addBell(buf, st, du + 0.15, noteFreq(n), 0.25, 8.0);
  }
  addReverb(buf, 0.16, 0.35);
  finalizeAndWrite('alarm_digital.wav', buf);
}

// 4. alarm_horn -> alarm_horn.wav : Klakson Kereta Ekspres
function genTrainHorn() {
  const buf = createBuffer(2.8);
  const chord = ['F#4', 'A#4', 'C#5'];
  for (const n of chord) {
    addBrass(buf, 0.02, 0.72, noteFreq(n), 0.35);
    addBrass(buf, 1.00, 1.15, noteFreq(n), 0.38);
  }
  // Subtle low bass body
  addBrass(buf, 0.02, 0.72, noteFreq('F#3'), 0.22);
  addBrass(buf, 1.00, 1.15, noteFreq('F#3'), 0.25);
  addReverb(buf, 0.28, 0.45);
  finalizeAndWrite('alarm_horn.wav', buf);
}

// 5. sunrise_marimba -> alarm_marimba.wav : Marimba Matahari Terbit
function genSunriseMarimba() {
  const buf = createBuffer(2.8);
  const melody = [
    ['C5', 0.00], ['E5', 0.16], ['G5', 0.32], ['A5', 0.48],
    ['G5', 0.64], ['E5', 0.80], ['C6', 0.96],
    ['A5', 1.28], ['G5', 1.44], ['E5', 1.60], ['G5', 1.76],
    ['C6', 1.92], ['G5', 2.12], ['E5', 2.28],
  ];
  for (const [n, st] of melody) {
    addMarimba(buf, st, 0.55, noteFreq(n), 0.55);
  }
  // Soft bass marimba pulses
  addMarimba(buf, 0.00, 0.7, noteFreq('C4'), 0.38);
  addMarimba(buf, 0.96, 0.7, noteFreq('F4'), 0.35);
  addMarimba(buf, 1.92, 0.7, noteFreq('G4'), 0.35);
  addReverb(buf, 0.20, 0.38);
  finalizeAndWrite('alarm_marimba.wav', buf);
}

// 6. crystal_harp -> alarm_harp.wav : Harpa Kristal
function genCrystalHarp() {
  const buf = createBuffer(3.2);
  const up = ['D4', 'F#4', 'A4', 'D5', 'E5', 'F#5', 'A5', 'D6'];
  up.forEach((n, idx) => {
    addHarp(buf, idx * 0.11, 1.6, noteFreq(n), 0.38);
  });
  const down = ['A5', 'F#5', 'E5', 'D5', 'A4', 'F#5', 'A5', 'D6'];
  down.forEach((n, idx) => {
    addHarp(buf, 1.25 + idx * 0.12, 1.5, noteFreq(n), 0.36);
  });
  addReverb(buf, 0.38, 0.55);
  finalizeAndWrite('alarm_harp.wav', buf);
}

// 7. radar_classic -> alarm_radar.wav : Radar Tegas
function genRadarClassic() {
  const buf = createBuffer(2.4);
  // Energetic crisp radar bursts that reliably wake sleepers
  const hits = [0.00, 0.18, 0.36, 0.54, 1.10, 1.28, 1.46, 1.64];
  hits.forEach((st, idx) => {
    const f = idx % 4 === 3 ? noteFreq('F#6') : noteFreq('C#6');
    addSynthPulse(buf, st, 0.11, f, 0.58);
    addSynthPulse(buf, st, 0.11, f * 0.5, 0.32);
  });
  addReverb(buf, 0.14, 0.30);
  finalizeAndWrite('alarm_radar.wav', buf);
}

// 8. kalimba_breeze -> alarm_kalimba.wav : Kalimba Senja
function genKalimbaBreeze() {
  const buf = createBuffer(3.0);
  const notes = [
    ['G4', 0.00], ['B4', 0.20], ['D5', 0.40], ['G5', 0.60],
    ['F#5', 0.85], ['D5', 1.05], ['E5', 1.25], ['B4', 1.50],
    ['C5', 1.75], ['E5', 1.95], ['G5', 2.15], ['D5', 2.40],
  ];
  for (const [n, st] of notes) {
    addKalimba(buf, st, 0.9, noteFreq(n), 0.52);
  }
  addReverb(buf, 0.28, 0.45);
  finalizeAndWrite('alarm_kalimba.wav', buf);
}

// 9. music_box -> alarm_musicbox.wav : Kotak Musik Klasik
function genMusicBox() {
  const buf = createBuffer(3.2);
  const melody = [
    ['E6', 0.00], ['C6', 0.25], ['G5', 0.50], ['C6', 0.75],
    ['D6', 1.00], ['G6', 1.25], ['D6', 1.55],
    ['E6', 1.85], ['D6', 2.10], ['C6', 2.35], ['G5', 2.60],
  ];
  const bass = [
    ['C5', 0.00], ['G4', 1.00], ['C5', 1.85],
  ];
  for (const [n, st] of melody) {
    addBell(buf, st, 0.85, noteFreq(n), 0.45, 4.5);
  }
  for (const [n, st] of bass) {
    addBell(buf, st, 1.1, noteFreq(n), 0.28, 3.2);
  }
  addReverb(buf, 0.32, 0.50);
  finalizeAndWrite('alarm_musicbox.wav', buf);
}

// 10. retro_arcade -> alarm_arcade.wav : Chiptune Semangat
function genRetroArcade() {
  const buf = createBuffer(2.4);
  const lead = [
    ['C5', 0.00, 0.11], ['E5', 0.12, 0.11], ['G5', 0.24, 0.11], ['C6', 0.36, 0.22],
    ['G5', 0.62, 0.11], ['C6', 0.75, 0.28],
    ['D5', 1.15, 0.11], ['F5', 1.27, 0.11], ['A5', 1.39, 0.11], ['D6', 1.51, 0.18],
    ['B5', 1.72, 0.11], ['C6', 1.85, 0.35],
  ];
  for (const [n, st, du] of lead) {
    addChiptune(buf, st, du, noteFreq(n), 0.40, 'square');
    addChiptune(buf, st, du, noteFreq(n) * 0.5, 0.28, 'triangle');
  }
  addReverb(buf, 0.12, 0.25);
  finalizeAndWrite('alarm_arcade.wav', buf);
}

// 11. zen_gong -> alarm_zen.wav : Lonceng Zen
function genZenGong() {
  const buf = createBuffer(3.6);
  // Tibetan singing bowl / temple bell with warm beating partials
  const strike = (start, baseFreq, amp) => {
    const s0 = Math.floor(start * SAMPLE_RATE);
    const n = Math.floor(2.8 * SAMPLE_RATE);
    const att = Math.floor(0.015 * SAMPLE_RATE);
    for (let i = 0; i < n && s0 + i < buf.length; i++) {
      const t = i / SAMPLE_RATE;
      const attack = i < att ? i / att : 1;
      const v =
        (Math.sin(2 * Math.PI * baseFreq * t) + Math.sin(2 * Math.PI * (baseFreq + 1.8) * t)) * 0.36 * Math.exp(-t * 1.1) +
        Math.sin(2 * Math.PI * (baseFreq * 2.756) * t) * 0.22 * Math.exp(-t * 2.2) +
        Math.sin(2 * Math.PI * (baseFreq * 5.404) * t) * 0.10 * Math.exp(-t * 4.5);
      buf[s0 + i] += v * attack * amp;
    }
  };
  strike(0.02, noteFreq('C4'), 0.55);
  addBell(buf, 0.70, 1.8, noteFreq('G5'), 0.35, 2.0);
  addBell(buf, 1.50, 1.8, noteFreq('C6'), 0.32, 2.2);
  addReverb(buf, 0.38, 0.55);
  finalizeAndWrite('alarm_zen.wav', buf);
}

// 12. piano_morning -> alarm_piano.wav : Piano Pagi Cerah
function genPianoMorning() {
  const buf = createBuffer(3.2);
  const chords = [
    { t: 0.00, notes: ['G4', 'B4', 'D5', 'G5'] },
    { t: 0.75, notes: ['F#4', 'A4', 'D5', 'F#5'] },
    { t: 1.50, notes: ['E4', 'G4', 'B4', 'E5'] },
    { t: 2.25, notes: ['G4', 'C5', 'E5', 'G5'] },
  ];
  for (const ch of chords) {
    ch.notes.forEach((n, idx) => {
      addPiano(buf, ch.t + idx * 0.045, 0.95, noteFreq(n), 0.32);
    });
  }
  addReverb(buf, 0.30, 0.48);
  finalizeAndWrite('alarm_piano.wav', buf);
}

// 13. siren_urgent -> alarm_urgent.wav : Siaga Cepat (Anti Bablas)
function genSirenUrgent() {
  const buf = createBuffer(2.2);
  // Clear, attention-grabbing dual-tone alternating commuter alert
  const pairs = [0.00, 0.42, 0.84, 1.38, 1.72];
  for (const st of pairs) {
    addSynthPulse(buf, st, 0.16, noteFreq('A5'), 0.56);
    addSynthPulse(buf, st, 0.16, noteFreq('E5'), 0.28);
    addSynthPulse(buf, st + 0.18, 0.16, noteFreq('D6'), 0.58);
    addSynthPulse(buf, st + 0.18, 0.16, noteFreq('A5'), 0.28);
  }
  addReverb(buf, 0.14, 0.28);
  finalizeAndWrite('alarm_urgent.wav', buf);
}

// 14. lofi_chords -> alarm_lofi.wav : Lo-Fi Chill Wakeup
function genLofiChords() {
  const buf = createBuffer(3.4);
  // Warm jazzy Fmaj7 -> Em7 -> Dm7 -> Cmaj7 Rhodes progression
  const prog = [
    { t: 0.00, dur: 0.85, notes: ['F4', 'A4', 'C5', 'E5'] },
    { t: 0.82, dur: 0.85, notes: ['E4', 'G4', 'B4', 'D5'] },
    { t: 1.64, dur: 0.85, notes: ['D4', 'F4', 'A4', 'C5'] },
    { t: 2.46, dur: 0.90, notes: ['C4', 'E4', 'G4', 'B4', 'D5'] },
  ];
  for (const ch of prog) {
    ch.notes.forEach((n, i) => {
      addRhodes(buf, ch.t + i * 0.03, ch.dur, noteFreq(n), 0.26, 3.8);
    });
  }
  addReverb(buf, 0.34, 0.52);
  finalizeAndWrite('alarm_lofi.wav', buf);
}

console.log('Synthesizing 14 Kawalin built-in alarm sounds...');
genEmbunPagi();
genTransitChime();
genDigitalPulse();
genTrainHorn();
genSunriseMarimba();
genCrystalHarp();
genRadarClassic();
genKalimbaBreeze();
genMusicBox();
genRetroArcade();
genZenGong();
genPianoMorning();
genSirenUrgent();
genLofiChords();
console.log('Done! (Plus kawa_wakeup.wav = 15 built-in alarms total)');
