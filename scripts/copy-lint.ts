import fs from "node:fs";
import path from "node:path";
import type {
  AsciiLevelConfig,
  CopyCatalog,
  FacilitiesCatalog,
  FontMetricsTable,
} from "../src/configs/types";

const FORBIDDEN_TOKENS = [
  "清爽度",
  "心流",
  "沉浸",
  "温润",
  "结界",
  "赋能",
  "极致",
  "干脆利落",
  "潮玩",
  "炉火纯青",
  "登峰造极",
  "柳暗花明",
  "妙手回春",
  "行云流水",
  "工位",
  "下班",
  "打卡",
  "加班",
  "合同",
  "公章",
  "报销",
  "薪水",
  "晋升",
  "悬赏",
  "准点",
  "收工",
  "开工",
  "职场",
  "\u6a58\u732b",
  "\u732b\u54aa",
  "\u64b8\u732b",
  "\u732b\u722a",
  "～",
  "~",
  "①",
  "②",
  "③",
  "!!",
  "！！",
] as const;

const SHELF_SHORT_TAG_KEYS: ReadonlyArray<keyof CopyCatalog> = [
  "shelfCooler",
  "shelfTeabar",
  "shelfWater",
  "shelfBento",
  "shelfDessert",
  "shelfSnack",
];

const CHAPTER_FILES = ["ch1.json", "ch2.json", "ch3.json", "ch4.json", "ch5.json"] as const;
const DYNAMIC_UI_CHARS = "OPEN0123456789.KLv第关+/×?";

function checkForbiddenWords(label: string, text: string, errors: string[]): void {
  for (const token of FORBIDDEN_TOKENS) {
    if (text.includes(token)) {
      errors.push(`${label} contains forbidden token "${token}": "${text}"`);
    }
  }
}

function checkCharBounds(
  label: string,
  text: string,
  minChars: number,
  maxChars: number,
  errors: string[],
): void {
  const len = [...text].length;
  if (len < minChars || len > maxChars) {
    errors.push(`${label} ("${text}") length ${len} outside ${minChars}..${maxChars} chars`);
  }
}

function lintCopyCatalog(copy: CopyCatalog, chars: Set<string>, errors: string[]): void {
  const shortTagKeySet = new Set<string>(SHELF_SHORT_TAG_KEYS);
  for (const [key, value] of Object.entries(copy)) {
    if (typeof value !== "string") continue;
    checkForbiddenWords(`copy.${key}`, value, errors);
    const maxLen = shortTagKeySet.has(key) ? 3 : 5;
    checkCharBounds(`copy.${key}`, value, 2, maxLen, errors);
    collectChars(value, chars);
  }
}

function lintFacilitiesCatalog(
  catalog: FacilitiesCatalog,
  chars: Set<string>,
  errors: string[],
): void {
  for (const fac of catalog.facilities) {
    checkForbiddenWords(`facility.${fac.id}.name`, fac.name, errors);
    checkForbiddenWords(`facility.${fac.id}.shortTag`, fac.shortTag, errors);
    checkCharBounds(`facility.${fac.id}.name`, fac.name, 2, 5, errors);
    checkCharBounds(`facility.${fac.id}.shortTag`, fac.shortTag, 2, 3, errors);
    collectChars(fac.name, chars);
    collectChars(fac.shortTag, chars);
  }
  for (const item of catalog.items) {
    checkForbiddenWords(`item.${item.id}.name`, item.name, errors);
    checkForbiddenWords(`item.${item.id}.tagLine`, item.tagLine, errors);
    checkCharBounds(`item.${item.id}.name`, item.name, 2, 5, errors);
    checkCharBounds(`item.${item.id}.tagLine`, item.tagLine, 2, 5, errors);
    collectChars(item.name, chars);
    collectChars(item.tagLine, chars);
  }
  for (const decor of catalog.decors) {
    checkForbiddenWords(`decor.${decor.id}.name`, decor.name, errors);
    checkForbiddenWords(`decor.${decor.id}.tagLine`, decor.tagLine, errors);
    checkCharBounds(`decor.${decor.id}.name`, decor.name, 2, 5, errors);
    checkCharBounds(`decor.${decor.id}.tagLine`, decor.tagLine, 2, 5, errors);
    collectChars(decor.name, chars);
    collectChars(decor.tagLine, chars);
  }
}

function lintLevelTitles(root: string, chars: Set<string>, errors: string[]): number {
  let count = 0;
  for (const file of CHAPTER_FILES) {
    const fullPath = path.join(root, "assets/levels", file);
    if (!fs.existsSync(fullPath)) continue;
    const levels = JSON.parse(fs.readFileSync(fullPath, "utf8")) as AsciiLevelConfig[];
    for (const lvl of levels) {
      checkForbiddenWords(`level.${lvl.id}.title`, lvl.title, errors);
      checkCharBounds(`level.${lvl.id}.title`, lvl.title, 2, 5, errors);
      collectChars(lvl.title, chars);
      count += 1;
    }
  }
  return count;
}

function collectChars(text: string, out: Set<string>): void {
  for (const ch of text) {
    if (ch.trim().length > 0) {
      out.add(ch);
    }
  }
}

function verifyFontGlyphCoverage(
  root: string,
  requiredChars: ReadonlySet<string>,
  errors: string[],
): number {
  const metricsPath = path.join(root, "assets/configs/font-metrics.json");
  if (!fs.existsSync(metricsPath)) {
    errors.push("Missing assets/configs/font-metrics.json required for 100% glyph coverage check");
    return 0;
  }
  const metrics = JSON.parse(fs.readFileSync(metricsPath, "utf8")) as FontMetricsTable;
  const missing: string[] = [];
  for (const ch of requiredChars) {
    const adv = metrics.advanceWidths[ch];
    if (typeof adv !== "number" || adv <= 0) {
      missing.push(ch);
    }
  }
  if (missing.length > 0) {
    errors.push(
      `wco-rounded.ttf / font-metrics.json missing ${missing.length} chars: ${missing.join("")}`,
    );
  }
  return requiredChars.size;
}

function main(): void {
  const root = process.cwd();
  const copy = JSON.parse(
    fs.readFileSync(path.join(root, "assets/copy/zh-CN.json"), "utf8"),
  ) as CopyCatalog;
  const catalog = JSON.parse(
    fs.readFileSync(path.join(root, "assets/configs/facilities.json"), "utf8"),
  ) as FacilitiesCatalog;

  const errors: string[] = [];
  const requiredChars = new Set<string>();
  collectChars(DYNAMIC_UI_CHARS, requiredChars);

  lintCopyCatalog(copy, requiredChars, errors);
  lintFacilitiesCatalog(catalog, requiredChars, errors);
  const levelCount = lintLevelTitles(root, requiredChars, errors);
  const glyphCount = verifyFontGlyphCoverage(root, requiredChars, errors);

  if (errors.length > 0) {
    for (const err of errors) {
      process.stderr.write(`[copy:lint] FAIL: ${err}\n`);
    }
    process.exitCode = 1;
    return;
  }

  process.stdout.write(
    `[copy:lint] PASS — ${Object.keys(copy).length} copy strings, ${catalog.facilities.length} shelves, ${catalog.items.length} items, ${levelCount} level titles & ${glyphCount} font glyphs verified.\n`,
  );
}

main();
