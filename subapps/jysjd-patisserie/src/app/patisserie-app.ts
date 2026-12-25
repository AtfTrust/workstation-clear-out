/**
 * Main Application Controller (`PatisserieApp`) — connects Core Store/Sim/Puzzle,
 * PixiJS v8 Stage Renderer, WebAudio ASMR Foley Engine, and Diegetic Craft UI.
 */
import { PatisserieAudioEngine } from "../audio/patisserie-audio-engine";
import { PATISSERIE_CATALOGUE } from "../configs";
import type {
  ActiveModalState,
  ActiveScreenMode,
  AppViewModel,
  ChefUtensilId,
  GeneratedAssetManifest,
  PastryId,
  PatisserieSaveV7,
  PrebakedLevelsManifest,
  StageSpec,
  UIAction,
  ViewportMetrics,
} from "../contracts/types";
import {
  BoutiqueSim,
  PuzzleSession,
  applyStageVictory,
  applyUtensil,
  checkChapterGate,
  claimAllFolioRewards,
  claimPatronReward,
  claimPostcardReward,
  claimRecipeReward,
  consumeVitrinePastry,
  craftStageSpec,
  createInitialSaveV7,
  dayKeyFromMs,
  deliverVitrineTicket,
  equipStationVisualRank,
  loadSaveV7,
  persistSaveV7,
  rescuePlatter,
  shelveAllPantry,
  shelvePastry,
  unlockBoutiqueZone,
  updateSettings,
  upgradeStation,
  utensilAvailability,
} from "../core";
import { PatisserieStageRenderer } from "../stage/patisserie-stage-renderer";
import { setPastryAtlas } from "../ui/art/pastry-medallion";
import { DiegeticUI } from "../ui/diegetic-ui";
import { computeViewportMetrics, readSafeAreaInsets } from "../ui/layout-metrics";

export class PatisserieApp {
  private readonly catalogue = PATISSERIE_CATALOGUE;
  private readonly audio = new PatisserieAudioEngine();
  private readonly stage = new PatisserieStageRenderer();
  private readonly ui = new DiegeticUI();
  private readonly boutiqueSim = new BoutiqueSim(this.catalogue);

  private save: PatisserieSaveV7;
  private prebakedLevels: PrebakedLevelsManifest | null = null;
  private mode: ActiveScreenMode = "SALON";
  private puzzle: PuzzleSession | null = null;
  private modal: ActiveModalState | null = null;
  private viewport: ViewportMetrics;
  private toastText: string | null = null;
  private toastRemainSec = 0;
  private readonly debugEnabled: boolean;
  private rafId = 0;
  private lastFrameMs = 0;
  private saveDirty = false;
  private saveFlushTimer = 0;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly uiRoot: HTMLElement,
    private readonly assets: GeneratedAssetManifest,
    levels: PrebakedLevelsManifest | null,
  ) {
    this.prebakedLevels = levels;
    this.debugEnabled =
      typeof window !== "undefined" &&
      new URLSearchParams(window.location.search).get("debug") === "1";
    this.save = loadSaveV7(window.localStorage, this.catalogue);
    this.viewport = computeViewportMetrics(
      window.innerWidth,
      window.innerHeight,
      window.devicePixelRatio || 1,
      this.mode,
      readSafeAreaInsets(),
    );
  }

  async start(): Promise<void> {
    setPastryAtlas(this.assets);
    const theme = this.catalogue.themes[this.save.settings.activeThemeId] ?? this.catalogue.themes.belle_epoque;

    await this.stage.init(this.canvas, theme, this.catalogue, this.assets, {
      onPuzzleTilePick: (uid) => this.handleTilePick(uid),
      onPuzzleTileHover: () => undefined,
      onSalonStationTap: (stationId) => {
        void this.audio.unlock();
        this.audio.playFoley("odometer_tick");
        this.boutiqueSim.setFocusedStation(stationId);
        this.modal = { kind: "folio", tab: "atelier_ranks", focusStationId: stationId };
        this.audio.setModalDucking(true);
      },
      onSalonPatronTap: () => {
        void this.audio.unlock();
        this.audio.playFoley("brass_service_bell", { intensity: 0.65 });
        this.showToast("食客正在欣赏巴黎甜品橱窗！");
      },
      onSalonZonePlaqueTap: (zone) => {
        void this.audio.unlock();
        this.dispatch({ type: "UNLOCK_BOUTIQUE_ZONE", zone });
      },
      onSalonCashRegisterTap: () => {
        void this.audio.unlock();
        this.dispatch({ type: "COLLECT_CASH_REGISTER" });
      },
    });

    this.ui.mount(this.uiRoot, (action) => this.dispatch(action));
    this.ui.setTheme(theme);
    this.audio.setMix(this.save.settings);
    this.audio.syncSalonAmbience(true);

    // Seed initial live patrons so salon feels alive on first paint
    const cbs = this.simCallbacks();
    this.boutiqueSim.summonPatron(this.save, cbs);
    this.boutiqueSim.summonPatron(this.save, cbs);

    window.addEventListener("resize", this.onResize);
    window.addEventListener(
      "pointerdown",
      () => {
        void this.audio.unlock();
      },
      { passive: true },
    );

    this.lastFrameMs = performance.now();
    this.rafId = requestAnimationFrame(this.frame);
  }

  private readonly onResize = (): void => {
    this.viewport = computeViewportMetrics(
      window.innerWidth,
      window.innerHeight,
      window.devicePixelRatio || 1,
      this.mode,
      readSafeAreaInsets(),
    );
    this.stage.resize(this.viewport);
  };

  private showToast(msg: string): void {
    this.toastText = msg;
    this.toastRemainSec = 2.4;
  }

  private commitSave(next: PatisserieSaveV7, immediate = false): void {
    this.save = next;
    this.saveDirty = true;
    if (immediate) {
      this.save = persistSaveV7(window.localStorage, this.save);
      this.saveDirty = false;
      this.saveFlushTimer = 0;
    }
  }

  private simCallbacks() {
    return {
      consumeVitrineItem: (stationId: number, preferGolden: boolean) => {
        const res = consumeVitrinePastry(this.save, this.catalogue, stationId, preferGolden);
        if (res.sale) this.commitSave(res.save);
        return res.sale;
      },
      onCheckoutDeposited: () => {
        this.audio.playFoley("cash_register_ratchet", { intensity: 0.55 });
      },
      onPatronDiscovered: (patronId: string) => {
        if (!this.save.discoveredPatrons.includes(patronId)) {
          this.commitSave({
            ...this.save,
            discoveredPatrons: [...this.save.discoveredPatrons, patronId],
          });
          const pat = this.catalogue.patronsById[patronId];
          if (pat) this.showToast(`新食客光临：${pat.nameZh}！手账可领赏金`);
        }
      },
    };
  }

  private resolveStageSpec(stageNumber: number): StageSpec {
    const pre = this.prebakedLevels?.stages.find((s) => s.stageNumber === stageNumber);
    if (pre) return pre;
    const unlockedIds = this.catalogue.pastries
      .filter((p) => this.save.pastries[p.id]?.unlocked)
      .map((p) => p.id);
    return craftStageSpec(stageNumber, this.catalogue, unlockedIds);
  }

  private startPuzzleStage(stageNumber: number, specialOrderTicketId: string | null = null): void {
    const spec = this.resolveStageSpec(stageNumber);
    const perSaucerCapacity = 3 + this.save.coolingSaucerTier;
    this.puzzle = new PuzzleSession(spec, {
      perSaucerCapacity,
      specialOrderTicketId,
      pairGlintHintEnabled: this.save.settings.pairGlintHintEnabled,
      seenObstacleGuides: this.save.seenObstacleGuides,
    });
    this.mode = "PUZZLE";
    this.modal = null;
    this.audio.setModalDucking(false);
    this.onResize();
    this.audio.playFoley("brass_service_bell");
  }

  private handleTilePick(tileUid: number): void {
    void this.audio.unlock();
    if (!this.puzzle || this.modal) return;
    this.puzzle.pickTile(tileUid);
    this.processPuzzleEvents();
  }

  private processPuzzleEvents(): void {
    if (!this.puzzle) return;
    const events = this.puzzle.drainEvents();
    for (const ev of events) {
      switch (ev.type) {
        case "pick":
          this.audio.playFoley("crust_crackle_pick");
          break;
        case "blocked":
          this.audio.playFoley("blocked_thud");
          this.stage.triggerBlockedTapFeedback(ev.uid, ev.upperBlockerUids);
          break;
        case "land":
          this.audio.playFoley("porcelain_land");
          break;
        case "hitstop":
          this.stage.triggerHitStop(ev.ms);
          break;
        case "triplet":
          this.audio.playFoley("crust_crackle_match");
          this.audio.playFoley("celesta_combo", { comboStep: ev.comboStep });
          this.stage.triggerTripletClearBurst(ev.pastryId, ev.slotIndices, ev.golden);
          break;
        case "flambe_ignite":
          this.audio.playFoley("flambe_ignite");
          this.audio.setFlambeIntensity(1);
          this.showToast("FLAMBÉ 3400K 火焰焦糖高潮！金箔鲜烤 1.5×");
          break;
        case "flambe_end":
          this.audio.setFlambeIntensity(0);
          break;
        case "board": {
          const d = ev.event.detail;
          if (d === "shell_crack") this.audio.playFoley("sugar_shell_crack");
          else if (d === "shell_shatter") this.audio.playFoley("sugar_shell_shatter");
          else if (d === "cloche_lift") this.audio.playFoley("cloche_lift_steam");
          else if (d === "veil_puff") this.audio.playFoley("sugar_veil_puff");
          else if (d === "turntable_turn") this.audio.playFoley("turntable_click");
          else if (d === "coffret_open") this.audio.playFoley("coffret_unbox");
          break;
        }
        case "platter_full": {
          const today = dayKeyFromMs(Date.now());
          this.modal = {
            kind: "rescue_cloche",
            stageNumber: this.puzzle.spec.stageNumber,
            dailyGraceAvailable: this.save.lastDailyGraceDayKey !== today,
            spatulaTicketCount: this.save.utensils.silver_spatula ?? 0,
            coinRescueCost: 180 + this.puzzle.rescuesUsed * 90,
          };
          this.audio.setModalDucking(true);
          break;
        }
        case "won": {
          const snap = this.buildPuzzleSnapshot()!;
          const result = applyStageVictory(this.save, this.catalogue, {
            stageNumber: snap.stageNumber,
            specialOrderTicketId: snap.specialOrderTicketId,
            harvestedNormalByPastry: snap.harvestedNormalByPastry,
            harvestedGoldenByPastry: snap.harvestedGoldenByPastry,
            bonusCoinsEarned: snap.bonusCoinsEarned,
            maxCombo: snap.flambe.maxCombo,
          });
          this.commitSave(result.save, true);
          this.audio.playFoley("station_craft_chime");
          this.audio.setFlambeIntensity(0);

          const harvestedMap = new Map<PastryId, { normalQty: number; goldenQty: number }>();
          for (const [k, v] of Object.entries(snap.harvestedNormalByPastry)) {
            const id = Number(k);
            const entry = harvestedMap.get(id) ?? { normalQty: 0, goldenQty: 0 };
            entry.normalQty += v;
            harvestedMap.set(id, entry);
          }
          for (const [k, v] of Object.entries(snap.harvestedGoldenByPastry)) {
            const id = Number(k);
            const entry = harvestedMap.get(id) ?? { normalQty: 0, goldenQty: 0 };
            entry.goldenQty += v;
            harvestedMap.set(id, entry);
          }

          this.modal = {
            kind: "win_ribbon_box",
            stageNumber: snap.stageNumber,
            clearedOrderTitleZh: result.clearedOrderTitleZh,
            harvestedItems: [...harvestedMap.entries()].map(([pastryId, q]) => ({
              pastryId,
              ...q,
            })),
            coinsEarned: result.coinsEarned,
            vanillaBeansEarned: result.vanillaBeansEarned,
            newlyUnlockedPastryId: result.newlyUnlockedPastryId,
            newlyUnlockedPostcardId: result.newlyUnlockedPostcardId,
            grantedUtensil: result.grantedUtensil,
          };
          this.audio.setModalDucking(true);
          break;
        }
      }
    }
  }

  private buildPuzzleSnapshot() {
    if (!this.puzzle) return null;
    const p = this.puzzle;
    return p.snapshot((u: ChefUtensilId) =>
      utensilAvailability(p, u, this.save.utensils[u] ?? 0, this.debugEnabled),
    );
  }

  private dispatch(action: UIAction): void {
    void this.audio.unlock();

    switch (action.type) {
      case "BELL_START_STAGE": {
        const gate = checkChapterGate(this.save, this.catalogue);
        if (gate) {
          this.modal = { kind: "chapter_gate", advisory: gate };
          this.audio.setModalDucking(true);
          return;
        }
        this.startPuzzleStage(this.save.currentStage, null);
        return;
      }
      case "START_RUSH_TICKET": {
        const tk = this.save.activeOrderTickets.find((t) => t.ticketId === action.ticketId);
        if (!tk) return;
        this.startPuzzleStage(tk.rushStageNumber ?? this.save.currentStage, tk.ticketId);
        return;
      }
      case "DELIVER_VITRINE_TICKET": {
        const res = deliverVitrineTicket(this.save, this.catalogue, action.ticketId);
        if (!res.ok) {
          this.audio.playFoley("blocked_thud");
          this.showToast(res.reason ?? "库存不足");
          return;
        }
        this.commitSave(res.save, true);
        this.audio.playFoley("cash_register_ratchet");
        this.showToast("急单礼盒已交付，赏金与主厨器具已入账！");
        return;
      }
      case "PUZZLE_RETURN_SALON":
      case "ABANDON_STAGE_TO_SALON":
      case "WIN_RETURN_TO_STOCK_SALON": {
        this.mode = "SALON";
        this.puzzle = null;
        this.modal =
          action.type === "WIN_RETURN_TO_STOCK_SALON"
            ? { kind: "folio", tab: "vitrine_stock" }
            : null;
        this.audio.setModalDucking(this.modal !== null);
        this.audio.setFlambeIntensity(0);
        this.onResize();
        return;
      }
      case "PUZZLE_RESTART_STAGE": {
        if (!this.puzzle) return;
        this.startPuzzleStage(this.puzzle.spec.stageNumber, this.puzzle.specialOrderTicketId);
        return;
      }
      case "WIN_CONTINUE_NEXT_STAGE": {
        this.startPuzzleStage(this.save.currentStage, null);
        return;
      }
      case "USE_UTENSIL": {
        if (!this.puzzle) return;
        const av = utensilAvailability(
          this.puzzle,
          action.utensil,
          this.save.utensils[action.utensil] ?? 0,
          this.debugEnabled,
        );
        if (!av.usable) {
          this.audio.playFoley("blocked_thud");
          if (av.disabledReason) this.showToast(av.disabledReason);
          return;
        }
        const ok = applyUtensil(this.puzzle, action.utensil);
        if (!ok) {
          this.audio.playFoley("blocked_thud");
          return;
        }
        if (av.freeTrialActive) {
          this.puzzle.freeTrialsUsed.add(action.utensil);
        } else {
          this.commitSave(
            {
              ...this.save,
              utensils: {
                ...this.save.utensils,
                [action.utensil]: Math.max(0, (this.save.utensils[action.utensil] ?? 0) - 1),
              },
            },
            true,
          );
        }
        this.audio.playFoley("utensil_whisk");
        this.processPuzzleEvents();
        return;
      }
      case "RESCUE_PLATTER": {
        if (!this.puzzle) return;
        const today = dayKeyFromMs(Date.now());
        if (action.method === "DAILY_GRACE") {
          if (this.save.lastDailyGraceDayKey === today) return;
          this.commitSave({ ...this.save, lastDailyGraceDayKey: today }, true);
        } else if (action.method === "SPATULA_TICKET") {
          const cnt = this.save.utensils.silver_spatula ?? 0;
          if (cnt <= 0) return;
          this.commitSave(
            { ...this.save, utensils: { ...this.save.utensils, silver_spatula: cnt - 1 } },
            true,
          );
        } else {
          const cost = 180 + this.puzzle.rescuesUsed * 90;
          if (this.save.coins < cost) {
            this.audio.playFoley("blocked_thud");
            this.showToast("金币不足，无法移出继续");
            return;
          }
          this.commitSave({ ...this.save, coins: this.save.coins - cost }, true);
        }
        if (rescuePlatter(this.puzzle)) {
          this.modal = null;
          this.audio.setModalDucking(false);
          this.audio.playFoley("utensil_spatula");
          this.showToast("已将 3 枚甜品移至纯银冷餐碟，继续三消！");
          this.processPuzzleEvents();
        }
        return;
      }
      case "OPEN_MODAL": {
        this.modal = action.modal;
        this.audio.setModalDucking(true);
        this.audio.playFoley("odometer_tick");
        return;
      }
      case "CLOSE_MODAL": {
        this.modal = null;
        this.boutiqueSim.setFocusedStation(null);
        this.audio.setModalDucking(false);
        return;
      }
      case "SWITCH_FOLIO_TAB": {
        this.modal = { kind: "folio", tab: action.tab };
        this.audio.playFoley("odometer_tick");
        return;
      }
      case "SHELVE_PASTRY": {
        const res = shelvePastry(this.save, this.catalogue, action.pastryId);
        if (res.movedQty <= 0) return;
        this.commitSave(res.save, true);
        const def = this.catalogue.pastriesById[action.pastryId]!;
        this.stage.triggerShelvingArcVfx([
          { pastryId: action.pastryId, stationId: def.stationId, qty: res.movedQty },
        ]);
        this.audio.playFoley("porcelain_land");
        this.showToast(`${def.nameZh} ×${res.movedQty} 已陈列至玻璃橱窗！`);
        return;
      }
      case "SHELVE_ALL_PANTRY": {
        const res = shelveAllPantry(this.save, this.catalogue);
        if (res.moved.length === 0) return;
        this.commitSave(res.save, true);
        this.stage.triggerShelvingArcVfx(res.moved);
        this.audio.playFoley("station_craft_chime");
        const total = res.moved.reduce((s, m) => s + m.qty, 0);
        this.showToast(`已一键上架 ${total} 件鲜烤甜品至沙龙橱窗！`);
        return;
      }
      case "UPGRADE_STATION": {
        const res = upgradeStation(this.save, this.catalogue, action.stationId);
        if (!res.ok) {
          this.audio.playFoley("blocked_thud");
          if (res.reason) this.showToast(res.reason);
          return;
        }
        this.commitSave(res.save, true);
        this.stage.triggerStationUpgradeVfx(action.stationId, res.newRank, res.isRankEvolution);
        this.audio.playFoley("station_craft_chime");
        const stDef = this.catalogue.stationsById[action.stationId]!;
        this.showToast(
          res.isRankEvolution
            ? `${stDef.nameZh} 焕新进化至 ${res.newRank} 阶外观！`
            : `${stDef.nameZh} 精修完成！`,
        );
        return;
      }
      case "EQUIP_STATION_VISUAL_RANK": {
        this.commitSave(
          equipStationVisualRank(this.save, action.stationId, action.visualRank),
          true,
        );
        this.audio.playFoley("odometer_tick");
        return;
      }
      case "UNLOCK_BOUTIQUE_ZONE": {
        const res = unlockBoutiqueZone(this.save, this.catalogue, action.zone);
        if (!res.ok) {
          this.audio.playFoley("blocked_thud");
          if (res.reason) this.showToast(res.reason);
          return;
        }
        this.commitSave(res.save, true);
        const z = this.catalogue.zones.find((zd) => zd.zone === action.zone)!;
        this.stage.triggerZoneExpandVfx(action.zone, z.stationIds);
        this.audio.playFoley("postcard_chime");
        this.showToast(`恭喜扩建「${z.nameZh}」！冷餐碟容量同步提升！`);
        return;
      }
      case "COLLECT_CASH_REGISTER": {
        const coins = this.boutiqueSim.collectCashRegister();
        if (coins <= 0) {
          this.showToast("收银台暂无待结货款，保持橱窗有货即可自动进账！");
          return;
        }
        this.commitSave(
          {
            ...this.save,
            coins: this.save.coins + coins,
            totalVitrineSalesCoins: this.save.totalVitrineSalesCoins + coins,
            totalCheckouts: this.save.totalCheckouts + 1,
          },
          true,
        );
        this.audio.playFoley("cash_register_ratchet");
        this.showToast(`黄铜收银机结账入库 +¥${coins}！`);
        return;
      }
      case "SUMMON_PATRON_BELL": {
        const ok = this.boutiqueSim.summonPatron(this.save, this.simCallbacks());
        this.audio.playFoley("brass_service_bell");
        this.showToast(ok ? "叮铃！新食客闻香推门光临沙龙！" : "沙龙内座无虚席，正在热闹营业！");
        return;
      }
      case "CLAIM_RECIPE_REWARD": {
        this.commitSave(claimRecipeReward(this.save, this.catalogue, action.pastryId), true);
        this.audio.playFoley("postcard_chime");
        return;
      }
      case "CLAIM_PATRON_REWARD": {
        this.commitSave(claimPatronReward(this.save, this.catalogue, action.patronId), true);
        this.audio.playFoley("postcard_chime");
        return;
      }
      case "CLAIM_POSTCARD_REWARD": {
        this.commitSave(claimPostcardReward(this.save, this.catalogue, action.postcardId), true);
        this.audio.playFoley("postcard_chime");
        return;
      }
      case "CLAIM_ALL_FOLIO_REWARDS": {
        this.commitSave(claimAllFolioRewards(this.save, this.catalogue), true);
        this.audio.playFoley("station_craft_chime");
        this.showToast("手账全部待领赏金已一键收入囊中！");
        return;
      }
      case "UPDATE_SETTINGS": {
        const next = updateSettings(this.save, action.patch);
        this.commitSave(next, true);
        this.audio.setMix(next.settings);
        if (action.patch.activeThemeId) {
          const theme = this.catalogue.themes[action.patch.activeThemeId];
          this.stage.setTheme(theme);
          this.ui.setTheme(theme);
          this.showToast(`台面主题已切换为「${theme.nameZh}」`);
        }
        return;
      }
      case "RESET_FRESH_GRAND_OPENING": {
        const fresh = createInitialSaveV7(this.catalogue);
        this.commitSave(fresh, true);
        this.mode = "SALON";
        this.puzzle = null;
        this.modal = null;
        this.audio.setModalDucking(false);
        this.showToast("已焕新重启巴黎甜品沙龙！");
        return;
      }
      case "DEBUG_GRANT_RESOURCES": {
        if (!this.debugEnabled) return;
        this.commitSave(
          {
            ...this.save,
            coins: this.save.coins + 5000,
            vanillaBeans: this.save.vanillaBeans + 20,
            boutiqueLevel: Math.max(this.save.boutiqueLevel, 6),
            utensils: {
              pastry_tongs: (this.save.utensils.pastry_tongs ?? 0) + 5,
              silver_spatula: (this.save.utensils.silver_spatula ?? 0) + 5,
              golden_whisk: (this.save.utensils.golden_whisk ?? 0) + 5,
              piping_torch: (this.save.utensils.piping_torch ?? 0) + 5,
              sidecar_saucer: (this.save.utensils.sidecar_saucer ?? 0) + 5,
            },
          },
          true,
        );
        this.showToast("[DEBUG] 已发放 ¥5,000、Lv.6 与全器具 +5");
        return;
      }
      case "DEBUG_JUMP_STAGE": {
        if (!this.debugEnabled) return;
        this.startPuzzleStage(action.stageNumber, null);
        return;
      }
    }
  }

  private buildViewModel(): AppViewModel {
    const theme = this.catalogue.themes[this.save.settings.activeThemeId] ?? this.catalogue.themes.belle_epoque;
    const nextLocked = this.catalogue.pastries.find((p) => !this.save.pastries[p.id]?.unlocked);
    const nextUnlockPastry = nextLocked
      ? {
          pastry: nextLocked,
          starsLit: this.save.pastries[nextLocked.id]?.recipeStarsLit ?? 0,
          starsNeeded: nextLocked.starsNeededToUnlock,
          stationUnlocked: (this.save.stations[nextLocked.stationId]?.rank ?? 0) > 0,
          requiredBoutiqueLevel: this.catalogue.stationsById[nextLocked.stationId]?.unlockBoutiqueLevel ?? 0,
        }
      : null;

    return {
      mode: this.mode,
      viewport: this.viewport,
      theme,
      catalogue: this.catalogue,
      boutique: this.boutiqueSim.snapshot(this.save),
      puzzle: this.buildPuzzleSnapshot(),
      modal: this.modal,
      nextUnlockPastry,
      toastBannerText: this.toastText,
      debugEnabled: this.debugEnabled,
    };
  }

  private readonly frame = (nowMs: number): void => {
    const dtSec = Math.min(0.05, Math.max(0.001, (nowMs - this.lastFrameMs) / 1000));
    this.lastFrameMs = nowMs;

    this.boutiqueSim.tick(dtSec, this.save, this.simCallbacks());
    if (this.puzzle && !this.modal) {
      this.puzzle.tick(dtSec);
      this.processPuzzleEvents();
    }

    if (this.toastRemainSec > 0) {
      this.toastRemainSec -= dtSec;
      if (this.toastRemainSec <= 0) this.toastText = null;
    }

    if (this.saveDirty) {
      this.saveFlushTimer += dtSec;
      if (this.saveFlushTimer >= 2.0) {
        this.save = persistSaveV7(window.localStorage, this.save);
        this.saveDirty = false;
        this.saveFlushTimer = 0;
      }
    }

    const vm = this.buildViewModel();
    this.stage.renderFrame(vm, dtSec, nowMs / 1000);
    this.ui.update(vm);

    this.rafId = requestAnimationFrame(this.frame);
  };

  destroy(): void {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener("resize", this.onResize);
    if (this.saveDirty) persistSaveV7(window.localStorage, this.save);
    this.ui.destroy();
    this.stage.destroy();
    this.audio.dispose();
  }
}
