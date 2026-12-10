let runtimeLoadedFontFamily: string | null = null;

export function setRuntimeFontFamily(family: string | null): void {
  runtimeLoadedFontFamily = family && family.trim().length > 0 ? family.trim() : null;
}

const BASE_ROUNDED_FALLBACK =
  '"WcoRounded", "ZCOOL KuaiLe", "M PLUS Rounded 1c", "Hiragino Maru Gothic ProN", "Yuanti SC", "STYuanti-SC-Bold", "YouYuan", "PingFang SC", "Noto Sans SC", system-ui, -apple-system, sans-serif';

export function getDisplayFontStack(): string {
  return runtimeLoadedFontFamily
    ? `"${runtimeLoadedFontFamily}", ${BASE_ROUNDED_FALLBACK}`
    : BASE_ROUNDED_FALLBACK;
}

export const ANIME_PALETTE = {
  inkDark: "#3B2417",
  inkSoft: "#654939",
  inkMuted: "#937968",
  creamLight: "#FFFDF8",
  creamWarm: "#FAF1E0",
  creamCard: "#F3E6CE",
  woodDark: "#4A2D1D",
  woodMid: "#6D452E",
  woodRim: "#B98B5E",
  goldBright: "#FFE27A",
  goldDeep: "#DF9826",
  tileLip: "#CBB08E",
  tileLipCovered: "#B59A7B",
  paperBlocked: "#E3D2BC",
  blockedVeil: "rgba(76, 50, 32, 0.24)",
  lineBrown: "#4A3022",
  lineMuted: "#A38A76",
  stickyYellow: "#FFE57E",
  stickyFold: "#EBB844",
  stickyApricot: "#F8CF80",
  kraftOuter: "#D4AA78",
  kraftInner: "#F2E6D4",
  kraftDivider: "#B78E61",
  tapeCream: "#F5E6C4",
  tapeAmber: "#F0A24B",
  tapeDanger: "#DF5E4B",
  ctaGreenTop: "#6CC067",
  ctaGreen: "#57AD57",
  ctaGreenDark: "#3C7D3F",
  ctaGreenStroke: "#2B5B2E",
  ctaCoralTop: "#EE7D64",
  ctaCoral: "#DF674E",
  ctaCoralDark: "#A94531",
  ctaCoralStroke: "#752B1D",
  ctaAmberTop: "#FCE48E",
  ctaAmber: "#F2C550",
  ctaAmberDark: "#C29128",
  disabledFace: "#DFD5C7",
  disabledLip: "#BFB2A1",
  disabledBorder: "#968473",
  disabledText: "#867464",
  hintGold: "#F3B232",
  urgentRed: "#D94336",
  urgentCream: "#FFF0EC",
  shadowWarm: "rgba(56, 33, 18, 0.22)",
  shadowContact: "rgba(56, 33, 18, 0.14)",
  haloCream: "#FFFDF7",
} as const;

export const FONT_SIZES = {
  hero: 29,
  title: 23,
  cta: 20,
  clock: 18,
  button: 17,
  body: 15,
  caption: 13,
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
): string {
  return `${weight} ${Math.round(sizePx)}px ${getDisplayFontStack()}`;
}

function paintSoftTextEffects(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  opts: SoftTextOptions,
): void {
  if (opts.shadowOffsetY && opts.shadowOffsetY > 0) {
    ctx.fillStyle = opts.shadowColor ?? "rgba(46, 26, 14, 0.24)";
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
  ctx.font = buildSoftFont(opts.size, opts.weight ?? "700");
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
  const strokeW = opts.strokeWidth ?? Math.max(2.8, opts.size * 0.13);
  const extrudeY = opts.extrudeY ?? 1.4;
  const strokeColor = opts.strokeColor ?? ANIME_PALETTE.lineBrown;

  ctx.save();
  ctx.font = buildSoftFont(opts.size, "900");
  ctx.textAlign = opts.align ?? "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.miterLimit = 2;

  ctx.fillStyle = opts.extrudeColor ?? "rgba(59, 36, 23, 0.26)";
  ctx.fillText(text, x, y + extrudeY);

  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = strokeW;
  ctx.strokeText(text, x, y);

  ctx.fillStyle = opts.topColor ?? "#FFFDF7";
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

export type ButtonVariant = "green" | "cream" | "sticky" | "coral" | "disabled";

interface ButtonVisualSpec {
  readonly lip: string;
  readonly faceTop: string;
  readonly faceBottom: string;
  readonly border: string;
  readonly stitch: string;
  readonly textColor: string;
  readonly textHalo: string;
}

const BUTTON_STYLE_TABLE: Readonly<Record<ButtonVariant, ButtonVisualSpec>> = {
  green: {
    lip: ANIME_PALETTE.ctaGreenDark,
    faceTop: "#6DC068",
    faceBottom: "#58AE56",
    border: ANIME_PALETTE.lineBrown,
    stitch: "rgba(255, 253, 245, 0.34)",
    textColor: "#FFFDF8",
    textHalo: "#2B5B2E",
  },
  coral: {
    lip: ANIME_PALETTE.ctaCoralDark,
    faceTop: "#EB7C64",
    faceBottom: "#DA664D",
    border: ANIME_PALETTE.lineBrown,
    stitch: "rgba(255, 253, 245, 0.3)",
    textColor: "#FFFDF8",
    textHalo: "#752B1D",
  },
  sticky: {
    lip: "#C89B3C",
    faceTop: "#FFF0A6",
    faceBottom: "#F6D469",
    border: ANIME_PALETTE.lineBrown,
    stitch: "rgba(255, 255, 255, 0.55)",
    textColor: ANIME_PALETTE.inkDark,
    textHalo: "",
  },
  cream: {
    lip: "#C7AE8E",
    faceTop: "#FFFDF9",
    faceBottom: "#F3E6D1",
    border: ANIME_PALETTE.lineBrown,
    stitch: "rgba(255, 255, 255, 0.65)",
    textColor: ANIME_PALETTE.inkDark,
    textHalo: "",
  },
  disabled: {
    lip: ANIME_PALETTE.disabledLip,
    faceTop: "#EAE2D6",
    faceBottom: ANIME_PALETTE.disabledFace,
    border: ANIME_PALETTE.disabledBorder,
    stitch: "rgba(255, 255, 255, 0.25)",
    textColor: ANIME_PALETTE.disabledText,
    textHalo: "",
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
  const dy = pressed ? 2.5 : 0;
  const radius = Math.min(15, Math.round(h * 0.28));
  const spec = BUTTON_STYLE_TABLE[variant];

  ctx.save();
  drawRoundedRect(ctx, x + 1, y + 5, w - 2, h, radius);
  ctx.fillStyle = ANIME_PALETTE.shadowContact;
  ctx.fill();

  drawRoundedRect(ctx, x, y + 3, w, h, radius);
  ctx.fillStyle = spec.lip;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = spec.border;
  ctx.stroke();

  drawRoundedRect(ctx, x, y + dy, w, h, radius);
  const grad = ctx.createLinearGradient(0, y + dy, 0, y + dy + h);
  grad.addColorStop(0, spec.faceTop);
  grad.addColorStop(1, spec.faceBottom);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = spec.border;
  ctx.stroke();

  if (w > 26 && h > 22) {
    drawRoundedRect(ctx, x + 3.5, y + dy + 3, w - 7, h - 6, Math.max(4, radius - 3));
    ctx.lineWidth = 1;
    ctx.strokeStyle = spec.stitch;
    ctx.stroke();
  }

  if (label) {
    drawSoftText(ctx, label, x + w / 2, y + dy + h / 2 + 0.5, {
      size: fontSize,
      weight: "900",
      color: spec.textColor,
      ...(spec.textHalo ? { haloColor: spec.textHalo, haloWidth: 3 } : {}),
    });
  }
  ctx.restore();
}
