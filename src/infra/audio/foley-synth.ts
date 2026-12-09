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

function playToneGlide(
  ctx: MinimalAudioContext,
  startHz: number,
  endHz: number,
  startAt: number,
  durSec: number,
  peakGain: number,
  wave: "sine" | "triangle",
): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = wave;
  osc.frequency.setValueAtTime(startHz, startAt);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, endHz), startAt + durSec);
  gain.gain.setValueAtTime(0.0001, startAt);
  gain.gain.exponentialRampToValueAtTime(peakGain, startAt + Math.min(0.012, durSec * 0.25));
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + durSec);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(startAt);
  osc.stop(startAt + durSec + 0.01);
}

function playFilteredNoise(
  ctx: MinimalAudioContext,
  startAt: number,
  durSec: number,
  centerHz: number,
  peakGain: number,
): void {
  if (!ctx.createBuffer || !ctx.createBufferSource) {
    playToneGlide(ctx, centerHz, centerHz * 0.7, startAt, durSec, peakGain * 0.5, "triangle");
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
  gain.gain.setValueAtTime(peakGain, startAt);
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
  gain.connect(ctx.destination);
  src.start(startAt);
  src.stop(startAt + durSec + 0.01);
}

function playLandingFoley(
  ctx: MinimalAudioContext,
  cueId: "land_ceramic" | "land_soft" | "land_click" | "land_tin",
  now: number,
): void {
  switch (cueId) {
    case "land_ceramic":
      playToneGlide(ctx, 1080, 790, now, 0.075, 0.11, "sine");
      playToneGlide(ctx, 290, 180, now, 0.055, 0.07, "triangle");
      return;
    case "land_soft":
      playToneGlide(ctx, 520, 660, now, 0.055, 0.08, "sine");
      playFilteredNoise(ctx, now, 0.05, 900, 0.05);
      return;
    case "land_click":
      playFilteredNoise(ctx, now, 0.024, 2400, 0.11);
      playToneGlide(ctx, 760, 410, now + 0.006, 0.042, 0.09, "triangle");
      return;
    case "land_tin":
      playToneGlide(ctx, 910, 620, now, 0.06, 0.09, "triangle");
      playToneGlide(ctx, 1420, 1180, now + 0.008, 0.045, 0.05, "sine");
      return;
  }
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
  const pitch = 1 + Math.min(6, Math.max(0, comboStep)) * 0.065;

  if (
    cueId === "land_ceramic" ||
    cueId === "land_soft" ||
    cueId === "land_click" ||
    cueId === "land_tin"
  ) {
    playLandingFoley(ctx, cueId, now);
    return;
  }

  playEventFoley(ctx, cueId, now, pitch);
}

function playEventFoley(
  ctx: MinimalAudioContext,
  cueId: Exclude<AudioCueId, "land_ceramic" | "land_soft" | "land_click" | "land_tin">,
  now: number,
  pitch: number,
): void {
  switch (cueId) {
    case "tap_float":
      playToneGlide(ctx, 480, 610, now, 0.045, 0.07, "sine");
      return;
    case "blocked_wood":
      playToneGlide(ctx, 155, 86, now, 0.09, 0.15, "triangle");
      playToneGlide(ctx, 108, 68, now + 0.032, 0.085, 0.11, "sine");
      return;
    case "slide_cloth":
      playFilteredNoise(ctx, now, 0.095, 1350, 0.06);
      return;
    case "match_drawer":
      playFilteredNoise(ctx, now, 0.055, 820, 0.08);
      playToneGlide(ctx, 440 * pitch, 554.37 * pitch, now + 0.02, 0.12, 0.11, "triangle");
      playToneGlide(ctx, 659.25 * pitch, 880 * pitch, now + 0.075, 0.17, 0.12, "sine");
      return;
    case "sticky_peel":
      playFilteredNoise(ctx, now, 0.085, 2900, 0.085);
      return;
    case "cat_pat":
      playToneGlide(ctx, 620, 840, now, 0.07, 0.08, "sine");
      playFilteredNoise(ctx, now + 0.02, 0.04, 1200, 0.05);
      return;
    case "cat_purr":
      playToneGlide(ctx, 390, 580, now, 0.16, 0.09, "sine");
      playToneGlide(ctx, 580, 740, now + 0.11, 0.16, 0.08, "sine");
      return;
    case "box_warn":
      playToneGlide(ctx, 165, 120, now, 0.08, 0.11, "sine");
      playToneGlide(ctx, 155, 110, now + 0.13, 0.09, 0.09, "sine");
      return;
    case "clock_tick":
      playFilteredNoise(ctx, now, 0.03, 1850, 0.09);
      playToneGlide(ctx, 523.25, 659.25, now + 0.03, 0.14, 0.09, "triangle");
      return;
    case "clock_out": {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((hz, idx) => {
        playToneGlide(ctx, hz, hz * 1.01, now + idx * 0.085, 0.28, 0.11, "sine");
      });
      return;
    }
  }
}
