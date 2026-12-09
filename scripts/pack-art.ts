import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

interface PackGridSpec {
  readonly inputPath: string;
  readonly outputPath: string;
  readonly cols: number;
  readonly rows: number;
  readonly cellSize: number;
  readonly fillRatio: number;
}

const NEIGHBOR_OFFSETS: ReadonlyArray<readonly [number, number]> = [
  [-1, -1],
  [0, -1],
  [1, -1],
  [-1, 0],
  [1, 0],
  [-1, 1],
  [0, 1],
  [1, 1],
];

function isBgCandidate(r: number, g: number, b: number): boolean {
  const minC = Math.min(r, g, b);
  const maxC = Math.max(r, g, b);
  return minC >= 236 && maxC - minC <= 18;
}

function isPureWhiteHolePixel(r: number, g: number, b: number): boolean {
  const minC = Math.min(r, g, b);
  const maxC = Math.max(r, g, b);
  return minC >= 236 && maxC - minC <= 14;
}

function isPureNeutralCore(r: number, g: number, b: number): boolean {
  return Math.min(r, g, b) >= 251 && Math.max(r, g, b) - Math.min(r, g, b) <= 3;
}

function isInkBorderPixel(r: number, g: number, b: number): boolean {
  const lum = (r + g + b) / 3;
  return lum < 224 || Math.max(r, g, b) - Math.min(r, g, b) > 12;
}

function seedBorderPixels(
  rgba: Uint8Array,
  width: number,
  height: number,
  visited: Uint8Array,
  queue: Int32Array,
): number {
  let tail = 0;
  const pushIfBg = (idx: number): void => {
    if (visited[idx] === 1) return;
    const o = idx * 4;
    if (!isBgCandidate(rgba[o] ?? 0, rgba[o + 1] ?? 0, rgba[o + 2] ?? 0)) return;
    visited[idx] = 1;
    queue[tail] = idx;
    tail += 1;
  };

  for (let x = 0; x < width; x += 1) {
    pushIfBg(x);
    pushIfBg((height - 1) * width + x);
  }
  for (let y = 0; y < height; y += 1) {
    pushIfBg(y * width);
    pushIfBg(y * width + width - 1);
  }
  return tail;
}

function cardinalNeighbors(curr: number, width: number, height: number): number[] {
  const cx = curr % width;
  const cy = Math.trunc(curr / width);
  const list: number[] = [];
  if (cx > 0) list.push(curr - 1);
  if (cx + 1 < width) list.push(curr + 1);
  if (cy > 0) list.push(curr - width);
  if (cy + 1 < height) list.push(curr + width);
  return list;
}

function isPixelBg(rgba: Uint8Array, idx: number): boolean {
  const o = idx * 4;
  return isBgCandidate(rgba[o] ?? 0, rgba[o + 1] ?? 0, rgba[o + 2] ?? 0);
}

function floodFillExterior(rgba: Uint8Array, width: number, height: number): Uint8Array {
  const total = width * height;
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = seedBorderPixels(rgba, width, height, visited, queue);

  while (head < tail) {
    const curr = queue[head] ?? 0;
    head += 1;
    for (const nIdx of cardinalNeighbors(curr, width, height)) {
      if (visited[nIdx] === 0 && isPixelBg(rgba, nIdx)) {
        visited[nIdx] = 1;
        queue[tail] = nIdx;
        tail += 1;
      }
    }
  }
  markEnclosedPureWhiteHoles(rgba, width, height, visited);
  return visited;
}

function exploreWhiteComponent(
  start: number,
  rgba: Uint8Array,
  width: number,
  height: number,
  exterior: Uint8Array,
  seen: Uint8Array,
  queue: Int32Array,
): { readonly size: number; readonly shouldKnockout: boolean } {
  let head = 0;
  let tail = 0;
  let darkBorders = 0;
  let totalBorders = 0;
  let pureCore = 0;

  seen[start] = 1;
  queue[tail] = start;
  tail += 1;

  while (head < tail) {
    const curr = queue[head] ?? 0;
    head += 1;
    const cOff = curr * 4;
    if (isPureNeutralCore(rgba[cOff] ?? 0, rgba[cOff + 1] ?? 0, rgba[cOff + 2] ?? 0)) {
      pureCore += 1;
    }
    const res = expandHoleNeighbors(curr, rgba, width, height, exterior, seen, queue, tail);
    tail = res.nextTail;
    darkBorders += res.darkAdd;
    totalBorders += res.borderAdd;
  }

  const enclosedByInk = tail >= 20 && totalBorders > 0 && darkBorders / totalBorders >= 0.72;
  const isPurePaperHole = pureCore >= 24 && pureCore / tail >= 0.35;
  return { size: tail, shouldKnockout: enclosedByInk || isPurePaperHole };
}

function classifyHoleNeighbor(
  rgba: Uint8Array,
  nb: number,
): "white_hole" | "dark_border" | "soft_border" {
  const nOff = nb * 4;
  const nr = rgba[nOff] ?? 0;
  const ng = rgba[nOff + 1] ?? 0;
  const nbCh = rgba[nOff + 2] ?? 0;
  if (isPureWhiteHolePixel(nr, ng, nbCh)) return "white_hole";
  return isInkBorderPixel(nr, ng, nbCh) ? "dark_border" : "soft_border";
}

function expandHoleNeighbors(
  curr: number,
  rgba: Uint8Array,
  width: number,
  height: number,
  exterior: Uint8Array,
  seen: Uint8Array,
  queue: Int32Array,
  startTail: number,
): { readonly nextTail: number; readonly darkAdd: number; readonly borderAdd: number } {
  let tail = startTail;
  let darkAdd = 0;
  let borderAdd = 0;

  const activeNeighbors = cardinalNeighbors(curr, width, height).filter((nb) => exterior[nb] === 0);
  for (const nb of activeNeighbors) {
    const kind = classifyHoleNeighbor(rgba, nb);
    if (kind === "white_hole" && seen[nb] === 0) {
      seen[nb] = 1;
      queue[tail] = nb;
      tail += 1;
    } else if (kind !== "white_hole") {
      borderAdd += 1;
      darkAdd += kind === "dark_border" ? 1 : 0;
    }
  }
  return { nextTail: tail, darkAdd, borderAdd };
}

function fillExteriorSlice(exterior: Uint8Array, queue: Int32Array, size: number): void {
  for (let i = 0; i < size; i += 1) {
    exterior[queue[i] ?? 0] = 1;
  }
}

function isUnvisitedHoleSeed(
  idx: number,
  rgba: Uint8Array,
  exterior: Uint8Array,
  seen: Uint8Array,
): boolean {
  if (exterior[idx] === 1 || seen[idx] === 1) return false;
  const sOff = idx * 4;
  return isPureWhiteHolePixel(rgba[sOff] ?? 0, rgba[sOff + 1] ?? 0, rgba[sOff + 2] ?? 0);
}

function markEnclosedPureWhiteHoles(
  rgba: Uint8Array,
  width: number,
  height: number,
  exterior: Uint8Array,
): void {
  const total = width * height;
  const seen = new Uint8Array(total);
  const queue = new Int32Array(total);

  for (let start = 0; start < total; start += 1) {
    if (!isUnvisitedHoleSeed(start, rgba, exterior, seen)) continue;
    const comp = exploreWhiteComponent(start, rgba, width, height, exterior, seen, queue);
    if (comp.shouldKnockout) fillExteriorSlice(exterior, queue, comp.size);
  }
}

function hasExteriorNeighbor(
  exterior: Uint8Array,
  width: number,
  height: number,
  x: number,
  y: number,
): boolean {
  for (const [dx, dy] of NEIGHBOR_OFFSETS) {
    const nx = x + dx;
    const ny = y + dy;
    if (nx < 0 || ny < 0 || nx >= width || ny >= height) return true;
    if (exterior[ny * width + nx] === 1) return true;
  }
  return false;
}

function decontaminateEdgePixel(rgba: Uint8Array, offset: number): void {
  const r = rgba[offset] ?? 0;
  const g = rgba[offset + 1] ?? 0;
  const b = rgba[offset + 2] ?? 0;
  const minC = Math.min(r, g, b);
  if (minC <= 185) {
    rgba[offset + 3] = 255;
    return;
  }
  const rawAlpha = Math.max(0.08, Math.min(1, (250 - minC) / 65));
  const unmix = (c: number): number =>
    Math.max(38, Math.min(255, Math.round((c - (1 - rawAlpha) * 255) / rawAlpha)));
  rgba[offset] = unmix(r);
  rgba[offset + 1] = unmix(g);
  rgba[offset + 2] = unmix(b);
  rgba[offset + 3] = Math.round(rawAlpha * 255);
}

function copySubRect(
  src: Uint8Array,
  imgW: number,
  x0: number,
  y0: number,
  cw: number,
  ch: number,
): Buffer {
  const cell = Buffer.alloc(cw * ch * 4);
  for (let y = 0; y < ch; y += 1) {
    for (let x = 0; x < cw; x += 1) {
      const sOff = ((y0 + y) * imgW + (x0 + x)) * 4;
      const dOff = (y * cw + x) * 4;
      cell[dOff] = src[sOff] ?? 255;
      cell[dOff + 1] = src[sOff + 1] ?? 255;
      cell[dOff + 2] = src[sOff + 2] ?? 255;
      cell[dOff + 3] = 255;
    }
  }
  return cell;
}

function applyMaskAndComputeBounds(
  cell: Buffer,
  exterior: Uint8Array,
  cw: number,
  ch: number,
): { readonly minX: number; readonly minY: number; readonly maxX: number; readonly maxY: number } {
  let minX = cw;
  let minY = ch;
  let maxX = 0;
  let maxY = 0;

  for (let i = 0; i < cw * ch; i += 1) {
    const off = i * 4;
    const x = i % cw;
    const y = Math.trunc(i / cw);

    if (exterior[i] === 1) {
      cell[off] = 0;
      cell[off + 1] = 0;
      cell[off + 2] = 0;
      cell[off + 3] = 0;
      continue;
    }
    if (hasExteriorNeighbor(exterior, cw, ch, x, y)) {
      decontaminateEdgePixel(cell, off);
    }
    if ((cell[off + 3] ?? 0) > 20) {
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
    }
  }

  return maxX < minX || maxY < minY
    ? { minX: 0, minY: 0, maxX: cw - 1, maxY: ch - 1 }
    : { minX, minY, maxX, maxY };
}

function extractCleanCell(
  src: Uint8Array,
  imgW: number,
  x0: number,
  y0: number,
  cw: number,
  ch: number,
): {
  readonly buffer: Buffer;
  readonly width: number;
  readonly height: number;
  readonly bbox: { minX: number; minY: number; maxX: number; maxY: number };
} {
  const cell = copySubRect(src, imgW, x0, y0, cw, ch);
  const exterior = floodFillExterior(cell, cw, ch);
  const bbox = applyMaskAndComputeBounds(cell, exterior, cw, ch);
  return { buffer: cell, width: cw, height: ch, bbox };
}

async function packSpriteGrid(spec: PackGridSpec): Promise<void> {
  const { data, info } = await sharp(spec.inputPath)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const cellW = Math.floor(info.width / spec.cols);
  const cellH = Math.floor(info.height / spec.rows);
  const targetSize = Math.round(spec.cellSize * spec.fillRatio);
  const composites: sharp.OverlayOptions[] = [];

  for (let row = 0; row < spec.rows; row += 1) {
    for (let col = 0; col < spec.cols; col += 1) {
      const clean = extractCleanCell(data, info.width, col * cellW, row * cellH, cellW, cellH);
      const resized = await sharp(clean.buffer, {
        raw: { width: clean.width, height: clean.height, channels: 4 },
      })
        .extract({
          left: clean.bbox.minX,
          top: clean.bbox.minY,
          width: clean.bbox.maxX - clean.bbox.minX + 1,
          height: clean.bbox.maxY - clean.bbox.minY + 1,
        })
        .resize(targetSize, targetSize, { fit: "inside", kernel: "lanczos3" })
        .png()
        .toBuffer({ resolveWithObject: true });

      composites.push({
        input: resized.data,
        left: col * spec.cellSize + Math.round((spec.cellSize - resized.info.width) / 2),
        top: row * spec.cellSize + Math.round((spec.cellSize - resized.info.height) / 2),
      });
    }
  }

  await sharp({
    create: {
      width: spec.cols * spec.cellSize,
      height: spec.rows * spec.cellSize,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite(composites)
    .png({ palette: true, quality: 92, compressionLevel: 9, effort: 8 })
    .toFile(spec.outputPath);
}

async function main(): Promise<void> {
  const rawDir = process.argv[2] ?? "";
  if (!rawDir || !fs.existsSync(rawDir)) {
    process.stderr.write("Usage: tsx scripts/pack-art.ts <raw_art_dir>\n");
    process.exitCode = 1;
    return;
  }

  const outDir = path.resolve(process.cwd(), "assets/images");
  fs.mkdirSync(outDir, { recursive: true });

  await sharp(path.join(rawDir, "desk_bg_raw.jpg"))
    .resize(720, 1280, { fit: "cover" })
    .jpeg({ quality: 82, mozjpeg: true })
    .toFile(path.join(outDir, "desk_bg.jpg"));

  await sharp(path.join(rawDir, "home_bg_raw.jpg"))
    .resize(720, 1280, { fit: "cover" })
    .jpeg({ quality: 82, mozjpeg: true })
    .toFile(path.join(outDir, "home_bg.jpg"));

  await packSpriteGrid({
    inputPath: path.join(rawDir, "items_raw.jpg"),
    outputPath: path.join(outDir, "items_atlas.png"),
    cols: 4,
    rows: 3,
    cellSize: 160,
    fillRatio: 0.86,
  });

  await packSpriteGrid({
    inputPath: path.join(rawDir, "cat_raw.jpg"),
    outputPath: path.join(outDir, "cat_atlas.png"),
    cols: 2,
    rows: 2,
    cellSize: 220,
    fillRatio: 0.88,
  });

  for (const file of fs.readdirSync(outDir)) {
    const sizeKb = (fs.statSync(path.join(outDir, file)).size / 1024).toFixed(1);
    process.stdout.write(`[pack-art] ${file}: ${sizeKb} KB\n`);
  }
}

void main();
