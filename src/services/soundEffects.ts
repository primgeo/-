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
