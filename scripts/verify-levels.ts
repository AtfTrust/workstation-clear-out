import fs from "node:fs";
import path from "node:path";
import type { AsciiLevelConfig } from "../src/configs/types";
import { type DifficultyAuditResult, auditLevelDifficulty } from "../src/core/solver";

const CHAPTER_FILES = ["ch1.json", "ch2.json", "ch3.json", "ch4.json", "ch5.json"] as const;

function isLevelValid(
  cfg: AsciiLevelConfig,
  audit: DifficultyAuditResult,
  prevWinRate: number,
): boolean {
  const inBand =
    audit.botWinRate >= cfg.difficultyBand.minBotWinRate &&
    audit.botWinRate <= cfg.difficultyBand.maxBotWinRate;
  const progressive = cfg.index <= 1 ? audit.botWinRate >= 0.98 : audit.botWinRate < prevWinRate;
  return audit.solvable && inBand && progressive;
}

function formatAuditLine(cfg: AsciiLevelConfig, audit: DifficultyAuditResult, ok: boolean): string {
  const num = String(cfg.stageNumber).padStart(3, "0");
  const items = String(audit.totalItems).padStart(2, " ");
  const types = String(audit.distinctTypes).padStart(2, " ");
  const layers = String(cfg.layers.length);
  const win = (audit.botWinRate * 100).toFixed(2).padStart(6, " ");
  const sol = audit.solvable ? "YES" : "NO ";
  return `[verify:levels] #${num} ${cfg.id} (${cfg.title}) | L=${layers} Items=${items} Types=${types} | Solvable=${sol} | BotWin=${win}% | ${ok ? "PASS" : "FAIL"}\n`;
}

function loadAllCampaignLevels(root: string): AsciiLevelConfig[] {
  const all: AsciiLevelConfig[] = [];
  for (const file of CHAPTER_FILES) {
    const levels = JSON.parse(
      fs.readFileSync(path.join(root, "assets/levels", file), "utf8"),
    ) as AsciiLevelConfig[];
    all.push(...levels);
  }
  return all;
}

function main(): void {
  const allLevels = loadAllCampaignLevels(process.cwd());
  if (allLevels.length !== 100) {
    process.stderr.write(`[verify:levels] FAIL: expected 100 levels, got ${allLevels.length}\n`);
    process.exitCode = 1;
    return;
  }

  let failed = false;
  let prevWinRate = 1.01;

  for (const cfg of allLevels) {
    const audit = auditLevelDifficulty(cfg, 400);
    const ok = isLevelValid(cfg, audit, prevWinRate);
    if (!ok) failed = true;
    if (cfg.index >= 1) prevWinRate = audit.botWinRate;
    process.stdout.write(formatAuditLine(cfg, audit, ok));
  }

  if (failed) process.exitCode = 1;
}

main();
