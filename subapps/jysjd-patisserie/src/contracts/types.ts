/**
 * Frozen Shared Architecture & Domain Contract for `jysjd-patisserie` (100x Clean-Slate Build)
 *
 * STRICT PURITY INVARIANT:
 * - Zero runtime imports (no `pixi.js`, no DOM globals executed at module load).
 * - Safe to import from `src/core/**` (pure headless Vitest), `src/configs/**`,
 *   `src/stage/**` (PixiJS v8), `src/ui/**` (Diegetic DOM/SVG), `src/audio/**`, and `src/app/**`.
 */

// ============================================================================
// 1. SIGNATURE ART THEMES & MATERIAL TOKENS (Option A Flagship + B/C Unlockable)
// ============================================================================

export const THEME_IDS = ["belle_epoque", "glazed_clay", "kissaten_storybook"] as const;
export type ThemeId = (typeof THEME_IDS)[number];

export interface DeltaZVisualSpec {
  readonly tier: DeltaZTier;
  readonly luminance: number;
  readonly chroma: number;
  readonly specularGain: number;
  readonly veilRgba: string;
  readonly zOffsetPx: number;
}

export interface SpringPreset {
  readonly stiffness: number; // k
  readonly damping: number; // c
  readonly mass: number; // m
}

export interface ThemePaletteTokens {
  readonly surfacePrimary: string; // Calacatta Cream #FAF4EA
  readonly surfaceSecondary: string; // Veined Marble Gray-Rose #E5DCD2
  readonly salonBoiserie: string; // Laduree Celadon #A8C8B8
  readonly salonWainscot: string; // Deep Salon Wainscot #2E4A43
  readonly mendlRose: string; // Mendl Millennial Rose #F2C6CE
  readonly burnishedBrass: string; // Burnished Brass #C89B3C
  readonly specularGoldFoil: string; // Specular Gold Foil #F7E39C
  readonly espressoInk: string; // Roasted Espresso Ink #2B1A12
  readonly umberShadow: string; // Aged Umber Shadow #1E1310
  readonly dangerCoulis: string; // Raspberry Coulis #C93B4E
  readonly caramelAmber: string; // Caramelised Amber #D97A2B
  readonly flambeCandlelight: string; // Flambe Fever Candlelight #FFB347
  readonly plinthFaceTop: string; // Ivory Porcelain Top #FFFDF9
  readonly plinthFaceBottom: string; // Ivory Porcelain Bottom #F4ECE0
  readonly plinthLip: string; // Extruded Porcelain Base Lip #D8C8B4
}

export interface ThemeTypographyTokens {
  readonly displaySerif: string;
  readonly counterTabular: string;
  readonly bodySans: string;
}

export interface ThemeShaderTokens {
  readonly daylightKelvin: number; // 6200
  readonly flambeKelvin: number; // 3400
  readonly glazeRoughness: number; // 0.06..0.22
  readonly glazeSpecularIntensity: number;
  readonly paperGrainOpacity: number; // 0.04
  readonly castShadowOffsetX: number; // 2.5
  readonly castShadowOffsetY: number; // 6.5
  readonly castShadowBlur: number; // 9.0
  readonly castShadowAlpha: number; // 0.30
  readonly contactAoWidthPx: number; // 2.0
  readonly contactAoAlpha: number; // 0.48
}

export interface ThemePhysicsTokens {
  readonly hoverLift: SpringPreset; // k=540, c=28, m=1
  readonly platterLand: SpringPreset; // k=680, c=24, m=1
  readonly slotShift: SpringPreset; // k=620, c=30, m=1
  readonly blockedShudderDurationMs: number; // 90
  readonly blockerRimPulseDurationMs: number; // 260
  readonly hitStopNormalMs: number; // 32
  readonly hitStopFlambeMs: number; // 24
}

export interface ThemeMaterialPack {
  readonly id: ThemeId;
  readonly nameZh: string;
  readonly subtitleZh: string;
  readonly unlockBoutiqueLevel: number;
  readonly palette: ThemePaletteTokens;
  readonly typography: ThemeTypographyTokens;
  readonly shaders: ThemeShaderTokens;
  readonly physics: ThemePhysicsTokens;
  readonly deltaZTiers: readonly [
    DeltaZVisualSpec,
    DeltaZVisualSpec,
    DeltaZVisualSpec,
    DeltaZVisualSpec,
  ];
}

// ============================================================================
// 2. CULINARY TAXONOMY: 60 ARTISANAL PASTRIES x 6 ARCHETYPES x 12 FAMILIES
// ============================================================================

export const PASTRY_ARCHETYPE_IDS = [
  "viennoiserie",
  "petits_fours",
  "tartelettes",
  "choux_eclairs",
  "entremets",
  "salon_infusions",
] as const;
export type PastryArchetypeId = (typeof PASTRY_ARCHETYPE_IDS)[number];

export const ARCHETYPE_HALLMARKS: Readonly<Record<PastryArchetypeId, string>> = {
  viennoiserie: "\u2600", // ☀ Amber Viennoiserie
  petits_fours: "\u2663", // ♣ Emerald Pistachio / Petits Fours
  tartelettes: "\u2666", // ♦ Ruby Berry / Tartelettes
  choux_eclairs: "\u2605", // ★ Indigo / Praline Choux
  entremets: "\u25B2", // ▲ Cocoa Entremet & Slices
  salon_infusions: "\u273F", // ✿ Celadon Salon Infusions & Gift Tins
};

export const PASTRY_FAMILY_IDS = [
  "viennoiserie",
  "tartelettes",
  "macarons",
  "eclairs_choux",
  "entremets",
  "wagashi_sweets",
  "chocolaterie",
  "glacerie_parfaits",
  "espresso_lattes",
  "fruit_tisanes",
  "savory_bites",
  "maison_gift_tins",
] as const;
export type PastryFamilyId = (typeof PASTRY_FAMILY_IDS)[number];

export const SILHOUETTE_CLASSES = [
  "crescent",
  "bolster",
  "cylinder_tall",
  "rosette_round",
  "ingot_rect",
  "wedge_triangle",
  "ring_wheel",
  "baton_long",
  "dome_hemisphere",
  "teacup_vessel",
  "goblet_tall",
  "gift_tin",
] as const;
export type SilhouetteClass = (typeof SILHOUETTE_CLASSES)[number];

export type PastryId = number; // Integer 1..60

export type PastryGlazeStyle =
  | "mirror_berry"
  | "maillard_eggwash"
  | "powdered_sugar"
  | "chocolate_ganache"
  | "porcelain_steam"
  | "gold_leaf";

export interface PastryDef {
  readonly id: PastryId;
  readonly slug: string;
  readonly nameZh: string;
  readonly nameFr: string;
  readonly archetype: PastryArchetypeId;
  readonly family: PastryFamilyId;
  readonly hallmarkSymbol: string;
  readonly hallmarkColorHex: string;
  readonly silhouette: SilhouetteClass;
  readonly dominantHueDeg: number; // 0..360 for Max-Min Orthogonality Solver
  readonly primaryColorHex: string;
  readonly accentColorHex: string;
  readonly glazeStyle: PastryGlazeStyle;
  readonly stationId: StationId; // Showcase station where this pastry is stocked & sold
  readonly basePriceCoins: number;
  readonly unlockStage: number; // Stage milestone or 0 if starter
  readonly starsNeededToUnlock: number; // Recipe development stars
  readonly unlockExpReward: number;
  readonly postcardId: PostcardId | null; // Triggers Recall 2.0 Culinary Memory Postcard on unlock
  readonly tastingNotesZh: string;
  readonly atlasFrame: string; // Frame key in generated `pastries-atlas.json`, e.g. `pastry_01`
}

// ============================================================================
// 3. PUZZLE 2.0: 10 PATISSERIE OBSTACLES, 4-TIER DELTA-Z, PLATTER & FLAMBE
// ============================================================================

export const OBSTACLE_KINDS = [
  "none",
  "sugar_shell", // Lv.5  Caramelized Sugar Shell (3 hits; Flambe melts -1 extra/match)
  "satin_ribbon", // Lv.11 Satin Ribbon Twin-Box (linked pair; requires 2 free slots)
  "sugar_veil", // Lv.13 Powdered Sugar Veil (clears on 2 adjacent same-layer picks)
  "brass_key", // Lv.16 Brass Seal Key (arcs to unlock a 2x2 silver_cloche)
  "silver_cloche", // Lv.16 2x2 Silver Cloche (locks 4 gourmet tiles until key frees)
  "linen_cloth", // Lv.18 Linen Proofing Cloth (toggles open/folded every pick)
  "kraft_dispenser", // Lv.24 Boulangerie Kraft Dispenser (x3 hidden pastry reserves)
  "macaron_coffret", // Lv.30 Hinged 2x2 / 3x3 Macaron Coffret (unboxes inner tile grid)
  "rotating_stand", // Lv.35 Rotating Marble Cake Stand (4/6-slot turntable rotates 90/60 deg/pick)
  "copper_flip_mold", // Lv.42 Copper Tartlet Flip-Mold (flips face-up/down per pick; non-undoable)
  "oven_timer_glaze", // Lv.50 Brass Oven-Timer Glaze Tile (6-pick countdown -> 1.5x Golden Reserve)
] as const;
export type ObstacleKind = (typeof OBSTACLE_KINDS)[number];

export interface ObstacleDef {
  readonly kind: ObstacleKind;
  readonly unlockStage: number;
  readonly nameZh: string;
  readonly subtitleZh: string;
  readonly guideDescZh: string;
  readonly atlasPrefix: string;
}

export type DeltaZTier = 0 | 1 | 2 | 3;

export const CHEF_UTENSIL_IDS = [
  "pastry_tongs", // Undo (Mother-of-Pearl Brass Pastry Tongs)
  "silver_spatula", // MoveOut 3 tiles to Silver Cooling Saucers
  "golden_whisk", // Smart Tray-Aware Pity Shuffle (Copper Sifter / Golden Whisk)
  "piping_torch", // Instant Trio Sweep (Gilded Silk Piping Bag / Caramel Torch)
  "sidecar_saucer", // Expand Platter 7 -> 8 slots (Hinged Silver Sidecar Dish)
] as const;
export type ChefUtensilId = (typeof CHEF_UTENSIL_IDS)[number];

export const FLAMBE_CONFIG = {
  comboWindowSec: 4.2,
  igniteComboThreshold: 5,
  initialDurationSec: 8.0,
  extendPerMatchSec: 2.5,
  maxDurationSec: 14.0,
  goldenReserveValueMultiplier: 1.5,
  sugarShellExtraMeltPerMatch: 1,
  ovenTimerBonusGaugeRatio: 0.25,
  celestaScaleSteps: 12,
} as const;

export const PUZZLE_GEOMETRY_CONFIG = {
  tileLogicalWidth: 100,
  tileLogicalHeight: 104,
  visualBleedScale: 1.04,
  occlusionInsetLogicalPx: 6,
  basePlatterCapacity: 7,
  expandedPlatterCapacity: 8,
  coolingSaucerCount: 3,
  basePerSaucerCapacity: 3, // 3 x 3 = 9 baseline
  maxPerSaucerCapacity: 5, // 3 x 5 = 15 upgraded via Atelier
} as const;

export type TileZone =
  | "board"
  | "coffret_inner"
  | "dispenser_reserve"
  | "cooling_saucer"
  | "platter"
  | "clearing"
  | "cleared";

export interface PuzzleTileState {
  readonly uid: number;
  readonly pastryId: PastryId;
  readonly layer: number;
  readonly zOrder: number;
  /** Logical board coordinates centered around (0, 0) in `PUZZLE_GEOMETRY_CONFIG` units. */
  readonly boardX: number;
  readonly boardY: number;
  readonly spanCols: 1 | 2 | 3;
  readonly spanRows: 1 | 2 | 3;
  readonly zone: TileZone;

  // Occlusion & <100ms 4-tier Delta-Z stratification
  readonly isExposed: boolean;
  readonly isClickable: boolean;
  readonly deltaZ: DeltaZTier;
  readonly upperBlockerUids: readonly number[];

  // Obstacle runtime fields
  readonly obstacle: ObstacleKind;
  readonly sugarShellHitsLeft: number; // 0..3
  readonly ribbonPartnerUid: number | null;
  readonly sugarVeilHitsLeft: number; // 0..2
  readonly clocheGroupId: number | null;
  readonly clocheLocked: boolean;
  readonly linenClosed: boolean;
  readonly dispenserRemaining: number; // 0..3
  readonly spawnedFromDispenserUid: number | null;
  readonly coffretGroupId: number | null;
  readonly coffretSize: 2 | 3 | null;
  readonly coffretLidOpen: boolean;
  readonly turntableGroupId: number | null;
  readonly turntableSlotCount: 4 | 6 | null;
  readonly turntableAngleDeg: number;
  readonly moldFaceDown: boolean;
  readonly hasEverFlippedMold: boolean; // Disallows undo once flipped
  readonly ovenTimerTicksLeft: number | null; // 6..0, null if inactive
  readonly isGoldenReserve: boolean;

  // Platter / Saucer / Flight state
  readonly saucerIndex: -1 | 0 | 1 | 2;
  readonly saucerStackDepth: number;
  readonly platterSlotIndex: number; // -1 if not in platter
  readonly flightProgress: number; // 0..1 (1 = landed)
  readonly flightFromX: number;
  readonly flightFromY: number;
}

export interface TurntableRingSpec {
  readonly groupId: number;
  readonly centerX: number;
  readonly centerY: number;
  readonly radiusLogical: number;
  readonly layer: number;
  readonly slotCount: 4 | 6;
  readonly currentAngleDeg: number;
}

export interface ClocheDomeSpec {
  readonly groupId: number;
  readonly centerX: number;
  readonly centerY: number;
  readonly layer: number;
  readonly locked: boolean;
}

export interface CoffretBoxSpec {
  readonly groupId: number;
  readonly centerX: number;
  readonly centerY: number;
  readonly layer: number;
  readonly gridSize: 2 | 3;
  readonly lidOpen: boolean;
  readonly cleared: boolean;
}

export interface ClearingTripletAnim {
  readonly clearId: number;
  readonly pastryId: PastryId;
  readonly tileUids: readonly [number, number, number];
  readonly slotIndices: readonly [number, number, number];
  readonly isGoldenReserve: boolean;
  readonly progress: number; // 0..1
  readonly viaUtensil: boolean;
}

export interface FlambeFeverState {
  readonly comboCount: number;
  readonly maxCombo: number;
  readonly comboWindowRemainSec: number;
  readonly active: boolean;
  readonly remainSec: number;
  /** Normalized 0..1 pressure for Right-Wing Brass Flambé Manometer needle. */
  readonly gaugePressure: number;
}

export type PuzzlePhase = "INTRO_DROP" | "PLAYING" | "PLATTER_FULL" | "WON";

export interface UtensilAvailability {
  readonly utensil: ChefUtensilId;
  readonly unlocked: boolean;
  readonly unlockStage: number;
  readonly usable: boolean;
  readonly count: number;
  readonly freeTrialActive: boolean;
  readonly disabledReason: string | null;
}

export interface PuzzleSessionSnapshot {
  readonly stageNumber: number;
  readonly topologySlug: string;
  readonly topologyTitleZh: string;
  readonly seed: number;
  readonly isCriticRushClimax: boolean;
  readonly specialOrderTicketId: string | null;
  readonly phase: PuzzlePhase;
  readonly elapsedSec: number;
  readonly pickStepCount: number;
  readonly totalTiles: number;
  readonly remainingTiles: number;
  readonly platterCapacity: 7 | 8;
  readonly perSaucerCapacity: number; // 3..5
  readonly rescuesUsed: number;
  readonly tiles: readonly PuzzleTileState[];
  readonly platterTileUids: readonly number[];
  readonly saucerStacks: readonly [readonly number[], readonly number[], readonly number[]];
  readonly turntables: readonly TurntableRingSpec[];
  readonly cloches: readonly ClocheDomeSpec[];
  readonly coffrets: readonly CoffretBoxSpec[];
  readonly activeClearing: ClearingTripletAnim | null;
  readonly flambe: FlambeFeverState;
  readonly harvestedNormalByPastry: Readonly<Record<PastryId, number>>;
  readonly harvestedGoldenByPastry: Readonly<Record<PastryId, number>>;
  readonly bonusCoinsEarned: number;
  readonly utensils: Readonly<Record<ChefUtensilId, UtensilAvailability>>;
  readonly matchingHintTileUids: readonly number[]; // Exposed tiles completing a platter pair at 6/7
  readonly activeObstacleGuide: ObstacleKind | null;
}

// ============================================================================
// 4. LEVEL GENERATOR & PRE-BAKED LEVEL ARTIFACT SCHEMA (`levels-v2.json`)
// ============================================================================

export interface BlueprintSlotSpec {
  readonly x: number;
  readonly y: number;
  readonly layer: number;
  readonly obstacle: ObstacleKind;
  readonly groupId?: number | undefined;
  readonly gridSize?: 2 | 3 | undefined;
  readonly slotCount?: 4 | 6 | undefined;
}

export interface StageSpec {
  readonly stageNumber: number;
  readonly topologySlug: string;
  readonly topologyTitleZh: string;
  readonly seed: number;
  readonly isCriticRushClimax: boolean;
  readonly simPeakPlatterBudget: number; // <= 5 standard, <= 6 climax
  readonly pastryIds: readonly PastryId[]; // Assigned via Max-Min Silhouette & Hue Separation
  readonly slots: readonly BlueprintSlotSpec[]; // N === 0 (mod 3), assigned in reverse-peel solvability order
  readonly assignedSuitPerSlot: readonly PastryId[];
}

export interface PrebakedLevelsManifest {
  readonly version: 2;
  readonly totalStages: number;
  readonly verifiedZeroBoosterSolvablePct: 100;
  readonly stages: readonly StageSpec[];
}

// ============================================================================
// 5. PATISSERIE META-LOOP 2.0: 24 STATIONS, VITRINE STOCK, PATRONS & POSTCARDS
// ============================================================================

export type StationId = number; // Integer 1..24
export type BoutiqueZoneId = 0 | 1 | 2; // 0=Main Salon (12), 1=Sunlit Conservatory (6), 2=Garden Glacerie (6)
export type StationRank = 0 | 1 | 2 | 3; // 0=Locked, 1=Apprentice Oak, 2=Parisian Celadon & Brass, 3=Grand Gilded Salon
export type StockFillTier = 0 | 33 | 66 | 100;

export type StationRole = "showcase" | "tea_table" | "service_counter" | "ambiance_decor";

export interface StationRankSpec {
  readonly rank: 1 | 2 | 3;
  readonly titleZh: string;
  readonly materialDescZh: string;
  readonly subLevelCosts: readonly [number, number, number, number, number]; // 5 meaningful steps/rank
  readonly requiredBoutiqueLevel: number;
  readonly rankUpExpReward: number;
  readonly priceMultiplier: number; // e.g., 1.0 -> 1.25 -> 1.60
  readonly capacityBonus: number;
  readonly spriteKey: string; // e.g., `station_01_r1`
}

export interface StationDef {
  readonly id: StationId;
  readonly slug: string;
  readonly nameZh: string;
  readonly descZh: string;
  readonly zone: BoutiqueZoneId;
  readonly role: StationRole;
  readonly family: PastryFamilyId | null; // Non-null for `showcase` stations
  readonly unlockBoutiqueLevel: number;
  readonly unlockCostCoins: number;
  readonly unlockExpReward: number;
  /** Isometric grid placement in Boutique Salon space (0..18 x 0..15). */
  readonly isoGx: number;
  readonly isoGy: number;
  readonly isoW: number;
  readonly isoH: number;
  readonly browseSpotGx: number;
  readonly browseSpotGy: number;
  readonly hasWarmGlow: boolean;
  readonly ranks: readonly [StationRankSpec, StationRankSpec, StationRankSpec];
}

export interface BoutiqueZoneDef {
  readonly zone: BoutiqueZoneId;
  readonly nameZh: string;
  readonly descZh: string;
  readonly requiredBoutiqueLevel: number;
  readonly unlockCostCoins: number;
  readonly stationIds: readonly StationId[];
  readonly focusIsoGx: number;
  readonly focusIsoGy: number;
}

export interface StationRuntimeState {
  readonly stationId: StationId;
  readonly rank: StationRank;
  readonly subLevel: number; // 0..5 within active rank
  readonly equippedVisualRank: 1 | 2 | 3;
  readonly stockedNormalCount: number;
  readonly stockedGoldenCount: number;
  readonly stockFillTier: StockFillTier; // 0 | 33 | 66 | 100 (drives visible cloche pastry sprites!)
}

export type PatronRole = "staff" | "regular_patron" | "vip_critic";
export type PatronId = string;

export interface PatronDef {
  readonly id: PatronId;
  readonly numericOrder: number; // 1..16
  readonly role: PatronRole;
  readonly nameZh: string;
  readonly titleZh: string;
  readonly bioZh: string;
  readonly favoriteFamily: PastryFamilyId;
  readonly signaturePastryId: PastryId;
  readonly unlockBoutiqueLevel: number;
  readonly tipMultiplier: number;
  readonly greetQuoteZh: string;
  readonly emptyShelfQuoteZh: string;
  readonly criticPraiseQuoteZh: string;
  readonly discoveryRewardCoins: number;
  readonly spriteKey: string;
  readonly portraitKey: string;
}

export type PatronBehaviorState =
  | "STAFF_STATIONED"
  | "ENTERING_SALON"
  | "WALKING_TO_SHOWCASE"
  | "ADMIRING_VITRINE"
  | "EMPTY_SHELF_SIGH"
  | "SIPPING_AT_TABLE"
  | "QUEUING_AT_REGISTER"
  | "PAYING_AT_REGISTER"
  | "STROLLING_TERRACE"
  | "DEPARTING";

export interface ActivePatronActor {
  readonly actorUid: string;
  readonly patronId: PatronId;
  readonly role: PatronRole;
  readonly spriteKey: string;
  readonly isoGx: number;
  readonly isoGy: number;
  readonly elevationPx: number;
  readonly facingRight: boolean;
  readonly isMoving: boolean;
  readonly state: PatronBehaviorState;
  readonly targetStationId: StationId | null;
  readonly carriedPastryId: PastryId | null;
  readonly carriedQty: number;
  readonly carriedIsGolden: boolean;
  readonly pendingBillCoins: number; // Strictly 0 if shelves were empty!
  readonly speechBubbleText: string | null;
  readonly speechBubbleIcon: PastryId | "bell" | "heart" | "empty_cloche" | null;
  readonly bounceProgress: number; // 0..1
}

export type PostcardId = number; // Integer 1..24

export interface CulinaryPostcardDef {
  readonly id: PostcardId;
  readonly titleZh: string;
  readonly subtitleFr: string;
  readonly triggerPastryId: PastryId;
  readonly patronId: PatronId;
  readonly memoryStoryZh: string;
  readonly rewardCoins: number;
  readonly rewardVanillaBeans: number;
  readonly illustrationPalette: readonly [string, string, string];
}

export interface OrderTicketConstraint {
  readonly zeroRescueRequired: boolean;
  readonly maxPlatterAllowed: number | null; // e.g., 6
  readonly minFlambeCount: number | null; // e.g., 1 or 2
}

export interface OrderTicketState {
  readonly ticketId: string;
  readonly slotIndex: 0 | 1 | 2;
  readonly titleZh: string;
  readonly patronId: PatronId;
  readonly kind: "VITRINE_BATCH" | "CATERING_RUSH";
  readonly requestedPastries: readonly {
    readonly pastryId: PastryId;
    readonly neededQty: number;
    readonly deliveredQty: number;
  }[];
  readonly rushStageNumber: number | null;
  readonly constraint: OrderTicketConstraint;
  readonly rewardCoins: number;
  readonly rewardVanillaBeans: number;
  readonly rewardUtensil: ChefUtensilId;
  readonly rewardUtensilQty: number;
  readonly completed: boolean;
}

// ============================================================================
// 6. SAVE SCHEMA V7 (DETERMINISTIC STORE + LOSSLESS V6 -> V7 MIGRATOR)
// ============================================================================

export interface PastryInventoryEntry {
  readonly unlocked: boolean;
  readonly recipeStarsLit: number;
  readonly recipeStarsNeeded: number;
  readonly pantryNormalCount: number; // Ready in warming pantry to shelve
  readonly pantryGoldenCount: number; // 1.5x Golden Glazed Reserve in pantry
  readonly vitrineNormalCount: number; // Actively on display in showcase
  readonly vitrineGoldenCount: number;
  readonly totalBakedCount: number;
  readonly totalSoldCount: number;
  readonly firstShelvedDone: boolean;
  readonly compendiumRewardClaimed: boolean;
}

export interface AudioAndUXSettings {
  readonly masterVolume: number; // 0..1
  readonly sfxVolume: number; // 0..1
  readonly bgmVolume: number; // 0..1
  readonly muted: boolean;
  readonly hapticsEnabled: boolean;
  readonly pairGlintHintEnabled: boolean;
  readonly activeThemeId: ThemeId;
}

export interface AudioAndUXSettingsPatch {
  readonly masterVolume?: number | undefined;
  readonly sfxVolume?: number | undefined;
  readonly bgmVolume?: number | undefined;
  readonly muted?: boolean | undefined;
  readonly hapticsEnabled?: boolean | undefined;
  readonly pairGlintHintEnabled?: boolean | undefined;
  readonly activeThemeId?: ThemeId | undefined;
}

export interface PatisserieSaveV7 {
  readonly schemaVersion: 7;
  readonly migratedFromV6: boolean;
  readonly coins: number;
  readonly vanillaBeans: number; // Premium artisanal currency earned via Critics/Orders/Postcards
  readonly boutiqueLevel: number; // 0..20
  readonly boutiqueExp: number;
  readonly currentStage: number; // 1..N
  readonly maxClearedStage: number;
  readonly winStreak: number;
  readonly zone1Unlocked: boolean; // Sunlit Conservatory (Lv.4)
  readonly zone2Unlocked: boolean; // Garden Glacerie Terrace (Lv.6)
  readonly coolingSaucerTier: 0 | 1 | 2; // 0 -> 3/saucer (9), 1 -> 4/saucer (12), 2 -> 5/saucer (15)
  readonly lastDailyGraceDayKey: number; // 1 free Daily Chef's Grace platter rescue per day
  readonly stations: Readonly<
    Record<
      StationId,
      {
        readonly rank: StationRank;
        readonly subLevel: number;
        readonly equippedVisualRank: 1 | 2 | 3;
      }
    >
  >;
  readonly pastries: Readonly<Record<PastryId, PastryInventoryEntry>>;
  readonly utensils: Readonly<Record<ChefUtensilId, number>>;
  readonly discoveredPatrons: readonly PatronId[];
  readonly claimedPatronRewards: readonly PatronId[];
  readonly unlockedPostcards: readonly PostcardId[];
  readonly claimedPostcardRewards: readonly PostcardId[];
  readonly activeOrderTickets: readonly OrderTicketState[];
  readonly completedOrderCount: number;
  readonly totalVitrineSalesCoins: number;
  readonly totalCheckouts: number;
  readonly seenObstacleGuides: readonly ObstacleKind[];
  readonly tutorialCompleted: boolean;
  readonly settings: AudioAndUXSettings;
  readonly lastSavedAtMs: number;
}

// ============================================================================
// 7. STATIC CATALOGUE BUNDLE (EXPORTED BY `src/configs/index.ts`)
// ============================================================================

export interface PatisserieStaticCatalogue {
  readonly pastries: readonly PastryDef[];
  readonly pastriesById: Readonly<Record<PastryId, PastryDef>>;
  readonly stations: readonly StationDef[];
  readonly stationsById: Readonly<Record<StationId, StationDef>>;
  readonly zones: readonly BoutiqueZoneDef[];
  readonly obstacles: readonly ObstacleDef[];
  readonly obstaclesByKind: Readonly<Record<ObstacleKind, ObstacleDef>>;
  readonly patrons: readonly PatronDef[];
  readonly patronsById: Readonly<Record<PatronId, PatronDef>>;
  readonly postcards: readonly CulinaryPostcardDef[];
  readonly postcardsById: Readonly<Record<PostcardId, CulinaryPostcardDef>>;
  readonly themes: Readonly<Record<ThemeId, ThemeMaterialPack>>;
}

// ============================================================================
// 8. RUNTIME VIEWPORT, STAGE RENDERER, AUDIO ENGINE & DIEGETIC UI CONTRACTS
// ============================================================================

export type ActiveScreenMode = "SALON" | "PUZZLE";
export type ResponsiveLayoutMode = "DESKTOP_TRIPTYCH" | "MOBILE_PORTRAIT";

export interface ViewportMetrics {
  readonly widthCssPx: number;
  readonly heightCssPx: number;
  readonly dpr: number;
  readonly layoutMode: ResponsiveLayoutMode;
  /** Safe stage rectangle in CSS px where the interactive marble slab or main salon centers. */
  readonly stageSafeRect: {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
  };
  /** On DESKTOP_TRIPTYCH (>=1024px), left wing window showing live salon customer queue during PUZZLE. */
  readonly triptychLeftSalonRect: {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
  } | null;
}

export interface BoutiqueRenderSnapshot {
  readonly save: PatisserieSaveV7;
  readonly stations: readonly StationRuntimeState[];
  readonly actors: readonly ActivePatronActor[];
  readonly focusedStationId: StationId | null;
  readonly pendingRegisterCoins: number;
  readonly totalStockedItems: number; // Strictly 0 => empty shelves alert!
  readonly nextBoutiqueLevelExp: number;
}

export interface ChapterGateAdvisory {
  readonly requiredBoutiqueLevel: number;
  readonly currentBoutiqueLevel: number;
  readonly targetStationId: StationId;
  readonly targetStationNameZh: string;
  readonly cateringRushTicketId: string;
}

export type FolioTabId = "vitrine_stock" | "atelier_ranks" | "recipes" | "patrons" | "postcards";

export type ActiveModalState =
  | {
      readonly kind: "folio";
      readonly tab: FolioTabId;
      readonly focusStationId?: StationId | null | undefined;
      readonly focusPostcardId?: PostcardId | null | undefined;
    }
  | {
      readonly kind: "ticket_wheel";
      readonly selectedTicketId?: string | null | undefined;
    }
  | {
      readonly kind: "win_ribbon_box";
      readonly stageNumber: number;
      readonly clearedOrderTitleZh: string | null;
      readonly harvestedItems: readonly {
        readonly pastryId: PastryId;
        readonly normalQty: number;
        readonly goldenQty: number;
      }[];
      readonly coinsEarned: number;
      readonly vanillaBeansEarned: number;
      readonly newlyUnlockedPastryId: PastryId | null;
      readonly newlyUnlockedPostcardId: PostcardId | null;
      readonly grantedUtensil: ChefUtensilId | null;
    }
  | {
      readonly kind: "rescue_cloche";
      readonly stageNumber: number;
      readonly dailyGraceAvailable: boolean;
      readonly spatulaTicketCount: number;
      readonly coinRescueCost: number;
    }
  | {
      readonly kind: "gramophone_settings";
      readonly debugEnabled: boolean;
    }
  | {
      readonly kind: "chapter_gate";
      readonly advisory: ChapterGateAdvisory;
    }
  | {
      readonly kind: "postcard_vignette";
      readonly postcardId: PostcardId;
    };

export interface AppViewModel {
  readonly mode: ActiveScreenMode;
  readonly viewport: ViewportMetrics;
  readonly theme: ThemeMaterialPack;
  readonly catalogue: PatisserieStaticCatalogue;
  readonly boutique: BoutiqueRenderSnapshot;
  readonly puzzle: PuzzleSessionSnapshot | null;
  readonly modal: ActiveModalState | null;
  readonly nextUnlockPastry: {
    readonly pastry: PastryDef;
    readonly starsLit: number;
    readonly starsNeeded: number;
    readonly stationUnlocked: boolean;
    readonly requiredBoutiqueLevel: number;
  } | null;
  readonly toastBannerText: string | null;
  readonly debugEnabled: boolean;
}

// --- Stage -> Controller Callbacks ---
export interface StageInteractionHandlers {
  onPuzzleTilePick(tileUid: number): void;
  onPuzzleTileHover(tileUid: number | null): void;
  onSalonStationTap(stationId: StationId): void;
  onSalonPatronTap(actorUid: string): void;
  onSalonZonePlaqueTap(zone: 1 | 2): void;
  onSalonCashRegisterTap(): void;
}

export interface IStageRenderer {
  init(
    canvas: HTMLCanvasElement,
    theme: ThemeMaterialPack,
    catalogue: PatisserieStaticCatalogue,
    assets: GeneratedAssetManifest,
    handlers: StageInteractionHandlers,
  ): Promise<void>;
  resize(viewport: ViewportMetrics): void;
  setTheme(theme: ThemeMaterialPack): void;
  renderFrame(viewModel: AppViewModel, dtSec: number, nowSec: number): void;

  // Imperative 100x Decompression Feedback Hooks
  triggerBlockedTapFeedback(blockedTileUid: number, upperBlockerUids: readonly number[]): void;
  triggerHitStop(durationMs: number): void;
  triggerTripletClearBurst(
    pastryId: PastryId,
    slotIndices: readonly [number, number, number],
    isGoldenReserve: boolean,
  ): void;
  triggerStationUpgradeVfx(
    stationId: StationId,
    newRank: StationRank,
    isRankEvolution: boolean,
  ): void;
  triggerShelvingArcVfx(
    items: readonly {
      readonly pastryId: PastryId;
      readonly stationId: StationId;
      readonly qty: number;
    }[],
  ): void;
  triggerZoneExpandVfx(zone: 1 | 2, stationIds: readonly StationId[]): void;
  focusSalonStation(stationId: StationId | null): void;
  resetSalonCamera(): void;
  destroy(): void;
}

// --- Procedural WebAudio ASMR Foley Engine Contract ---
export const FOLEY_CUES = [
  "crust_crackle_pick",
  "crust_crackle_match",
  "porcelain_land",
  "porcelain_jostle",
  "sugar_shell_crack",
  "sugar_shell_shatter",
  "ribbon_untie",
  "sugar_veil_puff",
  "cloche_lift_steam",
  "coffret_unbox",
  "turntable_click",
  "copper_mold_flip",
  "brass_service_bell",
  "cash_register_ratchet",
  "odometer_tick",
  "celesta_combo",
  "flambe_ignite",
  "utensil_tongs",
  "utensil_whisk",
  "utensil_spatula",
  "utensil_torch",
  "utensil_sidecar",
  "blocked_thud",
  "postcard_chime",
  "station_craft_chime",
] as const;
export type FoleyCue = (typeof FOLEY_CUES)[number];

export interface FoleyPlayOptions {
  readonly comboStep?: number | undefined; // 1..12+ for C Lydian Maj9 celesta scale & triad shimmer
  readonly stereoPan?: number | undefined; // -1..+1
  readonly intensity?: number | undefined; // 0.5..1.5
}

export interface IAudioEngine {
  unlock(): Promise<void>;
  setMix(
    settings: Pick<AudioAndUXSettings, "masterVolume" | "sfxVolume" | "bgmVolume" | "muted">,
  ): void;
  setModalDucking(ducked: boolean): void;
  setFlambeIntensity(intensity01: number): void;
  syncSalonAmbience(enabled: boolean): void;
  playFoley(cue: FoleyCue, options?: FoleyPlayOptions): void;
  dispose(): void;
}

// --- Diegetic DOM + Inline SVG Craft UI Actions & Interface ---
export type UIAction =
  | { readonly type: "BELL_START_STAGE" }
  | { readonly type: "START_RUSH_TICKET"; readonly ticketId: string }
  | { readonly type: "DELIVER_VITRINE_TICKET"; readonly ticketId: string }
  | { readonly type: "PUZZLE_RETURN_SALON" }
  | { readonly type: "PUZZLE_RESTART_STAGE" }
  | { readonly type: "USE_UTENSIL"; readonly utensil: ChefUtensilId }
  | {
      readonly type: "RESCUE_PLATTER";
      readonly method: "DAILY_GRACE" | "SPATULA_TICKET" | "COINS";
    }
  | { readonly type: "ABANDON_STAGE_TO_SALON" }
  | { readonly type: "WIN_CONTINUE_NEXT_STAGE" }
  | { readonly type: "WIN_RETURN_TO_STOCK_SALON" }
  | { readonly type: "OPEN_MODAL"; readonly modal: ActiveModalState }
  | { readonly type: "CLOSE_MODAL" }
  | { readonly type: "SWITCH_FOLIO_TAB"; readonly tab: FolioTabId }
  | { readonly type: "SHELVE_PASTRY"; readonly pastryId: PastryId }
  | { readonly type: "SHELVE_ALL_PANTRY" }
  | { readonly type: "UPGRADE_STATION"; readonly stationId: StationId }
  | {
      readonly type: "EQUIP_STATION_VISUAL_RANK";
      readonly stationId: StationId;
      readonly visualRank: 1 | 2 | 3;
    }
  | { readonly type: "UNLOCK_BOUTIQUE_ZONE"; readonly zone: 1 | 2 }
  | { readonly type: "COLLECT_CASH_REGISTER" }
  | { readonly type: "SUMMON_PATRON_BELL" }
  | { readonly type: "CLAIM_RECIPE_REWARD"; readonly pastryId: PastryId }
  | { readonly type: "CLAIM_PATRON_REWARD"; readonly patronId: PatronId }
  | { readonly type: "CLAIM_POSTCARD_REWARD"; readonly postcardId: PostcardId }
  | { readonly type: "CLAIM_ALL_FOLIO_REWARDS" }
  | { readonly type: "UPDATE_SETTINGS"; readonly patch: AudioAndUXSettingsPatch }
  | { readonly type: "RESET_FRESH_GRAND_OPENING" }
  | { readonly type: "DEBUG_JUMP_STAGE"; readonly stageNumber: number }
  | { readonly type: "DEBUG_GRANT_RESOURCES" };

export interface IDiegeticUI {
  mount(root: HTMLElement, dispatch: (action: UIAction) => void): void;
  update(viewModel: AppViewModel): void;
  setTheme(theme: ThemeMaterialPack): void;
  destroy(): void;
}

// ============================================================================
// 9. GENERATED ASSET MANIFEST SCHEMA (`generated/assets-manifest.json`)
// ============================================================================

export interface AtlasFrameRect {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  readonly anchorX?: number | undefined;
  readonly anchorY?: number | undefined;
}

export interface SpriteAtlasDescriptor {
  readonly imageUrl: string;
  readonly width: number;
  readonly height: number;
  readonly frames: Readonly<Record<string, AtlasFrameRect>>;
}

export interface GeneratedAssetManifest {
  readonly version: 1;
  readonly fontUrl: string;
  readonly pastryAtlas: SpriteAtlasDescriptor;
  readonly obstacleAtlas: SpriteAtlasDescriptor;
  readonly stationAtlas: SpriteAtlasDescriptor;
  readonly characterAtlas: SpriteAtlasDescriptor;
  readonly materialUrls: {
    readonly marbleCalacatta: string;
    readonly brassBrushed: string;
    readonly linenFolio: string;
    readonly cobblestoneSalon: string;
  };
}
