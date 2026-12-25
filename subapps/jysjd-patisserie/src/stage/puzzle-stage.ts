/**
 * Cozy Cream-Maple Patisserie Puzzle Stage (PixiJS v8):
 * - Warm honey-maple vertical plank table (#F5E2C6 / #EED6B4) + stitched cream inner border + warm spotlight oval
 * - 60 studio-illustrated French pastry tiles with <100ms 4-tier warm-cocoa Delta-Z shading
 * - 3 ceramic/silver cooling saucers + 7/8-slot maple-cream platter + hand-drawn Baker Cat peeking
 * - Analytic springs, 32ms hit-stop, Flambé 3400K golden glow & crumb/sugar/gold-leaf particle pool
 */
import { Container, Graphics, Sprite, Text, TextStyle, TilingSprite } from "pixi.js";
import {
  PUZZLE_GEOMETRY_CONFIG,
  type PastryId,
  type PatisserieStaticCatalogue,
  type PuzzleSessionSnapshot,
  type PuzzleTileState,
  type StageInteractionHandlers,
  type ThemeMaterialPack,
  type ViewportMetrics,
} from "../contracts/types";
import { tierOf } from "./core/palette";
import { Spring, easeOutCubic, lerp, shudderOffset } from "./core/spring";
import { TILE_FRAME_H, TILE_FRAME_W, type TextureBank } from "./core/textures";
import type { PatisserieParticlePool } from "./vfx/particles";

interface TileView {
  readonly root: Container;
  readonly shadow: Sprite;
  readonly ao: Sprite;
  readonly sprite: Sprite;
  readonly veil: Sprite;
  readonly rim: Sprite;
  readonly obstacleSprite: Sprite;
  readonly badgeText: Text;
  readonly liftSpring: Spring;
  readonly scaleSpring: Spring;
  pastryId: PastryId;
  lastZone: string;
  shudderStartMs: number;
  rimPulseStartMs: number;
}

const TILE_W = PUZZLE_GEOMETRY_CONFIG.tileLogicalWidth;
const TILE_H = PUZZLE_GEOMETRY_CONFIG.tileLogicalHeight;
const COCOA_OUTLINE = 0x5a3a28;
const COCOA_VEIL = 0x6b4a35;

export class PuzzleStageView {
  readonly root = new Container();

  private readonly slabContainer = new Container();
  private readonly plankFill: TilingSprite;
  private readonly slabFrame = new Graphics();
  private readonly flambeOverlay = new Graphics();

  private readonly turntableGfx = new Graphics();
  private readonly saucerGfx = new Graphics();
  private readonly platterGfx = new Graphics();
  private readonly chefCatSprite: Sprite;

  private readonly tileLayer = new Container();
  private readonly tiles = new Map<number, TileView>();
  private readonly slotJostleSprings: Spring[] = [];

  private hoveredUid: number | null = null;
  private nowMs = 0;

  private boardCenterX = 0;
  private boardCenterY = 0;
  private boardScale = 0.65;
  private platterY = 0;
  private platterSlotW = 54;
  private platterStartX = 0;
  private saucerY = 0;
  private saucerXs: [number, number, number] = [0, 0, 0];

  constructor(
    private theme: ThemeMaterialPack,
    private readonly catalogue: PatisserieStaticCatalogue,
    private readonly bank: TextureBank,
    private readonly particles: PatisserieParticlePool,
    private readonly handlers: StageInteractionHandlers,
  ) {
    this.root.label = "puzzle-stage";

    this.plankFill = new TilingSprite({
      texture: this.bank.material("marbleCalacatta"),
      width: 400,
      height: 500,
    });
    this.slabContainer.addChild(this.plankFill, this.slabFrame, this.flambeOverlay);

    // Use real hand-drawn `sunny-cat` baker cat sprite if baked!
    const catTex =
      this.bank.frame("sc_staff_baker_cat") ??
      this.bank.character("chef_cat_idle", {
        fur: "#F2B872",
        accent: "#FAF4EA",
        toque: true,
        mood: "idle",
      });
    this.chefCatSprite = new Sprite(catTex);
    this.chefCatSprite.anchor.set(0.5, 0.88);

    this.tileLayer.sortableChildren = true;

    this.root.addChild(
      this.slabContainer,
      this.turntableGfx,
      this.saucerGfx,
      this.chefCatSprite,
      this.platterGfx,
      this.tileLayer,
    );

    for (let i = 0; i < 8; i += 1) {
      this.slotJostleSprings.push(new Spring(0, { stiffness: 620, damping: 24, mass: 1 }));
    }
  }

  setTheme(theme: ThemeMaterialPack): void {
    this.theme = theme;
    this.plankFill.texture = this.bank.material("marbleCalacatta");
    for (const v of this.tiles.values()) {
      v.sprite.texture = this.bank.pastry(v.pastryId);
      v.shadow.texture = this.bank.pastryDerived(v.pastryId, "shadow");
      v.ao.texture = this.bank.pastryDerived(v.pastryId, "ao");
      v.veil.texture = this.bank.pastryDerived(v.pastryId, "sil");
      v.rim.texture = this.bank.pastryDerived(v.pastryId, "rim");
    }
  }

  private createTileView(tile: PuzzleTileState): TileView {
    const root = new Container();
    root.eventMode = "static";
    root.cursor = "pointer";

    const geom = this.bank.derivedGeometry();
    const derivedScaleX = TILE_FRAME_W / geom.innerW;
    const derivedScaleY = TILE_FRAME_H / geom.innerH;

    const shadow = new Sprite(this.bank.pastryDerived(tile.pastryId, "shadow"));
    shadow.anchor.set(0.5);
    shadow.scale.set(derivedScaleX, derivedScaleY);
    shadow.tint = COCOA_OUTLINE;

    const ao = new Sprite(this.bank.pastryDerived(tile.pastryId, "ao"));
    ao.anchor.set(0.5);
    ao.scale.set(derivedScaleX, derivedScaleY);
    ao.tint = COCOA_OUTLINE;

    const sprite = new Sprite(this.bank.pastry(tile.pastryId));
    sprite.anchor.set(0.5);

    const veil = new Sprite(this.bank.pastryDerived(tile.pastryId, "sil"));
    veil.anchor.set(0.5);
    veil.scale.set(derivedScaleX, derivedScaleY);
    veil.visible = false;

    const rim = new Sprite(this.bank.pastryDerived(tile.pastryId, "rim"));
    rim.anchor.set(0.5);
    rim.scale.set(derivedScaleX, derivedScaleY);
    rim.tint = 0xffd46e;
    rim.alpha = 0;

    const obstacleSprite = new Sprite();
    obstacleSprite.anchor.set(0.5);
    obstacleSprite.visible = false;

    const badgeText = new Text({
      text: "",
      style: new TextStyle({
        fontFamily: '"JysjdRounded", "PingFang SC", system-ui, sans-serif',
        fontSize: 28,
        fontWeight: "800",
        fill: 0xfffdf8,
        stroke: { color: COCOA_OUTLINE, width: 5 },
      }),
    });
    badgeText.anchor.set(0.5);
    badgeText.position.set(52, -56);
    badgeText.visible = false;

    root.addChild(shadow, ao, sprite, veil, obstacleSprite, rim, badgeText);

    root.on("pointerdown", () => this.handlers.onPuzzleTilePick(tile.uid));
    root.on("pointerover", () => {
      this.hoveredUid = tile.uid;
      this.handlers.onPuzzleTileHover(tile.uid);
    });
    root.on("pointerout", () => {
      if (this.hoveredUid === tile.uid) {
        this.hoveredUid = null;
        this.handlers.onPuzzleTileHover(null);
      }
    });

    this.tileLayer.addChild(root);
    return {
      root,
      shadow,
      ao,
      sprite,
      veil,
      rim,
      obstacleSprite,
      badgeText,
      liftSpring: new Spring(0, this.theme.physics.hoverLift),
      scaleSpring: new Spring(1, this.theme.physics.platterLand),
      pastryId: tile.pastryId,
      lastZone: tile.zone,
      shudderStartMs: -9999,
      rimPulseStartMs: -9999,
    };
  }

  triggerBlockedFeedback(blockedUid: number, upperBlockerUids: readonly number[]): void {
    const blocked = this.tiles.get(blockedUid);
    if (blocked) blocked.shudderStartMs = this.nowMs;
    for (const uid of upperBlockerUids) {
      const b = this.tiles.get(uid);
      if (b) b.rimPulseStartMs = this.nowMs;
    }
  }

  triggerTripletClearBurst(
    pastryId: PastryId,
    slotIndices: readonly [number, number, number],
    isGolden: boolean,
  ): void {
    const def = this.catalogue.pastriesById[pastryId];
    const tint = def ? Number.parseInt(def.primaryColorHex.replace("#", ""), 16) : 0xffd46e;
    const midSlot = slotIndices[1] ?? 0;
    const cx = this.platterStartX + (midSlot + 0.5) * this.platterSlotW;
    const cy = this.platterY;
    this.particles.emitTripletBurst(cx, cy, tint, isGolden);
    for (let i = 0; i < this.slotJostleSprings.length; i += 1) {
      const dist = Math.abs(i - midSlot);
      if (dist <= 3) {
        this.slotJostleSprings[i]!.impulse((i < midSlot ? -1 : 1) * (160 / (dist + 1)));
      }
    }
  }

  private computeLayout(viewport: ViewportMetrics, puzzle: PuzzleSessionSnapshot): void {
    const r = viewport.stageSafeRect;
    const padX = Math.max(12, Math.min(26, r.width * 0.04));
    const platterH = Math.max(66, Math.min(82, r.height * 0.13));
    const saucerH = Math.max(46, Math.min(58, r.height * 0.095));
    const boardAreaTop = r.y + 12;
    const boardAreaBottom = r.y + r.height - platterH - saucerH - 22;
    const boardAreaH = Math.max(180, boardAreaBottom - boardAreaTop);
    const boardAreaW = Math.max(240, r.width - padX * 2);

    let minX = -220;
    let maxX = 220;
    let minY = -180;
    let maxY = 180;
    for (const t of puzzle.tiles) {
      if (t.zone === "board" || t.zone === "coffret_inner" || t.zone === "dispenser_reserve") {
        minX = Math.min(minX, t.boardX - TILE_W * 0.65);
        maxX = Math.max(maxX, t.boardX + TILE_W * 0.65);
        minY = Math.min(minY, t.boardY - TILE_H * 0.65);
        maxY = Math.max(maxY, t.boardY + TILE_H * 0.65);
      }
    }
    const spanW = Math.max(320, maxX - minX);
    const spanH = Math.max(260, maxY - minY);
    this.boardScale = Math.min(
      0.86,
      Math.max(0.38, Math.min(boardAreaW / spanW, boardAreaH / spanH)),
    );
    this.boardCenterX = r.x + r.width * 0.5 - ((minX + maxX) * 0.5) * this.boardScale;
    this.boardCenterY = boardAreaTop + boardAreaH * 0.5 - ((minY + maxY) * 0.5) * this.boardScale;

    this.saucerY = boardAreaBottom + saucerH * 0.52 + 4;
    const saucerSpread = Math.min(138, (r.width - padX * 2) * 0.31);
    const cx = r.x + r.width * 0.5;
    this.saucerXs = [cx - saucerSpread, cx, cx + saucerSpread];

    this.platterY = r.y + r.height - platterH * 0.54;
    const cap = puzzle.platterCapacity;
    const maxPlatterW = Math.min(r.width - padX * 2, cap === 8 ? 500 : 456);
    this.platterSlotW = maxPlatterW / cap;
    this.platterStartX = cx - maxPlatterW * 0.5;

    // Warm Honey-Maple Cozy Tabletop + Cream Stitched Mat (matching `v2_match3@3x.png`!)
    const slabX = r.x + 4;
    const slabY = r.y + 2;
    const slabW = Math.max(120, r.width - 8);
    const slabH = Math.max(160, r.height - 4);
    this.plankFill.position.set(slabX, slabY);
    this.plankFill.width = slabW;
    this.plankFill.height = slabH;

    this.slabFrame.clear();
    // Soft warm cream radial spotlight mat behind puzzle tiles
    this.slabFrame
      .ellipse(cx, boardAreaTop + boardAreaH * 0.5, boardAreaW * 0.46, boardAreaH * 0.44)
      .fill({ color: 0xfff9ee, alpha: 0.48 });
    // Cozy inner cream trim frame + warm cocoa outer outline
    this.slabFrame
      .roundRect(slabX + 8, slabY + 8, slabW - 16, slabH - 16, 26)
      .stroke({ color: 0xfff7ea, width: 2.5, alpha: 0.85 });
    this.slabFrame
      .roundRect(slabX, slabY, slabW, slabH, 22)
      .stroke({ color: COCOA_OUTLINE, width: 3, alpha: 0.88 });

    // Flambé 3400K Golden Hearth Glow
    this.flambeOverlay.clear();
    if (puzzle.flambe.active || puzzle.flambe.gaugePressure > 0.45) {
      const alpha = puzzle.flambe.active ? 0.2 : (puzzle.flambe.gaugePressure - 0.45) * 0.16;
      this.flambeOverlay
        .roundRect(slabX + 4, slabY + 4, slabW - 8, slabH - 8, 20)
        .fill({ color: 0xffb347, alpha });
      this.flambeOverlay
        .roundRect(slabX + 2, slabY + 2, slabW - 4, slabH - 4, 21)
        .stroke({ color: 0xffb347, width: 3.5, alpha: Math.min(0.9, alpha * 3.8) });
    }
  }

  private drawFurniture(puzzle: PuzzleSessionSnapshot, nowSec: number): void {
    // 1. Rotating Marble Turntables
    this.turntableGfx.clear();
    for (const ring of puzzle.turntables) {
      const cx = this.boardCenterX + ring.centerX * this.boardScale;
      const cy = this.boardCenterY + ring.centerY * this.boardScale;
      const rad = (ring.radiusLogical + 46) * this.boardScale;
      this.turntableGfx
        .circle(cx, cy, rad)
        .fill({ color: 0xfff7ea, alpha: 0.62 })
        .stroke({ color: COCOA_OUTLINE, width: 2.2, alpha: 0.72 });
    }

    // 2. Three Cozy Porcelain/Silver Cooling Saucers
    this.saucerGfx.clear();
    for (let i = 0; i < 3; i += 1) {
      const sx = this.saucerXs[i]!;
      const sy = this.saucerY;
      this.saucerGfx
        .ellipse(sx, sy + 4, 42, 17)
        .fill({ color: 0xc9a276, alpha: 0.45 });
      this.saucerGfx
        .ellipse(sx, sy, 42, 17)
        .fill({ color: 0xfffdf8, alpha: 0.96 })
        .stroke({ color: COCOA_OUTLINE, width: 2.2 });
      this.saucerGfx
        .ellipse(sx, sy - 1, 30, 11)
        .stroke({ color: 0xe2c196, width: 1.4, alpha: 0.9 });
    }

    // 3. Cozy Light-Maple 7/8-Slot Platter (matching `v2_match3@3x.png`!)
    const cap = puzzle.platterCapacity;
    const totalW = cap * this.platterSlotW;
    const px = this.platterStartX - 14;
    const py = this.platterY - 36;
    const pw = totalW + 28;
    const ph = 72;
    const nearFull = puzzle.platterTileUids.length >= cap - 1;
    const dangerPulse = nearFull ? 0.55 + 0.45 * Math.sin(nowSec * 7.5) : 0;

    this.platterGfx.clear();
    // Hard bottom maple thickness lip (cozy jelly 3D)
    this.platterGfx
      .roundRect(px, py + 6, pw, ph, 20)
      .fill({ color: 0xc49a6c })
      .stroke({ color: COCOA_OUTLINE, width: 2.8 });
    // Warm maple tray body
    this.platterGfx
      .roundRect(px, py, pw, ph, 20)
      .fill({ color: 0xeed5b0 })
      .stroke({
        color: nearFull ? 0xd9605a : COCOA_OUTLINE,
        width: nearFull ? 3.5 : 2.8,
        alpha: nearFull ? 0.72 + dangerPulse * 0.28 : 1,
      });

    // Recessed warm-oat individual slots
    for (let i = 0; i < cap; i += 1) {
      const sx = this.platterStartX + i * this.platterSlotW + 4;
      const sw = this.platterSlotW - 8;
      this.platterGfx
        .roundRect(sx, py + 11, sw, ph - 22, 11)
        .fill({ color: 0xd9b890, alpha: 0.85 })
        .stroke({ color: 0xfff7ea, width: 1.3, alpha: 0.7 });
    }

    // 4. Hand-drawn Baker Cat peeking cheerfully over the right rim of the tray!
    const bakerTex = this.bank.frame("sc_staff_baker_cat");
    if (bakerTex && this.chefCatSprite.texture !== bakerTex) {
      this.chefCatSprite.texture = bakerTex;
    }
    const catBob = Math.sin(nowSec * (puzzle.flambe.active ? 9 : 3.2)) * 2.5;
    this.chefCatSprite.position.set(this.platterStartX + totalW - 22, py + 12 + catBob);
    this.chefCatSprite.scale.set(bakerTex ? 0.4 : 0.36);
  }

  private resolveObstacleKey(t: PuzzleTileState): { key: string | null; badge: string } {
    switch (t.obstacle) {
      case "sugar_shell":
        return t.sugarShellHitsLeft > 0
          ? { key: `sugar_shell_${t.sugarShellHitsLeft}`, badge: `${t.sugarShellHitsLeft}` }
          : { key: null, badge: "" };
      case "sugar_veil":
        return t.sugarVeilHitsLeft > 0
          ? { key: "sugar_veil", badge: `${t.sugarVeilHitsLeft}` }
          : { key: null, badge: "" };
      case "satin_ribbon":
        return t.ribbonPartnerUid !== null ? { key: "satin_ribbon", badge: "∞" } : { key: null, badge: "" };
      case "brass_key":
        return { key: "brass_key", badge: "" };
      case "silver_cloche":
        return t.clocheLocked ? { key: "silver_cloche", badge: "" } : { key: null, badge: "" };
      case "linen_cloth":
        return t.linenClosed ? { key: "linen_cloth", badge: "" } : { key: null, badge: "" };
      case "kraft_dispenser":
        return t.dispenserRemaining > 0
          ? { key: "kraft_dispenser", badge: `×${t.dispenserRemaining}` }
          : { key: null, badge: "" };
      case "macaron_coffret":
        return !t.coffretLidOpen ? { key: "macaron_coffret", badge: "" } : { key: null, badge: "" };
      case "copper_flip_mold":
        return t.moldFaceDown ? { key: "copper_flip_mold", badge: "?" } : { key: null, badge: "" };
      case "oven_timer_glaze":
        return t.ovenTimerTicksLeft !== null && t.ovenTimerTicksLeft > 0
          ? { key: "oven_timer_glaze", badge: `${t.ovenTimerTicksLeft}` }
          : { key: null, badge: "" };
      default:
        return { key: null, badge: "" };
    }
  }

  render(
    viewport: ViewportMetrics,
    puzzle: PuzzleSessionSnapshot,
    dtSec: number,
    nowSec: number,
  ): void {
    this.nowMs = nowSec * 1000;
    this.computeLayout(viewport, puzzle);
    this.drawFurniture(puzzle, nowSec);

    for (const s of this.slotJostleSprings) s.step(dtSec);

    const activeUids = new Set<number>();
    const hintSet = new Set(puzzle.matchingHintTileUids);
    const tileSpriteBaseScale = (TILE_W * this.boardScale * PUZZLE_GEOMETRY_CONFIG.visualBleedScale) / TILE_FRAME_W;
    const platterTileScale = (Math.min(this.platterSlotW - 4, 58) / TILE_FRAME_W) * 1.04;

    for (const t of puzzle.tiles) {
      if (t.zone === "cleared" || t.zone === "dispenser_reserve") continue;
      activeUids.add(t.uid);

      let view = this.tiles.get(t.uid);
      if (!view) {
        view = this.createTileView(t);
        this.tiles.set(t.uid, view);
      }

      if (view.pastryId !== t.pastryId) {
        view.pastryId = t.pastryId;
        view.sprite.texture = this.bank.pastry(t.pastryId);
        view.shadow.texture = this.bank.pastryDerived(t.pastryId, "shadow");
        view.ao.texture = this.bank.pastryDerived(t.pastryId, "ao");
        view.veil.texture = this.bank.pastryDerived(t.pastryId, "sil");
        view.rim.texture = this.bank.pastryDerived(t.pastryId, "rim");
      }

      if (t.zone === "platter" && view.lastZone !== "platter") {
        view.scaleSpring.snap(1.22);
        view.scaleSpring.impulse(-2.8);
      }
      view.lastZone = t.zone;

      let tx = this.boardCenterX + t.boardX * this.boardScale;
      let ty = this.boardCenterY + t.boardY * this.boardScale - t.layer * 4.5 * this.boardScale;
      let sc = tileSpriteBaseScale;
      let zIndex = 100 + t.layer * 100 + t.zOrder;

      if (t.zone === "cooling_saucer" && t.saucerIndex >= 0) {
        tx = this.saucerXs[t.saucerIndex as 0 | 1 | 2];
        ty = this.saucerY - 6 - t.saucerStackDepth * 4;
        sc = platterTileScale * 0.92;
        zIndex = 2000 + t.saucerStackDepth * 10 + t.saucerIndex;
      } else if (t.zone === "platter" || t.zone === "clearing") {
        const slot = Math.max(0, t.platterSlotIndex);
        const jostleX = this.slotJostleSprings[slot]?.x ?? 0;
        const dstX = this.platterStartX + (slot + 0.5) * this.platterSlotW + jostleX;
        const dstY = this.platterY - 2;
        if (t.flightProgress < 1) {
          const fromX = this.boardCenterX + t.flightFromX * this.boardScale;
          const fromY = this.boardCenterY + t.flightFromY * this.boardScale;
          const ease = easeOutCubic(t.flightProgress);
          const arcY = -Math.sin(t.flightProgress * Math.PI) * 58;
          tx = lerp(fromX, dstX, ease);
          ty = lerp(fromY, dstY, ease) + arcY;
          sc = lerp(tileSpriteBaseScale, platterTileScale, ease);
          zIndex = 4000 + t.uid;
        } else {
          tx = dstX;
          ty = dstY;
          sc = platterTileScale;
          zIndex = 3000 + slot;
        }
        if (t.zone === "clearing" && puzzle.activeClearing) {
          const p = puzzle.activeClearing.progress;
          const midSlot = puzzle.activeClearing.slotIndices[1] ?? slot;
          const midX = this.platterStartX + (midSlot + 0.5) * this.platterSlotW;
          tx = lerp(tx, midX, easeOutCubic(p));
          sc *= 1 + Math.sin(p * Math.PI) * 0.22;
          view.root.alpha = 1 - Math.max(0, (p - 0.65) / 0.35);
          zIndex = 4500 + slot;
        } else {
          view.root.alpha = 1;
        }
      } else {
        view.root.alpha = 1;
      }

      const isHovered = this.hoveredUid === t.uid && t.isClickable && t.zone === "board";
      view.liftSpring.target = isHovered ? 6 : 0;
      view.scaleSpring.target = isHovered ? 1.06 : 1.0;
      const lift = view.liftSpring.step(dtSec);
      const sMult = view.scaleSpring.step(dtSec);

      const shudderX = shudderOffset(
        this.nowMs - view.shudderStartMs,
        this.theme.physics.blockedShudderDurationMs,
        6,
      );

      // Warm-Cocoa 4-tier Delta-Z stratification (zero pure black, <100ms instant readability!)
      const dzTier = t.zone === "board" || t.zone === "coffret_inner" ? tierOf(t.deltaZ) : 0;
      const zLiftPx = dzTier === 0 && t.zone === "board" ? -3.5 : 0;

      view.root.position.set(tx + shudderX, ty + zLiftPx - lift);
      view.root.scale.set(sc * sMult);
      view.root.zIndex = zIndex;
      view.root.cursor = t.isClickable ? "pointer" : "default";

      const showCast = dzTier === 0 && t.zone !== "clearing";
      view.shadow.visible = showCast;
      view.ao.visible = showCast;
      if (showCast) {
        const flightLift = t.flightProgress < 1 ? Math.sin(t.flightProgress * Math.PI) * 18 : 0;
        view.shadow.position.set(4.5, (6 + lift * 0.7 + flightLift) * 1.8);
        view.shadow.alpha = 0.24;
        view.ao.alpha = 0.22;
      }

      if (dzTier > 0) {
        view.veil.visible = true;
        view.veil.tint = COCOA_VEIL;
        view.veil.alpha = dzTier === 1 ? 0.26 : dzTier === 2 ? 0.44 : 0.6;
        view.sprite.tint = dzTier === 1 ? 0xe6ddd2 : dzTier === 2 ? 0xc2b5a6 : 0x998b7c;
      } else {
        view.veil.visible = false;
        view.sprite.tint = t.isGoldenReserve ? 0xfff2c2 : 0xffffff;
      }

      const rimElapsed = this.nowMs - view.rimPulseStartMs;
      const pulseDur = this.theme.physics.blockerRimPulseDurationMs;
      if (rimElapsed >= 0 && rimElapsed < pulseDur) {
        view.rim.alpha = Math.sin((rimElapsed / pulseDur) * Math.PI) * 0.95;
        view.rim.tint = 0xffd46e;
      } else if (hintSet.has(t.uid)) {
        view.rim.alpha = 0.45 + 0.45 * Math.sin(nowSec * 6.5);
        view.rim.tint = 0xffb347;
      } else if (t.isGoldenReserve && dzTier === 0) {
        view.rim.alpha = 0.55;
        view.rim.tint = 0xffd46e;
      } else {
        view.rim.alpha = 0;
      }

      const obs = this.resolveObstacleKey(t);
      if (obs.key) {
        const tex = this.bank.obstacle(obs.key);
        if (tex) {
          view.obstacleSprite.texture = tex;
          view.obstacleSprite.visible = true;
        } else {
          view.obstacleSprite.visible = false;
        }
      } else {
        view.obstacleSprite.visible = false;
      }
      if (obs.badge) {
        view.badgeText.text = obs.badge;
        view.badgeText.visible = true;
      } else {
        view.badgeText.visible = false;
      }
    }

    for (const [uid, view] of this.tiles) {
      if (!activeUids.has(uid)) {
        view.root.destroy({ children: true });
        this.tiles.delete(uid);
      }
    }
  }

  destroy(): void {
    this.tiles.clear();
    this.root.destroy({ children: true });
  }
}
