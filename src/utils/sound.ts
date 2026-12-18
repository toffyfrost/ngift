let audioCtx: AudioContext | null = null;
let bgmMasterGain: GainNode | null = null;
let bgmFilter: BiquadFilterNode | null = null;
let bgmDelay: DelayNode | null = null;
let bgmTimer: number | null = null;
let bgmStep = 0;
let bgmRunning = false;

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

function ensureBgmBus(ctx: AudioContext): { gain: GainNode; input: AudioNode } {
  if (bgmMasterGain && bgmFilter) {
    return { gain: bgmMasterGain, input: bgmFilter };
  }

  const master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, ctx.currentTime);

  // Warm low-pass filter so tones sound like a soft felt piano / harp / music box
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(2150, ctx.currentTime);
  filter.Q.setValueAtTime(0.6, ctx.currentTime);

  // Gentle hall echo / shimmer
  const delay = ctx.createDelay(1.0);
  delay.delayTime.setValueAtTime(0.32, ctx.currentTime);
  const delayFilter = ctx.createBiquadFilter();
  delayFilter.type = 'lowpass';
  delayFilter.frequency.setValueAtTime(1400, ctx.currentTime);
  const feedback = ctx.createGain();
  feedback.gain.setValueAtTime(0.24, ctx.currentTime);
  const wet = ctx.createGain();
  wet.gain.setValueAtTime(0.22, ctx.currentTime);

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

// 4-bar lush progression: Cmaj9 -> Am9 -> Fmaj9 -> G6sus4
const PAD_CHORDS: readonly (readonly number[])[] = [
  [130.81, 196.0, 246.94, 293.66], // C3 G3 B3 D4
  [110.0, 164.81, 246.94, 261.63], // A2 E3 B3 C4
  [87.31, 174.61, 220.0, 261.63], // F2 F3 A3 C4
  [98.0, 196.0, 246.94, 293.66], // G2 G3 B3 D4
];

// Gentle 32-step celesta/harp melody (each step = 0.42s, ~71 BPM eighth-notes)
const MELODY_STEPS: readonly (number | null)[] = [
  // Bar 1 (Cmaj9)
  523.25, null, 659.25, 783.99, 987.77, null, 783.99, 659.25,
  // Bar 2 (Am9)
  523.25, null, 659.25, 783.99, 880.0, null, 659.25, null,
  // Bar 3 (Fmaj9)
  440.0, null, 523.25, 659.25, 783.99, null, 659.25, 523.25,
  // Bar 4 (G6sus4)
  587.33, null, 659.25, 783.99, 587.33, null, 493.88, null,
];

function schedulePadChord(ctx: AudioContext, dest: AudioNode, chord: readonly number[], when: number, duration: number) {
  chord.forEach((freq) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, when);

    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.linearRampToValueAtTime(0.022, when + 0.9);
    gain.gain.setValueAtTime(0.022, when + duration - 1.0);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + duration + 0.35);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(when);
    osc.stop(when + duration + 0.4);
  });
}

function schedulePluckNote(ctx: AudioContext, dest: AudioNode, freq: number, when: number) {
  // Fundamental sine + gentle 2nd harmonic for a warm music-box / harp timbre
  const osc1 = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  const gain1 = ctx.createGain();
  const gain2 = ctx.createGain();

  osc1.type = 'sine';
  osc1.frequency.setValueAtTime(freq, when);
  osc2.type = 'triangle';
  osc2.frequency.setValueAtTime(freq * 2, when);

  gain1.gain.setValueAtTime(0.0001, when);
  gain1.gain.linearRampToValueAtTime(0.055, when + 0.025);
  gain1.gain.exponentialRampToValueAtTime(0.0001, when + 1.65);

  gain2.gain.setValueAtTime(0.0001, when);
  gain2.gain.linearRampToValueAtTime(0.009, when + 0.015);
  gain2.gain.exponentialRampToValueAtTime(0.0001, when + 0.55);

  osc1.connect(gain1);
  gain1.connect(dest);
  osc2.connect(gain2);
  gain2.connect(dest);

  osc1.start(when);
  osc1.stop(when + 1.7);
  osc2.start(when);
  osc2.stop(when + 0.6);
}

/**
 * Starts the soft, looping instrumental background music.
 * Must be called from a user gesture on browsers that block autoplay.
 * Returns a Promise resolving to true when audio is actively playing.
 */
export async function startAmbientMusic(): Promise<boolean> {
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
  gain.gain.linearRampToValueAtTime(0.75, now + 1.1);

  if (bgmRunning && bgmTimer !== null) {
    return true;
  }

  bgmRunning = true;
  const STEP_MS = 420;
  const BAR_SEC = (STEP_MS * 8) / 1000;

  const tick = () => {
    if (!bgmRunning || !audioCtx || audioCtx.state !== 'running') return;
    const t = audioCtx.currentTime + 0.03;

    // Trigger warm chord pad on the downbeat of each 8-step bar
    if (bgmStep % 8 === 0) {
      const chordIdx = Math.floor((bgmStep % 32) / 8);
      schedulePadChord(audioCtx, input, PAD_CHORDS[chordIdx], t, BAR_SEC);
    }

    // Trigger soft harp/celesta melody note
    const note = MELODY_STEPS[bgmStep % MELODY_STEPS.length];
    if (note !== null) {
      schedulePluckNote(audioCtx, input, note, t);
    }

    bgmStep = (bgmStep + 1) % MELODY_STEPS.length;
  };

  tick();
  bgmTimer = window.setInterval(tick, STEP_MS);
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
    bgmMasterGain.gain.linearRampToValueAtTime(0.0001, now + 0.35);
  }
  // Keep delay node referenced to avoid GC clicks during fade-out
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
  bgmMasterGain.gain.linearRampToValueAtTime(ducked ? 0.14 : 0.75, now + 0.35);
}

export function isAmbientMusicPlaying(): boolean {
  return bgmRunning && Boolean(audioCtx && audioCtx.state === 'running');
}

/**
 * Plays a gentle, luxurious champagne chime arpeggio when opening the gift.
 */
export function playOpenChime(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    void ctx.resume();
  }

  const now = ctx.currentTime;
  const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5]; // C5 E5 G5 C6 E6

  notes.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now + idx * 0.085);

    const start = now + idx * 0.085;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.09, start + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.35);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 1.4);
  });
}

/**
 * Plays a warm shimmering resolve chord when the final greeting card appears.
 */
export function playRevealChord(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    void ctx.resume();
  }

  const now = ctx.currentTime;
  const chord = [392.0, 523.25, 659.25, 987.77, 1567.98]; // G4 C5 E5 B5 G6

  chord.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = idx >= 3 ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(freq, now + idx * 0.05);

    const start = now + idx * 0.05;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(idx >= 3 ? 0.035 : 0.06, start + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 2.0);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 2.05);
  });
}
