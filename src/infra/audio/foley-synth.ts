import type { AudioCueId } from "../../configs/types";

export interface MinimalAudioParam {
  value?: number;
  setValueAtTime(value: number, startTime: number): void;
  exponentialRampToValueAtTime(value: number, endTime: number): void;
  linearRampToValueAtTime?(value: number, endTime: number): void;
}

export interface MinimalAudioNode {
  connect(dest: MinimalAudioNode): void;
}

export interface MinimalOscillator extends MinimalAudioNode {
  type: "sine" | "triangle" | "square" | "sawtooth";
  readonly frequency: MinimalAudioParam;
  start(when?: number): void;
  stop(when?: number): void;
}

export interface MinimalGainNode extends MinimalAudioNode {
  readonly gain: MinimalAudioParam;
}

export interface MinimalBiquadFilter extends MinimalAudioNode {
  type: "lowpass" | "bandpass" | "highpass";
  readonly frequency: MinimalAudioParam;
}

export interface MinimalAudioBuffer {
  getChannelData(channel: number): Float32Array;
}

export interface MinimalBufferSource extends MinimalAudioNode {
  buffer: MinimalAudioBuffer | null;
  start(when?: number): void;
  stop(when?: number): void;
}

export interface MinimalCompressorNode extends MinimalAudioNode {
  readonly threshold: MinimalAudioParam;
  readonly knee: MinimalAudioParam;
  readonly ratio: MinimalAudioParam;
  readonly attack: MinimalAudioParam;
  readonly release: MinimalAudioParam;
}

export interface MinimalAudioContext {
  readonly currentTime: number;
  readonly sampleRate: number;
  readonly state?: string;
  readonly destination: MinimalAudioNode;
  resume?(): Promise<void> | void;
  createOscillator(): MinimalOscillator;
  createGain(): MinimalGainNode;
  createBiquadFilter?(): MinimalBiquadFilter;
  createDynamicsCompressor?(): MinimalCompressorNode;
  createBuffer?(channels: number, length: number, sampleRate: number): MinimalAudioBuffer;
  createBufferSource?(): MinimalBufferSource;
}

const COMBO_SCALE_RATIOS: readonly number[] = [
  1.0, 1.12246, 1.25992, 1.33484, 1.49831, 1.68179, 1.88775, 2.0,
];

const MASTER_OUT_CACHE = new WeakMap<MinimalAudioContext, MinimalAudioNode>();

export function getMasterOutputNode(ctx: MinimalAudioContext): MinimalAudioNode {
  const cached = MASTER_OUT_CACHE.get(ctx);
  if (cached) return cached;

  if (ctx.createDynamicsCompressor) {
    try {
      const comp = ctx.createDynamicsCompressor();
      const t = ctx.currentTime;
      comp.threshold.setValueAtTime(-14, t);
      comp.knee.setValueAtTime(18, t);
      comp.ratio.setValueAtTime(4, t);
      comp.attack.setValueAtTime(0.003, t);
      comp.release.setValueAtTime(0.18, t);
      comp.connect(ctx.destination);
      MASTER_OUT_CACHE.set(ctx, comp);
      return comp;
    } catch {
      // Fallback to raw destination
    }
  }
  MASTER_OUT_CACHE.set(ctx, ctx.destination);
  return ctx.destination;
}

export function playToneGlide(
  ctx: MinimalAudioContext,
  startHz: number,
  endHz: number,
  startAt: number,
  durSec: number,
  peakGain: number,
  wave: "sine" | "triangle",
  dest: MinimalAudioNode = getMasterOutputNode(ctx),
): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = wave;
  osc.frequency.setValueAtTime(startHz, startAt);
  osc.frequency.exponentialRampToValueAtTime(Math.max(35, endHz), startAt + durSec);
  gain.gain.setValueAtTime(0.0001, startAt);
  gain.gain.exponentialRampToValueAtTime(
    Math.max(0.001, peakGain),
    startAt + Math.min(0.012, durSec * 0.22),
  );
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + durSec);
  osc.connect(gain);
  gain.connect(dest);
  osc.start(startAt);
  osc.stop(startAt + durSec + 0.015);
}

export function playFilteredNoise(
  ctx: MinimalAudioContext,
  startAt: number,
  durSec: number,
  centerHz: number,
  peakGain: number,
  dest: MinimalAudioNode = getMasterOutputNode(ctx),
): void {
  if (!ctx.createBuffer || !ctx.createBufferSource) {
    playToneGlide(ctx, centerHz, centerHz * 0.7, startAt, durSec, peakGain * 0.6, "triangle", dest);
    return;
  }
  const sr = ctx.sampleRate || 44100;
  const len = Math.max(64, Math.floor(sr * durSec));
  const buf = ctx.createBuffer(1, len, sr);
  const ch = buf.getChannelData(0);
  let seed = 1337;
  for (let i = 0; i < len; i += 1) {
    seed = (seed * 16807) % 2147483647;
    ch[i] = (seed / 1073741823.5 - 1) * (1 - i / len);
  }
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(Math.max(0.001, peakGain), startAt);
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + durSec);

  if (ctx.createBiquadFilter) {
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(centerHz, startAt);
    src.connect(filter);
    filter.connect(gain);
  } else {
    src.connect(gain);
  }
  gain.connect(dest);
  src.start(startAt);
  src.stop(startAt + durSec + 0.015);
}

function playLandingFoley(
  ctx: MinimalAudioContext,
  cueId: "land_ceramic" | "land_soft" | "land_click" | "land_tin",
  now: number,
): void {
  switch (cueId) {
    case "land_ceramic":
      playFilteredNoise(ctx, now, 0.022, 2200, 0.16);
      playToneGlide(ctx, 1180, 840, now, 0.09, 0.34, "sine");
      playToneGlide(ctx, 420, 260, now, 0.07, 0.22, "triangle");
      return;
    case "land_soft":
      playToneGlide(ctx, 540, 760, now, 0.075, 0.3, "sine");
      playFilteredNoise(ctx, now, 0.055, 1050, 0.16);
      return;
    case "land_click":
      playFilteredNoise(ctx, now, 0.025, 2500, 0.28);
      playToneGlide(ctx, 880, 480, now + 0.005, 0.06, 0.32, "triangle");
      return;
    case "land_tin":
      playToneGlide(ctx, 980, 680, now, 0.075, 0.3, "triangle");
      playToneGlide(ctx, 1540, 1260, now + 0.008, 0.06, 0.2, "sine");
      return;
  }
}

function playMatchComboChord(ctx: MinimalAudioContext, now: number, pitch: number): void {
  playFilteredNoise(ctx, now, 0.045, 1600, 0.2);
  const chord = [523.25, 659.25, 783.99, 1046.5];
  chord.forEach((hz, idx) => {
    const start = now + idx * 0.042;
    playToneGlide(ctx, hz * pitch, hz * pitch * 1.01, start, 0.26, 0.36, "sine");
    playToneGlide(ctx, hz * pitch * 2, hz * pitch * 1.98, start, 0.11, 0.14, "triangle");
  });
}

function playToolFoley(
  ctx: MinimalAudioContext,
  cueId: "shuffle_cards" | "hint_sparkle" | "undo_pop",
  now: number,
): void {
  if (cueId === "shuffle_cards") {
    for (let i = 0; i < 5; i += 1) {
      const t = now + i * 0.036;
      playFilteredNoise(ctx, t, 0.05, 950 + i * 280, 0.22);
      playToneGlide(ctx, 440 + i * 85, 560 + i * 95, t, 0.065, 0.22, "triangle");
    }
    playToneGlide(ctx, 783.99, 1046.5, now + 0.18, 0.22, 0.3, "sine");
    return;
  }
  if (cueId === "hint_sparkle") {
    playToneGlide(ctx, 1046.5, 1054, now, 0.16, 0.3, "sine");
    playToneGlide(ctx, 1318.5, 1326, now + 0.055, 0.18, 0.32, "sine");
    playToneGlide(ctx, 1567.98, 1580, now + 0.11, 0.24, 0.34, "sine");
    return;
  }
  playToneGlide(ctx, 760, 440, now, 0.12, 0.32, "sine");
  playFilteredNoise(ctx, now, 0.05, 1300, 0.14);
}

function playVictoryChime(ctx: MinimalAudioContext, fullFanfare: boolean, now: number): void {
  const notes = fullFanfare
    ? [523.25, 659.25, 783.99, 987.77, 1174.66, 1567.98]
    : [523.25, 659.25, 783.99, 1046.5];
  const step = fullFanfare ? 0.08 : 0.072;
  notes.forEach((hz, idx) => {
    playToneGlide(ctx, hz, hz * 1.006, now + idx * step, 0.38, 0.36, "sine");
    playToneGlide(ctx, hz * 0.5, hz * 0.5, now + idx * step, 0.32, 0.16, "triangle");
  });
}

export function synthesizeFoleyCue(
  ctx: MinimalAudioContext,
  cueId: AudioCueId,
  comboStep = 0,
): void {
  if ((ctx.state === "suspended" || ctx.state === "interrupted") && ctx.resume) {
    void ctx.resume();
  }
  const now = ctx.currentTime + 0.004;
  const scaleIdx = Math.min(COMBO_SCALE_RATIOS.length - 1, Math.max(0, comboStep - 1));
  const pitch = COMBO_SCALE_RATIOS[scaleIdx] ?? 1.0;

  if (
    cueId === "land_ceramic" ||
    cueId === "land_soft" ||
    cueId === "land_click" ||
    cueId === "land_tin"
  ) {
    playLandingFoley(ctx, cueId, now);
    return;
  }
  if (cueId === "shuffle_cards" || cueId === "hint_sparkle" || cueId === "undo_pop") {
    playToolFoley(ctx, cueId, now);
    return;
  }
  playEventFoley(ctx, cueId, now, pitch);
}

function playEventFoley(
  ctx: MinimalAudioContext,
  cueId: Exclude<
    AudioCueId,
    | "land_ceramic"
    | "land_soft"
    | "land_click"
    | "land_tin"
    | "shuffle_cards"
    | "hint_sparkle"
    | "undo_pop"
  >,
  now: number,
  pitch: number,
): void {
  switch (cueId) {
    case "tap_float":
      playFilteredNoise(ctx, now, 0.02, 2200, 0.16);
      playToneGlide(ctx, 560, 840, now, 0.07, 0.32, "sine");
      return;
    case "blocked_wood":
      playToneGlide(ctx, 260, 150, now, 0.095, 0.34, "triangle");
      playToneGlide(ctx, 210, 125, now + 0.048, 0.095, 0.28, "triangle");
      return;
    case "slide_cloth":
      playFilteredNoise(ctx, now, 0.09, 1500, 0.18);
      return;
    case "match_drawer":
      playMatchComboChord(ctx, now, pitch);
      return;
    case "sticky_peel":
      playFilteredNoise(ctx, now, 0.085, 2800, 0.24);
      playToneGlide(ctx, 880, 1240, now + 0.018, 0.09, 0.24, "sine");
      return;
    case "cat_pat":
      playToneGlide(ctx, 640, 920, now, 0.09, 0.3, "sine");
      playFilteredNoise(ctx, now + 0.018, 0.045, 1350, 0.16);
      return;
    case "cat_purr":
      playToneGlide(ctx, 440, 659.25, now, 0.16, 0.3, "sine");
      playToneGlide(ctx, 659.25, 880, now + 0.1, 0.2, 0.28, "sine");
      return;
    case "box_warn":
      playToneGlide(ctx, 280, 190, now, 0.1, 0.32, "triangle");
      playToneGlide(ctx, 250, 170, now + 0.13, 0.11, 0.28, "triangle");
      return;
    case "clock_tick":
      playVictoryChime(ctx, false, now);
      return;
    case "clock_out":
      playVictoryChime(ctx, true, now);
      return;
  }
}
