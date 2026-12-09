import {
  Color,
  Component,
  type EventTouch,
  Graphics,
  Input,
  Label,
  Node,
  UITransform,
  Vec3,
  _decorator,
  resources,
  JsonAsset
} from "cc";
import type { CompendiumEntryConfig, LevelConfig } from "../../src/configs/types";
import { CompendiumMachine } from "../../src/core/compendium/compendium-machine";
import { GameSession } from "../../src/core/game-session";
import type { BoardTile } from "../../src/core/topology/slide-topology";
import { WeChatPlatformAdapter } from "../../src/infra/wechat/wechat-platform-adapter";
import { computeSafeViewportLayout } from "../../src/ui/layout/safe-area-viewport";
import { NodePoolManager, type PooledViewItem } from "../../src/ui/pools/node-pool-manager";
import { BoardGestureController } from "../../src/ui/views/board-item-view";

const { ccclass } = _decorator;

interface PooledCocosTileNode extends PooledViewItem {
  readonly node: Node;
  readonly graphics: Graphics;
  readonly label: Label;
}

/**
 * Cocos Creator 3.8.4 场景根驱动组件（挂载于 MainGame.scene -> WorkstationStageRoot）
 * 使用纯程序化 Graphics + Label + 启动预热 NodePool 渲染全部 2.5D 盘面与 7+1 格收纳托盘。
 */
@ccclass("CocosGameRoot")
export class CocosGameRoot extends Component {
  private readonly platform = new WeChatPlatformAdapter({
    rewardedAdUnitId: "",
    isProductionBuild: true
  });
  private readonly pool = new NodePoolManager<PooledCocosTileNode>();
  private readonly gesture = new BoardGestureController();
  private readonly activeNodeByTileId = new Map<string, PooledCocosTileNode>();

  private levels: LevelConfig[] = [];
  private compendium: CompendiumMachine | null = null;
  private session: GameSession | null = null;
  private currentLevelIdx = 0;
  private trayGraphics: Graphics | null = null;
  private hudLabel: Label | null = null;

  protected onLoad(): void {
    this.warmupTileNodePool();
    this.setupHudAndTrayNodes();
    this.bindTouchEvents();
    this.loadConfigsAndBoot();
  }

  protected update(dt: number): void {
    if (!this.session) {
      return;
    }
    this.session.tickElapsed(dt * 1000);
    if (this.hudLabel) {
      const pct = Math.round(this.session.getProgressRatio() * 100);
      const lvl = this.levels[this.currentLevelIdx];
      this.hudLabel.string = `第 ${lvl ? lvl.levelId : 1} 关 · 进度 ${pct}%`;
    }
  }

  private warmupTileNodePool(): void {
    this.pool.warmup([
      {
        poolKey: "tile",
        initialCount: 96,
        factory: (): PooledCocosTileNode => {
          const tileNode = new Node("PooledTile");
          tileNode.addComponent(UITransform).setContentSize(76, 76);
          const g = tileNode.addComponent(Graphics);
          const lblNode = new Node("Glyph");
          lblNode.setParent(tileNode);
          const lbl = lblNode.addComponent(Label);
          lbl.fontSize = 30;
          lbl.lineHeight = 34;
          tileNode.setParent(this.node);
          return {
            poolKey: "tile",
            active: false,
            node: tileNode,
            graphics: g,
            label: lbl,
            resetState(): void {
              tileNode.active = false;
              tileNode.setScale(Vec3.ONE);
              g.clear();
            }
          };
        }
      }
    ]);
  }

  private setupHudAndTrayNodes(): void {
    const safe = computeSafeViewportLayout(this.platform.getWindowMetrics());
    const hudNode = new Node("HudHeader");
    hudNode.setParent(this.node);
    hudNode.setPosition(0, 560 - safe.headerTopY, 0);
    const lbl = hudNode.addComponent(Label);
    lbl.fontSize = 26;
    lbl.color = new Color(15, 23, 42, 255);
    this.hudLabel = lbl;

    const trayNode = new Node("OrganizerTray");
    trayNode.setParent(this.node);
    trayNode.setPosition(0, -470, 0);
    this.trayGraphics = trayNode.addComponent(Graphics);
  }

  private loadConfigsAndBoot(): void {
    resources.load("configs/levels", JsonAsset, (err, lvlAsset) => {
      if (err || !lvlAsset) {
        return;
      }
      this.levels = lvlAsset.json as LevelConfig[];
      resources.load("configs/compendium", JsonAsset, (_cErr, compAsset) => {
        const entries = (compAsset?.json ?? []) as CompendiumEntryConfig[];
        const save = this.platform.loadPlayerSave();
        this.compendium = new CompendiumMachine(entries, save.clearedTripletsByItem);
        this.startLevel(0);
      });
    });
  }

  private startLevel(index: number): void {
    for (const item of this.activeNodeByTileId.values()) {
      this.pool.release(item);
    }
    this.activeNodeByTileId.clear();

    this.currentLevelIdx = Math.max(0, Math.min(this.levels.length - 1, index));
    const cfg = this.levels[this.currentLevelIdx];
    if (!cfg) {
      return;
    }
    this.session = new GameSession({ config: cfg, seed: cfg.baseSeed });
    this.syncBoardView();
  }

  private syncBoardView(): void {
    if (!this.session) {
      return;
    }
    const activeTiles = this.session.getActiveTiles();
    const aliveIds = new Set(activeTiles.map((t) => t.id));

    for (const [tileId, view] of this.activeNodeByTileId.entries()) {
      if (!aliveIds.has(tileId)) {
        this.pool.release(view);
        this.activeNodeByTileId.delete(tileId);
      }
    }

    for (const tile of activeTiles) {
      let view = this.activeNodeByTileId.get(tile.id);
      if (!view) {
        view = this.pool.acquire("tile");
        view.node.active = true;
        this.activeNodeByTileId.set(tile.id, view);
      }
      this.renderSingleTile(view, tile);
    }
    this.renderTraySlots();
  }

  private renderSingleTile(view: PooledCocosTileNode, tile: BoardTile): void {
    const cx = tile.x + tile.width / 2 - 280;
    const cy = 320 - (tile.y + tile.height / 2);
    view.node.setPosition(cx, cy, tile.layer);
    const g = view.graphics;
    g.clear();
    g.fillColor = new Color(255, 255, 255, 255);
    g.roundRect(-tile.width / 2, -tile.height / 2, tile.width, tile.height, 14);
    g.fill();
    view.label.string = `${tile.itemType.slice(0, 2).toUpperCase()} ${tile.direction[0]}`;
  }

  private renderTraySlots(): void {
    if (!this.trayGraphics || !this.session) {
      return;
    }
    const g = this.trayGraphics;
    g.clear();
    g.fillColor = new Color(223, 209, 190, 255);
    g.roundRect(-330, -40, 660, 80, 18);
    g.fill();
  }

  private bindTouchEvents(): void {
    this.node.on(Input.EventType.TOUCH_START, (ev: EventTouch) => {
      if (!this.session) return;
      const loc = ev.getUILocation();
      const bx = loc.x - 95;
      const by = 980 - loc.y;
      const hit = this.session
        .getActiveTiles()
        .slice()
        .sort((a, b) => b.layer - a.layer)
        .find((t) => bx >= t.x && bx <= t.x + t.width && by >= t.y && by <= t.y + t.height);
      if (hit) {
        this.gesture.onPointerDown(hit);
      }
    });

    this.node.on(Input.EventType.TOUCH_END, () => {
      if (!this.session) return;
      const res = this.gesture.onPointerUp();
      if (res.confirmedTileId) {
        const tap = this.session.tapTile(res.confirmedTileId);
        if (tap.accepted) {
          const commit = this.session.completeFlight(res.confirmedTileId);
          if (commit.eliminatedItemType && this.compendium) {
            this.compendium.recordTripletCleared(commit.eliminatedItemType);
          }
          this.syncBoardView();
          if (this.session.getPhase() === "WON") {
            this.startLevel(this.currentLevelIdx + 1);
          }
        }
      }
    });
  }
}
