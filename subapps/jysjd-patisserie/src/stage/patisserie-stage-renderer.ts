/**
 * PixiJS v8 Stage Renderer (`IStageRenderer`) unifying:
 * - Full-screen Parisian Belle Époque Salon (`SALON` mode)
 * - Center Calacatta Marble Puzzle Board + Live Left-Wing Salon Window (`DESKTOP_TRIPTYCH` `PUZZLE` mode)
 * - Mobile Portrait Full-Bleed Puzzle Board (`MOBILE_PORTRAIT` `PUZZLE` mode)
 * - Shared Hit-Stop, Particle Pool & Baked Atlas TextureBank
 */
import { Application, Graphics } from "pixi.js";
import type {
  AppViewModel,
  GeneratedAssetManifest,
  IStageRenderer,
  PastryId,
  PatisserieStaticCatalogue,
  StageInteractionHandlers,
  StationId,
  StationRank,
  ThemeMaterialPack,
  ViewportMetrics,
} from "../contracts/types";
import { BoutiqueStageView } from "./boutique-stage";
import { resolvePalette } from "./core/palette";
import { TextureBank } from "./core/textures";
import { PuzzleStageView } from "./puzzle-stage";
import { PatisserieParticlePool } from "./vfx/particles";

export class PatisserieStageRenderer implements IStageRenderer {
  private app: Application | null = null;
  private bank: TextureBank | null = null;
  private particles: PatisserieParticlePool | null = null;
  private puzzleView: PuzzleStageView | null = null;
  private boutiqueView: BoutiqueStageView | null = null;
  private triptychMask = new Graphics();
  private hitStopRemainSec = 0;
  private lastViewport: ViewportMetrics | null = null;

  async init(
    canvas: HTMLCanvasElement,
    theme: ThemeMaterialPack,
    catalogue: PatisserieStaticCatalogue,
    assets: GeneratedAssetManifest,
    handlers: StageInteractionHandlers,
  ): Promise<void> {
    const app = new Application();
    const pal = resolvePalette(theme);
    await app.init({
      canvas,
      antialias: true,
      autoDensity: true,
      resolution: Math.min(2, window.devicePixelRatio || 1),
      backgroundColor: pal.wainscot,
      preference: "webgl",
      powerPreference: "high-performance",
      autoStart: false, // Driven deterministically by PatisserieApp rAF loop
    });

    const bank = new TextureBank(theme);
    bank.setPastryDefs(catalogue.pastriesById);
    await bank.load(assets);

    const particles = new PatisserieParticlePool(bank);
    const boutiqueView = new BoutiqueStageView(theme, catalogue, bank, particles, handlers);
    const puzzleView = new PuzzleStageView(theme, catalogue, bank, particles, handlers);

    app.stage.addChild(boutiqueView.root, this.triptychMask, puzzleView.root, particles.container);

    this.app = app;
    this.bank = bank;
    this.particles = particles;
    this.boutiqueView = boutiqueView;
    this.puzzleView = puzzleView;
  }

  resize(viewport: ViewportMetrics): void {
    this.lastViewport = viewport;
    if (!this.app) return;
    this.app.renderer.resize(
      Math.max(320, Math.round(viewport.widthCssPx)),
      Math.max(320, Math.round(viewport.heightCssPx)),
    );
  }

  setTheme(theme: ThemeMaterialPack): void {
    const pal = resolvePalette(theme);
    if (this.app) this.app.renderer.background.color = pal.wainscot;
    this.bank?.setTheme(theme);
    this.puzzleView?.setTheme(theme);
    this.boutiqueView?.setTheme(theme);
  }

  renderFrame(viewModel: AppViewModel, dtSec: number, nowSec: number): void {
    if (!this.app || !this.boutiqueView || !this.puzzleView || !this.particles) return;

    // Respect exact Hit-Stop freeze frames (32ms normal / 24ms Flambé)
    if (this.hitStopRemainSec > 0) {
      this.hitStopRemainSec = Math.max(0, this.hitStopRemainSec - dtSec);
      this.app.render();
      return;
    }

    const vp = viewModel.viewport;
    if (
      !this.lastViewport ||
      this.lastViewport.widthCssPx !== vp.widthCssPx ||
      this.lastViewport.heightCssPx !== vp.heightCssPx
    ) {
      this.resize(vp);
    }

    if (viewModel.mode === "SALON") {
      this.puzzleView.root.visible = false;
      this.boutiqueView.root.visible = true;
      this.boutiqueView.root.mask = null;
      this.triptychMask.clear();
      this.boutiqueView.render(
        { x: 0, y: 0, width: vp.widthCssPx, height: vp.heightCssPx },
        viewModel.boutique,
        dtSec,
        false,
      );
    } else if (viewModel.puzzle) {
      this.puzzleView.root.visible = true;
      this.puzzleView.render(vp, viewModel.puzzle, dtSec, nowSec);

      // Desktop Triptych: live miniature Parisian salon in left wing!
      if (vp.triptychLeftSalonRect && vp.triptychLeftSalonRect.width > 120) {
        const lr = vp.triptychLeftSalonRect;
        this.boutiqueView.root.visible = true;
        this.triptychMask.clear();
        this.triptychMask.roundRect(lr.x, lr.y, lr.width, lr.height, 14).fill({ color: 0xffffff });
        this.boutiqueView.root.mask = this.triptychMask;
        this.boutiqueView.render(lr, viewModel.boutique, dtSec, true);
      } else {
        this.boutiqueView.root.visible = false;
        this.boutiqueView.root.mask = null;
        this.triptychMask.clear();
      }
    }

    this.particles.update(dtSec);
    this.app.render();
  }

  triggerBlockedTapFeedback(blockedTileUid: number, upperBlockerUids: readonly number[]): void {
    this.puzzleView?.triggerBlockedFeedback(blockedTileUid, upperBlockerUids);
  }

  triggerHitStop(durationMs: number): void {
    this.hitStopRemainSec = Math.max(this.hitStopRemainSec, durationMs / 1000);
  }

  triggerTripletClearBurst(
    pastryId: PastryId,
    slotIndices: readonly [number, number, number],
    isGoldenReserve: boolean,
  ): void {
    this.puzzleView?.triggerTripletClearBurst(pastryId, slotIndices, isGoldenReserve);
  }

  triggerStationUpgradeVfx(
    stationId: StationId,
    _newRank: StationRank,
    _isRankEvolution: boolean,
  ): void {
    this.boutiqueView?.triggerStationCelebration(stationId);
  }

  triggerShelvingArcVfx(
    items: readonly {
      readonly pastryId: PastryId;
      readonly stationId: StationId;
      readonly qty: number;
    }[],
  ): void {
    for (const item of items.slice(0, 4)) {
      this.boutiqueView?.triggerStationCelebration(item.stationId);
    }
  }

  triggerZoneExpandVfx(_zone: 1 | 2, stationIds: readonly StationId[]): void {
    const first = stationIds[0];
    if (first !== undefined) this.boutiqueView?.triggerStationCelebration(first);
  }

  focusSalonStation(stationId: StationId | null): void {
    this.boutiqueView?.focusStation(stationId);
  }

  resetSalonCamera(): void {
    this.boutiqueView?.resetCamera();
  }

  destroy(): void {
    this.puzzleView?.destroy();
    this.boutiqueView?.destroy();
    this.bank?.destroy();
    this.app?.destroy(false);
    this.app = null;
  }
}
