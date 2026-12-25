/**
 * 10-stage Sawtooth Decompression Macro-Curve.
 *
 * 10n+1..2 ASMR Cascade Breeze | 10n+3..4 Obstacle / Family Debut | 10n+5 Salon Rush
 * 10n+6 Petit-Four Palate Cleanser | 10n+7..8 Dual-Obstacle Synergy
 * 10n+9 VIP Critic Tasting Boss (Critic's Rush climax) | 10n+10 Golden Vitrine Bonus
 */
import { OBSTACLE_KINDS, type ObstacleKind } from "../../contracts/types";

export type SawtoothBeat =
  | "cascade_breeze"
  | "debut"
  | "salon_rush"
  | "palate_cleanser"
  | "dual_synergy"
  | "critic_boss"
  | "golden_bonus";

export interface StageCurveParams {
  readonly stageNumber: number;
  readonly beat: SawtoothBeat;
  readonly targetTiles: number;
  readonly suitCount: number;
  /** Max platter occupancy allowed for the witness solution (after triplet resolution). */
  readonly platterBudget: number;
  readonly isCriticRushClimax: boolean;
  readonly obstacleKinds: readonly ObstacleKind[];
  /** Intra-stage tension peak (0..1) used by the reverse-peel suit assigner. */
  readonly tensionPeak: number;
}

/** Progression-gated obstacle unlock stages (silver_cloche ships with brass_key). */
export const OBSTACLE_UNLOCK_STAGE: Readonly<Record<ObstacleKind, number>> = {
  none: 0,
  sugar_shell: 5,
  satin_ribbon: 11,
  sugar_veil: 13,
  brass_key: 16,
  silver_cloche: 16,
  linen_cloth: 18,
  kraft_dispenser: 24,
  macaron_coffret: 30,
  rotating_stand: 35,
  copper_flip_mold: 42,
  oven_timer_glaze: 50,
};

const PLACEABLE_OBSTACLES: readonly ObstacleKind[] = OBSTACLE_KINDS.filter(
  (k) => k !== "none" && k !== "silver_cloche",
);

const CHAPTER_BASE_TILES = [30, 36, 45, 51, 57, 63, 69, 75, 81, 87, 93, 99] as const;

function beatFor(stage: number): SawtoothBeat {
  const p = ((stage - 1) % 10) + 1;
  if (p <= 2) return "cascade_breeze";
  if (p <= 4) return "debut";
  if (p === 5) return "salon_rush";
  if (p === 6) return "palate_cleanser";
  if (p <= 8) return "dual_synergy";
  if (p === 9) return "critic_boss";
  return "golden_bonus";
}

const BEAT_TILE_SCALE: Readonly<Record<SawtoothBeat, number>> = {
  cascade_breeze: 0.75,
  debut: 0.9,
  salon_rush: 1.12,
  palate_cleanser: 0.8,
  dual_synergy: 1.0,
  critic_boss: 1.22,
  golden_bonus: 0.85,
};

const BEAT_TENSION: Readonly<Record<SawtoothBeat, number>> = {
  cascade_breeze: 0.3,
  debut: 0.55,
  salon_rush: 0.8,
  palate_cleanser: 0.25,
  dual_synergy: 0.72,
  critic_boss: 0.88,
  golden_bonus: 0.35,
};

function roundTo3(n: number): number {
  return Math.max(3, Math.round(n / 3) * 3);
}

export function unlockedObstacles(stage: number): ObstacleKind[] {
  return PLACEABLE_OBSTACLES.filter((k) => OBSTACLE_UNLOCK_STAGE[k] <= stage);
}

function obstaclesFor(stage: number, beat: SawtoothBeat): ObstacleKind[] {
  const pool = unlockedObstacles(stage);
  const debut = pool.find((k) => OBSTACLE_UNLOCK_STAGE[k] === stage);
  if (debut) return [debut];
  if (pool.length === 0 || beat === "palate_cleanser" || beat === "cascade_breeze") return [];
  const want = beat === "critic_boss" ? 3 : beat === "dual_synergy" ? 2 : 1;
  const out: ObstacleKind[] = [];
  for (let i = 0; i < want && i < pool.length; i += 1) {
    out.push(pool[(stage * 7 + i * 3) % pool.length] as ObstacleKind);
  }
  return [...new Set(out)];
}

export function stageCurveParams(stageNumber: number): StageCurveParams {
  const stage = Math.max(1, Math.trunc(stageNumber));
  const beat = beatFor(stage);
  if (stage <= 2) {
    return {
      stageNumber: stage,
      beat,
      targetTiles: stage === 1 ? 12 : 18,
      suitCount: stage === 1 ? 3 : 4,
      platterBudget: 4,
      isCriticRushClimax: false,
      obstacleKinds: [],
      tensionPeak: 0.2,
    };
  }
  const chapter = Math.min(CHAPTER_BASE_TILES.length - 1, Math.floor((stage - 1) / 10));
  const base = CHAPTER_BASE_TILES[chapter] as number;
  const targetTiles = Math.min(114, roundTo3(base * BEAT_TILE_SCALE[beat]));
  const climax = beat === "critic_boss";
  const suitCount = Math.max(4, Math.min(15, Math.round(targetTiles / 7.5) + (climax ? 1 : 0)));
  const obstacleKinds = obstaclesFor(stage, beat);
  const ribbons = obstacleKinds.includes("satin_ribbon");
  return {
    stageNumber: stage,
    beat,
    targetTiles,
    suitCount,
    platterBudget: climax && !ribbons ? 6 : 5,
    isCriticRushClimax: climax,
    obstacleKinds,
    tensionPeak: BEAT_TENSION[beat],
  };
}
