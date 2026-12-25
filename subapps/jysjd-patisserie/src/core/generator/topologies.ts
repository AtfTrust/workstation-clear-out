/**
 * French Patisserie Tray Topologies (N === 0 mod 3) with Progression-Gated Obstacles.
 * Every slot uses logical coordinates in `PUZZLE_GEOMETRY_CONFIG` (100x104) units,
 * centered around (0, 0) so the stage centers cleanly on any viewport.
 */
import type { BlueprintSlotSpec, ObstacleKind } from "../../contracts/types";
import { SplitMix32 } from "../prng";
import type { StageCurveParams } from "./curve";

export interface TopologyBlueprint {
  readonly slug: string;
  readonly titleZh: string;
  readonly slots: readonly BlueprintSlotSpec[];
}

interface RawCell {
  x: number;
  y: number;
  layer: number;
  obstacle: ObstacleKind;
  groupId?: number;
  gridSize?: 2 | 3;
  slotCount?: 4 | 6;
}

const STEP_X = 104;
const STEP_Y = 108;

interface TopologyArchetype {
  readonly slug: string;
  readonly titleZh: string;
  readonly build: (targetTiles: number) => RawCell[];
}

function makeLayerGrid(
  cols: number,
  rows: number,
  layer: number,
  offsetX = 0,
  offsetY = 0,
  filter?: (c: number, r: number) => boolean,
): RawCell[] {
  const out: RawCell[] = [];
  const cx = (cols - 1) / 2;
  const cy = (rows - 1) / 2;
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      if (filter && !filter(c, r)) continue;
      out.push({
        x: Math.round((c - cx) * STEP_X + offsetX),
        y: Math.round((r - cy) * STEP_Y + offsetY),
        layer,
        obstacle: "none",
      });
    }
  }
  return out;
}

function trimToTarget(cells: RawCell[], target: number): RawCell[] {
  // Sort by layer ascending, then distance from center ascending so outer/top trims stay balanced
  const sorted = [...cells].sort((a, b) => {
    if (a.layer !== b.layer) return a.layer - b.layer;
    const da = a.x * a.x + a.y * a.y;
    const db = b.x * b.x + b.y * b.y;
    return da - db || a.y - b.y || a.x - b.x;
  });
  const count = Math.max(3, Math.floor(Math.min(sorted.length, target) / 3) * 3);
  return sorted.slice(0, count);
}

const ARCHETYPES: readonly TopologyArchetype[] = [
  {
    slug: "afternoon_tea_tier",
    titleZh: "三层骨瓷下午茶塔",
    build: (target) => {
      const cells: RawCell[] = [
        ...makeLayerGrid(6, 5, 0),
        ...makeLayerGrid(5, 4, 1, 0, -4),
        ...makeLayerGrid(4, 3, 2, 0, -8),
        ...makeLayerGrid(3, 2, 3, 0, -12),
        ...makeLayerGrid(2, 2, 4, 0, -16),
      ];
      return trimToTarget(cells, target);
    },
  },
  {
    slug: "croissant_crescent",
    titleZh: "艾许黄油可颂新月阵",
    build: (target) => {
      const cells: RawCell[] = [
        ...makeLayerGrid(6, 5, 0, 0, 0, (c, r) => !(c >= 2 && c <= 3 && r === 0)),
        ...makeLayerGrid(5, 4, 1, 0, 10, (c, r) => !(c === 2 && r === 0)),
        ...makeLayerGrid(4, 3, 2, 0, 14),
        ...makeLayerGrid(3, 2, 3, 0, 18),
      ];
      return trimToTarget(cells, target);
    },
  },
  {
    slug: "macaron_coffret_grid",
    titleZh: "拉杜丽马卡龙礼盒阵",
    build: (target) => {
      const cells: RawCell[] = [
        ...makeLayerGrid(6, 5, 0),
        ...makeLayerGrid(4, 4, 1, -STEP_X * 0.5, 0),
        ...makeLayerGrid(4, 4, 2, STEP_X * 0.5, 0),
        ...makeLayerGrid(3, 3, 3, 0, 0),
      ];
      return trimToTarget(cells, target);
    },
  },
  {
    slug: "versailles_rosette",
    titleZh: "凡尔赛玫瑰花窗阵",
    build: (target) => {
      const cells: RawCell[] = [
        ...makeLayerGrid(7, 5, 0, 0, 0, (c, r) => Math.abs(c - 3) + Math.abs(r - 2) <= 4),
        ...makeLayerGrid(5, 5, 1, 0, 0, (c, r) => Math.abs(c - 2) + Math.abs(r - 2) <= 3),
        ...makeLayerGrid(4, 4, 2, 0, 0, (c, r) => !(c === 0 && r === 0) && !(c === 3 && r === 3)),
        ...makeLayerGrid(3, 3, 3, 0, 0),
        ...makeLayerGrid(2, 2, 4, 0, 0),
      ];
      return trimToTarget(cells, target);
    },
  },
  {
    slug: "opera_promenade",
    titleZh: "加尼叶歌剧院双廊阵",
    build: (target) => {
      const cells: RawCell[] = [
        ...makeLayerGrid(6, 5, 0, 0, 0, (c) => c !== 2 && c !== 3 ? true : true),
        ...makeLayerGrid(2, 4, 1, -STEP_X * 1.6, 0),
        ...makeLayerGrid(2, 4, 1, STEP_X * 1.6, 0),
        ...makeLayerGrid(2, 3, 2, -STEP_X * 1.6, 0),
        ...makeLayerGrid(2, 3, 2, STEP_X * 1.6, 0),
        ...makeLayerGrid(3, 3, 3, 0, 0),
      ];
      return trimToTarget(cells, target);
    },
  },
  {
    slug: "conservatory_diamond",
    titleZh: "彩绘玻璃花房菱形阵",
    build: (target) => {
      const cells: RawCell[] = [
        ...makeLayerGrid(6, 6, 0, 0, 0, (c, r) => Math.abs(c - 2.5) + Math.abs(r - 2.5) <= 4),
        ...makeLayerGrid(5, 5, 1, 0, 0, (c, r) => Math.abs(c - 2) + Math.abs(r - 2) <= 3),
        ...makeLayerGrid(4, 4, 2, 0, 0),
        ...makeLayerGrid(3, 3, 3, 0, 0),
        ...makeLayerGrid(2, 2, 4, 0, 0),
      ];
      return trimToTarget(cells, target);
    },
  },
  {
    slug: "glacerie_parfait_spire",
    titleZh: "水晶芭菲多层宝塔阵",
    build: (target) => {
      const cells: RawCell[] = [
        ...makeLayerGrid(5, 5, 0),
        ...makeLayerGrid(5, 4, 1, 0, 18),
        ...makeLayerGrid(4, 4, 2, 0, -14),
        ...makeLayerGrid(3, 3, 3, 0, 8),
        ...makeLayerGrid(3, 2, 4, 0, -6),
        ...makeLayerGrid(2, 2, 5, 0, 0),
      ];
      return trimToTarget(cells, target);
    },
  },
  {
    slug: "belle_epoque_crown",
    titleZh: "美好年代黄铜皇冠阵",
    build: (target) => {
      const cells: RawCell[] = [
        ...makeLayerGrid(7, 5, 0, 0, 0, (c, r) => !(r === 0 && (c === 1 || c === 5))),
        ...makeLayerGrid(5, 4, 1, 0, 8),
        ...makeLayerGrid(4, 3, 2, 0, -8),
        ...makeLayerGrid(3, 3, 3, 0, 0),
        ...makeLayerGrid(2, 2, 4, 0, 0),
      ];
      return trimToTarget(cells, target);
    },
  },
];

function applyObstacles(cells: RawCell[], params: StageCurveParams, rng: SplitMix32): RawCell[] {
  if (params.obstacleKinds.length === 0 || cells.length < 18) return cells;

  let nextGroupId = 1;
  const maxLayer = cells.reduce((m, c) => Math.max(m, c.layer), 0);
  const topFree = () =>
    cells.filter((c) => c.obstacle === "none" && c.layer >= Math.max(1, maxLayer - 1));
  const midFree = () => cells.filter((c) => c.obstacle === "none" && c.layer <= maxLayer - 1);

  for (const kind of params.obstacleKinds) {
    if (kind === "sugar_shell") {
      const cands = rng.shuffleInPlace([...topFree()]).slice(0, Math.min(3, Math.floor(cells.length / 15)));
      for (const c of cands) c.obstacle = "sugar_shell";
    } else if (kind === "sugar_veil") {
      const cands = rng.shuffleInPlace([...topFree()]).slice(0, 2);
      for (const c of cands) c.obstacle = "sugar_veil";
    } else if (kind === "linen_cloth") {
      const cands = rng.shuffleInPlace([...topFree()]).slice(0, 2);
      for (const c of cands) c.obstacle = "linen_cloth";
    } else if (kind === "copper_flip_mold") {
      const cands = rng.shuffleInPlace([...topFree()]).slice(0, 2);
      for (const c of cands) c.obstacle = "copper_flip_mold";
    } else if (kind === "oven_timer_glaze") {
      const cands = rng.shuffleInPlace([...topFree()]).slice(0, 2);
      for (const c of cands) c.obstacle = "oven_timer_glaze";
    } else if (kind === "satin_ribbon") {
      // Find two adjacent cells on the top layer
      const tops = cells.filter((c) => c.obstacle === "none" && c.layer === maxLayer);
      outer: for (let i = 0; i < tops.length; i += 1) {
        for (let j = i + 1; j < tops.length; j += 1) {
          const a = tops[i]!;
          const b = tops[j]!;
          if (Math.hypot(a.x - b.x, a.y - b.y) <= STEP_X * 1.15) {
            const gid = nextGroupId++;
            a.obstacle = "satin_ribbon";
            b.obstacle = "satin_ribbon";
            a.groupId = gid;
            b.groupId = gid;
            break outer;
          }
        }
      }
    } else if (kind === "brass_key") {
      // Lock 4 bottom/mid cells under a silver_cloche and place brass_key on a top exposed cell
      const low = midFree().slice(0, 4);
      const top = topFree().find((c) => !low.includes(c));
      if (low.length === 4 && top) {
        const gid = nextGroupId++;
        for (const c of low) {
          c.obstacle = "silver_cloche";
          c.groupId = gid;
        }
        top.obstacle = "brass_key";
        top.groupId = gid;
      }
    } else if (kind === "kraft_dispenser") {
      // Convert 4 unused cells into a 1-head + 3-reserve boulangerie kraft dispenser
      const anchor = topFree()[0];
      const spares = cells.filter((c) => c !== anchor && c.obstacle === "none").slice(0, 3);
      if (anchor && spares.length === 3) {
        const gid = nextGroupId++;
        anchor.obstacle = "kraft_dispenser";
        anchor.groupId = gid;
        for (const s of spares) {
          s.x = anchor.x;
          s.y = anchor.y;
          s.layer = anchor.layer;
          s.obstacle = "kraft_dispenser";
          s.groupId = gid;
        }
      }
    } else if (kind === "macaron_coffret") {
      // Group 4 same-layer cells into a hinged 2x2 macaron coffret
      const layer0 = cells.filter((c) => c.obstacle === "none" && c.layer === 0);
      if (layer0.length >= 4) {
        const gid = nextGroupId++;
        const base = layer0[0]!;
        const group = [...layer0]
          .sort((a, b) => Math.hypot(a.x - base.x, a.y - base.y) - Math.hypot(b.x - base.x, b.y - base.y))
          .slice(0, 4);
        for (const c of group) {
          c.obstacle = "macaron_coffret";
          c.groupId = gid;
          c.gridSize = 2;
        }
      }
    } else if (kind === "rotating_stand") {
      // Place 4 slots in a rotating marble turntable ring on top layer
      const tops = topFree().slice(0, 4);
      if (tops.length === 4) {
        const gid = nextGroupId++;
        const r = 116;
        const angles = [0, 90, 180, 270];
        tops.forEach((c, idx) => {
          const rad = ((angles[idx] ?? 0) * Math.PI) / 180;
          c.x = Math.round(Math.cos(rad) * r);
          c.y = Math.round(Math.sin(rad) * r);
          c.layer = maxLayer;
          c.obstacle = "rotating_stand";
          c.groupId = gid;
          c.slotCount = 4;
        });
      }
    }
  }

  return cells;
}

export function buildTopologyBlueprint(params: StageCurveParams, seed: number): TopologyBlueprint {
  const rng = new SplitMix32(seed);
  if (params.stageNumber === 1) {
    // Stage 1: ultra-crisp 12-tile Belle Epoque welcome platter (2 layers)
    const slots: BlueprintSlotSpec[] = [
      ...makeLayerGrid(4, 2, 0),
      ...makeLayerGrid(2, 2, 1, 0, -4),
    ];
    return { slug: "grand_opening_platter", titleZh: "开业迎宾初尝盘", slots };
  }
  if (params.stageNumber === 2) {
    // Stage 2: 18-tile layered croissant pyramid (3 layers)
    const slots: BlueprintSlotSpec[] = [
      ...makeLayerGrid(4, 3, 0),
      ...makeLayerGrid(3, 2, 1, 0, -4),
    ];
    return { slug: "morning_oven_tier", titleZh: "晨烤酥皮双层盘", slots };
  }

  const arch = ARCHETYPES[(params.stageNumber - 3) % ARCHETYPES.length]!;
  const raw = arch.build(params.targetTiles);
  const withObs = applyObstacles(raw, params, rng);
  return {
    slug: arch.slug,
    titleZh: arch.titleZh,
    slots: withObs.map((c) => ({
      x: c.x,
      y: c.y,
      layer: c.layer,
      obstacle: c.obstacle,
      groupId: c.groupId,
      gridSize: c.gridSize,
      slotCount: c.slotCount,
    })),
  };
}
