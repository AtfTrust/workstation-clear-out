import type { BgmMood } from "../../configs/types";
import {
  type MinimalAudioContext,
  type MinimalAudioNode,
  type MinimalGainNode,
  getMasterOutputNode,
  playFilteredNoise,
  playToneGlide,
} from "./foley-synth";

interface BarHarmony {
  readonly bassHz: number;
  readonly fifthHz: number;
  readonly chordHz: readonly [number, number, number];
  readonly melodyA: readonly (number | null)[];
  readonly melodyB: readonly (number | null)[];
}

const HARMONIC_CYCLE: readonly BarHarmony[] = [
  {
    bassHz: 174.61,
    fifthHz: 261.63,
    chordHz: [261.63, 349.23, 440.0],
    melodyA: [523.25, null, 659.25, 587.33, 523.25, null, 440.0, 523.25],
    melodyB: [698.46, null, 659.25, 587.33, 659.25, 523.25, null, 440.0],
  },
  {
    bassHz: 164.81,
    fifthHz: 246.94,
    chordHz: [246.94, 329.63, 392.0],
    melodyA: [587.33, null, 659.25, null, 523.25, 493.88, 392.0, null],
    melodyB: [659.25, 587.33, null, 523.25, 493.88, null, 523.25, 587.33],
  },
  {
    bassHz: 146.83,
    fifthHz: 220.0,
    chordHz: [261.63, 293.66, 440.0],
    melodyA: [440.0, 523.25, 587.33, null, 659.25, 587.33, 523.25, null],
    melodyB: [587.33, null, 698.46, 659.25, 587.33, 523.25, 440.0, null],
  },
  {
    bassHz: 130.81,
    fifthHz: 196.0,
    chordHz: [261.63, 329.63, 392.0],
    melodyA: [392.0, 440.0, 523.25, null, 587.33, 523.25, 440.0, null],
    melodyB: [523.25, null, 587.33, 659.25, null, 523.25, 392.0, null],
  },
  {
    bassHz: 233.08,
    fifthHz: 174.61,
    chordHz: [293.66, 349.23, 466.16],
    melodyA: [587.33, null, 698.46, 659.25, 587.33, null, 523.25, 440.0],
    melodyB: [698.46, 783.99, null, 698.46, 659.25, 587.33, 523.25, null],
  },
  {
    bassHz: 220.0,
    fifthHz: 164.81,
    chordHz: [261.63, 329.63, 440.0],
    melodyA: [523.25, null, 440.0, 523.25, 659.25, null, 523.25, null],
    melodyB: [659.25, null, 587.33, 523.25, 440.0, 523.25, 659.25, null],
  },
  {
    bassHz: 196.0,
    fifthHz: 293.66,
    chordHz: [293.66, 349.23, 466.16],
    melodyA: [440.0, 523.25, 587.33, 659.25, null, 587.33, 523.25, null],
    melodyB: [587.33, 659.25, 698.46, null, 659.25, 587.33, 466.16, null],
  },
  {
    bassHz: 196.0,
    fifthHz: 261.63,
    chordHz: [261.63, 349.23, 392.0],
    melodyA: [587.33, null, 523.25, 440.0, 523.25, null, 392.0, null],
    melodyB: [659.25, 587.33, 523.25, null, 587.33, 523.25, 523.25, null],
  },
];

const TOTAL_BARS = 32;
const TOTAL_STEPS = TOTAL_BARS * 8;
const SCHEDULE_AHEAD_SEC = 0.42;
const NORMAL_MASTER_GAIN = 0.34;
const DUCKED_MASTER_GAIN = 0.14;

function resolveEighthSec(mood: BgmMood): number {
  switch (mood) {
    case "shop":
      return 60 / 86 / 2;
    case "calm":
      return 60 / 92 / 2;
    case "boss":
      return 60 / 104 / 2;
    case "rush":
      return 60 / 114 / 2;
  }
}

function isRelaxedMood(mood: BgmMood): boolean {
  return mood === "shop" || mood === "calm";
}

function scheduleRhodesChord(
  ctx: MinimalAudioContext,
  bus: MinimalAudioNode,
  chordHz: readonly [number, number, number],
  when: number,
  durSec: number,
  peak: number,
): void {
  for (const hz of chordHz) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(hz, when);
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(peak, when + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + durSec);
    osc.connect(gain);
    gain.connect(bus);
    osc.start(when);
    osc.stop(when + durSec + 0.02);
  }
}

function scheduleMelodyVoice(
  ctx: MinimalAudioContext,
  bus: MinimalAudioNode,
  hz: number,
  when: number,
  mood: BgmMood,
  addOctaveSparkle: boolean,
): void {
  const bright = mood === "rush" ? 1.0 : mood === "shop" ? 0.84 : 0.88;
  playToneGlide(ctx, hz, hz * 0.998, when, 0.3, 0.24 * bright, "sine", bus);
  playToneGlide(ctx, hz * 2, hz * 1.99, when, 0.08, 0.09 * bright, "triangle", bus);
  if (addOctaveSparkle) {
    playToneGlide(ctx, hz * 2, hz * 1.99, when, 0.14, 0.08, "sine", bus);
  }
}

function scheduleShakerPulse(
  ctx: MinimalAudioContext,
  bus: MinimalAudioNode,
  sub: number,
  when: number,
  mood: BgmMood,
): void {
  if (mood === "rush") {
    playFilteredNoise(ctx, when, 0.024, sub % 2 === 0 ? 4200 : 2900, 0.055, bus);
  } else if (sub % 2 === 1) {
    playFilteredNoise(ctx, when, 0.032, 3200, mood === "shop" ? 0.035 : 0.045, bus);
  }
}

function scheduleRhythmAndBass(
  ctx: MinimalAudioContext,
  bus: MinimalAudioNode,
  bar: BarHarmony,
  sub: number,
  eighthSec: number,
  when: number,
  mood: BgmMood,
): void {
  const relaxed = isRelaxedMood(mood);
  if (sub === 0) {
    const dur = relaxed ? eighthSec * 6.8 : eighthSec * 3.4;
    scheduleRhodesChord(ctx, bus, bar.chordHz, when, dur, 0.11);
    playToneGlide(ctx, bar.bassHz, bar.bassHz * 0.99, when, eighthSec * 3.2, 0.21, "triangle", bus);
  } else if (sub === 4) {
    if (!relaxed) {
      scheduleRhodesChord(ctx, bus, bar.chordHz, when, eighthSec * 3.0, 0.09);
    }
    playToneGlide(
      ctx,
      bar.fifthHz,
      bar.fifthHz * 0.99,
      when,
      eighthSec * 2.5,
      0.17,
      "triangle",
      bus,
    );
  } else if (mood === "boss" && (sub === 2 || sub === 6)) {
    playToneGlide(ctx, bar.bassHz * 2, bar.bassHz * 1.98, when, eighthSec * 1.2, 0.13, "sine", bus);
  }
  scheduleShakerPulse(ctx, bus, sub, when, mood);
}

function scheduleStepVoices(
  ctx: MinimalAudioContext,
  bus: MinimalAudioNode,
  stepIndex: number,
  when: number,
  mood: BgmMood,
): void {
  const barIdx = Math.floor(stepIndex / 8) % TOTAL_BARS;
  const section = Math.floor(barIdx / 8);
  const bar = HARMONIC_CYCLE[barIdx % HARMONIC_CYCLE.length];
  if (!bar) return;

  const sub = stepIndex % 8;
  scheduleRhythmAndBass(ctx, bus, bar, sub, resolveEighthSec(mood), when, mood);

  if (section === 2 && isRelaxedMood(mood) && sub % 2 === 1) return;
  const line = section % 2 === 0 ? bar.melodyA : bar.melodyB;
  const rawHz = line[sub];
  if (rawHz !== null && rawHz !== undefined) {
    scheduleMelodyVoice(ctx, bus, rawHz, when, mood, section === 3 && sub === 0);
  }
}

export class CozyBgmSequencer {
  private masterGain: MinimalGainNode | null = null;
  private boundCtx: MinimalAudioContext | null = null;
  private nextNoteTime = 0;
  private stepCursor = 0;
  private wasEnabled = false;

  private ensureMasterBus(ctx: MinimalAudioContext): MinimalGainNode {
    if (this.boundCtx !== ctx || !this.masterGain) {
      this.boundCtx = ctx;
      this.masterGain = ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
      this.masterGain.connect(getMasterOutputNode(ctx));
      this.nextNoteTime = ctx.currentTime + 0.03;
    }
    return this.masterGain;
  }

  public silence(ctx: MinimalAudioContext | null): void {
    this.wasEnabled = false;
    if (ctx && this.masterGain) {
      this.masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    }
  }

  private scheduleLookaheadWindow(
    ctx: MinimalAudioContext,
    bus: MinimalAudioNode,
    now: number,
    mood: BgmMood,
  ): void {
    if (!this.wasEnabled || this.nextNoteTime < now - 0.35 || this.nextNoteTime > now + 2.5) {
      this.nextNoteTime = now + 0.025;
    }
    this.wasEnabled = true;

    const eighthSec = resolveEighthSec(mood);
    let guard = 0;
    while (this.nextNoteTime < now + SCHEDULE_AHEAD_SEC && guard < 8) {
      scheduleStepVoices(ctx, bus, this.stepCursor, this.nextNoteTime, mood);
      this.nextNoteTime += eighthSec;
      this.stepCursor = (this.stepCursor + 1) % TOTAL_STEPS;
      guard += 1;
    }
  }

  public pump(
    ctx: MinimalAudioContext | null,
    enabled: boolean,
    ducked: boolean,
    mood: BgmMood = "calm",
  ): void {
    if (!ctx || ctx.state === "closed") return;
    if (!enabled) {
      if (this.wasEnabled) this.silence(ctx);
      return;
    }
    if ((ctx.state === "suspended" || ctx.state === "interrupted") && ctx.resume) {
      void ctx.resume();
    }

    const bus = this.ensureMasterBus(ctx);
    const now = ctx.currentTime;
    bus.gain.setValueAtTime(ducked ? DUCKED_MASTER_GAIN : NORMAL_MASTER_GAIN, now);
    this.scheduleLookaheadWindow(ctx, bus, now, mood);
  }
}
