import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

/**
 * SNAGGED Procedural Audio Synthesizer (100% Original, MIT Licensed)
 * Generates all 5 three-take discrete cloth foley WAV files (24 kHz mono)
 * plus the seamless late-night ambient jazz MP3 loop (night-blues.mp3).
 */

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const audioDir = path.join(root, 'audio');
fs.mkdirSync(audioDir, { recursive: true });

function createRng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function writeWav(filePath, channels, sampleRate) {
  const numChannels = channels.length;
  const numFrames = channels[0].length;
  const dataBytes = numFrames * numChannels * 2;
  const buf = Buffer.alloc(44 + dataBytes);

  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + dataBytes, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(numChannels, 22);
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * numChannels * 2, 28);
  buf.writeUInt16LE(numChannels * 2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(dataBytes, 40);

  let off = 44;
  for (let i = 0; i < numFrames; i++) {
    for (let c = 0; c < numChannels; c++) {
      const s = Math.max(-1, Math.min(1, channels[c][i]));
      buf.writeInt16LE(Math.round(s * 32767), off);
      off += 2;
    }
  }
  fs.writeFileSync(filePath, buf);
}

function makeBiquad(type, freq, Q, sr) {
  const w0 = (2 * Math.PI * freq) / sr;
  const alpha = Math.sin(w0) / (2 * Q);
  const cosw = Math.cos(w0);
  let b0, b1, b2, a0, a1, a2;
  if (type === 'bandpass') {
    b0 = alpha; b1 = 0; b2 = -alpha;
    a0 = 1 + alpha; a1 = -2 * cosw; a2 = 1 - alpha;
  } else if (type === 'lowpass') {
    b0 = (1 - cosw) / 2; b1 = 1 - cosw; b2 = (1 - cosw) / 2;
    a0 = 1 + alpha; a1 = -2 * cosw; a2 = 1 - alpha;
  } else {
    b0 = (1 + cosw) / 2; b1 = -(1 + cosw); b2 = (1 + cosw) / 2;
    a0 = 1 + alpha; a1 = -2 * cosw; a2 = 1 - alpha;
  }
  const nb0 = b0 / a0, nb1 = b1 / a0, nb2 = b2 / a0, na1 = a1 / a0, na2 = a2 / a0;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  return (x) => {
    const y = nb0 * x + nb1 * x1 + nb2 * x2 - na1 * y1 - na2 * y2;
    x2 = x1; x1 = x; y2 = y1; y1 = y;
    return y;
  };
}

function normalize(arr, peak = 0.88) {
  let mx = 0;
  for (let i = 0; i < arr.length; i++) mx = Math.max(mx, Math.abs(arr[i]));
  if (mx > 1e-6) {
    const g = peak / mx;
    for (let i = 0; i < arr.length; i++) arr[i] *= g;
  }
  return arr;
}

function concatTakes(takes) {
  const total = takes.reduce((s, a) => s + a.length, 0);
  const out = new Float32Array(total);
  let off = 0;
  for (const t of takes) {
    out.set(t, off);
    off += t.length;
  }
  return out;
}

const FOLEY_SR = 24000;

function synthNylonTake(seed) {
  const dur = 0.31;
  const N = Math.floor(dur * FOLEY_SR);
  const out = new Float32Array(N);
  const rand = createRng(seed);
  const grains = 260;
  for (let g = 0; g < grains; g++) {
    const start = Math.floor(rand() * (N - 120));
    const len = Math.floor((0.0014 + rand() * 0.0052) * FOLEY_SR);
    const fCenter = 2400 + rand() * 5400;
    const bp = makeBiquad('bandpass', fCenter, 2.2 + rand() * 2.4, FOLEY_SR);
    const amp = 0.14 + rand() * 0.32;
    for (let i = 0; i < len && start + i < N; i++) {
      const w = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / len);
      out[start + i] += bp(rand() * 2 - 1) * w * amp;
    }
  }
  const skinLP = makeBiquad('bandpass', 640, 1.1, FOLEY_SR);
  for (let i = 0; i < N; i++) {
    const u = i / N;
    const env = Math.sin(Math.PI * Math.pow(u, 0.72));
    out[i] = (out[i] + skinLP(rand() * 2 - 1) * 0.16) * env;
  }
  return normalize(out, 0.84);
}

function synthSkirtTake(seed, heavy) {
  const dur = heavy ? 0.46 : 0.42;
  const N = Math.floor(dur * FOLEY_SR);
  const out = new Float32Array(N);
  const rand = createRng(seed);
  const grains = heavy ? 220 : 280;
  for (let g = 0; g < grains; g++) {
    const start = Math.floor(rand() * (N - 220));
    const len = Math.floor(((heavy ? 0.009 : 0.005) + rand() * 0.022) * FOLEY_SR);
    const fCenter = heavy ? 580 + rand() * 1750 : 1200 + rand() * 3400;
    const bp = makeBiquad('bandpass', fCenter, 1.3 + rand() * 1.6, FOLEY_SR);
    const amp = 0.16 + rand() * 0.28;
    for (let i = 0; i < len && start + i < N; i++) {
      const w = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / len);
      out[start + i] += bp(rand() * 2 - 1) * w * amp;
    }
  }
  for (let i = 0; i < N; i++) {
    const u = i / N;
    const env = Math.sin(Math.PI * Math.pow(u, 0.65));
    out[i] *= env;
  }
  return normalize(out, 0.82);
}

function synthSnapTake(seed) {
  const dur = 0.14;
  const N = Math.floor(dur * FOLEY_SR);
  const out = new Float32Array(N);
  const rand = createRng(seed);
  const bpSilk = makeBiquad('bandpass', 2000 + rand() * 600, 1.7, FOLEY_SR);
  const lpBody = makeBiquad('lowpass', 460 + rand() * 120, 0.9, FOLEY_SR);
  for (let i = 0; i < N; i++) {
    const u = i / N;
    const envBody = Math.sin(Math.PI * Math.min(1, u * 7)) * Math.exp(-u * 10.0);
    const envSilk = Math.exp(-u * 13.0);
    const w = rand() * 2 - 1;
    const slap = Math.sin(2 * Math.PI * (250 - 120 * u) * (i / FOLEY_SR)) * envBody * 0.45;
    out[i] = slap + lpBody(w) * envBody * 0.34 + bpSilk(w) * envSilk * 0.58;
  }
  return normalize(out, 0.86);
}

function synthRipTake(seed, idx) {
  const dur = 0.17;
  const N = Math.floor(dur * FOLEY_SR);
  const out = new Float32Array(N);
  const rand = createRng(seed);
  // Crisp initial snapped nylon transient
  {
    const bp = makeBiquad('bandpass', 4100 + idx * 340, 2.2, FOLEY_SR);
    const len = Math.floor(0.018 * FOLEY_SR);
    for (let i = 0; i < len && i < N; i++) {
      const u = i / len;
      const env = Math.exp(-u * 7.8);
      out[i] += bp((i < 3 ? 1.8 : 0) + (rand() * 2 - 1)) * env * 1.25;
    }
  }
  // Rapid dry fibrous rip zipper
  const snaps = 36 + idx * 5;
  for (let k = 0; k < snaps; k++) {
    const p = k / snaps;
    const start = Math.max(0, Math.floor((0.006 + Math.pow(p, 0.92) * 0.115) * FOLEY_SR));
    const len = Math.floor((0.0022 + rand() * 0.0042) * FOLEY_SR);
    const fCenter = Math.max(1100, 4900 - p * 2100 + (rand() - 0.5) * 1200);
    const bp = makeBiquad('bandpass', fCenter, 2.1 + rand() * 2.2, FOLEY_SR);
    const amp = (0.45 + rand() * 0.6) * (1.0 - p * 0.45);
    for (let i = 0; i < len && start + i < N; i++) {
      const u = i / len;
      const env = Math.sin(Math.PI * Math.pow(u, 0.6)) * Math.exp(-u * 3.0);
      out[start + i] += bp(rand() * 2 - 1) * env * amp;
    }
  }
  // High-pitched ladder run unravel ticks
  for (let k = 0; k < 4; k++) {
    const start = Math.floor((0.108 + k * 0.014) * FOLEY_SR);
    const len = Math.floor(0.010 * FOLEY_SR);
    const bp = makeBiquad('bandpass', 3200 - k * 240, 4.8, FOLEY_SR);
    const amp = 0.34 * Math.pow(0.8, k);
    for (let i = 0; i < len && start + i < N; i++) {
      out[start + i] += bp(rand() * 2 - 1) * Math.exp(-(i / len) * 8.0) * amp;
    }
  }
  return normalize(out, 0.92);
}

function midiToFreq(m) {
  return 440 * Math.pow(2, (m - 69) / 12);
}

function generateNightBluesMp3() {
  const SR = 48000;
  const BPM = 66;
  const beatDur = 60 / BPM;
  const bars = 16;
  const totalSec = bars * 4 * beatDur;
  const N = Math.round(totalSec * SR);
  const L = new Float32Array(N);
  const R = new Float32Array(N);
  const rand = createRng(20261129);

  function addStereo(startSample, mono, gainL, gainR) {
    for (let i = 0; i < mono.length; i++) {
      const idx = (startSample + i) % N;
      L[idx] += mono[i] * gainL;
      R[idx] += mono[i] * gainR;
    }
  }

  function renderJazzGuitar(midi, durSec, vel = 0.55, slideFrom = null) {
    const len = Math.floor((durSec + 0.65) * SR);
    const out = new Float32Array(len);
    const fTarget = midiToFreq(midi);
    const fStart = slideFrom ? midiToFreq(slideFrom) : fTarget;
    const maxDelay = Math.ceil(SR / Math.min(fStart, fTarget)) + 8;
    const dl = new Float32Array(maxDelay);
    const initLen = Math.floor(SR / fStart);
    const pluckLP = makeBiquad('lowpass', 2400, 0.8, SR);
    for (let i = 0; i < initLen; i++) {
      const env = Math.sin((Math.PI * i) / initLen);
      dl[i] = pluckLP((rand() * 2 - 1) * env) * 0.85;
    }
    let writeIdx = 0;
    let prev = 0;
    const bodyBP = makeBiquad('bandpass', 260, 1.4, SR);
    const neckLP = makeBiquad('lowpass', 2900, 0.75, SR);
    for (let i = 0; i < len; i++) {
      const t = i / SR;
      const slideT = Math.min(1, t / 0.085);
      const vib = t > 0.22 ? Math.sin(2 * Math.PI * 5.0 * (t - 0.22)) * 0.0055 * Math.min(1, (t - 0.22) * 3) : 0;
      const freq = (fStart + (fTarget - fStart) * (1 - Math.pow(1 - slideT, 2.5))) * (1 + vib);
      const delay = SR / freq;
      const rPos = (writeIdx - delay + maxDelay * 4) % maxDelay;
      const r0 = Math.floor(rPos);
      const frac = rPos - r0;
      const sample = dl[r0] * (1 - frac) + dl[(r0 + 1) % maxDelay] * frac;
      const decay = t < durSec ? 0.9968 : 0.991;
      dl[writeIdx] = (sample * 0.56 + prev * 0.44) * decay;
      prev = sample;
      writeIdx = (writeIdx + 1) % maxDelay;
      const fadeOut = t > durSec ? Math.exp(-(t - durSec) * 6.5) : 1.0;
      const attack = Math.min(1, t / 0.006);
      out[i] = (neckLP(sample) + bodyBP(sample) * 0.28) * attack * fadeOut * vel;
    }
    return out;
  }

  function addRhodesChord(startBeat, midis, durBeats, vel = 0.22) {
    const startSample = Math.round(startBeat * beatDur * SR);
    const durSec = durBeats * beatDur;
    const len = Math.floor((durSec + 1.1) * SR);
    for (let k = 0; k < midis.length; k++) {
      const f = midiToFreq(midis[k]);
      const rollOff = Math.round(k * 0.026 * SR);
      const amp = vel / Math.sqrt(midis.length);
      for (let i = 0; i < len; i++) {
        const t = i / SR;
        const att = Math.min(1, t / 0.012);
        const bodyEnv = t < durSec ? Math.exp(-t * 0.55) : Math.exp(-durSec * 0.55) * Math.exp(-(t - durSec) * 4.8);
        const tineEnv = Math.exp(-t * 9.5);
        const modIdx = 1.45 * tineEnv + 0.14 * bodyEnv;
        const carrier = Math.sin(2 * Math.PI * f * t + modIdx * Math.sin(2 * Math.PI * f * 2.0 * t));
        const bell = Math.sin(2 * Math.PI * f * 7.0 * t) * Math.exp(-t * 22.0) * 0.07;
        const s = (carrier * bodyEnv + bell) * att * amp;
        const pan = 0.5 + 0.24 * Math.sin(2 * Math.PI * 1.85 * ((startSample + rollOff + i) / SR));
        const idx = (startSample + rollOff + i) % N;
        L[idx] += s * (1 - pan * 0.45);
        R[idx] += s * (0.55 + pan * 0.45);
      }
    }
  }

  function renderUprightBass(midi, durBeats, vel = 0.44) {
    const durSec = durBeats * beatDur;
    const len = Math.floor((durSec + 0.25) * SR);
    const out = new Float32Array(len);
    const f = midiToFreq(midi);
    const lp = makeBiquad('lowpass', 390, 0.9, SR);
    let phase = 0;
    for (let i = 0; i < len; i++) {
      const t = i / SR;
      phase += (2 * Math.PI * f * (1 + 0.014 * Math.exp(-t * 28))) / SR;
      const env = Math.min(1, t / 0.010) * (t < durSec ? Math.exp(-t * 1.45) : Math.exp(-durSec * 1.45) * Math.exp(-(t - durSec) * 11));
      const wood = Math.sin(phase) + 0.36 * Math.sin(phase * 2) * Math.exp(-t * 3.5) + 0.12 * Math.sin(phase * 3) * Math.exp(-t * 7.0);
      out[i] = (wood * 0.72 + lp(rand() * 2 - 1) * Math.exp(-t * 48) * 0.35) * env * vel;
    }
    return out;
  }

  function addBrushSwish(beatPos, accent = false) {
    const startSample = Math.round(beatPos * beatDur * SR);
    const len = Math.floor((accent ? 0.26 : 0.12) * SR);
    const hp = makeBiquad('bandpass', accent ? 4800 : 6600, 1.2, SR);
    const amp = accent ? 0.11 : 0.052;
    for (let i = 0; i < len; i++) {
      const u = i / len;
      const s = hp(rand() * 2 - 1) * Math.sin(Math.PI * Math.pow(u, 0.55)) * Math.exp(-u * (accent ? 2.4 : 4.2)) * amp;
      const idx = (startSample + i) % N;
      L[idx] += s * 0.65;
      R[idx] += s * 0.92;
    }
  }

  function addSoftKick(beatPos, vel = 0.26) {
    const startSample = Math.round(beatPos * beatDur * SR);
    const len = Math.floor(0.24 * SR);
    let ph = 0;
    for (let i = 0; i < len; i++) {
      const t = i / SR;
      ph += (2 * Math.PI * (46 + 58 * Math.exp(-t * 26))) / SR;
      const s = Math.sin(ph) * Math.min(1, t / 0.005) * Math.exp(-t * 14) * vel;
      const idx = (startSample + i) % N;
      L[idx] += s;
      R[idx] += s;
    }
  }

  const CHARTS = [
    { rh: [50, 57, 60, 64, 67], bs: [38, 41, 45, 43] },
    { rh: [48, 57, 60, 64, 67], bs: [36, 40, 43, 45] },
    { rh: [47, 53, 57, 62, 65], bs: [35, 38, 41, 40] },
    { rh: [40, 50, 56, 59, 64], bs: [40, 44, 47, 45] },
    { rh: [55, 58, 62, 65, 69], bs: [43, 46, 50, 48] },
    { rh: [48, 58, 62, 64, 67], bs: [48, 46, 43, 40] },
    { rh: [53, 57, 60, 64, 69], bs: [41, 45, 48, 46] },
    { rh: [45, 55, 61, 64, 67], bs: [45, 43, 41, 40] },
    { rh: [50, 57, 60, 64, 69], bs: [38, 45, 41, 43] },
    { rh: [55, 59, 64, 65, 69], bs: [43, 47, 50, 48] },
    { rh: [50, 57, 60, 64, 67], bs: [38, 41, 45, 48] },
    { rh: [45, 55, 60, 64, 67], bs: [45, 43, 40, 43] },
    { rh: [55, 58, 62, 65, 69], bs: [43, 46, 50, 53] },
    { rh: [48, 58, 62, 64, 69], bs: [48, 46, 43, 41] },
    { rh: [52, 58, 62, 64, 67], bs: [40, 43, 45, 47] },
    { rh: [45, 55, 61, 65, 68], bs: [45, 49, 52, 43] },
  ];

  for (let b = 0; b < bars; b++) {
    const ch = CHARTS[b];
    const baseBeat = b * 4;
    addRhodesChord(baseBeat, ch.rh, 2.8, 0.22);
    addRhodesChord(baseBeat + 2.66, ch.rh.slice(1), 1.3, 0.13);
    for (let q = 0; q < 4; q++) {
      addStereo(Math.round((baseBeat + q) * beatDur * SR), renderUprightBass(ch.bs[q], 0.94, q === 0 ? 0.44 : 0.36), 0.85, 0.85);
    }
    addSoftKick(baseBeat, 0.22);
    addSoftKick(baseBeat + 2.66, 0.15);
    addBrushSwish(baseBeat, false);
    addBrushSwish(baseBeat + 1.0, true);
    addBrushSwish(baseBeat + 1.66, false);
    addBrushSwish(baseBeat + 2.0, false);
    addBrushSwish(baseBeat + 3.0, true);
    addBrushSwish(baseBeat + 3.66, false);
  }

  const SOLO = [
    [0.66, 69, 0.9, 0.46, 67], [1.66, 72, 0.65, 0.44, null], [2.33, 74, 1.5, 0.52, 73],
    [5.0, 77, 1.2, 0.50, 76], [6.33, 76, 0.7, 0.42, null], [7.0, 74, 1.0, 0.45, null],
    [8.66, 72, 1.3, 0.48, 71], [10.0, 69, 1.2, 0.44, null], [11.33, 67, 0.8, 0.40, null],
    [12.33, 68, 1.8, 0.50, 67], [14.66, 71, 1.1, 0.44, null],
    [16.5, 74, 1.3, 0.52, 72], [18.0, 77, 1.1, 0.54, 75], [19.33, 79, 1.4, 0.52, 77],
    [21.0, 77, 0.8, 0.44, null], [22.0, 76, 1.3, 0.48, null], [23.5, 72, 0.6, 0.40, null],
    [24.33, 74, 2.2, 0.52, 72], [27.0, 69, 1.0, 0.42, null],
    [28.66, 73, 1.4, 0.50, 72], [30.33, 76, 0.9, 0.46, null], [31.33, 74, 0.7, 0.42, null],
    [32.66, 77, 1.3, 0.54, 76], [34.33, 81, 1.5, 0.56, 79], [36.0, 79, 1.2, 0.50, null],
    [37.5, 76, 1.0, 0.46, 75], [38.66, 74, 1.3, 0.48, null],
    [40.66, 72, 1.1, 0.46, 71], [42.0, 74, 1.6, 0.50, null], [44.33, 72, 1.4, 0.46, 74], [46.0, 69, 1.6, 0.44, null],
    [48.66, 74, 1.2, 0.52, 72], [50.0, 77, 1.4, 0.54, 76], [51.66, 79, 0.9, 0.48, null],
    [53.0, 76, 1.5, 0.50, 77], [55.0, 72, 1.0, 0.44, null],
    [56.5, 74, 1.4, 0.50, 72], [58.33, 71, 1.2, 0.46, null],
    [60.0, 73, 1.8, 0.52, 72], [62.33, 69, 1.6, 0.44, null],
  ];

  for (const [beat, midi, durB, vel, slide] of SOLO) {
    const gMono = renderJazzGuitar(midi, durB * beatDur, vel, slide);
    const startSample = Math.round(beat * beatDur * SR);
    addStereo(startSample, gMono, 0.62, 0.88);
    addStereo(startSample + Math.round(0.75 * beatDur * SR), gMono, 0.24, 0.14);
  }

  const vinylLP = makeBiquad('bandpass', 2800, 0.7, SR);
  for (let i = 0; i < N; i++) {
    const v = vinylLP(rand() * 2 - 1) * 0.004;
    L[i] += v;
    R[i] += v;
  }

  let peak = 0;
  for (let i = 0; i < N; i++) {
    L[i] = Math.tanh(L[i] * 1.15);
    R[i] = Math.tanh(R[i] * 1.15);
    peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
  }
  const norm = peak > 1e-6 ? 0.86 / peak : 1;
  for (let i = 0; i < N; i++) {
    L[i] *= norm;
    R[i] *= norm;
  }

  const rawWav = path.join(audioDir, '_night-blues-raw.wav');
  const finalMp3 = path.join(audioDir, 'night-blues.mp3');
  writeWav(rawWav, [L, R], SR);

  const ffmpegBin = fs.existsSync('/opt/homebrew/opt/ffmpeg-full/bin/ffmpeg')
    ? '/opt/homebrew/opt/ffmpeg-full/bin/ffmpeg'
    : 'ffmpeg';
  execFileSync(ffmpegBin, [
    '-y',
    '-i', rawWav,
    '-af',
    'aecho=0.85:0.78:48|82:0.22|0.14,equalizer=f=95:t=q:w=1.0:g=2.5,equalizer=f=4800:t=q:w=1.2:g=-1.5,alimiter=limit=0.92',
    '-codec:a', 'libmp3lame',
    '-b:a', '128k',
    finalMp3,
  ], { stdio: 'pipe' });

  fs.unlinkSync(rawWav);
  console.log(`Generated ${finalMp3} (${(fs.statSync(finalMp3).size / 1024).toFixed(1)} KB)`);
}

writeWav(path.join(audioDir, 'nylon.wav'), [concatTakes([synthNylonTake(10101), synthNylonTake(20202), synthNylonTake(30303)])], FOLEY_SR);
writeWav(path.join(audioDir, 'heavy.wav'), [concatTakes([synthSkirtTake(40404, true), synthSkirtTake(50505, true), synthSkirtTake(60606, true)])], FOLEY_SR);
writeWav(path.join(audioDir, 'cotton.wav'), [concatTakes([synthSkirtTake(70707, false), synthSkirtTake(80808, false), synthSkirtTake(90909, false)])], FOLEY_SR);
writeWav(path.join(audioDir, 'snap.wav'), [concatTakes([synthSnapTake(11111), synthSnapTake(22222), synthSnapTake(33333)])], FOLEY_SR);
writeWav(path.join(audioDir, 'rip.wav'), [concatTakes([synthRipTake(55001, 0), synthRipTake(66002, 1), synthRipTake(77003, 2)])], FOLEY_SR);

generateNightBluesMp3();
console.log('Generated 100% original MIT-licensed 3-take cloth foley WAVs + ambient jazz loop!');
