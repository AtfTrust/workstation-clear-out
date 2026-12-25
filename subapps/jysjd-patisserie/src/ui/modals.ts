/**
 * Wax-Sealed Linen Folio Modals (120Hz Inertial Scroll):
 * - Folio Ledger (5 tabs: Vitrine Stock, 24 Stations Atelier, 60 Recipes, 16 Patrons, 24 Postcards)
 * - Brass Ticket Wheel (Vitrine Batch + Catering Rush)
 * - Mendl Ribbon Box Victory Modal (Letterpress Receipt + BON APPÉTIT Wax Seal)
 * - Silver Cloche Platter Rescue Modal (Zero fake ad timers)
 * - Gramophone Settings Modal (ThemeMaterialPack A/B/C Switcher + ?debug=1 gate)
 * - Chapter Gate & Postcard Vignette
 */
import {
  THEME_IDS,
  type ActiveModalState,
  type AppViewModel,
  type FolioTabId,
} from "../contracts/types";
import {
  BRASS_PIN_CLOSE,
  GOLD_COIN,
  SILVER_CLOCHE,
  UTENSIL_COPY,
  VANILLA_POD,
  waxSeal,
} from "./art/ornaments";
import { pastryMedallion } from "./art/pastry-medallion";
import { act, esc, formatCoins, holdAct } from "./dom";

const FOLIO_TABS: readonly { id: FolioTabId; label: string }[] = [
  { id: "vitrine_stock", label: "备餐橱窗" },
  { id: "atelier_ranks", label: "24座工位" },
  { id: "recipes", label: "60款甜品" },
  { id: "patrons", label: "16位食客" },
  { id: "postcards", label: "24张明信片" },
];

function renderFolioBody(vm: AppViewModel, tab: FolioTabId): string {
  const { save, stations } = vm.boutique;

  if (tab === "vitrine_stock") {
    const unlocked = vm.catalogue.pastries.filter((p) => save.pastries[p.id]?.unlocked);
    const totalPantry = unlocked.reduce((s, p) => {
      const inv = save.pastries[p.id]!;
      return s + inv.pantryNormalCount + inv.pantryGoldenCount;
    }, 0);

    const cards = unlocked
      .map((p) => {
        const inv = save.pastries[p.id]!;
        const st = save.stations[p.stationId];
        const stDef = vm.catalogue.stationsById[p.stationId]!;
        const pantry = inv.pantryNormalCount + inv.pantryGoldenCount;
        const vitrine = inv.vitrineNormalCount + inv.vitrineGoldenCount;
        const canShelve = pantry > 0 && (st?.rank ?? 0) > 0;
        return `
          <div class="pz-card${pantry > 0 ? " is-highlight" : ""}">
            <div class="pz-card-row">
              ${pastryMedallion(p, 48)}
              <div style="flex:1;min-width:0">
                <strong style="font-size:13px">${esc(p.nameZh)}</strong>
                <div style="font-size:11px;color:#785B45">${esc(stDef.nameZh)} · ¥${p.basePriceCoins}</div>
                <div style="font-size:11.5px;margin-top:2px">
                  备餐柜 <b>${pantry}</b>（金箔 ${inv.pantryGoldenCount}） · 橱窗 <b>${vitrine}</b>
                </div>
              </div>
              <button class="pz-action-btn" ${!canShelve ? "disabled" : ""} ${act({
                type: "SHELVE_PASTRY",
                pastryId: p.id,
              })}>上架</button>
            </div>
          </div>
        `;
      })
      .join("");

    return `
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;gap:8px;flex-wrap:wrap">
        <div style="font-size:12.5px;color:#5E4535">
          真实库存闭环：三消烘焙入备餐柜 → 一键上架陈列 → 食客实购结账（空橱窗收益恒为 ¥0）
        </div>
        <button class="pz-action-btn" ${totalPantry <= 0 ? "disabled" : ""} ${act({
          type: "SHELVE_ALL_PANTRY",
        })}>一键全部上架 (${totalPantry})</button>
      </div>
      <div class="pz-grid-cards">${cards}</div>
    `;
  }

  if (tab === "atelier_ranks") {
    const zoneBanners = vm.catalogue.zones
      .filter((z) => z.zone !== 0)
      .map((z) => {
        const unlocked = z.zone === 1 ? save.zone1Unlocked : save.zone2Unlocked;
        const canUnlock =
          !unlocked &&
          save.boutiqueLevel >= z.requiredBoutiqueLevel &&
          save.coins >= z.unlockCostCoins;
        return `
          <div class="pz-card is-highlight" style="margin-bottom:10px">
            <div class="pz-card-row" style="justify-content:space-between">
              <div>
                <strong>${esc(z.nameZh)}</strong>
                <div style="font-size:11.5px;color:#6E503E">${esc(z.descZh)}</div>
              </div>
              ${
                unlocked
                  ? `<span class="pz-enamel-plate">已开放营业</span>`
                  : `<button class="pz-action-btn" ${!canUnlock ? "disabled" : ""} ${act({
                      type: "UNLOCK_BOUTIQUE_ZONE",
                      zone: z.zone as 1 | 2,
                    })}>Lv.${z.requiredBoutiqueLevel} · ¥${formatCoins(z.unlockCostCoins)} 扩建</button>`
              }
            </div>
          </div>
        `;
      })
      .join("");

    const stMap = new Map(stations.map((s) => [s.stationId, s]));
    const cards = vm.catalogue.stations
      .map((def) => {
        const st = stMap.get(def.id)!;
        const curSpec = st.rank > 0 ? def.ranks[st.rank - 1]! : def.ranks[0];
        const nextCost =
          st.rank === 0
            ? def.unlockCostCoins
            : st.subLevel < 5
              ? curSpec.subLevelCosts[st.subLevel]!
              : st.rank === 1 || st.rank === 2
                ? def.ranks[st.rank]!.subLevelCosts[0]!
                : 0;
        const isMax = st.rank === 3 && st.subLevel >= 5;
        const btnLabel =
          st.rank === 0
            ? `建造 ¥${formatCoins(nextCost)}`
            : isMax
              ? "已满阶"
              : st.subLevel < 5
                ? `精修 (${st.subLevel}/5) ¥${formatCoins(nextCost)}`
                : `升至 ${st.rank + 1} 阶 ¥${formatCoins(nextCost)}`;

        const skinButtons =
          st.rank >= 2
            ? `<div style="display:flex;gap:4px;margin-top:4px">${([1, 2, 3] as const)
                .filter((r) => r <= st.rank)
                .map(
                  (r) =>
                    `<button class="pz-action-btn ${
                      st.equippedVisualRank === r ? "" : "is-secondary"
                    }" style="padding:3px 7px;font-size:11px" ${act({
                      type: "EQUIP_STATION_VISUAL_RANK",
                      stationId: def.id,
                      visualRank: r,
                    })}>${r}阶外观</button>`,
                )
                .join("")}</div>`
            : "";

        return `
          <div class="pz-card${st.rank > 0 ? " is-highlight" : ""}">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:6px">
              <div>
                <strong style="font-size:13px">${def.id}. ${esc(def.nameZh)}</strong>
                <div style="font-size:11px;color:#785B45">
                  ${st.rank > 0 ? `${esc(curSpec.titleZh)} · 售价 ×${curSpec.priceMultiplier}` : `未建造 · 需 Lv.${def.unlockBoutiqueLevel}`}
                </div>
              </div>
              <button class="pz-action-btn" ${isMax ? "disabled" : ""} ${act({
                type: "UPGRADE_STATION",
                stationId: def.id,
              })}>${btnLabel}</button>
            </div>
            <div style="font-size:11px;color:#6E503E">${esc(def.descZh)}</div>
            ${skinButtons}
          </div>
        `;
      })
      .join("");

    return `${zoneBanners}<div class="pz-grid-cards">${cards}</div>`;
  }

  if (tab === "recipes") {
    const unlockedCount = vm.catalogue.pastries.filter((p) => save.pastries[p.id]?.unlocked).length;
    const cards = vm.catalogue.pastries
      .map((p) => {
        const inv = save.pastries[p.id]!;
        const canClaim = inv.unlocked && !inv.compendiumRewardClaimed;
        return `
          <div class="pz-card${canClaim ? " is-highlight" : ""}">
            <div class="pz-card-row">
              ${pastryMedallion(p, 46, !inv.unlocked)}
              <div style="flex:1;min-width:0">
                <strong style="font-size:12.5px">${inv.unlocked ? esc(p.nameZh) : "未研发生态配方"}</strong>
                <div style="font-size:10.5px;color:#785B45">${esc(p.nameFr)}</div>
                <div style="font-size:11px;color:#5E4535">已烤 ${inv.totalBakedCount} · 已售 ${inv.totalSoldCount}</div>
              </div>
              ${
                canClaim
                  ? `<button class="pz-action-btn" ${act({
                      type: "CLAIM_RECIPE_REWARD",
                      pastryId: p.id,
                    })}>领 ¥${p.basePriceCoins * 4}</button>`
                  : ""
              }
            </div>
          </div>
        `;
      })
      .join("");

    return `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
        <span style="font-size:12.5px;font-weight:700">法式原典图鉴：已研发 ${unlockedCount} / 60 款</span>
        <button class="pz-action-btn" ${act({ type: "CLAIM_ALL_FOLIO_REWARDS" })}>一键领取全部赏金</button>
      </div>
      <div class="pz-grid-cards">${cards}</div>
    `;
  }

  if (tab === "patrons") {
    const cards = vm.catalogue.patrons
      .map((pat) => {
        const discovered = save.discoveredPatrons.includes(pat.id);
        const claimed = save.claimedPatronRewards.includes(pat.id);
        return `
          <div class="pz-card${discovered && !claimed ? " is-highlight" : ""}">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
              <div>
                <strong style="font-size:13px">${esc(pat.nameZh)}</strong>
                <div style="font-size:11px;color:#785B45">${esc(pat.titleZh)} · 小费 ×${pat.tipMultiplier}</div>
              </div>
              ${
                discovered && !claimed
                  ? `<button class="pz-action-btn" ${act({
                      type: "CLAIM_PATRON_REWARD",
                      patronId: pat.id,
                    })}>领 ¥${pat.discoveryRewardCoins}</button>`
                  : `<span style="font-size:11px;color:#785B45">${discovered ? "已结识" : `Lv.${pat.unlockBoutiqueLevel} 到访`}</span>`
              }
            </div>
            <div style="font-size:11.5px;color:#5E4535">${esc(pat.bioZh)}</div>
          </div>
        `;
      })
      .join("");
    return `<div class="pz-grid-cards">${cards}</div>`;
  }

  // POSTCARDS (Recall 2.0 — 24 Culinary Memory Postcards)
  const cards = vm.catalogue.postcards
    .map((pc) => {
      const unlocked = save.unlockedPostcards.includes(pc.id);
      const claimed = save.claimedPostcardRewards.includes(pc.id);
      const [c0, c1, c2] = pc.illustrationPalette;
      return `
        <div class="pz-card${unlocked && !claimed ? " is-highlight" : ""}" style="border-top:5px solid ${esc(c1)}">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
            <div>
              <strong style="font-size:13px">#${String(pc.id).padStart(2, "0")} ${
                unlocked ? esc(pc.titleZh) : "待启封的甜品记忆"
              }</strong>
              <div style="font-size:10.5px;color:${esc(c2)}">${esc(pc.subtitleFr)}</div>
            </div>
            ${
              unlocked && !claimed
                ? `<button class="pz-action-btn" ${act({
                    type: "CLAIM_POSTCARD_REWARD",
                    postcardId: pc.id,
                  })}>启封领奖</button>`
                : ""
            }
          </div>
          <div style="font-size:11.5px;padding:6px 8px;border-radius:8px;background:${esc(c0)};color:#3C281E">
            ${unlocked ? esc(pc.memoryStoryZh) : "解锁对应法式甜品即可收到这封巴黎记忆明信片。"}
          </div>
        </div>
      `;
    })
    .join("");
  return `<div class="pz-grid-cards">${cards}</div>`;
}

export function renderModal(vm: AppViewModel): string {
  const m: ActiveModalState | null = vm.modal;
  if (!m) return "";

  const closeBtn = `<button class="pz-brass-round-btn" title="关闭" ${act({ type: "CLOSE_MODAL" })}>${BRASS_PIN_CLOSE}</button>`;

  if (m.kind === "folio") {
    const tabsHtml = FOLIO_TABS.map(
      (t) =>
        `<button class="pz-folio-tab${m.tab === t.id ? " is-active" : ""}" ${act({
          type: "SWITCH_FOLIO_TAB",
          tab: t.id,
        })}>${t.label}</button>`,
    ).join("");

    return `
      <div class="pz-modal-backdrop">
        <div class="pz-folio-sheet" role="dialog" aria-label="火漆精装沙龙手账">
          <div class="pz-folio-head">
            <h2>法式甜品工坊 · 火漆精装手账</h2>
            ${closeBtn}
          </div>
          <div class="pz-folio-tabs">${tabsHtml}</div>
          <div class="pz-folio-scroll">${renderFolioBody(vm, m.tab)}</div>
        </div>
      </div>
    `;
  }

  if (m.kind === "ticket_wheel") {
    const { save } = vm.boutique;
    const ticketsHtml = save.activeOrderTickets
      .map((tk) => {
        const pat = vm.catalogue.patronsById[tk.patronId];
        const reqs = tk.requestedPastries
          .map((r) => {
            const p = vm.catalogue.pastriesById[r.pastryId]!;
            const inv = save.pastries[r.pastryId];
            const have =
              (inv?.pantryNormalCount ?? 0) +
              (inv?.pantryGoldenCount ?? 0) +
              (inv?.vitrineNormalCount ?? 0) +
              (inv?.vitrineGoldenCount ?? 0);
            return `<div style="display:flex;align-items:center;gap:6px">${pastryMedallion(
              p,
              36,
            )}<span>${esc(p.nameZh)} (${have}/${r.neededQty})</span></div>`;
          })
          .join("");
        const actionBtn =
          tk.kind === "CATERING_RUSH"
            ? `<button class="pz-action-btn" ${act({
                type: "START_RUSH_TICKET",
                ticketId: tk.ticketId,
              })}>出炉特供急单</button>`
            : `<button class="pz-action-btn" ${act({
                type: "DELIVER_VITRINE_TICKET",
                ticketId: tk.ticketId,
              })}>现货交付</button>`;

        return `
          <div class="pz-card is-highlight">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
              <div>
                <strong>${esc(tk.titleZh)}</strong>
                <div style="font-size:11px;color:#785B45">${pat ? esc(pat.titleZh) : ""} · ${
                  tk.kind === "CATERING_RUSH" ? "急单挑战关卡" : "橱窗礼盒预订"
                }</div>
              </div>
              ${actionBtn}
            </div>
            <div style="display:flex;gap:12px;flex-wrap:wrap;margin:6px 0">${reqs}</div>
            <div style="font-size:12px;color:#7A5322;font-weight:700">
              赏金：¥${tk.rewardCoins} · 香草豆 +${tk.rewardVanillaBeans} · 器具「${
                UTENSIL_COPY[tk.rewardUtensil].nameZh
              }」×${tk.rewardUtensilQty}
            </div>
          </div>
        `;
      })
      .join("");

    return `
      <div class="pz-modal-backdrop">
        <div class="pz-folio-sheet" role="dialog" aria-label="黄铜挂单急单转盘">
          <div class="pz-folio-head">
            <h2>黄铜挂单转盘 · 茶点急单</h2>
            ${closeBtn}
          </div>
          <div class="pz-folio-scroll" style="display:flex;flex-direction:column;gap:10px">${ticketsHtml}</div>
        </div>
      </div>
    `;
  }

  if (m.kind === "win_ribbon_box") {
    const receiptRows = m.harvestedItems
      .map((item) => {
        const def = vm.catalogue.pastriesById[item.pastryId];
        if (!def) return "";
        return `<div style="display:flex;justify-content:space-between;align-items:center;padding:3px 0">
          <span style="display:inline-flex;align-items:center;gap:6px">${pastryMedallion(def, 28)} ${esc(def.nameZh)}</span>
          <span>×${item.normalQty}${item.goldenQty > 0 ? ` + 金箔×${item.goldenQty}` : ""}</span>
        </div>`;
      })
      .join("");

    const unlockBanner = m.newlyUnlockedPastryId
      ? `<div class="pz-card is-highlight" style="margin-bottom:10px">
          <div class="pz-card-row">
            ${pastryMedallion(vm.catalogue.pastriesById[m.newlyUnlockedPastryId]!, 48)}
            <div>
              <strong>新配方研发完成！${esc(vm.catalogue.pastriesById[m.newlyUnlockedPastryId]!.nameZh)}</strong>
              <div style="font-size:11.5px;color:#6E503E">${esc(
                vm.catalogue.pastriesById[m.newlyUnlockedPastryId]!.tastingNotesZh,
              )}</div>
            </div>
          </div>
        </div>`
      : "";

    return `
      <div class="pz-modal-backdrop">
        <div class="pz-folio-sheet is-compact" role="dialog" aria-label="丝带礼盒通关结算">
          <div class="pz-folio-head">
            <h2>第 ${m.stageNumber} 关 · 鲜烤出炉！</h2>
            ${waxSeal("BON APPÉTIT", "gold", `win_${m.stageNumber}`)}
          </div>
          <div class="pz-folio-scroll">
            ${unlockBanner}
            <div class="pz-receipt-tape">
              <div style="text-align:center;font-weight:800;margin-bottom:6px">PATISSERIE BELLE ÉPOQUE · 出炉入库清单</div>
              ${receiptRows}
              <div style="border-top:1px dashed #B59564;margin-top:6px;padding-top:6px;display:flex;justify-content:space-between;font-weight:800">
                <span>通关赏金</span>
                <span>¥${formatCoins(m.coinsEarned)} · 香草豆 +${m.vanillaBeansEarned}</span>
              </div>
            </div>
            <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:12px">
              <button class="pz-action-btn is-secondary" ${act({
                type: "WIN_RETURN_TO_STOCK_SALON",
              })}>回沙龙上架</button>
              <button class="pz-action-btn" ${act({
                type: "WIN_CONTINUE_NEXT_STAGE",
              })}>继续下一关</button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  if (m.kind === "rescue_cloche") {
    return `
      <div class="pz-modal-backdrop">
        <div class="pz-folio-sheet is-compact" role="dialog" aria-label="骨瓷托盘已满">
          <div class="pz-folio-head">
            <h2>骨瓷托盘已满 · 暂缓备餐</h2>
            ${closeBtn}
          </div>
          <div class="pz-folio-scroll" style="display:flex;flex-direction:column;gap:12px;align-items:center;text-align:center">
            <div style="width:68px;height:68px">${SILVER_CLOCHE}</div>
            <div style="font-size:13px;color:#5E4535">
              使用纯银蛋糕铲将托盘前 3 枚甜品移至冷餐碟，即可继续顺畅三消！
            </div>
            <div style="display:flex;flex-direction:column;gap:8px;width:100%">
              ${
                m.dailyGraceAvailable
                  ? `<button class="pz-action-btn" ${act({
                      type: "RESCUE_PLATTER",
                      method: "DAILY_GRACE",
                    })}>每日主厨礼遇 · 免费移出 3 枚</button>`
                  : ""
              }
              <button class="pz-action-btn" ${m.spatulaTicketCount <= 0 ? "disabled" : ""} ${act({
                type: "RESCUE_PLATTER",
                method: "SPATULA_TICKET",
              })}>消耗纯银蛋糕铲 ×1（剩余 ${m.spatulaTicketCount}）</button>
              <button class="pz-action-btn is-secondary" ${act({
                type: "RESCUE_PLATTER",
                method: "COINS",
              })}>花费 ¥${m.coinRescueCost} 移出继续</button>
              <button class="pz-action-btn is-danger" ${act({
                type: "ABANDON_STAGE_TO_SALON",
              })}>暂退沙龙重新备战</button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  if (m.kind === "gramophone_settings") {
    const { settings } = vm.boutique.save;
    const themeBtns = THEME_IDS.map((tid) => {
      const th = vm.catalogue.themes[tid];
      return `
        <button class="pz-action-btn ${settings.activeThemeId === tid ? "" : "is-secondary"}" ${act({
          type: "UPDATE_SETTINGS",
          patch: { activeThemeId: tid },
        })}>${esc(th.nameZh)}</button>
      `;
    }).join("");

    const debugBox = m.debugEnabled
      ? `
        <div class="pz-card" style="margin-top:12px;border-color:#C93B4E">
          <strong>开发者沙盒 (?debug=1)</strong>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button class="pz-action-btn is-secondary" ${act({ type: "DEBUG_GRANT_RESOURCES" })}>+¥5,000 & 全器具 +5</button>
            <button class="pz-action-btn is-secondary" ${act({ type: "DEBUG_JUMP_STAGE", stageNumber: 5 })}>跳第 5 关(脆壳)</button>
            <button class="pz-action-btn is-secondary" ${act({ type: "DEBUG_JUMP_STAGE", stageNumber: 16 })}>跳第 16 关(铜匙罩)</button>
            <button class="pz-action-btn is-secondary" ${act({ type: "DEBUG_JUMP_STAGE", stageNumber: 35 })}>跳第 35 关(转盘)</button>
          </div>
        </div>
      `
      : "";

    return `
      <div class="pz-modal-backdrop">
        <div class="pz-folio-sheet is-compact" role="dialog" aria-label="留声机设置账本">
          <div class="pz-folio-head">
            <h2>发条留声机 · 沙龙设置</h2>
            ${closeBtn}
          </div>
          <div class="pz-folio-scroll" style="display:flex;flex-direction:column;gap:12px">
            <div class="pz-card">
              <strong>沙龙台面材质主题 (ThemeMaterialPack)</strong>
              <div style="display:flex;gap:6px;flex-wrap:wrap">${themeBtns}</div>
            </div>
            <div class="pz-card">
              <strong>ASMR 拟音与辅助</strong>
              <div style="display:flex;gap:8px;flex-wrap:wrap">
                <button class="pz-action-btn ${settings.muted ? "is-danger" : ""}" ${act({
                  type: "UPDATE_SETTINGS",
                  patch: { muted: !settings.muted },
                })}>${settings.muted ? "已静音 · 点击恢复" : "ASMR 音效开启中"}</button>
                <button class="pz-action-btn ${settings.pairGlintHintEnabled ? "" : "is-secondary"}" ${act({
                  type: "UPDATE_SETTINGS",
                  patch: { pairGlintHintEnabled: !settings.pairGlintHintEnabled },
                })}>6/7 临满凑对微光：${settings.pairGlintHintEnabled ? "开" : "关"}</button>
              </div>
            </div>
            <div class="pz-card">
              <strong>存档管理 (Schema v7 · 双槽 FNV-1a 校验)</strong>
              <div style="font-size:11.5px;color:#6E503E">
                ${vm.boutique.save.migratedFromV6 ? "已从旧版 v6 存档无损继承进度。" : "当前为原生 v7 双槽校验存档。"}
              </div>
              <button class="pz-action-btn is-danger" ${holdAct({
                type: "RESET_FRESH_GRAND_OPENING",
              })}>长按 0.8s 全新开业重置</button>
            </div>
            ${debugBox}
          </div>
        </div>
      </div>
    `;
  }

  if (m.kind === "chapter_gate") {
    return `
      <div class="pz-modal-backdrop">
        <div class="pz-folio-sheet is-compact" role="dialog" aria-label="沙龙声望晋升提示">
          <div class="pz-folio-head">
            <h2>沙龙声望晋升 · 解锁新章节</h2>
            ${closeBtn}
          </div>
          <div class="pz-folio-scroll" style="display:flex;flex-direction:column;gap:12px">
            <p style="font-size:13px;line-height:1.6">
              进入下一甜品篇章需要将沙龙升级至 <b>Lv.${m.advisory.requiredBoutiqueLevel}</b>（当前 Lv.${m.advisory.currentBoutiqueLevel}）。
              升级「${esc(m.advisory.targetStationNameZh)}」或完成黄铜急单可快速积累声望！
            </p>
            <div style="display:flex;gap:8px;justify-content:flex-end">
              <button class="pz-action-btn is-secondary" ${act({
                type: "OPEN_MODAL",
                modal: { kind: "folio", tab: "atelier_ranks", focusStationId: m.advisory.targetStationId },
              })}>去升级工位</button>
              ${
                m.advisory.cateringRushTicketId
                  ? `<button class="pz-action-btn" ${act({
                      type: "START_RUSH_TICKET",
                      ticketId: m.advisory.cateringRushTicketId,
                    })}>先做黄铜急单</button>`
                  : ""
              }
            </div>
          </div>
        </div>
      </div>
    `;
  }

  // postcard_vignette
  const pc = vm.catalogue.postcardsById[m.postcardId];
  if (!pc) return "";
  return `
    <div class="pz-modal-backdrop">
      <div class="pz-folio-sheet is-compact" role="dialog" aria-label="甜品记忆明信片">
        <div class="pz-folio-head">
          <h2>${esc(pc.titleZh)}</h2>
          ${closeBtn}
        </div>
        <div class="pz-folio-scroll">
          <p style="font-size:13px;line-height:1.7;margin-bottom:12px">${esc(pc.memoryStoryZh)}</p>
          <div style="display:flex;justify-content:space-between;align-items:center">
            <span>${GOLD_COIN} ¥${pc.rewardCoins} · ${VANILLA_POD} +${pc.rewardVanillaBeans}</span>
            <button class="pz-action-btn" ${act({
              type: "CLAIM_POSTCARD_REWARD",
              postcardId: pc.id,
            })}>珍藏并领奖</button>
          </div>
        </div>
      </div>
    </div>
  `;
}
