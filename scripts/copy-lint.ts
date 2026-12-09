import fs from "node:fs";
import path from "node:path";
import type { CopyCatalog, TrinketConfig } from "../src/configs/types";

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
  "dailyDesk",
  "nextStage",
  "rewindThree",
  "restartNow",
  "undoLabel",
  "shuffleLabel",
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

  if (errors.length > 0) {
    for (const err of errors) process.stderr.write(`[copy:lint] FAIL: ${err}\n`);
    process.exitCode = 1;
    return;
  }

  process.stdout.write(
    `[copy:lint] PASS — ${Object.keys(copy).length} copy strings & ${trinkets.length} trinket notes verified (zero AI cliches).\n`,
  );
}

main();
