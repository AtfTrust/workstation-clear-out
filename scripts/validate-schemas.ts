import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import { ALL_ITEM_IDS, type AsciiLevelConfig } from "../src/configs/types";
import { parseAsciiLevel } from "../src/core/level-parser";

const ItemIdSchema = z.enum(ALL_ITEM_IDS as [string, ...string[]]);

const AsciiLevelSchema = z
  .object({
    id: z.string().min(4),
    index: z.number().int().min(0).max(99),
    chapter: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]),
    stageNumber: z.number().int().min(1).max(100),
    title: z.string().min(1).max(8),
    adProtected: z.boolean(),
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
    difficultyBand: z.object({
      minBotWinRate: z.number().min(0).max(1),
      maxBotWinRate: z.number().min(0).max(1),
    }),
  })
  .refine((lvl) => (lvl.index <= 3 ? lvl.adProtected === true : true))
  .refine((lvl) => lvl.stageNumber === lvl.index + 1);

const TrinketSchema = z.object({
  id: ItemIdSchema,
  name: z.string().min(2).max(8),
  note: z.string().min(4).max(20),
  atlasIndex: z.number().int().min(0).max(11),
  accentHex: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  foleyCue: z.enum(["land_ceramic", "land_soft", "land_click", "land_tin"]),
  defaultPos: z.object({
    xRatio: z.number().min(0.05).max(0.95),
    yRatio: z.number().min(0.45).max(0.9),
  }),
});

const CHAPTER_FILES = ["ch1.json", "ch2.json", "ch3.json", "ch4.json", "ch5.json"] as const;

function verifyNoUnusedLegendKeys(lvl: AsciiLevelConfig): void {
  const desk = parseAsciiLevel(lvl);
  const activeTypes = new Set(desk.items.map((i) => i.itemType));
  for (const [k, itemType] of Object.entries(lvl.legend)) {
    if (!activeTypes.has(itemType)) {
      throw new Error(`Level ${lvl.id}: unused legend key "${k}" -> "${itemType}"`);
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
      .length(20)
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
    verifyNoUnusedLegendKeys(lvl);
  });

  const trinkets = z
    .array(TrinketSchema)
    .length(12)
    .parse(JSON.parse(fs.readFileSync(path.join(root, "assets/configs/trinkets.json"), "utf8")));

  process.stdout.write(
    `[schema:validate] PASS — ${allLevels.length} multi-layer Match-3 levels (5 chapters) & ${trinkets.length} trinkets validated.\n`,
  );
}

main();
