import fs from "node:fs";
import path from "node:path";
import type { LevelConfig } from "../src/configs/types";
import { buildDeterministicBoard } from "../src/core/director/crisis-director";
import { GameSession } from "../src/core/game-session";
import { SeededPRNG } from "../src/core/prng/seeded-prng";
import { listSlidableTiles } from "../src/core/topology/slide-topology";

const BOUNDS = { width: 560, height: 640 };
const SEEDS = 1000;

function computeMedian(values: readonly number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0 ? (sorted[mid] ?? null) : (((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2);
}

function main(): void {
  const levels = JSON.parse(
    fs.readFileSync(path.resolve(process.cwd(), "assets/configs/levels.json"), "utf8")
  ) as LevelConfig[];
  let failed = false;

  for (const cfg of levels) {
    let logicSolved = 0;
    let greedyWins = 0;
    const crisisSamples: number[] = [];

    for (let i = 1; i <= SEEDS; i += 1) {
      const seed = i * 10007;
      const built = buildDeterministicBoard({ config: cfg, seed, bounds: BOUNDS });
      const solver = new GameSession({ config: cfg, seed, bounds: BOUNDS });
      for (const tileId of built.guaranteedSolutionOrder) {
        if (!solver.tapTile(tileId).accepted) break;
        solver.completeFlight(tileId);
      }
      if (solver.getPhase() === "WON") logicSolved += 1;

      const botPrng = new SeededPRNG((seed ^ 0xabcdef01) >>> 0);
      const session = new GameSession({ config: cfg, seed, bounds: BOUNDS });
      let guard = 0;
      while (session.getPhase() === "PLAYING" && guard < 250) {
        guard += 1;
        const slidable = listSlidableTiles(session.getActiveTiles(), BOUNDS);
        if (slidable.length === 0) break;
        const tc = new Map<string, number>();
        for (const s of session.getTraySlots()) tc.set(s.itemType, (tc.get(s.itemType) ?? 0) + 1);
        const maxL = Math.max(...slidable.map((t) => t.layer));
        const topS = slidable.filter((t) => t.layer === maxL);
        const m2 = slidable.filter((t) => (tc.get(t.itemType) ?? 0) === 2);
        const m1 = topS.filter((t) => (tc.get(t.itemType) ?? 0) === 1);
        const chosen = m2.length > 0 ? botPrng.pick(m2) : (m1.length > 0 && botPrng.nextFloat() < 0.85 ? botPrng.pick(m1) : botPrng.pick(topS));
        if (!session.tapTile(chosen.id).accepted) break;
        session.completeFlight(chosen.id);
      }
      if (session.getPhase() === "WON") greedyWins += 1;
      const cr = session.exportTelemetry().firstCrisisProgressRatio;
      if (cr !== null) crisisSamples.push(cr);
    }

    const winPct = (greedyWins / SEEDS) * 100;
    const medPct = (computeMedian(crisisSamples) ?? -1) * 100;
    const ok = logicSolved === SEEDS && (cfg.levelId <= 3 ? winPct >= 92 && winPct <= 99 : medPct >= 78 && medPct <= 88);
    if (!ok) failed = true;
    process.stdout.write(`[verify:levels] Lv${cfg.levelId} | Solvable=${((logicSolved / SEEDS) * 100).toFixed(1)}% | GreedyWin=${winPct.toFixed(1)}% | CrisisMed=${medPct >= 0 ? `${medPct.toFixed(1)}%` : "N/A"} | ${ok ? "PASS" : "FAIL"}\n`);
  }
  if (failed) process.exitCode = 1;
}

main();
