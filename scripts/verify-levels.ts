import fs from "node:fs";
import path from "node:path";
import type { AsciiLevelConfig } from "../src/configs/types";
import { type DifficultyAuditResult, auditLevelDifficulty } from "../src/core/solver";
import type { DifficultyDesignEntry } from "./craft-levels";

const CHAPTER_FILES = ["ch1.json", "ch2.json", "ch3.json", "ch4.json", "ch5.json"] as const;

function verifySawtoothAndBossRules(
  cfg: AsciiLevelConfig,
  design: DifficultyDesignEntry,
  winRate: number,
  prevWin: number,
): boolean {
  if (design.role === "boss") {
    const hasExtraWaves = Boolean(cfg.isBoss && cfg.extraWaves && cfg.extraWaves.length > 0);
    return hasExtraWaves && winRate <= prevWin - 0.015;
  }
  if (design.role === "spike") return winRate <= prevWin - 0.015;
  if (design.role === "breather") return winRate >= prevWin + 0.02;
  return true;
}

function verifyAgainstDesignTable(
  cfg: AsciiLevelConfig,
  design: DifficultyDesignEntry,
  audit: DifficultyAuditResult,
  prevWin: number,
): boolean {
  if (!audit.solvable || audit.distinctTypes < design.minTypes) return false;
  if (cfg.stageNumber >= 3 && audit.tacticianWinRate <= audit.noviceWinRate) return false;
  if (audit.weightedWinRate < design.minWin || audit.weightedWinRate > design.maxWin) return false;
  return verifySawtoothAndBossRules(cfg, design, audit.weightedWinRate, prevWin);
}

function formatAuditLine(
  cfg: AsciiLevelConfig,
  design: DifficultyDesignEntry,
  audit: DifficultyAuditResult,
  ok: boolean,
): string {
  const num = String(cfg.stageNumber).padStart(2, "0");
  const items = String(audit.totalItems).padStart(3, " ");
  const types = String(audit.distinctTypes).padStart(2, " ");
  const waves = String(1 + (cfg.extraWaves?.length ?? 0));
  const nov = (audit.noviceWinRate * 100).toFixed(0).padStart(3, " ");
  const grd = (audit.greedyWinRate * 100).toFixed(0).padStart(3, " ");
  const tac = (audit.tacticianWinRate * 100).toFixed(0).padStart(3, " ");
  const wgt = (audit.weightedWinRate * 100).toFixed(1).padStart(5, " ");
  const role = design.role.padEnd(8, " ");
  return `[verify:levels] #${num} [${role}] ${cfg.title} | W=${waves} Items=${items} Types=${types} | Nov=${nov}% Grd=${grd}% Tac=${tac}% Mix=${wgt}% | ${ok ? "PASS" : "FAIL"}\n`;
}

function loadAllLevels(root: string): AsciiLevelConfig[] {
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
  const root = process.cwd();
  const allLevels = loadAllLevels(root);
  const designCurve = JSON.parse(
    fs.readFileSync(path.join(root, "assets/levels/difficulty-curve.json"), "utf8"),
  ) as DifficultyDesignEntry[];

  if (allLevels.length !== 80 || designCurve.length !== 80) {
    process.stderr.write("[verify:levels] FAIL: expected 80 levels & 80 design curve targets\n");
    process.exitCode = 1;
    return;
  }

  let failed = false;
  let prevWin = 1.0;

  allLevels.forEach((cfg, idx) => {
    const design = designCurve[idx];
    if (!design) {
      failed = true;
      return;
    }
    const audit = auditLevelDifficulty(cfg, 120);
    const ok = verifyAgainstDesignTable(cfg, design, audit, prevWin);
    if (!ok) failed = true;
    prevWin = audit.weightedWinRate;
    process.stdout.write(formatAuditLine(cfg, design, audit, ok));
  });

  if (failed) process.exitCode = 1;
}

main();
