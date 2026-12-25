/**
 * Belle Époque Diegetic Craft UI (`IDiegeticUI`)
 * Zero per-frame DOM churn via `SignatureSlot` diffing + single delegated listener.
 */
import type {
  AppViewModel,
  IDiegeticUI,
  ThemeMaterialPack,
  UIAction,
} from "../contracts/types";
import { SVG_DEFS_MARKUP } from "./art/svg-defs";
import { SignatureSlot, el, esc, parseAction, setStyleVar, toggleClass } from "./dom";
import { renderBottomDock, renderTopRail, renderTriptychWings } from "./hud";
import { renderModal } from "./modals";

export class DiegeticUI implements IDiegeticUI {
  private root: HTMLElement | null = null;
  private dispatch: ((action: UIAction) => void) | null = null;
  private topRailSlot: SignatureSlot | null = null;
  private wingsSlot: SignatureSlot | null = null;
  private dockSlot: SignatureSlot | null = null;
  private modalSlot: SignatureSlot | null = null;
  private toastSlot: SignatureSlot | null = null;
  private holdTimer: ReturnType<typeof setTimeout> | null = null;

  private readonly onClick = (e: MouseEvent): void => {
    const target = (e.target as HTMLElement | null)?.closest<HTMLElement>("[data-act]");
    if (!target || target.hasAttribute("disabled")) return;
    const action = parseAction(target.dataset.act);
    if (action) this.dispatch?.(action);
  };

  private readonly onPointerDown = (e: PointerEvent): void => {
    const target = (e.target as HTMLElement | null)?.closest<HTMLElement>("[data-hold-act]");
    if (!target) return;
    const action = parseAction(target.dataset.holdAct);
    if (!action) return;
    this.clearHold();
    this.holdTimer = setTimeout(() => {
      this.holdTimer = null;
      this.dispatch?.(action);
    }, 800);
  };

  private readonly clearHold = (): void => {
    if (this.holdTimer !== null) {
      clearTimeout(this.holdTimer);
      this.holdTimer = null;
    }
  };

  mount(root: HTMLElement, dispatch: (action: UIAction) => void): void {
    this.root = root;
    this.dispatch = dispatch;
    root.innerHTML = SVG_DEFS_MARKUP;

    const topRail = el("header", "pz-top-rail");
    const wings = el("div", "pz-wings-host");
    const dock = el("nav", "pz-dock-host");
    const modal = el("div", "pz-modal-host");
    const toast = el("div", "pz-toast-host");

    root.append(topRail, wings, dock, modal, toast);
    this.topRailSlot = new SignatureSlot(topRail);
    this.wingsSlot = new SignatureSlot(wings);
    this.dockSlot = new SignatureSlot(dock);
    this.modalSlot = new SignatureSlot(modal);
    this.toastSlot = new SignatureSlot(toast);

    root.addEventListener("click", this.onClick);
    root.addEventListener("pointerdown", this.onPointerDown);
    window.addEventListener("pointerup", this.clearHold);
    window.addEventListener("pointercancel", this.clearHold);
  }

  setTheme(theme: ThemeMaterialPack): void {
    const doc = document.documentElement;
    const p = theme.palette;
    setStyleVar(doc, "--pz-surface", p.surfacePrimary);
    setStyleVar(doc, "--pz-surface-2", p.surfaceSecondary);
    setStyleVar(doc, "--pz-celadon", p.salonBoiserie);
    setStyleVar(doc, "--pz-wainscot", p.salonWainscot);
    setStyleVar(doc, "--pz-rose", p.mendlRose);
    setStyleVar(doc, "--pz-brass", p.burnishedBrass);
    setStyleVar(doc, "--pz-foil", p.specularGoldFoil);
    setStyleVar(doc, "--pz-ink", p.espressoInk);
    setStyleVar(doc, "--pz-shadow", p.umberShadow);
    setStyleVar(doc, "--pz-coulis", p.dangerCoulis);
    setStyleVar(doc, "--pz-amber", p.caramelAmber);
    setStyleVar(doc, "--pz-flambe", p.flambeCandlelight);
    setStyleVar(doc, "--pz-font-display", theme.typography.displaySerif);
    setStyleVar(doc, "--pz-font-mono", theme.typography.counterTabular);
    setStyleVar(doc, "--pz-font-body", theme.typography.bodySans);
  }

  update(vm: AppViewModel): void {
    if (!this.root || !this.topRailSlot || !this.wingsSlot || !this.dockSlot || !this.modalSlot || !this.toastSlot) {
      return;
    }
    const isDesktop = vm.viewport.layoutMode === "DESKTOP_TRIPTYCH";
    toggleClass(this.root, "pz-desktop", isDesktop);
    toggleClass(this.root, "pz-mobile", !isDesktop);

    const { save, pendingRegisterCoins, totalStockedItems } = vm.boutique;
    const p = vm.puzzle;

    const topSig =
      vm.mode === "PUZZLE" && p
        ? `P|${p.stageNumber}|${p.remainingTiles}|${p.flambe.active ? 1 : 0}|${p.flambe.comboCount}|${Math.floor(p.flambe.remainSec * 5)}`
        : `S|${save.boutiqueLevel}|${save.boutiqueExp}|${save.coins}|${save.vanillaBeans}|${pendingRegisterCoins}|${totalStockedItems}`;
    this.topRailSlot.render(topSig, () => renderTopRail(vm));

    const wingsSig =
      vm.mode === "PUZZLE" && p && isDesktop
        ? `W|${vm.viewport.widthCssPx}|${save.coins}|${pendingRegisterCoins}|${totalStockedItems}|${p.flambe.active ? 1 : 0}|${p.flambe.comboCount}|${Math.round(p.flambe.gaugePressure * 20)}|${save.activeOrderTickets.map((t) => t.ticketId).join(",")}`
        : "W_NONE";
    this.wingsSlot.render(wingsSig, () => renderTriptychWings(vm));

    const dockSig =
      vm.mode === "PUZZLE" && p
        ? `DP|${p.stageNumber}|${JSON.stringify(p.utensils)}`
        : `DS|${save.currentStage}|${save.completedOrderCount}|${save.activeOrderTickets.length}|${save.discoveredPatrons.length}|${save.claimedPatronRewards.length}|${save.unlockedPostcards.length}|${save.claimedPostcardRewards.length}|${Object.values(save.pastries).reduce((a, b) => a + b.pantryNormalCount + b.pantryGoldenCount + (b.unlocked && !b.compendiumRewardClaimed ? 1000 : 0), 0)}`;
    this.dockSlot.render(dockSig, () => renderBottomDock(vm));

    const modalSig = vm.modal
      ? `M|${JSON.stringify(vm.modal)}|${save.coins}|${save.vanillaBeans}|${save.boutiqueLevel}|${save.zone1Unlocked ? 1 : 0}|${save.zone2Unlocked ? 1 : 0}|${save.settings.activeThemeId}|${save.settings.muted ? 1 : 0}|${save.settings.pairGlintHintEnabled ? 1 : 0}|${save.completedOrderCount}|${save.claimedPatronRewards.length}|${save.claimedPostcardRewards.length}|${JSON.stringify(save.stations)}|${Object.values(save.pastries).reduce((a, b) => a + b.pantryNormalCount + b.vitrineNormalCount + (b.compendiumRewardClaimed ? 1 : 0), 0)}`
      : "M_NONE";
    this.modalSlot.render(modalSig, () => renderModal(vm));

    const toastSig = vm.toastBannerText ?? "";
    this.toastSlot.render(toastSig, () =>
      vm.toastBannerText ? `<div class="pz-toast">${esc(vm.toastBannerText)}</div>` : "",
    );
  }

  destroy(): void {
    this.clearHold();
    if (this.root) {
      this.root.removeEventListener("click", this.onClick);
      this.root.removeEventListener("pointerdown", this.onPointerDown);
      this.root.innerHTML = "";
    }
    window.removeEventListener("pointerup", this.clearHold);
    window.removeEventListener("pointercancel", this.clearHold);
    this.root = null;
    this.dispatch = null;
  }
}
