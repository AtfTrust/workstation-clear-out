import type { PatisserieStaticCatalogue } from "../contracts/types";
import { OBSTACLES, OBSTACLES_BY_KIND } from "./obstacles";
import { PASTRIES, PASTRIES_BY_ID } from "./pastries";
import { PATRONS, PATRONS_BY_ID } from "./patrons";
import { POSTCARDS, POSTCARDS_BY_ID } from "./postcards";
import { BOUTIQUE_ZONES, STATIONS, STATIONS_BY_ID } from "./stations";
import { THEMES } from "./themes";

export * from "./obstacles";
export * from "./pastries";
export * from "./patrons";
export * from "./postcards";
export * from "./stations";
export * from "./themes";

export const PATISSERIE_CATALOGUE: PatisserieStaticCatalogue = {
  pastries: PASTRIES,
  pastriesById: PASTRIES_BY_ID,
  stations: STATIONS,
  stationsById: STATIONS_BY_ID,
  zones: BOUTIQUE_ZONES,
  obstacles: OBSTACLES,
  obstaclesByKind: OBSTACLES_BY_KIND,
  patrons: PATRONS,
  patronsById: PATRONS_BY_ID,
  postcards: POSTCARDS,
  postcardsById: POSTCARDS_BY_ID,
  themes: THEMES,
};
