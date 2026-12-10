import { ANIME_PALETTE, drawRoundedRect } from "./typography";

export function drawSpeakerIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  muted: boolean,
): void {
  const s = size * 0.5;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  ctx.beginPath();
  ctx.moveTo(-s * 0.72, -s * 0.28);
  ctx.lineTo(-s * 0.36, -s * 0.28);
  ctx.lineTo(s * 0.08, -s * 0.66);
  ctx.lineTo(s * 0.08, s * 0.66);
  ctx.lineTo(-s * 0.36, s * 0.28);
  ctx.lineTo(-s * 0.72, s * 0.28);
  ctx.closePath();
  ctx.fillStyle = muted ? ANIME_PALETTE.inkMuted : ANIME_PALETTE.inkDark;
  ctx.fill();

  if (muted) {
    ctx.strokeStyle = ANIME_PALETTE.ctaCoralDark;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(s * 0.32, -s * 0.3);
    ctx.lineTo(s * 0.78, s * 0.3);
    ctx.moveTo(s * 0.78, -s * 0.3);
    ctx.lineTo(s * 0.32, s * 0.3);
    ctx.stroke();
  } else {
    ctx.strokeStyle = ANIME_PALETTE.inkDark;
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.arc(s * 0.12, 0, s * 0.38, -0.68, 0.68);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(s * 0.12, 0, s * 0.68, -0.68, 0.68);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawGearIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
): void {
  const outerR = size * 0.42;
  const bodyR = size * 0.31;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = ANIME_PALETTE.inkDark;
  ctx.strokeStyle = ANIME_PALETTE.inkDark;

  for (let i = 0; i < 6; i += 1) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 3);
    drawRoundedRect(ctx, -2.3, -outerR, 4.6, outerR * 2, 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.beginPath();
  ctx.arc(0, 0, bodyR, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(0, 0, size * 0.14, 0, Math.PI * 2);
  ctx.fillStyle = ANIME_PALETTE.creamLight;
  ctx.fill();
  ctx.restore();
}

export function drawPauseBarsIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
): void {
  const barW = Math.max(3.8, size * 0.18);
  const barH = size * 0.62;
  const gap = size * 0.16;
  ctx.save();
  ctx.fillStyle = ANIME_PALETTE.inkDark;
  drawRoundedRect(ctx, cx - gap / 2 - barW, cy - barH / 2, barW, barH, 2);
  ctx.fill();
  drawRoundedRect(ctx, cx + gap / 2, cy - barH / 2, barW, barH, 2);
  ctx.fill();
  ctx.restore();
}

export function drawMusicBeamIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  color: string = ANIME_PALETTE.inkDark,
): void {
  const s = size * 0.46;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  ctx.beginPath();
  ctx.ellipse(-s * 0.42, s * 0.44, s * 0.28, s * 0.2, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(s * 0.34, s * 0.32, s * 0.28, s * 0.2, -0.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(-s * 0.18, s * 0.38);
  ctx.lineTo(-s * 0.18, -s * 0.48);
  ctx.lineTo(s * 0.58, -s * 0.62);
  ctx.lineTo(s * 0.58, s * 0.26);
  ctx.stroke();
  ctx.restore();
}

export function drawBellIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  color: string = ANIME_PALETTE.inkDark,
): void {
  const s = size * 0.46;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  ctx.beginPath();
  ctx.arc(0, -s * 0.12, s * 0.46, Math.PI, 0);
  ctx.lineTo(s * 0.62, s * 0.36);
  ctx.lineTo(-s * 0.62, s * 0.36);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.arc(0, s * 0.52, s * 0.18, 0, Math.PI);
  ctx.fill();
  ctx.restore();
}

export function drawUndoArrowIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  color: string = ANIME_PALETTE.inkDark,
): void {
  const r = size * 0.34;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.3;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  ctx.beginPath();
  ctx.arc(0, r * 0.18, r, -Math.PI * 0.78, Math.PI * 0.35);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-r * 0.92, -r * 0.12);
  ctx.lineTo(-r * 0.82, -r * 0.72);
  ctx.lineTo(-r * 0.24, -r * 0.52);
  ctx.stroke();
  ctx.restore();
}

export function drawShuffleArrowsIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  color: string = ANIME_PALETTE.inkDark,
): void {
  const s = size * 0.38;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.1;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  ctx.beginPath();
  ctx.moveTo(-s, -s * 0.55);
  ctx.lineTo(-s * 0.25, -s * 0.55);
  ctx.lineTo(s * 0.35, s * 0.55);
  ctx.lineTo(s, s * 0.55);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-s, s * 0.55);
  ctx.lineTo(-s * 0.25, s * 0.55);
  ctx.lineTo(s * 0.35, -s * 0.55);
  ctx.lineTo(s, -s * 0.55);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(s * 0.68, -s * 0.85);
  ctx.lineTo(s, -s * 0.55);
  ctx.lineTo(s * 0.68, -s * 0.25);
  ctx.moveTo(s * 0.68, s * 0.25);
  ctx.lineTo(s, s * 0.55);
  ctx.lineTo(s * 0.68, s * 0.85);
  ctx.stroke();
  ctx.restore();
}

export function drawMagnetIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  color: string = ANIME_PALETTE.inkDark,
): void {
  const r = size * 0.3;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  ctx.lineCap = "round";

  ctx.beginPath();
  ctx.moveTo(-r, -r * 0.75);
  ctx.lineTo(-r, r * 0.15);
  ctx.arc(0, r * 0.15, r, Math.PI, 0, true);
  ctx.lineTo(r, -r * 0.75);
  ctx.stroke();

  ctx.fillStyle = ANIME_PALETTE.ctaCoral;
  ctx.fillRect(-r - 1.4, -r * 0.9, 2.8, 3.2);
  ctx.fillRect(r - 1.4, -r * 0.9, 2.8, 3.2);
  ctx.restore();
}

export function drawExpandBoxIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  color: string = ANIME_PALETTE.inkDark,
): void {
  const s = size * 0.36;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.lineCap = "round";
  drawRoundedRect(ctx, -s, -s * 0.85, s * 2, s * 1.7, 3);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(0, -s * 0.42);
  ctx.lineTo(0, s * 0.42);
  ctx.moveTo(-s * 0.42, 0);
  ctx.lineTo(s * 0.42, 0);
  ctx.stroke();
  ctx.restore();
}

export function drawClockFaceIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  color: string = ANIME_PALETTE.inkDark,
): void {
  const r = size * 0.42;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.9;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(0, -r * 0.56);
  ctx.lineTo(0, 0);
  ctx.lineTo(r * 0.42, r * 0.22);
  ctx.stroke();
  ctx.restore();
}

export function drawCrownBadgeIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
): void {
  const w = size * 0.46;
  const h = size * 0.34;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.beginPath();
  ctx.moveTo(-w, h);
  ctx.lineTo(-w * 0.85, -h * 0.65);
  ctx.lineTo(-w * 0.3, h * 0.05);
  ctx.lineTo(0, -h);
  ctx.lineTo(w * 0.3, h * 0.05);
  ctx.lineTo(w * 0.85, -h * 0.65);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fillStyle = ANIME_PALETTE.goldBright;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.lineJoin = "round";
  ctx.strokeStyle = ANIME_PALETTE.lineBrown;
  ctx.stroke();
  ctx.restore();
}

export function drawSparkleHintIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  color: string = ANIME_PALETTE.creamLight,
): void {
  const r = size * 0.44;
  const inner = r * 0.32;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.quadraticCurveTo(inner, -inner, r, 0);
  ctx.quadraticCurveTo(inner, inner, 0, r);
  ctx.quadraticCurveTo(-inner, inner, -r, 0);
  ctx.quadraticCurveTo(-inner, -inner, 0, -r);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawMapGridIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  color: string = ANIME_PALETTE.inkDark,
): void {
  const cell = size * 0.36;
  const gap = size * 0.08;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  for (const dx of [-gap / 2 - cell, gap / 2]) {
    for (const dy of [-gap / 2 - cell, gap / 2]) {
      drawRoundedRect(ctx, dx, dy, cell, cell, 2.5);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function drawLockIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  color: string = ANIME_PALETTE.inkMuted,
): void {
  const w = size * 0.62;
  const h = size * 0.48;
  ctx.save();
  ctx.translate(cx, cy + size * 0.06);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(1.7, size * 0.12);
  ctx.lineCap = "round";

  ctx.beginPath();
  ctx.arc(0, -h * 0.42, w * 0.28, Math.PI, 0);
  ctx.stroke();

  drawRoundedRect(ctx, -w / 2, -h * 0.35, w, h, 3.2);
  ctx.fill();
  ctx.restore();
}

export function drawChevronIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  dir: "left" | "right",
  color: string = ANIME_PALETTE.inkDark,
): void {
  const dx = dir === "left" ? -1 : 1;
  const a = size * 0.28;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.4;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(-dx * a * 0.5, -a);
  ctx.lineTo(dx * a * 0.6, 0);
  ctx.lineTo(-dx * a * 0.5, a);
  ctx.stroke();
  ctx.restore();
}

export function drawCloseCrossIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
): void {
  const a = size * 0.26;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = ANIME_PALETTE.inkDark;
  ctx.lineWidth = 2.5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-a, -a);
  ctx.lineTo(a, a);
  ctx.moveTo(a, -a);
  ctx.lineTo(-a, a);
  ctx.stroke();
  ctx.restore();
}

export function drawPlumpStarIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  filled = true,
): void {
  const innerR = outerR * 0.48;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / 5 - Math.PI / 2;
    const px = Math.cos(angle) * r;
    const py = Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = filled ? ANIME_PALETTE.hintGold : "rgba(180, 152, 122, 0.26)";
  ctx.fill();
  ctx.lineWidth = Math.max(1.4, outerR * 0.15);
  ctx.lineJoin = "round";
  ctx.strokeStyle = filled ? ANIME_PALETTE.lineBrown : "#A9927B";
  ctx.stroke();
  ctx.restore();
}
