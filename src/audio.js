import * as THREE from 'three';

/**
 * Exact 3-Take Discrete Acoustic Cloth Foley + Background Music Engine:
 * - Loads the 5 mono 24 kHz 3-take cloth recordings (nylon, heavy, cotton, snap, rip)
 *   plus the full stereo MP3 track (./audio/night-blues.mp3).
 * - Uses organic travel-triggered non-repeating 1-of-3 discrete strokes with rapid
 *   natural decay (0 idle drone) + lowpass sculpting matching nylon/wool/cotton physics.
 */
export function createClothAudio() {
  const INTERACTION_GAIN = 1.08;
  const MUSIC_GAIN = 0.78;
  const KEYS = ['nylon', 'heavy', 'cotton', 'snap', 'rip'];

  let ctx = null;
  let output = null;
  let musicGain = null;
  let musicFilter = null;
  let analyser = null;
  let analyserBuf = null;
  let currentBreathFreq = 20000;
  let lastCaressMs = 0;

  const buffers = {};
  const lastTake = {};
  let foleyLoaded = false;
  let foleyLoading = null;

  let musicBuffer = null;
  let musicLoading = null;
  let musicPlaying = false;
  let musicSource = null;
  let musicOffset = 0;
  let musicStartedAt = 0;

  let soundEnabled = true;
  let lastTime = 0;
  let nextStroke = 0;
  let travel = 0;
  let strokeGain = null;
  const previous = new THREE.Vector3();

  function ensureContext() {
    if (ctx) return ctx;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    ctx = new AudioCtx();

    analyser = ctx.createAnalyser();
    analyser.fftSize = 1024;
    analyserBuf = new Float32Array(analyser.fftSize);
    analyser.connect(ctx.destination);

    output = ctx.createGain();
    output.gain.value = soundEnabled ? INTERACTION_GAIN : 0;
    output.connect(analyser);

    musicGain = ctx.createGain();
    musicGain.gain.value = 0.0001;

    musicFilter = ctx.createBiquadFilter();
    musicFilter.type = 'lowpass';
    musicFilter.frequency.value = 20000;
    musicFilter.Q.value = 0.72;

    musicGain.connect(musicFilter);
    musicFilter.connect(analyser);

    return ctx;
  }

  async function fetchAndDecode(url) {
    const c = ensureContext();
    if (!c) return null;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Audio fetch failed: ${url} (${res.status})`);
    const ab = await res.arrayBuffer();
    return await c.decodeAudioData(ab);
  }

  function resolveUrl(key, fallback) {
    const map = typeof window !== 'undefined' ? window.__SNAGGED_AUDIO_MAP__ : null;
    return (map && map[key]) || fallback;
  }

  function loadFoley() {
    if (foleyLoaded) return Promise.resolve();
    if (foleyLoading) return foleyLoading;
    foleyLoading = (async () => {
      try {
        const decoded = await Promise.all(
          KEYS.map((k) => fetchAndDecode(resolveUrl(k, `./audio/${k}.wav`)))
        );
        KEYS.forEach((k, idx) => {
          if (decoded[idx]) buffers[k] = decoded[idx];
        });
        foleyLoaded = true;
      } catch (err) {
        console.warn('Cloth foley load error:', err);
        foleyLoading = null;
      }
    })();
    return foleyLoading;
  }

  function loadMusic() {
    if (musicBuffer) return Promise.resolve(musicBuffer);
    if (musicLoading) return musicLoading;
    musicLoading = (async () => {
      try {
        musicBuffer = await fetchAndDecode(resolveUrl('music', './audio/night-blues.mp3'));
        return musicBuffer;
      } catch (err) {
        console.warn('Background music load error:', err);
        musicLoading = null;
        return null;
      }
    })();
    return musicLoading;
  }

  function stopStroke() {
    if (strokeGain && ctx) {
      const now = ctx.currentTime;
      strokeGain.gain.cancelScheduledValues(now);
      strokeGain.gain.setTargetAtTime(0, now, 0.018);
      strokeGain = null;
    }
  }

  async function unlock() {
    const c = ensureContext();
    if (!c) return null;
    if (c.state === 'suspended') {
      try {
        await c.resume();
      } catch (_) {}
    }
    loadFoley();
    return c;
  }

  function begin(startPoint = null) {
    stopStroke();
    if (startPoint) previous.copy(startPoint);
    else previous.set(0, 0, 0);
    travel = 0;
    lastTime = performance.now();
    nextStroke = 0;
    if (!soundEnabled) return;
    unlock();
  }

  function setSoundEnabled(flag) {
    soundEnabled = !!flag;
    if (soundEnabled) unlock();
    if (output && ctx) {
      output.gain.setTargetAtTime(soundEnabled ? INTERACTION_GAIN : 0, ctx.currentTime, 0.008);
    }
    if (!soundEnabled) stopStroke();
  }

  function play(key, level, rate, cutoff, isStroke = false) {
    if (!soundEnabled || !ctx || ctx.state !== 'running' || document.hidden) return 0;
    const buffer = buffers[key];
    if (!buffer) return 0;

    const span = buffer.duration / 3;
    const take =
      lastTake[key] === undefined
        ? Math.floor(Math.random() * 3)
        : (lastTake[key] + 1 + Math.floor(Math.random() * 2)) % 3;
    lastTake[key] = take;

    const source = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    source.buffer = buffer;
    source.playbackRate.value = rate;
    filter.type = 'lowpass';
    filter.Q.value = 0.65;
    filter.frequency.value = cutoff;
    gain.gain.value = level;

    source.connect(filter);
    filter.connect(gain);
    gain.connect(output);

    if (isStroke) {
      stopStroke();
      strokeGain = gain;
    }

    source.onended = () => {
      if (strokeGain === gain) strokeGain = null;
      source.disconnect();
      filter.disconnect();
      gain.disconnect();
    };

    source.start(ctx.currentTime, take * span, span);
    return span / rate;
  }

  /**
   * Exact discrete fabric stroke playback tracked to 3D pointer travel.
   */
  function drag(target, load, isSkirt = false, skirtStyle = 0, denier = 20) {
    const now = performance.now();
    const distance = target.distanceTo(previous);
    travel += distance;
    previous.copy(target);

    if (now - lastTime < 15 || travel < 0.0025) return;
    const speed = Math.min(1, (travel * 330) / Math.max(15, now - lastTime));
    lastTime = now;
    travel = 0;

    const heavy = isSkirt && skirtStyle !== 3;
    const key = isSkirt ? (heavy ? 'heavy' : 'cotton') : 'nylon';
    const body = isSkirt ? 1 : 0.6 + denier / 120;
    const volume = (isSkirt ? 0.29 : 0.17) * body * Math.sqrt(speed) * (0.74 + 0.26 * Math.min(1, load));

    if (now >= nextStroke || !strokeGain) {
      const duration = play(
        key,
        volume,
        0.87 + 0.22 * speed,
        isSkirt ? (heavy ? 4800 : 6600) : 4500 + 1600 * speed,
        true
      );
      nextStroke = now + duration * 890;
    }
    if (strokeGain && ctx) {
      const t = ctx.currentTime;
      const g = strokeGain.gain;
      g.cancelScheduledValues(t);
      g.setTargetAtTime(volume, t, 0.012);
      g.setTargetAtTime(0, t + 0.065, 0.027);
    }
  }

  function caress(speed = 0.3, denier = 20) {
    if (!soundEnabled || !ctx || ctx.state !== 'running' || document.hidden || !foleyLoaded) return;
    const now = performance.now();
    if (now - lastCaressMs < 340 || speed < 0.08) return;
    lastCaressMs = now;
    const body = 0.65 + denier / 140;
    const vol = Math.min(0.052, (0.022 + 0.032 * Math.min(1, speed)) * body);
    play('nylon', vol, 0.78 + 0.14 * Math.min(1, speed), 2400 + 1100 * Math.min(1, speed), false);
  }

  /**
   * Cinema pre-tear "held breath" filter sweep:
   * Above 70% tension, gently low-passes background jazz toward ~1150 Hz for intimate suspense.
   */
  function setTensionBreath(tension = 0) {
    if (!ctx || !musicFilter || !musicGain || !musicPlaying) return;
    const breath = Math.max(0, Math.min(1, (tension - 0.70) / 0.29));
    // Exponential perceptual frequency sweep: 20000 Hz -> 1150 Hz
    const targetFreq = 20000 * Math.pow(1150 / 20000, breath * breath);
    const targetGain = MUSIC_GAIN * (1.0 - breath * 0.22);
    if (Math.abs(targetFreq - currentBreathFreq) > 12) {
      currentBreathFreq = targetFreq;
      const now = ctx.currentTime;
      musicFilter.frequency.setTargetAtTime(targetFreq, now, 0.075);
      musicGain.gain.setTargetAtTime(targetGain, now, 0.085);
    }
  }

  function releaseTensionBreath() {
    if (!ctx || !musicFilter || !musicGain) return;
    currentBreathFreq = 20000;
    const now = ctx.currentTime;
    musicFilter.frequency.cancelScheduledValues(now);
    musicFilter.frequency.setTargetAtTime(20000, now, 0.035);
    if (musicPlaying) {
      musicGain.gain.cancelScheduledValues(now);
      musicGain.gain.setTargetAtTime(MUSIC_GAIN, now, 0.045);
    }
  }

  function playTear() {
    stopStroke();
    releaseTensionBreath();
    play('rip', 0.25, 1.12, 6500, false);
  }

  function playRelease(lift, speed = 0.5) {
    stopStroke();
    const strength = Math.min(1, 0.72 * lift + 0.28 * Math.min(1, speed));
    if (strength > 0.035) {
      play('snap', 0.23 * strength, 0.9 + strength * 0.1, 1450 + strength * 1350, false);
    }
  }

  function playRepair() {
    if (!soundEnabled) return;
    const c = ensureContext();
    if (!c || c.state !== 'running') return;
    const now = c.currentTime;
    const notes = [440, 554.37, 659.25];
    notes.forEach((freq, i) => {
      const t = now + i * 0.045;
      const osc = c.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.055, t + 0.014);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      osc.connect(g);
      g.connect(output);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }

  function tick() {
    // Stroke envelopes auto-decay naturally via setTargetAtTime(0, t + 0.065, 0.027)
  }

  let userMutedMusic = false;
  let startingMusic = false;

  async function startMusicLoop(fromAuto = false) {
    if (fromAuto && userMutedMusic) return false;
    if (musicPlaying || startingMusic) return musicPlaying;
    startingMusic = true;
    try {
      const c = await unlock();
      if (!c || c.state !== 'running') return false;
      const buf = await loadMusic();
      if (!buf || (fromAuto && userMutedMusic)) return false;

      if (musicSource) {
        try {
          musicSource.stop();
        } catch (_) {}
      }

      const src = c.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      src.loopStart = 0;
      src.loopEnd = buf.duration;
      src.connect(musicGain);

      const startOff = musicOffset % buf.duration;
      const now = c.currentTime;
      musicGain.gain.cancelScheduledValues(now);
      musicGain.gain.setValueAtTime(0.0001, now);
      musicGain.gain.linearRampToValueAtTime(MUSIC_GAIN, now + 0.45);

      src.start(now, startOff);
      musicSource = src;
      musicStartedAt = now - startOff;
      musicPlaying = true;
      return true;
    } finally {
      startingMusic = false;
    }
  }

  // Keep music looping seamlessly if tab regains focus after backgrounding
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && musicPlaying && ctx && ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
    });
  }

  async function toggleMusic() {
    if (!musicPlaying) {
      userMutedMusic = false;
      return startMusicLoop(false);
    } else {
      userMutedMusic = true;
      musicPlaying = false;
      const c = ctx;
      if (c) {
        const now = c.currentTime;
        if (musicBuffer) {
          musicOffset = (now - musicStartedAt) % musicBuffer.duration;
        }
        musicGain.gain.cancelScheduledValues(now);
        musicGain.gain.setTargetAtTime(0.0001, now, 0.14);
      }
      const oldSrc = musicSource;
      musicSource = null;
      window.setTimeout(() => {
        if (oldSrc) {
          try {
            oldSrc.stop();
          } catch (_) {}
        }
      }, 360);
    }

    return musicPlaying;
  }

  function getOutputRMS() {
    if (!analyser || !analyserBuf) return 0;
    analyser.getFloatTimeDomainData(analyserBuf);
    let sum = 0;
    for (let i = 0; i < analyserBuf.length; i++) sum += analyserBuf[i] * analyserBuf[i];
    return Math.sqrt(sum / analyserBuf.length);
  }

  return {
    unlock,
    begin,
    drag,
    caress,
    setTensionBreath,
    releaseTensionBreath,
    stopStroke,
    setSoundEnabled,
    playTear,
    playRelease,
    playRepair,
    tick,
    startMusicLoop,
    toggleMusic,
    isMusicPlaying: () => musicPlaying,
    isMusicUserMuted: () => userMutedMusic,
    getOutputRMS,
    getState: () => ({
      ctxState: ctx ? ctx.state : 'uninitialized',
      foleyLoaded,
      foleyKeys: Object.keys(buffers),
      musicLoaded: !!musicBuffer,
      musicDuration: musicBuffer ? Number(musicBuffer.duration.toFixed(2)) : 0,
      musicPlaying,
      musicFilterFreq: Math.round(currentBreathFreq),
      soundEnabled,
      rms: Number(getOutputRMS().toFixed(4)),
    }),
  };
}
