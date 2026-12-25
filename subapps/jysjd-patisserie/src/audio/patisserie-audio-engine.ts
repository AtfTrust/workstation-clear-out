/**
 * Zero-dependency Procedural WebAudio ASMR Foley & C Lydian Maj9 Celesta Engine.
 * Synthesizes pastry crust crackles, Limoges porcelain clinks, caramel glass cracks,
 * FM brass service bells, cash register ratchets, and gentle Parisian salon chimes.
 */
import type {
  AudioAndUXSettings,
  FoleyCue,
  FoleyPlayOptions,
  IAudioEngine,
} from "../contracts/types";

/** 12-step C Lydian Maj9 frequencies (C5..G6) for euphoric cascading matches. */
const LYDIAN_SCALE_HZ = [
  523.25, // C5
  587.33, // D5
  659.25, // E5
  739.99, // F#5
  783.99, // G5
  880.0, // A5
  987.77, // B5
  1046.5, // C6
  1174.66, // D6
  1318.51, // E6
  1479.98, // F#6
  1567.98, // G6
] as const;

const SALON_CHORD_NOTES = [261.63, 329.63, 392.0, 493.88, 587.33, 440.0, 392.0, 329.63] as const;

export class PatisserieAudioEngine implements IAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private bgmGain: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private mix: Pick<AudioAndUXSettings, "masterVolume" | "sfxVolume" | "bgmVolume" | "muted"> = {
    masterVolume: 0.85,
    sfxVolume: 0.9,
    bgmVolume: 0.55,
    muted: false,
  };
  private ducked = false;
  private flambeIntensity = 0;
  private ambienceTimer: ReturnType<typeof setInterval> | null = null;
  private ambienceStep = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.bgmGain = this.ctx.createGain();
      this.sfxGain.connect(this.masterGain);
      this.bgmGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      this.noiseBuf = this.buildNoiseBuffer(this.ctx);
      this.applyMix();
    }
    return this.ctx;
  }

  private buildNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const len = Math.floor(ctx.sampleRate * 0.4);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }
    return buf;
  }

  private applyMix(): void {
    if (!this.ctx || !this.masterGain || !this.sfxGain || !this.bgmGain) return;
    const now = this.ctx.currentTime;
    const master = this.mix.muted ? 0 : this.mix.masterVolume;
    const duck = this.ducked ? 0.45 : 1.0;
    this.masterGain.gain.setTargetAtTime(master, now, 0.03);
    this.sfxGain.gain.setTargetAtTime(this.mix.sfxVolume, now, 0.02);
    this.bgmGain.gain.setTargetAtTime(this.mix.bgmVolume * 0.22 * duck, now, 0.08);
  }

  async unlock(): Promise<void> {
    const ctx = this.ensureContext();
    if (ctx && ctx.state === "suspended") {
      try {
        await ctx.resume();
      } catch {
        // Autoplay policy will resume on next user pointer event
      }
    }
  }

  setMix(
    settings: Pick<AudioAndUXSettings, "masterVolume" | "sfxVolume" | "bgmVolume" | "muted">,
  ): void {
    this.mix = { ...settings };
    this.applyMix();
  }

  setModalDucking(ducked: boolean): void {
    this.ducked = ducked;
    this.applyMix();
  }

  setFlambeIntensity(intensity01: number): void {
    this.flambeIntensity = Math.max(0, Math.min(1, intensity01));
  }

  syncSalonAmbience(enabled: boolean): void {
    if (!enabled) {
      if (this.ambienceTimer !== null) {
        clearInterval(this.ambienceTimer);
        this.ambienceTimer = null;
      }
      return;
    }
    if (this.ambienceTimer !== null) return;
    this.ambienceTimer = setInterval(() => {
      if (!this.ctx || this.ctx.state !== "running" || this.mix.muted || !this.bgmGain) return;
      const freq = SALON_CHORD_NOTES[this.ambienceStep % SALON_CHORD_NOTES.length]!;
      this.ambienceStep += 1;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.16, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.15);
      osc.connect(gain);
      gain.connect(this.bgmGain);
      osc.start(now);
      osc.stop(now + 1.2);
    }, 920);
  }

  private routeOut(pan = 0): AudioNode | null {
    if (!this.ctx || !this.sfxGain) return null;
    if (typeof this.ctx.createStereoPanner === "function" && Math.abs(pan) > 0.02) {
      const p = this.ctx.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, pan));
      p.connect(this.sfxGain);
      return p;
    }
    return this.sfxGain;
  }

  private playTone(
    freq: number,
    durationSec: number,
    peakGain: number,
    type: OscillatorType,
    out: AudioNode,
    delaySec = 0,
    endFreq?: number,
  ): void {
    const ctx = this.ctx!;
    const t0 = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t0 + durationSec);
    }
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.001, peakGain), t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + durationSec);
    osc.connect(g);
    g.connect(out);
    osc.start(t0);
    osc.stop(t0 + durationSec + 0.015);
  }

  private playFilteredNoise(
    centerHz: number,
    q: number,
    durationSec: number,
    peakGain: number,
    out: AudioNode,
    delaySec = 0,
  ): void {
    const ctx = this.ctx!;
    if (!this.noiseBuf) return;
    const t0 = ctx.currentTime + delaySec;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(centerHz, t0);
    filter.Q.setValueAtTime(q, t0);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(peakGain, t0 + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + durationSec);
    src.connect(filter);
    filter.connect(g);
    g.connect(out);
    src.start(t0);
    src.stop(t0 + durationSec + 0.02);
  }

  playFoley(cue: FoleyCue, options?: FoleyPlayOptions): void {
    const ctx = this.ensureContext();
    if (!ctx || this.mix.muted) return;
    if (ctx.state === "suspended") {
      void ctx.resume().catch(() => undefined);
    }
    const out = this.routeOut(options?.stereoPan ?? 0);
    if (!out) return;
    const gainScale = Math.max(0.4, Math.min(1.5, options?.intensity ?? 1));

    switch (cue) {
      case "crust_crackle_pick": {
        this.playFilteredNoise(2600, 3.2, 0.055, 0.28 * gainScale, out, 0);
        this.playFilteredNoise(3800, 4.0, 0.035, 0.16 * gainScale, out, 0.018);
        this.playTone(620, 0.045, 0.08 * gainScale, "triangle", out, 0, 880);
        break;
      }
      case "crust_crackle_match": {
        for (let i = 0; i < 3; i += 1) {
          this.playFilteredNoise(2400 + i * 650, 3.0, 0.06, 0.24 * gainScale, out, i * 0.022);
        }
        break;
      }
      case "porcelain_land":
      case "porcelain_jostle": {
        const mult = cue === "porcelain_land" ? 1.0 : 0.45;
        this.playTone(2480, 0.09, 0.14 * mult * gainScale, "sine", out, 0);
        this.playTone(3915, 0.06, 0.09 * mult * gainScale, "sine", out, 0.004);
        this.playTone(6180, 0.04, 0.05 * mult * gainScale, "sine", out, 0.006);
        break;
      }
      case "celesta_combo": {
        const step = Math.max(1, options?.comboStep ?? 1);
        const idx = Math.min(LYDIAN_SCALE_HZ.length - 1, step - 1);
        const base = LYDIAN_SCALE_HZ[idx]!;
        this.playTone(base, 0.42, 0.22 * gainScale, "sine", out, 0);
        this.playTone(base * 2, 0.22, 0.08 * gainScale, "triangle", out, 0.008);
        if (this.flambeIntensity > 0.2 || step >= 5) {
          this.playTone(base * 1.25, 0.36, 0.12 * gainScale, "sine", out, 0.045);
          this.playTone(base * 1.5, 0.38, 0.11 * gainScale, "sine", out, 0.09);
        }
        break;
      }
      case "sugar_shell_crack":
      case "sugar_shell_shatter": {
        const bursts = cue === "sugar_shell_shatter" ? 4 : 2;
        for (let i = 0; i < bursts; i += 1) {
          this.playFilteredNoise(4200 + i * 700, 6.0, 0.045, 0.22 * gainScale, out, i * 0.02);
          this.playTone(1900 + i * 420, 0.07, 0.1 * gainScale, "sine", out, i * 0.018);
        }
        break;
      }
      case "brass_service_bell": {
        this.playTone(1396.9, 0.65, 0.24 * gainScale, "sine", out, 0);
        this.playTone(2793.8, 0.38, 0.12 * gainScale, "sine", out, 0);
        this.playTone(4190.7, 0.18, 0.06 * gainScale, "triangle", out, 0);
        break;
      }
      case "cash_register_ratchet": {
        for (let i = 0; i < 3; i += 1) {
          this.playFilteredNoise(1800, 5.0, 0.025, 0.18 * gainScale, out, i * 0.032);
        }
        this.playTone(1760, 0.42, 0.2 * gainScale, "sine", out, 0.11);
        this.playTone(2637, 0.28, 0.1 * gainScale, "sine", out, 0.12);
        break;
      }
      case "flambe_ignite": {
        this.playFilteredNoise(680, 1.4, 0.34, 0.3 * gainScale, out, 0);
        this.playTone(523.25, 0.42, 0.18 * gainScale, "triangle", out, 0.04);
        this.playTone(659.25, 0.42, 0.16 * gainScale, "triangle", out, 0.1);
        this.playTone(783.99, 0.48, 0.18 * gainScale, "sine", out, 0.16);
        this.playTone(1046.5, 0.56, 0.2 * gainScale, "sine", out, 0.22);
        break;
      }
      case "blocked_thud": {
        this.playTone(195, 0.085, 0.2 * gainScale, "triangle", out, 0, 115);
        break;
      }
      case "cloche_lift_steam":
      case "sugar_veil_puff": {
        this.playFilteredNoise(1400, 1.6, 0.22, 0.18 * gainScale, out, 0);
        this.playTone(1174.6, 0.22, 0.12 * gainScale, "sine", out, 0.04);
        break;
      }
      case "station_craft_chime":
      case "postcard_chime": {
        const notes = cue === "postcard_chime" ? [587.33, 739.99, 880, 1174.66] : [523.25, 659.25, 783.99, 1046.5];
        notes.forEach((f, idx) => {
          this.playTone(f, 0.42, 0.15 * gainScale, "sine", out, idx * 0.07);
        });
        break;
      }
      default: {
        // Tactile mechanical brass click / ribbon / utensil cues
        this.playTone(780, 0.07, 0.14 * gainScale, "triangle", out, 0, 1040);
        this.playFilteredNoise(2200, 3.5, 0.03, 0.12 * gainScale, out, 0);
        break;
      }
    }
  }

  dispose(): void {
    this.syncSalonAmbience(false);
    if (this.ctx) {
      void this.ctx.close().catch(() => undefined);
      this.ctx = null;
    }
    this.masterGain = null;
    this.sfxGain = null;
    this.bgmGain = null;
    this.noiseBuf = null;
  }
}
