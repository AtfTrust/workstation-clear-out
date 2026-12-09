import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import esbuild from "esbuild";

const APP_ID = process.env.WX_GAME_APP_ID ?? "wx93db284072175f5a";
const REWARDED_AD_UNIT_ID = process.env.AD_UNIT_REWARDED_ID ?? "";
const MINIFY_BUILD = process.env.WCO_NO_MINIFY !== "1";

function copyImagesTo(targetImagesDir: string): void {
  const srcImagesDir = path.resolve(process.cwd(), "assets/images");
  fs.mkdirSync(targetImagesDir, { recursive: true });

  for (const existing of fs.readdirSync(targetImagesDir)) {
    fs.unlinkSync(path.join(targetImagesDir, existing));
  }
  for (const file of fs.readdirSync(srcImagesDir)) {
    if (file.endsWith(".png") || file.endsWith(".jpg")) {
      fs.copyFileSync(path.join(srcImagesDir, file), path.join(targetImagesDir, file));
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
    description: "《工位清个空》手绘水彩风桌面叠层三消微信小游戏",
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
    projectname: "workstation-clear-out",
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
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover" />
  <meta name="theme-color" content="#3B281E" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
  <meta name="apple-mobile-web-app-title" content="工位清个空" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=M+PLUS+Rounded+1c:wght@700;800;900&family=Noto+Sans+SC:wght@700;900&family=ZCOOL+KuaiLe&display=swap" rel="stylesheet" media="print" onload="this.media='all'" />
  <link rel="manifest" href="./manifest.json?v=${bundleHash}" />
  <title>工位清个空 · 百关桌面三消</title>
  <style>
    :root {
      color-scheme: light;
    }
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
      -webkit-tap-highlight-color: transparent;
      user-select: none;
    }
    html, body {
      width: 100%;
      height: 100%;
      overflow: hidden;
      background: #3B281E;
      line-height: 1.5;
      font-family: "M PLUS Rounded 1c", "ZCOOL KuaiLe", "Hiragino Maru Gothic ProN", "Yuanti SC", "YouYuan", "Noto Sans SC", "PingFang SC", system-ui, sans-serif;
    }
    .font-preload {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      opacity: 0;
      pointer-events: none;
    }
    #stage-shell {
      width: 100%;
      height: 100%;
      content-visibility: auto;
      contain-intrinsic-size: auto none auto 844px;
    }
    #game-canvas {
      display: block;
      touch-action: none;
    }
  </style>
</head>
<body>
  <span class="font-preload" aria-hidden="true" style="font-family: 'ZCOOL KuaiLe', sans-serif;">工位清个空开始闯关选关每日挑战本关清空百关选关地图连击三消</span>
  <span class="font-preload" aria-hidden="true" style="font-family: 'M PLUS Rounded 1c', sans-serif; font-weight: 800;">第1234567890关已通摆件撤回洗牌提示</span>
  <main id="stage-shell" aria-label="工位清个空游戏画布">
    <canvas id="game-canvas" role="application" aria-label="工位清个空：点击亮起的小物凑齐三个同款消除"></canvas>
  </main>
  <script src="./app.js?v=${bundleHash}" defer></script>
</body>
</html>
`;
  const manifest = {
    name: "工位清个空",
    short_name: "工位清个空",
    display: "standalone",
    orientation: "portrait",
    background_color: "#3B281E",
    theme_color: "#3B281E",
    start_url: "./index.html",
  };
  fs.writeFileSync(path.join(webDir, "index.html"), html);
  fs.writeFileSync(path.join(webDir, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);
  fs.writeFileSync(path.join(webDir, ".nojekyll"), "");
}

async function main(): Promise<void> {
  const root = process.cwd();
  const wxDir = path.join(root, "build/wechatgame");
  const webDir = path.join(root, "build/web");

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
  copyImagesTo(path.join(wxDir, "images"));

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
  copyImagesTo(path.join(webDir, "images"));

  const wxJsKb = (fs.statSync(path.join(wxDir, "game.js")).size / 1024).toFixed(1);
  const webJsKb = (fs.statSync(webAppOut).size / 1024).toFixed(1);
  process.stdout.write(
    `[build:wx] PASS — esbuild compiled game.js (${wxJsKb} KB) & web app.js (${webJsKb} KB, v=${bundleHash}).\n`,
  );
}

void main();
