/**
 * Global SVG material library (gradients + filters) injected once at mount.
 * Every inline SVG ornament references these ids (`url(#pz-brass)` ...), so the
 * enamel / brass / porcelain / silver materials stay consistent across the HUD.
 *
 * NOTE: the host <svg> must NOT be `display:none` or gradients stop resolving in
 * WebKit; it is zero-sized and visually hidden instead.
 */

const LINEAR = (id: string, stops: readonly [number, string][], x2 = "0", y2 = "1"): string =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops
    .map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`)
    .join("")}</linearGradient>`;

const RADIAL = (id: string, stops: readonly [number, string][], cx = "0.38", cy = "0.32"): string =>
  `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="0.75">${stops
    .map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`)
    .join("")}</radialGradient>`;

const GRADIENTS: readonly string[] = [
  LINEAR("pz-brass", [
    [0, "#FBEFB8"],
    [0.22, "#E2BE62"],
    [0.5, "#C89B3C"],
    [0.78, "#8C6620"],
    [1, "#B8892F"],
  ]),
  LINEAR(
    "pz-brass-h",
    [
      [0, "#9A7226"],
      [0.18, "#E9CB76"],
      [0.5, "#C89B3C"],
      [0.82, "#F2DB8E"],
      [1, "#8C6620"],
    ],
    "1",
    "0",
  ),
  LINEAR("pz-foil", [
    [0, "#FFF8D8"],
    [0.35, "#F7E39C"],
    [0.6, "#D6AC48"],
    [1, "#F4DD8C"],
  ]),
  LINEAR("pz-porcelain", [
    [0, "#FFFFFF"],
    [0.55, "#FFFDF9"],
    [1, "#F1E7D9"],
  ]),
  LINEAR("pz-silver", [
    [0, "#FFFFFF"],
    [0.3, "#E4E8EC"],
    [0.62, "#A7AFB8"],
    [1, "#EEF1F4"],
  ]),
  LINEAR("pz-pearl", [
    [0, "#FFFFFF"],
    [0.4, "#F3E8F1"],
    [0.7, "#DCEBF0"],
    [1, "#F8F0E2"],
  ]),
  LINEAR("pz-copper", [
    [0, "#FAD1A6"],
    [0.45, "#C9773E"],
    [1, "#7A3E1C"],
  ]),
  LINEAR("pz-flame", [
    [0, "#FFF4C2"],
    [0.45, "#FFB347"],
    [1, "#D9542B"],
  ]),
  LINEAR("pz-rose-silk", [
    [0, "#FFE6EB"],
    [0.5, "#F2C6CE"],
    [1, "#D18E9C"],
  ]),
  RADIAL("pz-enamel-celadon", [
    [0, "#E3F0E9"],
    [0.45, "#A8C8B8"],
    [1, "#2E4A43"],
  ]),
  RADIAL("pz-enamel-rose", [
    [0, "#FFF0F3"],
    [0.5, "#F2C6CE"],
    [1, "#B9737F"],
  ]),
  RADIAL("pz-enamel-ivory", [
    [0, "#FFFFFF"],
    [0.6, "#FAF4EA"],
    [1, "#D9CBB6"],
  ]),
  RADIAL("pz-wax-crimson", [
    [0, "#EE7A88"],
    [0.5, "#C93B4E"],
    [1, "#6E1A27"],
  ]),
  RADIAL("pz-wax-celadon", [
    [0, "#7FAA9C"],
    [0.55, "#2E4A43"],
    [1, "#16241F"],
  ]),
  RADIAL("pz-wax-gold", [
    [0, "#FFF2B8"],
    [0.55, "#D9AE4A"],
    [1, "#7C5A17"],
  ]),
  RADIAL("pz-gauge-face", [
    [0, "#FFFDF6"],
    [0.75, "#F6EDDC"],
    [1, "#D8C7A8"],
  ], "0.5", "0.45"),
];

const FILTERS: readonly string[] = [
  `<filter id="pz-drop" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="1.6" stdDeviation="1.3" flood-color="#1E1310" flood-opacity="0.42"/></filter>`,
  `<filter id="pz-drop-soft" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="3" stdDeviation="2.6" flood-color="#1E1310" flood-opacity="0.32"/></filter>`,
  `<filter id="pz-wax-emboss" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur in="SourceAlpha" stdDeviation="1.1" result="b"/><feSpecularLighting in="b" surfaceScale="2.4" specularConstant="0.85" specularExponent="18" lighting-color="#FFFFFF" result="s"><feDistantLight azimuth="235" elevation="52"/></feSpecularLighting><feComposite in="s" in2="SourceAlpha" operator="in" result="sc"/><feComposite in="SourceGraphic" in2="sc" operator="arithmetic" k1="0" k2="1" k3="0.55" k4="0"/></filter>`,
  `<filter id="pz-paper-grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" result="n"/><feColorMatrix in="n" type="saturate" values="0"/><feComponentTransfer><feFuncA type="table" tableValues="0 0.08"/></feComponentTransfer><feComposite in2="SourceGraphic" operator="in"/></filter>`,
];

export const SVG_DEFS_MARKUP = `<svg class="pz-svg-defs" aria-hidden="true" focusable="false" width="0" height="0" style="position:absolute;width:0;height:0;overflow:hidden"><defs>${GRADIENTS.join(
  "",
)}${FILTERS.join("")}</defs></svg>`;
