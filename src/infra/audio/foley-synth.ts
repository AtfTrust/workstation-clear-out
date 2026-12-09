import type { AudioCueId } from "../../configs/types";

export interface MinimalAudioParam {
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

export interface MinimalAudioContext {
  readonly currentTime: number;
  readonly sampleRate: number;
  readonly state?: string;
  readonly destination: MinimalAudioNode;
  resume?(): Promise<void> | void;
  createOscillator(): MinimalOscillator;
  createGain(): MinimalGainNode;
  createBiquadFilter?(): MinimalBiquadFilter;
  createBuffer?(channels: number, length: number, sampleRate: number): MinimalAudioBuffer;
  createBufferSource?(): MinimalBufferSource;
}

const COMBO_SCALE_RATIOS: readonly number[] = [
  1.0, 1.12246, 1.25992, 1.33484, 1.49831, 1.68179, 1.88775, 2.0,
];

export function playToneGlide(
  ctx: MinimalAudioContext,
  startHz: number,
  endHz: number,
  startAt: number,
  durSec: number,
  peakGain: number,
  wave: "sine" | "triangle",
  dest: MinimalAudioNode = ctx.destination,
): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = wave;
  osc.frequency.setValueAtTime(startHz, startAt);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, endHz), startAt + durSec);
  gain.gain.setValueAtTime(0.0001, startAt);
  gain.gain.exponentialRampToValueAtTime(peakGain, startAt + Math.min(0.014, durSec * 0.25));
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
  dest: MinimalAudioNode = ctx.destination,
): void {
  if (!ctx.createBuffer || !ctx.createBufferSource) {
    playToneGlide(ctx, centerHz, centerHz * 0.7, startAt, durSec, peakGain * 0.5, "triangle", dest);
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
  gain.gain.setValueAtTime(Math.max(0.0002, peakGain), startAt);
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
      playFilteredNoise(ctx, now, 0.018, 2200, 0.06);
      playToneGlide(ctx, 1120, 820, now, 0.075, 0.12, "sine");
      playToneGlide(ctx, 320, 195, now, 0.055, 0.07, "triangle");
      return;
    case "land_soft":
      playToneGlide(ctx, 510, 700, now, 0.06, 0.09, "sine");
      playFilteredNoise(ctx, now, 0.048, 960, 0.055);
      return;
    case "land_click":
      playFilteredNoise(ctx, now, 0.022, 2500, 0.11);
      playToneGlide(ctx, 820, 440, now + 0.005, 0.045, 0.1, "triangle");
      return;
    case "land_tin":
      playToneGlide(ctx, 940, 650, now, 0.062, 0.095, "triangle");
      playToneGlide(ctx, 1480, 1220, now + 0.008, 0.048, 0.055, "sine");
      return;
  }
}

function playMatchComboChord(ctx: MinimalAudioContext, now: number, pitch: number): void {
  playFilteredNoise(ctx, now, 0.04, 1400, 0.075);
  const chord = [523.25, 659.25, 783.99, 1046.5];
  chord.forEach((hz, idx) => {
    const start = now + idx * 0.036;
    playToneGlide(ctx, hz * pitch, hz * pitch * 1.008, start, 0.19, 0.115, "sine");
    playToneGlide(ctx, hz * pitch * 2, hz * pitch * 1.98, start, 0.075, 0.035, "triangle");
  });
}

function playToolFoley(
  ctx: MinimalAudioContext,
  cueId: "shuffle_cards" | "hint_sparkle" | "undo_pop",
  now: number,
): void {
  if (cueId === "shuffle_cards") {
    for (let i = 0; i < 5; i += 1) {
      const t = now + i * 0.034;
      playFilteredNoise(ctx, t, 0.045, 950 + i * 260, 0.075);
      playToneGlide(ctx, 420 + i * 75, 520 + i * 85, t, 0.05, 0.055, "triangle");
    }
    playToneGlide(ctx, 783.99, 1046.5, now + 0.17, 0.16, 0.09, "sine");
    return;
  }
  if (cueId === "hint_sparkle") {
    playToneGlide(ctx, 1318.5, 1326, now, 0.14, 0.095, "sine");
    playToneGlide(ctx, 1975.5, 1988, now + 0.065, 0.2, 0.105, "sine");
    return;
  }
  playToneGlide(ctx, 720, 440, now, 0.095, 0.1, "sine");
  playFilteredNoise(ctx, now, 0.045, 1200, 0.045);
}

function playVictoryChime(ctx: MinimalAudioContext, fullFanfare: boolean, now: number): void {
  const notes = fullFanfare
    ? [523.25, 659.25, 783.99, 987.77, 1174.66, 1567.98]
    : [523.25, 659.25, 783.99, 1174.66];
  const step = fullFanfare ? 0.075 : 0.068;
  notes.forEach((hz, idx) => {
    playToneGlide(ctx, hz, hz * 1.006, now + idx * step, 0.32, 0.11, "sine");
    playToneGlide(ctx, hz * 0.5, hz * 0.5, now + idx * step, 0.26, 0.04, "triangle");
  });
}

export function synthesizeFoleyCue(
  ctx: MinimalAudioContext,
  cueId: AudioCueId,
  comboStep = 0,
): void {
  if (ctx.state === "suspended" && ctx.resume) {
    void ctx.resume();
  }
  const now = ctx.currentTime;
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
      playFilteredNoise(ctx, now, 0.016, 2100, 0.05);
      playToneGlide(ctx, 490, 690, now, 0.05, 0.085, "sine");
      return;
    case "blocked_wood":
      playToneGlide(ctx, 160, 92, now, 0.085, 0.14, "triangle");
      playToneGlide(ctx, 114, 72, now + 0.036, 0.08, 0.1, "sine");
      return;
    case "slide_cloth":
      playFilteredNoise(ctx, now, 0.085, 1400, 0.055);
      return;
    case "match_drawer":
      playMatchComboChord(ctx, now, pitch);
      return;
    case "sticky_peel":
      playFilteredNoise(ctx, now, 0.08, 2850, 0.085);
      playToneGlide(ctx, 880, 1140, now + 0.02, 0.07, 0.055, "sine");
      return;
    case "cat_pat":
      playToneGlide(ctx, 620, 860, now, 0.075, 0.085, "sine");
      playFilteredNoise(ctx, now + 0.018, 0.04, 1250, 0.05);
      return;
    case "cat_purr":
      playToneGlide(ctx, 392, 587.33, now, 0.15, 0.09, "sine");
      playToneGlide(ctx, 587.33, 783.99, now + 0.1, 0.17, 0.085, "sine");
      return;
    case "box_warn":
      playToneGlide(ctx, 168, 122, now, 0.085, 0.11, "sine");
      playToneGlide(ctx, 156, 112, now + 0.13, 0.095, 0.095, "sine");
      return;
    case "clock_tick":
      playVictoryChime(ctx, false, now);
      return;
    case "clock_out":
      playVictoryChime(ctx, true, now);
      return;
  }
}
