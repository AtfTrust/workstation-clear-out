import fs from "node:fs";
import path from "node:path";
import { type AsciiLevelConfig, CORE_ITEM_IDS } from "../src/configs/types";
import { type DifficultyAuditResult, auditLevelDifficulty } from "../src/core/solver";
import type { DifficultyDesignEntry } from "./craft-levels";

const CHAPTER_FILES = ["ch1.json", "ch2.json", "ch3.json", "ch4.json", "ch5.json"] as const;

function countFilledLayerTokens(lines: readonly string[] | undefined): number {
  if (!lines) return 0;
  let count = 0;
  for (const line of lines) {
    for (const tok of line.trim().split(/\s+/)) {
      if (tok && tok !== ".") count += 1;
    }
  }
  return count;
}

function isPlainLegendToken(tok: string): boolean {
  return tok === "." || (tok.length === 1 && tok !== "#" && tok !== "@");
}

function hasOnlyPlainSingleKeys(lines: readonly string[] | undefined): boolean {
  if (!lines) return false;
  return lines.every((line) => line.trim().split(/\s+/).every(isPlainLegendToken));
}

function verifyStage18LayerGeometry(cfg: AsciiLevelConfig): boolean {
  if (cfg.cols !== 6 || cfg.rows !== 5 || cfg.layers.length !== 3) return false;
  const [l0, l1, l2] = cfg.layers;
  if (countFilledLayerTokens(l0) !== 30 || !hasOnlyPlainSingleKeys(l0)) return false;
  if (countFilledLayerTokens(l1) !== 20 || !hasOnlyPlainSingleKeys(l1)) return false;
  if (countFilledLayerTokens(l2) !== 12 || !hasOnlyPlainSingleKeys(l2)) return false;
  return true;
}

function verifyStage18Benchmark(cfg: AsciiLevelConfig, audit: DifficultyAuditResult): boolean {
  if (!verifyStage18LayerGeometry(cfg)) return false;
  if (cfg.sideStackCount !== 5) return false;
  if (cfg.sideStacks?.left.length !== 5 || cfg.sideStacks.right.length !== 5) return false;
  if (audit.totalItems !== 72 || audit.distinctTypes !== 6) return false;

  const coreSet = new Set<string>(CORE_ITEM_IDS);
  const legendItems = Object.values(cfg.legend);
  return legendItems.length === 6 && legendItems.every((id) => coreSet.has(id));
}

function verifyProgressionInvariants(
  cfg: AsciiLevelConfig,
  design: DifficultyDesignEntry,
  audit: DifficultyAuditResult,
): boolean {
  if (cfg.cols > 6 || cfg.rows > 5) return false;
  if (audit.totalItems <= 0 || audit.totalItems % 3 !== 0) return false;
  if (cfg.stageNumber === 1 && audit.totalItems !== 18) return false;
  if (cfg.stageNumber === 18 && !verifyStage18Benchmark(cfg, audit)) return false;
  if (design.role === "boss" && audit.totalItems !== 108) return false;
  return true;
}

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
  if (!verifyProgressionInvariants(cfg, design, audit)) return false;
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
  const stacks = String(cfg.sideStackCount ?? 0);
  const nov = (audit.noviceWinRate * 100).toFixed(0).padStart(3, " ");
  const grd = (audit.greedyWinRate * 100).toFixed(0).padStart(0).padStart(3, " ");
  const tac = (audit.tacticianWinRate * 100).toFixed(0).padStart(3, " ");
  const wgt = (audit.weightedWinRate * 100).toFixed(1).padStart(5, " ");
  const role = design.role.padEnd(10, " ");
  return `[verify:levels] #${num} [${role}] ${cfg.title} | W=${waves} Stk=${stacks} Items=${items} Types=${types} | Nov=${nov}% Grd=${grd}% Tac=${tac}% Mix=${wgt}% | ${ok ? "PASS" : "FAIL"}\n`;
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

  if (failed) {
    process.exitCode = 1;
    return;
  }
  process.stdout.write(
    "[verify:levels] PASS — All 80 tea-shop stages (including Stage 18 72-tile benchmark & 5×108-tile Boss finales) are 100% zero-prop DFS solvable and match sawtooth targets.\n",
  );
}

main();
