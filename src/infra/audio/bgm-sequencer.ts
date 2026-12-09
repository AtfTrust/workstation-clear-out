import {
  type MinimalAudioContext,
  type MinimalAudioNode,
  type MinimalGainNode,
  playFilteredNoise,
  playToneGlide,
} from "./foley-synth";

interface BarHarmony {
  readonly bassHz: number;
  readonly fifthHz: number;
  readonly chordHz: readonly [number, number, number];
  readonly melody: readonly (number | null)[];
}

// 8-bar cozy afternoon cafe progression in F Major (84 BPM, 8 eighth-notes per bar = 64 steps)
// Fmaj7 -> Em7 -> Dm9 -> Cmaj7 -> Bbmaj7 -> Am7 -> Gm7 -> C9sus4
const COZY_PROGRESSION: readonly BarHarmony[] = [
  {
    bassHz: 87.31,
    fifthHz: 130.81,
    chordHz: [174.61, 220.0, 261.63],
    melody: [523.25, null, 659.25, 587.33, 523.25, null, 440.0, null],
  },
  {
    bassHz: 82.41,
    fifthHz: 123.47,
    chordHz: [164.81, 196.0, 246.94],
    melody: [493.88, null, 587.33, null, 523.25, 493.88, 392.0, null],
  },
  {
    bassHz: 73.42,
    fifthHz: 110.0,
    chordHz: [146.83, 174.61, 220.0],
    melody: [440.0, null, 523.25, 587.33, 659.25, null, 523.25, null],
  },
  {
    bassHz: 65.41,
    fifthHz: 98.0,
    chordHz: [130.81, 164.81, 196.0],
    melody: [392.0, 440.0, 523.25, null, null, 440.0, 392.0, null],
  },
  {
    bassHz: 116.54,
    fifthHz: 87.31,
    chordHz: [174.61, 233.08, 293.66],
    melody: [587.33, null, 698.46, 659.25, 587.33, null, 523.25, null],
  },
  {
    bassHz: 110.0,
    fifthHz: 82.41,
    chordHz: [164.81, 220.0, 261.63],
    melody: [523.25, null, 440.0, 523.25, null, 392.0, 440.0, null],
  },
  {
    bassHz: 98.0,
    fifthHz: 146.83,
    chordHz: [174.61, 233.08, 293.66],
    melody: [392.0, 440.0, 523.25, 587.33, null, 523.25, 440.0, null],
  },
  {
    bassHz: 130.81,
    fifthHz: 98.0,
    chordHz: [174.61, 196.0, 293.66],
    melody: [587.33, null, 523.25, null, 440.0, 392.0, 349.23, null],
  },
];

const EIGHTH_SEC = 60 / 84 / 2;
const SCHEDULE_AHEAD_SEC = 0.42;
const NORMAL_MASTER_GAIN = 0.085;
const DUCKED_MASTER_GAIN = 0.032;

function scheduleRhodesChord(
  ctx: MinimalAudioContext,
  bus: MinimalAudioNode,
  chordHz: readonly [number, number, number],
  when: number,
): void {
  const dur = EIGHTH_SEC * 7.4;
  for (const hz of chordHz) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(hz, when);
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(0.11, when + 0.045);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    osc.connect(gain);
    gain.connect(bus);
    osc.start(when);
    osc.stop(when + dur + 0.02);
  }
}

function scheduleKalimbaNote(
  ctx: MinimalAudioContext,
  bus: MinimalAudioNode,
  hz: number,
  when: number,
): void {
  playToneGlide(ctx, hz, hz * 0.998, when, 0.34, 0.16, "sine", bus);
  playToneGlide(ctx, hz * 2, hz * 1.99, when, 0.065, 0.045, "triangle", bus);
}

function scheduleStepVoices(
  ctx: MinimalAudioContext,
  bus: MinimalAudioNode,
  stepIndex: number,
  when: number,
): void {
  const bar = COZY_PROGRESSION[Math.floor(stepIndex / 8) % COZY_PROGRESSION.length];
  if (!bar) return;
  const sub = stepIndex % 8;

  if (sub === 0) {
    scheduleRhodesChord(ctx, bus, bar.chordHz, when);
    playToneGlide(
      ctx,
      bar.bassHz,
      bar.bassHz * 0.99,
      when,
      EIGHTH_SEC * 3.6,
      0.19,
      "triangle",
      bus,
    );
  } else if (sub === 5) {
    playToneGlide(
      ctx,
      bar.fifthHz,
      bar.fifthHz * 0.99,
      when,
      EIGHTH_SEC * 2.4,
      0.14,
      "triangle",
      bus,
    );
  }

  if (sub % 2 === 1) {
    playFilteredNoise(ctx, when, 0.032, 3400, 0.024, bus);
  }

  const melodyHz = bar.melody[sub];
  if (melodyHz !== null && melodyHz !== undefined) {
    scheduleKalimbaNote(ctx, bus, melodyHz, when);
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
      this.masterGain.connect(ctx.destination);
      this.nextNoteTime = ctx.currentTime + 0.05;
    }
    return this.masterGain;
  }

  public silence(ctx: MinimalAudioContext | null): void {
    this.wasEnabled = false;
    if (ctx && this.masterGain) {
      this.masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    }
  }

  public pump(ctx: MinimalAudioContext | null, enabled: boolean, ducked: boolean): void {
    if (!ctx) return;
    if (!enabled) {
      if (this.wasEnabled) this.silence(ctx);
      return;
    }
    if (ctx.state === "suspended") return;

    const bus = this.ensureMasterBus(ctx);
    const now = ctx.currentTime;
    const targetGain = ducked ? DUCKED_MASTER_GAIN : NORMAL_MASTER_GAIN;

    if (!this.wasEnabled || this.nextNoteTime < now - 0.5 || this.nextNoteTime > now + 2.5) {
      this.nextNoteTime = now + 0.04;
    }
    this.wasEnabled = true;
    bus.gain.setValueAtTime(targetGain, now);

    let guard = 0;
    while (this.nextNoteTime < now + SCHEDULE_AHEAD_SEC && guard < 8) {
      scheduleStepVoices(ctx, bus, this.stepCursor, this.nextNoteTime);
      this.nextNoteTime += EIGHTH_SEC;
      this.stepCursor = (this.stepCursor + 1) % (COZY_PROGRESSION.length * 8);
      guard += 1;
    }
  }
}
