import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import esbuild from "esbuild";

const APP_ID = process.env.WX_GAME_APP_ID ?? "wx93db284072175f5a";
const REWARDED_AD_UNIT_ID = process.env.AD_UNIT_REWARDED_ID ?? "";
const MINIFY_BUILD = process.env.WCO_NO_MINIFY !== "1";

function copyAssetDir(srcDir: string, targetDir: string, exts: readonly string[]): void {
  if (!fs.existsSync(srcDir)) return;
  fs.mkdirSync(targetDir, { recursive: true });

  for (const existing of fs.readdirSync(targetDir)) {
    fs.unlinkSync(path.join(targetDir, existing));
  }
  for (const file of fs.readdirSync(srcDir)) {
    if (exts.some((ext) => file.endsWith(ext))) {
      fs.copyFileSync(path.join(srcDir, file), path.join(targetDir, file));
    }
  }
}

function writeWeChatMetadata(wxDir: string): void {
  const gameJson = {
    deviceOrientation: "portrait",
    showStatusBar: false,
    networkTimeout: {
      request: 3000,
      connectSocket: 3000,
      uploadFile: 3000,
      downloadFile: 3000,
    },
    subpackages: [
      { name: "theme-act2", root: "subpackages/theme-act2/" },
      { name: "audio-dialect", root: "subpackages/audio-dialect/" },
    ],
  };
  fs.writeFileSync(path.join(wxDir, "game.json"), `${JSON.stringify(gameJson, null, 2)}\n`);

  const projectConfig = {
    description: "《云朵鸭鸭茶铺》v4.0 Rev.2 · 奶油薄荷蜜桃浅木等距治愈风微信小游戏",
    packOptions: {
      ignore: [],
      include: [],
    },
    setting: {
      urlCheck: true,
      es6: true,
      enhance: true,
      postcss: false,
      minified: true,
      newFeature: true,
      uploadWithSourceMap: false,
      compileHotReLoad: false,
    },
    compileType: "game",
    libVersion: "3.5.0",
    appid: APP_ID,
    projectname: "cloud-duck-teashop",
    condition: {},
  };
  fs.writeFileSync(
    path.join(wxDir, "project.config.json"),
    `${JSON.stringify(projectConfig, null, 2)}\n`,
  );

  for (const sub of ["theme-act2", "audio-dialect"]) {
    const subDir = path.join(wxDir, "subpackages", sub);
    fs.mkdirSync(subDir, { recursive: true });
    fs.writeFileSync(path.join(subDir, "game.js"), "// subpackage ready\n");
  }
}

function writeWebPreviewAssets(webDir: string, bundleHash: string): void {
  const html = `<!doctype html>
<html lang="zh-CN" translate="no">
<head>
  <meta charset="utf-8" />
  <meta name="google" content="notranslate" />
  <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover" />
  <meta name="theme-color" content="#E8C79E" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-status-bar-style" content="default" />
  <meta name="apple-mobile-web-app-title" content="云朵鸭鸭茶铺" />
  <link rel="preload" href="./fonts/wco-rounded.ttf?v=${bundleHash}" as="font" type="font/ttf" crossorigin />
  <link rel="manifest" href="./manifest.json?v=${bundleHash}" />
  <title>云朵鸭鸭茶铺</title>
  <style>
    @font-face {
      font-family: "WcoRounded";
      src: url("./fonts/wco-rounded.ttf?v=${bundleHash}") format("truetype");
      font-weight: 400 900;
      font-style: normal;
      font-display: swap;
    }
    :root {
      color-scheme: light;
    }
    *, *::before, *::after {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
      -webkit-tap-highlight-color: transparent;
      -webkit-touch-callout: none !important;
      -webkit-user-select: none !important;
      user-select: none !important;
      -webkit-user-drag: none;
    }
    html, body {
      width: 100%;
      height: 100%;
      overflow: hidden;
      overscroll-behavior: none;
      touch-action: none;
      background: #E8C79E;
      line-height: 1.5;
      font-family: "WcoRounded", "ZCOOL KuaiLe", "Hiragino Maru Gothic ProN", "Yuanti SC", "YouYuan", "PingFang SC", system-ui, sans-serif;
    }
    #stage-shell {
      width: 100%;
      height: 100%;
      touch-action: none;
      content-visibility: auto;
      contain-intrinsic-size: auto none auto 844px;
    }
    #game-canvas {
      display: block;
      touch-action: none;
    }
  </style>
</head>
<body oncontextmenu="return false;" onselectstart="return false;">
  <main id="stage-shell">
    <canvas id="game-canvas" draggable="false"></canvas>
  </main>
  <script src="./app.js?v=${bundleHash}" defer></script>
</body>
</html>
`;
  const manifest = {
    name: "云朵鸭鸭茶铺",
    short_name: "鸭鸭茶铺",
    display: "standalone",
    orientation: "portrait",
    background_color: "#E8C79E",
    theme_color: "#E8C79E",
    start_url: "./index.html",
  };
  fs.writeFileSync(path.join(webDir, "index.html"), html);
  fs.writeFileSync(path.join(webDir, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);
  fs.writeFileSync(path.join(webDir, ".nojekyll"), "");
}

function copyWebSubApps(root: string, webDir: string): void {
  const subAppsRoot = path.join(root, "web-subapps");
  if (!fs.existsSync(subAppsRoot)) return;
  for (const entry of fs.readdirSync(subAppsRoot, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      fs.cpSync(path.join(subAppsRoot, entry.name), path.join(webDir, entry.name), {
        recursive: true,
      });
    }
  }
}

async function main(): Promise<void> {
  const root = process.cwd();
  const wxDir = path.join(root, "build/wechatgame");
  const webDir = path.join(root, "build/web");
  const srcImages = path.join(root, "assets/images");
  const srcFonts = path.join(root, "assets/fonts");

  fs.mkdirSync(wxDir, { recursive: true });
  fs.mkdirSync(webDir, { recursive: true });

  await esbuild.build({
    entryPoints: [path.join(root, "src/app/boot-wx.ts")],
    bundle: true,
    format: "iife",
    target: "es2020",
    minify: MINIFY_BUILD,
    legalComments: "none",
    outfile: path.join(wxDir, "game.js"),
    define: {
      __REWARDED_AD_UNIT_ID__: JSON.stringify(REWARDED_AD_UNIT_ID),
    },
  });

  writeWeChatMetadata(wxDir);
  copyAssetDir(srcImages, path.join(wxDir, "images"), [".png", ".jpg"]);
  copyAssetDir(srcFonts, path.join(wxDir, "fonts"), [".ttf", ".txt"]);

  const webAppOut = path.join(webDir, "app.js");
  await esbuild.build({
    entryPoints: [path.join(root, "src/app/boot-web.ts")],
    bundle: true,
    format: "iife",
    target: "es2020",
    minify: MINIFY_BUILD,
    legalComments: "none",
    outfile: webAppOut,
  });

  const bundleHash = crypto
    .createHash("sha256")
    .update(fs.readFileSync(webAppOut))
    .digest("hex")
    .slice(0, 10);
  writeWebPreviewAssets(webDir, bundleHash);
  copyAssetDir(srcImages, path.join(webDir, "images"), [".png", ".jpg"]);
  copyAssetDir(srcFonts, path.join(webDir, "fonts"), [".ttf", ".txt"]);

  copyWebSubApps(root, webDir);

  const wxJsKb = (fs.statSync(path.join(wxDir, "game.js")).size / 1024).toFixed(1);
  const webJsKb = (fs.statSync(webAppOut).size / 1024).toFixed(1);
  process.stdout.write(
    `[build:wx] PASS — esbuild compiled game.js (${wxJsKb} KB) & web app.js (${webJsKb} KB, v=${bundleHash}) with OFL.txt.\n`,
  );
}

void main();
