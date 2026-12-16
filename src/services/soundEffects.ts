/**
 * Synthesized Web Audio API Sound Effects for Jitdermtae (จิตเดิมแท้)
 * Zero external audio file dependencies — instant response, iOS Safari safe,
 * and synced with persistent mute preference across all sections.
 */

const SOUND_PREF_KEY = 'jitdermtae_sound_enabled_v1';

type SoundListener = (enabled: boolean) => void;
const listeners = new Set<SoundListener>();

let audioCtx: AudioContext | null = null;
let cachedNoiseBuffer: AudioBuffer | null = null;
let cachedEnabled: boolean | null = null;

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
    ensureAudioContext();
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

function ensureAudioContext(): AudioContext | null {
  if (!isSoundEnabled()) return null;
  try {
    if (!audioCtx) {
      const Ctx = getAudioContextClass();
      if (!Ctx) return null;
      audioCtx = new Ctx();
    }
    if (audioCtx.state === 'suspended') {
      void audioCtx.resume().catch(() => undefined);
    }
    return audioCtx;
  } catch {
    return null;
  }
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (cachedNoiseBuffer && cachedNoiseBuffer.sampleRate === ctx.sampleRate) {
    return cachedNoiseBuffer;
  }
  const length = Math.floor(ctx.sampleRate * 0.5);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  // Warm pink-ish noise for realistic papery card texture
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.997 * b0 + white * 0.029;
    b1 = 0.985 * b1 + white * 0.032;
    b2 = 0.950 * b2 + white * 0.048;
    data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.18) * 1.4));
  }
  cachedNoiseBuffer = buffer;
  return buffer;
}

/**
 * Crisp wooden/crystal peg tick as a wheel sector passes the pointer.
 */
export function playWheelPegTick(pitchMultiplier = 1, volume = 0.14): void {
  const ctx = ensureAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = 'triangle';
    const baseFreq = 760 * pitchMultiplier;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(240 * pitchMultiplier, now + 0.038);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1400 * pitchMultiplier, now);
    filter.Q.setValueAtTime(2.2, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.05);
  } catch {
    // Graceful no-op
  }
}

/**
 * Decelerating peg ticks followed by a warm singing-bowl / crystal chime when the wheel stops.
 */
export function playWheelStopSequence(decelMs = 650): void {
  const ctx = ensureAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const decelSec = Math.max(0.25, decelMs / 1000);
    // 4 slowing clicks across the deceleration curve
    const tickOffsets = [0.06, 0.17, 0.32, 0.50].map((r) => r * decelSec);
    tickOffsets.forEach((offset, idx) => {
      const t = now + offset;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const freq = 720 - idx * 55;
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(220, t + 0.042);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.13 - idx * 0.015, t + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.048);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.052);
    });

    // Luminous singing-bowl harmonic chord when the wheel settles
    const chimeStart = now + decelSec * 0.85;
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 - E5 - G5 - C6 warm resonance
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, chimeStart + idx * 0.045);

      const peak = idx === 0 ? 0.11 : idx === 1 ? 0.08 : 0.055;
      const dur = 0.85 - idx * 0.08;
      gain.gain.setValueAtTime(0.0001, chimeStart + idx * 0.045);
      gain.gain.linearRampToValueAtTime(peak, chimeStart + idx * 0.045 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, chimeStart + idx * 0.045 + dur);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(chimeStart + idx * 0.045);
      osc.stop(chimeStart + idx * 0.045 + dur + 0.03);
    });
  } catch {
    // Graceful no-op
  }
}

/**
 * Tactile papery riffle-shuffle burst synced to each shuffle cycle of the 99-card deck.
 */
export function playCardShuffleRiffle(): void {
  const ctx = ensureAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const noiseBuffer = getNoiseBuffer(ctx);
    const flutterCount = 5;

    for (let i = 0; i < flutterCount; i++) {
      const t = now + i * 0.038 + Math.random() * 0.006;
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1650 + i * 190 + Math.random() * 200, t);
      filter.Q.setValueAtTime(1.6, t);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.11, t + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.042);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      const offset = Math.random() * 0.25;
      src.start(t, offset, 0.05);
    }
  } catch {
    // Graceful no-op
  }
}

/**
 * Silky paper fan sweep when stopping the shuffle and spreading all 99 cards.
 */
export function playCardSpreadFan(): void {
  const ctx = ensureAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const noiseBuffer = getNoiseBuffer(ctx);
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(900, now);
    filter.frequency.exponentialRampToValueAtTime(2800, now + 0.22);
    filter.frequency.exponentialRampToValueAtTime(1200, now + 0.36);
    filter.Q.setValueAtTime(1.2, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    src.start(now, 0.05, 0.4);
  } catch {
    // Graceful no-op
  }
}

/**
 * Crisp card-flip paper whoosh + soft crystal chime when revealing a chosen oracle card.
 */
export function playCardFlipReveal(slotIndex = 0): void {
  const ctx = ensureAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const noiseBuffer = getNoiseBuffer(ctx);

    // 1) Short papery flip whoosh
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1200, now);
    filter.frequency.exponentialRampToValueAtTime(2600, now + 0.09);
    filter.Q.setValueAtTime(1.4, now);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.0001, now);
    noiseGain.gain.linearRampToValueAtTime(0.11, now + 0.015);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);

    src.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    src.start(now, 0.08, 0.14);

    // 2) Gentle celestial bell note (ascending harmony for 3-card picks: Past -> Present -> Future)
    const chordSets: number[][] = [
      [587.33, 880.0], // D5 + A5
      [659.25, 987.77], // E5 + B5
      [783.99, 1174.66], // G5 + D6
    ];
    const freqs = chordSets[slotIndex % chordSets.length];
    freqs.forEach((freq, idx) => {
      const t = now + 0.045 + idx * 0.04;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(idx === 0 ? 0.09 : 0.055, t + 0.016);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.6);
    });
  } catch {
    // Graceful no-op
  }
}

/**
 * Realistic hollow bamboo Siem Si cylinder shaking rattle (multiple wooden sticks clacking inside).
 */
export function playSiemSiShakeRattle(): void {
  const ctx = ensureAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const noiseBuffer = getNoiseBuffer(ctx);
    const knockCount = 4 + Math.floor(Math.random() * 3);

    for (let i = 0; i < knockCount; i++) {
      const t = now + i * 0.042 + Math.random() * 0.014;

      // 1) Woody bamboo stick click (bandpass resonant oscillator)
      const osc = ctx.createOscillator();
      const oscFilter = ctx.createBiquadFilter();
      const oscGain = ctx.createGain();

      const woodPitch = 620 + Math.random() * 580;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(woodPitch, t);
      osc.frequency.exponentialRampToValueAtTime(woodPitch * 0.48, t + 0.032);

      oscFilter.type = 'bandpass';
      oscFilter.frequency.setValueAtTime(woodPitch * 1.35, t);
      oscFilter.Q.setValueAtTime(3.6, t);

      const peakVol = 0.095 + Math.random() * 0.055;
      oscGain.gain.setValueAtTime(0.0001, t);
      oscGain.gain.linearRampToValueAtTime(peakVol, t + 0.003);
      oscGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.038);

      osc.connect(oscFilter);
      oscFilter.connect(oscGain);
      oscGain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.042);

      // 2) Short wooden friction / hollow cylinder body rustle
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer;
      const nFilter = ctx.createBiquadFilter();
      nFilter.type = 'bandpass';
      nFilter.frequency.setValueAtTime(1100 + Math.random() * 900, t);
      nFilter.Q.setValueAtTime(2.4, t);

      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.0001, t);
      nGain.gain.linearRampToValueAtTime(0.065, t + 0.004);
      nGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.028);

      src.connect(nFilter);
      nFilter.connect(nGain);
      nGain.connect(ctx.destination);
      src.start(t, Math.random() * 0.25, 0.035);
    }
  } catch {
    // Graceful no-op
  }
}

/**
 * Distinct bamboo stick landing click + luminous crystal chime when stopping the Siem Si shake.
 */
export function playSiemSiStickDrop(): void {
  const ctx = ensureAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;

    // 1) Two crisp wooden stick taps as the sticks pop out
    [0, 0.075].forEach((offset, idx) => {
      const t = now + offset;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const f = idx === 0 ? 940 : 1120;
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.exponentialRampToValueAtTime(f * 0.42, t + 0.045);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(idx === 0 ? 0.14 : 0.11, t + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.052);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.058);
    });

    // 2) Warm luminous crystal chord
    const notes = [587.33, 739.99, 880.0, 1174.66]; // D5 - F#5 - A5 - D6 uplifting triad
    notes.forEach((freq, idx) => {
      const t = now + 0.14 + idx * 0.045;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(idx === 0 ? 0.095 : 0.06, t + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.72);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.76);
    });
  } catch {
    // Graceful no-op
  }
}

/**
 * Serene singing-bowl swell when beginning a mindful inhale on the Breath Light Orb.
 */
export function playBreathInhaleChime(): void {
  const ctx = ensureAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const partials = [
      { freq: 432, peak: 0.085, dur: 2.1 },
      { freq: 648, peak: 0.042, dur: 1.8 },
      { freq: 864, peak: 0.022, dur: 1.5 },
    ];

    partials.forEach((p, idx) => {
      const t = now + idx * 0.03;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(p.freq, t);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(p.peak, t + 0.32);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + p.dur);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + p.dur + 0.05);
    });
  } catch {
    // Graceful no-op
  }
}

/**
 * Soft warm harmonic tone when entering the gentle exhale phase.
 */
export function playBreathExhaleChime(): void {
  const ctx = ensureAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const notes = [
      { freq: 528, delay: 0, peak: 0.055, dur: 1.5 },
      { freq: 396, delay: 0.14, peak: 0.06, dur: 1.8 },
    ];

    notes.forEach((n) => {
      const t = now + n.delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(n.freq, t);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(n.peak, t + 0.25);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + n.dur);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + n.dur + 0.05);
    });
  } catch {
    // Graceful no-op
  }
}

/**
 * Luminous ascending crystal lotus arpeggio when the 3 floating Lotus Light Orbs bloom.
 */
export function playLotusOrbsRevealChime(): void {
  const ctx = ensureAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const notes = [587.33, 659.25, 739.99, 880.0, 1174.66]; // D5 - E5 - F#5 - A5 - D6 serene pentatonic bloom
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.085;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(idx === notes.length - 1 ? 0.085 : 0.065, t + 0.035);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.05);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 1.1);
    });
  } catch {
    // Graceful no-op
  }
}

/**
 * Ultra-gentle 1-second crystalline droplet pulse for counting 1-2-3-4 along each side of the Square Breath Frame.
 */
export function playBreathSecondTick(countNum: 1 | 2 | 3 | 4, isInhale: boolean): void {
  const ctx = ensureAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    // Gentle ascending frequencies during inhale (1->4) and serene descending tones during exhale (1->4)
    const inhaleFreqs = [440, 493.88, 554.37, 659.25];
    const exhaleFreqs = [587.33, 523.25, 466.16, 392.0];
    const freq = (isInhale ? inhaleFreqs : exhaleFreqs)[countNum - 1] ?? 440;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    const peak = countNum === 1 ? 0.045 : 0.032;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.035);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.46);
  } catch {
    // Graceful no-op
  }
}

/**
 * Gentle meditative resonance when the Inner Compass light ring begins its tranquil orbit.
 */
export function playCompassStartChime(): void {
  const ctx = ensureAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const tones = [
      { freq: 432, peak: 0.075, dur: 1.6 },
      { freq: 540, peak: 0.04, dur: 1.4 },
      { freq: 864, peak: 0.02, dur: 1.1 },
    ];
    tones.forEach((tone, idx) => {
      const t = now + idx * 0.04;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(tone.freq, t);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(tone.peak, t + 0.16);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + tone.dur);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + tone.dur + 0.05);
    });
  } catch {
    // Graceful no-op
  }
}

/**
 * Crisp crystalline focus-lock chime when stopping the Inner Compass ("หยุดเมื่อใจนิ่ง")
 * and revealing the 3 glowing light portals.
 */
export function playCompassStopLockChime(): void {
  const ctx = ensureAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    // Soft bell focus lock + 3 ascending portal tones
    const notes = [528.0, 659.25, 783.99, 1056.0];
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.075;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(idx === 0 ? 0.095 : 0.068, t + 0.022);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.92);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.96);
    });
  } catch {
    // Graceful no-op
  }
}

