import { describe, expect, it } from "vitest";
import type { Tower } from "../types";
import { DEFAULT_SORT, nextSort, sortTowers } from "./sortTowers";

function tower(over: Partial<Tower>): Tower {
  return {
    rank: 1,
    callsign: "WAAA",
    name: "Sample City",
    state: "ZZ",
    latitude: 42,
    longitude: -72,
    elevation_m: 0,
    altitude_m: 100,
    antenna_height_m: 100,
    frequency_mhz: 100,
    band: "FM",
    eirp_dbm: 70,
    distance_km: 10,
    bearing_deg: 0,
    bearing_cardinal: "N",
    received_power_dbm: -50,
    expected_area_km2: 1000,
    ...over,
  };
}

const TOWERS = [
  tower({ rank: 1, callsign: "KTST", eirp_dbm: 74.1, expected_area_km2: 10168, band: "VHF" }),
  tower({ rank: 2, callsign: null, eirp_dbm: 60, expected_area_km2: 9000, band: "FM" }),
  tower({ rank: 3, callsign: "KBBB-TV", eirp_dbm: 87.5, expected_area_km2: 5000, band: "UHF" }),
  tower({ rank: 4, callsign: "kaaa-tv", eirp_dbm: 80.1, expected_area_km2: undefined, band: "VHF" }),
];

const ranks = (towers: Tower[]) => towers.map((t) => t.rank);

describe("sortTowers", () => {
  it("leaves the server's order alone by default and does not mutate its input", () => {
    const input = [...TOWERS].reverse();
    expect(ranks(sortTowers(input, DEFAULT_SORT))).toEqual([1, 2, 3, 4]);
    expect(ranks(input)).toEqual([4, 3, 2, 1]);
  });

  it("sorts callsigns alphabetically whatever their case, missing ones last", () => {
    expect(ranks(sortTowers(TOWERS, { key: "callsign", direction: "asc" }))).toEqual([4, 3, 1, 2]);
    // Last in both directions: no callsign is not a name that sorts.
    expect(ranks(sortTowers(TOWERS, { key: "callsign", direction: "desc" }))).toEqual([1, 3, 4, 2]);
  });

  it("sorts by size: EIRP and detect area, largest first", () => {
    expect(ranks(sortTowers(TOWERS, { key: "eirp", direction: "desc" }))).toEqual([3, 4, 1, 2]);
    expect(ranks(sortTowers(TOWERS, { key: "area", direction: "desc" }))).toEqual([1, 2, 3, 4]);
  });

  it("orders ERP as it orders EIRP, since one is the other less a constant", () => {
    expect(ranks(sortTowers(TOWERS, { key: "erp", direction: "desc" }))).toEqual(
      ranks(sortTowers(TOWERS, { key: "eirp", direction: "desc" })),
    );
  });

  it("keeps rank order inside a tie", () => {
    expect(ranks(sortTowers(TOWERS, { key: "band", direction: "asc" }))).toEqual([2, 3, 1, 4]);
    expect(ranks(sortTowers(TOWERS, { key: "band", direction: "desc" }))).toEqual([1, 4, 3, 2]);
  });
});

describe("nextSort", () => {
  it("starts a magnitude largest-first and a name A to Z", () => {
    expect(nextSort(DEFAULT_SORT, "eirp")).toEqual({ key: "eirp", direction: "desc" });
    expect(nextSort(DEFAULT_SORT, "callsign")).toEqual({ key: "callsign", direction: "asc" });
  });

  it("reverses the column already sorted on", () => {
    expect(nextSort({ key: "eirp", direction: "desc" }, "eirp")).toEqual({ key: "eirp", direction: "asc" });
    expect(nextSort(DEFAULT_SORT, "rank")).toEqual({ key: "rank", direction: "desc" });
  });
});
