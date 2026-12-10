import fs from "node:fs";
import path from "node:path";
import type { AsciiLevelConfig, CopyCatalog, TrinketConfig } from "../src/configs/types";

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
  "～",
  "~",
  "①",
  "②",
  "③",
  "!!",
  "！！",
] as const;

const BUTTON_KEYS: ReadonlyArray<keyof CopyCatalog> = [
  "startWork",
  "stageSelect",
  "upgradeDesk",
  "dailyDesk",
  "nextStage",
  "rewindThree",
  "restartNow",
  "undoLabel",
  "shuffleLabel",
  "magnetLabel",
  "expandLabel",
  "hintLabel",
  "resumeWork",
  "howToPlay",
  "backToDesk",
];

const HINT_KEYS: ReadonlyArray<keyof CopyCatalog> = [
  "trayFullLessonHint",
  "cheatCard1",
  "cheatCard2",
  "cheatCard3",
  "cheatDone",
];

const CHAPTER_FILES = ["ch1.json", "ch2.json", "ch3.json", "ch4.json", "ch5.json"] as const;

function checkForbiddenWords(label: string, text: string, errors: string[]): void {
  for (const token of FORBIDDEN_TOKENS) {
    if (text.includes(token)) {
      errors.push(`${label} contains forbidden AI-flavored token "${token}": "${text}"`);
    }
  }
}

function checkLengthLimits(
  copy: CopyCatalog,
  keys: ReadonlyArray<keyof CopyCatalog>,
  maxChars: number,
  kindLabel: string,
  errors: string[],
): void {
  for (const key of keys) {
    const val = copy[key];
    if ([...val].length > maxChars) {
      errors.push(`${kindLabel} copy.${key} ("${val}") exceeds ${maxChars} chars`);
    }
  }
}

function lintTrinkets(trinkets: readonly TrinketConfig[], errors: string[]): void {
  for (const trinket of trinkets) {
    checkForbiddenWords(`trinket.${trinket.id}.name`, trinket.name, errors);
    checkForbiddenWords(`trinket.${trinket.id}.note`, trinket.note, errors);
    if ([...trinket.note].length > 20) {
      errors.push(`Trinket ${trinket.id} note ("${trinket.note}") exceeds 20 chars`);
    }
  }
}

function lintLevelTitles(root: string, errors: string[]): number {
  let count = 0;
  for (const file of CHAPTER_FILES) {
    const fullPath = path.join(root, "assets/levels", file);
    if (!fs.existsSync(fullPath)) continue;
    const levels = JSON.parse(fs.readFileSync(fullPath, "utf8")) as AsciiLevelConfig[];
    for (const lvl of levels) {
      checkForbiddenWords(`level.${lvl.id}.title`, lvl.title, errors);
      count += 1;
    }
  }
  return count;
}

function main(): void {
  const root = process.cwd();
  const copy = JSON.parse(
    fs.readFileSync(path.join(root, "assets/copy/zh-CN.json"), "utf8"),
  ) as CopyCatalog;
  const trinkets = JSON.parse(
    fs.readFileSync(path.join(root, "assets/configs/trinkets.json"), "utf8"),
  ) as TrinketConfig[];

  const errors: string[] = [];
  for (const [key, value] of Object.entries(copy)) {
    if (typeof value === "string") checkForbiddenWords(`copy.${key}`, value, errors);
  }
  checkLengthLimits(copy, BUTTON_KEYS, 4, "Button", errors);
  checkLengthLimits(copy, HINT_KEYS, 8, "In-game hint", errors);
  lintTrinkets(trinkets, errors);
  const levelCount = lintLevelTitles(root, errors);

  if (errors.length > 0) {
    for (const err of errors) process.stderr.write(`[copy:lint] FAIL: ${err}\n`);
    process.exitCode = 1;
    return;
  }

  process.stdout.write(
    `[copy:lint] PASS — ${Object.keys(copy).length} copy strings, ${trinkets.length} trinkets & ${levelCount} workplace level titles verified.\n`,
  );
}

main();
