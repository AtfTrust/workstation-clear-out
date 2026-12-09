export const SOFT_ROUNDED_FONT_STACK =
  '"Hiragino Maru Gothic ProN", "Yuanti SC", "STYuanti-SC-Regular", "YouYuan", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei UI", system-ui, -apple-system, sans-serif';

export const ANIME_PALETTE = {
  inkDark: "#463126",
  inkSoft: "#6E5243",
  inkMuted: "#967B6A",
  creamLight: "#FFFDF7",
  creamWarm: "#FBF3E4",
  creamCard: "#F5E9D4",
  tileLip: "#D8C2A5",
  paperBlocked: "#DFCBB2",
  blockedVeil: "rgba(96, 68, 48, 0.22)",
  lineBrown: "#5C4033",
  lineMuted: "#A9917D",
  stickyYellow: "#FCE38A",
  stickyFold: "#EBC55B",
  stickyApricot: "#FAD284",
  kraftOuter: "#D6AE7E",
  kraftInner: "#EFE2CE",
  kraftDivider: "#B88E60",
  tapeCream: "#F7E9C8",
  tapeAmber: "#F29E4C",
  tapeDanger: "#E26D5C",
  ctaGreen: "#6BAE75",
  ctaGreenDark: "#4E8B57",
  ctaCoral: "#E57A64",
  ctaCoralDark: "#C25B47",
  hintGold: "#F5B742",
  shadowWarm: "rgba(68, 43, 25, 0.24)",
  shadowContact: "rgba(68, 43, 25, 0.14)",
  haloCream: "rgba(255, 252, 244, 0.92)",
} as const;

export const FONT_SIZES = {
  hero: 30,
  title: 24,
  cta: 22,
  clock: 20,
  button: 19,
  body: 17,
  caption: 15,
} as const;

export interface SoftTextOptions {
  readonly size: number;
  readonly weight?: "500" | "600" | "700";
  readonly color?: string;
  readonly haloColor?: string;
  readonly haloWidth?: number;
  readonly align?: CanvasTextAlign;
  readonly baseline?: CanvasTextBaseline;
}

export function buildSoftFont(sizePx: number, weight: "500" | "600" | "700" = "600"): string {
  return `${weight} ${Math.round(sizePx)}px ${SOFT_ROUNDED_FONT_STACK}`;
}

export function drawSoftText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  opts: SoftTextOptions,
): void {
  ctx.save();
  ctx.font = buildSoftFont(opts.size, opts.weight ?? "600");
  ctx.textAlign = opts.align ?? "center";
  ctx.textBaseline = opts.baseline ?? "middle";
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.miterLimit = 2;

  const haloW = opts.haloWidth ?? (opts.size >= 22 ? 4 : 3);
  if (haloW > 0) {
    ctx.strokeStyle = opts.haloColor ?? ANIME_PALETTE.haloCream;
    ctx.lineWidth = haloW;
    ctx.strokeText(text, x, y);
  }

  ctx.fillStyle = opts.color ?? ANIME_PALETTE.inkDark;
  ctx.fillText(text, x, y);
  ctx.restore();
}

export function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
): void {
  const r = Math.max(0, Math.min(radius, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

const BUTTON_STYLE_TABLE: Readonly<
  Record<
    "green" | "cream" | "sticky" | "coral",
    { readonly lip: string; readonly fill: string; readonly light: boolean }
  >
> = {
  green: { lip: ANIME_PALETTE.ctaGreenDark, fill: ANIME_PALETTE.ctaGreen, light: false },
  coral: { lip: ANIME_PALETTE.ctaCoralDark, fill: ANIME_PALETTE.ctaCoral, light: false },
  sticky: { lip: "rgba(92, 64, 51, 0.24)", fill: ANIME_PALETTE.stickyYellow, light: true },
  cream: { lip: "rgba(92, 64, 51, 0.24)", fill: ANIME_PALETTE.creamLight, light: true },
};

export function drawPaperButton(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  variant: "green" | "cream" | "sticky" | "coral",
  pressed = false,
  fontSize: number = FONT_SIZES.button,
): void {
  const dy = pressed ? 2 : 0;
  const spec = BUTTON_STYLE_TABLE[variant];
  ctx.save();

  drawRoundedRect(ctx, x, y + 4, w, h, 16);
  ctx.fillStyle = spec.lip;
  ctx.fill();

  drawRoundedRect(ctx, x, y + dy, w, h, 16);
  ctx.fillStyle = spec.fill;
  ctx.fill();

  ctx.lineWidth = 2;
  ctx.strokeStyle = ANIME_PALETTE.lineBrown;
  ctx.stroke();

  drawSoftText(ctx, label, x + w / 2, y + dy + h / 2 + 0.5, {
    size: fontSize,
    weight: "700",
    color: spec.light ? ANIME_PALETTE.inkDark : ANIME_PALETTE.creamLight,
    haloColor: spec.light ? ANIME_PALETTE.haloCream : "rgba(62, 40, 28, 0.45)",
    haloWidth: spec.light ? 3 : 2.5,
  });

  ctx.restore();
}
