import fs from "node:fs";
import path from "node:path";
import { z } from "zod";

const SlideDirectionSchema = z.enum(["UP", "DOWN", "LEFT", "RIGHT"]);
const ItemCategorySchema = z.enum([
  "coffee_cup", "sticky_note", "keycap", "paperclip",
  "wireless_mouse", "stapler", "usb_drive", "earbuds",
  "energy_drink", "binder_clip", "desk_cactus", "rubber_duck"
]);
const ThemeSchema = z.enum(["act1_morning", "act2_overtime", "act3_friday"]);
const BundleSchema = z.enum(["main-boot", "theme-act2", "audio-dialect"]);

const LevelConfigSchema = z
  .object({
    levelId: z.number().int().min(1),
    title: z.string().min(2).max(24),
    themeId: ThemeSchema,
    bundleName: BundleSchema,
    baseSeed: z.number().int().positive(),
    targetDurationSec: z.literal(120),
    adProtected: z.boolean(),
    zeroTextFingerGuideTaps: z.number().int().min(0).max(2),
    itemPool: z.array(ItemCategorySchema).min(3).max(12),
    waves: z.array(z.object({
      startRatio: z.number().min(0).max(1),
      endRatio: z.number().min(0).max(1),
      windowTriplets: z.number().int().min(1).max(4),
      interleaveDepth: z.number().int().min(1).max(3)
    })).min(1),
    slots: z.array(z.object({
      slotId: z.string().min(3),
      layer: z.number().int().min(0).max(2),
      col: z.number().int().min(0).max(6),
      row: z.number().int().min(0).max(6),
      widthUnits: z.number().int().min(1).max(2),
      heightUnits: z.number().int().min(1).max(2),
      preferredDirection: SlideDirectionSchema
    })).min(9)
  })
  .refine((lvl) => lvl.slots.length % 3 === 0)
  .refine((lvl) => (lvl.levelId <= 3 ? lvl.adProtected === true : true));

function main(): void {
  const cfgDir = path.resolve(process.cwd(), "assets/configs");
  const levels = z.array(LevelConfigSchema).min(15).parse(
    JSON.parse(fs.readFileSync(path.join(cfgDir, "levels.json"), "utf8"))
  );
  process.stdout.write(`[schema:validate] OK — ${levels.length} levels validated.\n`);
}

main();
