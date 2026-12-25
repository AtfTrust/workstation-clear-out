/**
 * Cozy Sunlit Hand-Drawn Isometric Bakery & Park Salon Stage (PixiJS v8):
 * - Restores the authentic `sunny-cat` hand-drawn bakery interior, sunlit pastel park,
 *   koi fish pond with bridge, osmanthus/cloud trees, 24 furniture stations & 10 cute cat characters
 * - Zero ugly asphalt roads, zero AC units, zero traffic signs, zero programmer-art brown boxes
 * - Clean compact white warm-cocoa bordered labels & real 4-tier visible vitrine stock badges
 */
import { Container, Graphics, Sprite, Text, TextStyle, TilingSprite } from "pixi.js";
import type {
  ActivePatronActor,
  BoutiqueRenderSnapshot,
  PatisserieStaticCatalogue,
  StageInteractionHandlers,
  StationDef,
  StationId,
  StationRuntimeState,
  ThemeMaterialPack,
} from "../contracts/types";
import type { TextureBank } from "./core/textures";
import type { PatisserieParticlePool } from "./vfx/particles";

const ISO_TILE_W = 54;
const ISO_TILE_H = 27;

/** Maps all 24 station IDs to real hand-drawn `sunny-cat` furniture sprites in `stations-atlas.webp`. */
const STATION_ART_KEY: Readonly<Record<StationId, { key: string; scale: number; ay: number }>> = {
  1: { key: "sc_cashier", scale: 0.44, ay: 0.72 },
  2: { key: "sc_bakery_oven", scale: 0.46, ay: 0.75 },
  3: { key: "sc_macaron_island", scale: 0.42, ay: 0.72 },
  4: { key: "sc_drink_bar", scale: 0.44, ay: 0.74 },
  5: { key: "sc_tart_glass_island", scale: 0.44, ay: 0.72 },
  6: { key: "sc_shelf_a", scale: 0.42, ay: 0.74 },
  7: { key: "sc_chiller", scale: 0.44, ay: 0.74 },
  8: { key: "sc_bistro_set", scale: 0.36, ay: 0.72 },
  9: { key: "sc_lounge", scale: 0.42, ay: 0.74 },
  10: { key: "sc_bistro_set", scale: 0.36, ay: 0.72 },
  11: { key: "sc_back_hutch", scale: 0.42, ay: 0.76 },
  12: { key: "sc_gramophone_corner", scale: 0.38, ay: 0.74 },
  // Zone 1: Sunlit Conservatory
  13: { key: "sc_shelf_b", scale: 0.42, ay: 0.74 },
  14: { key: "sc_vending_pastel", scale: 0.42, ay: 0.76 },
  15: { key: "sc_tart_glass_island", scale: 0.42, ay: 0.72 },
  16: { key: "sc_shelf_a", scale: 0.42, ay: 0.74 },
  17: { key: "sc_book_lounge_nook", scale: 0.44, ay: 0.76 },
  18: { key: "sc_gift_boxes_pastel", scale: 0.38, ay: 0.74 },
  // Zone 2: Rose Fountain Garden Glacerie Terrace
  19: { key: "sc_chiller", scale: 0.44, ay: 0.74 },
  20: { key: "sc_back_hutch", scale: 0.42, ay: 0.76 },
  21: { key: "sc_bistro_set", scale: 0.36, ay: 0.72 },
  22: { key: "sc_ul_flower_planter", scale: 0.42, ay: 0.78 },
  23: { key: "sc_bistro_set", scale: 0.36, ay: 0.72 },
  24: { key: "sc_lounge", scale: 0.42, ay: 0.74 },
};

/** Maps all 16 patrons/staff to real hand-drawn `sunny-cat` character PNGs in `characters-atlas.webp`. */
const PATRON_ART_KEY: Readonly<Record<string, string>> = {
  chef_brioche: "sc_staff_baker_cat",
  cashier_gris: "sc_staff_cashier_cat",
  sommelier_matcha: "sc_staff_barista_shiba",
  concierge_velvet: "sc_guest_white_lady",
  patron_amelie: "sc_guest_calico",
  patron_theo: "sc_guest_sporty_orange",
  patron_claire: "sc_guest_white_lady",
  patron_henri: "sc_park_cow_cat",
  patron_colette: "sc_guest_overall_bear",
  patron_kaede: "sc_park_stroller_panda",
  patron_marcel: "sc_park_stroller_lion",
  patron_celine: "sc_guest_white_lady",
  critic_gustave: "sc_park_stroller_lion",
  critic_josephine: "sc_guest_calico",
  critic_lumiere: "sc_park_cow_cat",
  critic_mendl: "sc_guest_overall_bear",
};

interface StationNode {
  readonly root: Container;
  readonly padGfx: Graphics;
  readonly sprite: Sprite;
  readonly pillGfx: Graphics;
  readonly pillText: Text;
  lastKey: string;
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

export class BoutiqueStageView {
  readonly root = new Container();

  private readonly bgLawn: TilingSprite;
  private readonly floorLayer = new Container();
  private readonly floorGfx = new Graphics();
  private readonly sceneryBackLayer = new Container();
  private readonly worldLayer = new Container();
  private readonly plaqueLayer = new Container();

  private readonly stationNodes = new Map<StationId, StationNode>();
  private readonly actorNodes = new Map<string, ActorNode>();
  private readonly plaqueZone1 = new Container();
  private readonly plaqueZone2 = new Container();

  private lastFloorSig = "";
  private sceneryBuilt = false;
  private camOffsetX = 0;
  private camOffsetY = 0;
  private focusTargetStationId: StationId | null = null;
  private dragging = false;
  private dragLastX = 0;
  private dragLastY = 0;

  constructor(
    _theme: ThemeMaterialPack,
    private readonly catalogue: PatisserieStaticCatalogue,
    private readonly bank: TextureBank,
    private readonly particles: PatisserieParticlePool,
    private readonly handlers: StageInteractionHandlers,
  ) {
    this.root.label = "boutique-stage";

    // Sunlit pastel park grass lawn (#B9DC86)
    this.bgLawn = new TilingSprite({
      texture: this.bank.material("cobblestoneSalon"),
      width: 1280,
      height: 844,
    });
    this.bgLawn.eventMode = "static";
    this.bgLawn.on("pointerdown", (e) => {
      this.dragging = true;
      this.dragLastX = e.global.x;
      this.dragLastY = e.global.y;
    });
    this.bgLawn.on("globalpointermove", (e) => {
      if (!this.dragging) return;
      this.camOffsetX = Math.max(-320, Math.min(320, this.camOffsetX + (e.global.x - this.dragLastX)));
      this.camOffsetY = Math.max(-240, Math.min(240, this.camOffsetY + (e.global.y - this.dragLastY)));
      this.dragLastX = e.global.x;
      this.dragLastY = e.global.y;
    });
    const endDrag = () => {
      this.dragging = false;
    };
    this.bgLawn.on("pointerup", endDrag);
    this.bgLawn.on("pointerupoutside", endDrag);

    this.floorLayer.addChild(this.floorGfx);
    this.worldLayer.sortableChildren = true;
    this.setupZonePlaques();

    this.root.addChild(
      this.bgLawn,
      this.floorLayer,
      this.sceneryBackLayer,
      this.worldLayer,
      this.plaqueLayer,
    );
  }

  setTheme(_theme: ThemeMaterialPack): void {
    this.lastFloorSig = "";
    for (const node of this.stationNodes.values()) node.lastKey = "";
  }

  focusStation(stationId: StationId | null): void {
    this.focusTargetStationId = stationId;
  }

  resetCamera(): void {
    this.camOffsetX = 0;
    this.camOffsetY = 0;
    this.focusTargetStationId = null;
  }

  private setupZonePlaques(): void {
    const buildPlaque = (zone: 1 | 2, title: string, sub: string): Container => {
      const c = new Container();
      c.eventMode = "static";
      c.cursor = "pointer";
      const g = new Graphics();
      // Cozy cream-honey jelly plaque with warm cocoa outline (#5A3A28)
      g.roundRect(-84, -27, 168, 56, 16)
        .fill({ color: 0xe2b98a })
        .stroke({ color: 0x5a3a28, width: 2.5 });
      g.roundRect(-84, -31, 168, 54, 16)
        .fill({ color: 0xfff9ee })
        .stroke({ color: 0x5a3a28, width: 2.5 });
      const t1 = new Text({
        text: title,
        style: new TextStyle({
          fontFamily: '"JysjdRounded", "PingFang SC", system-ui, sans-serif',
          fontSize: 13,
          fontWeight: "800",
          fill: 0x5a3a28,
        }),
      });
      t1.anchor.set(0.5);
      t1.position.set(0, -11);
      const t2 = new Text({
        text: sub,
        style: new TextStyle({
          fontFamily: '"JysjdRounded", "PingFang SC", system-ui, sans-serif',
          fontSize: 11,
          fontWeight: "700",
          fill: 0xb86b22,
        }),
      });
      t2.anchor.set(0.5);
      t2.position.set(0, 8);
      c.addChild(g, t1, t2);
      c.on("pointerdown", (e) => {
        e.stopPropagation();
        this.handlers.onSalonZonePlaqueTap(zone);
      });
      return c;
    };

    this.plaqueZone1.addChild(buildPlaque(1, "扩建 · 暖阳玻璃花房", "店 Lv.4 · ¥2,800 解锁"));
    this.plaqueZone2.addChild(buildPlaque(2, "扩建 · 玫瑰冰品露台", "店 Lv.6 · ¥4,800 解锁"));
    this.plaqueLayer.addChild(this.plaqueZone1, this.plaqueZone2);
  }

  /** Places lush hand-drawn `sunny-cat` outdoor koi pond, garden trees, flowers & bakery arch. */
  private ensureGardenScenery(): void {
    if (this.sceneryBuilt) return;
    if (!this.bank.frame("sc_pond_bridge_koi")) return;
    this.sceneryBuilt = true;

    const addProp = (
      layer: Container,
      key: string,
      gx: number,
      gy: number,
      scale: number,
      zBonus = 0,
    ) => {
      const tex = this.bank.frame(key);
      if (!tex) return;
      const sp = new Sprite(tex);
      sp.anchor.set(0.5, 0.78);
      const p = isoToLocal(gx, gy);
      sp.position.set(p.x, p.y);
      sp.scale.set(scale);
      sp.zIndex = Math.round((gx + gy) * 10) + zBonus;
      layer.addChild(sp);
    };

    // Scenic koi fish pond with wooden bridge on upper-right garden lawn
    addProp(this.sceneryBackLayer, "sc_pond_bridge_koi", 13.8, -3.4, 0.62);
    // Charming left-side florist corner & flower gazebo
    addProp(this.sceneryBackLayer, "sc_ul_flower_planter", -3.2, 2.2, 0.56);
    addProp(this.sceneryBackLayer, "sc_ul_corner_bakery_florist", -4.8, 6.2, 0.58);

    // Lush sunlit osmanthus, twin-cloud, autumn & green park trees ringing the upper garden
    addProp(this.sceneryBackLayer, "sc_tree_osmanthus", 6.2, -3.5, 0.56);
    addProp(this.sceneryBackLayer, "sc_tree_twin_cloud", 1.2, -3.6, 0.55);
    addProp(this.sceneryBackLayer, "sc_tree_autumn", -2.2, -2.5, 0.58);
    addProp(this.sceneryBackLayer, "sc_tree_green", 9.8, -3.8, 0.58);
    addProp(this.sceneryBackLayer, "sc_tree_green", 18.8, -1.8, 0.56);
    addProp(this.sceneryBackLayer, "sc_tree_autumn", 19.6, 4.6, 0.54);

    // Park benches & bushes along the sunlit garden path
    addProp(this.sceneryBackLayer, "sc_park_bench", 9.6, -1.8, 0.55);
    addProp(this.sceneryBackLayer, "sc_bush_green", -1.4, 0.4, 0.55);
    addProp(this.sceneryBackLayer, "sc_bush_green", 18.8, 8.8, 0.52);

    // Interior hand-drawn bakery architectural touches (wall menu, plants, entrance arch)
    addProp(this.worldLayer, "sc_wall_menu", 4.6, -0.1, 0.42, -8);
    addProp(this.worldLayer, "sc_indoor_plant_tall", 0.4, 4.6, 0.45, -2);
    addProp(this.worldLayer, "sc_indoor_plant_tall", 0.5, 8.6, 0.45, -2);
    addProp(this.worldLayer, "sc_entrance_arch", 4.8, 9.6, 0.46, 18);
  }

  private drawIsoArchitecture(zone1Unlocked: boolean, zone2Unlocked: boolean): void {
    const sig = `${zone1Unlocked ? 1 : 0}_${zone2Unlocked ? 1 : 0}`;
    if (sig === this.lastFloorSig) return;
    this.lastFloorSig = sig;

    const g = this.floorGfx;
    g.clear();

    const drawQuad = (
      x0: number,
      y0: number,
      x1: number,
      y1: number,
      fill: number,
      stroke?: number,
      strokeW = 2,
      alpha = 1,
    ) => {
      const p0 = isoToLocal(x0, y0);
      const p1 = isoToLocal(x1, y0);
      const p2 = isoToLocal(x1, y1);
      const p3 = isoToLocal(x0, y1);
      g.poly([p0.x, p0.y, p1.x, p1.y, p2.x, p2.y, p3.x, p3.y]).fill({ color: fill, alpha });
      if (stroke !== undefined) g.stroke({ color: stroke, width: strokeW, alpha });
    };

    // 1. Warm cream sunlit stone terrace apron around the bakery (NO ugly asphalt!)
    drawQuad(-1.6, -1.5, 19.2, 16.0, 0xf3ede1, 0xd8c8b0, 2.2, 0.96);
    // Warm sunlit sandy garden walkway wrapping the upper-right park
    drawQuad(7.8, -5.2, 16.5, -1.6, 0xeed4a3, 0xdfc089, 1.8, 0.92);

    // 2. Main Salon Floor (0..11.2 x 0..9.6) — Cozy Vanilla-Oat Plaid Bakery Tiles (#FFF9EE / #F4E1C6)
    drawQuad(-0.2, -0.2, 11.4, 9.6, 0xfff9ee, 0x5a3a28, 2.8);
    for (let gy = 0; gy < 9; gy += 1) {
      for (let gx = 0; gx < 11; gx += 1) {
        if ((gx + gy) % 2 === 0) {
          drawQuad(gx, gy, gx + 1, gy + 1, 0xf4e1c6, undefined, 0, 0.72);
        }
      }
    }
    // Matcha welcome mat at main doorway
    drawQuad(3.8, 8.9, 5.8, 9.55, 0x8fd4a4, 0x5a3a28, 1.8);

    // 3. Back Walls — Warm Cream Interior + Coral-Terracotta Top Trim + Sky-Blue Glass Windows
    const wallH = 66;
    const nw = isoToLocal(-0.2, -0.2);
    const ne = isoToLocal(11.4, -0.2);
    const sw = isoToLocal(-0.2, 9.6);

    // Back-right wall (along gy = -0.2)
    g.poly([nw.x, nw.y, ne.x, ne.y, ne.x, ne.y - wallH, nw.x, nw.y - wallH])
      .fill({ color: 0xfdf8ee })
      .stroke({ color: 0x5a3a28, width: 2.6 });
    // Wooden baseboard
    g.poly([nw.x, nw.y, ne.x, ne.y, ne.x, ne.y - 11, nw.x, nw.y - 11]).fill({ color: 0xdfb685 });
    // Warm cream roof cap
    g.poly([nw.x, nw.y - wallH, ne.x, ne.y - wallH, ne.x, ne.y - wallH - 7, nw.x, nw.y - wallH - 7])
      .fill({ color: 0xea9680 })
      .stroke({ color: 0x5a3a28, width: 2 });

    // Back-left wall (along gx = -0.2)
    g.poly([nw.x, nw.y, sw.x, sw.y, sw.x, sw.y - wallH, nw.x, nw.y - wallH])
      .fill({ color: 0xf7efe0 })
      .stroke({ color: 0x5a3a28, width: 2.6 });
    g.poly([nw.x, nw.y, sw.x, sw.y, sw.x, sw.y - 11, nw.x, nw.y - 11]).fill({ color: 0xd0a573 });
    g.poly([nw.x, nw.y - wallH, sw.x, sw.y - wallH, sw.x, sw.y - wallH - 7, nw.x, nw.y - wallH - 7])
      .fill({ color: 0xea9680 })
      .stroke({ color: 0x5a3a28, width: 2 });

    // Bright Sky-Blue Bakery Glass Windows along back wall
    for (const t of [0.22, 0.56, 0.82]) {
      const wx = nw.x + (ne.x - nw.x) * t;
      const wy = nw.y + (ne.y - nw.y) * t - 36;
      g.roundRect(wx - 22, wy - 16, 44, 32, 8)
        .fill({ color: 0xaee2fa, alpha: 0.85 })
        .stroke({ color: 0x5a3a28, width: 2 });
      g.moveTo(wx, wy - 16).lineTo(wx, wy + 16).stroke({ color: 0xfffdf9, width: 2 });
    }

    // 4. Zone 1: Sunlit Glass Conservatory (11.4..18.2 x -0.2..9.6)
    drawQuad(
      11.4,
      -0.2,
      18.2,
      9.6,
      zone1Unlocked ? 0xf2faf3 : 0xdde8dc,
      zone1Unlocked ? 0x5a3a28 : 0x8ea391,
      2.2,
      zone1Unlocked ? 0.98 : 0.72,
    );
    if (zone1Unlocked) {
      for (let gy = 0; gy < 9; gy += 2) {
        for (let gx = 12; gx < 18; gx += 2) {
          drawQuad(gx, gy, gx + 1, gy + 1, 0xdff2e4, undefined, 0, 0.75);
        }
      }
    }

    // 5. Zone 2: Rose Fountain Garden Glacerie Terrace (3.2..18.2 x 9.6..15.2)
    drawQuad(
      3.2,
      9.6,
      18.2,
      15.2,
      zone2Unlocked ? 0xfff4e6 : 0xe8ded0,
      zone2Unlocked ? 0x5a3a28 : 0xa39382,
      2.2,
      zone2Unlocked ? 0.98 : 0.72,
    );
  }

  private getOrCreateStationNode(def: StationDef): StationNode {
    const existing = this.stationNodes.get(def.id);
    if (existing) return existing;

    const root = new Container();
    root.eventMode = "static";
    root.cursor = "pointer";

    const padGfx = new Graphics();
    const art = STATION_ART_KEY[def.id] ?? { key: "sc_shelf_a", scale: 0.42, ay: 0.74 };
    const tex = this.bank.frame(art.key);
    const sprite = new Sprite(tex ?? undefined);
    sprite.anchor.set(0.5, art.ay);
    sprite.scale.set(art.scale);

    const pillGfx = new Graphics();
    const pillText = new Text({
      text: "",
      style: new TextStyle({
        fontFamily: '"JysjdRounded", "PingFang SC", system-ui, sans-serif',
        fontSize: 10,
        fontWeight: "800",
        fill: 0x5a3a28,
      }),
    });
    pillText.anchor.set(0.5);
    pillText.position.set(0, -48);

    root.addChild(padGfx, sprite, pillGfx, pillText);
    root.on("pointerdown", (e) => {
      e.stopPropagation();
      if (def.id === 1) {
        this.handlers.onSalonCashRegisterTap();
      } else {
        this.handlers.onSalonStationTap(def.id);
      }
    });

    this.worldLayer.addChild(root);
    const node: StationNode = { root, padGfx, sprite, pillGfx, pillText, lastKey: "" };
    this.stationNodes.set(def.id, node);
    return node;
  }

  private drawStationAppearance(
    node: StationNode,
    def: StationDef,
    st: StationRuntimeState,
    focused: boolean,
    isMiniWindow: boolean,
  ): void {
    const total = st.stockedNormalCount + st.stockedGoldenCount;
    const key = `${st.rank}_${st.equippedVisualRank}_${total}_${focused ? 1 : 0}_${isMiniWindow ? 1 : 0}`;
    if (key === node.lastKey) return;
    node.lastKey = key;

    const art = STATION_ART_KEY[def.id] ?? { key: "sc_shelf_a", scale: 0.42, ay: 0.74 };
    const tex = this.bank.frame(art.key);
    if (tex && node.sprite.texture !== tex) node.sprite.texture = tex;

    const g = node.padGfx;
    g.clear();
    node.pillGfx.clear();

    if (st.rank === 0) {
      // Unbuilt cozy blueprint pad (subtle warm cream oval, no overlapping text clutter)
      g.ellipse(0, 6, 30, 15)
        .fill({ color: 0xfff7ea, alpha: 0.75 })
        .stroke({ color: 0xc9a276, width: 1.8 });
      node.sprite.visible = Boolean(tex);
      node.sprite.alpha = 0.28;
      node.sprite.tint = 0xe8d9c4;
      node.pillText.visible = !isMiniWindow;
      if (!isMiniWindow) {
        const label = `¥${def.unlockCostCoins}`;
        node.pillText.text = label;
        node.pillText.position.set(0, -8);
        const bw = label.length * 7.5 + 14;
        node.pillGfx
          .roundRect(-bw / 2, -17, bw, 18, 9)
          .fill({ color: 0xfff9ee, alpha: 0.94 })
          .stroke({ color: 0x5a3a28, width: 1.6 });
      }
      return;
    }

    // Built hand-drawn station sprite!
    node.sprite.visible = true;
    node.sprite.alpha = 1;
    // Gentle warm rank glow accent under furniture (Rank 1 warm cream, Rank 2 celadon/mint, Rank 3 honey gold)
    const matFill =
      st.equippedVisualRank === 3 ? 0xffe496 : st.equippedVisualRank === 2 ? 0xc8ebd6 : 0xf7e3c4;
    g.ellipse(0, 6, 40, 19)
      .fill({ color: focused ? 0xffd46e : matFill, alpha: focused ? 0.65 : 0.38 })
      .stroke({ color: focused ? 0x5a3a28 : 0xd9b890, width: focused ? 2.4 : 1.2 });
    node.sprite.tint = 0xffffff;

    // Clean, compact floating pill ONLY for showcases & cash register (zero overlapping text soup!)
    const showPill = !isMiniWindow && (def.role === "showcase" || def.id === 1 || focused);
    node.pillText.visible = showPill;
    if (showPill) {
      const shortName = def.nameZh.slice(0, 4);
      const label =
        def.role === "showcase"
          ? total > 0
            ? `${shortName}·${total}`
            : `${shortName}·空`
          : shortName;
      node.pillText.text = label;
      node.pillText.position.set(0, -52);
      const isEmpty = def.role === "showcase" && total === 0;
      const bw = Math.max(54, label.length * 9.5 + 16);
      node.pillGfx
        .roundRect(-bw / 2, -62, bw, 20, 10)
        .fill({ color: isEmpty ? 0xffe6e3 : 0xffffff, alpha: 0.96 })
        .stroke({ color: isEmpty ? 0xd9605a : 0x5a3a28, width: 1.8 });
    }
  }

  private getOrCreateActorNode(actor: ActivePatronActor): ActorNode {
    const existing = this.actorNodes.get(actor.actorUid);
    if (existing) return existing;

    const root = new Container();
    root.eventMode = "static";
    root.cursor = "pointer";

    const shadow = new Graphics();
    shadow.ellipse(0, 4, 15, 7).fill({ color: 0x5a3a28, alpha: 0.22 });

    const key = PATRON_ART_KEY[actor.patronId] ?? "sc_guest_calico";
    const tex = this.bank.frame(key) ?? this.bank.character(actor.spriteKey, {
      fur: "#F2B872",
      accent: "#FAF4EA",
      toque: false,
      mood: "idle",
    });
    const sprite = new Sprite(tex);
    sprite.anchor.set(0.5, 0.88);
    sprite.scale.set(0.42);

    const carriedSprite = new Sprite();
    carriedSprite.anchor.set(0.5);
    carriedSprite.position.set(16, -26);
    carriedSprite.scale.set(0.14);
    carriedSprite.visible = false;

    const bubbleGfx = new Graphics();
    const bubbleText = new Text({
      text: "",
      style: new TextStyle({
        fontFamily: '"JysjdRounded", "PingFang SC", system-ui, sans-serif',
        fontSize: 10,
        fontWeight: "800",
        fill: 0x5a3a28,
      }),
    });
    bubbleText.anchor.set(0.5);
    bubbleText.position.set(0, -64);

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
      this.worldLayer.y + pt.y * this.worldLayer.scale.y - 20,
    );
  }

  render(
    rect: { readonly x: number; readonly y: number; readonly width: number; readonly height: number },
    boutique: BoutiqueRenderSnapshot,
    _dtSec: number,
    isMiniWindow = false,
  ): void {
    this.bgLawn.position.set(rect.x, rect.y);
    this.bgLawn.width = Math.max(100, rect.width);
    this.bgLawn.height = Math.max(100, rect.height);

    this.ensureGardenScenery();
    this.drawIsoArchitecture(boutique.save.zone1Unlocked, boutique.save.zone2Unlocked);

    // Frame the sunny bakery + garden koi pond cleanly on both desktop and mobile!
    const baseSpanW = boutique.save.zone1Unlocked || boutique.save.zone2Unlocked ? 960 : 760;
    const baseSpanH = boutique.save.zone2Unlocked ? 520 : 420;
    const fitScale = Math.min(rect.width / baseSpanW, rect.height / baseSpanH) * (isMiniWindow ? 1.12 : 1.04);
    const scale = Math.max(0.46, Math.min(1.28, fitScale));

    let anchorGx = boutique.save.zone1Unlocked ? 8.0 : 5.6;
    let anchorGy = boutique.save.zone2Unlocked ? 6.8 : 4.2;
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

    for (const layer of [this.floorLayer, this.sceneryBackLayer, this.worldLayer, this.plaqueLayer]) {
      layer.position.set(originX, originY);
      layer.scale.set(scale);
    }

    this.plaqueZone1.visible = !boutique.save.zone1Unlocked && !isMiniWindow;
    if (this.plaqueZone1.visible) {
      const p1 = isoToLocal(14.5, 4.4);
      this.plaqueZone1.position.set(p1.x, p1.y);
    }
    this.plaqueZone2.visible = !boutique.save.zone2Unlocked && !isMiniWindow;
    if (this.plaqueZone2.visible) {
      const p2 = isoToLocal(10.8, 12.2);
      this.plaqueZone2.position.set(p2.x, p2.y);
    }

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
      this.drawStationAppearance(node, def, st, boutique.focusedStationId === def.id, isMiniWindow);
    }

    const activeUids = new Set<string>();
    for (const actor of boutique.actors) {
      activeUids.add(actor.actorUid);
      const node = this.getOrCreateActorNode(actor);
      const pos = isoToLocal(actor.isoGx, actor.isoGy);
      node.root.position.set(pos.x, pos.y);
      node.root.zIndex = Math.round((actor.isoGx + actor.isoGy) * 10) + 5;
      node.sprite.position.set(0, -actor.elevationPx);
      node.sprite.scale.set(actor.facingRight ? 0.42 : -0.42, 0.42);

      if (actor.carriedPastryId !== null) {
        node.carriedSprite.texture = this.bank.pastry(actor.carriedPastryId);
        node.carriedSprite.visible = true;
      } else {
        node.carriedSprite.visible = false;
      }

      // Only show short icon/price bubbles on actual events (empty shelf / purchase / heart) — ZERO text spam!
      const showBubble =
        !isMiniWindow &&
        (actor.speechBubbleIcon === "empty_cloche" ||
          actor.speechBubbleIcon === "heart" ||
          (actor.pendingBillCoins > 0 && actor.carriedPastryId !== null));
      node.bubbleGfx.clear();
      if (showBubble) {
        const label =
          actor.speechBubbleIcon === "empty_cloche"
            ? "待补货"
            : actor.speechBubbleIcon === "heart"
              ? "♥"
              : `+¥${actor.pendingBillCoins}`;
        node.bubbleText.text = label;
        node.bubbleText.visible = true;
        const bw = Math.max(30, label.length * 8.5 + 14);
        node.bubbleGfx
          .roundRect(-bw / 2, -74, bw, 20, 10)
          .fill({ color: actor.speechBubbleIcon === "empty_cloche" ? 0xffe6e3 : 0xfffdf8, alpha: 0.96 })
          .stroke({
            color: actor.speechBubbleIcon === "empty_cloche" ? 0xd9605a : 0x5a3a28,
            width: 1.6,
          });
      } else {
        node.bubbleText.visible = false;
      }
    }

    for (const [uid, node] of this.actorNodes) {
      if (!activeUids.has(uid)) {
        node.root.destroy({ children: true });
        this.actorNodes.delete(uid);
      }
    }
  }

  destroy(): void {
    this.stationNodes.clear();
    this.actorNodes.clear();
    this.root.destroy({ children: true });
  }
}
