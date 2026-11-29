import * as THREE from 'three';

/**
 * Mobile-First 3-Take Discrete Acoustic Cloth Foley + Streamed Ambient Jazz Engine:
 * - Pre-fetches the 5 tiny mono 24 kHz 3-take cloth recordings (nylon, heavy, cotton, snap, rip;
 *   ~216 KB total) as raw ArrayBuffers in idle background, then decodes immediately upon gesture.
 * - Streams night-blues.mp3 (1.95 MB) via HTMLAudioElement (<audio preload="none" loop playsinline>)
 *   so initial page load transfers 0 bytes of music, playback begins within ~150 ms of first tap,
 *   and iOS Safari plays audibly via the Media channel even when the physical silent switch is ON.
 * - Uses navigator.audioSession.type = 'playback' (iOS 17+) + synchronous 1-sample WebAudio unlock
 *   inside touch/pointer gestures so both BGM and tactile cloth ASMR work reliably on mobile.
 */
export function createClothAudio() {
  const INTERACTION_GAIN = 1.12;
  const MUSIC_GAIN = 0.72;
  const KEYS = ['nylon', 'heavy', 'cotton', 'snap', 'rip'];

  let ctx = null;
  let output = null;
  let analyser = null;
  let analyserBuf = null;
  let currentBreathFreq = 20000;
  let lastCaressMs = 0;

  const rawBuffers = {};
  const buffers = {};
  const lastTake = {};
  let rawPrefetching = null;
  let foleyLoaded = false;
  let foleyDecoding = null;

  // Streaming HTMLAudioElement for instant mobile-safe BGM playback (bypasses iOS mute switch!)
  let musicEl = null;
  let musicPlaying = false;
  let userMutedMusic = false;
  let startingMusic = false;
  let musicFadeRaf = 0;
  let currentMusicVol = 0;
  let targetMusicVol = MUSIC_GAIN;

  let soundEnabled = true;
  let lastTime = 0;
  let nextStroke = 0;
  let travel = 0;
  let strokeGain = null;
  const previous = new THREE.Vector3();

  function resolveUrl(key, fallback) {
    const map = typeof window !== 'undefined' ? window.__SNAGGED_AUDIO_MAP__ : null;
    return (map && map[key]) || fallback;
  }

  function enablePlaybackAudioSession() {
    try {
      if (typeof navigator !== 'undefined' && navigator.audioSession && navigator.audioSession.type !== 'playback') {
        navigator.audioSession.type = 'playback';
      }
    } catch (_) {}
  }

  function ensureMusicEl() {
    if (musicEl || typeof Audio === 'undefined') return musicEl;
    const el = new Audio();
    el.loop = true;
    el.preload = 'none';
    el.playsInline = true;
    el.setAttribute('playsinline', '');
    el.setAttribute('webkit-playsinline', '');
    el.crossOrigin = 'anonymous';
    el.volume = 0.01;
    el.src = resolveUrl('music', './audio/night-blues.mp3');
    el.addEventListener('play', () => {
      musicPlaying = true;
    });
    el.addEventListener('pause', () => {
      musicPlaying = false;
    });
    musicEl = el;
    return el;
  }

  function animateMusicVolume(toVol, durationMs = 360) {
    const el = musicEl;
    if (!el) return;
    targetMusicVol = Math.max(0, Math.min(1, toVol));
    if (musicFadeRaf) cancelAnimationFrame(musicFadeRaf);
    const startVol = currentMusicVol;
    const startMs = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - startMs) / Math.max(16, durationMs));
      const next = startVol + (targetMusicVol - startVol) * p;
      currentMusicVol = next;
      try {
        el.volume = Math.max(0, Math.min(1, next));
      } catch (_) {}
      if (p < 1) {
        musicFadeRaf = requestAnimationFrame(step);
      } else {
        musicFadeRaf = 0;
      }
    };
    musicFadeRaf = requestAnimationFrame(step);
  }

  function ensureContext() {
    if (ctx) return ctx;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    enablePlaybackAudioSession();
    ctx = new AudioCtx();

    analyser = ctx.createAnalyser();
    analyser.fftSize = 1024;
    analyserBuf = new Float32Array(analyser.fftSize);
    analyser.connect(ctx.destination);

    output = ctx.createGain();
    output.gain.value = soundEnabled ? INTERACTION_GAIN : 0;
    output.connect(analyser);

    return ctx;
  }

  function primeWebAudioSilentTick(c) {
    try {
      const silent = c.createBuffer(1, 1, c.sampleRate || 22050);
      const src = c.createBufferSource();
      src.buffer = silent;
      src.connect(c.destination);
      src.start(0);
    } catch (_) {}
  }

  function prefetchFoley() {
    if (foleyLoaded || rawPrefetching) return rawPrefetching || Promise.resolve();
    rawPrefetching = Promise.all(
      KEYS.map(async (k) => {
        if (rawBuffers[k]) return;
        try {
          const res = await fetch(resolveUrl(k, `./audio/${k}.wav`));
          if (!res.ok) return;
          rawBuffers[k] = await res.arrayBuffer();
        } catch (_) {}
      })
    );
    return rawPrefetching;
  }

  function decodeFoley() {
    if (foleyLoaded) return Promise.resolve();
    if (foleyDecoding) return foleyDecoding;
    const c = ensureContext();
    if (!c) return Promise.resolve();
    foleyDecoding = (async () => {
      try {
        await prefetchFoley();
        await Promise.all(
          KEYS.map(async (k) => {
            if (buffers[k]) return;
            let ab = rawBuffers[k];
            if (!ab) {
              const res = await fetch(resolveUrl(k, `./audio/${k}.wav`));
              if (!res.ok) return;
              ab = await res.arrayBuffer();
            }
            // Copy slice so decodeAudioData never detaches cached raw buffer if retried
            const decoded = await c.decodeAudioData(ab.slice(0));
            if (decoded) buffers[k] = decoded;
          })
        );
        if (Object.keys(buffers).length > 0) {
          foleyLoaded = true;
        }
      } catch (err) {
        console.warn('Cloth foley load error:', err);
      } finally {
        foleyDecoding = null;
      }
    })();
    return foleyDecoding;
  }

  function stopStroke() {
    if (strokeGain && ctx) {
      const now = ctx.currentTime;
      strokeGain.gain.cancelScheduledValues(now);
      strokeGain.gain.setTargetAtTime(0, now, 0.018);
      strokeGain = null;
    }
  }

  /**
   * Synchronous gesture unlock — MUST be invoked directly inside touchstart/touchend/pointerdown/click
   * before any await, so iOS Safari unlocks BOTH WebAudio and streaming <audio> on the first tap!
   */
  function unlockFromGesture(tryMusic = true) {
    enablePlaybackAudioSession();
    const c = ensureContext();
    if (c) {
      if (c.state !== 'running') {
        try {
          c.resume().catch(() => {});
        } catch (_) {}
      }
      primeWebAudioSilentTick(c);
      decodeFoley();
    }

    if (tryMusic && !userMutedMusic && !musicPlaying && !startingMusic) {
      const el = ensureMusicEl();
      if (el) {
        startingMusic = true;
        currentMusicVol = 0.02;
        try { el.volume = 0.02; } catch (_) {}
        const p = el.play();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            musicPlaying = true;
            startingMusic = false;
            animateMusicVolume(MUSIC_GAIN, 420);
          }).catch(() => {
            musicPlaying = false;
            startingMusic = false;
          });
        } else {
          musicPlaying = !el.paused;
          startingMusic = false;
          if (musicPlaying) animateMusicVolume(MUSIC_GAIN, 420);
        }
      }
    }
  }

  async function unlock() {
    enablePlaybackAudioSession();
    const c = ensureContext();
    if (!c) return null;
    if (c.state === 'suspended') {
      try {
        await c.resume();
      } catch (_) {}
    }
    decodeFoley();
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
    unlockFromGesture(false);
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
    if (!soundEnabled || !ctx || document.hidden) return 0;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    if (ctx.state !== 'running') return 0;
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
    const volume = (isSkirt ? 0.29 : 0.18) * body * Math.sqrt(speed) * (0.74 + 0.26 * Math.min(1, load));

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
   * Pre-tear "held breath" ducking on streaming BGM above 70% tension.
   */
  function setTensionBreath(tension = 0) {
    if (!musicEl || !musicPlaying) return;
    const breath = Math.max(0, Math.min(1, (tension - 0.70) / 0.29));
    currentBreathFreq = Math.round(20000 * Math.pow(1150 / 20000, breath * breath));
    const duckVol = MUSIC_GAIN * (1.0 - breath * 0.42);
    if (Math.abs(duckVol - currentMusicVol) > 0.015) {
      currentMusicVol = duckVol;
      try { musicEl.volume = Math.max(0.02, duckVol); } catch (_) {}
    }
  }

  function releaseTensionBreath() {
    currentBreathFreq = 20000;
    if (musicEl && musicPlaying) {
      animateMusicVolume(MUSIC_GAIN, 220);
    }
  }

  function playTear() {
    stopStroke();
    releaseTensionBreath();
    play('rip', 0.27, 1.12, 6500, false);
  }

  function playRelease(lift, speed = 0.5) {
    stopStroke();
    const strength = Math.min(1, 0.72 * lift + 0.28 * Math.min(1, speed));
    if (strength > 0.035) {
      play('snap', 0.24 * strength, 0.9 + strength * 0.1, 1450 + strength * 1350, false);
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

  function tick() {}

  async function startMusicLoop(fromAuto = false) {
    if (fromAuto && userMutedMusic) return false;
    if (musicPlaying) return true;
    if (startingMusic) return false;
    startingMusic = true;
    try {
      enablePlaybackAudioSession();
      const el = ensureMusicEl();
      if (!el) return false;
      currentMusicVol = 0.02;
      try { el.volume = 0.02; } catch (_) {}
      await el.play();
      musicPlaying = true;
      animateMusicVolume(MUSIC_GAIN, 420);
      return true;
    } catch (_) {
      musicPlaying = false;
      return false;
    } finally {
      startingMusic = false;
    }
  }

  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && musicPlaying && musicEl && musicEl.paused && !userMutedMusic) {
        musicEl.play().catch(() => {});
      }
      if (!document.hidden && ctx && ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
    });
  }

  async function toggleMusic() {
    const el = ensureMusicEl();
    if (!musicPlaying) {
      userMutedMusic = false;
      return startMusicLoop(false);
    }
    userMutedMusic = true;
    musicPlaying = false;
    if (el) {
      animateMusicVolume(0.001, 180);
      window.setTimeout(() => {
        if (!musicPlaying) {
          try { el.pause(); } catch (_) {}
        }
      }, 210);
    }
    return false;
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
    unlockFromGesture,
    prefetchFoley,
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
      musicLoaded: !!(musicEl && musicEl.readyState >= 1),
      musicDuration: musicEl && Number.isFinite(musicEl.duration) ? Number(musicEl.duration.toFixed(2)) : 0,
      musicPlaying,
      musicFilterFreq: Math.round(currentBreathFreq),
      soundEnabled,
      rms: Number(getOutputRMS().toFixed(4)),
    }),
  };
}
