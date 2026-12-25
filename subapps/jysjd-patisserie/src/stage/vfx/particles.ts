/**
 * Zero-GC PixiJS v8 Pooled Particle System for Belle Époque Patisserie VFX:
 * - Crispy pastry crumbs (gravity + floor bounce)
 * - Powdered sugar / matcha puffs
 * - 24K edible gold leaf flutter
 * - Caramel glass shards & Flambé ember sparks
 */
import { Container, Sprite } from "pixi.js";
import type { ParticleTexKind } from "../core/procedural";
import type { TextureBank } from "../core/textures";

interface ParticleSlot {
  active: boolean;
  sprite: Sprite;
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  drag: number;
  rotSpeed: number;
  age: number;
  life: number;
  startScale: number;
  endScale: number;
  floorY: number;
  bounce: number;
  flutterPhase: number;
  flutterAmp: number;
}

const POOL_SIZE = 160;

export class PatisserieParticlePool {
  readonly container = new Container();
  private readonly pool: ParticleSlot[] = [];
  private cursor = 0;

  constructor(private readonly bank: TextureBank) {
    this.container.label = "vfx-particles";
    const defaultTex = bank.particle("crumb");
    for (let i = 0; i < POOL_SIZE; i += 1) {
      const sprite = new Sprite(defaultTex);
      sprite.anchor.set(0.5);
      sprite.visible = false;
      this.container.addChild(sprite);
      this.pool.push({
        active: false,
        sprite,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        gravity: 0,
        drag: 0.96,
        rotSpeed: 0,
        age: 0,
        life: 0.5,
        startScale: 1,
        endScale: 0,
        floorY: 99999,
        bounce: 0,
        flutterPhase: 0,
        flutterAmp: 0,
      });
    }
  }

  private spawn(
    kind: ParticleTexKind,
    x: number,
    y: number,
    opts: {
      vx: number;
      vy: number;
      gravity: number;
      drag?: number;
      life: number;
      scale: number;
      endScale?: number;
      tint?: number;
      floorY?: number;
      bounce?: number;
      flutterAmp?: number;
      rotSpeed?: number;
    },
  ): void {
    const slot = this.pool[this.cursor]!;
    this.cursor = (this.cursor + 1) % POOL_SIZE;
    slot.active = true;
    slot.x = x;
    slot.y = y;
    slot.vx = opts.vx;
    slot.vy = opts.vy;
    slot.gravity = opts.gravity;
    slot.drag = opts.drag ?? 0.95;
    slot.age = 0;
    slot.life = opts.life;
    slot.startScale = opts.scale;
    slot.endScale = opts.endScale ?? 0.08;
    slot.floorY = opts.floorY ?? y + 68;
    slot.bounce = opts.bounce ?? 0.35;
    slot.flutterPhase = Math.random() * Math.PI * 2;
    slot.flutterAmp = opts.flutterAmp ?? 0;
    slot.rotSpeed = opts.rotSpeed ?? (Math.random() - 0.5) * 9;

    slot.sprite.texture = this.bank.particle(kind);
    slot.sprite.tint = opts.tint ?? 0xffffff;
    slot.sprite.position.set(x, y);
    slot.sprite.rotation = Math.random() * Math.PI * 2;
    slot.sprite.scale.set(opts.scale);
    slot.sprite.alpha = 1;
    slot.sprite.visible = true;
  }

  /** Triplet clear burst: pastry crumbs + powdered sugar cloud + 24K gold leaf. */
  emitTripletBurst(x: number, y: number, tintColor: number, isGolden: boolean): void {
    // 1. Crispy pastry crumbs with floor bounce
    for (let i = 0; i < 12; i += 1) {
      const ang = -Math.PI * (0.1 + Math.random() * 0.8);
      const spd = 120 + Math.random() * 210;
      this.spawn("crumb", x + (Math.random() - 0.5) * 26, y, {
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 40,
        gravity: 680,
        life: 0.55 + Math.random() * 0.25,
        scale: 0.32 + Math.random() * 0.24,
        tint: i % 3 === 0 ? 0xf7e39c : tintColor,
        floorY: y + 44,
        bounce: 0.42,
      });
    }
    // 2. Powdered sugar cloud puffs
    for (let i = 0; i < 7; i += 1) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 25 + Math.random() * 65;
      this.spawn("puff", x + (Math.random() - 0.5) * 24, y, {
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 28,
        gravity: -40,
        drag: 0.92,
        life: 0.48 + Math.random() * 0.22,
        scale: 0.45 + Math.random() * 0.35,
        endScale: 1.05,
        tint: isGolden ? 0xfff3c4 : 0xfffbf4,
      });
    }
    // 3. 24K Gold Leaf fluttering flakes
    const leaves = isGolden ? 14 : 6;
    for (let i = 0; i < leaves; i += 1) {
      const ang = -Math.PI * (0.15 + Math.random() * 0.7);
      const spd = 80 + Math.random() * 140;
      this.spawn("leaf", x + (Math.random() - 0.5) * 32, y - 6, {
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 65,
        gravity: 160,
        drag: 0.96,
        life: 0.85 + Math.random() * 0.45,
        scale: 0.34 + Math.random() * 0.25,
        endScale: 0.16,
        tint: isGolden ? 0xffe484 : 0xf7e39c,
        flutterAmp: 58,
      });
    }
  }

  emitCelebrationConfetti(x: number, y: number): void {
    const tints = [0xf2c6ce, 0xa8c8b8, 0xf7e39c, 0xc89b3c, 0xfffaf0];
    for (let i = 0; i < 24; i += 1) {
      const ang = -Math.PI * (0.1 + Math.random() * 0.8);
      const spd = 140 + Math.random() * 240;
      this.spawn(i % 2 === 0 ? "leaf" : "confetti", x, y, {
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 90,
        gravity: 260,
        drag: 0.97,
        life: 0.95 + Math.random() * 0.5,
        scale: 0.35 + Math.random() * 0.28,
        tint: tints[i % tints.length]!,
        flutterAmp: 46,
      });
    }
  }

  emitSparkle(x: number, y: number, tint = 0xf7e39c): void {
    for (let i = 0; i < 5; i += 1) {
      const ang = Math.random() * Math.PI * 2;
      this.spawn("spark", x, y, {
        vx: Math.cos(ang) * (40 + Math.random() * 75),
        vy: Math.sin(ang) * (40 + Math.random() * 75) - 25,
        gravity: 60,
        life: 0.38 + Math.random() * 0.2,
        scale: 0.3 + Math.random() * 0.25,
        tint,
      });
    }
  }

  update(dtSec: number): void {
    const dt = Math.min(0.05, dtSec);
    for (const p of this.pool) {
      if (!p.active) continue;
      p.age += dt;
      if (p.age >= p.life) {
        p.active = false;
        p.sprite.visible = false;
        continue;
      }
      const t = p.age / p.life;
      p.vy += p.gravity * dt;
      p.vx *= Math.pow(p.drag, dt * 60);
      p.vy *= Math.pow(p.drag, dt * 60);
      p.x += p.vx * dt + Math.sin(p.age * 9 + p.flutterPhase) * p.flutterAmp * dt;
      p.y += p.vy * dt;
      if (p.y > p.floorY && p.vy > 0 && p.bounce > 0) {
        p.y = p.floorY;
        p.vy = -p.vy * p.bounce;
        p.vx *= 0.72;
      }
      p.sprite.position.set(p.x, p.y);
      p.sprite.rotation += p.rotSpeed * dt;
      const sc = p.startScale + (p.endScale - p.startScale) * t;
      p.sprite.scale.set(sc);
      p.sprite.alpha = t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3;
    }
  }

  clear(): void {
    for (const p of this.pool) {
      p.active = false;
      p.sprite.visible = false;
    }
  }
}
