import {
  ALL_DUNGEON_MISSION_IDS,
  type AsciiLevelConfig,
  type DungeonMissionId,
  type DungeonProgressRecord,
  type PropKind,
  type SaveV4,
  type ShapeMaskId,
} from "../configs/types";
import { buildConstructiveLevel } from "./constructive-builder";
import { buildFallbackDailyConfig } from "./daily";
import type { SessionState } from "./session-reducer";
import { solveLevel } from "./solver";

export interface DungeonMissionSpec {
  readonly id: DungeonMissionId;
  readonly orderIndex: number;
  readonly title: string;
  readonly ruleSummary: string;
  readonly rewardProp: PropKind;
  readonly bonusCoins: number;
  readonly cols: number;
  readonly rows: number;
  readonly layerCount: number;
  readonly triplets: number;
  readonly typeCount: number;
  readonly sideStackCount: number;
  readonly stickyCount: number;
  readonly shapeMask: ShapeMaskId;
  readonly maxTrayOccupancyLimit: number | null;
  readonly maxRevivesAllowed: number | null;
  readonly minMaxComboRequired: number | null;
}

export const DUNGEON_CYCLE_CLEAR_SUGAR_GEMS = 15;

export const DUNGEON_MISSIONS: readonly DungeonMissionSpec[] = [
  {
    id: "fresh_rush",
    orderIndex: 0,
    title: "鲜萃速通单",
    ruleSummary: "通关且托盘峰值不超过6格",
    rewardProp: "undo",
    bonusCoins: 90,
    cols: 5,
    rows: 4,
    layerCount: 2,
    triplets: 12,
    typeCount: 6,
    sideStackCount: 0,
    stickyCount: 0,
    shapeMask: "teacup",
    maxTrayOccupancyLimit: 6,
    maxRevivesAllowed: 0,
    minMaxComboRequired: null,
  },
  {
    id: "blind_box",
    orderIndex: 1,
    title: "盲盒寻宝单",
    ruleSummary: "揭开奶油盲盒盖并完成清台",
    rewardProp: "shuffle",
    bonusCoins: 110,
    cols: 5,
    rows: 5,
    layerCount: 3,
    triplets: 15,
    typeCount: 7,
    sideStackCount: 2,
    stickyCount: 6,
    shapeMask: "bento_grid",
    maxTrayOccupancyLimit: null,
    maxRevivesAllowed: null,
    minMaxComboRequired: null,
  },
  {
    id: "peak_pressure",
    orderIndex: 2,
    title: "高峰抗压单",
    ruleSummary: "零复活通关双层叠压急单",
    rewardProp: "moveOut",
    bonusCoins: 130,
    cols: 6,
    rows: 5,
    layerCount: 3,
    triplets: 18,
    typeCount: 8,
    sideStackCount: 3,
    stickyCount: 3,
    shapeMask: "twin_counters",
    maxTrayOccupancyLimit: null,
    maxRevivesAllowed: 0,
    minMaxComboRequired: null,
  },
  {
    id: "party_platter",
    orderIndex: 3,
    title: "超大拼盘单",
    ruleSummary: "清空63张下午茶大拼盘",
    rewardProp: "expandSlot",
    bonusCoins: 150,
    cols: 6,
    rows: 6,
    layerCount: 3,
    triplets: 21,
    typeCount: 9,
    sideStackCount: 3,
    stickyCount: 4,
    shapeMask: "courtyard",
    maxTrayOccupancyLimit: null,
    maxRevivesAllowed: null,
    minMaxComboRequired: null,
  },
  {
    id: "barista_ace",
    orderIndex: 4,
    title: "特调王牌单",
    ruleSummary: "达成至少3连消并通关72张王牌局",
    rewardProp: "eliminatePair",
    bonusCoins: 180,
    cols: 6,
    rows: 6,
    layerCount: 4,
    triplets: 24,
    typeCount: 10,
    sideStackCount: 4,
    stickyCount: 6,
    shapeMask: "duck_face",
    maxTrayOccupancyLimit: null,
    maxRevivesAllowed: null,
    minMaxComboRequired: 3,
  },
];

export interface DungeonSettlementOutcome {
  readonly ok: boolean;
  readonly reason?: "UNKNOWN_MISSION" | "NOT_CLEARED" | "CONDITION_FAILED" | "ALREADY_CLAIMED";
  readonly rewardPropGranted: PropKind | null;
  readonly coinsGranted: number;
  readonly cycleBonusSugarGems: number;
  readonly cycleAdvanced: boolean;
  readonly nextSave: SaveV4;
}

export function getDungeonMissionSpec(missionId: DungeonMissionId): DungeonMissionSpec {
  const found = DUNGEON_MISSIONS.find((m) => m.id === missionId);
  if (!found) {
    return DUNGEON_MISSIONS[0] as DungeonMissionSpec;
  }
  return found;
}

export function resolveDungeonProgress(save: SaveV4): DungeonProgressRecord {
  if (!save.dungeonProgress) {
    return { cycle: 1, claimedMissions: [] };
  }
  return {
    cycle: Math.max(1, Math.trunc(save.dungeonProgress.cycle)),
    claimedMissions: [...new Set(save.dungeonProgress.claimedMissions)],
  };
}

export function buildFallbackDungeonConfig(
  spec: DungeonMissionSpec,
  safeCycle: number,
): AsciiLevelConfig {
  const base = buildFallbackDailyConfig(`c${safeCycle}-${spec.id}`);
  return {
    ...base,
    id: `dungeon-c${safeCycle}-${spec.id}`,
    index: spec.orderIndex,
    stageNumber: spec.orderIndex + 1,
    title: spec.title,
  };
}

export function buildDungeonMissionLevel(missionId: DungeonMissionId, cycle = 1): AsciiLevelConfig {
  const spec = getDungeonMissionSpec(missionId);
  const safeCycle = Math.max(1, Math.trunc(cycle));
  const baseSeed = ((safeCycle * 131_071 + (spec.orderIndex + 1) * 524_287) ^ 0x5a3a28) >>> 0;

  for (let attempt = 0; attempt < 20; attempt += 1) {
    const candidate = buildConstructiveLevel({
      id: `dungeon-c${safeCycle}-${spec.id}`,
      index: spec.orderIndex,
      chapter: 0,
      stageNumber: spec.orderIndex + 1,
      title: spec.title,
      adProtected: false,
      cols: spec.cols,
      rows: spec.rows,
      layerCount: spec.layerCount,
      triplets: spec.triplets,
      typeCount: spec.typeCount,
      sideStackCount: spec.sideStackCount,
      shapeMask: spec.shapeMask,
      obstacles: [],
      stickyCount: spec.stickyCount,
      interleaveWidth: 2,
      chainDepthBias: 0.55,
      seed: (baseSeed + attempt * 7919) >>> 0,
    });
    if (candidate && solveLevel(candidate).solvable) {
      return candidate;
    }
  }
  return buildFallbackDungeonConfig(spec, safeCycle);
}

export function isDungeonMissionConditionMet(
  missionId: DungeonMissionId,
  session: Pick<SessionState, "phase" | "maxSlotOccupancy" | "revivesUsed" | "maxComboStreak">,
): { readonly met: boolean; readonly reason?: "NOT_CLEARED" | "CONDITION_FAILED" } {
  if (session.phase !== "CLEARED") {
    return { met: false, reason: "NOT_CLEARED" };
  }
  const spec = getDungeonMissionSpec(missionId);
  if (
    spec.maxTrayOccupancyLimit !== null &&
    session.maxSlotOccupancy > spec.maxTrayOccupancyLimit
  ) {
    return { met: false, reason: "CONDITION_FAILED" };
  }
  if (spec.maxRevivesAllowed !== null && session.revivesUsed > spec.maxRevivesAllowed) {
    return { met: false, reason: "CONDITION_FAILED" };
  }
  if (spec.minMaxComboRequired !== null && session.maxComboStreak < spec.minMaxComboRequired) {
    return { met: false, reason: "CONDITION_FAILED" };
  }
  return { met: true };
}

export function settleDungeonMissionClear(
  save: SaveV4,
  missionId: DungeonMissionId,
  session: Pick<SessionState, "phase" | "maxSlotOccupancy" | "revivesUsed" | "maxComboStreak">,
): DungeonSettlementOutcome {
  if (!ALL_DUNGEON_MISSION_IDS.includes(missionId)) {
    return {
      ok: false,
      reason: "UNKNOWN_MISSION",
      rewardPropGranted: null,
      coinsGranted: 0,
      cycleBonusSugarGems: 0,
      cycleAdvanced: false,
      nextSave: save,
    };
  }

  const check = isDungeonMissionConditionMet(missionId, session);
  if (!check.met) {
    return {
      ok: false,
      reason: check.reason ?? "CONDITION_FAILED",
      rewardPropGranted: null,
      coinsGranted: 0,
      cycleBonusSugarGems: 0,
      cycleAdvanced: false,
      nextSave: save,
    };
  }

  const progress = resolveDungeonProgress(save);
  if (progress.claimedMissions.includes(missionId)) {
    return {
      ok: false,
      reason: "ALREADY_CLAIMED",
      rewardPropGranted: null,
      coinsGranted: 0,
      cycleBonusSugarGems: 0,
      cycleAdvanced: false,
      nextSave: save,
    };
  }

  const spec = getDungeonMissionSpec(missionId);
  const nextClaimed = [...progress.claimedMissions, missionId];
  const completedFullCycle = nextClaimed.length >= ALL_DUNGEON_MISSION_IDS.length;
  const cycleBonus = completedFullCycle ? DUNGEON_CYCLE_CLEAR_SUGAR_GEMS : 0;

  const nextDungeon: DungeonProgressRecord = completedFullCycle
    ? { cycle: progress.cycle + 1, claimedMissions: [] }
    : { cycle: progress.cycle, claimedMissions: nextClaimed };

  return {
    ok: true,
    rewardPropGranted: spec.rewardProp,
    coinsGranted: spec.bonusCoins,
    cycleBonusSugarGems: cycleBonus,
    cycleAdvanced: completedFullCycle,
    nextSave: {
      ...save,
      coins: save.coins + spec.bonusCoins,
      sugarGems: save.sugarGems + cycleBonus,
      inventory: {
        ...save.inventory,
        [spec.rewardProp]: save.inventory[spec.rewardProp] + 1,
      },
      dungeonProgress: nextDungeon,
    },
  };
}
