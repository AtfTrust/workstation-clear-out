/**
 * Patisserie Meta-Loop 2.0 — 24-Station Isometric Salon Simulation & A* Pathfinding.
 *
 * HARD ECONOMIC INVARIANT:
 * - Patrons ONLY pay when they pick up real stocked pastries from a showcase vitrine.
 * - If every unlocked showcase has 0 stocked items, patrons sigh (`EMPTY_SHELF_SIGH`),
 *   display `empty_cloche`, and pay STRICTLY 0 coins.
 */
import type {
  ActivePatronActor,
  BoutiqueRenderSnapshot,
  PatisserieSaveV7,
  PatisserieStaticCatalogue,
  PastryId,
  PatronDef,
  StationId,
  StationRuntimeState,
  StockFillTier,
} from "../../contracts/types";
import { SplitMix32 } from "../prng";

const GRID_W = 19;
const GRID_H = 16;

interface GridNode {
  readonly gx: number;
  readonly gy: number;
}

interface MutableActor {
  actorUid: string;
  patron: PatronDef;
  isoGx: number;
  isoGy: number;
  elevationPx: number;
  facingRight: boolean;
  isMoving: boolean;
  state: ActivePatronActor["state"];
  targetStationId: StationId | null;
  carriedPastryId: PastryId | null;
  carriedQty: number;
  carriedIsGolden: boolean;
  pendingBillCoins: number;
  speechBubbleText: string | null;
  speechBubbleIcon: ActivePatronActor["speechBubbleIcon"];
  bounceProgress: number;
  path: GridNode[];
  stateTimerSec: number;
  walkPhase: number;
}

export interface BoutiqueSaleEvent {
  readonly actorUid: string;
  readonly patronId: string;
  readonly stationId: StationId;
  readonly pastryId: PastryId;
  readonly isGolden: boolean;
  readonly billCoins: number;
}

export interface BoutiqueSimCallbacks {
  readonly consumeVitrineItem: (
    stationId: StationId,
    preferGolden: boolean,
  ) => { readonly pastryId: PastryId; readonly isGolden: boolean; readonly unitPrice: number } | null;
  readonly onCheckoutDeposited: (sale: BoutiqueSaleEvent) => void;
  readonly onPatronDiscovered: (patronId: string) => void;
}

export function computeStockFillTier(totalStock: number, maxCapacity: number): StockFillTier {
  if (totalStock <= 0) return 0;
  const ratio = totalStock / Math.max(1, maxCapacity);
  if (ratio >= 0.72) return 100;
  if (ratio >= 0.36) return 66;
  return 33;
}

export function computeStationRuntimeStates(
  save: PatisserieSaveV7,
  catalogue: PatisserieStaticCatalogue,
): readonly StationRuntimeState[] {
  const countsByStation = new Map<StationId, { normal: number; golden: number }>();
  for (const pastry of catalogue.pastries) {
    const inv = save.pastries[pastry.id];
    if (!inv) continue;
    const prev = countsByStation.get(pastry.stationId) ?? { normal: 0, golden: 0 };
    prev.normal += inv.vitrineNormalCount;
    prev.golden += inv.vitrineGoldenCount;
    countsByStation.set(pastry.stationId, prev);
  }

  return catalogue.stations.map((def) => {
    const saved = save.stations[def.id] ?? { rank: 0, subLevel: 0, equippedVisualRank: 1 };
    const counts = countsByStation.get(def.id) ?? { normal: 0, golden: 0 };
    const rankSpec = saved.rank > 0 ? def.ranks[saved.rank - 1] : def.ranks[0];
    const capacity = 12 + (rankSpec?.capacityBonus ?? 0);
    const total = counts.normal + counts.golden;
    return {
      stationId: def.id,
      rank: saved.rank,
      subLevel: saved.subLevel,
      equippedVisualRank: saved.equippedVisualRank,
      stockedNormalCount: counts.normal,
      stockedGoldenCount: counts.golden,
      stockFillTier: def.role === "showcase" ? computeStockFillTier(total, capacity) : 0,
    };
  });
}

export function nextBoutiqueLevelExp(level: number): number {
  return Math.round(240 + level * 165 + level * level * 22);
}

/** Deterministic 4-way A* pathfinder on the 19x16 isometric salon grid. */
export function findSalonPath(
  startGx: number,
  startGy: number,
  goalGx: number,
  goalGy: number,
  blocked: ReadonlySet<number>,
): GridNode[] {
  const sx = Math.max(0, Math.min(GRID_W - 1, Math.round(startGx)));
  const sy = Math.max(0, Math.min(GRID_H - 1, Math.round(startGy)));
  const gx = Math.max(0, Math.min(GRID_W - 1, Math.round(goalGx)));
  const gy = Math.max(0, Math.min(GRID_H - 1, Math.round(goalGy)));
  if (sx === gx && sy === gy) return [{ gx: goalGx, gy: goalGy }];

  const key = (x: number, y: number) => y * GRID_W + x;
  const startK = key(sx, sy);
  const goalK = key(gx, gy);

  const open: number[] = [startK];
  const openSet = new Set<number>([startK]);
  const cameFrom = new Map<number, number>();
  const gScore = new Map<number, number>([[startK, 0]]);
  const fScore = new Map<number, number>([[startK, Math.abs(gx - sx) + Math.abs(gy - sy)]]);

  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ] as const;

  let guard = 0;
  while (open.length > 0 && guard < 450) {
    guard += 1;
    let bestIdx = 0;
    let bestF = fScore.get(open[0]!) ?? Infinity;
    for (let i = 1; i < open.length; i += 1) {
      const f = fScore.get(open[i]!) ?? Infinity;
      if (f < bestF) {
        bestF = f;
        bestIdx = i;
      }
    }
    const cur = open.splice(bestIdx, 1)[0]!;
    openSet.delete(cur);
    if (cur === goalK) {
      const rev: GridNode[] = [{ gx: goalGx, gy: goalGy }];
      let step = cur;
      while (cameFrom.has(step)) {
        step = cameFrom.get(step)!;
        if (step === startK) break;
        rev.push({ gx: step % GRID_W, gy: Math.floor(step / GRID_W) });
      }
      rev.reverse();
      return rev;
    }

    const cx = cur % GRID_W;
    const cy = Math.floor(cur / GRID_W);
    const curG = gScore.get(cur) ?? Infinity;
    for (const [dx, dy] of dirs) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (nx < 0 || nx >= GRID_W || ny < 0 || ny >= GRID_H) continue;
      const nk = key(nx, ny);
      if (nk !== goalK && blocked.has(nk)) continue;
      const tentG = curG + 1;
      if (tentG < (gScore.get(nk) ?? Infinity)) {
        cameFrom.set(nk, cur);
        gScore.set(nk, tentG);
        fScore.set(nk, tentG + Math.abs(gx - nx) + Math.abs(gy - ny));
        if (!openSet.has(nk)) {
          open.push(nk);
          openSet.add(nk);
        }
      }
    }
  }
  return [{ gx: goalGx, gy: goalGy }];
}

const ENTRANCE_SPOT: GridNode = { gx: 0.6, gy: 7.4 };
const REGISTER_SPOT: GridNode = { gx: 6.7, gy: 2.55 };

export class BoutiqueSim {
  private readonly catalogue: PatisserieStaticCatalogue;
  private readonly rng: SplitMix32;
  private readonly actors: MutableActor[] = [];
  private actorSeq = 1;
  private spawnTimerSec = 1.2;
  private pendingRegisterCoins = 0;
  private focusedStationId: StationId | null = null;

  constructor(catalogue: PatisserieStaticCatalogue, seed = 20261225) {
    this.catalogue = catalogue;
    this.rng = new SplitMix32(seed);
  }

  getPendingRegisterCoins(): number {
    return this.pendingRegisterCoins;
  }

  setFocusedStation(stationId: StationId | null): void {
    this.focusedStationId = stationId;
  }

  collectCashRegister(): number {
    const coins = this.pendingRegisterCoins;
    this.pendingRegisterCoins = 0;
    return coins;
  }

  private buildBlockedCells(save: PatisserieSaveV7): Set<number> {
    const blocked = new Set<number>();
    for (const def of this.catalogue.stations) {
      const st = save.stations[def.id];
      if (!st || st.rank <= 0) continue;
      const x0 = Math.floor(def.isoGx);
      const y0 = Math.floor(def.isoGy);
      const x1 = Math.min(GRID_W - 1, Math.floor(def.isoGx + def.isoW - 0.35));
      const y1 = Math.min(GRID_H - 1, Math.floor(def.isoGy + def.isoH - 0.35));
      for (let y = y0; y <= y1; y += 1) {
        for (let x = x0; x <= x1; x += 1) {
          if (x >= 0 && y >= 0) blocked.add(y * GRID_W + x);
        }
      }
    }
    return blocked;
  }

  private ensureStaffActors(save: PatisserieSaveV7): void {
    const staffSpots: Readonly<Record<string, GridNode>> = {
      chef_brioche: { gx: 2.6, gy: 2.6 },
      cashier_gris: { gx: 6.8, gy: 1.5 },
      sommelier_matcha: { gx: 10.2, gy: 2.6 },
      concierge_velvet: { gx: 13.8, gy: 2.8 },
    };
    for (const p of this.catalogue.patrons) {
      if (p.role !== "staff") continue;
      if (p.unlockBoutiqueLevel > save.boutiqueLevel) continue;
      if (p.id === "concierge_velvet" && !save.zone1Unlocked) continue;
      if (this.actors.some((a) => a.patron.id === p.id)) continue;
      const spot = staffSpots[p.id] ?? { gx: 4.5, gy: 3.0 };
      this.actors.push({
        actorUid: `staff_${p.id}`,
        patron: p,
        isoGx: spot.gx,
        isoGy: spot.gy,
        elevationPx: 0,
        facingRight: true,
        isMoving: false,
        state: "STAFF_STATIONED",
        targetStationId: p.id === "cashier_gris" ? 1 : 2,
        carriedPastryId: null,
        carriedQty: 0,
        carriedIsGolden: false,
        pendingBillCoins: 0,
        speechBubbleText: null,
        speechBubbleIcon: null,
        bounceProgress: 0,
        path: [],
        stateTimerSec: 4 + this.rng.nextFloat() * 4,
        walkPhase: 0,
      });
    }
  }

  private pickUnlockedShowcase(
    save: PatisserieSaveV7,
    stations: readonly StationRuntimeState[],
    patron: PatronDef,
  ): StationRuntimeState | null {
    const unlockedShowcases = stations.filter((s) => {
      const def = this.catalogue.stationsById[s.stationId];
      if (!def || def.role !== "showcase" || s.rank <= 0) return false;
      if (def.zone === 1 && !save.zone1Unlocked) return false;
      if (def.zone === 2 && !save.zone2Unlocked) return false;
      return true;
    });
    if (unlockedShowcases.length === 0) return null;

    const stocked = unlockedShowcases.filter(
      (s) => s.stockedNormalCount + s.stockedGoldenCount > 0,
    );
    const pool = stocked.length > 0 ? stocked : unlockedShowcases;
    const preferred = pool.find(
      (s) => this.catalogue.stationsById[s.stationId]?.family === patron.favoriteFamily,
    );
    if (preferred && this.rng.nextFloat() < 0.6) return preferred;
    return pool[this.rng.nextInt(0, pool.length - 1)] ?? null;
  }

  private pickTeaTable(save: PatisserieSaveV7): StationId | null {
    const tables = this.catalogue.stations.filter((d) => {
      if (d.role !== "tea_table") return false;
      if ((save.stations[d.id]?.rank ?? 0) <= 0) return false;
      if (d.zone === 1 && !save.zone1Unlocked) return false;
      if (d.zone === 2 && !save.zone2Unlocked) return false;
      return true;
    });
    if (tables.length === 0) return null;
    return tables[this.rng.nextInt(0, tables.length - 1)]?.id ?? null;
  }

  summonPatron(save: PatisserieSaveV7, callbacks: BoutiqueSimCallbacks): boolean {
    const guests = this.actors.filter((a) => a.patron.role !== "staff");
    const maxGuests = 5 + (save.zone1Unlocked ? 2 : 0) + (save.zone2Unlocked ? 2 : 0);
    if (guests.length >= maxGuests) return false;

    const eligible = this.catalogue.patrons.filter(
      (p) => p.role !== "staff" && p.unlockBoutiqueLevel <= save.boutiqueLevel,
    );
    if (eligible.length === 0) return false;

    const activeIds = new Set(guests.map((g) => g.patron.id));
    const fresh = eligible.filter((p) => !activeIds.has(p.id));
    const pool = fresh.length > 0 ? fresh : eligible;
    const chosen = pool[this.rng.nextInt(0, pool.length - 1)]!;

    const stations = computeStationRuntimeStates(save, this.catalogue);
    const target = this.pickUnlockedShowcase(save, stations, chosen);
    const blocked = this.buildBlockedCells(save);
    const targetDef = target ? this.catalogue.stationsById[target.stationId] : null;
    const path = targetDef
      ? findSalonPath(
          ENTRANCE_SPOT.gx,
          ENTRANCE_SPOT.gy,
          targetDef.browseSpotGx,
          targetDef.browseSpotGy,
          blocked,
        )
      : [];

    this.actors.push({
      actorUid: `guest_${this.actorSeq++}`,
      patron: chosen,
      isoGx: ENTRANCE_SPOT.gx,
      isoGy: ENTRANCE_SPOT.gy,
      elevationPx: 0,
      facingRight: true,
      isMoving: path.length > 0,
      state: targetDef ? "WALKING_TO_SHOWCASE" : "ENTERING_SALON",
      targetStationId: targetDef?.id ?? null,
      carriedPastryId: null,
      carriedQty: 0,
      carriedIsGolden: false,
      pendingBillCoins: 0,
      speechBubbleText: chosen.greetQuoteZh,
      speechBubbleIcon: null,
      bounceProgress: 0,
      path,
      stateTimerSec: 2.0,
      walkPhase: 0,
    });

    if (!save.discoveredPatrons.includes(chosen.id)) {
      callbacks.onPatronDiscovered(chosen.id);
    }
    return true;
  }

  tick(dtSec: number, save: PatisserieSaveV7, callbacks: BoutiqueSimCallbacks): void {
    const dt = Math.max(0, Math.min(0.25, dtSec));
    this.ensureStaffActors(save);

    this.spawnTimerSec -= dt;
    if (this.spawnTimerSec <= 0) {
      this.summonPatron(save, callbacks);
      this.spawnTimerSec = 3.2 + this.rng.nextFloat() * 2.4;
    }

    const blocked = this.buildBlockedCells(save);
    const stations = computeStationRuntimeStates(save, this.catalogue);
    const toRemove = new Set<string>();

    for (const actor of this.actors) {
      actor.bounceProgress = Math.max(0, actor.bounceProgress - dt * 2.2);

      if (actor.state === "STAFF_STATIONED") {
        actor.stateTimerSec -= dt;
        if (actor.stateTimerSec <= 0) {
          const totalStock = stations.reduce(
            (acc, s) => acc + s.stockedNormalCount + s.stockedGoldenCount,
            0,
          );
          actor.speechBubbleText =
            totalStock === 0 ? actor.patron.emptyShelfQuoteZh : null;
          actor.speechBubbleIcon = totalStock === 0 ? "empty_cloche" : null;
          actor.stateTimerSec = 5.5 + this.rng.nextFloat() * 4.5;
        }
        continue;
      }

      if (actor.path.length > 0) {
        const next = actor.path[0]!;
        const dx = next.gx - actor.isoGx;
        const dy = next.gy - actor.isoGy;
        const dist = Math.hypot(dx, dy);
        const speed = 2.45;
        if (dist <= speed * dt) {
          actor.isoGx = next.gx;
          actor.isoGy = next.gy;
          actor.path.shift();
        } else {
          actor.isoGx += (dx / dist) * speed * dt;
          actor.isoGy += (dy / dist) * speed * dt;
          actor.facingRight = dx >= 0;
        }
        actor.isMoving = actor.path.length > 0;
        actor.walkPhase += dt * 11;
        actor.elevationPx = Math.abs(Math.sin(actor.walkPhase)) * 4.5;
        continue;
      }

      actor.isMoving = false;
      actor.elevationPx = 0;

      if (actor.state === "WALKING_TO_SHOWCASE") {
        actor.state = "ADMIRING_VITRINE";
        actor.stateTimerSec = 1.15;
        continue;
      }

      if (actor.state === "ADMIRING_VITRINE") {
        actor.stateTimerSec -= dt;
        if (actor.stateTimerSec > 0) continue;

        // Try target showcase first, then any stocked showcase.
        let picked: {
          readonly stationId: StationId;
          readonly pastryId: PastryId;
          readonly isGolden: boolean;
          readonly unitPrice: number;
        } | null = null;
        const preferGolden = actor.patron.role === "vip_critic";

        if (actor.targetStationId !== null) {
          const res = callbacks.consumeVitrineItem(actor.targetStationId, preferGolden);
          if (res) picked = { stationId: actor.targetStationId, ...res };
        }
        if (!picked) {
          for (const st of stations) {
            if (st.stockedNormalCount + st.stockedGoldenCount <= 0) continue;
            const res = callbacks.consumeVitrineItem(st.stationId, preferGolden);
            if (res) {
              picked = { stationId: st.stationId, ...res };
              break;
            }
          }
        }

        if (!picked) {
          // HARD INVARIANT: Empty showcase => ¥0 earned!
          actor.state = "EMPTY_SHELF_SIGH";
          actor.pendingBillCoins = 0;
          actor.carriedPastryId = null;
          actor.carriedQty = 0;
          actor.speechBubbleText = actor.patron.emptyShelfQuoteZh;
          actor.speechBubbleIcon = "empty_cloche";
          actor.stateTimerSec = 1.9;
          continue;
        }

        const stationDef = this.catalogue.stationsById[picked.stationId];
        const savedRank = save.stations[picked.stationId]?.rank ?? 1;
        const rankMult =
          stationDef && savedRank > 0
            ? (stationDef.ranks[savedRank - 1]?.priceMultiplier ?? 1)
            : 1;
        const bill = Math.max(
          1,
          Math.round(picked.unitPrice * rankMult * actor.patron.tipMultiplier),
        );

        actor.targetStationId = picked.stationId;
        actor.carriedPastryId = picked.pastryId;
        actor.carriedQty = 1;
        actor.carriedIsGolden = picked.isGolden;
        actor.pendingBillCoins = bill;
        actor.speechBubbleText = picked.isGolden
          ? actor.patron.criticPraiseQuoteZh
          : `+¥${bill}`;
        actor.speechBubbleIcon = picked.pastryId;
        actor.bounceProgress = 1;

        const tableId = this.pickTeaTable(save);
        if (tableId && this.rng.nextFloat() < 0.48) {
          const tbl = this.catalogue.stationsById[tableId]!;
          actor.state = "SIPPING_AT_TABLE";
          actor.path = findSalonPath(
            actor.isoGx,
            actor.isoGy,
            tbl.browseSpotGx,
            tbl.browseSpotGy,
            blocked,
          );
          actor.stateTimerSec = 2.0;
        } else {
          actor.state = "QUEUING_AT_REGISTER";
          actor.path = findSalonPath(
            actor.isoGx,
            actor.isoGy,
            REGISTER_SPOT.gx,
            REGISTER_SPOT.gy,
            blocked,
          );
        }
        continue;
      }

      if (actor.state === "SIPPING_AT_TABLE") {
        actor.stateTimerSec -= dt;
        if (actor.stateTimerSec <= 0) {
          actor.state = "QUEUING_AT_REGISTER";
          actor.path = findSalonPath(
            actor.isoGx,
            actor.isoGy,
            REGISTER_SPOT.gx,
            REGISTER_SPOT.gy,
            blocked,
          );
        }
        continue;
      }

      if (actor.state === "QUEUING_AT_REGISTER") {
        actor.state = "PAYING_AT_REGISTER";
        actor.stateTimerSec = 0.65;
        continue;
      }

      if (actor.state === "PAYING_AT_REGISTER") {
        actor.stateTimerSec -= dt;
        if (actor.stateTimerSec > 0) continue;

        if (actor.pendingBillCoins > 0 && actor.carriedPastryId !== null && actor.targetStationId !== null) {
          this.pendingRegisterCoins += actor.pendingBillCoins;
          callbacks.onCheckoutDeposited({
            actorUid: actor.actorUid,
            patronId: actor.patron.id,
            stationId: actor.targetStationId,
            pastryId: actor.carriedPastryId,
            isGolden: actor.carriedIsGolden,
            billCoins: actor.pendingBillCoins,
          });
        }
        actor.pendingBillCoins = 0;
        actor.speechBubbleIcon = "heart";
        actor.speechBubbleText = "Merci!";
        actor.state = "DEPARTING";
        actor.path = findSalonPath(
          actor.isoGx,
          actor.isoGy,
          ENTRANCE_SPOT.gx,
          ENTRANCE_SPOT.gy,
          blocked,
        );
        continue;
      }

      if (actor.state === "EMPTY_SHELF_SIGH") {
        actor.stateTimerSec -= dt;
        if (actor.stateTimerSec <= 0) {
          actor.state = "DEPARTING";
          actor.path = findSalonPath(
            actor.isoGx,
            actor.isoGy,
            ENTRANCE_SPOT.gx,
            ENTRANCE_SPOT.gy,
            blocked,
          );
        }
        continue;
      }

      if (actor.state === "DEPARTING") {
        toRemove.add(actor.actorUid);
      }
    }

    if (toRemove.size > 0) {
      for (let i = this.actors.length - 1; i >= 0; i -= 1) {
        if (toRemove.has(this.actors[i]!.actorUid)) {
          this.actors.splice(i, 1);
        }
      }
    }
  }

  snapshot(save: PatisserieSaveV7): BoutiqueRenderSnapshot {
    const stations = computeStationRuntimeStates(save, this.catalogue);
    const totalStockedItems = stations.reduce(
      (sum, s) => sum + s.stockedNormalCount + s.stockedGoldenCount,
      0,
    );
    const actors: ActivePatronActor[] = this.actors.map((a) => ({
      actorUid: a.actorUid,
      patronId: a.patron.id,
      role: a.patron.role,
      spriteKey: a.patron.spriteKey,
      isoGx: a.isoGx,
      isoGy: a.isoGy,
      elevationPx: a.elevationPx,
      facingRight: a.facingRight,
      isMoving: a.isMoving,
      state: a.state,
      targetStationId: a.targetStationId,
      carriedPastryId: a.carriedPastryId,
      carriedQty: a.carriedQty,
      carriedIsGolden: a.carriedIsGolden,
      pendingBillCoins: a.pendingBillCoins,
      speechBubbleText: a.speechBubbleText,
      speechBubbleIcon: a.speechBubbleIcon,
      bounceProgress: a.bounceProgress,
    }));

    return {
      save,
      stations,
      actors,
      focusedStationId: this.focusedStationId,
      pendingRegisterCoins: this.pendingRegisterCoins,
      totalStockedItems,
      nextBoutiqueLevelExp: nextBoutiqueLevelExp(save.boutiqueLevel),
    };
  }
}
