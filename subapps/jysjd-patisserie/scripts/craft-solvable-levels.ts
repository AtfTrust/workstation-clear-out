/**
 * Offline Solvable Level Crafter (`ReversePastryBuilder` + `BeamSolver` width=64).
 * Crafts and verifies 60 progression stages (covering all 10 patisserie obstacles
 * and every sawtooth beat) into `web-subapps/jysjd-patisserie/assets/generated/levels-v2.json`.
 */
import fs from "node:fs";
import path from "node:path";
import { PATISSERIE_CATALOGUE } from "../src/configs";
import type { PrebakedLevelsManifest, StageSpec } from "../src/contracts/types";
import { craftStageSpec, verifySolvableWithBeam } from "../src/core";

const OUT_PATH = path.resolve(
  process.cwd(),
  "web-subapps/jysjd-patisserie/assets/generated/levels-v2.json",
);
const TOTAL_STAGES = 60;

function main(): void {
  fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
  const stages: StageSpec[] = [];

  for (let n = 1; n <= TOTAL_STAGES; n += 1) {
    const spec = craftStageSpec(n, PATISSERIE_CATALOGUE);
    const check = verifySolvableWithBeam(spec.slots, spec.assignedSuitPerSlot, 7, 64);
    if (!check.solvable) {
      throw new Error(`Stage ${n} failed BeamSolver zero-booster solvability verification!`);
    }
    if (spec.slots.length % 3 !== 0) {
      throw new Error(`Stage ${n} slot count ${spec.slots.length} is not divisible by 3!`);
    }
    stages.push(spec);
  }

  const manifest: PrebakedLevelsManifest = {
    version: 2,
    totalStages: stages.length,
    verifiedZeroBoosterSolvablePct: 100,
    stages,
  };

  fs.writeFileSync(OUT_PATH, JSON.stringify(manifest));
  const kb = (fs.statSync(OUT_PATH).size / 1024).toFixed(1);
  process.stdout.write(
    `[craft-solvable-levels] PASS — crafted & BeamSolver-verified ${stages.length} stages (100% zero-booster solvable, ${kb} KB).\n`,
  );
}

main();
