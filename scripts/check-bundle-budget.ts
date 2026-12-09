import fs from "node:fs";
import path from "node:path";

const MAIN_BUNDLE_MAX_BYTES = Math.floor(3.6 * 1024 * 1024);
const SUBPACKAGES_DIRS = new Set(["subpackages", "remote"]);
const FORBIDDEN_RUNTIME_TOKENS = ["physics-2d-box2d", "physics-ammo", "physics-physx"];

function walkFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) results.push(...walkFiles(full));
    else results.push(full);
  }
  return results;
}

function main(): void {
  const buildDir = path.resolve(process.cwd(), "build/wechatgame");
  if (!fs.existsSync(buildDir)) {
    process.stderr.write("[check:bundle-budget] ERROR: build/wechatgame directory does not exist.\n");
    process.exitCode = 1;
    return;
  }
  let mainBytes = 0;
  for (const top of fs.readdirSync(buildDir, { withFileTypes: true })) {
    if (SUBPACKAGES_DIRS.has(top.name)) continue;
    const topPath = path.join(buildDir, top.name);
    const files = top.isDirectory() ? walkFiles(topPath) : [topPath];
    for (const f of files) {
      mainBytes += fs.statSync(f).size;
      if (f.endsWith(".js")) {
        const content = fs.readFileSync(f, "utf8");
        for (const forbidden of FORBIDDEN_RUNTIME_TOKENS) {
          if (content.includes(forbidden)) {
            process.stderr.write(`[check:bundle-budget] FAIL: Forbidden token "${forbidden}" in ${f}\n`);
            process.exitCode = 1;
            return;
          }
        }
      }
    }
  }
  if (mainBytes > MAIN_BUNDLE_MAX_BYTES) {
    process.stderr.write(`[check:bundle-budget] FAIL: Main bundle ${mainBytes} > ${MAIN_BUNDLE_MAX_BYTES}\n`);
    process.exitCode = 1;
    return;
  }
  process.stdout.write(
    `[check:bundle-budget] PASS — Main bundle: ${(mainBytes / (1024 * 1024)).toFixed(3)} MB <= 3.600 MB.\n`
  );
}

main();
