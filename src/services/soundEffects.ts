/**
 * Synthesized Web Audio API Sound Effects for Jitdermtae (จิตเดิมแท้)
 * - Master DynamicsCompressor + Gain bus for rich, loud, distortion-free playback on mobile speakers
 * - Automatic iOS Safari / Android Chrome / LINE WebView audio unlock (including iOS AudioSession playback mode)
 * - Tactile bamboo Siem Si rattle, crisp 99-card riffle shuffle, and guided inhale/exhale breathing audio
 */

const SOUND_PREF_KEY = 'jitdermtae_sound_enabled_v1';

type SoundListener = (enabled: boolean) => void;
const listeners = new Set<SoundListener>();

let audioCtx: AudioContext | null = null;
let masterCompressor: DynamicsCompressorNode | null = null;
let masterGainNode: GainNode | null = null;
let cachedNoiseBuffer: AudioBuffer | null = null;
let cachedBreathNoiseBuffer: AudioBuffer | null = null;
let cachedEnabled: boolean | null = null;
let iosHtmlAudioPrimed = false;
let globalUnlockBound = false;

// Tiny 44-byte valid silent PCM WAV to switch iOS Safari hardware audio session to media playback
const SILENT_WAV_DATA_URI =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

function readInitialPreference(): boolean {
  if (cachedEnabled !== null) return cachedEnabled;
  try {
    const raw = localStorage.getItem(SOUND_PREF_KEY);
    cachedEnabled = raw === null ? true : raw !== 'false';
  } catch {
    cachedEnabled = true;
  }
  return cachedEnabled;
}

export function isSoundEnabled(): boolean {
  return readInitialPreference();
}

export function setSoundEnabled(enabled: boolean): void {
  cachedEnabled = enabled;
  try {
    localStorage.setItem(SOUND_PREF_KEY, enabled ? 'true' : 'false');
  } catch {
    // Ignore storage quota errors
  }
  listeners.forEach((cb) => {
    try {
      cb(enabled);
    } catch {
      // Ignore listener errors
    }
  });
}

export function toggleSoundEnabled(): boolean {
  const next = !isSoundEnabled();
  setSoundEnabled(next);
  if (next) {
    unlockAudioEngine();
  }
  return next;
}

export function subscribeSoundPreference(cb: SoundListener): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

function getAudioContextClass(): typeof AudioContext | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    AudioContext?: typeof AudioContext;
    webkitAudioContext?: typeof AudioContext;
  };
  return w.AudioContext ?? w.webkitAudioContext ?? null;
}

function configureMobileAudioSession(): void {
  if (typeof navigator === 'undefined') return;
  try {
    const nav = navigator as unknown as {
      audioSession?: { type?: string };
    };
    if (nav.audioSession && nav.audioSession.type !== 'playback') {
      nav.audioSession.type = 'playback';
    }
  } catch {
    // Not supported on this browser
  }
}

function primeIosMediaChannel(): void {
  if (iosHtmlAudioPrimed || typeof document === 'undefined') return;
  iosHtmlAudioPrimed = true;
  try {
    const audio = document.createElement('audio');
    audio.setAttribute('playsinline', 'true');
    audio.src = SILENT_WAV_DATA_URI;
    audio.volume = 0.01;
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        iosHtmlAudioPrimed = false;
      });
    }
  } catch {
    iosHtmlAudioPrimed = false;
  }
}

function getOrCreateContextAndBus(): { ctx: AudioContext; bus: AudioNode } | null {
  if (!isSoundEnabled()) return null;
  try {
    configureMobileAudioSession();

    if (!audioCtx || audioCtx.state === 'closed') {
      const Ctx = getAudioContextClass();
      if (!Ctx) return null;
      audioCtx = new Ctx();
      masterCompressor = null;
      masterGainNode = null;
    }

    if (!masterCompressor || !masterGainNode) {
      masterCompressor = audioCtx.createDynamicsCompressor();
      masterCompressor.threshold.setValueAtTime(-10, audioCtx.currentTime);
      masterCompressor.knee.setValueAtTime(10, audioCtx.currentTime);
      masterCompressor.ratio.setValueAtTime(5, audioCtx.currentTime);
      masterCompressor.attack.setValueAtTime(0.003, audioCtx.currentTime);
      masterCompressor.release.setValueAtTime(0.14, audioCtx.currentTime);

      masterGainNode = audioCtx.createGain();
      // Boost master presence for crisp audibility on mobile phone speakers
      masterGainNode.gain.setValueAtTime(1.38, audioCtx.currentTime);

      masterCompressor.connect(masterGainNode);
      masterGainNode.connect(audioCtx.destination);
    }

    return { ctx: audioCtx, bus: masterCompressor };
  } catch {
    return null;
  }
}

/**
 * Synchronously unlocks and primes WebAudio inside a user tap/touch gesture (critical for iOS Safari & Android).
 */
export function unlockAudioEngine(): void {
  if (!isSoundEnabled()) return;
  try {
    configureMobileAudioSession();
    primeIosMediaChannel();

    const engine = getOrCreateContextAndBus();
    if (!engine) return;
    const { ctx } = engine;

    if (ctx.state === 'suspended' || (ctx.state as string) === 'interrupted') {
      void ctx.resume().catch(() => undefined);
    }

    // Play a 1-sample silent buffer synchronously to wake iOS WebAudio hardware immediately
    const silentBuffer = ctx.createBuffer(1, 1, Math.max(8000, ctx.sampleRate || 44100));
    const src = ctx.createBufferSource();
    src.buffer = silentBuffer;
    src.connect(ctx.destination);
    src.start(0);
  } catch {
    // Graceful no-op
  }
}

function bindGlobalMobileUnlock(): void {
  if (globalUnlockBound || typeof window === 'undefined') return;
  globalUnlockBound = true;
  const onFirstGesture = () => {
    if (!isSoundEnabled()) return;
    unlockAudioEngine();
  };
  window.addEventListener('touchstart', onFirstGesture, { passive: true, capture: true });
  window.addEventListener('pointerdown', onFirstGesture, { passive: true, capture: true });
  window.addEventListener('click', onFirstGesture, { passive: true, capture: true });
}

bindGlobalMobileUnlock();

/**
 * Runs a synthesis callback once AudioContext is actively running (waits for resume() on first mobile tap!).
 */
function runWithAudio(render: (ctx: AudioContext, bus: AudioNode) => void): void {
  if (!isSoundEnabled()) return;
  const engine = getOrCreateContextAndBus();
  if (!engine) return;
  const { ctx, bus } = engine;

  if (ctx.state === 'running') {
    try {
      render(ctx, bus);
    } catch {
      // Graceful no-op
    }
    return;
  }

  // Context is suspended/interrupted (very common on iOS first tap) — resume then render immediately
  primeIosMediaChannel();
  ctx
    .resume()
    .then(() => {
      if (!isSoundEnabled() || ctx.state !== 'running') return;
      try {
        render(ctx, bus);
      } catch {
        // Graceful no-op
      }
    })
    .catch(() => undefined);
}

/**
 * Rich, punchy textured noise buffer (~1s) for crisp card riffles and bamboo stick friction.
 */
function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (cachedNoiseBuffer && cachedNoiseBuffer.sampleRate === ctx.sampleRate) {
    return cachedNoiseBuffer;
  }
  const length = Math.floor(ctx.sampleRate * 1.0);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.994 * b0 + white * 0.04;
    b1 = 0.98 * b1 + white * 0.05;
    b2 = 0.94 * b2 + white * 0.07;
    data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.36) * 1.45));
  }
  cachedNoiseBuffer = buffer;
  return buffer;
}

/**
 * Silky 1.5-second loopable velvet pink-noise buffer crafted for natural guided breathing airflow
 * without causing main-thread stalls on mobile devices.
 */
function getBreathNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (cachedBreathNoiseBuffer && cachedBreathNoiseBuffer.sampleRate === ctx.sampleRate) {
    return cachedBreathNoiseBuffer;
  }
  const length = Math.floor(ctx.sampleRate * 1.5);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  let b3 = 0;
  let b4 = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.96900 * b2 + white * 0.1538520;
    b3 = 0.86650 * b3 + white * 0.3104856;
    b4 = 0.55000 * b4 + white * 0.5329522;
    const pink = (b0 + b1 + b2 + b3 + b4 + white * 0.12) * 0.24;
    data[i] = Math.max(-1, Math.min(1, pink));
  }
  // Smooth micro crossfade at edges so looping sounds seamless
  const fadeSamples = Math.min(512, Math.floor(length * 0.05));
  for (let i = 0; i < fadeSamples; i++) {
    const w = i / fadeSamples;
    data[i] *= w;
    data[length - 1 - i] *= w;
  }
  cachedBreathNoiseBuffer = buffer;
  return buffer;
}

/**
 * Crisp wooden/crystal peg tick as a wheel sector passes the pointer.
 */
export function playWheelPegTick(pitchMultiplier = 1, volume = 0.34): void {
  runWithAudio((ctx, bus) => {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = 'triangle';
    const baseFreq = 820 * pitchMultiplier;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(280 * pitchMultiplier, now + 0.042);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1450 * pitchMultiplier, now);
    filter.Q.setValueAtTime(1.6, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.048);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(bus);

    osc.start(now);
    osc.stop(now + 0.055);
  });
}

/**
 * Decelerating peg ticks followed by a warm singing-bowl / crystal chime.
 */
export function playWheelStopSequence(decelMs = 650): void {
  runWithAudio((ctx, bus) => {
    const now = ctx.currentTime;
    const decelSec = Math.max(0.25, decelMs / 1000);
    const tickOffsets = [0.06, 0.17, 0.32, 0.5].map((r) => r * decelSec);
    tickOffsets.forEach((offset, idx) => {
      const t = now + offset;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const freq = 760 - idx * 55;
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(250, t + 0.045);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.32 - idx * 0.035, t + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.052);

      osc.connect(gain);
      gain.connect(bus);
      osc.start(t);
      osc.stop(t + 0.058);
    });

    const chimeStart = now + decelSec * 0.85;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, chimeStart + idx * 0.045);

      const peak = idx === 0 ? 0.28 : idx === 1 ? 0.22 : 0.16;
      const dur = 0.88 - idx * 0.08;
      gain.gain.setValueAtTime(0.0001, chimeStart + idx * 0.045);
      gain.gain.linearRampToValueAtTime(peak, chimeStart + idx * 0.045 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, chimeStart + idx * 0.045 + dur);

      osc.connect(gain);
      gain.connect(bus);
      osc.start(chimeStart + idx * 0.045);
      osc.stop(chimeStart + idx * 0.045 + dur + 0.03);
    });
  });
}

/**
 * Vivid, deeply tactile 99-card riffle-shuffle burst (loud, crisp card snaps + warm deck body)
 * engineered to build real emotion and presence on both smartphone speakers and desktop.
 */
export function playCardShuffleRiffle(): void {
  runWithAudio((ctx, bus) => {
    const now = ctx.currentTime;
    const noiseBuffer = getNoiseBuffer(ctx);
    const flutterCount = 7;

    // 1) Crisp multi-card papery riffle cascade
    for (let i = 0; i < flutterCount; i++) {
      const t = now + i * 0.029 + Math.random() * 0.005;
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1750 + i * 210 + Math.random() * 260, t);
      filter.Q.setValueAtTime(1.15, t);

      const gain = ctx.createGain();
      const peak = 0.56 + (i % 2 === 0 ? 0.14 : 0.04) + Math.random() * 0.08;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(peak, t + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.046);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(bus);

      const offset = Math.random() * 0.65;
      src.start(t, offset, 0.055);
    }

    // 2) Tactile laminated card-stack thud (gives the shuffle real physical weight!)
    [0.015, 0.115].forEach((offset, idx) => {
      const t = now + offset;
      const bodyOsc = ctx.createOscillator();
      const bodyGain = ctx.createGain();
      bodyOsc.type = 'triangle';
      bodyOsc.frequency.setValueAtTime(idx === 0 ? 440 : 370, t);
      bodyOsc.frequency.exponentialRampToValueAtTime(145, t + 0.036);

      bodyGain.gain.setValueAtTime(0.0001, t);
      bodyGain.gain.linearRampToValueAtTime(idx === 0 ? 0.28 : 0.22, t + 0.004);
      bodyGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.042);

      bodyOsc.connect(bodyGain);
      bodyGain.connect(bus);
      bodyOsc.start(t);
      bodyOsc.stop(t + 0.048);
    });
  });
}

/**
 * Lush sweeping paper fan cascade when stopping the shuffle and spreading all 99 cards.
 */
export function playCardSpreadFan(): void {
  runWithAudio((ctx, bus) => {
    const now = ctx.currentTime;
    const noiseBuffer = getNoiseBuffer(ctx);

    // 1) Rich sweeping card-fan swoosh
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(950, now);
    filter.frequency.exponentialRampToValueAtTime(3400, now + 0.2);
    filter.frequency.exponentialRampToValueAtTime(1450, now + 0.4);
    filter.Q.setValueAtTime(0.95, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.68, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(bus);
    src.start(now, 0.04, 0.45);

    // 2) Subtle luminous readiness shimmer as the 9x11 grid settles
    [587.33, 880.0].forEach((freq, idx) => {
      const t = now + 0.14 + idx * 0.06;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);

      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(idx === 0 ? 0.22 : 0.16, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.48);

      osc.connect(g);
      g.connect(bus);
      osc.start(t);
      osc.stop(t + 0.52);
    });
  });
}

/**
 * Crisp card-flip paper snap + radiant celestial chime when revealing a chosen oracle card or Siem Si stick.
 */
export function playCardFlipReveal(slotIndex = 0): void {
  runWithAudio((ctx, bus) => {
    const now = ctx.currentTime;
    const noiseBuffer = getNoiseBuffer(ctx);

    // 1) Snappy card-turn papery whoosh
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1350, now);
    filter.frequency.exponentialRampToValueAtTime(3100, now + 0.095);
    filter.Q.setValueAtTime(1.15, now);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.0001, now);
    noiseGain.gain.linearRampToValueAtTime(0.54, now + 0.012);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);

    src.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(bus);
    src.start(now, 0.08, 0.15);

    // 2) Clear celestial bell chord (ascending harmony for 3-card picks: Past -> Present -> Future)
    const chordSets: number[][] = [
      [587.33, 880.0, 1174.66], // D5 + A5 + D6
      [659.25, 987.77, 1318.51], // E5 + B5 + E6
      [783.99, 1174.66, 1567.98], // G5 + D6 + G6
    ];
    const freqs = chordSets[slotIndex % chordSets.length];
    freqs.forEach((freq, idx) => {
      const t = now + 0.04 + idx * 0.038;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);

      const peak = idx === 0 ? 0.34 : idx === 1 ? 0.22 : 0.13;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(peak, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.65);

      osc.connect(gain);
      gain.connect(bus);
      osc.start(t);
      osc.stop(t + 0.7);
    });
  });
}

/**
 * Bold, unmistakable hollow bamboo Siem Si cylinder shaking rattle!
 * Tuned specifically for clear, lively acoustic projection on iPhone/Android speakers.
 */
export function playSiemSiShakeRattle(): void {
  runWithAudio((ctx, bus) => {
    const now = ctx.currentTime;
    const noiseBuffer = getNoiseBuffer(ctx);
    const knockCount = 6 + Math.floor(Math.random() * 2);

    // 1) Hollow wooden cylinder body resonance (authentic bamboo cup thump)
    [0, 0.13].forEach((offset, idx) => {
      const t = now + offset;
      const bodyOsc = ctx.createOscillator();
      const bodyGain = ctx.createGain();
      bodyOsc.type = 'triangle';
      const bodyFreq = idx === 0 ? 520 + Math.random() * 90 : 460 + Math.random() * 80;
      bodyOsc.frequency.setValueAtTime(bodyFreq, t);
      bodyOsc.frequency.exponentialRampToValueAtTime(bodyFreq * 0.45, t + 0.055);

      bodyGain.gain.setValueAtTime(0.0001, t);
      bodyGain.gain.linearRampToValueAtTime(0.38, t + 0.004);
      bodyGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.062);

      bodyOsc.connect(bodyGain);
      bodyGain.connect(bus);
      bodyOsc.start(t);
      bodyOsc.stop(t + 0.068);
    });

    // 2) Dense clacking bamboo fortune sticks knocking against each other & cylinder rim
    for (let i = 0; i < knockCount; i++) {
      const t = now + i * 0.036 + Math.random() * 0.01;

      // Primary woody stick clack (tuned into 900–2400Hz mobile speaker sweet spot)
      const osc = ctx.createOscillator();
      const oscFilter = ctx.createBiquadFilter();
      const oscGain = ctx.createGain();

      const woodPitch = 860 + Math.random() * 780;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(woodPitch, t);
      osc.frequency.exponentialRampToValueAtTime(woodPitch * 0.46, t + 0.036);

      oscFilter.type = 'bandpass';
      oscFilter.frequency.setValueAtTime(woodPitch * 1.25, t);
      oscFilter.Q.setValueAtTime(1.85, t);

      const peakVol = 0.56 + Math.random() * 0.24;
      oscGain.gain.setValueAtTime(0.0001, t);
      oscGain.gain.linearRampToValueAtTime(peakVol, t + 0.0025);
      oscGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.044);

      osc.connect(oscFilter);
      oscFilter.connect(oscGain);
      oscGain.connect(bus);
      osc.start(t);
      osc.stop(t + 0.048);

      // Crisp bamboo stick sliding/clicking friction
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer;
      const nFilter = ctx.createBiquadFilter();
      nFilter.type = 'bandpass';
      nFilter.frequency.setValueAtTime(1600 + Math.random() * 1400, t);
      nFilter.Q.setValueAtTime(1.5, t);

      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.0001, t);
      nGain.gain.linearRampToValueAtTime(0.38, t + 0.003);
      nGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.034);

      src.connect(nFilter);
      nFilter.connect(nGain);
      nGain.connect(bus);
      src.start(t, Math.random() * 0.65, 0.04);
    }
  });
}

/**
 * Loud, distinct bamboo stick landing clicks + luminous crystal chime when 3 sticks pop out.
 */
export function playSiemSiStickDrop(): void {
  runWithAudio((ctx, bus) => {
    const now = ctx.currentTime;

    // 1) Three crisp wooden bamboo sticks landing
    [0, 0.068, 0.132].forEach((offset, idx) => {
      const t = now + offset;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const f = idx === 0 ? 1020 : idx === 1 ? 1240 : 1420;
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.exponentialRampToValueAtTime(f * 0.42, t + 0.05);

      const peak = idx === 0 ? 0.68 : idx === 1 ? 0.58 : 0.46;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(peak, t + 0.003);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.058);

      osc.connect(gain);
      gain.connect(bus);
      osc.start(t);
      osc.stop(t + 0.064);
    });

    // 2) Warm luminous crystal triad
    const notes = [587.33, 739.99, 880.0, 1174.66];
    notes.forEach((freq, idx) => {
      const t = now + 0.16 + idx * 0.045;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(idx === 0 ? 0.34 : 0.22, t + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.8);

      osc.connect(gain);
      gain.connect(bus);
      osc.start(t);
      osc.stop(t + 0.85);
    });
  });
}

/**
 * Full 3.85-second immersive Guided Inhale Sound for the Square Breath Light Frame:
 * Soft rising breathing airflow ("หายใจเข้าช้าๆ 1-2-3-4") layered with a warm 432Hz singing bowl swell.
 */
export function playBreathInhaleChime(): void {
  runWithAudio((ctx, bus) => {
    const now = ctx.currentTime;

    // 1) Realistic calm rising inhale airflow (3.85 seconds)
    const breathSrc = ctx.createBufferSource();
    breathSrc.buffer = getBreathNoiseBuffer(ctx);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(420, now);
    bp.frequency.exponentialRampToValueAtTime(1320, now + 3.4);
    bp.frequency.exponentialRampToValueAtTime(980, now + 3.85);
    bp.Q.setValueAtTime(1.35, now);

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(260, now);

    const breathGain = ctx.createGain();
    breathGain.gain.setValueAtTime(0.0001, now);
    breathGain.gain.linearRampToValueAtTime(0.46, now + 1.45);
    breathGain.gain.setValueAtTime(0.44, now + 2.9);
    breathGain.gain.exponentialRampToValueAtTime(0.0001, now + 3.88);

    breathSrc.connect(bp);
    bp.connect(hp);
    hp.connect(breathGain);
    breathGain.connect(bus);
    breathSrc.loop = true;
    breathSrc.start(now, 0, 3.92);

    // 2) Warm luminous singing-bowl harmonic foundation
    const partials = [
      { freq: 432, peak: 0.26, dur: 3.4 },
      { freq: 648, peak: 0.14, dur: 2.9 },
      { freq: 864, peak: 0.08, dur: 2.3 },
    ];

    partials.forEach((p, idx) => {
      const t = now + idx * 0.04;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(p.freq, t);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(p.peak, t + 0.55);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + p.dur);

      osc.connect(gain);
      gain.connect(bus);
      osc.start(t);
      osc.stop(t + p.dur + 0.06);
    });
  });
}

/**
 * Full 3.85-second immersive Guided Exhale Sound for the Square Breath Light Frame:
 * Soft releasing exhale sigh airflow ("หายใจออกช้าๆ 1-2-3-4") layered with soothing descending bowl tones.
 */
export function playBreathExhaleChime(): void {
  runWithAudio((ctx, bus) => {
    const now = ctx.currentTime;

    // 1) Realistic calming releasing exhale airflow (3.85 seconds)
    const breathSrc = ctx.createBufferSource();
    breathSrc.buffer = getBreathNoiseBuffer(ctx);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1280, now);
    bp.frequency.exponentialRampToValueAtTime(420, now + 3.6);
    bp.Q.setValueAtTime(1.25, now);

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(240, now);

    const breathGain = ctx.createGain();
    breathGain.gain.setValueAtTime(0.0001, now);
    breathGain.gain.linearRampToValueAtTime(0.48, now + 0.55);
    breathGain.gain.exponentialRampToValueAtTime(0.18, now + 2.8);
    breathGain.gain.exponentialRampToValueAtTime(0.0001, now + 3.88);

    breathSrc.connect(bp);
    bp.connect(hp);
    hp.connect(breathGain);
    breathGain.connect(bus);
    breathSrc.loop = true;
    breathSrc.start(now, 0.1, 3.92);

    // 2) Gentle descending relaxation bell tones
    const notes = [
      { freq: 528, delay: 0, peak: 0.24, dur: 2.4 },
      { freq: 396, delay: 0.18, peak: 0.22, dur: 3.1 },
    ];

    notes.forEach((n) => {
      const t = now + n.delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(n.freq, t);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(n.peak, t + 0.32);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + n.dur);

      osc.connect(gain);
      gain.connect(bus);
      osc.start(t);
      osc.stop(t + n.dur + 0.06);
    });
  });
}

/**
 * Luminous ascending crystal lotus arpeggio when the 3 floating Lotus Light Orbs bloom.
 */
export function playLotusOrbsRevealChime(): void {
  runWithAudio((ctx, bus) => {
    const now = ctx.currentTime;
    const notes = [587.33, 659.25, 739.99, 880.0, 1174.66];
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.085;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(idx === notes.length - 1 ? 0.34 : 0.24, t + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);

      osc.connect(gain);
      gain.connect(bus);
      osc.start(t);
      osc.stop(t + 1.15);
    });
  });
}

/**
 * Clear meditative 1-second crystalline droplet pulse for counting 1-2-3-4 along each side of the Square Breath Frame.
 */
export function playBreathSecondTick(countNum: 1 | 2 | 3 | 4, isInhale: boolean): void {
  runWithAudio((ctx, bus) => {
    const now = ctx.currentTime;
    const inhaleFreqs = [440, 493.88, 554.37, 659.25];
    const exhaleFreqs = [587.33, 523.25, 466.16, 392.0];
    const freq = (isInhale ? inhaleFreqs : exhaleFreqs)[countNum - 1] ?? 440;

    // Fundamental crystal droplet
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    const peak = countNum === 1 ? 0.26 : 0.19;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.52);

    osc.connect(gain);
    gain.connect(bus);
    osc.start(now);
    osc.stop(now + 0.56);

    // Delicate 2x harmonic bell shimmer (ensures crisp audibility on smartphone speakers)
    const harmonic = ctx.createOscillator();
    const hGain = ctx.createGain();
    harmonic.type = 'sine';
    harmonic.frequency.setValueAtTime(freq * 2, now);

    hGain.gain.setValueAtTime(0.0001, now);
    hGain.gain.linearRampToValueAtTime(peak * 0.34, now + 0.015);
    hGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);

    harmonic.connect(hGain);
    hGain.connect(bus);
    harmonic.start(now);
    harmonic.stop(now + 0.38);
  });
}

/**
 * Gentle meditative resonance when the Inner Compass light ring begins its tranquil orbit.
 */
export function playCompassStartChime(): void {
  runWithAudio((ctx, bus) => {
    const now = ctx.currentTime;
    const tones = [
      { freq: 432, peak: 0.24, dur: 1.6 },
      { freq: 540, peak: 0.15, dur: 1.4 },
      { freq: 864, peak: 0.08, dur: 1.1 },
    ];
    tones.forEach((tone, idx) => {
      const t = now + idx * 0.04;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(tone.freq, t);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(tone.peak, t + 0.14);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + tone.dur);

      osc.connect(gain);
      gain.connect(bus);
      osc.start(t);
      osc.stop(t + tone.dur + 0.05);
    });
  });
}

/**
 * Crisp crystalline focus-lock chime when stopping the Inner Compass ("หยุดเมื่อใจนิ่ง").
 */
export function playCompassStopLockChime(): void {
  runWithAudio((ctx, bus) => {
    const now = ctx.currentTime;
    const notes = [528.0, 659.25, 783.99, 1056.0];
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.075;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(idx === 0 ? 0.32 : 0.22, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.95);

      osc.connect(gain);
      gain.connect(bus);
      osc.start(t);
      osc.stop(t + 1.0);
    });
  });
}
