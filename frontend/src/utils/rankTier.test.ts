import { describe, it, expect } from "vitest";
import type { Tower } from "../types";
import { RANK_TIERS, UNRATED_TIER, rankTier } from "./rankTier";

const tower = (rank: number, expected_area_km2?: number) => ({ rank, expected_area_km2 }) as Tower;

const label = (km2: number, rank = 1) => rankTier(tower(rank, km2)).label;

describe("rankTier", () => {
  it("names the tiers from most to least usable", () => {
    expect(RANK_TIERS.map((t) => t.label)).toEqual(["Good", "Worth testing", "Unlikely usable"]);
  });

  it("every tier has a distinct colour", () => {
    expect(new Set(RANK_TIERS.map((t) => t.color)).size).toBe(RANK_TIERS.length);
  });

  it("draws the lines at 2,000 and 500 km², each belonging to the tier above", () => {
    expect(label(16900)).toBe("Good");
    expect(label(2000)).toBe("Good");
    expect(label(1999.9)).toBe("Worth testing");
    expect(label(500)).toBe("Worth testing");
    expect(label(499.9)).toBe("Unlikely usable");
    expect(label(0)).toBe("Unlikely usable");
  });

  // The old tier was the rank's quintile, so the head of any list was "Best".
  it("goes by the area, wherever the tower sits in the list", () => {
    expect(label(100, 1)).toBe("Unlikely usable");
    expect(label(3000, 150)).toBe("Good");
  });

  it("passes no verdict on a tower with no detect area", () => {
    expect(rankTier(tower(1))).toBe(UNRATED_TIER);
    expect(rankTier(tower(2, Number.NaN))).toBe(UNRATED_TIER);
    expect(UNRATED_TIER.label).toBe("");
  });
});
