import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import {
  ALL_AUDIO_CUE_IDS,
  ALL_COZY_SPRITE_IDS,
  ALL_DECOR_IDS,
  ALL_FACILITY_IDS,
  ALL_ITEM_IDS,
  ALL_SHAPE_MASK_IDS,
  ALL_TEASHOP_CATEGORIES,
  type AsciiLevelConfig,
  ITEM_CATEGORY_MAP,
} from "../src/configs/types";
import { parseAsciiLevel } from "../src/core/level-parser";

const ItemIdSchema = z.enum(ALL_ITEM_IDS as [string, ...string[]]);
const CategorySchema = z.enum(ALL_TEASHOP_CATEGORIES as [string, ...string[]]);
const FacilityIdSchema = z.enum(ALL_FACILITY_IDS as [string, ...string[]]);
const DecorIdSchema = z.enum(ALL_DECOR_IDS as [string, ...string[]]);
const ShapeMaskSchema = z.enum(ALL_SHAPE_MASK_IDS as [string, ...string[]]);
const AudioCueIdSchema = z.enum(ALL_AUDIO_CUE_IDS as [string, ...string[]]);

const SideStacksSchema = z
  .object({
    left: z.array(z.string().min(1).max(4)).max(5),
    right: z.array(z.string().min(1).max(4)).max(5),
  })
  .strict();

const WaveSchema = z
  .object({
    layers: z
      .array(z.array(z.string().min(1)).min(2))
      .min(1)
      .max(6),
    legend: z.record(z.string().length(1), ItemIdSchema),
    sideStackCount: z.number().int().min(0).max(5).optional(),
    sideStacks: SideStacksSchema.optional(),
  })
  .strict();

const AsciiLevelSchema = z
  .object({
    id: z.string().min(4),
    index: z.number().int().min(0).max(79),
    chapter: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]),
    stageNumber: z.number().int().min(1).max(80),
    title: z.string().min(2).max(8),
    adProtected: z.boolean(),
    isBoss: z.boolean().optional(),
    shapeTag: ShapeMaskSchema.optional(),
    sideStackCount: z.number().int().min(0).max(5).optional(),
    sideStacks: SideStacksSchema.optional(),
    tutorialMode: z
      .enum(["first_match", "blocker_lesson", "tray_pressure", "undo_intro"])
      .optional(),
    cols: z.number().int().min(3).max(6),
    rows: z.number().int().min(3).max(8),
    layers: z
      .array(z.array(z.string().min(1)).min(2))
      .min(1)
      .max(6),
    legend: z.record(z.string().length(1), ItemIdSchema),
    extraWaves: z.array(WaveSchema).min(1).max(3).optional(),
    difficultyBand: z
      .object({
        minBotWinRate: z.number().min(0).max(1),
        maxBotWinRate: z.number().min(0).max(1),
      })
      .strict(),
  })
  .strict()
  .refine((lvl) => (lvl.index <= 2 ? lvl.adProtected === true : true))
  .refine((lvl) => lvl.stageNumber === lvl.index + 1);

const FacilitySchema = z
  .object({
    id: FacilityIdSchema,
    name: z.string().min(2).max(5),
    shortTag: z.string().min(2).max(3),
    category: CategorySchema,
    spriteId: z.enum([
      "facility_teabar",
      "facility_bento",
      "facility_water",
      "facility_cooler",
      "facility_dessert",
      "facility_snack",
    ]),
    segmentCosts: z.tuple([
      z.number().int().positive(),
      z.number().int().positive(),
      z.number().int().positive(),
      z.number().int().positive(),
      z.number().int().positive(),
    ]),
    levelCostStep: z.number().int().positive(),
    maxLevel: z.number().int().min(5).max(99),
    unlockItemId: ItemIdSchema,
    milestoneItemIds: z.array(ItemIdSchema).min(1),
    sugarGemReward: z.number().int().nonnegative(),
    coinBonusPerStage: z.number().int().nonnegative(),
    defaultPreviewState: z
      .object({
        level: z.number().int().min(1),
        segmentsLit: z.union([
          z.literal(0),
          z.literal(1),
          z.literal(2),
          z.literal(3),
          z.literal(4),
        ]),
      })
      .strict(),
  })
  .strict();

const TeashopItemSchema = z
  .object({
    id: ItemIdSchema,
    name: z.string().min(2).max(5),
    tagLine: z.string().min(2).max(5),
    category: CategorySchema,
    facilityId: FacilityIdSchema,
    unlockByDefault: z.boolean(),
    accentHex: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
    foleyCue: z.enum(["land_ceramic", "land_soft", "land_click", "land_tin", "tea_bubble"]),
    priceCoins: z.number().int().positive(),
  })
  .strict();

const ShopDecorSchema = z
  .object({
    id: DecorIdSchema,
    name: z.string().min(2).max(5),
    tagLine: z.string().min(2).max(5),
    costCoins: z.number().int().nonnegative(),
    costSugarGems: z.number().int().nonnegative(),
    unlockedByDefault: z.boolean(),
    accentHex: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  })
  .strict();

const FacilitiesCatalogSchema = z
  .object({
    facilities: z.array(FacilitySchema).length(ALL_FACILITY_IDS.length),
    items: z.array(TeashopItemSchema).length(ALL_ITEM_IDS.length),
    decors: z.array(ShopDecorSchema).length(ALL_DECOR_IDS.length),
  })
  .strict();

const AudioCueSchema = z
  .object({
    cueId: AudioCueIdSchema,
    baseFreqHz: z.number().positive(),
    durationMs: z.number().positive(),
    timbre: z.enum(["wood", "soft", "ceramic", "click", "tin", "chime", "bubble"]),
  })
  .strict();

const SheetMetaSchema = z
  .object({
    file: z.string().min(3),
    width: z.number().int().positive(),
    height: z.number().int().positive(),
  })
  .strict();

const AtlasFrameSchema = z
  .object({
    atlas: z.enum(["tiles", "ui"]),
    x: z.number().int().nonnegative(),
    y: z.number().int().nonnegative(),
    w: z.number().int().positive(),
    h: z.number().int().positive(),
    kind: z.enum(["sticker", "chalk", "avatar_crop"]).optional(),
    probes: z
      .array(z.tuple([z.number().int().nonnegative(), z.number().int().nonnegative()]))
      .optional(),
  })
  .strict();

const CozyAtlasSchema = z
  .object({
    version: z.literal(4),
    backgroundShop2x: SheetMetaSchema,
    sheets: z
      .object({
        tiles: SheetMetaSchema,
        ui: SheetMetaSchema,
      })
      .strict(),
    frames: z.record(z.string(), AtlasFrameSchema),
  })
  .strict();

const FontMetricsSchema = z
  .object({
    fontFamily: z.string().min(1).optional(),
    unitsPerEm: z.number().int().positive(),
    ascender: z.number(),
    descender: z.number(),
    defaultAdvanceWidth: z.number().positive().optional(),
    advanceWidths: z.record(z.string().min(1), z.number().nonnegative()),
  })
  .strict();

const CHAPTER_FILES = ["ch1.json", "ch2.json", "ch3.json", "ch4.json", "ch5.json"] as const;

function readJson(filePath: string): unknown {
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

function verifyWaveLegendAndTriplets(lvl: AsciiLevelConfig, waveIdx: number): void {
  const desk = parseAsciiLevel(lvl, waveIdx);
  if (desk.items.length === 0 || desk.items.length % 3 !== 0) {
    throw new Error(
      `Level ${lvl.id} wave ${waveIdx + 1}: item count ${desk.items.length} must be a positive multiple of 3`,
    );
  }
  const activeTypes = new Set(desk.items.map((i) => i.itemType));
  const legend = waveIdx === 0 ? lvl.legend : (lvl.extraWaves?.[waveIdx - 1]?.legend ?? {});
  for (const [k, itemType] of Object.entries(legend)) {
    if (!activeTypes.has(itemType)) {
      throw new Error(
        `Level ${lvl.id} wave ${waveIdx + 1}: unused legend key "${k}" -> "${itemType}"`,
      );
    }
  }
}

function validateLevels(root: string): number {
  const allLevels: AsciiLevelConfig[] = [];
  CHAPTER_FILES.forEach((file, chIdx) => {
    const expectedChapter = chIdx + 1;
    const parsed = z
      .array(AsciiLevelSchema)
      .length(16)
      .parse(readJson(path.join(root, "assets/levels", file)));
    for (const lvl of parsed) {
      if (lvl.chapter !== expectedChapter) {
        throw new Error(`Level ${lvl.id} in ${file} has chapter ${lvl.chapter}`);
      }
      allLevels.push(lvl as unknown as AsciiLevelConfig);
    }
  });

  allLevels.forEach((lvl, idx) => {
    if (lvl.index !== idx) {
      throw new Error(`Expected level index ${idx}, got ${lvl.index} (${lvl.id})`);
    }
    const totalWaves = 1 + (lvl.extraWaves?.length ?? 0);
    for (let w = 0; w < totalWaves; w += 1) {
      verifyWaveLegendAndTriplets(lvl, w);
    }
  });
  return allLevels.length;
}

function validateFacilitiesAndAudio(root: string): void {
  const catalog = FacilitiesCatalogSchema.parse(
    readJson(path.join(root, "assets/configs/facilities.json")),
  );
  const facSet = new Set(catalog.facilities.map((f) => f.id));
  if (facSet.size !== ALL_FACILITY_IDS.length) {
    throw new Error("Duplicate facility IDs in facilities.json");
  }
  for (const item of catalog.items) {
    if (ITEM_CATEGORY_MAP[item.id as keyof typeof ITEM_CATEGORY_MAP] !== item.category) {
      throw new Error(`Item ${item.id} category mismatch with ITEM_CATEGORY_MAP`);
    }
  }

  const audioList = z
    .array(AudioCueSchema)
    .length(ALL_AUDIO_CUE_IDS.length)
    .parse(readJson(path.join(root, "assets/configs/audio.json")));
  const audioSet = new Set(audioList.map((a) => a.cueId));
  if (audioSet.size !== ALL_AUDIO_CUE_IDS.length) {
    throw new Error("Duplicate or missing cueIds in audio.json");
  }
}

function validateOflLicense(root: string): void {
  const oflPath = path.join(root, "assets/fonts/OFL.txt");
  if (!fs.existsSync(oflPath) || fs.statSync(oflPath).size < 100) {
    throw new Error("Missing or empty assets/fonts/OFL.txt license file");
  }
}

function validateCozyAtlas(root: string): void {
  const atlasPath = path.join(root, "assets/configs/cozy-atlas.json");
  if (!fs.existsSync(atlasPath)) return;
  const manifest = CozyAtlasSchema.parse(readJson(atlasPath));
  for (const spriteId of ALL_COZY_SPRITE_IDS) {
    const frame = manifest.frames[spriteId];
    if (!frame) {
      throw new Error(`cozy-atlas.json missing required frame "${spriteId}"`);
    }
    const sheet = manifest.sheets[frame.atlas];
    if (frame.x + frame.w > sheet.width || frame.y + frame.h > sheet.height) {
      throw new Error(`Frame "${spriteId}" exceeds ${frame.atlas} sheet bounds`);
    }
  }
}

function validateFontMetrics(root: string): void {
  const metricsPath = path.join(root, "assets/configs/font-metrics.json");
  if (!fs.existsSync(metricsPath)) return;
  const metrics = FontMetricsSchema.parse(readJson(metricsPath));
  if (Object.keys(metrics.advanceWidths).length < 50) {
    throw new Error("font-metrics.json advanceWidths table unexpectedly sparse");
  }
}

function validateAtlasAndFontArtifacts(root: string): void {
  validateOflLicense(root);
  validateCozyAtlas(root);
  validateFontMetrics(root);
}

function main(): void {
  const root = process.cwd();
  const levelCount = validateLevels(root);
  validateFacilitiesAndAudio(root);
  validateAtlasAndFontArtifacts(root);

  process.stdout.write(
    `[schema:validate] PASS — ${levelCount} teashop levels, 6 facilities, 18 items, 23 audio cues, atlas/font schemas & OFL.txt verified.\n`,
  );
}

main();
