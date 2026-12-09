import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import { ALL_ITEM_IDS, type AsciiLevelConfig } from "../src/configs/types";
import { parseAsciiLevel } from "../src/core/level-parser";

const ItemIdSchema = z.enum(ALL_ITEM_IDS as [string, ...string[]]);

const AsciiLevelSchema = z
  .object({
    id: z.string().min(4),
    index: z.number().int().min(0).max(17),
    day: z.enum(["mon", "tue"]),
    clock: z.string().regex(/^\d{2}:\d{2}$/),
    title: z.string().min(1).max(8),
    adProtected: z.boolean(),
    tutorialMode: z
      .enum(["first_match", "blocker_lesson", "tray_pressure", "undo_intro"])
      .optional(),
    cols: z.number().int().min(3).max(6),
    rows: z.number().int().min(3).max(8),
    layout: z.array(z.string().min(1)).min(3),
    legend: z.record(z.string().length(1), ItemIdSchema),
    difficultyBand: z.object({
      minBotWinRate: z.number().min(0).max(1),
      maxBotWinRate: z.number().min(0).max(1),
    }),
  })
  .refine((lvl) => (lvl.index <= 3 ? lvl.adProtected === true : true));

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

function main(): void {
  const root = process.cwd();
  const mon = z
    .array(AsciiLevelSchema)
    .length(9)
    .parse(JSON.parse(fs.readFileSync(path.join(root, "assets/levels/mon.json"), "utf8")));
  const tue = z
    .array(AsciiLevelSchema)
    .length(9)
    .parse(JSON.parse(fs.readFileSync(path.join(root, "assets/levels/tue.json"), "utf8")));

  const allLevels = [...mon, ...tue] as unknown as AsciiLevelConfig[];
  allLevels.forEach((lvl, idx) => {
    if (lvl.index !== idx) {
      throw new Error(`Expected level index ${idx}, got ${lvl.index} (${lvl.id})`);
    }
    parseAsciiLevel(lvl);
  });

  const trinkets = z
    .array(TrinketSchema)
    .length(12)
    .parse(JSON.parse(fs.readFileSync(path.join(root, "assets/configs/trinkets.json"), "utf8")));

  process.stdout.write(
    `[schema:validate] PASS — ${allLevels.length} ASCII levels & ${trinkets.length} trinkets validated.\n`,
  );
}

main();
