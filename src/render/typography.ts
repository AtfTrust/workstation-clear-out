import { COZY_TOKENS } from "../configs/theme-tokens";

let runtimeLoadedFontFamily: string | null = null;
let runtimeFontGeneration = 0;

export function setRuntimeFontFamily(family: string | null): void {
  runtimeLoadedFontFamily = family && family.trim().length > 0 ? family.trim() : null;
  runtimeFontGeneration += 1;
}

export function getRuntimeFontGeneration(): number {
  return runtimeFontGeneration;
}

const BASE_COZY_ROUNDED_STACK =
  '"WcoRounded", "ZCOOL KuaiLe", "STYuanti", "Yuanti SC", "Hiragino Maru Gothic ProN", "Arial Rounded MT Bold", "PingFang SC", sans-serif';

export function getDisplayFontStack(): string {
  if (
    runtimeLoadedFontFamily &&
    runtimeLoadedFontFamily !== "WcoRounded" &&
    runtimeLoadedFontFamily !== "ZCOOL KuaiLe"
  ) {
    return `"${runtimeLoadedFontFamily}", ${BASE_COZY_ROUNDED_STACK}`;
  }
  return BASE_COZY_ROUNDED_STACK;
}

export const COZY_FONT_SIZES = {
  unlockHero: 44,
  unlockBtn: 26,
  playCta: 24,
  unlockPlate: 22,
  tabActive: 20,
  levelPlate: 18,
  facilityName: 17,
  toolBtn: 17,
  tabIdle: 16,
  wallet: 15,
  chip: 14,
  upgradePrice: 14,
  dockAndEntry: 13,
  tagAndBadge: 12,
} as const;

export type CozyFontWeight = "400" | "500" | "600" | "700";

export function buildCozyFont(sizePx: number, weight: CozyFontWeight = "400"): string {
  const rounded = Math.round(sizePx * 100) / 100;
  return `${weight} ${rounded}px ${getDisplayFontStack()}`;
}

export interface PlainTextOptions {
  readonly size: number;
  readonly color?: string;
  readonly weight?: CozyFontWeight;
  readonly align?: CanvasTextAlign;
  readonly baseline?: CanvasTextBaseline;
  readonly shadowColor?: string;
  readonly shadowOffsetY?: number;
}

export function drawPlainCozyText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  opts: PlainTextOptions,
): void {
  if (!text) return;
  ctx.save();
  ctx.font = buildCozyFont(opts.size, opts.weight ?? "400");
  ctx.textAlign = opts.align ?? "center";
  ctx.textBaseline = opts.baseline ?? "middle";
  if (opts.shadowOffsetY && opts.shadowOffsetY !== 0) {
    ctx.fillStyle = opts.shadowColor ?? COZY_TOKENS.colors.cocoaSoft;
    ctx.fillText(text, x, y + opts.shadowOffsetY);
  }
  ctx.fillStyle = opts.color ?? COZY_TOKENS.colors.facilityName;
  ctx.fillText(text, x, y);
  ctx.restore();
}

export function buildRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
): void {
  const safeW = Math.max(0, w);
  const safeH = Math.max(0, h);
  const r = Math.max(0, Math.min(radius, safeW / 2, safeH / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + safeW, y, x + safeW, y + safeH, r);
  ctx.arcTo(x + safeW, y + safeH, x, y + safeH, r);
  ctx.arcTo(x, y + safeH, x, y, r);
  ctx.arcTo(x, y, x + safeW, y, r);
  ctx.closePath();
}

export function getContextScale(ctx: CanvasRenderingContext2D): {
  readonly sx: number;
  readonly sy: number;
} {
  const m = ctx.getTransform();
  const sx = Math.hypot(m.a, m.b) || 1;
  const sy = Math.hypot(m.c, m.d) || 1;
  return { sx, sy };
}

export function applyLogicalShadow(
  ctx: CanvasRenderingContext2D,
  color: string,
  offsetY: number,
  blur = 0,
  offsetX = 0,
): void {
  const { sx, sy } = getContextScale(ctx);
  ctx.shadowColor = color;
  ctx.shadowOffsetX = offsetX * sx;
  ctx.shadowOffsetY = offsetY * sy;
  ctx.shadowBlur = blur * sy;
}

export function clearShadow(ctx: CanvasRenderingContext2D): void {
  ctx.shadowColor = "rgba(90, 58, 40, 0)";
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 0;
  ctx.shadowBlur = 0;
}
