import fs from "node:fs";
import path from "node:path";
import esbuild from "esbuild";

const APP_ID = process.env.WX_GAME_APP_ID ?? "wx93db284072175f5a";
const REWARDED_AD_UNIT_ID = process.env.AD_UNIT_REWARDED_ID ?? "";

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
    description: "《工位清个空》v2.0 手绘动漫风单层收纳小游戏",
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

function writeWebPreviewHtml(webDir: string): void {
  const html = `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover" />
  <title>工位清个空</title>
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
      font-family: "Hiragino Maru Gothic ProN", "Yuanti SC", "YouYuan", "PingFang SC", system-ui, sans-serif;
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
  <main id="stage-shell" aria-label="工位清个空游戏画布">
    <canvas id="game-canvas" role="application" aria-label="工位清个空：点浮起的小物滑入收纳盒，三个同款即可收走"></canvas>
  </main>
  <script src="./app.js" defer></script>
</body>
</html>
`;
  fs.writeFileSync(path.join(webDir, "index.html"), html);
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
    minify: false,
    outfile: path.join(wxDir, "game.js"),
    define: {
      __REWARDED_AD_UNIT_ID__: JSON.stringify(REWARDED_AD_UNIT_ID),
    },
  });

  writeWeChatMetadata(wxDir);
  copyImagesTo(path.join(wxDir, "images"));

  await esbuild.build({
    entryPoints: [path.join(root, "src/app/boot-web.ts")],
    bundle: true,
    format: "iife",
    target: "es2020",
    minify: false,
    outfile: path.join(webDir, "app.js"),
  });

  writeWebPreviewHtml(webDir);
  copyImagesTo(path.join(webDir, "images"));

  const wxJsKb = (fs.statSync(path.join(wxDir, "game.js")).size / 1024).toFixed(1);
  process.stdout.write(
    `[build:wx] PASS — esbuild compiled build/wechatgame/game.js (${wxJsKb} KB) & build/web/ preview.\n`,
  );
}

void main();
