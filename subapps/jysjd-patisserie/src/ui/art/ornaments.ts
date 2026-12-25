/**
 * Hand-authored inline SVG ornaments for the Belle Époque Diegetic Craft Layer.
 * All shapes use a 2-tone "ink under-stroke + material over-stroke" technique so
 * brass bars, silver blades and enamel keys read as physical objects, never as
 * flat web icons. Materials resolve from `svg-defs.ts`.
 */
import type { ChefUtensilId } from "../../contracts/types";
import { esc, hashString } from "../dom";

const INK = "#2B1A12";

/** Ink under-stroke + material over-stroke for metal bars. */
function bar(d: string, width: number, material: string): string {
  return `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${width + 2.4}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${material}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
}

const svg = (viewBox: string, body: string, cls = ""): string =>
  `<svg class="pz-ico ${cls}" viewBox="${viewBox}" aria-hidden="true" focusable="false">${body}</svg>`;

// ---------------------------------------------------------------------------
// Chef's 5 physical utensils (64 x 64)
// ---------------------------------------------------------------------------

const TONGS = svg(
  "0 0 64 64",
  `<g filter="url(#pz-drop)">${bar("M32 9 C25 9 23 15 24 22 L15 55", 4.4, "url(#pz-brass)")}${bar(
    "M32 9 C39 9 41 15 40 22 L49 55",
    4.4,
    "url(#pz-brass)",
  )}<circle cx="32" cy="10" r="4.2" fill="url(#pz-brass)" stroke="${INK}" stroke-width="1.5"/><ellipse cx="20.6" cy="36" rx="2.9" ry="8.2" transform="rotate(16 20.6 36)" fill="url(#pz-pearl)" stroke="${INK}" stroke-width="1.4"/><ellipse cx="43.4" cy="36" rx="2.9" ry="8.2" transform="rotate(-16 43.4 36)" fill="url(#pz-pearl)" stroke="${INK}" stroke-width="1.4"/><path d="M10 54 q5 -5 9 1 q-3 5 -9 -1z" fill="url(#pz-brass)" stroke="${INK}" stroke-width="1.4"/><path d="M54 54 q-5 -5 -9 1 q3 5 9 -1z" fill="url(#pz-brass)" stroke="${INK}" stroke-width="1.4"/></g>`,
);

const SPATULA = svg(
  "0 0 64 64",
  `<g filter="url(#pz-drop)">${bar("M50 8 L37 30", 5.2, "url(#pz-brass)")}<path d="M38 27 L13 49 Q14 58 23 57 L45 35 Z" fill="url(#pz-silver)" stroke="${INK}" stroke-width="1.7" stroke-linejoin="round"/><path d="M33 35 L21 48 M38 37 L27 50" stroke="#8C949C" stroke-width="1.1" stroke-linecap="round"/><path d="M17 50 q3 4 6 3" stroke="#FFFFFF" stroke-width="1.4" fill="none" stroke-linecap="round"/><circle cx="40" cy="30" r="1.7" fill="url(#pz-foil)" stroke="${INK}" stroke-width="0.9"/></g>`,
);

const WHISK = svg(
  "0 0 64 64",
  `<g filter="url(#pz-drop)"><g fill="none" stroke-linecap="round"><path d="M32 40 C17 30 19 6 32 6 C45 6 47 30 32 40" stroke="${INK}" stroke-width="3.6"/><path d="M32 40 C17 30 19 6 32 6 C45 6 47 30 32 40" stroke="url(#pz-foil)" stroke-width="1.8"/><path d="M32 40 C24 30 25 8 32 6 C39 8 40 30 32 40" stroke="${INK}" stroke-width="3.2"/><path d="M32 40 C24 30 25 8 32 6 C39 8 40 30 32 40" stroke="url(#pz-foil)" stroke-width="1.6"/><path d="M32 40 L32 6" stroke="${INK}" stroke-width="3"/><path d="M32 40 L32 6" stroke="url(#pz-foil)" stroke-width="1.4"/></g>${bar(
    "M32 41 L32 58",
    5.6,
    "url(#pz-brass)",
  )}<circle cx="32" cy="41" r="3.4" fill="url(#pz-brass)" stroke="${INK}" stroke-width="1.3"/><g fill="#FFFDF6"><circle cx="13" cy="14" r="1.6"/><circle cx="51" cy="19" r="1.2"/><circle cx="48" cy="8" r="1"/><circle cx="16" cy="27" r="1"/></g></g>`,
);

const TORCH = svg(
  "0 0 64 64",
  `<g filter="url(#pz-drop)"><path d="M10 13 Q27 5 46 13 L34 44 Q32 48 30 44 Z" fill="url(#pz-rose-silk)" stroke="${INK}" stroke-width="1.7" stroke-linejoin="round"/><path d="M18 12 L31 43 M28 9 L32 43 M38 10 L33 43" stroke="#FFFFFF" stroke-opacity="0.55" stroke-width="1.1"/><path d="M8 13 Q27 3 48 13 Q27 9 8 13Z" fill="url(#pz-brass)" stroke="${INK}" stroke-width="1.4"/><path d="M28.5 44 L35.5 44 L33.6 52 L30.4 52 Z" fill="url(#pz-foil)" stroke="${INK}" stroke-width="1.3"/><path d="M50 58 C42 56 43 47 49 42 C49 47 53 47 52 41 C58 46 58 56 50 58Z" fill="url(#pz-flame)" stroke="${INK}" stroke-width="1.3"/><path d="M50 56 C47 55 47 51 50 49 C50 52 52 52 52 50 C54 53 53 56 50 56Z" fill="#FFF4C2"/><path d="M27 58 q5 -6 10 0 q-5 3 -10 0z" fill="#FFFDF6" stroke="${INK}" stroke-width="1.2"/></g>`,
);

const SIDECAR = svg(
  "0 0 64 64",
  `<g filter="url(#pz-drop)"><path d="M12 30 Q32 6 52 30" fill="url(#pz-silver)" stroke="${INK}" stroke-width="1.7"/><circle cx="32" cy="15" r="3" fill="url(#pz-brass)" stroke="${INK}" stroke-width="1.3"/><ellipse cx="32" cy="44" rx="24" ry="10" fill="url(#pz-silver)" stroke="${INK}" stroke-width="1.8"/><ellipse cx="32" cy="42.5" rx="17" ry="6.4" fill="url(#pz-porcelain)" stroke="${INK}" stroke-width="1.3"/><path d="M32 38.6 V46.4 M27.6 42.5 H36.4" stroke="url(#pz-brass)" stroke-width="3" stroke-linecap="round"/><path d="M32 38.6 V46.4 M27.6 42.5 H36.4" stroke="${INK}" stroke-width="0.8" stroke-linecap="round" opacity="0.5"/><rect x="8" y="29" width="8" height="6" rx="2" fill="url(#pz-brass)" stroke="${INK}" stroke-width="1.3"/></g>`,
);

export const UTENSIL_ART: Readonly<Record<ChefUtensilId, string>> = {
  pastry_tongs: TONGS,
  silver_spatula: SPATULA,
  golden_whisk: WHISK,
  piping_torch: TORCH,
  sidecar_saucer: SIDECAR,
};

export const UTENSIL_COPY: Readonly<Record<ChefUtensilId, { nameZh: string; verbZh: string; nameFr: string }>> = {
  pastry_tongs: { nameZh: "珠贝夹", verbZh: "撤回一步", nameFr: "Pinces" },
  silver_spatula: { nameZh: "银铲", verbZh: "移出三枚", nameFr: "Spatule" },
  golden_whisk: { nameZh: "金打蛋器", verbZh: "智能洗牌", nameFr: "Fouet d'or" },
  piping_torch: { nameZh: "裱花焰枪", verbZh: "凑齐一组", nameFr: "Chalumeau" },
  sidecar_saucer: { nameZh: "银边碟", verbZh: "加开一格", nameFr: "Soucoupe" },
};

// ---------------------------------------------------------------------------
// Service bell, pocket watch, crank, lever, cloche, padlock, coins
// ---------------------------------------------------------------------------

export const SERVICE_BELL = svg(
  "0 0 96 80",
  `<g filter="url(#pz-drop-soft)"><ellipse cx="48" cy="68" rx="42" ry="8.5" fill="url(#pz-brass-h)" stroke="${INK}" stroke-width="2"/><ellipse cx="48" cy="66" rx="36" ry="5" fill="#8C6620" opacity="0.55"/><path d="M12 64 C12 32 84 32 84 64 Z" fill="url(#pz-brass)" stroke="${INK}" stroke-width="2.2"/><path d="M22 56 C24 42 38 36 50 36" stroke="#FFF8D8" stroke-width="3.4" fill="none" stroke-linecap="round" opacity="0.8"/><rect class="pz-bell-plunger" x="44" y="16" width="8" height="20" rx="3" fill="url(#pz-brass-h)" stroke="${INK}" stroke-width="1.8"/><ellipse class="pz-bell-plunger" cx="48" cy="15" rx="9" ry="5" fill="url(#pz-brass)" stroke="${INK}" stroke-width="1.8"/></g>`,
  "pz-bell-art",
);

export const HAND_BELL = svg(
  "0 0 48 48",
  `<g filter="url(#pz-drop)">${bar("M24 4 L24 14", 4.6, "#6B4A2B")}<path d="M10 36 C10 18 38 18 38 36 L41 39 L7 39 Z" fill="url(#pz-brass)" stroke="${INK}" stroke-width="1.7" stroke-linejoin="round"/><circle cx="24" cy="42" r="3.4" fill="url(#pz-brass)" stroke="${INK}" stroke-width="1.4"/><path d="M15 31 C16 25 20 22 24 22" stroke="#FFF8D8" stroke-width="2" fill="none" stroke-linecap="round"/></g>`,
);

export const POCKET_WATCH = svg(
  "0 0 48 48",
  `<g filter="url(#pz-drop)"><rect x="20" y="2" width="8" height="6" rx="2" fill="url(#pz-brass)" stroke="${INK}" stroke-width="1.4"/><circle cx="24" cy="27" r="19" fill="url(#pz-brass)" stroke="${INK}" stroke-width="1.8"/><circle cx="24" cy="27" r="14.5" fill="url(#pz-gauge-face)" stroke="${INK}" stroke-width="1.2"/><g stroke="${INK}" stroke-width="1.2" stroke-linecap="round"><path d="M24 14.5 V17"/><path d="M36.5 27 H34"/><path d="M24 39.5 V37"/><path d="M11.5 27 H14"/></g><path class="pz-watch-hand" d="M24 27 L24 18.5" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/><path d="M24 27 L30 30" stroke="#C93B4E" stroke-width="1.4" stroke-linecap="round"/><circle cx="24" cy="27" r="1.8" fill="url(#pz-foil)" stroke="${INK}" stroke-width="0.8"/></g>`,
);

export const BRASS_LEVER_BACK = svg(
  "0 0 48 48",
  `<g filter="url(#pz-drop)"><circle cx="24" cy="24" r="19" fill="url(#pz-enamel-celadon)" stroke="${INK}" stroke-width="1.8"/><circle cx="24" cy="24" r="15" fill="none" stroke="url(#pz-brass)" stroke-width="2.4"/><path d="M28 14 L17 24 L28 34" fill="none" stroke="${INK}" stroke-width="5.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M28 14 L17 24 L28 34" fill="none" stroke="url(#pz-foil)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></g>`,
);

export const BRASS_CRANK_RESTART = svg(
  "0 0 48 48",
  `<g filter="url(#pz-drop)"><circle cx="24" cy="24" r="19" fill="url(#pz-enamel-ivory)" stroke="${INK}" stroke-width="1.8"/><path d="M33 16 A12 12 0 1 0 36 26" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><path d="M33 16 A12 12 0 1 0 36 26" fill="none" stroke="url(#pz-brass)" stroke-width="2.8" stroke-linecap="round"/><path d="M27 11 L35 15 L31 22 Z" fill="url(#pz-brass)" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/></g>`,
);

export const BRASS_PIN_CLOSE = svg(
  "0 0 40 40",
  `<g filter="url(#pz-drop)"><circle cx="20" cy="20" r="16" fill="url(#pz-brass)" stroke="${INK}" stroke-width="1.8"/><circle cx="20" cy="20" r="11.5" fill="url(#pz-enamel-rose)" stroke="${INK}" stroke-width="1.1"/><path d="M14.5 14.5 L25.5 25.5 M25.5 14.5 L14.5 25.5" stroke="${INK}" stroke-width="3" stroke-linecap="round"/></g>`,
);

export const SILVER_CLOCHE = svg(
  "0 0 120 96",
  `<g filter="url(#pz-drop-soft)"><ellipse cx="60" cy="84" rx="56" ry="9" fill="url(#pz-silver)" stroke="${INK}" stroke-width="2"/><path d="M10 80 C10 34 110 34 110 80 Z" fill="url(#pz-silver)" stroke="${INK}" stroke-width="2.2"/><path d="M24 70 C26 50 44 40 62 40" stroke="#FFFFFF" stroke-width="5" fill="none" stroke-linecap="round" opacity="0.85"/><path d="M14 78 H106" stroke="url(#pz-brass-h)" stroke-width="4"/><ellipse cx="60" cy="30" rx="9" ry="6" fill="url(#pz-brass)" stroke="${INK}" stroke-width="1.8"/><rect x="56" y="33" width="8" height="6" rx="2" fill="url(#pz-brass)" stroke="${INK}" stroke-width="1.4"/></g>`,
  "pz-cloche-art",
);

export const PADLOCK = svg(
  "0 0 24 24",
  `<path d="M7.5 11 V8 a4.5 4.5 0 0 1 9 0 V11" fill="none" stroke="${INK}" stroke-width="3.4"/><path d="M7.5 11 V8 a4.5 4.5 0 0 1 9 0 V11" fill="none" stroke="url(#pz-silver)" stroke-width="1.8"/><rect x="5" y="10.5" width="14" height="11" rx="2.6" fill="url(#pz-brass)" stroke="${INK}" stroke-width="1.4"/><circle cx="12" cy="15.4" r="1.6" fill="${INK}"/><path d="M12 16 V18.6" stroke="${INK}" stroke-width="1.4"/>`,
  "pz-padlock",
);

export const GOLD_COIN = svg(
  "0 0 24 24",
  `<circle cx="12" cy="12.6" r="10" fill="#8C6620"/><circle cx="12" cy="11.6" r="10" fill="url(#pz-foil)" stroke="${INK}" stroke-width="1.3"/><circle cx="12" cy="11.6" r="6.6" fill="none" stroke="#B88A2E" stroke-width="1.1"/><path d="M8.6 14.6 V8.8 L12 12 L15.4 8.8 V14.6" fill="none" stroke="#7C5A17" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/>`,
  "pz-coin",
);

export const VANILLA_POD = svg(
  "0 0 24 24",
  `<path d="M4 20 C8 12 14 6 21 3 C18 10 12 16 4 20Z" fill="#4A2C1A" stroke="${INK}" stroke-width="1.2"/><path d="M6 18 C10 12 15 8 19 5" stroke="#8A5A36" stroke-width="1" fill="none"/><path d="M15 3 q2 3 -1 5 M20 9 q-3 1 -4 -2" stroke="#A8C8B8" stroke-width="1.4" fill="none" stroke-linecap="round"/>`,
  "pz-vanilla",
);

export const RECIPE_STAR = (lit: boolean): string =>
  svg(
    "0 0 24 24",
    `<path d="M12 2.6 L14.7 8.6 L21.2 9.2 L16.3 13.5 L17.8 19.9 L12 16.5 L6.2 19.9 L7.7 13.5 L2.8 9.2 L9.3 8.6 Z" fill="${lit ? "url(#pz-foil)" : "#E5DCD2"}" stroke="${lit ? INK : "#B8A994"}" stroke-width="1.3" stroke-linejoin="round"/>`,
    lit ? "pz-star is-lit" : "pz-star",
  );

// ---------------------------------------------------------------------------
// Register-key glyphs (enamel keycaps, 32 x 32)
// ---------------------------------------------------------------------------

const KEY_GLYPH_BODY = {
  vitrine: `<path d="M6 25 H26 M9 25 V14 Q16 6 23 14 V25" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/><path d="M11 20 q5 -6 10 0" fill="#F2C6CE" stroke="${INK}" stroke-width="1.6"/><circle cx="16" cy="8" r="1.8" fill="url(#pz-foil)" stroke="${INK}" stroke-width="1"/>`,
  atelier: `<path d="M8 25 L22 8" stroke="${INK}" stroke-width="4.2" stroke-linecap="round"/><path d="M8 25 L22 8" stroke="url(#pz-brass)" stroke-width="2.2" stroke-linecap="round"/><path d="M10 9 C6 13 9 19 14 16 C17 13 14 7 10 9Z" fill="url(#pz-silver)" stroke="${INK}" stroke-width="1.5"/><path d="M19 19 L26 26" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`,
  recipes: `<path d="M5 8 Q11 5 16 9 Q21 5 27 8 V25 Q21 22 16 26 Q11 22 5 25 Z" fill="url(#pz-porcelain)" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/><path d="M16 9 V26" stroke="${INK}" stroke-width="1.4"/><path d="M8 13 H13 M8 17 H13 M19 13 H24 M19 17 H24" stroke="#A88B67" stroke-width="1.2"/><circle cx="21.5" cy="22" r="2.4" fill="url(#pz-wax-crimson)" stroke="${INK}" stroke-width="0.9"/>`,
  patrons: `<path d="M7 12 L9 4 L14 9 H18 L23 4 L25 12 Q28 26 16 26 Q4 26 7 12Z" fill="#F4E3C8" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/><circle cx="12.5" cy="16" r="1.6" fill="${INK}"/><circle cx="19.5" cy="16" r="1.6" fill="${INK}"/><path d="M14.5 20 Q16 21.6 17.5 20" stroke="${INK}" stroke-width="1.3" fill="none"/><path d="M11 23.5 H21" stroke="url(#pz-wax-crimson)" stroke-width="2.4" stroke-linecap="round"/>`,
  postcards: `<rect x="4.5" y="8" width="23" height="16" rx="1.6" fill="url(#pz-porcelain)" stroke="${INK}" stroke-width="1.8"/><path d="M4.5 9 L16 18 L27.5 9" fill="none" stroke="${INK}" stroke-width="1.5"/><circle cx="16" cy="18.5" r="3.2" fill="url(#pz-wax-crimson)" stroke="${INK}" stroke-width="1"/>`,
  tickets: `<path d="M7 5 H25 V27 L22 25 L19 27 L16 25 L13 27 L10 25 L7 27 Z" fill="url(#pz-porcelain)" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/><path d="M11 11 H21 M11 15 H21 M11 19 H17" stroke="#A88B67" stroke-width="1.4" stroke-linecap="round"/>`,
} as const;
export type KeyGlyphId = keyof typeof KEY_GLYPH_BODY;

export function keyGlyph(id: KeyGlyphId): string {
  return svg("0 0 32 32", KEY_GLYPH_BODY[id], "pz-key-glyph");
}

// ---------------------------------------------------------------------------
// Procedural wax seal (irregular poured-wax rim, embossed monogram)
// ---------------------------------------------------------------------------

export type WaxTone = "crimson" | "celadon" | "gold";

function waxRimPath(seed: number, lobes = 13): string {
  const pts: string[] = [];
  for (let i = 0; i < lobes; i += 1) {
    const a = (i / lobes) * Math.PI * 2;
    const jitter = ((seed >> (i % 24)) & 7) / 7;
    const r = 15.2 + jitter * 2.4;
    pts.push(`${(20 + Math.cos(a) * r).toFixed(2)} ${(20 + Math.sin(a) * r).toFixed(2)}`);
  }
  return `M${pts.join(" L")} Z`;
}

export function waxSeal(text: string, tone: WaxTone = "crimson", seedKey = text): string {
  const seed = hashString(seedKey);
  const fontSize = text.length > 2 ? 9.5 : 13;
  return svg(
    "0 0 40 40",
    `<g filter="url(#pz-drop)"><path d="${waxRimPath(seed)}" fill="url(#pz-wax-${tone})" stroke="#1E1310" stroke-opacity="0.35" stroke-width="1" stroke-linejoin="round" filter="url(#pz-wax-emboss)"/><circle cx="20" cy="20" r="11" fill="none" stroke="#000" stroke-opacity="0.22" stroke-width="1.6"/><circle cx="20" cy="20" r="11" fill="none" stroke="#FFF" stroke-opacity="0.18" stroke-width="0.8" transform="translate(-0.5 -0.6)"/><text x="20" y="20.5" text-anchor="middle" dominant-baseline="central" font-size="${fontSize}" font-weight="700" fill="#FFF6E6" fill-opacity="0.92" style="font-family:var(--pz-font-counter)">${esc(
      text,
    )}</text></g>`,
    `pz-wax pz-wax--${tone}`,
  );
}

// ---------------------------------------------------------------------------
// Guild rosette (boutique level plaque) with EXP arc
// ---------------------------------------------------------------------------

function rosettePetals(): string {
  const pts: string[] = [];
  const n = 16;
  for (let i = 0; i < n * 2; i += 1) {
    const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 === 0 ? 30 : 25.5;
    pts.push(`${(32 + Math.cos(a) * r).toFixed(2)} ${(32 + Math.sin(a) * r).toFixed(2)}`);
  }
  return `M${pts.join(" L")} Z`;
}

const ROSETTE_PETALS = rosettePetals();

export function guildRosette(level: number, expRatio: number): string {
  const circumference = 2 * Math.PI * 21;
  const filled = Math.max(0, Math.min(1, expRatio)) * circumference;
  return svg(
    "0 0 64 64",
    `<g filter="url(#pz-drop)"><path d="${ROSETTE_PETALS}" fill="url(#pz-foil)" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/><circle cx="32" cy="32" r="21" fill="url(#pz-enamel-celadon)" stroke="${INK}" stroke-width="1.4"/><circle cx="32" cy="32" r="21" fill="none" stroke="#F7E39C" stroke-width="3.2" stroke-dasharray="${filled.toFixed(
      2,
    )} ${circumference.toFixed(2)}" transform="rotate(-90 32 32)" stroke-linecap="round"/><circle cx="32" cy="32" r="16.5" fill="url(#pz-enamel-ivory)" stroke="${INK}" stroke-width="1.1"/><text x="32" y="27.5" text-anchor="middle" font-size="6.5" letter-spacing="0.8" fill="#2E4A43" style="font-family:var(--pz-font-display)">MAISON</text><text x="32" y="37.5" text-anchor="middle" font-size="12.5" font-weight="700" fill="${INK}" style="font-family:var(--pz-font-counter)">${level}</text></g>`,
    "pz-rosette",
  );
}

// ---------------------------------------------------------------------------
// Flambé manometer (pressure dial) — needle rotated via CSS var `--pz-needle`
// ---------------------------------------------------------------------------

function gaugeTicks(): string {
  const out: string[] = [];
  for (let i = 0; i <= 12; i += 1) {
    const deg = -120 + i * 20;
    const rad = ((deg - 90) * Math.PI) / 180;
    const major = i % 3 === 0;
    const r1 = major ? 33 : 35.5;
    const x1 = 50 + Math.cos(rad) * r1;
    const y1 = 52 + Math.sin(rad) * r1;
    const x2 = 50 + Math.cos(rad) * 39.5;
    const y2 = 52 + Math.sin(rad) * 39.5;
    out.push(
      `<path d="M${x1.toFixed(2)} ${y1.toFixed(2)} L${x2.toFixed(2)} ${y2.toFixed(2)}" stroke="${INK}" stroke-width="${major ? 2 : 1.1}" stroke-linecap="round"/>`,
    );
  }
  return out.join("");
}

function arcPath(cx: number, cy: number, r: number, fromDeg: number, toDeg: number): string {
  const toXY = (deg: number) => {
    const rad = ((deg - 90) * Math.PI) / 180;
    return `${(cx + Math.cos(rad) * r).toFixed(2)} ${(cy + Math.sin(rad) * r).toFixed(2)}`;
  };
  const large = toDeg - fromDeg > 180 ? 1 : 0;
  return `M${toXY(fromDeg)} A${r} ${r} 0 ${large} 1 ${toXY(toDeg)}`;
}

export const MANOMETER = svg(
  "0 0 100 100",
  `<g filter="url(#pz-drop-soft)"><circle cx="50" cy="52" r="47" fill="url(#pz-brass)" stroke="${INK}" stroke-width="2"/><circle cx="50" cy="52" r="42" fill="url(#pz-gauge-face)" stroke="${INK}" stroke-width="1.4"/><path d="${arcPath(
    50,
    52,
    37,
    -120,
    60,
  )}" stroke="#A8C8B8" stroke-width="5" fill="none" opacity="0.55"/><path class="pz-gauge-hot" d="${arcPath(
    50,
    52,
    37,
    60,
    120,
  )}" stroke="#C93B4E" stroke-width="5.4" fill="none"/>${gaugeTicks()}<text x="50" y="74" text-anchor="middle" font-size="7.4" letter-spacing="1.6" fill="#2E4A43" style="font-family:var(--pz-font-display)">FLAMBÉ</text><g class="pz-gauge-needle"><path d="M50 52 L48.2 50 L50 17 L51.8 50 Z" fill="#C93B4E" stroke="${INK}" stroke-width="1"/><path d="M50 52 L50 62" stroke="${INK}" stroke-width="3" stroke-linecap="round"/></g><circle cx="50" cy="52" r="5" fill="url(#pz-brass)" stroke="${INK}" stroke-width="1.3"/><path d="M30 34 A26 26 0 0 1 48 25" stroke="#FFFFFF" stroke-width="3" fill="none" opacity="0.6" stroke-linecap="round"/></g>`,
  "pz-manometer-art",
);
