/**
 * Belle Époque Diegetic HUD Builders (Salon Top Bar & Dock + Puzzle Split-Flap Rail,
 * Desktop Triptych Wings & Chef's 5-Utensil Linen Rack).
 */
import { CHEF_UTENSIL_IDS, type AppViewModel } from "../contracts/types";
import {
  BRASS_CRANK_RESTART,
  BRASS_LEVER_BACK,
  GOLD_COIN,
  HAND_BELL,
  MANOMETER,
  POCKET_WATCH,
  SERVICE_BELL,
  UTENSIL_ART,
  UTENSIL_COPY,
  VANILLA_POD,
  guildRosette,
  keyGlyph,
} from "./art/ornaments";
import { pastryMedallion } from "./art/pastry-medallion";
import { act, esc, formatCoins } from "./dom";
import { triptychWingWidths } from "./layout-metrics";

export function renderTopRail(vm: AppViewModel): string {
  const { save, pendingRegisterCoins, totalStockedItems, nextBoutiqueLevelExp } = vm.boutique;

  if (vm.mode === "PUZZLE" && vm.puzzle) {
    const p = vm.puzzle;
    const flambeBadge = p.flambe.active
      ? `<span class="pz-enamel-plate is-accent">FLAMBÉ ${p.flambe.remainSec.toFixed(1)}s · ×${p.flambe.comboCount}</span>`
      : p.flambe.comboCount >= 2
        ? `<span class="pz-enamel-plate">连消 ×${p.flambe.comboCount}</span>`
        : "";

    return `
      <div class="pz-rail-group">
        <button class="pz-brass-round-btn" title="返回沙龙" ${act({ type: "PUZZLE_RETURN_SALON" })}>${BRASS_LEVER_BACK}</button>
        <div class="pz-split-flap" aria-label="剩余甜品牌数">
          <span class="pz-flap-sub">余牌</span>
          <span class="pz-flap-num">${String(p.remainingTiles).padStart(2, "0")}</span>
          <span class="pz-flap-sub">/ ${p.totalTiles}</span>
        </div>
      </div>

      <div class="pz-parchment-title">
        <strong>第 ${p.stageNumber} 关 · ${esc(p.topologyTitleZh)}</strong>
        <span>${p.isCriticRushClimax ? "美食家品鉴高潮局 · 金箔双倍" : "法式大理石案板 · 零道具可解"}</span>
      </div>

      <div class="pz-rail-group">
        ${flambeBadge}
        <button class="pz-brass-round-btn" title="重新摆盘" ${act({ type: "PUZZLE_RESTART_STAGE" })}>${BRASS_CRANK_RESTART}</button>
        <button class="pz-brass-round-btn" title="留声机设置" ${act({
          type: "OPEN_MODAL",
          modal: { kind: "gramophone_settings", debugEnabled: vm.debugEnabled },
        })}>${POCKET_WATCH}</button>
      </div>
    `;
  }

  // SALON MODE TOP REGISTER RAIL
  const expRatio = Math.min(1, save.boutiqueExp / Math.max(1, nextBoutiqueLevelExp));
  const stockBadge =
    totalStockedItems === 0
      ? `<button class="pz-enamel-plate is-alert" ${act({
          type: "OPEN_MODAL",
          modal: { kind: "folio", tab: "vitrine_stock" },
        })}>橱窗空置 · 速去备货</button>`
      : `<button class="pz-enamel-plate" ${act({
          type: "OPEN_MODAL",
          modal: { kind: "folio", tab: "vitrine_stock" },
        })}>橱窗现货 ${totalStockedItems}</button>`;

  const registerPill =
    pendingRegisterCoins > 0
      ? `<button class="pz-enamel-plate is-accent" ${act({ type: "COLLECT_CASH_REGISTER" })}>${GOLD_COIN} 收银 +¥${formatCoins(
          pendingRegisterCoins,
        )}</button>`
      : "";

  return `
    <div class="pz-rail-group">
      <button class="pz-guild-rosette" title="沙龙等级" ${act({
        type: "OPEN_MODAL",
        modal: { kind: "folio", tab: "atelier_ranks" },
      })}>${guildRosette(save.boutiqueLevel, expRatio)}</button>
      <div class="pz-enamel-plate">${GOLD_COIN}<span class="pz-odometer">¥${formatCoins(save.coins)}</span></div>
      <div class="pz-enamel-plate">${VANILLA_POD}<span class="pz-odometer">${save.vanillaBeans}</span></div>
      ${registerPill}
    </div>

    <div class="pz-rail-group">
      ${stockBadge}
      <button class="pz-brass-round-btn" title="留声机设置" ${act({
        type: "OPEN_MODAL",
        modal: { kind: "gramophone_settings", debugEnabled: vm.debugEnabled },
      })}>${POCKET_WATCH}</button>
    </div>
  `;
}

export function renderTriptychWings(vm: AppViewModel): string {
  if (vm.mode !== "PUZZLE" || !vm.puzzle || vm.viewport.layoutMode !== "DESKTOP_TRIPTYCH") {
    return "";
  }
  const wings = triptychWingWidths(vm.viewport.widthCssPx);
  const { save, totalStockedItems, pendingRegisterCoins } = vm.boutique;
  const p = vm.puzzle;
  const needleDeg = Math.round(-120 + Math.min(1, p.flambe.gaugePressure) * 240);

  const ticketsHtml = save.activeOrderTickets
    .slice(0, 2)
    .map((tk) => {
      const items = tk.requestedPastries
        .map((req) => {
          const def = vm.catalogue.pastriesById[req.pastryId];
          return def ? `${pastryMedallion(def, 26)} <span>×${req.neededQty}</span>` : "";
        })
        .join("");
      return `
        <div class="pz-ticket-slip">
          <strong>${esc(tk.titleZh)}</strong>
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">${items}</div>
          <div style="margin-top:4px;color:#7A5322;font-weight:700">赏金 ¥${tk.rewardCoins} · 香草豆 +${tk.rewardVanillaBeans}</div>
        </div>
      `;
    })
    .join("");

  return `
    <aside class="pz-wing pz-wing-left pz-wing-left-transparent" style="width:${wings.left}px">
      <div class="pz-wing-header">
        <span>巴黎实时沙龙客流</span>
        <span>${totalStockedItems > 0 ? `橱窗 ${totalStockedItems} 件` : "空架 ¥0"}</span>
      </div>
      <div class="pz-salon-peephole-spacer"></div>
      <div class="pz-wing-footer" style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding-top:4px">
        <span style="font-size:12px">待结收银：¥${formatCoins(pendingRegisterCoins)}</span>
        <button class="pz-action-btn" ${act({ type: "PUZZLE_RETURN_SALON" })}>回沙龙上架</button>
      </div>
    </aside>

    <aside class="pz-wing pz-wing-right" style="width:${wings.right}px">
      <div class="pz-wing-header">
        <span>火焰焦糖压力表 · 收银台</span>
        <span class="pz-odometer">¥${formatCoins(save.coins)}</span>
      </div>
      <div class="pz-manometer-card">
        <div class="pz-manometer-dial">
          ${MANOMETER}
          <div class="pz-manometer-needle" style="--needle-deg:${needleDeg}deg"></div>
        </div>
        <div style="font-size:12px;line-height:1.45">
          <strong style="font-family:var(--pz-font-display);font-size:13.5px;color:${
            p.flambe.active ? "#C93B4E" : "#2B1A12"
          }">${p.flambe.active ? "FLAMBÉ 3400K 高潮中!" : "焦糖炉压蓄能"}</strong>
          <div>当前连消：<b>×${p.flambe.comboCount}</b>（5连点燃）</div>
          <div style="color:#785B45">高潮产出 1.5× 金箔鲜烤并自动融化脆糖壳</div>
        </div>
      </div>

      <div class="pz-wing-header" style="margin-top:4px">
        <span>黄铜挂单急单栏</span>
        <button class="pz-action-btn is-secondary" style="padding:3px 8px;font-size:11px" ${act({
          type: "OPEN_MODAL",
          modal: { kind: "ticket_wheel" },
        })}>全部急单</button>
      </div>
      <div style="display:flex;flex-direction:column;gap:8px;overflow-y:auto">
        ${ticketsHtml}
      </div>
    </aside>
  `;
}

export function renderBottomDock(vm: AppViewModel): string {
  const { save } = vm.boutique;

  if (vm.mode === "PUZZLE" && vm.puzzle) {
    const p = vm.puzzle;
    const buttons = CHEF_UTENSIL_IDS.map((u) => {
      const av = p.utensils[u];
      const copy = UTENSIL_COPY[u];
      const badge = !av.unlocked
        ? `<span class="pz-wax-pip">Lv.${av.unlockStage}</span>`
        : av.freeTrialActive
          ? `<span class="pz-wax-pip is-gold">试</span>`
          : `<span class="pz-wax-pip">${av.count}</span>`;
      return `
        <button class="pz-dock-btn" ${!av.usable ? "disabled" : ""} title="${esc(
          av.disabledReason ?? copy.nameFr,
        )}" ${act({ type: "USE_UTENSIL", utensil: u })}>
          ${badge}
          ${UTENSIL_ART[u]}
          <span class="pz-btn-label">${esc(copy.nameZh)}</span>
          <span class="pz-btn-sub">${esc(copy.verbZh)}</span>
        </button>
      `;
    }).join("");

    return `<div class="pz-bottom-dock">${buttons}</div>`;
  }

  // SALON MODE BOTTOM DOCK
  const pantryTotal = Object.values(save.pastries).reduce(
    (s, e) => s + e.pantryNormalCount + e.pantryGoldenCount,
    0,
  );
  const claimableCount =
    Object.values(save.pastries).filter((e) => e.unlocked && !e.compendiumRewardClaimed).length +
    save.discoveredPatrons.filter((id) => !save.claimedPatronRewards.includes(id)).length +
    save.unlockedPostcards.filter((id) => !save.claimedPostcardRewards.includes(id)).length;

  return `
    <div class="pz-bottom-dock is-salon-dock">
      <button class="pz-dock-btn" ${act({
        type: "OPEN_MODAL",
        modal: { kind: "folio", tab: "vitrine_stock" },
      })}>
        ${pantryTotal > 0 ? `<span class="pz-wax-pip is-gold">${pantryTotal}</span>` : ""}
        ${keyGlyph("vitrine")}
        <span class="pz-btn-label">备餐上架</span>
      </button>

      <button class="pz-dock-btn" ${act({
        type: "OPEN_MODAL",
        modal: { kind: "folio", tab: "atelier_ranks" },
      })}>
        ${keyGlyph("atelier")}
        <span class="pz-btn-label">24座工位</span>
      </button>

      <button class="pz-service-bell-cta" ${act({ type: "BELL_START_STAGE" })}>
        <span style="width:28px;height:24px;display:inline-block">${SERVICE_BELL}</span>
        <strong>开启第 ${save.currentStage} 关</strong>
        <span>三消烘焙补货 · 100% 可解</span>
      </button>

      <button class="pz-dock-btn" ${act({
        type: "OPEN_MODAL",
        modal: { kind: "ticket_wheel" },
      })}>
        <span class="pz-wax-pip">${save.activeOrderTickets.length}</span>
        ${keyGlyph("tickets")}
        <span class="pz-btn-label">黄铜急单</span>
      </button>

      <button class="pz-dock-btn" ${act({
        type: "OPEN_MODAL",
        modal: { kind: "folio", tab: "recipes" },
      })}>
        ${claimableCount > 0 ? `<span class="pz-wax-pip">${claimableCount}</span>` : ""}
        ${keyGlyph("recipes")}
        <span class="pz-btn-label">火漆手账</span>
      </button>

      <button class="pz-dock-btn" title="摇铃迎客" ${act({ type: "SUMMON_PATRON_BELL" })}>
        ${HAND_BELL}
        <span class="pz-btn-label">摇铃迎客</span>
      </button>
    </div>
  `;
}
