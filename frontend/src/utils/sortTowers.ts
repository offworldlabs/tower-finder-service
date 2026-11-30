import type { Tower } from "../types";
import { erpDbmFromEirp } from "./format";

export type SortDirection = "asc" | "desc";

export interface SortState {
  key: SortKey;
  direction: SortDirection;
}

type SortValue = number | string | null | undefined;

/**
 * What each results column sorts on. `first` is the direction the first click
 * gives: names and positions start A–Z / smallest first, magnitudes (area,
 * power, height) start largest first, because "sort by EIRP" means "show me
 * the big ones".
 */
export const SORT_COLUMNS = {
  rank: { value: (t: Tower): SortValue => t.rank, first: "asc" },
  area: { value: (t: Tower): SortValue => t.expected_area_km2, first: "desc" },
  point: { value: (t: Tower): SortValue => t.best_azimuth_deg, first: "asc" },
  callsign: { value: (t: Tower): SortValue => t.callsign, first: "asc" },
  location: {
    value: (t: Tower): SortValue => `${t.name ?? ""}${t.state ? `, ${t.state}` : ""}`,
    first: "asc",
  },
  latitude: { value: (t: Tower): SortValue => t.latitude, first: "asc" },
  longitude: { value: (t: Tower): SortValue => t.longitude, first: "asc" },
  altitude: { value: (t: Tower): SortValue => t.altitude_m, first: "desc" },
  antennaHeight: { value: (t: Tower): SortValue => t.antenna_height_m, first: "desc" },
  frequency: { value: (t: Tower): SortValue => t.frequency_mhz, first: "asc" },
  band: { value: (t: Tower): SortValue => t.band, first: "asc" },
  eirp: { value: (t: Tower): SortValue => t.eirp_dbm, first: "desc" },
  erp: {
    value: (t: Tower): SortValue => (t.eirp_dbm == null ? null : erpDbmFromEirp(t.eirp_dbm)),
    first: "desc",
  },
  distance: { value: (t: Tower): SortValue => t.distance_km, first: "asc" },
  bearing: { value: (t: Tower): SortValue => t.bearing_deg, first: "asc" },
  rxPower: { value: (t: Tower): SortValue => t.received_power_dbm, first: "desc" },
} as const satisfies Record<string, { value: (t: Tower) => SortValue; first: SortDirection }>;

export type SortKey = keyof typeof SORT_COLUMNS;

/** The server's own order: rank ascending. */
export const DEFAULT_SORT: SortState = { key: "rank", direction: "asc" };

/**
 * The sort a click on `key`'s header gives: the column's first direction, or
 * the reverse of the current one when that column is already the sort.
 */
export function nextSort(current: SortState, key: SortKey): SortState {
  if (current.key !== key) return { key, direction: SORT_COLUMNS[key].first };
  return { key, direction: current.direction === "asc" ? "desc" : "asc" };
}

const isBlank = (v: SortValue) => v == null || v === "" || (typeof v === "number" && !Number.isFinite(v));

const TEXT = new Intl.Collator("en", { numeric: true, sensitivity: "base" });

/**
 * A sorted copy of `towers`. Rows with no value in the sorted column go last
 * in both directions: a tower with no callsign is not "first alphabetically".
 * Ties keep rank order, so sorting by band still reads best-first within one.
 */
export function sortTowers(towers: Tower[], sort: SortState): Tower[] {
  const { value } = SORT_COLUMNS[sort.key];
  const sign = sort.direction === "asc" ? 1 : -1;
  return [...towers].sort((a, b) => {
    const va = value(a);
    const vb = value(b);
    const blankA = isBlank(va);
    const blankB = isBlank(vb);
    if (blankA || blankB) {
      if (blankA && blankB) return a.rank - b.rank;
      return blankA ? 1 : -1;
    }
    const cmp =
      typeof va === "number" && typeof vb === "number"
        ? va - vb
        : TEXT.compare(String(va), String(vb));
    return cmp !== 0 ? sign * cmp : a.rank - b.rank;
  });
}
