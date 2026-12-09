import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

function main(): void {
  const cocosBin = process.env.COCOS_CREATOR_BIN ?? "";
  if (cocosBin && fs.existsSync(cocosBin)) {
    execFileSync(
      cocosBin,
      [
        "--project",
        process.cwd(),
        "--build",
        "platform=wechatgame;debug=false;sourceMaps=false;md5Cache=true;outputName=wechatgame"
      ],
      { stdio: "inherit" }
    );
    process.stdout.write("[build:wx] Cocos Creator 3.8.4 CLI build completed in build/wechatgame.\n");
    return;
  }

  const standaloneScript = path.resolve(process.cwd(), "scripts/build-wx-standalone.mjs");
  process.stdout.write(
    "[build:wx] COCOS_CREATOR_BIN not found on host; building runnable native WeChat Mini Game package via standalone compiler...\n"
  );
  execFileSync(process.execPath, [standaloneScript], { stdio: "inherit" });
}

main();
