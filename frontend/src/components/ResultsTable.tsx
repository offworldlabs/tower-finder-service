import { useMemo, useState, type KeyboardEvent } from "react";
import "./ResultsTable.css";
import { GOOD_AREA_KM2, TESTING_AREA_KM2, rankTier } from "../utils/rankTier";
import {
  bearingCardinal,
  beyondHorizon,
  erpDbmFromEirp,
  formatAreaKm2,
  formatPowerWatts,
} from "../utils/format";
import { DEFAULT_SORT, nextSort, sortTowers, type SortKey, type SortState } from "../utils/sortTowers";
import type { Tower } from "../types";

/**
 * Broadcast band as a categorical hue. Tokens rather than literals, so the
 * chips brighten with the dark theme; the values are owl-os's band palette,
 * which exists there for the same job (see surface.css).
 */
const BAND_COLORS = {
  FM: "var(--band-fm)",
  VHF: "var(--band-vhf)",
  UHF: "var(--band-uhf)",
};

const BAND_BG = {
  FM: "var(--band-fm-wash)",
  VHF: "var(--band-vhf-wash)",
  UHF: "var(--band-uhf-wash)",
};

const AREA_FORMAT = new Intl.NumberFormat("en-GB");
const GOOD = AREA_FORMAT.format(GOOD_AREA_KM2);
const TESTING = AREA_FORMAT.format(TESTING_AREA_KM2);
const TIER_TITLE = `From the detect area: Good at ${GOOD} km² or more, Worth testing from ${TESTING}, Unlikely usable below that.`;

const EIRP_TITLE =
  "Effective isotropic radiated power: the power an antenna radiating equally in every direction would need to look as strong as this tower does in its main beam.";
const ERP_TITLE =
  "Effective radiated power: the same signal measured against a dipole antenna. This is the figure the licence states.";

/**
 * The header row, in display order. `sort` names the entry in SORT_COLUMNS a
 * click on the header sorts by. `title` is a hover definition for a column
 * whose name is jargon.
 */
const COLUMNS: { label: React.ReactNode; sort: SortKey; title?: string }[] = [
  // What to pick first, then what it is, then how good and how strong, then
  // where to aim. Where the tower stands comes last: it is on the map.
  { label: "#", sort: "rank", title: "Rank: the server's order, best illuminator first" },
  // Sorts as the rank does: the tier is the detect area in three bands, and the
  // area column beside it already sorts on that.
  { label: "Rank Tier", sort: "rank", title: TIER_TITLE },
  { label: "Callsign", sort: "callsign" },
  { label: "Freq (MHz)", sort: "frequency" },
  { label: "Band", sort: "band" },
  {
    label: <>Detect Area (km&sup2;)</>,
    sort: "area",
    title: "Modelled area over which an aircraft would be detected using this tower",
  },
  { label: "EIRP", sort: "eirp", title: EIRP_TITLE },
  { label: "ERP", sort: "erp", title: ERP_TITLE },
  { label: "Rx Power", sort: "rxPower", title: "Modelled power of the tower's direct signal at your antenna" },
  { label: "Point", sort: "point", title: "Where to aim the surveillance antenna for that area" },
  { label: "Location", sort: "location" },
  { label: "Lat", sort: "latitude" },
  { label: "Long", sort: "longitude" },
  { label: "Altitude (m)", sort: "altitude" },
  { label: "Ant. Height (m)", sort: "antennaHeight" },
  { label: "Distance", sort: "distance" },
  { label: "Bearing", sort: "bearing" },
];

const sameTower = (a: Tower | null | undefined, b: Tower) =>
  a != null && a.callsign === b.callsign && a.frequency_mhz === b.frequency_mhz && a.rank === b.rank;

interface ResultsTableProps {
  towers: Tower[];
  onHover: (tower: Tower | null) => void;
  /** A row was clicked (or activated from the keyboard): show it on the map. */
  onSelect?: (tower: Tower) => void;
  selected?: Tower | null;
}

export default function ResultsTable({ towers, onHover, onSelect, selected }: ResultsTableProps) {
  const [sort, setSort] = useState<SortState>(DEFAULT_SORT);
  const sorted = useMemo(() => sortTowers(towers, sort), [towers, sort]);

  function onRowKey(e: KeyboardEvent<HTMLTableRowElement>, tower: Tower) {
    if (e.target !== e.currentTarget) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onSelect?.(tower);
    }
  }

  return (
    <div className="card results-wrap">
      <h2>
        Results <span className="results-count">{towers.length}</span>
        <span className="results-hint">
          Hover a row to highlight its tower on the map, click to centre on it. Click a column
          heading to sort.
        </span>
      </h2>
      {/* Scrolls inside its own panel, under a pinned header row, so the map
          above stays on screen while row 150 is being read. */}
      <div className="table-scroll">
        <table className="results-table">
          <thead>
            <tr>
              {COLUMNS.map((col, i) => {
                // "Rank Tier" shares the rank's sort; only the first column
                // that owns a key announces it.
                const owns = COLUMNS.findIndex((c) => c.sort === col.sort) === i;
                const active = owns && sort.key === col.sort;
                return (
                  <th
                    key={i}
                    title={col.title}
                    aria-sort={active ? (sort.direction === "asc" ? "ascending" : "descending") : undefined}
                  >
                    <button
                      type="button"
                      className={`sort-button${active ? " active" : ""}`}
                      onClick={() => setSort((current) => nextSort(current, col.sort))}
                    >
                      {col.label}
                      <span className="sort-arrow" aria-hidden="true">
                        {active ? (sort.direction === "asc" ? "\u25B2" : "\u25BC") : ""}
                      </span>
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {sorted.map((t) => {
              const tier = rankTier(t);
              // Past the horizon the tower is still listed — it just reads as
              // muted, so a low-ranked but familiar transmitter explains itself.
              const overHorizon = beyondHorizon(t.distance_km, t.horizon_km);
              const isSelected = sameTower(selected, t);
              return (
                <tr
                  key={`${t.rank}-${t.frequency_mhz}`}
                  className={
                    [overHorizon && "beyond-horizon", isSelected && "selected"].filter(Boolean).join(" ") ||
                    undefined
                  }
                  title={overHorizon ? "Beyond radio horizon" : undefined}
                  aria-selected={isSelected}
                  tabIndex={0}
                  onMouseEnter={() => onHover(t)}
                  onMouseLeave={() => onHover(null)}
                  onFocus={() => onHover(t)}
                  onBlur={() => onHover(null)}
                  onClick={() => onSelect?.(t)}
                  onKeyDown={(e) => onRowKey(e, t)}
                >
                  <td className="rank">
                    <span className="rank-badge" style={{ color: tier.color, background: tier.bg }}>
                      {t.rank}
                    </span>
                  </td>
                  <td className="tier">
                    {tier.label && (
                      <span className="chip" style={{ color: tier.color, background: tier.bg }}>
                        {tier.label}
                      </span>
                    )}
                  </td>
                  <td className="callsign">
                    {t.callsign || "—"}
                    {t.shared_callsigns && t.shared_callsigns.length > 0 && (
                      <span
                        className="shared-callsigns"
                        title="Also licensed on this transmitter (channel sharing)"
                      >
                        + {t.shared_callsigns.join(", ")}
                      </span>
                    )}
                  </td>
                  <td className="mono">
                    {t.frequency_mhz}
                    {t.frequency_matched && (
                      <span className="freq-match-badge" title="Matches measured frequency">&#10003;</span>
                    )}
                  </td>
                  <td>
                    <span
                      className="chip"
                      style={{
                        color: BAND_COLORS[t.band] || "var(--band-other)",
                        background: BAND_BG[t.band] || "var(--band-other-wash)",
                      }}
                    >
                      {t.band}
                    </span>
                  </td>
                  <td className="mono detect-area">{formatAreaKm2(t.expected_area_km2)}</td>
                  <td className="mono">{t.eirp_dbm} dBm</td>
                  <td className="mono erp">
                    {t.eirp_dbm != null && formatPowerWatts(erpDbmFromEirp(t.eirp_dbm))}
                  </td>
                  <td className="mono power">{t.received_power_dbm} dBm</td>
                  <td className="point">
                    {t.best_azimuth_deg != null && (
                      <>
                        {Math.round(t.best_azimuth_deg)}°{" "}
                        <span className="cardinal">{bearingCardinal(t.best_azimuth_deg)}</span>
                      </>
                    )}
                  </td>
                  <td className="location-name" title={`${t.name}${t.state ? `, ${t.state}` : ""}`}>
                    {t.name}
                    {t.state ? `, ${t.state}` : ""}
                  </td>
                  <td className="mono">{t.latitude}</td>
                  <td className="mono">{t.longitude}</td>
                  <td className="mono">{t.altitude_m != null ? t.altitude_m : "—"}</td>
                  <td className="mono">{t.antenna_height_m != null ? t.antenna_height_m : "—"}</td>
                  <td className="mono">{t.distance_km} km</td>
                  <td>
                    {t.bearing_deg}° <span className="cardinal">{t.bearing_cardinal}</span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="results-disclaimer">
        Every figure here is an estimate: the power actually received can differ drastically with
        terrain, weather, the direction the transmitter&rsquo;s antenna favours, local noise and
        other conditions at the site.
      </p>
      <dl className="results-notes">
        <div>
          <dt>EIRP</dt>
          <dd>
            Effective isotropic radiated power. A broadcast antenna focuses its power toward the
            horizon, so in that direction the tower looks far stronger than its transmitter is.
            EIRP is the power an antenna radiating equally in every direction would need to look
            as strong. It is the figure the ranking uses. 60 dBm is 1 kW; 90 dBm is 1 MW.
          </dd>
        </div>
        <div>
          <dt>ERP</dt>
          <dd>
            Effective radiated power. The same signal, measured against a dipole antenna instead.
            It is the figure a station is licensed at and quotes (&ldquo;a 50 kW station&rdquo;).
            EIRP is always 1.64 &times; ERP (2.15 dB more).
          </dd>
        </div>
      </dl>
    </div>
  );
}
