/**
 * Menghasilkan nada alarm komuter (assets/sounds/alarm_soft.wav) secara deterministik.
 * Pola: dua nada naik (880 Hz → 1175 Hz) berulang, envelope halus agar tegas tapi tidak kasar.
 * Jalankan: node scripts/generate-alarm-sound.js
 */
const fs = require('fs');
const path = require('path');

const SAMPLE_RATE = 22050;
const DURATION_S = 2.0;
const total = Math.floor(SAMPLE_RATE * DURATION_S);
const samples = new Int16Array(total);

// [mulai detik, durasi detik, frekuensi]
const tones = [
  [0.0, 0.18, 880],
  [0.22, 0.18, 1175],
  [0.5, 0.18, 880],
  [0.72, 0.18, 1175],
];

for (const [start, dur, freq] of tones) {
  const s0 = Math.floor(start * SAMPLE_RATE);
  const n = Math.floor(dur * SAMPLE_RATE);
  const attack = Math.floor(0.012 * SAMPLE_RATE);
  const release = Math.floor(0.05 * SAMPLE_RATE);
  for (let i = 0; i < n; i++) {
    let env = 1;
    if (i < attack) env = i / attack;
    else if (i > n - release) env = (n - i) / release;
    const t = i / SAMPLE_RATE;
    // Sedikit harmonik kedua agar terdengar jelas di speaker kecil.
    const v = Math.sin(2 * Math.PI * freq * t) * 0.8 + Math.sin(2 * Math.PI * freq * 2 * t) * 0.15;
    samples[s0 + i] = Math.max(-32767, Math.min(32767, Math.round(v * env * 0.85 * 32767)));
  }
}

const dataSize = samples.length * 2;
const buf = Buffer.alloc(44 + dataSize);
buf.write('RIFF', 0);
buf.writeUInt32LE(36 + dataSize, 4);
buf.write('WAVE', 8);
buf.write('fmt ', 12);
buf.writeUInt32LE(16, 16);
buf.writeUInt16LE(1, 20); // PCM
buf.writeUInt16LE(1, 22); // mono
buf.writeUInt32LE(SAMPLE_RATE, 24);
buf.writeUInt32LE(SAMPLE_RATE * 2, 28);
buf.writeUInt16LE(2, 32);
buf.writeUInt16LE(16, 34);
buf.write('data', 36);
buf.writeUInt32LE(dataSize, 40);
for (let i = 0; i < samples.length; i++) buf.writeInt16LE(samples[i], 44 + i * 2);

const out = path.join(__dirname, '..', 'assets', 'sounds', 'alarm_soft.wav');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, buf);
console.log('Wrote', out, buf.length, 'bytes');
