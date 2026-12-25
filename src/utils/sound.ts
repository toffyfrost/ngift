import type { CardOccasion } from '../types/card';

let audioCtx: AudioContext | null = null;
let bgmMasterGain: GainNode | null = null;
let bgmFilter: BiquadFilterNode | null = null;
let bgmDelay: DelayNode | null = null;
let bgmTimer: number | null = null;
let bgmStep = 0;
let bgmRunning = false;
let currentOccasion: CardOccasion = 'newyear2027';
let noiseBuffer: AudioBuffer | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx) {
    audioCtx = new Ctor();
  }
  return audioCtx;
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) {
    return noiseBuffer;
  }
  const length = Math.floor(ctx.sampleRate * 0.12);
  const buf = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBuffer = buf;
  return buf;
}

function ensureBgmBus(ctx: AudioContext): { gain: GainNode; input: AudioNode } {
  if (bgmMasterGain && bgmFilter) {
    return { gain: bgmMasterGain, input: bgmFilter };
  }

  const master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, ctx.currentTime);

  // Bright, crisp low-pass filter so glockenspiel/music-box tones sparkle cheerfully
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(5200, ctx.currentTime);
  filter.Q.setValueAtTime(0.5, ctx.currentTime);

  // Light festive shimmer echo
  const delay = ctx.createDelay(1.0);
  delay.delayTime.setValueAtTime(0.24, ctx.currentTime);
  const delayFilter = ctx.createBiquadFilter();
  delayFilter.type = 'lowpass';
  delayFilter.frequency.setValueAtTime(2800, ctx.currentTime);
  const feedback = ctx.createGain();
  feedback.gain.setValueAtTime(0.18, ctx.currentTime);
  const wet = ctx.createGain();
  wet.gain.setValueAtTime(0.16, ctx.currentTime);

  filter.connect(master);
  filter.connect(delay);
  delay.connect(delayFilter);
  delayFilter.connect(feedback);
  feedback.connect(delay);
  delayFilter.connect(wet);
  wet.connect(master);

  master.connect(ctx.destination);

  bgmMasterGain = master;
  bgmFilter = filter;
  bgmDelay = delay;
  return { gain: master, input: filter };
}

// Note frequency table (Hz)
const N = {
  C3: 130.81,
  D3: 146.83,
  E3: 164.81,
  F3: 174.61,
  G3: 196.0,
  A3: 220.0,
  B3: 246.94,
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  F4: 349.23,
  Fs4: 369.99,
  G4: 392.0,
  A4: 440.0,
  B4: 493.88,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  F5: 698.46,
  Fs5: 739.99,
  G5: 783.99,
  A5: 880.0,
  B5: 987.77,
  C6: 1046.5,
  D6: 1174.66,
} as const;

interface SongStep {
  melody?: number;
  harmony?: number;
  bass?: number;
  chord?: readonly number[];
  jingle?: boolean;
  accent?: boolean;
}

interface OccasionTrack {
  stepMs: number;
  timbre: 'bell' | 'festive' | 'pentatonic' | 'musicbox' | 'bright';
  steps: readonly SongStep[];
}

// 1. Merry Christmas — Joyful "Jingle Bells" chorus in C Major (~132 BPM eighth-note steps)
const CHRISTMAS_TRACK: OccasionTrack = {
  stepMs: 225,
  timbre: 'bell',
  steps: [
    // Bar 1: E - E - E - - - (C major)
    { melody: N.E5, bass: N.C3, chord: [N.C4, N.E4, N.G4], jingle: true, accent: true },
    {},
    { melody: N.E5, jingle: true },
    {},
    { melody: N.E5, bass: N.G3, chord: [N.C4, N.E4, N.G4], jingle: true },
    {},
    { jingle: true },
    {},
    // Bar 2: E - E - E - - - (C major)
    { melody: N.E5, bass: N.C3, chord: [N.C4, N.E4, N.G4], jingle: true, accent: true },
    {},
    { melody: N.E5, jingle: true },
    {},
    { melody: N.E5, bass: N.G3, chord: [N.C4, N.E4, N.G4], jingle: true },
    {},
    { jingle: true },
    {},
    // Bar 3: E - G - C - D - (C major)
    { melody: N.E5, bass: N.C3, chord: [N.C4, N.E4, N.G4], jingle: true, accent: true },
    {},
    { melody: N.G5, jingle: true },
    {},
    { melody: N.C5, bass: N.G3, chord: [N.C4, N.E4, N.G4], jingle: true },
    {},
    { melody: N.D5, jingle: true },
    {},
    // Bar 4: E - - - - - - - (C major sparkle)
    { melody: N.E5, harmony: N.C5, bass: N.C3, chord: [N.C4, N.E4, N.G4], jingle: true, accent: true },
    {},
    { jingle: true },
    {},
    { melody: N.G5, bass: N.G3, jingle: true },
    {},
    { melody: N.C6, jingle: true },
    {},
    // Bar 5: F - F - F - F - (F major)
    { melody: N.F5, bass: N.F3, chord: [N.F4, N.A4, N.C5], jingle: true, accent: true },
    {},
    { melody: N.F5, jingle: true },
    {},
    { melody: N.F5, bass: N.C3, chord: [N.F4, N.A4, N.C5], jingle: true },
    {},
    { melody: N.F5, jingle: true },
    {},
    // Bar 6: F - E - E - E E (C major)
    { melody: N.F5, bass: N.C3, chord: [N.C4, N.E4, N.G4], jingle: true, accent: true },
    {},
    { melody: N.E5, jingle: true },
    {},
    { melody: N.E5, bass: N.G3, chord: [N.C4, N.E4, N.G4], jingle: true },
    {},
    { melody: N.E5, jingle: true },
    { melody: N.E5 },
    // Bar 7: E - D - D - E - (D7 -> G7)
    { melody: N.E5, bass: N.D3, chord: [N.D4, N.Fs4, N.A4], jingle: true, accent: true },
    {},
    { melody: N.D5, jingle: true },
    {},
    { melody: N.D5, bass: N.G3, chord: [N.G3, N.B3, N.D4], jingle: true },
    {},
    { melody: N.E5, jingle: true },
    {},
    // Bar 8: D - - - G - - - (G major)
    { melody: N.D5, bass: N.G3, chord: [N.G3, N.B3, N.D4], jingle: true, accent: true },
    {},
    { jingle: true },
    {},
    { melody: N.G5, harmony: N.B4, bass: N.D3, chord: [N.G3, N.B3, N.D4], jingle: true, accent: true },
    {},
    { jingle: true },
    {},
    // Bar 9-12: Repeat second half resolving cleanly to C!
    // Bar 9: E - E - E - - -
    { melody: N.E5, bass: N.C3, chord: [N.C4, N.E4, N.G4], jingle: true, accent: true },
    {},
    { melody: N.E5, jingle: true },
    {},
    { melody: N.E5, bass: N.G3, chord: [N.C4, N.E4, N.G4], jingle: true },
    {},
    { jingle: true },
    {},
    // Bar 10: E - E - E - - -
    { melody: N.E5, bass: N.C3, chord: [N.C4, N.E4, N.G4], jingle: true, accent: true },
    {},
    { melody: N.E5, jingle: true },
    {},
    { melody: N.E5, bass: N.G3, chord: [N.C4, N.E4, N.G4], jingle: true },
    {},
    { jingle: true },
    {},
    // Bar 11: E - G - C - D -
    { melody: N.E5, bass: N.C3, chord: [N.C4, N.E4, N.G4], jingle: true, accent: true },
    {},
    { melody: N.G5, jingle: true },
    {},
    { melody: N.C5, bass: N.G3, chord: [N.C4, N.E4, N.G4], jingle: true },
    {},
    { melody: N.D5, jingle: true },
    {},
    // Bar 12: E - - - - - - -
    { melody: N.E5, harmony: N.C5, bass: N.C3, chord: [N.C4, N.E4, N.G4], jingle: true, accent: true },
    {},
    { jingle: true },
    {},
    { melody: N.G5, bass: N.G3, jingle: true },
    {},
    { jingle: true },
    {},
    // Bar 13: F - F - F - F -
    { melody: N.F5, bass: N.F3, chord: [N.F4, N.A4, N.C5], jingle: true, accent: true },
    {},
    { melody: N.F5, jingle: true },
    {},
    { melody: N.F5, bass: N.C3, chord: [N.F4, N.A4, N.C5], jingle: true },
    {},
    { melody: N.F5, jingle: true },
    {},
    // Bar 14: F - E - E - E E
    { melody: N.F5, bass: N.C3, chord: [N.C4, N.E4, N.G4], jingle: true, accent: true },
    {},
    { melody: N.E5, jingle: true },
    {},
    { melody: N.E5, bass: N.G3, chord: [N.C4, N.E4, N.G4], jingle: true },
    {},
    { melody: N.E5, jingle: true },
    { melody: N.E5 },
    // Bar 15: G - G - F - D - (G7)
    { melody: N.G5, bass: N.G3, chord: [N.G3, N.B3, N.D4], jingle: true, accent: true },
    {},
    { melody: N.G5, jingle: true },
    {},
    { melody: N.F5, bass: N.D3, chord: [N.G3, N.B3, N.D4], jingle: true },
    {},
    { melody: N.D5, jingle: true },
    {},
    // Bar 16: C - - - (C major bright finish!)
    { melody: N.C5, harmony: N.E5, bass: N.C3, chord: [N.C4, N.E4, N.G4], jingle: true, accent: true },
    {},
    { melody: N.G5, jingle: true },
    {},
    { melody: N.C6, harmony: N.E5, bass: N.G3, jingle: true },
    {},
    { jingle: true },
    {},
  ],
};

// 2. New Year 2027 — Joyful Celebratory "Ode to Joy" Festive Fanfare (~124 BPM)
const NEWYEAR_TRACK: OccasionTrack = {
  stepMs: 240,
  timbre: 'festive',
  steps: [
    // Bar 1: E - E - F - G - (C major)
    { melody: N.E5, bass: N.C3, chord: [N.C4, N.E4, N.G4], jingle: true, accent: true },
    {},
    { melody: N.E5 },
    {},
    { melody: N.F5, bass: N.G3, chord: [N.C4, N.E4, N.G4], jingle: true },
    {},
    { melody: N.G5 },
    {},
    // Bar 2: G - F - E - D - (G major)
    { melody: N.G5, bass: N.G3, chord: [N.G3, N.B3, N.D4], jingle: true, accent: true },
    {},
    { melody: N.F5 },
    {},
    { melody: N.E5, bass: N.D3, chord: [N.G3, N.B3, N.D4], jingle: true },
    {},
    { melody: N.D5 },
    {},
    // Bar 3: C - C - D - E - (C major)
    { melody: N.C5, bass: N.C3, chord: [N.C4, N.E4, N.G4], jingle: true, accent: true },
    {},
    { melody: N.C5 },
    {},
    { melody: N.D5, bass: N.G3, chord: [N.C4, N.E4, N.G4], jingle: true },
    {},
    { melody: N.E5 },
    {},
    // Bar 4: E - - D D - - - (G major)
    { melody: N.E5, harmony: N.C5, bass: N.G3, chord: [N.G3, N.B3, N.D4], jingle: true, accent: true },
    {},
    {},
    { melody: N.D5 },
    { melody: N.D5, bass: N.D3, chord: [N.G3, N.B3, N.D4], jingle: true },
    {},
    { melody: N.G5 },
    {},
    // Bar 5: E - E - F - G - (C major)
    { melody: N.E5, bass: N.C3, chord: [N.C4, N.E4, N.G4], jingle: true, accent: true },
    {},
    { melody: N.E5 },
    {},
    { melody: N.F5, bass: N.G3, chord: [N.C4, N.E4, N.G4], jingle: true },
    {},
    { melody: N.G5 },
    {},
    // Bar 6: G - F - E - D - (G -> Am)
    { melody: N.G5, bass: N.G3, chord: [N.G3, N.B3, N.D4], jingle: true, accent: true },
    {},
    { melody: N.F5 },
    {},
    { melody: N.E5, bass: N.A3, chord: [N.C4, N.E4, N.A4], jingle: true },
    {},
    { melody: N.D5 },
    {},
    // Bar 7: C - C - D - E - (F -> C)
    { melody: N.C5, bass: N.F3, chord: [N.F4, N.A4, N.C5], jingle: true, accent: true },
    {},
    { melody: N.C5 },
    {},
    { melody: N.D5, bass: N.G3, chord: [N.G3, N.B3, N.D4], jingle: true },
    {},
    { melody: N.E5 },
    {},
    // Bar 8: D - - C C - - - (C major bright resolution!)
    { melody: N.D5, bass: N.G3, chord: [N.G3, N.B3, N.D4], jingle: true, accent: true },
    {},
    {},
    { melody: N.C5 },
    { melody: N.C5, harmony: N.E5, bass: N.C3, chord: [N.C4, N.E4, N.G4], jingle: true, accent: true },
    {},
    { melody: N.G5, harmony: N.C6 },
    {},
  ],
};

// 3. Chinese New Year — Upbeat Festive Pentatonic Celebration (~130 BPM)
const CNY_TRACK: OccasionTrack = {
  stepMs: 230,
  timbre: 'pentatonic',
  steps: [
    // Bright pentatonic celebratory motif (C D E G A C6)
    { melody: N.G5, bass: N.C3, chord: [N.C4, N.E4, N.G4], accent: true },
    { melody: N.A5 },
    { melody: N.G5, jingle: true },
    { melody: N.E5 },
    { melody: N.G5, bass: N.G3, chord: [N.C4, N.E4, N.G4], accent: true },
    {},
    { melody: N.C6, jingle: true },
    {},
    { melody: N.A5, bass: N.F3, chord: [N.F4, N.A4, N.C5], accent: true },
    { melody: N.G5 },
    { melody: N.E5, jingle: true },
    { melody: N.D5 },
    { melody: N.E5, bass: N.C3, chord: [N.C4, N.E4, N.G4], accent: true },
    {},
    { melody: N.G5, jingle: true },
    {},
    { melody: N.E5, bass: N.C3, chord: [N.C4, N.E4, N.G4], accent: true },
    { melody: N.G5 },
    { melody: N.A5, jingle: true },
    { melody: N.C6 },
    { melody: N.D6, harmony: N.G5, bass: N.G3, chord: [N.G3, N.D4, N.G4], accent: true },
    {},
    { melody: N.C6, jingle: true },
    { melody: N.A5 },
    { melody: N.G5, bass: N.G3, chord: [N.G3, N.B3, N.D4], accent: true },
    { melody: N.E5 },
    { melody: N.D5, jingle: true },
    { melody: N.E5 },
    { melody: N.C5, harmony: N.G5, bass: N.C3, chord: [N.C4, N.E4, N.G4], accent: true },
    {},
    { melody: N.G5, jingle: true },
    {},
  ],
};

// 4. Birthday — Cheerful "Happy Birthday to You" Music-Box Waltz in G Major (~128 BPM)
const BIRTHDAY_TRACK: OccasionTrack = {
  stepMs: 235,
  timbre: 'musicbox',
  steps: [
    // Pickup: D D
    {},
    {},
    {},
    {},
    { melody: N.D5 },
    { melody: N.D5 },
    // Bar 1: E - D - G - (G major)
    { melody: N.E5, bass: N.G3, chord: [N.G3, N.B3, N.D4], accent: true },
    {},
    { melody: N.D5, chord: [N.G3, N.B3, N.D4] },
    {},
    { melody: N.G5, chord: [N.G3, N.B3, N.D4] },
    {},
    // Bar 2: F# - - - D D (D major)
    { melody: N.Fs5, bass: N.D3, chord: [N.D4, N.Fs4, N.A4], accent: true },
    {},
    { chord: [N.D4, N.Fs4, N.A4] },
    {},
    { melody: N.D5 },
    { melody: N.D5 },
    // Bar 3: E - D - A - (D major)
    { melody: N.E5, bass: N.D3, chord: [N.D4, N.Fs4, N.A4], accent: true },
    {},
    { melody: N.D5, chord: [N.D4, N.Fs4, N.A4] },
    {},
    { melody: N.A5, chord: [N.D4, N.Fs4, N.A4] },
    {},
    // Bar 4: G - - - D D (G major)
    { melody: N.G5, harmony: N.B4, bass: N.G3, chord: [N.G3, N.B3, N.D4], accent: true },
    {},
    { chord: [N.G3, N.B3, N.D4] },
    {},
    { melody: N.D5 },
    { melody: N.D5 },
    // Bar 5: D6 - B - G - (G major)
    { melody: N.D6, bass: N.G3, chord: [N.G3, N.B3, N.D4], accent: true },
    {},
    { melody: N.B5, chord: [N.G3, N.B3, N.D4] },
    {},
    { melody: N.G5, chord: [N.G3, N.B3, N.D4] },
    {},
    // Bar 6: F# - E - C6 C6 (C major)
    { melody: N.Fs5, bass: N.C3, chord: [N.C4, N.E4, N.G4], accent: true },
    {},
    { melody: N.E5, chord: [N.C4, N.E4, N.G4] },
    {},
    { melody: N.C6 },
    { melody: N.C6 },
    // Bar 7: B - G - A - (G -> D7)
    { melody: N.B5, bass: N.G3, chord: [N.G3, N.B3, N.D4], accent: true },
    {},
    { melody: N.G5, chord: [N.G3, N.B3, N.D4] },
    {},
    { melody: N.A5, bass: N.D3, chord: [N.D4, N.Fs4, N.A4] },
    {},
    // Bar 8: G - - - (G major finish)
    { melody: N.G5, harmony: N.B5, bass: N.G3, chord: [N.G3, N.B3, N.D4], jingle: true, accent: true },
    {},
    { chord: [N.G3, N.B3, N.D4] },
    {},
    {},
    {},
  ],
};

// 5. Thank You — Warm, Uplifting Bright Major Acoustic/Celesta (~116 BPM)
const THANKYOU_TRACK: OccasionTrack = {
  stepMs: 255,
  timbre: 'bright',
  steps: [
    // G major -> D major -> C major -> G major (pure warm sunshine)
    { melody: N.G5, bass: N.G3, chord: [N.G3, N.B3, N.D4], accent: true },
    {},
    { melody: N.B5 },
    { melody: N.A5 },
    { melody: N.G5, bass: N.D3, chord: [N.G3, N.B3, N.D4] },
    {},
    { melody: N.D5 },
    {},
    { melody: N.Fs5, bass: N.D3, chord: [N.D4, N.Fs4, N.A4], accent: true },
    {},
    { melody: N.A5 },
    { melody: N.G5 },
    { melody: N.Fs5, bass: N.A3, chord: [N.D4, N.Fs4, N.A4] },
    {},
    { melody: N.D5 },
    {},
    { melody: N.E5, bass: N.C3, chord: [N.C4, N.E4, N.G4], accent: true },
    {},
    { melody: N.G5 },
    { melody: N.A5 },
    { melody: N.B5, bass: N.G3, chord: [N.C4, N.E4, N.G4] },
    {},
    { melody: N.A5 },
    { melody: N.G5 },
    { melody: N.A5, bass: N.D3, chord: [N.D4, N.Fs4, N.A4], accent: true },
    {},
    { melody: N.B5 },
    {},
    { melody: N.G5, harmony: N.B5, bass: N.G3, chord: [N.G3, N.B3, N.D4], accent: true },
    {},
    {},
    {},
  ],
};

const OCCASION_TRACKS: Record<CardOccasion, OccasionTrack> = {
  newyear2027: NEWYEAR_TRACK,
  christmas: CHRISTMAS_TRACK,
  cny: CNY_TRACK,
  birthday: BIRTHDAY_TRACK,
  thankyou: THANKYOU_TRACK,
};

function scheduleLeadNote(
  ctx: AudioContext,
  dest: AudioNode,
  freq: number,
  when: number,
  timbre: OccasionTrack['timbre'],
  accent?: boolean,
) {
  const osc1 = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  const gain1 = ctx.createGain();
  const gain2 = ctx.createGain();

  const peak = accent ? 0.088 : 0.068;

  if (timbre === 'bell' || timbre === 'festive') {
    // Sparkling glockenspiel / celesta bell
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, when);
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, when);

    gain1.gain.setValueAtTime(0.0001, when);
    gain1.gain.linearRampToValueAtTime(peak, when + 0.012);
    gain1.gain.exponentialRampToValueAtTime(0.0001, when + 0.72);

    gain2.gain.setValueAtTime(0.0001, when);
    gain2.gain.linearRampToValueAtTime(peak * 0.34, when + 0.008);
    gain2.gain.exponentialRampToValueAtTime(0.0001, when + 0.28);
  } else if (timbre === 'pentatonic') {
    // Crisp plucked guzheng / festive chime
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, when);
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 3, when);

    gain1.gain.setValueAtTime(0.0001, when);
    gain1.gain.linearRampToValueAtTime(peak, when + 0.008);
    gain1.gain.exponentialRampToValueAtTime(0.0001, when + 0.52);

    gain2.gain.setValueAtTime(0.0001, when);
    gain2.gain.linearRampToValueAtTime(peak * 0.2, when + 0.006);
    gain2.gain.exponentialRampToValueAtTime(0.0001, when + 0.16);
  } else {
    // Cheerful music-box / bright celesta
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, when);
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2, when);

    gain1.gain.setValueAtTime(0.0001, when);
    gain1.gain.linearRampToValueAtTime(peak, when + 0.015);
    gain1.gain.exponentialRampToValueAtTime(0.0001, when + 0.85);

    gain2.gain.setValueAtTime(0.0001, when);
    gain2.gain.linearRampToValueAtTime(peak * 0.26, when + 0.01);
    gain2.gain.exponentialRampToValueAtTime(0.0001, when + 0.32);
  }

  osc1.connect(gain1);
  gain1.connect(dest);
  osc2.connect(gain2);
  gain2.connect(dest);

  osc1.start(when);
  osc1.stop(when + 0.9);
  osc2.start(when);
  osc2.stop(when + 0.36);
}

function scheduleBass(ctx: AudioContext, dest: AudioNode, freq: number, when: number) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(freq, when);

  gain.gain.setValueAtTime(0.0001, when);
  gain.gain.linearRampToValueAtTime(0.055, when + 0.018);
  gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.42);

  osc.connect(gain);
  gain.connect(dest);
  osc.start(when);
  osc.stop(when + 0.45);
}

function scheduleChordPluck(
  ctx: AudioContext,
  dest: AudioNode,
  chord: readonly number[],
  when: number,
) {
  chord.forEach((freq) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, when);

    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.linearRampToValueAtTime(0.022, when + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.46);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(when);
    osc.stop(when + 0.5);
  });
}

function scheduleSleighBell(ctx: AudioContext, dest: AudioNode, when: number, loud?: boolean) {
  const src = ctx.createBufferSource();
  src.buffer = getNoiseBuffer(ctx);

  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(7800, when);
  bp.Q.setValueAtTime(4.5, when);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, when);
  gain.gain.linearRampToValueAtTime(loud ? 0.032 : 0.018, when + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.085);

  src.connect(bp);
  bp.connect(gain);
  gain.connect(dest);
  src.start(when);
  src.stop(when + 0.095);
}

/**
 * Starts the cheerful, occasion-matched looping instrumental background music.
 * If called with a different occasion while already playing, switches immediately.
 */
export async function startAmbientMusic(occasion?: CardOccasion): Promise<boolean> {
  const targetOccasion = occasion ?? currentOccasion;
  const occasionChanged = targetOccasion !== currentOccasion;
  currentOccasion = targetOccasion;

  const ctx = getAudioContext();
  if (!ctx) return false;

  if (ctx.state === 'suspended') {
    try {
      await ctx.resume();
    } catch {
      return false;
    }
  }

  if (ctx.state !== 'running') return false;

  const { gain, input } = ensureBgmBus(ctx);
  const now = ctx.currentTime;

  // Smooth fade-in
  gain.gain.cancelScheduledValues(now);
  gain.gain.setValueAtTime(Math.max(gain.gain.value, 0.0001), now);
  gain.gain.linearRampToValueAtTime(0.85, now + 0.55);

  if (bgmRunning && bgmTimer !== null && !occasionChanged) {
    return true;
  }

  // Restart sequencer cleanly on fresh start or occasion switch
  if (bgmTimer !== null) {
    window.clearInterval(bgmTimer);
    bgmTimer = null;
  }

  bgmRunning = true;
  bgmStep = 0;

  const track = OCCASION_TRACKS[currentOccasion] ?? NEWYEAR_TRACK;

  const tick = () => {
    if (!bgmRunning || !audioCtx || audioCtx.state !== 'running') return;
    const activeTrack = OCCASION_TRACKS[currentOccasion] ?? NEWYEAR_TRACK;
    const step = activeTrack.steps[bgmStep % activeTrack.steps.length];
    const t = audioCtx.currentTime + 0.025;

    if (step.bass) {
      scheduleBass(audioCtx, input, step.bass, t);
    }
    if (step.chord) {
      scheduleChordPluck(audioCtx, input, step.chord, t);
    }
    if (step.melody) {
      scheduleLeadNote(audioCtx, input, step.melody, t, activeTrack.timbre, step.accent);
    }
    if (step.harmony) {
      scheduleLeadNote(audioCtx, input, step.harmony, t, activeTrack.timbre, false);
    }
    if (step.jingle) {
      scheduleSleighBell(audioCtx, input, t, step.accent);
    }

    bgmStep = (bgmStep + 1) % activeTrack.steps.length;
  };

  tick();
  bgmTimer = window.setInterval(tick, track.stepMs);
  return true;
}

/**
 * Smoothly fades out and stops the instrumental background music.
 */
export function stopAmbientMusic(): void {
  bgmRunning = false;
  if (bgmTimer !== null) {
    window.clearInterval(bgmTimer);
    bgmTimer = null;
  }
  if (audioCtx && bgmMasterGain) {
    const now = audioCtx.currentTime;
    bgmMasterGain.gain.cancelScheduledValues(now);
    bgmMasterGain.gain.setValueAtTime(bgmMasterGain.gain.value, now);
    bgmMasterGain.gain.linearRampToValueAtTime(0.0001, now + 0.3);
  }
  void bgmDelay;
}

/**
 * Gently lowers or restores background music volume while a sender voice greeting is playing.
 */
export function setAmbientMusicDucking(ducked: boolean): void {
  if (!bgmRunning || !audioCtx || !bgmMasterGain) return;
  const now = audioCtx.currentTime;
  bgmMasterGain.gain.cancelScheduledValues(now);
  bgmMasterGain.gain.setValueAtTime(Math.max(bgmMasterGain.gain.value, 0.0001), now);
  bgmMasterGain.gain.linearRampToValueAtTime(ducked ? 0.14 : 0.85, now + 0.3);
}

export function isAmbientMusicPlaying(): boolean {
  return bgmRunning && Boolean(audioCtx && audioCtx.state === 'running');
}

/**
 * Plays a bright festive sparkle arpeggio when opening the gift.
 */
export function playOpenChime(occasion?: CardOccasion): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    void ctx.resume();
  }

  const now = ctx.currentTime;
  const occ = occasion ?? currentOccasion;
  const notes =
    occ === 'christmas'
      ? [N.E5, N.G5, N.C6, N.E5 * 2] // Sparkling sleigh-bell C major
      : occ === 'cny'
        ? [N.C5, N.D5, N.E5, N.G5, N.A5, N.C6] // Festive pentatonic sweep
        : [N.C5, N.E5, N.G5, N.C6, N.E5 * 2]; // Bright celebratory arpeggio

  notes.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    const start = now + idx * 0.065;
    osc.frequency.setValueAtTime(freq, start);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.085, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.85);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.9);
  });

  if (occ === 'christmas' || occ === 'newyear2027') {
    scheduleSleighBell(ctx, ctx.destination, now + 0.04, true);
    scheduleSleighBell(ctx, ctx.destination, now + 0.18, false);
  }
}

/**
 * Plays a bright celebratory resolve chord when the final greeting card appears.
 */
export function playRevealChord(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    void ctx.resume();
  }

  const now = ctx.currentTime;
  const chord = [N.C5, N.E5, N.G5, N.C6, N.E5 * 2];

  chord.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = idx >= 3 ? 'triangle' : 'sine';
    const start = now + idx * 0.045;
    osc.frequency.setValueAtTime(freq, start);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(idx >= 3 ? 0.035 : 0.055, start + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.5);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 1.55);
  });
}
