import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const EXTRA_SAFETY_CHARS =
  "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz" +
  " !\"#$%&'()*+,-./:;<=>?@[\\]^_`{|}~" +
  "¥★☆×+-·‹›！？，。：；“”‘’（）【】《》—…℃％" +
  "零一二三四五六七八九十百千万亿第关章波次步秒分时点准下班加班薪水奖金红包库存免费已通当前锁升级满级";

function walkTextFiles(dir: string, acc: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkTextFiles(full, acc);
    } else if (entry.name.endsWith(".ts") || entry.name.endsWith(".json")) {
      acc.push(full);
    }
  }
  return acc;
}

function collectProjectCharset(root: string): string {
  const chars = new Set<string>([...EXTRA_SAFETY_CHARS]);
  const files = [
    ...walkTextFiles(path.join(root, "assets")),
    ...walkTextFiles(path.join(root, "src")),
  ];

  for (const file of files) {
    const content = fs.readFileSync(file, "utf8");
    for (const ch of content) {
      const cp = ch.codePointAt(0) ?? 0;
      if (cp >= 0x20 && cp !== 0x7f) {
        chars.add(ch);
      }
    }
  }
  return [...chars].sort().join("");
}

function main(): void {
  const root = process.cwd();
  const defaultRawFont = path.resolve(
    root,
    "../artifacts/file_generation/ttl=63d/intermediate/fonts/zcool.ttf",
  );
  const srcFont = process.env.WCO_SOURCE_TTF ?? defaultRawFont;
  if (!fs.existsSync(srcFont)) {
    throw new Error(`Source TTF not found at ${srcFont}`);
  }

  const outDir = path.join(root, "assets/fonts");
  fs.mkdirSync(outDir, { recursive: true });
  const outFont = path.join(outDir, "wco-rounded.ttf");
  const tmpCharsFile = path.join(outDir, ".charset.tmp.txt");

  const charset = collectProjectCharset(root);
  fs.writeFileSync(tmpCharsFile, charset, "utf8");

  try {
    execFileSync(
      "python3",
      [
        "-m",
        "fontTools.subset",
        srcFont,
        `--text-file=${tmpCharsFile}`,
        `--output-file=${outFont}`,
        "--layout-features=",
        "--no-hinting",
        "--desubroutinize",
      ],
      { stdio: "inherit" },
    );
  } finally {
    if (fs.existsSync(tmpCharsFile)) fs.unlinkSync(tmpCharsFile);
  }

  const sizeKb = (fs.statSync(outFont).size / 1024).toFixed(1);
  process.stdout.write(
    `[subset-font] PASS — generated assets/fonts/wco-rounded.ttf (${sizeKb} KB, ${charset.length} unique chars).\n`,
  );
}

main();
