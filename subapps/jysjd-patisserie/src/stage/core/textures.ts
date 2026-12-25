/**
 * TextureBank — binds the baked `GeneratedAssetManifest` atlases and derives
 * alpha-exact shape textures. Any missing atlas/frame falls back to a cached
 * procedural Canvas recipe so the stage always boots.
 */
import { Assets, Rectangle, Texture } from "pixi.js";
import type {
  GeneratedAssetManifest,
  PastryDef,
  PastryId,
  SpriteAtlasDescriptor,
  ThemeMaterialPack,
} from "../../contracts/types";
import { type NumPalette, resolvePalette } from "./palette";
import {
  DERIVED_PAD,
  type DrawableSource,
  type ParticleTexKind,
  type SourceRect,
  TILE_FRAME_H,
  TILE_FRAME_W,
  deriveRing,
  deriveShadow,
  deriveSilhouette,
  drawBrass,
  drawCobbles,
  drawLinen,
  drawMarble,
  drawParticle,
  drawPastryTile,
} from "./procedural";
import { type CatLook, drawCat, drawObstacleProp } from "./procedural-props";

export type MaterialKey = "marbleCalacatta" | "brassBrushed" | "linenFolio" | "cobblestoneSalon";
export type DerivedKind = "sil" | "shadow" | "ao" | "rim";

interface FrameEntry {
  readonly texture: Texture;
  readonly source: SourceRect | null;
}

const DERIVED_W = 128;
const DERIVED_H = Math.round((128 * TILE_FRAME_H) / TILE_FRAME_W);

export class TextureBank {
  private readonly frames = new Map<string, FrameEntry>();
  private readonly procedural = new Map<string, FrameEntry>();
  private readonly derived = new Map<string, Texture>();
  private readonly materials = new Map<MaterialKey, Texture>();
  private pal: NumPalette;
  private pastryDefs: Readonly<Record<PastryId, PastryDef>> = {};

  constructor(theme: ThemeMaterialPack) {
    this.pal = resolvePalette(theme);
  }

  get palette(): NumPalette {
    return this.pal;
  }

  setPastryDefs(defs: Readonly<Record<PastryId, PastryDef>>): void {
    this.pastryDefs = defs;
  }

  setTheme(theme: ThemeMaterialPack): void {
    this.pal = resolvePalette(theme);
    for (const e of this.procedural.values()) e.texture.destroy(true);
    this.procedural.clear();
    this.clearDerived();
    for (const [k, t] of this.materials) {
      if (t.label === "procedural") {
        t.destroy(true);
        this.materials.delete(k);
      }
    }
  }

  private clearDerived(): void {
    for (const t of this.derived.values()) t.destroy(true);
    this.derived.clear();
  }

  async load(assets: GeneratedAssetManifest | null): Promise<void> {
    if (!assets) return;
    const atlases = [assets.pastryAtlas, assets.obstacleAtlas, assets.stationAtlas, assets.characterAtlas];
    await Promise.all(atlases.map((a) => this.loadAtlas(a)));
    const mats = assets.materialUrls;
    await Promise.all(
      (Object.keys(mats) as MaterialKey[]).map((k) => this.loadMaterial(k, mats[k])),
    );
  }

  private async loadAtlas(atlas: SpriteAtlasDescriptor | undefined): Promise<void> {
    if (!atlas?.imageUrl) return;
    const base = await safeLoad(atlas.imageUrl);
    if (!base) return;
    const resource = base.source.resource as DrawableSource | undefined;
    for (const [key, r] of Object.entries(atlas.frames)) {
      const texture = new Texture({
        source: base.source,
        frame: new Rectangle(r.x, r.y, r.w, r.h),
        label: key,
      });
      const source = resource ? { src: resource, x: r.x, y: r.y, w: r.w, h: r.h } : null;
      this.frames.set(key, { texture, source });
    }
  }

  private async loadMaterial(key: MaterialKey, url: string): Promise<void> {
    if (!url) return;
    const tex = await safeLoad(url);
    if (tex) this.materials.set(key, tex);
  }

  hasFrame(key: string): boolean {
    return this.frames.has(key);
  }

  /** Raw atlas frame (no fallback). */
  frame(key: string): Texture | null {
    return this.frames.get(key)?.texture ?? null;
  }

  frameAnchor(atlas: SpriteAtlasDescriptor | undefined, key: string): { x: number; y: number } {
    const r = atlas?.frames[key];
    return { x: r?.anchorX ?? 0.5, y: r?.anchorY ?? 1 };
  }

  private entryOrProcedural(key: string, make: () => HTMLCanvasElement | null): FrameEntry | null {
    const atlas = this.frames.get(key);
    if (atlas) return atlas;
    const cached = this.procedural.get(key);
    if (cached) return cached;
    const canvas = make();
    if (!canvas) return null;
    const entry: FrameEntry = {
      texture: Texture.from(canvas),
      source: { src: canvas, x: 0, y: 0, w: canvas.width, h: canvas.height },
    };
    this.procedural.set(key, entry);
    return entry;
  }

  pastryKey(pastryId: PastryId): string {
    return this.pastryDefs[pastryId]?.atlasFrame ?? `pastry_${String(pastryId).padStart(2, "0")}`;
  }

  pastry(pastryId: PastryId): Texture {
    const key = this.pastryKey(pastryId);
    const def = this.pastryDefs[pastryId];
    const e = this.entryOrProcedural(key, () => drawPastryTile(this.pal, def));
    return e?.texture ?? Texture.WHITE;
  }

  /** Alpha-exact derived texture of a pastry tile (silhouette / shadow / AO ring / gold rim). */
  pastryDerived(pastryId: PastryId, kind: DerivedKind): Texture {
    const key = this.pastryKey(pastryId);
    this.pastry(pastryId);
    return this.derive(key, kind);
  }

  private derive(key: string, kind: DerivedKind): Texture {
    const id = `${kind}:${key}`;
    const hit = this.derived.get(id);
    if (hit) return hit;
    const entry = this.frames.get(key) ?? this.procedural.get(key);
    if (!entry?.source) return Texture.WHITE;
    const sil = deriveSilhouette(entry.source, DERIVED_W, DERIVED_H);
    let canvas = sil;
    if (kind === "shadow") canvas = deriveShadow(sil, 7);
    else if (kind === "ao") canvas = deriveRing(sil, 1.6);
    else if (kind === "rim") canvas = deriveRing(sil, 3.2);
    const tex = Texture.from(canvas);
    this.derived.set(id, tex);
    return tex;
  }

  /** Scale factor for derived textures relative to their frame (they include DERIVED_PAD). */
  derivedGeometry(): { innerW: number; innerH: number; pad: number } {
    return { innerW: DERIVED_W, innerH: DERIVED_H, pad: DERIVED_PAD };
  }

  obstacle(key: string): Texture | null {
    return this.entryOrProcedural(key, () => drawObstacleProp(key, this.pal))?.texture ?? null;
  }

  character(key: string, look: CatLook): Texture {
    const e = this.entryOrProcedural(key, () => drawCat(look, this.pal));
    return e?.texture ?? Texture.WHITE;
  }

  station(key: string): Texture | null {
    return this.frames.get(key)?.texture ?? null;
  }

  material(key: MaterialKey): Texture {
    const hit = this.materials.get(key);
    if (hit) return hit;
    const canvas = this.makeMaterial(key);
    const tex = Texture.from(canvas);
    tex.label = "procedural";
    this.materials.set(key, tex);
    return tex;
  }

  private makeMaterial(key: MaterialKey): HTMLCanvasElement {
    if (key === "marbleCalacatta") return drawMarble(256, this.pal);
    if (key === "brassBrushed") return drawBrass(64, 64, this.pal);
    if (key === "linenFolio") return drawLinen(128);
    return drawCobbles(256);
  }

  particle(kind: ParticleTexKind): Texture {
    const key = `particle_${kind}`;
    return this.entryOrProcedural(key, () => drawParticle(kind))?.texture ?? Texture.WHITE;
  }

  destroy(): void {
    for (const e of this.procedural.values()) e.texture.destroy(true);
    this.procedural.clear();
    this.clearDerived();
    for (const e of this.frames.values()) e.texture.destroy(false);
    this.frames.clear();
  }
}

async function safeLoad(url: string): Promise<Texture | null> {
  try {
    const t = (await Assets.load(url)) as unknown;
    return t instanceof Texture ? t : null;
  } catch {
    return null;
  }
}

export { TILE_FRAME_W, TILE_FRAME_H };
