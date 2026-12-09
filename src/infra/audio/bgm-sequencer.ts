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
  readonly melody: readonly (number | null)[];
}

// 8-bar cozy sunny cafe progression in F Major (88 BPM, 8 eighth-notes per bar = 64 steps)
// Voiced in C4-F5 register so small phone speakers reproduce chords & melody loud and clear!
const COZY_PROGRESSION: readonly BarHarmony[] = [
  {
    bassHz: 174.61,
    fifthHz: 261.63,
    chordHz: [261.63, 349.23, 440.0],
    melody: [523.25, null, 659.25, 587.33, 523.25, null, 440.0, 523.25],
  },
  {
    bassHz: 164.81,
    fifthHz: 246.94,
    chordHz: [246.94, 329.63, 392.0],
    melody: [587.33, null, 659.25, null, 523.25, 493.88, 392.0, null],
  },
  {
    bassHz: 146.83,
    fifthHz: 220.0,
    chordHz: [261.63, 293.66, 440.0],
    melody: [440.0, 523.25, 587.33, null, 659.25, 587.33, 523.25, null],
  },
  {
    bassHz: 130.81,
    fifthHz: 196.0,
    chordHz: [261.63, 329.63, 392.0],
    melody: [392.0, 440.0, 523.25, null, 587.33, 523.25, 440.0, null],
  },
  {
    bassHz: 233.08,
    fifthHz: 174.61,
    chordHz: [293.66, 349.23, 466.16],
    melody: [587.33, null, 698.46, 659.25, 587.33, null, 523.25, 440.0],
  },
  {
    bassHz: 220.0,
    fifthHz: 164.81,
    chordHz: [261.63, 329.63, 440.0],
    melody: [523.25, null, 440.0, 523.25, 659.25, null, 523.25, null],
  },
  {
    bassHz: 196.0,
    fifthHz: 293.66,
    chordHz: [293.66, 349.23, 466.16],
    melody: [440.0, 523.25, 587.33, 659.25, null, 587.33, 523.25, null],
  },
  {
    bassHz: 196.0,
    fifthHz: 261.63,
    chordHz: [261.63, 349.23, 392.0],
    melody: [587.33, null, 523.25, 440.0, 523.25, null, 392.0, null],
  },
];

const EIGHTH_SEC = 60 / 88 / 2;
const SCHEDULE_AHEAD_SEC = 0.45;
const NORMAL_MASTER_GAIN = 0.46;
const DUCKED_MASTER_GAIN = 0.18;

function scheduleRhodesChord(
  ctx: MinimalAudioContext,
  bus: MinimalAudioNode,
  chordHz: readonly [number, number, number],
  when: number,
): void {
  const dur = EIGHTH_SEC * 7.2;
  for (const hz of chordHz) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(hz, when);
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(0.15, when + 0.035);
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
  playToneGlide(ctx, hz, hz * 0.998, when, 0.36, 0.36, "sine", bus);
  playToneGlide(ctx, hz * 2, hz * 1.99, when, 0.09, 0.13, "triangle", bus);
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
      EIGHTH_SEC * 3.5,
      0.26,
      "triangle",
      bus,
    );
  } else if (sub === 4) {
    playToneGlide(
      ctx,
      bar.fifthHz,
      bar.fifthHz * 0.99,
      when,
      EIGHTH_SEC * 2.6,
      0.2,
      "triangle",
      bus,
    );
  }

  if (sub % 2 === 1) {
    playFilteredNoise(ctx, when, 0.035, 3200, 0.06, bus);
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
  ): void {
    if (!this.wasEnabled || this.nextNoteTime < now - 0.35 || this.nextNoteTime > now + 2.5) {
      this.nextNoteTime = now + 0.025;
    }
    this.wasEnabled = true;

    let guard = 0;
    while (this.nextNoteTime < now + SCHEDULE_AHEAD_SEC && guard < 8) {
      scheduleStepVoices(ctx, bus, this.stepCursor, this.nextNoteTime);
      this.nextNoteTime += EIGHTH_SEC;
      this.stepCursor = (this.stepCursor + 1) % (COZY_PROGRESSION.length * 8);
      guard += 1;
    }
  }

  public pump(ctx: MinimalAudioContext | null, enabled: boolean, ducked: boolean): void {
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
    this.scheduleLookaheadWindow(ctx, bus, now);
  }
}
