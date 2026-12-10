import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import { ALL_ITEM_IDS, type AsciiLevelConfig, ITEM_SUITE_MAP } from "../src/configs/types";
import { parseAsciiLevel } from "../src/core/level-parser";

const ItemIdSchema = z.enum(ALL_ITEM_IDS as [string, ...string[]]);
const SuiteSchema = z.enum(["tea_break", "paperwork", "digital_gear", "cozy_slack"]);

const WaveSchema = z.object({
  layers: z
    .array(z.array(z.string().min(1)).min(2))
    .min(1)
    .max(6),
  legend: z.record(z.string().length(1), ItemIdSchema),
});

const AsciiLevelSchema = z
  .object({
    id: z.string().min(4),
    index: z.number().int().min(0).max(79),
    chapter: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]),
    stageNumber: z.number().int().min(1).max(80),
    title: z.string().min(1).max(8),
    adProtected: z.boolean(),
    isBoss: z.boolean().optional(),
    parTimeSec: z.number().int().min(45).max(360).optional(),
    shapeTag: z.string().min(2).max(20).optional(),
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
    difficultyBand: z.object({
      minBotWinRate: z.number().min(0).max(1),
      maxBotWinRate: z.number().min(0).max(1),
    }),
  })
  .refine((lvl) => (lvl.index <= 2 ? lvl.adProtected === true : true))
  .refine((lvl) => lvl.stageNumber === lvl.index + 1);

const TrinketSchema = z.object({
  id: ItemIdSchema,
  suite: SuiteSchema,
  name: z.string().min(2).max(8),
  note: z.string().min(4).max(20),
  atlasIndex: z.number().int().min(0).max(23),
  accentHex: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  foleyCue: z.enum(["land_ceramic", "land_soft", "land_click", "land_tin"]),
  defaultPos: z.object({
    xRatio: z.number().min(0.05).max(0.95),
    yRatio: z.number().min(0.45).max(0.9),
  }),
});

const CHAPTER_FILES = ["ch1.json", "ch2.json", "ch3.json", "ch4.json", "ch5.json"] as const;

function verifyWaveLegendClean(lvl: AsciiLevelConfig, waveIdx: number): void {
  const desk = parseAsciiLevel(lvl, waveIdx);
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

function main(): void {
  const root = process.cwd();
  const allLevels: AsciiLevelConfig[] = [];

  CHAPTER_FILES.forEach((file, chIdx) => {
    const expectedChapter = chIdx + 1;
    const parsed = z
      .array(AsciiLevelSchema)
      .length(16)
      .parse(JSON.parse(fs.readFileSync(path.join(root, "assets/levels", file), "utf8")));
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
      verifyWaveLegendClean(lvl, w);
    }
  });

  const trinkets = z
    .array(TrinketSchema)
    .length(24)
    .parse(JSON.parse(fs.readFileSync(path.join(root, "assets/configs/trinkets.json"), "utf8")));

  trinkets.forEach((t, idx) => {
    if (t.atlasIndex !== idx) {
      throw new Error(`Trinket ${t.id} expected atlasIndex ${idx}, got ${t.atlasIndex}`);
    }
    if (ITEM_SUITE_MAP[t.id as keyof typeof ITEM_SUITE_MAP] !== t.suite) {
      throw new Error(`Trinket ${t.id} suite mismatch with ITEM_SUITE_MAP`);
    }
  });

  process.stdout.write(
    `[schema:validate] PASS — ${allLevels.length} multi-wave/irregular levels (5 themes) & ${trinkets.length} correlated trinkets validated.\n`,
  );
}

main();
