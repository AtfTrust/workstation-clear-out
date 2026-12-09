import fs from "node:fs";
import path from "node:path";
import type { AsciiLevelConfig } from "../src/configs/types";
import { type DifficultyAuditResult, auditLevelDifficulty } from "../src/core/solver";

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
  const num = String(cfg.stageNumber).padStart(2, "0");
  const items = String(audit.totalItems).padStart(2, " ");
  const types = String(audit.distinctTypes).padStart(2, " ");
  const layers = String(cfg.layers.length);
  const win = (audit.botWinRate * 100).toFixed(1).padStart(5, " ");
  const sol = audit.solvable ? "YES" : "NO ";
  return `[verify:levels] #${num} ${cfg.id} (${cfg.title}) | Layers=${layers} Items=${items} Types=${types} | Solvable=${sol} | BotWin=${win}% | ${ok ? "PASS" : "FAIL"}\n`;
}

function main(): void {
  const root = process.cwd();
  const ch1 = JSON.parse(
    fs.readFileSync(path.join(root, "assets/levels/mon.json"), "utf8"),
  ) as AsciiLevelConfig[];
  const ch2 = JSON.parse(
    fs.readFileSync(path.join(root, "assets/levels/tue.json"), "utf8"),
  ) as AsciiLevelConfig[];

  let failed = false;
  let prevWinRate = 1.01;

  for (const cfg of [...ch1, ...ch2]) {
    const audit = auditLevelDifficulty(cfg, 400);
    const ok = isLevelValid(cfg, audit, prevWinRate);
    if (!ok) failed = true;
    if (cfg.index >= 1) prevWinRate = audit.botWinRate;
    process.stdout.write(formatAuditLine(cfg, audit, ok));
  }

  if (failed) process.exitCode = 1;
}

main();
