/**
 * Parisian Belle Époque 24-Station Isometric Salon Stage (PixiJS v8):
 * - Sunlit limestone cobblestone promenade + Ladurée celadon wainscoting + stained-glass sunbeams
 * - All 24 stations across Main Salon (12), Conservatory Zone 1 (6), and Glacerie Terrace Zone 2 (6)
 * - True 3-rank visual material evolution (Oak -> Celadon & Brass -> Royal Gilded)
 * - 4-tier visible showcase cloche stock (0 / 33 / 66 / 100) + real-time A* cat patrons & staff
 */
import { Container, Graphics, Sprite, Text, TextStyle, TilingSprite } from "pixi.js";
import type {
  ActivePatronActor,
  BoutiqueRenderSnapshot,
  PatisserieStaticCatalogue,
  PatronDef,
  StageInteractionHandlers,
  StationDef,
  StationId,
  StationRuntimeState,
  ThemeMaterialPack,
} from "../contracts/types";
import { type NumPalette, resolvePalette } from "./core/palette";
import type { CatLook } from "./core/procedural-props";
import type { TextureBank } from "./core/textures";
import type { PatisserieParticlePool } from "./vfx/particles";

const ISO_TILE_W = 46;
const ISO_TILE_H = 24;

interface StationNode {
  readonly root: Container;
  readonly baseGfx: Graphics;
  readonly sprite: Sprite;
  readonly stockGfx: Graphics;
  readonly labelText: Text;
  readonly stockBadge: Text;
  lastKey: string;
  lastFillTier: number;
  lastFocused: boolean;
}

interface ActorNode {
  readonly root: Container;
  readonly shadow: Graphics;
  readonly sprite: Sprite;
  readonly bubbleGfx: Graphics;
  readonly bubbleText: Text;
  readonly carriedSprite: Sprite;
}

function isoToLocal(gx: number, gy: number): { x: number; y: number } {
  return {
    x: (gx - gy) * (ISO_TILE_W * 0.5),
    y: (gx + gy) * (ISO_TILE_H * 0.5),
  };
}

function catLookForPatron(p: PatronDef): CatLook {
  const furs = ["#F2B872", "#9EA8B4", "#F7E6D4", "#D9A87E", "#4A3B34", "#E6C7A8", "#C48A62", "#F5F1EB"];
  const accents = ["#FAF4EA", "#A8C8B8", "#F2C6CE", "#C89B3C", "#2E4A43", "#C93B4E"];
  return {
    fur: furs[(p.numericOrder - 1) % furs.length]!,
    accent: accents[(p.numericOrder - 1) % accents.length]!,
    toque: p.id === "chef_brioche" || p.role === "vip_critic",
    mood: p.role === "vip_critic" ? "flambe" : "idle",
  };
}

export class BoutiqueStageView {
  readonly root = new Container();

  private readonly bgCobbles: TilingSprite;
  private readonly floorLayer = new Container();
  private readonly floorGfx = new Graphics();
  private readonly worldLayer = new Container();
  private readonly plaqueLayer = new Container();

  private readonly stationNodes = new Map<StationId, StationNode>();
  private readonly actorNodes = new Map<string, ActorNode>();
  private readonly plaqueZone1 = new Container();
  private readonly plaqueZone2 = new Container();

  private pal: NumPalette;
  private lastFloorSig = "";
  private camOffsetX = 0;
  private camOffsetY = 0;
  private camZoom = 1;
  private focusTargetStationId: StationId | null = null;
  private dragging = false;
  private dragLastX = 0;
  private dragLastY = 0;

  constructor(
    theme: ThemeMaterialPack,
    private readonly catalogue: PatisserieStaticCatalogue,
    private readonly bank: TextureBank,
    private readonly particles: PatisserieParticlePool,
    private readonly handlers: StageInteractionHandlers,
  ) {
    this.pal = resolvePalette(theme);
    this.root.label = "boutique-stage";

    this.bgCobbles = new TilingSprite({
      texture: this.bank.material("cobblestoneSalon"),
      width: 1280,
      height: 844,
    });
    this.bgCobbles.alpha = 0.85;
    this.bgCobbles.eventMode = "static";
    this.bgCobbles.on("pointerdown", (e) => {
      this.dragging = true;
      this.dragLastX = e.global.x;
      this.dragLastY = e.global.y;
    });
    this.bgCobbles.on("globalpointermove", (e) => {
      if (!this.dragging) return;
      this.camOffsetX = Math.max(-280, Math.min(280, this.camOffsetX + (e.global.x - this.dragLastX)));
      this.camOffsetY = Math.max(-220, Math.min(220, this.camOffsetY + (e.global.y - this.dragLastY)));
      this.dragLastX = e.global.x;
      this.dragLastY = e.global.y;
    });
    const endDrag = () => {
      this.dragging = false;
    };
    this.bgCobbles.on("pointerup", endDrag);
    this.bgCobbles.on("pointerupoutside", endDrag);

    this.floorLayer.addChild(this.floorGfx);
    this.worldLayer.sortableChildren = true;
    this.setupZonePlaques();

    this.root.addChild(this.bgCobbles, this.floorLayer, this.worldLayer, this.plaqueLayer);
  }

  setTheme(theme: ThemeMaterialPack): void {
    this.pal = resolvePalette(theme);
    this.bgCobbles.texture = this.bank.material("cobblestoneSalon");
    this.lastFloorSig = "";
    for (const node of this.stationNodes.values()) node.lastKey = "";
  }

  focusStation(stationId: StationId | null): void {
    this.focusTargetStationId = stationId;
  }

  resetCamera(): void {
    this.camOffsetX = 0;
    this.camOffsetY = 0;
    this.camZoom = 1;
    this.focusTargetStationId = null;
  }

  private setupZonePlaques(): void {
    const buildPlaque = (zone: 1 | 2, title: string, sub: string): Container => {
      const c = new Container();
      c.eventMode = "static";
      c.cursor = "pointer";
      const g = new Graphics();
      g.roundRect(-84, -30, 168, 60, 12)
        .fill({ color: 0x2e4a43, alpha: 0.94 })
        .stroke({ color: 0xc89b3c, width: 2.5 });
      g.roundRect(-78, -24, 156, 48, 8).stroke({ color: 0xf7e39c, width: 1, alpha: 0.55 });
      const t1 = new Text({
        text: title,
        style: new TextStyle({
          fontFamily: "Georgia, serif",
          fontSize: 13,
          fontWeight: "700",
          fill: 0xfaf4ea,
        }),
      });
      t1.anchor.set(0.5);
      t1.position.set(0, -8);
      const t2 = new Text({
        text: sub,
        style: new TextStyle({
          fontFamily: "system-ui, sans-serif",
          fontSize: 11,
          fontWeight: "600",
          fill: 0xf7e39c,
        }),
      });
      t2.anchor.set(0.5);
      t2.position.set(0, 11);
      c.addChild(g, t1, t2);
      c.on("pointerdown", () => this.handlers.onSalonZonePlaqueTap(zone));
      return c;
    };

    this.plaqueZone1.addChild(buildPlaque(1, "扩建 · 彩绘玻璃花房厅", "Lv.4 · ¥2,800 点击解锁"));
    this.plaqueZone2.addChild(buildPlaque(2, "扩建 · 玫瑰花园露台", "Lv.6 · ¥4,800 点击解锁"));
    this.plaqueLayer.addChild(this.plaqueZone1, this.plaqueZone2);
  }

  private drawIsoFloor(zone1Unlocked: boolean, zone2Unlocked: boolean): void {
    const sig = `${zone1Unlocked ? 1 : 0}_${zone2Unlocked ? 1 : 0}_${this.pal.cream}`;
    if (sig === this.lastFloorSig) return;
    this.lastFloorSig = sig;

    const g = this.floorGfx;
    g.clear();

    const drawIsoQuad = (
      x0: number,
      y0: number,
      x1: number,
      y1: number,
      fillColor: number,
      strokeColor: number,
      alpha = 1,
    ) => {
      const p0 = isoToLocal(x0, y0);
      const p1 = isoToLocal(x1, y0);
      const p2 = isoToLocal(x1, y1);
      const p3 = isoToLocal(x0, y1);
      g.poly([p0.x, p0.y, p1.x, p1.y, p2.x, p2.y, p3.x, p3.y])
        .fill({ color: fillColor, alpha })
        .stroke({ color: strokeColor, width: 2, alpha: 0.85 });
    };

    // Main Salon Floor (0..11 x 0..9) — Calacatta Cream & Warm Limestone checkerboard
    drawIsoQuad(-0.4, -0.4, 11.4, 9.6, this.pal.cream, this.pal.brass, 0.98);
    for (let gy = 0; gy < 9; gy += 1) {
      for (let gx = 0; gx < 11; gx += 1) {
        if ((gx + gy) % 2 === 0) {
          drawIsoQuad(gx, gy, gx + 1, gy + 1, this.pal.marble, this.pal.marble, 0.45);
        }
      }
    }

    // Ladurée Celadon Parisian Back Wall Wainscoting along gy = 0 and gx = 0
    const w0 = isoToLocal(-0.4, -0.4);
    const w1 = isoToLocal(11.4, -0.4);
    g.poly([w0.x, w0.y, w1.x, w1.y, w1.x, w1.y - 68, w0.x, w0.y - 68])
      .fill({ color: this.pal.celadon })
      .stroke({ color: this.pal.wainscot, width: 2.5 });
    // Arched Parisian window frames & golden sunbeams
    for (let i = 1; i <= 4; i += 1) {
      const t = i / 5;
      const wx = w0.x + (w1.x - w0.x) * t;
      const wy = w0.y + (w1.y - w0.y) * t - 34;
      g.roundRect(wx - 16, wy - 20, 32, 38, 14)
        .fill({ color: 0xfff8e6, alpha: 0.72 })
        .stroke({ color: this.pal.brass, width: 2 });
    }

    // Zone 1: Sunlit Stained-Glass Conservatory (11.5..18 x 0..9)
    drawIsoQuad(
      11.5,
      -0.2,
      18.2,
      9.4,
      zone1Unlocked ? 0xeef5ef : 0xcbd6cf,
      zone1Unlocked ? this.pal.wainscot : 0x8b9b92,
      zone1Unlocked ? 0.96 : 0.62,
    );
    if (zone1Unlocked) {
      for (let gy = 0; gy < 9; gy += 2) {
        for (let gx = 12; gx < 18; gx += 2) {
          drawIsoQuad(gx, gy, gx + 1, gy + 1, 0xd8eadf, 0xd8eadf, 0.42);
        }
      }
    }

    // Zone 2: Rose Fountain Garden Glacerie Terrace (4..18 x 9.6..15.2)
    drawIsoQuad(
      3.5,
      9.7,
      18.2,
      15.3,
      zone2Unlocked ? 0xf6ebe0 : 0xd6cbc0,
      zone2Unlocked ? this.pal.brass : 0x9b8f84,
      zone2Unlocked ? 0.95 : 0.58,
    );
    if (zone2Unlocked) {
      // Mendl Rose & Celadon awning trim stripe along terrace edge
      const a0 = isoToLocal(3.5, 9.7);
      const a1 = isoToLocal(18.2, 9.7);
      g.moveTo(a0.x, a0.y).lineTo(a1.x, a1.y).stroke({ color: this.pal.rose, width: 5, alpha: 0.85 });
    }
  }

  private getOrCreateStationNode(def: StationDef): StationNode {
    const existing = this.stationNodes.get(def.id);
    if (existing) return existing;

    const root = new Container();
    root.eventMode = "static";
    root.cursor = "pointer";

    const baseGfx = new Graphics();
    const sprite = new Sprite();
    sprite.anchor.set(0.5, 0.78);
    const stockGfx = new Graphics();

    const labelText = new Text({
      text: def.nameZh.slice(0, 6),
      style: new TextStyle({
        fontFamily: "Georgia, serif",
        fontSize: 10.5,
        fontWeight: "700",
        fill: 0x2b1a12,
        stroke: { color: 0xfaf4ea, width: 3 },
      }),
    });
    labelText.anchor.set(0.5);
    labelText.position.set(0, 20);

    const stockBadge = new Text({
      text: "",
      style: new TextStyle({
        fontFamily: "system-ui, sans-serif",
        fontSize: 10,
        fontWeight: "700",
        fill: 0xfff8e6,
        stroke: { color: 0x2b1a12, width: 3 },
      }),
    });
    stockBadge.anchor.set(0.5);
    stockBadge.position.set(0, -34);

    root.addChild(baseGfx, sprite, stockGfx, labelText, stockBadge);
    root.on("pointerdown", (e) => {
      e.stopPropagation();
      if (def.id === 1) {
        this.handlers.onSalonCashRegisterTap();
      } else {
        this.handlers.onSalonStationTap(def.id);
      }
    });

    this.worldLayer.addChild(root);
    const node: StationNode = {
      root,
      baseGfx,
      sprite,
      stockGfx,
      labelText,
      stockBadge,
      lastKey: "",
      lastFillTier: -1,
      lastFocused: false,
    };
    this.stationNodes.set(def.id, node);
    return node;
  }

  private drawStationAppearance(
    node: StationNode,
    def: StationDef,
    st: StationRuntimeState,
    focused: boolean,
  ): void {
    const visualRank = st.rank === 0 ? 0 : st.equippedVisualRank;
    const spriteKey = st.rank > 0 ? def.ranks[visualRank - 1]?.spriteKey ?? "" : "";
    const key = `${visualRank}_${st.stockFillTier}_${focused ? 1 : 0}`;
    if (key === node.lastKey) return;
    node.lastKey = key;

    const g = node.baseGfx;
    g.clear();
    const w = Math.max(40, def.isoW * 24);
    const h = Math.max(24, def.isoH * 15);

    if (st.rank === 0) {
      // Unbuilt blueprint pedestal with subtle brass dashed outline
      g.ellipse(0, 4, w * 0.56, h * 0.56)
        .fill({ color: 0xe5dcd2, alpha: 0.45 })
        .stroke({ color: this.pal.brass, width: 1.4, alpha: 0.55 });
      node.sprite.visible = false;
      node.stockGfx.clear();
      node.labelText.alpha = 0.62;
      node.stockBadge.text = `¥${def.unlockCostCoins}`;
      node.stockBadge.visible = true;
      return;
    }

    node.labelText.alpha = 1;
    // Focus golden halo
    if (focused) {
      g.ellipse(0, 6, w * 0.74, h * 0.74)
        .fill({ color: this.pal.gold, alpha: 0.32 })
        .stroke({ color: this.pal.brass, width: 2.5 });
    }

    const bakedTex = this.bank.station(spriteKey);
    if (bakedTex) {
      node.sprite.texture = bakedTex;
      node.sprite.visible = true;
      node.sprite.scale.set(0.56);
    } else {
      node.sprite.visible = false;
      // Procedural 3-rank Belle Époque isometric station furniture
      const bodyColor =
        visualRank === 1 ? 0xd9a873 : visualRank === 2 ? this.pal.celadon : 0xe4bf66;
      const topColor =
        visualRank === 1 ? 0xfaf4ea : visualRank === 2 ? 0xfffdf9 : 0xf7e39c;
      const trimColor =
        visualRank === 1 ? 0x7a4b2a : visualRank === 2 ? this.pal.brass : 0x8c5c12;

      // Ground shadow
      g.ellipse(2, 10, w * 0.6, h * 0.55).fill({ color: this.pal.umber, alpha: 0.24 });
      // Counter cabinet box
      g.roundRect(-w * 0.52, -22, w * 1.04, 28, 7)
        .fill({ color: bodyColor })
        .stroke({ color: trimColor, width: 2 });
      // Marble counter slab top
      g.roundRect(-w * 0.56, -28, w * 1.12, 12, 5)
        .fill({ color: topColor })
        .stroke({ color: this.pal.brass, width: 1.5 });

      // Glass cloche dome for showcase stations
      if (def.role === "showcase") {
        g.arc(0, -28, w * 0.38, Math.PI, 0)
          .fill({ color: 0xffffff, alpha: 0.42 })
          .stroke({ color: this.pal.brass, width: 1.6 });
      } else if (def.id === 1) {
        // Antique Brass Cash Register silhouette
        g.roundRect(-16, -42, 32, 18, 4)
          .fill({ color: this.pal.brass })
          .stroke({ color: 0x5c3e10, width: 1.6 });
      }
    }

    // 4-Tier Visible Showcase Cloche Stock (0 / 33 / 66 / 100)
    node.stockGfx.clear();
    if (def.role === "showcase") {
      const pips = st.stockFillTier === 100 ? 5 : st.stockFillTier === 66 ? 3 : st.stockFillTier === 33 ? 1 : 0;
      const total = st.stockedNormalCount + st.stockedGoldenCount;
      for (let i = 0; i < pips; i += 1) {
        const px = (i - (pips - 1) * 0.5) * 9;
        const py = -31 - (i % 2) * 3;
        const isGold = st.stockedGoldenCount > 0 && i === Math.floor(pips / 2);
        node.stockGfx
          .circle(px, py, 4.2)
          .fill({ color: isGold ? 0xf7e39c : 0xe87b8f })
          .stroke({ color: 0x2b1a12, width: 1 });
      }
      node.stockBadge.visible = true;
      node.stockBadge.text =
        total > 0 ? `★${visualRank} · ${total}件` : "空罩待补货";
      node.stockBadge.style.fill = total > 0 ? 0xfff8e6 : 0xffb3b3;
    } else {
      node.stockBadge.visible = true;
      node.stockBadge.text = `★${visualRank}`;
      node.stockBadge.style.fill = 0xf7e39c;
    }
  }

  private getOrCreateActorNode(actor: ActivePatronActor): ActorNode {
    const existing = this.actorNodes.get(actor.actorUid);
    if (existing) return existing;

    const root = new Container();
    root.eventMode = "static";
    root.cursor = "pointer";

    const shadow = new Graphics();
    shadow.ellipse(0, 4, 14, 6).fill({ color: 0x1e1310, alpha: 0.25 });

    const def = this.catalogue.patronsById[actor.patronId];
    const tex =
      this.bank.frame(actor.spriteKey) ??
      this.bank.character(actor.spriteKey, def ? catLookForPatron(def) : { fur: "#F2B872", accent: "#FAF4EA", toque: false, mood: "idle" });
    const sprite = new Sprite(tex);
    sprite.anchor.set(0.5, 0.88);
    sprite.scale.set(0.32);

    const carriedSprite = new Sprite();
    carriedSprite.anchor.set(0.5);
    carriedSprite.position.set(14, -22);
    carriedSprite.scale.set(0.14);
    carriedSprite.visible = false;

    const bubbleGfx = new Graphics();
    const bubbleText = new Text({
      text: "",
      style: new TextStyle({
        fontFamily: "system-ui, sans-serif",
        fontSize: 9.5,
        fontWeight: "700",
        fill: 0x2b1a12,
      }),
    });
    bubbleText.anchor.set(0.5);
    bubbleText.position.set(0, -54);

    root.addChild(shadow, sprite, carriedSprite, bubbleGfx, bubbleText);
    root.on("pointerdown", (e) => {
      e.stopPropagation();
      this.handlers.onSalonPatronTap(actor.actorUid);
    });

    this.worldLayer.addChild(root);
    const node: ActorNode = { root, shadow, sprite, bubbleGfx, bubbleText, carriedSprite };
    this.actorNodes.set(actor.actorUid, node);
    return node;
  }

  triggerStationCelebration(stationId: StationId): void {
    const def = this.catalogue.stationsById[stationId];
    if (!def) return;
    const pt = isoToLocal(def.isoGx + def.isoW * 0.5, def.isoGy + def.isoH * 0.5);
    this.particles.emitCelebrationConfetti(
      this.worldLayer.x + pt.x * this.worldLayer.scale.x,
      this.worldLayer.y + pt.y * this.worldLayer.scale.y - 16,
    );
  }

  render(
    rect: { readonly x: number; readonly y: number; readonly width: number; readonly height: number },
    boutique: BoutiqueRenderSnapshot,
    dtSec: number,
    isMiniWindow = false,
  ): void {
    this.bgCobbles.position.set(rect.x, rect.y);
    this.bgCobbles.width = Math.max(100, rect.width);
    this.bgCobbles.height = Math.max(100, rect.height);

    this.drawIsoFloor(boutique.save.zone1Unlocked, boutique.save.zone2Unlocked);

    // Compute camera centering across unlocked salon footprint
    const baseSpanW = boutique.save.zone1Unlocked || boutique.save.zone2Unlocked ? 820 : 580;
    const baseSpanH = boutique.save.zone2Unlocked ? 440 : 340;
    const fitScale = Math.min(rect.width / baseSpanW, rect.height / baseSpanH) * (isMiniWindow ? 1.1 : 0.96);
    const scale = Math.max(0.42, Math.min(1.35, fitScale * (isMiniWindow ? 1 : this.camZoom)));

    let anchorGx = boutique.save.zone1Unlocked ? 8.2 : 5.4;
    let anchorGy = boutique.save.zone2Unlocked ? 7.2 : 4.8;
    if (!isMiniWindow && this.focusTargetStationId !== null) {
      const f = this.catalogue.stationsById[this.focusTargetStationId];
      if (f) {
        anchorGx = f.isoGx + f.isoW * 0.5;
        anchorGy = f.isoGy + f.isoH * 0.5;
      }
    }
    const anchorLocal = isoToLocal(anchorGx, anchorGy);
    const originX = rect.x + rect.width * 0.5 - anchorLocal.x * scale + (isMiniWindow ? 0 : this.camOffsetX);
    const originY = rect.y + rect.height * 0.52 - anchorLocal.y * scale + (isMiniWindow ? 0 : this.camOffsetY);

    for (const layer of [this.floorLayer, this.worldLayer, this.plaqueLayer]) {
      layer.position.set(originX, originY);
      layer.scale.set(scale);
    }

    // Position locked zone expansion plaques
    this.plaqueZone1.visible = !boutique.save.zone1Unlocked && !isMiniWindow;
    if (this.plaqueZone1.visible) {
      const p1 = isoToLocal(14.5, 4.4);
      this.plaqueZone1.position.set(p1.x, p1.y);
    }
    this.plaqueZone2.visible = !boutique.save.zone2Unlocked && !isMiniWindow;
    if (this.plaqueZone2.visible) {
      const p2 = isoToLocal(11.4, 12.2);
      this.plaqueZone2.position.set(p2.x, p2.y);
    }

    // Render all 24 stations
    const stateMap = new Map<StationId, StationRuntimeState>();
    for (const s of boutique.stations) stateMap.set(s.stationId, s);

    for (const def of this.catalogue.stations) {
      const st = stateMap.get(def.id);
      if (!st) continue;
      const zoneOpen =
        def.zone === 0 ||
        (def.zone === 1 && boutique.save.zone1Unlocked) ||
        (def.zone === 2 && boutique.save.zone2Unlocked);
      const node = this.getOrCreateStationNode(def);
      node.root.visible = zoneOpen;
      if (!zoneOpen) continue;

      const pos = isoToLocal(def.isoGx + def.isoW * 0.5, def.isoGy + def.isoH * 0.5);
      node.root.position.set(pos.x, pos.y);
      node.root.zIndex = Math.round((def.isoGx + def.isoGy) * 10);
      this.drawStationAppearance(node, def, st, boutique.focusedStationId === def.id);
    }

    // Render all active staff & A* cat patrons
    const activeUids = new Set<string>();
    for (const actor of boutique.actors) {
      activeUids.add(actor.actorUid);
      const node = this.getOrCreateActorNode(actor);
      const pos = isoToLocal(actor.isoGx, actor.isoGy);
      node.root.position.set(pos.x, pos.y);
      node.root.zIndex = Math.round((actor.isoGx + actor.isoGy) * 10) + 5;
      node.sprite.position.set(0, -actor.elevationPx);
      node.sprite.scale.set(actor.facingRight ? 0.32 : -0.32, 0.32);

      if (actor.carriedPastryId !== null) {
        node.carriedSprite.texture = this.bank.pastry(actor.carriedPastryId);
        node.carriedSprite.visible = true;
      } else {
        node.carriedSprite.visible = false;
      }

      const showBubble = !isMiniWindow && (actor.speechBubbleIcon !== null || actor.speechBubbleText);
      node.bubbleGfx.clear();
      if (showBubble) {
        const shortText =
          actor.speechBubbleIcon === "empty_cloche"
            ? "空橱窗!"
            : actor.speechBubbleIcon === "heart"
              ? "Merci ♥"
              : (actor.speechBubbleText ?? "").slice(0, 10);
        node.bubbleText.text = shortText;
        node.bubbleText.visible = true;
        const bw = Math.max(44, shortText.length * 8.5 + 14);
        node.bubbleGfx
          .roundRect(-bw * 0.5, -65, bw, 20, 8)
          .fill({ color: actor.speechBubbleIcon === "empty_cloche" ? 0xffe4e8 : 0xfaf4ea, alpha: 0.96 })
          .stroke({
            color: actor.speechBubbleIcon === "empty_cloche" ? 0xc93b4e : 0xc89b3c,
            width: 1.4,
          });
      } else {
        node.bubbleText.visible = false;
      }
    }

    // Remove departed actors
    for (const [uid, node] of this.actorNodes) {
      if (!activeUids.has(uid)) {
        node.root.destroy({ children: true });
        this.actorNodes.delete(uid);
      }
    }

    void dtSec;
  }

  destroy(): void {
    this.stationNodes.clear();
    this.actorNodes.clear();
    this.root.destroy({ children: true });
  }
}
