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
      comp.threshold.setValueAtTime(-10, t);
      comp.knee.setValueAtTime(12, t);
      comp.ratio.setValueAtTime(8, t);
      comp.attack.setValueAtTime(0.002, t);
      comp.release.setValueAtTime(0.14, t);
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

type LandingCue = "land_ceramic" | "land_soft" | "land_click" | "land_tin";
type ToolCue = "shuffle_cards" | "hint_sparkle" | "undo_pop" | "move_out_pop";
type TeashopCue = "duck_quack" | "tea_bubble" | "sugar_chime" | "coin_chime";
type CelebrationCue =
  | "unlock_fanfare"
  | "stage_clear"
  | "combo_cheer"
  | "boss_wave"
  | "heartbeat_warn";

function playLandingFoley(ctx: MinimalAudioContext, cueId: LandingCue, now: number): void {
  switch (cueId) {
    case "land_ceramic":
      playFilteredNoise(ctx, now, 0.022, 2200, 0.13);
      playToneGlide(ctx, 1180, 840, now, 0.09, 0.27, "sine");
      playToneGlide(ctx, 420, 260, now, 0.07, 0.18, "triangle");
      return;
    case "land_soft":
      playToneGlide(ctx, 540, 760, now, 0.075, 0.25, "sine");
      playFilteredNoise(ctx, now, 0.055, 1050, 0.13);
      return;
    case "land_click":
      playFilteredNoise(ctx, now, 0.025, 2500, 0.22);
      playToneGlide(ctx, 880, 480, now + 0.005, 0.06, 0.26, "triangle");
      return;
    case "land_tin":
      playToneGlide(ctx, 980, 680, now, 0.075, 0.24, "triangle");
      playToneGlide(ctx, 1540, 1260, now + 0.008, 0.06, 0.17, "sine");
      return;
  }
}

function playMatchComboChord(ctx: MinimalAudioContext, now: number, pitch: number): void {
  playFilteredNoise(ctx, now, 0.045, 1600, 0.16);
  const chord = [523.25, 659.25, 783.99, 1046.5];
  chord.forEach((hz, idx) => {
    const start = now + idx * 0.042;
    playToneGlide(ctx, hz * pitch, hz * pitch * 1.01, start, 0.26, 0.28, "sine");
    playToneGlide(ctx, hz * pitch * 2, hz * pitch * 1.98, start, 0.11, 0.11, "triangle");
  });
}

function playToolFoley(ctx: MinimalAudioContext, cueId: ToolCue, now: number): void {
  switch (cueId) {
    case "shuffle_cards":
      for (let i = 0; i < 5; i += 1) {
        const t = now + i * 0.036;
        playFilteredNoise(ctx, t, 0.05, 950 + i * 280, 0.18);
        playToneGlide(ctx, 440 + i * 85, 560 + i * 95, t, 0.065, 0.18, "triangle");
      }
      playToneGlide(ctx, 783.99, 1046.5, now + 0.18, 0.22, 0.24, "sine");
      return;
    case "hint_sparkle":
      playToneGlide(ctx, 1046.5, 1054, now, 0.16, 0.24, "sine");
      playToneGlide(ctx, 1318.5, 1326, now + 0.055, 0.18, 0.25, "sine");
      playToneGlide(ctx, 1567.98, 1580, now + 0.11, 0.24, 0.27, "sine");
      return;
    case "undo_pop":
      playToneGlide(ctx, 760, 440, now, 0.12, 0.26, "sine");
      playFilteredNoise(ctx, now, 0.05, 1300, 0.12);
      return;
    case "move_out_pop": {
      const steps = [
        [540, 680],
        [660, 820],
        [790, 980],
      ] as const;
      steps.forEach(([fromHz, toHz], idx) => {
        const t = now + idx * 0.045;
        playToneGlide(ctx, fromHz, toHz, t, 0.08, 0.24, "sine");
        playFilteredNoise(ctx, t, 0.03, 1800 + idx * 240, 0.1);
      });
      return;
    }
  }
}

function playTeashopFoley(ctx: MinimalAudioContext, cueId: TeashopCue, now: number): void {
  switch (cueId) {
    case "duck_quack":
      playFilteredNoise(ctx, now, 0.04, 1450, 0.13);
      playToneGlide(ctx, 580, 740, now, 0.065, 0.25, "triangle");
      playToneGlide(ctx, 740, 500, now + 0.058, 0.08, 0.23, "triangle");
      playToneGlide(ctx, 1160, 1420, now + 0.008, 0.055, 0.14, "sine");
      return;
    case "tea_bubble":
      playFilteredNoise(ctx, now, 0.028, 1750, 0.12);
      playToneGlide(ctx, 420, 960, now, 0.065, 0.24, "sine");
      playToneGlide(ctx, 620, 1240, now + 0.055, 0.07, 0.22, "sine");
      return;
    case "sugar_chime":
      playToneGlide(ctx, 1567.98, 1580, now, 0.16, 0.24, "sine");
      playToneGlide(ctx, 2093.0, 2108, now + 0.055, 0.2, 0.25, "sine");
      playToneGlide(ctx, 2637.02, 2652, now + 0.11, 0.24, 0.22, "triangle");
      return;
    case "coin_chime":
      playFilteredNoise(ctx, now, 0.03, 3400, 0.14);
      playToneGlide(ctx, 1318.5, 1325, now, 0.14, 0.26, "sine");
      playToneGlide(ctx, 1760.0, 1772, now + 0.065, 0.28, 0.28, "sine");
      playToneGlide(ctx, 2637.0, 2650, now + 0.065, 0.15, 0.12, "triangle");
      return;
  }
}

function playArpeggioChime(
  ctx: MinimalAudioContext,
  notes: readonly number[],
  stepSec: number,
  now: number,
): void {
  notes.forEach((hz, idx) => {
    const start = now + idx * stepSec;
    playToneGlide(ctx, hz, hz * 1.006, start, 0.34, 0.27, "sine");
    playToneGlide(ctx, hz * 0.5, hz * 0.5, start, 0.28, 0.13, "triangle");
  });
}

function playCelebrationFoley(ctx: MinimalAudioContext, cueId: CelebrationCue, now: number): void {
  switch (cueId) {
    case "unlock_fanfare":
      playArpeggioChime(ctx, [523.25, 659.25, 783.99, 987.77, 1174.66, 1567.98], 0.078, now);
      return;
    case "stage_clear":
      playArpeggioChime(ctx, [523.25, 659.25, 783.99, 1046.5], 0.072, now);
      return;
    case "combo_cheer": {
      const notes = [523.25, 659.25, 783.99, 987.77, 1174.66];
      notes.forEach((hz, idx) => {
        playToneGlide(ctx, hz, hz * 1.01, now + idx * 0.045, 0.28, 0.25, "sine");
      });
      return;
    }
    case "boss_wave":
      playFilteredNoise(ctx, now, 0.14, 1450, 0.2);
      playToneGlide(ctx, 392.0, 523.25, now, 0.16, 0.26, "triangle");
      playToneGlide(ctx, 523.25, 783.99, now + 0.13, 0.28, 0.28, "sine");
      return;
    case "heartbeat_warn":
      playToneGlide(ctx, 118, 62, now, 0.11, 0.28, "sine");
      playToneGlide(ctx, 108, 56, now + 0.14, 0.13, 0.25, "sine");
      playFilteredNoise(ctx, now + 0.01, 0.02, 2400, 0.12);
      return;
  }
}

const LANDING_CUES: ReadonlySet<string> = new Set([
  "land_ceramic",
  "land_soft",
  "land_click",
  "land_tin",
]);
const TOOL_CUES: ReadonlySet<string> = new Set([
  "shuffle_cards",
  "hint_sparkle",
  "undo_pop",
  "move_out_pop",
]);
const TEASHOP_CUES: ReadonlySet<string> = new Set([
  "duck_quack",
  "tea_bubble",
  "sugar_chime",
  "coin_chime",
]);
const CELEBRATION_CUES: ReadonlySet<string> = new Set([
  "unlock_fanfare",
  "stage_clear",
  "combo_cheer",
  "boss_wave",
  "heartbeat_warn",
]);

function playBaseEventFoley(
  ctx: MinimalAudioContext,
  cueId: Exclude<AudioCueId, LandingCue | ToolCue | TeashopCue | CelebrationCue>,
  now: number,
  pitch: number,
): void {
  switch (cueId) {
    case "tap_float":
      playFilteredNoise(ctx, now, 0.02, 2200, 0.13);
      playToneGlide(ctx, 560, 840, now, 0.07, 0.25, "sine");
      return;
    case "blocked_wood":
      playToneGlide(ctx, 260, 150, now, 0.095, 0.26, "triangle");
      playToneGlide(ctx, 210, 125, now + 0.048, 0.095, 0.22, "triangle");
      return;
    case "slide_cloth":
      playFilteredNoise(ctx, now, 0.09, 1500, 0.14);
      return;
    case "match_drawer":
      playMatchComboChord(ctx, now, pitch);
      return;
    case "sticky_peel":
      playFilteredNoise(ctx, now, 0.085, 2800, 0.2);
      playToneGlide(ctx, 880, 1240, now + 0.018, 0.09, 0.2, "sine");
      return;
    case "box_warn":
      playToneGlide(ctx, 280, 190, now, 0.1, 0.26, "triangle");
      playToneGlide(ctx, 250, 170, now + 0.13, 0.11, 0.22, "triangle");
      return;
  }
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

  if (LANDING_CUES.has(cueId)) {
    playLandingFoley(ctx, cueId as LandingCue, now);
    return;
  }
  if (TOOL_CUES.has(cueId)) {
    playToolFoley(ctx, cueId as ToolCue, now);
    return;
  }
  if (TEASHOP_CUES.has(cueId)) {
    playTeashopFoley(ctx, cueId as TeashopCue, now);
    return;
  }
  if (CELEBRATION_CUES.has(cueId)) {
    playCelebrationFoley(ctx, cueId as CelebrationCue, now);
    return;
  }
  playBaseEventFoley(
    ctx,
    cueId as Exclude<AudioCueId, LandingCue | ToolCue | TeashopCue | CelebrationCue>,
    now,
    pitch,
  );
}
