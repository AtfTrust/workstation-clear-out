/**
 * Pastry medallions for the DOM layer.
 *
 * Primary path: crop the baked `pastryAtlas` (Belle Époque gouache tiles) via CSS
 * background when the app shell hands us the GeneratedAssetManifest.
 * Fallback path (zero external files): a procedural gouache silhouette per
 * `SilhouetteClass`, tinted from the pastry's own palette with an ink contour,
 * glaze highlight and the archetype hallmark pip in the corner.
 */
import type {
  GeneratedAssetManifest,
  PastryDef,
  SilhouetteClass,
  SpriteAtlasDescriptor,
} from "../../contracts/types";
import { esc } from "../dom";

const INK = "#2B1A12";

type Shape = (p: string, a: string) => string;

const SHAPES: Readonly<Record<SilhouetteClass, Shape>> = {
  crescent: (p, a) =>
    `<path d="M8 42 C10 24 24 15 32 15 C40 15 54 24 56 42 C50 37 45 37 41 41 C39 32 25 32 23 41 C19 37 14 37 8 42Z" fill="${p}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/><path d="M23 41 C26 30 38 30 41 41 M18 39 C20 28 26 22 32 21 M46 39 C44 28 38 22 32 21" stroke="${a}" stroke-width="1.6" fill="none"/>`,
  bolster: (p, a) =>
    `<rect x="9" y="20" width="46" height="26" rx="9" fill="${p}" stroke="${INK}" stroke-width="2.2"/><path d="M22 21 V45 M42 21 V45" stroke="${a}" stroke-width="4.4" stroke-linecap="round"/><path d="M14 26 Q32 20 50 26" stroke="#FFF" stroke-opacity="0.45" stroke-width="2" fill="none"/>`,
  cylinder_tall: (p, a) =>
    `<path d="M18 52 L20 18 Q32 12 44 18 L46 52 Q32 57 18 52Z" fill="${p}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/><ellipse cx="32" cy="18" rx="12" ry="4.6" fill="${a}" stroke="${INK}" stroke-width="1.8"/><path d="M25 22 L24 51 M32 23 V54 M39 22 L40 51" stroke="${INK}" stroke-opacity="0.35" stroke-width="1.3"/>`,
  rosette_round: (p, a) =>
    `<ellipse cx="32" cy="40" rx="21" ry="9" fill="${p}" stroke="${INK}" stroke-width="2.2"/><rect x="13" y="30" width="38" height="7" rx="3.5" fill="${a}" stroke="${INK}" stroke-width="1.8"/><ellipse cx="32" cy="27" rx="21" ry="10" fill="${p}" stroke="${INK}" stroke-width="2.2"/><path d="M14 31 Q32 36 50 31" stroke="${INK}" stroke-opacity="0.35" stroke-width="1.2" fill="none"/>`,
  ingot_rect: (p, a) =>
    `<path d="M10 46 L16 22 H48 L54 46 Z" fill="${p}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/><path d="M16 22 H48 L46 28 H18 Z" fill="${a}" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/><circle cx="26" cy="36" r="1.6" fill="${a}"/><circle cx="38" cy="38" r="1.6" fill="${a}"/>`,
  wedge_triangle: (p, a) =>
    `<path d="M8 46 L50 20 L56 46 Z" fill="${p}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/><path d="M14 42 L52 30 M11 44.5 L54 38" stroke="${a}" stroke-width="3" fill="none"/><path d="M50 20 L56 46" stroke="${INK}" stroke-width="2.2"/><circle cx="50" cy="17" r="4.2" fill="#C93B4E" stroke="${INK}" stroke-width="1.6"/>`,
  ring_wheel: (p, a) =>
    `<ellipse cx="32" cy="36" rx="24" ry="14" fill="${p}" stroke="${INK}" stroke-width="2.2"/><ellipse cx="32" cy="35" rx="9" ry="4.6" fill="#FAF4EA" stroke="${INK}" stroke-width="1.8"/><path d="M12 32 q5 -6 10 0 q5 -6 10 0 q5 -6 10 0 q5 -6 10 0" stroke="${a}" stroke-width="3.6" fill="none" stroke-linecap="round"/>`,
  baton_long: (p, a) =>
    `<rect x="6" y="26" width="52" height="18" rx="9" fill="${p}" stroke="${INK}" stroke-width="2.2"/><path d="M10 31 Q32 22 54 31 L54 33 Q32 27 10 33Z" fill="${a}" stroke="${INK}" stroke-width="1.4"/><path d="M14 29 Q24 26 34 27" stroke="#FFF" stroke-opacity="0.6" stroke-width="1.8" fill="none" stroke-linecap="round"/>`,
  dome_hemisphere: (p, a) =>
    `<ellipse cx="32" cy="48" rx="24" ry="5" fill="${a}" stroke="${INK}" stroke-width="2"/><path d="M10 47 C10 18 54 18 54 47 Z" fill="${p}" stroke="${INK}" stroke-width="2.2"/><path d="M19 38 C20 28 27 24 34 24" stroke="#FFF" stroke-opacity="0.75" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="32" cy="20" r="3" fill="#F7E39C" stroke="${INK}" stroke-width="1.2"/>`,
  teacup_vessel: (p, a) =>
    `<ellipse cx="30" cy="50" rx="24" ry="5" fill="#FAF4EA" stroke="${INK}" stroke-width="1.8"/><path d="M12 26 H48 Q47 46 30 47 Q13 46 12 26Z" fill="${p}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/><path d="M47 30 q9 0 7 8 q-2 5 -9 4" stroke="${INK}" stroke-width="2.2" fill="none"/><ellipse cx="30" cy="26" rx="18" ry="3.6" fill="${a}" stroke="${INK}" stroke-width="1.6"/><path d="M24 18 q-3 -4 0 -8 M32 18 q-3 -4 0 -8" stroke="#B8A994" stroke-width="1.6" fill="none" stroke-linecap="round"/>`,
  goblet_tall: (p, a) =>
    `<path d="M14 18 H50 Q48 36 32 38 Q16 36 14 18Z" fill="#FFFFFF" fill-opacity="0.65" stroke="${INK}" stroke-width="2.2"/><path d="M17 20 Q32 4 47 20 Q32 26 17 20Z" fill="${p}" stroke="${INK}" stroke-width="1.8"/><circle cx="38" cy="12" r="3.4" fill="${a}" stroke="${INK}" stroke-width="1.3"/><path d="M32 38 V52 M22 54 H42" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>`,
  gift_tin: (p, a) =>
    `<rect x="12" y="24" width="40" height="26" rx="4" fill="${p}" stroke="${INK}" stroke-width="2.2"/><rect x="10" y="18" width="44" height="9" rx="3" fill="${p}" stroke="${INK}" stroke-width="2"/><path d="M32 18 V50" stroke="${a}" stroke-width="5"/><path d="M32 18 C24 8 18 14 26 18 M32 18 C40 8 46 14 38 18" stroke="${a}" stroke-width="3.2" fill="none" stroke-linecap="round"/>`,
};

function hallmarkPip(pastry: PastryDef): string {
  return `<g class="pz-pip"><circle cx="54" cy="10" r="7.4" fill="url(#pz-enamel-ivory)" stroke="${INK}" stroke-width="1.2"/><text x="54" y="10.6" text-anchor="middle" dominant-baseline="central" font-size="9" fill="${esc(
    pastry.hallmarkColorHex,
  )}">${esc(pastry.hallmarkSymbol)}</text></g>`;
}

export function proceduralPastrySvg(pastry: PastryDef, locked = false): string {
  const shape = SHAPES[pastry.silhouette] ?? SHAPES.rosette_round;
  const primary = locked ? "#5A463A" : esc(pastry.primaryColorHex);
  const accent = locked ? "#3E2F27" : esc(pastry.accentColorHex);
  const glaze = locked
    ? ""
    : `<ellipse cx="24" cy="24" rx="7" ry="3" fill="#FFF" opacity="0.38" transform="rotate(-24 24 24)"/>`;
  return `<svg class="pz-pastry-svg" viewBox="0 0 64 64" aria-hidden="true">${shape(primary, accent)}${glaze}${
    locked ? "" : hallmarkPip(pastry)
  }</svg>`;
}

let pastryAtlas: SpriteAtlasDescriptor | null = null;

export function setPastryAtlas(manifest: GeneratedAssetManifest | null): void {
  pastryAtlas = manifest?.pastryAtlas ?? null;
}

function atlasStyle(frameKey: string, sizePx: number): string | null {
  const atlas = pastryAtlas;
  const frame = atlas?.frames[frameKey];
  if (!atlas || !frame) return null;
  const scale = sizePx / Math.max(frame.w, frame.h);
  return `background-image:url('${esc(atlas.imageUrl)}');background-size:${(atlas.width * scale).toFixed(
    1,
  )}px ${(atlas.height * scale).toFixed(1)}px;background-position:${(-frame.x * scale).toFixed(1)}px ${(
    -frame.y * scale
  ).toFixed(1)}px;width:${sizePx}px;height:${sizePx}px`;
}

/**
 * Porcelain-coin medallion for a pastry. `size` is the CSS px edge length.
 * Locked pastries render as an espresso-ink silhouette under a frosted veil.
 */
export function pastryMedallion(pastry: PastryDef, size = 48, locked = false): string {
  const style = locked ? null : atlasStyle(pastry.atlasFrame, size);
  const label = `${pastry.nameZh} · ${pastry.nameFr}`;
  const inner = style
    ? `<span class="pz-pastry-atlas" style="${style}"></span>`
    : proceduralPastrySvg(pastry, locked);
  return `<span class="pz-pastry${locked ? " is-locked" : ""}" style="--pz-size:${size}px" role="img" aria-label="${esc(
    label,
  )}">${inner}</span>`;
}
