export const GAME_DISPLAY_FONT_STACK =
  '"ZCOOL KuaiLe", "M PLUS Rounded 1c", "Hiragino Maru Gothic ProN", "Yuanti SC", "STYuanti-SC-Bold", "YouYuan", "Noto Sans SC", "PingFang SC", system-ui, -apple-system, sans-serif';

export const SOFT_ROUNDED_FONT_STACK =
  '"M PLUS Rounded 1c", "Noto Sans SC", "Hiragino Maru Gothic ProN", "Yuanti SC", "STYuanti-SC-Regular", "YouYuan", "PingFang SC", "Microsoft YaHei UI", system-ui, -apple-system, sans-serif';

export const ANIME_PALETTE = {
  inkDark: "#3D261A",
  inkSoft: "#684B3B",
  inkMuted: "#947866",
  creamLight: "#FFFDF8",
  creamWarm: "#FBF3E4",
  creamCard: "#F5E9D4",
  woodDark: "#4B2E1E",
  woodMid: "#6D452E",
  woodRim: "#B98B5E",
  goldBright: "#FFE484",
  goldDeep: "#F0A830",
  tileLip: "#D1B38F",
  tileLipCovered: "#B89B7A",
  paperBlocked: "#E3D1BA",
  blockedVeil: "rgba(78, 52, 34, 0.24)",
  lineBrown: "#4E3324",
  lineMuted: "#A58B76",
  stickyYellow: "#FFE57F",
  stickyFold: "#F0BE49",
  stickyApricot: "#FAD284",
  kraftOuter: "#D5AB79",
  kraftInner: "#F2E6D4",
  kraftDivider: "#B88E60",
  tapeCream: "#F7E9C8",
  tapeAmber: "#F59F45",
  tapeDanger: "#E56552",
  ctaGreenTop: "#7ED36B",
  ctaGreen: "#5BB65C",
  ctaGreenDark: "#3B8340",
  ctaGreenStroke: "#285B2C",
  ctaCoralTop: "#FF987A",
  ctaCoral: "#E66E55",
  ctaCoralDark: "#B54834",
  ctaCoralStroke: "#7D2E1F",
  ctaAmberTop: "#FFEE99",
  ctaAmber: "#F8C94E",
  ctaAmberDark: "#C99222",
  hintGold: "#F7B733",
  shadowWarm: "rgba(56, 33, 18, 0.28)",
  shadowContact: "rgba(56, 33, 18, 0.16)",
  haloCream: "#FFFDF7",
} as const;

export const FONT_SIZES = {
  hero: 31,
  title: 24,
  cta: 22,
  clock: 20,
  button: 19,
  body: 17,
  caption: 14,
} as const;

export interface SoftTextOptions {
  readonly size: number;
  readonly weight?: "500" | "600" | "700" | "800" | "900";
  readonly color?: string;
  readonly haloColor?: string;
  readonly haloWidth?: number;
  readonly shadowColor?: string;
  readonly shadowOffsetY?: number;
  readonly displayFont?: boolean;
  readonly align?: CanvasTextAlign;
  readonly baseline?: CanvasTextBaseline;
}

export interface GameTitleTextOptions {
  readonly size: number;
  readonly topColor?: string;
  readonly bottomColor?: string;
  readonly strokeColor?: string;
  readonly strokeWidth?: number;
  readonly extrudeColor?: string;
  readonly extrudeY?: number;
  readonly align?: CanvasTextAlign;
}

export function buildSoftFont(
  sizePx: number,
  weight: "500" | "600" | "700" | "800" | "900" = "700",
  useDisplay = false,
): string {
  const stack = useDisplay ? GAME_DISPLAY_FONT_STACK : SOFT_ROUNDED_FONT_STACK;
  return `${weight} ${Math.round(sizePx)}px ${stack}`;
}

function paintSoftTextEffects(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  opts: SoftTextOptions,
): void {
  if (opts.shadowOffsetY && opts.shadowOffsetY > 0) {
    ctx.fillStyle = opts.shadowColor ?? "rgba(46, 26, 14, 0.35)";
    ctx.fillText(text, x, y + opts.shadowOffsetY);
  }
  const haloW = opts.haloWidth ?? 0;
  if (haloW > 0) {
    ctx.strokeStyle = opts.haloColor ?? ANIME_PALETTE.haloCream;
    ctx.lineWidth = haloW;
    ctx.strokeText(text, x, y);
  }
}

export function drawSoftText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  opts: SoftTextOptions,
): void {
  if (!text) return;
  ctx.save();
  ctx.font = buildSoftFont(opts.size, opts.weight ?? "700", opts.displayFont ?? false);
  ctx.textAlign = opts.align ?? "center";
  ctx.textBaseline = opts.baseline ?? "middle";
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.miterLimit = 2;
  paintSoftTextEffects(ctx, text, x, y, opts);
  ctx.fillStyle = opts.color ?? ANIME_PALETTE.inkDark;
  ctx.fillText(text, x, y);
  ctx.restore();
}

export function drawGameTitleText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  opts: GameTitleTextOptions,
): void {
  if (!text) return;
  const strokeW = opts.strokeWidth ?? Math.max(3.6, opts.size * 0.17);
  const extrudeY = opts.extrudeY ?? Math.max(2, opts.size * 0.09);
  const strokeColor = opts.strokeColor ?? ANIME_PALETTE.woodDark;

  ctx.save();
  ctx.font = buildSoftFont(opts.size, "900", true);
  ctx.textAlign = opts.align ?? "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.miterLimit = 2;

  ctx.strokeStyle = opts.extrudeColor ?? "#2B170D";
  ctx.lineWidth = strokeW;
  ctx.strokeText(text, x, y + extrudeY);
  ctx.fillStyle = opts.extrudeColor ?? "#2B170D";
  ctx.fillText(text, x, y + extrudeY);

  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = strokeW;
  ctx.strokeText(text, x, y);

  const grad = ctx.createLinearGradient(0, y - opts.size * 0.48, 0, y + opts.size * 0.48);
  grad.addColorStop(0, opts.topColor ?? "#FFFDF7");
  grad.addColorStop(1, opts.bottomColor ?? "#FFE394");
  ctx.fillStyle = grad;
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

export type ButtonVariant = "green" | "cream" | "sticky" | "coral";

interface ButtonVisualSpec {
  readonly lip: string;
  readonly gradTop: string;
  readonly gradBottom: string;
  readonly border: string;
  readonly textColor: string;
  readonly textStroke: string;
  readonly darkFill: boolean;
}

const BUTTON_STYLE_TABLE: Readonly<Record<ButtonVariant, ButtonVisualSpec>> = {
  green: {
    lip: ANIME_PALETTE.ctaGreenDark,
    gradTop: ANIME_PALETTE.ctaGreenTop,
    gradBottom: ANIME_PALETTE.ctaGreen,
    border: ANIME_PALETTE.ctaGreenStroke,
    textColor: "#FFFFFF",
    textStroke: "#245728",
    darkFill: true,
  },
  coral: {
    lip: ANIME_PALETTE.ctaCoralDark,
    gradTop: ANIME_PALETTE.ctaCoralTop,
    gradBottom: ANIME_PALETTE.ctaCoral,
    border: ANIME_PALETTE.ctaCoralStroke,
    textColor: "#FFFFFF",
    textStroke: "#7A2D1E",
    darkFill: true,
  },
  sticky: {
    lip: ANIME_PALETTE.ctaAmberDark,
    gradTop: ANIME_PALETTE.ctaAmberTop,
    gradBottom: ANIME_PALETTE.ctaAmber,
    border: ANIME_PALETTE.lineBrown,
    textColor: ANIME_PALETTE.inkDark,
    textStroke: "",
    darkFill: false,
  },
  cream: {
    lip: "#C8AF90",
    gradTop: "#FFFFFF",
    gradBottom: "#F2E4CE",
    border: ANIME_PALETTE.lineBrown,
    textColor: ANIME_PALETTE.inkDark,
    textStroke: "",
    darkFill: false,
  },
};

export function drawPaperButton(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  variant: ButtonVariant,
  pressed = false,
  fontSize: number = FONT_SIZES.button,
): void {
  const dy = pressed ? 3 : 0;
  const radius = Math.min(18, Math.round(h * 0.34));
  const spec = BUTTON_STYLE_TABLE[variant];

  ctx.save();
  drawRoundedRect(ctx, x + 1, y + 6.5, w - 2, h, radius);
  ctx.fillStyle = ANIME_PALETTE.shadowWarm;
  ctx.fill();

  drawRoundedRect(ctx, x, y + 4, w, h, radius);
  ctx.fillStyle = spec.lip;
  ctx.fill();
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = spec.border;
  ctx.stroke();

  drawRoundedRect(ctx, x, y + dy, w, h, radius);
  const grad = ctx.createLinearGradient(0, y + dy, 0, y + dy + h);
  grad.addColorStop(0, spec.gradTop);
  grad.addColorStop(1, spec.gradBottom);
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.lineWidth = 2.2;
  ctx.strokeStyle = spec.border;
  ctx.stroke();

  if (w > 28 && h > 24) {
    drawRoundedRect(
      ctx,
      x + 5,
      y + dy + 3.5,
      w - 10,
      Math.max(6, h * 0.34),
      Math.max(4, radius - 4),
    );
    ctx.fillStyle = spec.darkFill ? "rgba(255, 255, 255, 0.28)" : "rgba(255, 255, 255, 0.58)";
    ctx.fill();
  }

  if (label) {
    if (spec.darkFill) {
      drawGameTitleText(ctx, label, x + w / 2, y + dy + h / 2 + 0.5, {
        size: fontSize,
        topColor: "#FFFFFF",
        bottomColor: "#FFF6DE",
        strokeColor: spec.textStroke,
        strokeWidth: Math.max(3.2, fontSize * 0.16),
        extrudeColor: spec.textStroke,
        extrudeY: 1.8,
      });
    } else {
      drawSoftText(ctx, label, x + w / 2, y + dy + h / 2 + 0.5, {
        size: fontSize,
        weight: "800",
        displayFont: fontSize >= 20,
        color: spec.textColor,
      });
    }
  }
  ctx.restore();
}
