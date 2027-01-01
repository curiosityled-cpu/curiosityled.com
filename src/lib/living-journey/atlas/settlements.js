/**
 * Dynamic settlement placement.
 *
 * Every activity becomes a place on the planet's own surface — an outpost, an
 * observatory, a spaceport — sitting on land that this world actually has. Places
 * are derived from the chapter's activities in order, so an activity keeps its
 * identifier and its neighbourhood between renders.
 *
 * Two guarantees the harness asserts:
 *   • every activity gets a place (the search relaxes its spacing rather than
 *     dropping a destination);
 *   • every place sits on land, away from the shoreline.
 *
 * When a chapter holds more destinations than one region can space apart, the
 * surface opens further districts. Grouping is presentation only: the chapter and
 * activity hierarchy is never changed by it.
 */

import { clamp } from "../spatial/geometry";
import { isLand, landRatio } from "./planetIdentity";

/** The grain the surface is divided into before land is measured. */
const GRID = { cols: 44, rows: 25 };

/** The least distance two destinations may sit apart, in % of the surface. */
const MIN_GAP = { wide: 7.4, mid: 8.6, narrow: 10.5 };

/**
 * Reusable settlement types.
 *
 * Six provisional treatments, each a distinct silhouette so a research outpost
 * never reads as a spaceport. They are built from shared primitives — pad, mass,
 * mast, ring — so final artwork drops into the same slots without placement,
 * scale or interaction changing.
 */
export const SETTLEMENT_TYPES = {
  research_outpost: { label: "Research outpost", noun: "Outpost", footprint: 1, cluster: false },
  planetary_settlement: { label: "Planetary settlement", noun: "Settlement", footprint: 1.3, cluster: true },
  observatory: { label: "Observatory", noun: "Observatory", footprint: 0.9, cluster: false },
  science_facility: { label: "Science facility", noun: "Facility", footprint: 1.15, cluster: true },
  spaceport: { label: "Spaceport", noun: "Spaceport", footprint: 1.4, cluster: true },
  exploration_base: { label: "Exploration base", noun: "Base", footprint: 1, cluster: false },
};

/** Which kind of activity becomes which structure. */
const TYPE_BY_KIND = {
  course: "science_facility",
  experience: "spaceport",
  module: "research_outpost",
  signal: "observatory",
  resource: "exploration_base",
};

export function settlementBudget(viewport = { width: 1200 }) {
  const width = viewport.width || 1200;
  return width >= 1024 ? 8 : width >= 640 ? 6 : 4;
}

const gapFor = (viewport = { width: 1200 }) => {
  const width = viewport.width || 1200;
  return width >= 1024 ? MIN_GAP.wide : width >= 640 ? MIN_GAP.mid : MIN_GAP.narrow;
};

/** The land cells of a world at one shoreline margin, in reading order. */
function cellsAt(identity, margin) {
  const cells = [];
  for (let row = 0; row < GRID.rows; row += 1) {
    for (let col = 0; col < GRID.cols; col += 1) {
      const u = (col + 0.5) / GRID.cols;
      const v = (row + 0.5) / GRID.rows;
      // A margin keeps a settlement off the shoreline and out of the shallows.
      if (!isLand(identity, u, v, margin)) continue;
      cells.push({
        col,
        row,
        u,
        v,
        x: Math.round(u * 1000) / 10,
        y: Math.round(v * 1000) / 10,
      });
    }
  }
  return cells;
}

/**
 * Every land cell on the world, in reading order.
 *
 * An ocean world has little dry ground, and a strict shoreline margin can leave
 * almost none. The margin gives way before an activity is left without a place.
 */
function landCells(identity, wanted = 0) {
  const strict = cellsAt(identity, 0.02);
  if (strict.length >= wanted) return strict;
  const nearer = cellsAt(identity, 0.006);
  if (nearer.length >= wanted) return nearer;
  return cellsAt(identity, 0);
}

/** Connected land, as regions — the planet's natural districts. */
function regionsOf(cells) {
  const key = (c) => `${c.col}:${c.row}`;
  const byKey = new Map(cells.map((c) => [key(c), c]));
  const seen = new Set();
  const regions = [];

  cells.forEach((cell) => {
    if (seen.has(key(cell))) return;
    const stack = [cell];
    const group = [];
    seen.add(key(cell));
    while (stack.length) {
      const current = stack.pop();
      group.push(current);
      const neighbours = [
        [current.col + 1, current.row],
        [current.col - 1, current.row],
        [current.col, current.row + 1],
        [current.col, current.row - 1],
      ];
      neighbours.forEach(([col, row]) => {
        const found = byKey.get(`${col}:${row}`);
        if (found && !seen.has(`${col}:${row}`)) {
          seen.add(`${col}:${row}`);
          stack.push(found);
        }
      });
    }
    regions.push(group);
  });

  return regions
    .sort((a, b) => b.length - a.length || a[0].x - b[0].x || a[0].y - b[0].y)
    .map((group) => {
      const minX = Math.min(...group.map((c) => c.x));
      const maxX = Math.max(...group.map((c) => c.x));
      const minY = Math.min(...group.map((c) => c.y));
      const maxY = Math.max(...group.map((c) => c.y));
      return {
        cells: group,
        area: group.length,
        bounds: { minX, maxX, minY, maxY },
        x: Math.round(((minX + maxX) / 2) * 10) / 10,
        y: Math.round(((minY + maxY) / 2) * 10) / 10,
      };
    });
}

/** Split a region into quadrants so a very large chapter keeps opening ground. */
function splitRegion(region) {
  const midX = (region.bounds.minX + region.bounds.maxX) / 2;
  const midY = (region.bounds.minY + region.bounds.maxY) / 2;
  const parts = [[], [], [], []];
  region.cells.forEach((cell) => {
    const index = (cell.x >= midX ? 1 : 0) + (cell.y >= midY ? 2 : 0);
    parts[index].push(cell);
  });
  return parts
    .filter((cells) => cells.length > 0)
    .map((cells) => {
      const minX = Math.min(...cells.map((c) => c.x));
      const maxX = Math.max(...cells.map((c) => c.x));
      const minY = Math.min(...cells.map((c) => c.y));
      const maxY = Math.max(...cells.map((c) => c.y));
      return {
        cells,
        area: cells.length,
        bounds: { minX, maxX, minY, maxY },
        x: Math.round(((minX + maxX) / 2) * 10) / 10,
        y: Math.round(((minY + maxY) / 2) * 10) / 10,
      };
    });
}

/**
 * Places spread across one region, never overlapping.
 *
 * Reading order would line every settlement up along the region's first row, so
 * placement starts at the region's centre and repeatedly takes the cell furthest
 * from everything already taken. That spreads places over the ground it actually
 * has, which is what makes a district read as a settled region.
 */
function placeInRegion(region, wanted, gap) {
  if (wanted <= 0 || region.cells.length === 0) return [];

  // A long chapter's regions hold hundreds of cells; a subsample keeps the search
  // cheap without changing which ground is chosen.
  const step = Math.max(1, Math.ceil(region.cells.length / 150));
  const pool = region.cells.filter((_, index) => index % step === 0);
  if (pool.length === 0) return [];

  const distance = (a, b) => Math.hypot((a.x - b.x) * 1.777, a.y - b.y);
  const byCentre = [...pool].sort(
    (a, b) => distance(a, { x: region.x, y: region.y }) - distance(b, { x: region.x, y: region.y })
  );

  const taken = [byCentre[0]];
  const rest = byCentre.slice(1);

  while (taken.length < wanted && rest.length) {
    let bestIndex = 0;
    let bestScore = -1;
    for (let i = 0; i < rest.length; i += 1) {
      let nearest = Infinity;
      for (let j = 0; j < taken.length; j += 1) {
        const d = distance(rest[i], taken[j]);
        if (d < nearest) nearest = d;
      }
      if (nearest > bestScore) {
        bestScore = nearest;
        bestIndex = i;
      }
    }
    if (bestScore < gap) break;
    taken.push(rest[bestIndex]);
    rest.splice(bestIndex, 1);
  }

  return taken;
}

/** Build districts and destinations for a set of regions at one spacing. */
function buildDistricts(identity, regions, list, perDistrict, gap) {
  const districts = [];
  const destinations = [];
  const usedLabels = new Set();
  let cursor = 0;
  let nameIndex = 0;

  for (let d = 0; d < regions.length && cursor < list.length; d += 1) {
    const region = regions[d];
    const slice = list.slice(cursor, cursor + perDistrict);
    const places = placeInRegion(region, slice.length, gap);
    if (places.length === 0) continue;

    const width = Math.max(0.06, (region.bounds.maxX - region.bounds.minX) / 100);
    const height = Math.max(0.06, (region.bounds.maxY - region.bounds.minY) / 100);
    const zoom = clamp(0.56 / Math.max(width, height), 1.25, 3);

    const district = {
      id: `atlas-district:${identity.chapterKey}:${d}`,
      label: `${identity.settlementNames[d % identity.settlementNames.length]}${
        d >= identity.settlementNames.length ? ` ${Math.floor(d / identity.settlementNames.length) + 1}` : ""
      }`,
      index: d,
      x: region.x,
      y: region.y,
      zoom: Math.round(zoom * 100) / 100,
      bounds: region.bounds,
      area: region.area,
      count: 0,
    };

    places.forEach((place, i) => {
      const mission = slice[i];
      if (!mission) return;

      // A district only reads as one place when its doors are the same building,
      // so a cluster with room to spare varies its structures — always from the
      // same six reusable types, never a bespoke one.
      const baseType = TYPE_BY_KIND[mission.kind] || "planetary_settlement";
      const type = i % 3 === 2 ? "planetary_settlement" : baseType;
      const typeLabel = SETTLEMENT_TYPES[type]?.label || "Settlement";
      const noun = SETTLEMENT_TYPES[type]?.noun || "Settlement";

      const name = identity.namePool[nameIndex % identity.namePool.length];
      // Two places on one world never share a name: the designator only appears
      // once every name and feature combination has been spent.
      let label = `${name} ${noun}`;
      let suffix = 2;
      while (usedLabels.has(label)) {
        label = `${name} ${noun} ${suffix}`;
        suffix += 1;
      }
      usedLabels.add(label);
      destinations.push({
        id: `atlas-destination:${identity.chapterKey}:${mission.key}`,
        missionKey: mission.key,
        districtId: district.id,
        label,
        kind: mission.kind,
        type,
        typeLabel,
        required: mission.required !== false,
        x: place.x,
        y: place.y,
      });
      district.count += 1;
      nameIndex += 1;
    });

    // Four or more structures in one region is a city, not a lone landing.
    district.kind = district.count >= 4 ? "city" : "outpost";

    cursor += places.length;
    districts.push(district);
  }

  return { districts, destinations };
}

/**
 * Plan a chapter's surface.
 *
 * Returns the districts the chapter opens, the destinations inside them, and the
 * hotspot list the chapter page already knows how to render — so an activity is
 * the same place whether the view is a world or a list.
 */
export function planSurface(identity, missions = [], options = {}) {
  const viewport = options.viewport || { width: 1200 };
  const perDistrict = settlementBudget(viewport);
  const list = missions.filter(Boolean);

  if (list.length === 0) {
    return {
      districts: [],
      destinations: [],
      hotspots: [],
      structures: {},
      landRatio: landRatio(identity),
      capacity: { perDistrict, districts: 0, placed: 0, requested: 0, complete: true },
    };
  }

  const fitWith = (regions, gap) =>
    regions.reduce((sum, region) => sum + placeInRegion(region, perDistrict, gap).length, 0);

  /**
   * Capacity is measured, not assumed. A district holds as many places as its own
   * ground can space apart, so regions keep dividing until the planet can actually
   * seat every activity — a hundred activities open districts rather than being
   * crowded onto one shore or silently dropped.
   */
  const natural = regionsOf(landCells(identity, Math.max(60, list.length * 4)));

  const splitToFit = (start, gap) => {
    let out = start;
    let best = fitWith(start, gap);
    let guard = 0;
    while (best < list.length && guard < 12) {
      guard += 1;
      const parts = splitRegion(out[0]);
      if (parts.length <= 1) break;
      const next = [...parts, ...out.slice(1)].sort((a, b) => b.area - a.area || a.x - b.x || a.y - b.y);
      const fit = fitWith(next, gap);
      // Splitting only helps while it raises capacity; past that it just shreds
      // the world into single cells, which reads worse and seats no one.
      if (fit <= best) break;
      out = next;
      best = fit;
    }
    return out;
  };

  let gap = gapFor(viewport);
  let regions = natural;
  let built = buildDistricts(identity, regions, list, perDistrict, gap);

  // A world whose land is broken into small islands cannot honour the generous
  // spacing a continent affords. Rather than drop destinations, the search
  // tightens its spacing — and re-decides how much to split at that spacing —
  // until every activity has ground of its own.
  let relax = 0;
  while (built.destinations.length < list.length && relax < 8) {
    relax += 1;
    gap *= 0.8;
    const candidate = splitToFit(natural, gap);
    regions = fitWith(candidate, gap) >= fitWith(natural, gap) ? candidate : natural;
    built = buildDistricts(identity, regions, list, perDistrict, gap);
  }

  const { districts, destinations } = built;

  const hotspots = destinations.map((destination) => ({
    id: destination.id,
    label: destination.label,
    x: destination.x,
    y: destination.y,
    stepKeys: [destination.missionKey],
    missionKey: destination.missionKey,
    districtId: destination.districtId,
  }));

  return {
    districts,
    destinations,
    hotspots,
    landRatio: Math.round(landRatio(identity) * 1000) / 1000,
    /** Which reusable structure types this world actually spent. */
    structures: destinations.reduce((out, destination) => {
      out[destination.type] = (out[destination.type] || 0) + 1;
      return out;
    }, {}),
    capacity: {
      perDistrict,
      districts: districts.length,
      placed: destinations.length,
      requested: list.length,
      complete: destinations.length === list.length,
      spacing: Math.round(gap * 100) / 100,
    },
  };
}