import type { Tower } from "../types";

export interface RankTier {
  tier: 1 | 2 | 3;
  label: string;
  color: string;
  bg: string;
}

/** Detect area, km², at and above which a tower is expected to be usable. */
export const GOOD_AREA_KM2 = 2000;
/** Detect area, km², below which a tower is not expected to be usable. */
export const TESTING_AREA_KM2 = 500;

/**
 * Custom properties rather than literals, so the ramp brightens with the dark
 * theme; the values live in surface.css. Every consumer puts these into a CSS
 * declaration — a React `style` prop, or the inline style of a Leaflet
 * `divIcon`'s HTML — where `var()` resolves. A Leaflet `pathOptions` colour
 * does not qualify: that lands in an SVG presentation attribute, which
 * substitution does not reach, so a themed vector takes a class instead.
 *
 * Three tiers on a five-step ramp: its ends and its middle, so the last tier
 * is the neutral grey, which reads as "set aside" rather than as a warning.
 */
export const RANK_TIERS: RankTier[] = [
  { tier: 1, label: "Good", color: "var(--rank-1)", bg: "var(--rank-1-wash)" },
  { tier: 2, label: "Worth testing", color: "var(--rank-3)", bg: "var(--rank-3-wash)" },
  { tier: 3, label: "Unlikely usable", color: "var(--rank-5)", bg: "var(--rank-5-wash)" },
];

/**
 * A tower with no detect area to judge it by: an older backend that does not
 * send the field. No label, so the table shows nothing rather than a verdict
 * it has no grounds for; the grey keeps the rank badge and the map marker
 * drawable.
 */
export const UNRATED_TIER: RankTier = { tier: 3, label: "", color: "var(--rank-5)", bg: "var(--rank-5-wash)" };

/**
 * A tower's tier, from its detect area alone.
 *
 * The thresholds are absolute. The tier used to be the rank's quintile within
 * whatever list came back, which called a fifth of every list "Best": with
 * every tower in range listed, that was forty towers, most of them unusable.
 * A site with nothing usable now says so.
 */
export function rankTier(tower: Tower): RankTier {
  const km2 = tower.expected_area_km2;
  if (km2 == null || !Number.isFinite(km2)) return UNRATED_TIER;
  if (km2 >= GOOD_AREA_KM2) return RANK_TIERS[0];
  if (km2 >= TESTING_AREA_KM2) return RANK_TIERS[1];
  return RANK_TIERS[2];
}
