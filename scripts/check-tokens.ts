import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const TEXT_EXTENSIONS = new Set([".ts", ".js", ".cjs", ".json", ".html", ".css", ".txt", ".md"]);

const PURE_DARK_SCAN_DIRS = ["src", "assets/configs", "assets/copy", "assets/levels"] as const;

const FELINE_SCAN_DIRS = ["src", "assets", "scripts", "tests"] as const;

const PURE_DARK_PATTERNS: readonly RegExp[] = [
  /#0{3}(?:0{3})?(?![0-9a-f])/i,
  new RegExp(`\\b${"bl"}${"ack"}\\b`, "i"),
  /rgba?\(\s*0\s*,\s*0\s*,\s*0(?:\s*,\s*(?!0(?:\.0+)?\s*\))[0-9.]+)?\s*\)/i,
];

const FORBIDDEN_FELINE_TOKENS: readonly string[] = [
  `${"cat"}_atlas`,
  `${"Cat"}Pose`,
  `sleeping_${"cat"}`,
  `${"cat"}_face`,
  `${"cat"}_pat`,
  `${"cat"}_purr`,
  `${"cat"}_cushion`,
  `lucky_${"cat"}`,
  `woken${"Cat"}`,
  `${"cat"}Zzz`,
  `tray-and-${"cat"}-painter`,
  "橘猫",
  "猫咪",
  "撸猫",
  "猫爪",
];

const SKIP_DIRS = new Set(["raw-stickers", "node_modules"]);

function isScannableTextFile(entryName: string): boolean {
  return TEXT_EXTENSIONS.has(path.extname(entryName).toLowerCase());
}

function collectTextFiles(dirPath: string, excludedAbsPaths: ReadonlySet<string>): string[] {
  if (!fs.existsSync(dirPath)) return [];
  const results: string[] = [];
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    const full = path.join(dirPath, entry.name);
    if (SKIP_DIRS.has(entry.name) || excludedAbsPaths.has(full)) continue;
    if (entry.isDirectory()) {
      results.push(...collectTextFiles(full, excludedAbsPaths));
    } else if (isScannableTextFile(entry.name)) {
      results.push(full);
    }
  }
  return results;
}

function scanPureDarkTokens(root: string, selfAbsPath: string, errors: string[]): number {
  const excluded = new Set([selfAbsPath]);
  let scanned = 0;
  for (const relDir of PURE_DARK_SCAN_DIRS) {
    for (const file of collectTextFiles(path.join(root, relDir), excluded)) {
      scanned += 1;
      const content = fs.readFileSync(file, "utf8");
      const rel = path.relative(root, file);
      checkPureDarkInText(rel, content, errors);
    }
  }
  return scanned;
}

function checkPureDarkInText(relFile: string, content: string, errors: string[]): void {
  for (const pattern of PURE_DARK_PATTERNS) {
    const match = content.match(pattern);
    if (match) {
      errors.push(`Forbidden zero-RGB token "${match[0]}" in ${relFile}`);
    }
  }
}

function scanFelineIdentifiers(root: string, selfAbsPath: string, errors: string[]): number {
  const excluded = new Set([selfAbsPath]);
  let scanned = 0;
  for (const relDir of FELINE_SCAN_DIRS) {
    for (const file of collectTextFiles(path.join(root, relDir), excluded)) {
      scanned += 1;
      const content = fs.readFileSync(file, "utf8");
      const rel = path.relative(root, file);
      checkFelineInText(rel, content, errors);
    }
  }
  return scanned;
}

function checkFelineInText(relFile: string, content: string, errors: string[]): void {
  for (const token of FORBIDDEN_FELINE_TOKENS) {
    if (content.includes(token)) {
      errors.push(`Forbidden legacy feline token "${token}" in ${relFile}`);
    }
  }
}

async function scanPngZeroRgbPixels(root: string, errors: string[]): Promise<number> {
  const imagesDir = path.join(root, "assets/images");
  if (!fs.existsSync(imagesDir)) return 0;
  const pngFiles = fs
    .readdirSync(imagesDir)
    .filter((f) => f.toLowerCase().endsWith(".png"))
    .map((f) => path.join(imagesDir, f));

  for (const pngPath of pngFiles) {
    const zeroCount = await countOpaqueZeroRgbPixels(pngPath);
    if (zeroCount > 0) {
      errors.push(
        `PNG ${path.relative(root, pngPath)} contains ${zeroCount} non-transparent zero-RGB pixels`,
      );
    }
  }
  return pngFiles.length;
}

async function countOpaqueZeroRgbPixels(pngPath: string): Promise<number> {
  const { data } = await sharp(pngPath).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let zeroRgb = 0;
  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3] ?? 0;
    if (a > 0 && data[i] === 0 && data[i + 1] === 0 && data[i + 2] === 0) {
      zeroRgb += 1;
    }
  }
  return zeroRgb;
}

async function main(): Promise<void> {
  const root = process.cwd();
  const selfAbsPath = path.resolve(root, "scripts/check-tokens.ts");
  const errors: string[] = [];

  const colorFiles = scanPureDarkTokens(root, selfAbsPath, errors);
  const identFiles = scanFelineIdentifiers(root, selfAbsPath, errors);
  const pngCount = await scanPngZeroRgbPixels(root, errors);

  if (errors.length > 0) {
    for (const err of errors) {
      process.stderr.write(`[check:tokens] FAIL: ${err}\n`);
    }
    process.exitCode = 1;
    return;
  }

  process.stdout.write(
    `[check:tokens] PASS — 0 pure-dark hits (${colorFiles} files), 0 PNG zeroRgb pixels (${pngCount} PNGs), 0 legacy feline identifiers (${identFiles} files).\n`,
  );
}

void main();
