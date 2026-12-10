import fs from "node:fs";
import path from "node:path";

const MAIN_BUNDLE_MAX_BYTES = Math.floor(1.2 * 1024 * 1024);
const SUBPACKAGES_DIRS = new Set(["subpackages", "remote"]);
const FORBIDDEN_RUNTIME_TOKENS = ["physics-2d-box2d", "physics-ammo", "physics-physx"];

function walkFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full));
    } else {
      results.push(full);
    }
  }
  return results;
}

function collectMainBundleFiles(buildDir: string): string[] {
  const files: string[] = [];
  for (const top of fs.readdirSync(buildDir, { withFileTypes: true })) {
    if (SUBPACKAGES_DIRS.has(top.name)) continue;
    const topPath = path.join(buildDir, top.name);
    if (top.isDirectory()) {
      files.push(...walkFiles(topPath));
    } else {
      files.push(topPath);
    }
  }
  return files;
}

function findForbiddenTokenInFile(filePath: string): string | null {
  if (!filePath.endsWith(".js")) return null;
  const content = fs.readFileSync(filePath, "utf8");
  return FORBIDDEN_RUNTIME_TOKENS.find((token) => content.includes(token)) ?? null;
}

function verifyZeroRuntimeDependencies(root: string): string | null {
  const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8")) as {
    readonly dependencies?: Record<string, string>;
  };
  const depKeys = Object.keys(pkg.dependencies ?? {});
  return depKeys.length > 0
    ? `package.json runtime dependencies must be empty, found: ${depKeys.join(", ")}`
    : null;
}

function main(): void {
  const root = process.cwd();
  const depErr = verifyZeroRuntimeDependencies(root);
  if (depErr) {
    process.stderr.write(`[check:bundle-budget] FAIL: ${depErr}\n`);
    process.exitCode = 1;
    return;
  }

  const buildDir = path.resolve(root, "build/wechatgame");
  if (!fs.existsSync(buildDir)) {
    process.stderr.write(
      "[check:bundle-budget] ERROR: build/wechatgame directory does not exist.\n",
    );
    process.exitCode = 1;
    return;
  }

  let mainBytes = 0;
  for (const file of collectMainBundleFiles(buildDir)) {
    mainBytes += fs.statSync(file).size;
    const badToken = findForbiddenTokenInFile(file);
    if (badToken) {
      process.stderr.write(
        `[check:bundle-budget] FAIL: Forbidden token "${badToken}" in ${file}\n`,
      );
      process.exitCode = 1;
      return;
    }
  }

  if (mainBytes > MAIN_BUNDLE_MAX_BYTES) {
    const mbText = (mainBytes / (1024 * 1024)).toFixed(3);
    process.stderr.write(
      `[check:bundle-budget] FAIL: Main bundle ${mbText} MB (${mainBytes} bytes) > 1.200 MB (${MAIN_BUNDLE_MAX_BYTES} bytes)\n`,
    );
    process.exitCode = 1;
    return;
  }

  const mbText = (mainBytes / (1024 * 1024)).toFixed(3);
  process.stdout.write(`[check:bundle-budget] PASS — Main bundle: ${mbText} MB <= 1.200 MB.\n`);
}

main();
