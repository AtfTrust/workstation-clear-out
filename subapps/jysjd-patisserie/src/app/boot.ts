/**
 * Web Bootstrap Entry for `jysjd-patisserie` (Belle Époque Patisserie Salon 2.0).
 */
import type { GeneratedAssetManifest, PrebakedLevelsManifest } from "../contracts/types";
import { DIEGETIC_CSS } from "../ui/styles";
import { PatisserieApp } from "./patisserie-app";

const FALLBACK_MANIFEST: GeneratedAssetManifest = {
  version: 1,
  fontUrl: "",
  pastryAtlas: { imageUrl: "", width: 0, height: 0, frames: {} },
  obstacleAtlas: { imageUrl: "", width: 0, height: 0, frames: {} },
  stationAtlas: { imageUrl: "", width: 0, height: 0, frames: {} },
  characterAtlas: { imageUrl: "", width: 0, height: 0, frames: {} },
  materialUrls: {
    marbleCalacatta: "",
    brassBrushed: "",
    linenFolio: "",
    cobblestoneSalon: "",
  },
};

async function fetchJsonSafe<T>(url: string): Promise<T | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

async function boot(): Promise<void> {
  if (!document.getElementById("pz-diegetic-css")) {
    const style = document.createElement("style");
    style.id = "pz-diegetic-css";
    style.textContent = DIEGETIC_CSS;
    document.head.appendChild(style);
  }

  const canvas = document.getElementById("stage-canvas") as HTMLCanvasElement | null;
  const uiRoot = document.getElementById("ui-root");
  if (!canvas || !uiRoot) {
    throw new Error("Missing #stage-canvas or #ui-root mount elements.");
  }

  const [manifest, levels] = await Promise.all([
    fetchJsonSafe<GeneratedAssetManifest>("./assets/generated/assets-manifest.json"),
    fetchJsonSafe<PrebakedLevelsManifest>("./assets/generated/levels-v2.json"),
  ]);

  const app = new PatisserieApp(canvas, uiRoot, manifest ?? FALLBACK_MANIFEST, levels);
  await app.start();

  // Expose read-only hook for automated live browser verification
  (window as unknown as { __PATISSERIE_APP__?: PatisserieApp }).__PATISSERIE_APP__ = app;
}

void boot();
