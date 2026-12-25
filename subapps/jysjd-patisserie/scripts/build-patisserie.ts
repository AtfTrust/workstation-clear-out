/**
 * Clean-Slate Production Bundler for `jysjd-patisserie` (Belle Époque Salon 2.0):
 * 1. Purges all leftover legacy convenience-store Cocos UUID files & old packed atlases
 * 2. Bundles `subapps/jysjd-patisserie/src/app/boot.ts` via esbuild -> `web-subapps/jysjd-patisserie/app.js`
 * 3. Emits content-hashed `index.html` & `style.css` (zero fake WeChat capsule!)
 * 4. Enforces hard deployment budget (< 2.4 MB total directory size)
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import esbuild from "esbuild";

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, "web-subapps/jysjd-patisserie");
const MAX_DEPLOY_BYTES = Math.floor(2.4 * 1024 * 1024);

function walkBytes(dir: string): { bytes: number; files: number } {
  let bytes = 0;
  let files = 0;
  if (!fs.existsSync(dir)) return { bytes, files };
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      const sub = walkBytes(full);
      bytes += sub.bytes;
      files += sub.files;
    } else {
      bytes += fs.statSync(full).size;
      files += 1;
    }
  }
  return { bytes, files };
}

function purgeLegacyConvenienceStoreAssets(): void {
  const legacyDirs = [path.join(OUT_DIR, "assets/subpackages")];
  for (const d of legacyDirs) {
    if (fs.existsSync(d)) fs.rmSync(d, { recursive: true, force: true });
  }
  const legacyPackedFiles = [
    "assets/packed/manifest-v5.json",
    "assets/packed/maps-910.json",
    "assets/packed/tiles-atlas.png",
  ];
  for (const rel of legacyPackedFiles) {
    const full = path.join(OUT_DIR, rel);
    if (fs.existsSync(full)) fs.rmSync(full, { force: true });
  }
}

async function main(): Promise<void> {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  purgeLegacyConvenienceStoreAssets();

  const outJs = path.join(OUT_DIR, "app.js");
  await esbuild.build({
    entryPoints: [path.join(ROOT, "subapps/jysjd-patisserie/src/app/boot.ts")],
    bundle: true,
    format: "iife",
    target: "es2022",
    minify: true,
    legalComments: "none",
    outfile: outJs,
  });

  const hash = crypto
    .createHash("sha256")
    .update(fs.readFileSync(outJs))
    .digest("hex")
    .slice(0, 10);

  const styleCss = `/* Belle Époque Patisserie Salon 2.0 (${hash}) */
html, body { margin: 0; padding: 0; width: 100%; height: 100%; overflow: hidden; background: #2E4A43; }
`;
  fs.writeFileSync(path.join(OUT_DIR, "style.css"), styleCss);

  const indexHtml = `<!doctype html>
<html lang="zh-CN" translate="no">
<head>
  <meta charset="utf-8" />
  <meta name="google" content="notranslate" />
  <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover" />
  <meta name="theme-color" content="#2E4A43" />
  <title>解压时间到 · 巴黎法式甜品沙龙</title>
  <link rel="stylesheet" href="./style.css?v=${hash}" />
</head>
<body oncontextmenu="return false;">
  <main id="app-shell">
    <canvas id="stage-canvas" aria-label="巴黎法式甜品沙龙舞台"></canvas>
    <div id="ui-root"></div>
  </main>
  <script src="./app.js?v=${hash}" defer></script>
</body>
</html>
`;
  fs.writeFileSync(path.join(OUT_DIR, "index.html"), indexHtml);
  fs.writeFileSync(path.join(OUT_DIR, ".nojekyll"), "");

  const stats = walkBytes(OUT_DIR);
  const mb = (stats.bytes / (1024 * 1024)).toFixed(3);
  const jsKb = (fs.statSync(outJs).size / 1024).toFixed(1);
  if (stats.bytes > MAX_DEPLOY_BYTES) {
    throw new Error(
      `[build-patisserie] FAIL: web-subapps/jysjd-patisserie is ${mb} MB > 2.400 MB budget!`,
    );
  }
  process.stdout.write(
    `[build-patisserie] PASS — app.js (${jsKb} KB, v=${hash}), total deploy dir: ${mb} MB (${stats.files} files) <= 2.400 MB.\n`,
  );
}

void main();
